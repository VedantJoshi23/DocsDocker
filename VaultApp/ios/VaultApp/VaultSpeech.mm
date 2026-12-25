#import "VaultSpeech.h"

#import <AVFoundation/AVFoundation.h>
#import <Speech/Speech.h>

/// In Asking.swift. The app stays visible behind a question of iOS that Oritra caused.
@interface VaultAsking : NSObject
+ (void)set:(BOOL)asking;
@end

/// The recogniser reports silence as an error: 1110 when it runs on the phone,
/// and 203 ("Empty recognition" or "Retry") when it runs on Apple's servers.
static BOOL VaultIsSilence(NSError *error)
{
  return [error.domain isEqualToString:@"kAFAssistantErrorDomain"] && (error.code == 1110 || error.code == 203);
}

/// Audio replayed into the next session when one ends in silence, so that a
/// phrase begun during the changeover is not cut in half.
static const NSTimeInterval kReplaySeconds = 1.5;

@interface VaultSpeech () <AVSpeechSynthesizerDelegate>
@end

/// Methods and callbacks run on the main queue. Only the microphone tap does
/// not, so what it uses (_request and _recent) is guarded by _recent.
@implementation VaultSpeech {
  AVAudioEngine *_engine;
  SFSpeechRecognizer *_recognizer;
  SFSpeechAudioBufferRecognitionRequest *_request;
  SFSpeechRecognitionTask *_task;
  NSMutableArray<AVAudioPCMBuffer *> *_recent;
  AVSpeechSynthesizer *_voice;
  AVSpeechUtterance *_utterance;
  RCTPromiseResolveBlock _spoken;
  double _session;
  BOOL _listening;
}

+ (NSString *)moduleName
{
  return @"VaultSpeech";
}

- (instancetype)init
{
  if (self = [super init]) {
    _recent = [NSMutableArray new];
    [NSNotificationCenter.defaultCenter addObserver:self
                                           selector:@selector(audioInterrupted:)
                                               name:AVAudioSessionInterruptionNotification
                                             object:nil];
  }
  return self;
}

- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeVaultSpeechSpecJSI>(params);
}

- (void)invalidate
{
  dispatch_async(dispatch_get_main_queue(), ^{
    [self tearDown];
    [self->_voice stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
  });
}

#pragma mark - Permission

- (void)requestPermission:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  void (^answer)(BOOL) = ^(BOOL granted) {
    [VaultAsking set:NO];
    resolve(@(granted));
  };
  [VaultAsking set:YES];
  [SFSpeechRecognizer requestAuthorization:^(SFSpeechRecognizerAuthorizationStatus status) {
    if (status != SFSpeechRecognizerAuthorizationStatusAuthorized) {
      answer(NO);
      return;
    }
    if (@available(iOS 17.0, *)) {
      [AVAudioApplication requestRecordPermissionWithCompletionHandler:answer];
    } else {
      [AVAudioSession.sharedInstance requestRecordPermission:answer];
    }
  }];
}

#pragma mark - Listening

- (void)startListening:(double)session
                locale:(NSString *)locale
               phrases:(NSArray *)phrases
               resolve:(RCTPromiseResolveBlock)resolve
                reject:(RCTPromiseRejectBlock)reject
{
  [self endTask];
  [_voice stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];

  _recognizer = [[SFSpeechRecognizer alloc] initWithLocale:[NSLocale localeWithLocaleIdentifier:locale]];
  if (!_recognizer.isAvailable) {
    [self tearDown];
    reject(@"unavailable", @"Speech recognition is not available", nil);
    return;
  }

  // Still running if the last session ended in silence.
  if (!_engine.isRunning) {
    NSString *problem = [self startMicrophone];
    if (problem) {
      [self tearDown];
      reject(@"audio", problem, nil);
      return;
    }
  }

  SFSpeechAudioBufferRecognitionRequest *request = [SFSpeechAudioBufferRecognitionRequest new];
  request.shouldReportPartialResults = YES;
  request.contextualStrings = phrases;
  // Keep audio on the phone whenever the phone can recognise this language.
  request.requiresOnDeviceRecognition = _recognizer.supportsOnDeviceRecognition;
  @synchronized(_recent) {
    for (AVAudioPCMBuffer *buffer in _recent) {
      [request appendAudioPCMBuffer:buffer];
    }
    _request = request;
  }

  _session = session;
  _listening = YES;
  [self prepareVoice:locale];
  __weak VaultSpeech *weakSelf = self;
  _task = [_recognizer recognitionTaskWithRequest:request
                                    resultHandler:^(SFSpeechRecognitionResult *result, NSError *taskError) {
                                      dispatch_async(dispatch_get_main_queue(), ^{
                                        [weakSelf session:session heard:result error:taskError];
                                      });
                                    }];
  resolve(nil);
}

