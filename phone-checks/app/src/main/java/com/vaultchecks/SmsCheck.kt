package com.vaultchecks

import android.content.Context
import android.content.Intent
import android.net.Uri

/** Opens the phone's messaging app with a test message written. The person presses send there. */
class SmsCheck(private val context: Context) {
    private fun split(numbers: String) = numbers.split(",").map { it.trim() }.filter { it.isNotEmpty() }

    /** Emergency and other short numbers are refused: this check is only for relatives' numbers. */
    fun allowed(numbers: String): Boolean = split(numbers).let { list ->
        list.isNotEmpty() && list.all { n -> n.count(Char::isDigit) >= 10 && n.all { it.isDigit() || it in "+ -" } }
    }

    fun open(numbers: String) {
        require(allowed(numbers))
        val to = split(numbers).joinToString(";") { it.filterNot { c -> c in " -" } }
        context.startActivity(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:$to")).putExtra("sms_body", "Test from Vault. Nothing is wrong."))
    }
}
