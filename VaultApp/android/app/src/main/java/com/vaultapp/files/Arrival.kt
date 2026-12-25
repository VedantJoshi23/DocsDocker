package com.vaultapp.files

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.core.content.IntentCompat

/**
 * The file another app shared, or the person picked, until it is saved or turned down. Only its
 * address is kept: the vault may still be closed, and nothing may be written down unencrypted.
 */
object Arrival {
  class File(val uri: Uri, val from: String?)

  @Volatile
  var waiting: File? = null
    private set

  var onArrived: (() -> Unit)? = null

  /** Takes what was shared, if [intent] shares something. */
  fun receive(activity: Activity, intent: Intent?) {
    if (intent?.action != Intent.ACTION_SEND) return
    // Opened again from the recent apps: this share was dealt with before.
    if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
    val uri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java)
    offer(activity, uri, sender(activity))
  }

  fun offer(activity: Activity, uri: Uri?, from: String?) {
    // Another app could name one of Oritra's own files, to get it shown or passed on.
    if (uri?.scheme != "content") return
    if (uri.authority.orEmpty().substringAfterLast('@').startsWith(activity.packageName)) return
    put(File(uri, from))
  }

  internal fun put(file: File) {
    waiting = file
    onArrived?.invoke()
  }

  fun forget() {
    waiting = null
  }

  private fun sender(activity: Activity): String? {
    val app = activity.referrer?.takeIf { it.scheme == "android-app" }?.host ?: return null
    if (app == activity.packageName) return null
    val apps = activity.packageManager
    return try {
      apps.getApplicationLabel(apps.getApplicationInfo(app, 0)).toString()
    } catch (_: PackageManager.NameNotFoundException) {
      null
    }
  }
}
