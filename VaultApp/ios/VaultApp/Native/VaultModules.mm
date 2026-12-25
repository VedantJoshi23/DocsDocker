#import "VaultModules.h"

// What the Swift header below mentions.
#import <AVFoundation/AVFoundation.h>
#import <ContactsUI/ContactsUI.h>
#import <CoreLocation/CoreLocation.h>
#import <MessageUI/MessageUI.h>
#import <PhotosUI/PhotosUI.h>
#import <RCTDefaultReactNativeFactoryDelegate.h>
#import <RCTReactNativeFactory.h>
#import <React/RCTArrayBuffer.h>
#import <UIKit/UIKit.h>
#import <UserNotifications/UserNotifications.h>

#import "RoutePlanner.h"
#import "VaultApp-Swift.h"

using namespace facebook::react;

/// The bytes belong to JavaScript and may change after the call, so they are copied.
static NSData *VaultCopy(RCTArrayBuffer *buffer)
{
  return [NSData dataWithBytes:buffer.mutableBytes length:buffer.length];
}

/// JavaScript may change the bytes, so it gets its own.
static RCTArrayBuffer *VaultBuffer(NSData *data)
{
  if (!data) {
    [NSException raise:@"VaultNothing" format:@"There is no file"];
  }
  return [RCTArrayBuffer arrayBufferWithCopiedBytes:data.bytes length:data.length];
}

static void (^VaultRefusal(RCTPromiseRejectBlock reject))(NSString *)
{
  return ^(NSString *code) {
    reject(code, code, nil);
  };
}

static NSString *VaultText(NSString *text)
{
  if (!text) {
    [NSException raise:@"VaultFailed" format:@"failed"];
  }
  return text;
}

@implementation VaultFiles {
  VaultFilesHost *_host;
}

+ (NSString *)moduleName
{
  return @"VaultFiles";
}

- (instancetype)init
{
  if (self = [super init]) {
    __weak VaultFiles *weakSelf = self;
    _host = [[VaultFilesHost alloc] initOnArrived:^{
      [weakSelf arrived];
    }];
  }
  return self;
}

/// A file may be shared before any screen listens. The screens then ask by themselves.
- (void)arrived
{
  if (_eventEmitterCallback) {
    [self emitOnArrived];
  }
}

- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

- (std::shared_ptr<TurboModule>)getTurboModule:(const ObjCTurboModule::InitParams &)params
{
  return std::make_shared<NativeVaultFilesSpecJSI>(params);
}

- (void)invalidate
{
  [_host close];
}

- (void)pick:(NSString *)what resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host pick:what :resolve :VaultRefusal(reject)];
}

- (void)fetch:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host fetch:resolve :VaultRefusal(reject)];
}

- (RCTArrayBuffer *)fetched
{
  return VaultBuffer([_host fetched]);
}

- (void)forget
{
  [_host forget];
}

- (void)page:(RCTArrayBuffer *)file
    password:(NSString *)password
       index:(double)index
       width:(double)width
     resolve:(RCTPromiseResolveBlock)resolve
      reject:(RCTPromiseRejectBlock)reject
{
  [_host page:VaultCopy(file)
      password:password
         index:(NSInteger)index
         width:(NSInteger)width:resolve:VaultRefusal(reject)];
}

- (void)details:(RCTArrayBuffer *)file
       password:(NSString *)password
        resolve:(RCTPromiseResolveBlock)resolve
         reject:(RCTPromiseRejectBlock)reject
{
  [_host details:VaultCopy(file) password:password:resolve:VaultRefusal(reject)];
}

- (void)share:(RCTArrayBuffer *)file
         name:(NSString *)name
      resolve:(RCTPromiseResolveBlock)resolve
       reject:(RCTPromiseRejectBlock)reject
{
  [_host share:VaultCopy(file) name:name:resolve:VaultRefusal(reject)];
}

- (void)shareCode:(NSArray *)rows
            words:(NSString *)words
             name:(NSString *)name
          resolve:(RCTPromiseResolveBlock)resolve
           reject:(RCTPromiseRejectBlock)reject
{
  [_host shareCode:rows words:words name:name:resolve:VaultRefusal(reject)];
}

- (void)pickCode:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host pickCode:resolve :VaultRefusal(reject)];
}

- (void)saveBackup:(NSString *)name resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host saveBackup:name :resolve :VaultRefusal(reject)];
}

- (void)chooseBackup:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host chooseBackup:resolve :VaultRefusal(reject)];
}

- (void)dropBackups
{
  [_host dropBackups];
}

- (NSNumber *)hasVault
{
  return @([_host hasVault]);
}

@end

@implementation VaultHelp {
  VaultHelpHost *_host;
}

+ (NSString *)moduleName
{
  return @"VaultHelp";
}

/// iOS measures the position only for a listener made on the main thread.
+ (BOOL)requiresMainQueueSetup
{
  return YES;
}

- (instancetype)init
{
  if (self = [super init]) {
    __weak VaultHelp *weakSelf = self;
    _host = [[VaultHelpHost alloc] initOnPosition:^(NSDictionary *fix) {
      [weakSelf measured:fix];
    }];
  }
  return self;
}

- (void)measured:(NSDictionary *)fix
{
  if (_eventEmitterCallback) {
    [self emitOnPosition:fix];
  }
}

- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

- (std::shared_ptr<TurboModule>)getTurboModule:(const ObjCTurboModule::InitParams &)params
{
  return std::make_shared<NativeVaultHelpSpecJSI>(params);
}

