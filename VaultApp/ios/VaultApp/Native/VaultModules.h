#import <VaultSpecs/VaultSpecs.h>

/// The parts of Oritra that are made for the iPhone, as the screens call them. Each hands on to
/// a Swift class with the same name and "Host".

@interface VaultFiles : NativeVaultFilesSpecBase <NativeVaultFilesSpec>
@end

@interface VaultHelp : NativeVaultHelpSpecBase <NativeVaultHelpSpec>
@end

@interface VaultReminders : NativeVaultRemindersSpecBase <NativeVaultRemindersSpec>
@end

@interface VaultRoutes : NativeVaultRoutesSpecBase <NativeVaultRoutesSpec>
@end

@interface VaultSync : NativeVaultSyncSpecBase <NativeVaultSyncSpec>
@end
