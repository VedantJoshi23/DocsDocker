package com.vaultapp.help

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.ContactsContract.CommonDataKinds.Phone
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.vaultapp.specs.NativeVaultHelpSpec

/** Calls, the help message and the phone's position. The person always does the last step. */
class VaultHelpModule(private val context: ReactApplicationContext) :
    NativeVaultHelpSpec(context), ActivityEventListener, LifecycleEventListener {

  private val main = Handler(Looper.getMainLooper())
  private var picking: Promise? = null
  /** The screen in front wants the position. Only used on the main thread. */
  private var watching = false
  private val whereabouts = Whereabouts(context) { fix ->
    emitOnPosition(
        Arguments.createMap().apply {
          putDouble("latitude", fix.latitude)
          putDouble("longitude", fix.longitude)
          putDouble("accuracy", fix.accuracy.toDouble())
          putDouble("time", Whereabouts.clockTime(fix).toDouble())
        })
  }

  init {
    context.addActivityEventListener(this)
    context.addLifecycleEventListener(this)
  }

  override fun invalidate() {
    context.removeActivityEventListener(this)
    context.removeLifecycleEventListener(this)
    main.post { whereabouts.stop() }
    super.invalidate()
  }

  override fun dial(number: String, promise: Promise) =
      open(Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", number, null)), promise)

  override fun message(numbers: ReadableArray, text: String, promise: Promise) {
    val to = (0 until numbers.size()).joinToString(";") { Uri.encode(numbers.getString(it).orEmpty()) }
    open(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:$to")).putExtra("sms_body", text), promise)
  }

  private fun open(intent: Intent, promise: Promise) {
    try {
      val activity = context.currentActivity ?: throw ActivityNotFoundException()
      activity.startActivity(intent)
      promise.resolve(null)
    } catch (_: ActivityNotFoundException) {
      promise.reject(NO_APP, NO_APP)
    }
  }

  override fun pickContact(promise: Promise) {
    picking?.resolve(null)
    picking = promise
    try {
      val activity = context.currentActivity ?: throw ActivityNotFoundException()
      activity.startActivityForResult(Intent(Intent.ACTION_PICK, Phone.CONTENT_URI), PICK_CONTACT)
    } catch (_: ActivityNotFoundException) {
      picking = null
      promise.reject(NO_APP, NO_APP)
    }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != PICK_CONTACT) return
    val promise = picking ?: return
    picking = null
    val uri = data?.data.takeIf { resultCode == Activity.RESULT_OK } ?: return promise.resolve(null)
    // Android lets Oritra read this one entry, without access to the others.
    val picked = runCatching {
      context.contentResolver.query(uri, arrayOf(Phone.DISPLAY_NAME, Phone.NUMBER), null, null, null)?.use {
        if (!it.moveToFirst()) return@use null
        Arguments.createMap().apply {
          putString("name", it.getString(0).orEmpty())
          putString("phone", it.getString(1).orEmpty())
        }
      }
    }
    promise.resolve(picked.getOrNull())
  }

  override fun onNewIntent(intent: Intent) = Unit

  override fun positionState(): String = whereabouts.state

  override fun askPosition(promise: Promise) = promise.resolve(whereabouts.state == "allowed")

  override fun startPosition() {
    main.post {
      watching = true
      whereabouts.start()
    }
  }

  override fun stopPosition() {
    main.post {
      watching = false
      whereabouts.stop()
    }
  }

  // The position is never read behind another app.
  override fun onHostResume() {
    if (watching) whereabouts.start()
  }

  override fun onHostPause() = whereabouts.stop()

  override fun onHostDestroy() = whereabouts.stop()

  private companion object {
    const val PICK_CONTACT = 7201
    const val NO_APP = "no_app"
  }
}
