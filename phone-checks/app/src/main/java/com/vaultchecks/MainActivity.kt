package com.vaultchecks

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.text.InputType
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.io.File
import kotlin.concurrent.thread

/** A throwaway app for step 1 of ADR-0002. Each part answers one question about what a phone allows. */
class MainActivity : Activity() {
    private lateinit var shared: TextView
    private lateinit var password: EditText
    private lateinit var unlock: Button
    private lateinit var route: TextView
    private lateinit var number: EditText
    private lateinit var sms: TextView
    private var file: File? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val page = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(48, 48, 48, 48) }
        fun text(s: String, size: Float = 18f) = TextView(this).apply { text = s; textSize = size; setPadding(0, 16, 0, 16) }.also(page::addView)
        fun button(s: String, act: () -> Unit) = Button(this).apply { text = s; textSize = 18f; minHeight = 140; setOnClickListener { act() } }.also(page::addView)
        fun field(hint: String, type: Int) = EditText(this).apply { this.hint = hint; inputType = type; textSize = 18f; minHeight = 140 }.also(page::addView)

        text("Vault Checks", 28f)
        text("1 and 2. Share a file and read it", 22f)
        shared = text("Open a PDF or picture in another app, press Share and choose Vault Checks.")
        password = field("PDF password", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD).apply { visibility = View.GONE }
        unlock = button("OPEN LOCKED PDF") { readShared(password.text.toString()) }.apply { visibility = View.GONE }
        text("3. Route without a network", 22f)
        button("FIND A ROUTE") { findRoute() }
        route = text("Sabarmati to Civil Hospital, Ahmedabad.")
        text("4. Send a text message", 22f)
        number = field("A relative's mobile number", InputType.TYPE_CLASS_PHONE)
        button("SEND TEST MESSAGE") { sendSms() }
        sms = text("Your phone plan may charge for one message.")

        setContentView(ScrollView(this).apply {
            isVerticalScrollBarEnabled = false
            fitsSystemWindows = true
            addView(page)
        })
        if (state == null) receive(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        receive(intent)
    }

    private fun receive(intent: Intent) {
        if (intent.action != Intent.ACTION_SEND) return
        val uri = intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java) ?: return run { shared.text = "FAIL: no file came with it." }
        shared.text = "Reading…"
        work(shared) {
            file = FileReader(this).copyIn(uri)
            runOnUiThread { readShared("") }
            null
        }
    }

    private fun readShared(pass: String) {
        val f = file ?: return
        work(shared) {
            try {
                val start = System.nanoTime()
                val read = FileReader(this).read(f, pass)
                val ms = (System.nanoTime() - start) / 1_000_000
                val d = DetailReader.read(read.text)
                showLock(false)
                "PASS: file received (${f.length() / 1024} KB).\nHow: ${read.how}, in $ms ms.\nKind: ${d.kind?.label ?: "not recognised"}\n" +
                    "Number: ${d.number ?: "not found"}\nExpires: ${d.expiry ?: "not found"}\n${d.note.orEmpty()}\n\nText read:\n${read.text.take(1500)}"
            } catch (_: LockedPdf) {
                showLock(true)
                if (pass.isEmpty()) "File received. This PDF is locked: type its password below." else "That password did not open it."
            }
        }
    }

    private fun showLock(on: Boolean) = runOnUiThread {
        listOf(password, unlock).forEach { it.visibility = if (on) View.VISIBLE else View.GONE }
        if (!on) password.text.clear()
    }

    private fun findRoute() {
        route.text = "Working…"
        work(route) {
            val r = OfflineRoute(this).find(23.0706 to 72.5880, 23.0525 to 72.6035)
            "PASS: %.1f km, %d min, worked out in %d ms.\n\n".format(r.km, r.minutes, r.tookMs) + r.steps.mapIndexed { i, s -> "${i + 1}. $s" }.joinToString("\n")
        }
    }

    private fun sendSms() {
        val check = SmsCheck(this)
        if (!check.allowed(number.text.toString())) return run { sms.text = "Type a full mobile number. Short and emergency numbers are refused." }
        if (checkSelfPermission(Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) {
            return requestPermissions(arrayOf(Manifest.permission.SEND_SMS), 1)
        }
        sms.text = "Sending…"
        check.send(number.text.toString()) { sms.text = it }
    }

    override fun onRequestPermissionsResult(code: Int, names: Array<out String>, results: IntArray) {
        if (results.firstOrNull() == PackageManager.PERMISSION_GRANTED) sendSms() else sms.text = "The phone did not allow it. This is the setting the plan warned about."
    }

    /** Runs [job] off the main thread and shows its answer, or what went wrong. */
    private fun work(out: TextView, job: () -> String?) {
        thread {
            val answer = try { job() } catch (e: Throwable) { "FAIL: ${e.javaClass.simpleName}: ${e.message}" }
            if (answer != null) runOnUiThread { out.text = answer }
        }
    }
}