/// Returns what went wrong, or nil.
- (NSString *)startMicrophone
{
  [self stopMicrophone];
  NSError *error = nil;
  AVAudioSession *audio = AVAudioSession.sharedInstance;
  [audio setCategory:AVAudioSessionCategoryPlayAndRecord
                mode:AVAudioSessionModeDefault
             options:AVAudioSessionCategoryOptionDefaultToSpeaker | AVAudioSessionCategoryOptionDuckOthers |
             AVAudioSessionCategoryOptionAllowBluetoothHFP
               error:&error];
  if (error || ![audio setActive:YES error:&error]) {
    return @"The microphone is in use";
  }

  _engine = [AVAudioEngine new];
  AVAudioInputNode *input = _engine.inputNode;
  AVAudioFormat *format = [input outputFormatForBus:0];
  // Installing a tap with an empty format throws, so check for a microphone.
  if (format.sampleRate == 0 || format.channelCount == 0) {
    return @"No microphone was found";
  }
  __weak VaultSpeech *weakSelf = self;
  [input installTapOnBus:0
              bufferSize:1024
                  format:format
                   block:^(AVAudioPCMBuffer *buffer, AVAudioTime *when) {
                     [weakSelf captured:buffer];
                   }];
  [_engine prepare];
  return [_engine startAndReturnError:&error] ? nil : @"The microphone could not start";
}

/// Called on an audio thread.
- (void)captured:(AVAudioPCMBuffer *)buffer
{
  @synchronized(_recent) {
    [_request appendAudioPCMBuffer:buffer];
    [_recent addObject:buffer];
    NSTimeInterval kept = 0;
    for (AVAudioPCMBuffer *each in _recent) {
      kept += each.frameLength / each.format.sampleRate;
    }
    while (_recent.count > 1 && kept > kReplaySeconds) {
      kept -= _recent[0].frameLength / _recent[0].format.sampleRate;
      [_recent removeObjectAtIndex:0];
    }
  }
}

- (void)session:(double)session heard:(SFSpeechRecognitionResult *)result error:(NSError *)error
{
  if (!_listening || session != _session) {
    return;
  }
  NSString *text = result.bestTranscription.formattedString ?: @"";
  if (error || (result.isFinal && text.length == 0)) {
    BOOL silent = !error || VaultIsSilence(error);
    if (silent) {
      // The microphone stays on: the app either restarts at once or stops it.
      [self endTask];
    } else {
      [self tearDown];
    }
    [self emitOnEnded:@{@"session" : @(session), @"reason" : silent ? @"silence" : @"error"}];
    return;
  }
  if (result.isFinal) {
    [self tearDown];
  }
  NSMutableArray<NSString *> *others = [NSMutableArray new];
  for (SFTranscription *guess in result.transcriptions) {
    NSString *other = guess.formattedString;
    if (other.length > 0 && ![other isEqualToString:text]) {
      [others addObject:other];
    }
  }
  [self emitOnHeard:@{
    @"session" : @(session),
    @"text" : text,
    @"others" : others,
    @"isFinal" : @(result.isFinal)
  }];
}

- (void)stopListening
{
  [self tearDown];
  [self releaseAudioSoon];
}

- (void)tearDown
{
  [self endTask];
  [self stopMicrophone];
}

- (void)endTask
{
  _listening = NO;
  [_task cancel];
  _task = nil;
  @synchronized(_recent) {
    [_request endAudio];
    _request = nil;
  }
  _recognizer = nil;
}

- (void)stopMicrophone
{
  if (_engine) {
    [_engine.inputNode removeTapOnBus:0];
    [_engine stop];
    _engine = nil;
  }
  @synchronized(_recent) {
    [_recent removeAllObjects];
  }
}

/// A phone call or Siri has taken the microphone.
- (void)audioInterrupted:(NSNotification *)notification
{
  NSUInteger type = [notification.userInfo[AVAudioSessionInterruptionTypeKey] unsignedIntegerValue];
  if (type != AVAudioSessionInterruptionTypeBegan) {
    return;
  }
  dispatch_async(dispatch_get_main_queue(), ^{
    if (self->_engine) {
      double session = self->_session;
      [self tearDown];
      [self emitOnEnded:@{@"session" : @(session), @"reason" : @"error"}];
    }
  });
}

#pragma mark - Speaking

