package com.vaultchecks

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.telephony.SmsManager

/** Sends one test message and reports what the phone said. */
class SmsCheck(private val context: Context) {
    /** Emergency and other short numbers are refused: this check is only for a relative's number. */
    fun allowed(number: String): Boolean = number.count(Char::isDigit) >= 10 && number.all { it.isDigit() || it in "+ -" }

    fun send(number: String, done: (String) -> Unit) {
        require(allowed(number))
        val action = "com.vaultchecks.SMS_SENT"
        context.registerReceiver(object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                context.unregisterReceiver(this)
                done(if (resultCode == Activity.RESULT_OK) "PASS: the phone sent it." else "FAIL: not sent (code $resultCode).")
            }
        }, IntentFilter(action), Context.RECEIVER_NOT_EXPORTED)
        val sent = PendingIntent.getBroadcast(context, 0, Intent(action).setPackage(context.packageName), PendingIntent.FLAG_IMMUTABLE)
        context.getSystemService(SmsManager::class.java).sendTextMessage(number, null, "Test from Vault. Nothing is wrong.", sent, null)
    }
}