- (void)invalidate
{
  VaultHelpHost *host = _host;
  dispatch_async(dispatch_get_main_queue(), ^{
    [host stopPosition];
  });
}

- (void)dial:(NSString *)number resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host dial:number :resolve :VaultRefusal(reject)];
}

- (void)message:(NSArray *)numbers
           text:(NSString *)text
        resolve:(RCTPromiseResolveBlock)resolve
         reject:(RCTPromiseRejectBlock)reject
{
  [_host message:numbers text:text:resolve:VaultRefusal(reject)];
}

- (void)pickContact:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host pickContact:resolve :VaultRefusal(reject)];
}

- (NSString *)positionState
{
  return _host.positionState;
}

- (void)startPosition
{
  [_host startPosition];
}

- (void)stopPosition
{
  [_host stopPosition];
}

- (void)askPosition:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host askPosition:resolve];
}

@end

@implementation VaultReminders {
  VaultRemindersHost *_host;
}

+ (NSString *)moduleName
{
  return @"VaultReminders";
}

- (instancetype)init
{
  if (self = [super init]) {
    _host = [VaultRemindersHost new];
  }
  return self;
}

- (std::shared_ptr<TurboModule>)getTurboModule:(const ObjCTurboModule::InitParams &)params
{
  return std::make_shared<NativeVaultRemindersSpecJSI>(params);
}

- (void)set:(NSArray *)expiries
{
  [_host set:expiries];
}

- (NSNumber *)allowed
{
  return @(_host.allowed);
}

- (void)ask:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host ask:resolve];
}

@end

@implementation VaultRoutes {
  RoutePlanner *_planner;
  dispatch_queue_t _worker;
}

+ (NSString *)moduleName
{
  return @"VaultRoutes";
}

- (instancetype)init
{
  if (self = [super init]) {
    NSURL *map = [NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"map" isDirectory:YES];
    _planner = [[RoutePlanner alloc] initWithMap:map];
    _worker = dispatch_queue_create("vault.routes", DISPATCH_QUEUE_SERIAL);
  }
  return self;
}

- (std::shared_ptr<TurboModule>)getTurboModule:(const ObjCTurboModule::InitParams &)params
{
  return std::make_shared<NativeVaultRoutesSpecJSI>(params);
}

- (void)route:(double)fromLatitude
    fromLongitude:(double)fromLongitude
          heading:(double)heading
       toLatitude:(double)toLatitude
      toLongitude:(double)toLongitude
          resolve:(RCTPromiseResolveBlock)resolve
           reject:(RCTPromiseRejectBlock)reject
{
  RoutePlanner *planner = _planner;
  dispatch_async(_worker, ^{
    @autoreleasepool {
      NSString *code = nil;
      NSString *answer = [planner routeFromLatitude:fromLatitude
                                          longitude:fromLongitude
                                            heading:heading
                                         toLatitude:toLatitude
                                          longitude:toLongitude
                                               code:&code];
      if (answer) {
        resolve(answer);
      } else {
        reject(code, code, nil);
      }
    }
  });
}

- (void)keepAwake:(BOOL)on
{
  dispatch_async(dispatch_get_main_queue(), ^{
    UIApplication.sharedApplication.idleTimerDisabled = on;
  });
}

@end

@implementation VaultSync {
  VaultSyncHost *_host;
}

+ (NSString *)moduleName
{
  return @"VaultSync";
}

- (instancetype)init
{
  if (self = [super init]) {
    _host = [VaultSyncHost new];
  }
  return self;
}

- (std::shared_ptr<TurboModule>)getTurboModule:(const ObjCTurboModule::InitParams &)params
{
  return std::make_shared<NativeVaultSyncSpecJSI>(params);
}

- (void)invalidate
{
  [_host close];
}

- (NSDictionary *)server
{
  return _host.address;
}

- (void)send:(RCTArrayBuffer *)file
     fileKey:(NSString *)fileKey
        path:(NSString *)path
     session:(NSString *)session
     resolve:(RCTPromiseResolveBlock)resolve
      reject:(RCTPromiseRejectBlock)reject
{
  [_host send:VaultCopy(file) fileKey:fileKey path:path session:session:resolve:VaultRefusal(reject)];
}

- (void)receive:(NSString *)path
        fileKey:(NSString *)fileKey
        session:(NSString *)session
        resolve:(RCTPromiseResolveBlock)resolve
         reject:(RCTPromiseRejectBlock)reject
{
  [_host receive:path fileKey:fileKey session:session:resolve:VaultRefusal(reject)];
}

- (RCTArrayBuffer *)received
{
  return VaultBuffer([_host received]);
}

- (NSString *)signKey:(NSString *)secret
{
  return VaultText([_host signKey:secret error:nil]);
}

- (NSString *)sign:(NSString *)secret text:(NSString *)text
{
  return VaultText([_host sign:secret text:text error:nil]);
}

- (NSNumber *)isSigned:(NSString *)key text:(NSString *)text signature:(NSString *)signature
{
  return @([_host isSigned:key text:text signature:signature]);
}

- (NSString *)boxKey:(NSString *)secret
{
  return VaultText([_host boxKey:secret error:nil]);
}

- (NSString *)agree:(NSString *)secret key:(NSString *)key
{
  return VaultText([_host agree:secret key:key error:nil]);
}

- (void)scan:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_host scan:resolve :VaultRefusal(reject)];
}

@end
