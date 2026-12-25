package com.vaultapp.reminders

import androidx.core.app.NotificationManagerCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.vaultapp.specs.NativeVaultRemindersSpec
import java.time.LocalDate

class VaultRemindersModule(private val context: ReactApplicationContext) :
    NativeVaultRemindersSpec(context) {

  override fun set(expiries: ReadableArray) =
      Reminders.set(context, (0 until expiries.size()).map { LocalDate.parse(expiries.getString(it)) })

  override fun allowed(): Boolean = NotificationManagerCompat.from(context).areNotificationsEnabled()

  override fun ask(promise: Promise) = promise.resolve(allowed())
}
