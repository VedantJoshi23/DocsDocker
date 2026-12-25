package com.vaultapp

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.vaultapp.files.VaultFilesModule
import com.vaultapp.help.VaultHelpModule
import com.vaultapp.reminders.VaultRemindersModule
import com.vaultapp.routes.VaultRoutesModule
import com.vaultapp.specs.NativeVaultFilesSpec
import com.vaultapp.specs.NativeVaultHelpSpec
import com.vaultapp.specs.NativeVaultRemindersSpec
import com.vaultapp.specs.NativeVaultRoutesSpec
import com.vaultapp.specs.NativeVaultSpeechSpec
import com.vaultapp.specs.NativeVaultSyncSpec
import com.vaultapp.speech.VaultSpeechModule
import com.vaultapp.sync.VaultSyncModule

/** Oritra's own Android code. */
class VaultPackage : BaseReactPackage() {

  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      when (name) {
        NativeVaultSpeechSpec.NAME -> VaultSpeechModule(reactContext)
        NativeVaultFilesSpec.NAME -> VaultFilesModule(reactContext)
        NativeVaultHelpSpec.NAME -> VaultHelpModule(reactContext)
        NativeVaultRemindersSpec.NAME -> VaultRemindersModule(reactContext)
        NativeVaultRoutesSpec.NAME -> VaultRoutesModule(reactContext)
        NativeVaultSyncSpec.NAME -> VaultSyncModule(reactContext)
        else -> null
      }

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    listOf(
        NativeVaultSpeechSpec.NAME,
        NativeVaultFilesSpec.NAME,
        NativeVaultHelpSpec.NAME,
        NativeVaultRemindersSpec.NAME,
        NativeVaultRoutesSpec.NAME,
        NativeVaultSyncSpec.NAME,
    ).associateWith {
      ReactModuleInfo(
          name = it,
          className = it,
          canOverrideExistingModule = false,
          needsEagerInit = false,
          isCxxModule = false,
          isTurboModule = true,
      )
    }
  }
}
