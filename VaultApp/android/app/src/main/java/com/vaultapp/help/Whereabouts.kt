package com.vaultapp.help

import android.Manifest.permission.ACCESS_COARSE_LOCATION
import android.Manifest.permission.ACCESS_FINE_LOCATION
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.Looper
import android.os.SystemClock
import androidx.core.content.ContextCompat
import androidx.core.location.LocationManagerCompat

/** One measured position. [measuredAt] is on the clock that nobody can set. */
data class Fix(val latitude: Double, val longitude: Double, val accuracy: Float, val measuredAt: Long)

/** A rough new position does not replace a good one that is still fresh. */
fun isBetter(new: Fix, old: Fix?): Boolean =
    old == null ||
        new.measuredAt - old.measuredAt > 30_000 ||
        (new.measuredAt >= old.measuredAt && new.accuracy <= old.accuracy * 1.5f)

/** Where the phone is, from every source it has. Nothing leaves the phone. */
class Whereabouts(private val context: Context, private val onFix: (Fix) -> Unit) : LocationListener {
  private val manager = context.getSystemService(LocationManager::class.java)
  private var best: Fix? = null
  private var running = false

  private fun has(permission: String) =
      ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED

  val state: String
    get() =
        when {
          !has(ACCESS_COARSE_LOCATION) && !has(ACCESS_FINE_LOCATION) -> "notAllowed"
          !LocationManagerCompat.isLocationEnabled(manager) -> "off"
          else -> "allowed"
        }

  /** Again after the permission or the phone's switch has changed. */
  fun start() {
    if (running) stop()
    if (state != "allowed") return
    running = true
    best = null
    for (source in sources()) {
      // Refused for exact sources when only the rough position is allowed.
      try {
        manager.getLastKnownLocation(source)?.let(::onLocationChanged)
        manager.requestLocationUpdates(source, EVERY_MS, 0f, this, Looper.getMainLooper())
      } catch (_: SecurityException) {}
    }
  }

  fun stop() {
    running = false
    manager.removeUpdates(this)
  }

  private fun sources(): List<String> {
    val wanted = mutableListOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) wanted += LocationManager.FUSED_PROVIDER
    return wanted.filter(manager.allProviders::contains)
  }

  override fun onLocationChanged(location: Location) {
    if (!location.hasAccuracy()) return
    val fix =
        Fix(location.latitude, location.longitude, location.accuracy, location.elapsedRealtimeNanos / 1_000_000)
    if (isBetter(fix, best)) {
      best = fix
      onFix(fix)
    }
  }

  // Older phones call these, and would crash without them.
  override fun onProviderEnabled(provider: String) = Unit
  override fun onProviderDisabled(provider: String) = Unit
  @Deprecated("Called only before Android 10")
  override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) = Unit

  companion object {
    private const val EVERY_MS = 2_000L

    /** The same moment on the ordinary clock. */
    fun clockTime(fix: Fix): Long =
        System.currentTimeMillis() - (SystemClock.elapsedRealtime() - fix.measuredAt)
  }
}