- (void)speak:(NSString *)text
       locale:(NSString *)locale
      resolve:(RCTPromiseResolveBlock)resolve
       reject:(RCTPromiseRejectBlock)reject
{
  [self tearDown];
  [self finishedSpeaking:_utterance];
  // Ambient respects the ring/silent switch.
  [AVAudioSession.sharedInstance setCategory:AVAudioSessionCategoryAmbient error:nil];
  [AVAudioSession.sharedInstance setActive:YES error:nil];

  [self prepareVoice:locale];
  [_voice stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
  _utterance = [self utterance:text locale:locale];
  _spoken = resolve;
  [_voice speakUtterance:_utterance];
}

/// Ignores utterances already replaced, and the silent one in prepareVoice.
- (void)finishedSpeaking:(AVSpeechUtterance *)utterance
{
  if (_spoken && utterance == _utterance) {
    _spoken(nil);
    _spoken = nil;
    _utterance = nil;
  }
}

/// The first use of a voice is slow to load, which would eat into the time to
/// cancel. So one word is rendered to memory, silently, when listening starts.
- (void)prepareVoice:(NSString *)locale
{
  if (_voice) {
    return;
  }
  _voice = [AVSpeechSynthesizer new];
  _voice.delegate = self;
  [_voice writeUtterance:[self utterance:@"Opening" locale:locale]
        toBufferCallback:^(AVAudioBuffer *buffer){
        }];
}

- (AVSpeechUtterance *)utterance:(NSString *)text locale:(NSString *)locale
{
  AVSpeechUtterance *utterance = [AVSpeechUtterance speechUtteranceWithString:text];
  NSString *name = [self inUse:[self voiceNames:locale]];
  utterance.voice = name ? [AVSpeechSynthesisVoice voiceWithIdentifier:name]
                         : [AVSpeechSynthesisVoice voiceWithLanguage:locale];
  utterance.rate = AVSpeechUtteranceDefaultSpeechRate * [self rate];
  return utterance;
}

#pragma mark - Choosing a voice

/// The best ones first, and always in the same order. All of them work without the internet.
- (NSArray<NSString *> *)voiceNames:(NSString *)locale
{
  NSPredicate *fits = [NSPredicate predicateWithFormat:@"language == %@", locale];
  NSArray *order = @[
    [NSSortDescriptor sortDescriptorWithKey:@"quality" ascending:NO],
    [NSSortDescriptor sortDescriptorWithKey:@"identifier" ascending:YES],
  ];
  return [[[AVSpeechSynthesisVoice.speechVoices filteredArrayUsingPredicate:fits]
      sortedArrayUsingDescriptors:order] valueForKey:@"identifier"];
}

- (NSString *)inUse:(NSArray<NSString *> *)names
{
  NSString *chosen = [NSUserDefaults.standardUserDefaults stringForKey:@"voice"];
  return chosen && [names containsObject:chosen] ? chosen : names.firstObject;
}

- (float)rate
{
  float rate = [NSUserDefaults.standardUserDefaults floatForKey:@"voiceRate"];
  return rate > 0 ? rate : 1;
}

- (void)voices:(NSString *)locale resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  NSArray<NSString *> *names = [self voiceNames:locale];
  resolve(@{@"names" : names, @"chosen" : [self inUse:names] ?: @"", @"rate" : @([self rate])});
}

- (void)chooseVoice:(NSString *)name rate:(double)rate
{
  [NSUserDefaults.standardUserDefaults setObject:name forKey:@"voice"];
  [NSUserDefaults.standardUserDefaults setFloat:rate forKey:@"voiceRate"];
}

/// iOS has no page for this that an app can open.
- (void)downloadVoices:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  reject(@"no_app", @"No page to download voices", nil);
}

- (void)stopSpeaking
{
  [_voice stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
}

- (void)speechSynthesizer:(AVSpeechSynthesizer *)synthesizer didFinishSpeechUtterance:(AVSpeechUtterance *)utterance
{
  [self finishedSpeaking:utterance];
  [self releaseAudioSoon];
}

- (void)speechSynthesizer:(AVSpeechSynthesizer *)synthesizer didCancelSpeechUtterance:(AVSpeechUtterance *)utterance
{
  [self finishedSpeaking:utterance];
  [self releaseAudioSoon];
}

/// Lets other apps' audio resume, unless listening or speaking restarts first.
- (void)releaseAudioSoon
{
  __weak VaultSpeech *weakSelf = self;
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC / 2), dispatch_get_main_queue(), ^{
    VaultSpeech *module = weakSelf;
    if (module && !module->_listening && !module->_voice.isSpeaking) {
      [AVAudioSession.sharedInstance setActive:NO
                                   withOptions:AVAudioSessionSetActiveOptionNotifyOthersOnDeactivation
                                         error:nil];
    }
  });
}

@end
