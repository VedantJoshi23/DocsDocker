package com.vaultapp.routes

import android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.UiThreadUtil
import com.valhalla.valhalla.ValhallaException
import com.vaultapp.specs.NativeVaultRoutesSpec
import java.util.concurrent.Executors

class VaultRoutesModule(private val context: ReactApplicationContext) : NativeVaultRoutesSpec(context) {
  private val worker = Executors.newSingleThreadExecutor()
  private val planner = RoutePlanner(context)

  override fun route(
      fromLatitude: Double,
      fromLongitude: Double,
      heading: Double,
      toLatitude: Double,
      toLongitude: Double,
      promise: Promise,
  ) {
    worker.execute {
      try {
        promise.resolve(planner.route(fromLatitude, fromLongitude, heading, toLatitude, toLongitude))
      } catch (e: Throwable) {
        // Only a code: the planner's own words may hold the position.
        val code = if (e is ValhallaException) "no_route" else "no_map"
        promise.reject(code, code)
      }
    }
  }

  override fun keepAwake(on: Boolean) {
    UiThreadUtil.runOnUiThread {
      val window = context.currentActivity?.window ?: return@runOnUiThread
      if (on) window.addFlags(FLAG_KEEP_SCREEN_ON) else window.clearFlags(FLAG_KEEP_SCREEN_ON)
    }
  }

  override fun invalidate() {
    worker.execute(planner::close)
    worker.shutdown()
    super.invalidate()
  }
}
