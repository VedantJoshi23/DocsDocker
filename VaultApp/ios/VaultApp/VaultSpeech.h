#import <VaultSpecs/VaultSpecs.h>

/// On-device-first speech recognition and spoken read-back. One module owns
/// both because they share the app's single audio session.
@interface VaultSpeech : NativeVaultSpeechSpecBase <NativeVaultSpeechSpec>
@end
