package com.vaultapp

import android.os.Handler
import android.os.Looper
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.vaultapp.help.Fix
import com.vaultapp.help.Whereabouts
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

/** Reads the phone's position once. It is never printed, and nobody is called or written to. */
@RunWith(AndroidJUnit4::class)
class HelpCheck {
  private val tests = InstrumentationRegistry.getInstrumentation()
  private val app = tests.targetContext.applicationContext

  @Test
  fun aPositionArrivesOnceItIsAllowed() {
    assumeTrue(app.packageName.endsWith(".check"))
    val arrived = CountDownLatch(1)
    var first: Fix? = null
    val whereabouts = Whereabouts(app) {
      if (first == null) first = it
      arrived.countDown()
    }
    assertEquals("notAllowed", whereabouts.state)
    for (name in listOf("ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION")) {
      tests.uiAutomation.grantRuntimePermission(app.packageName, "android.permission.$name")
    }
    // Android gives a position only to an app on the screen. This check has no screen.
    tests.uiAutomation.adoptShellPermissionIdentity(
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
        "android.permission.ACCESS_BACKGROUND_LOCATION",
    )
    assumeTrue("Location is switched off on this phone", whereabouts.state == "allowed")
    val main = Handler(Looper.getMainLooper())
    main.post(whereabouts::start)
    try {
      assertTrue("no position within 40 seconds", arrived.await(40, TimeUnit.SECONDS))
      val fix = first!!
      assertTrue("the accuracy makes sense", fix.accuracy > 0 && fix.accuracy < 20_000)
      assertTrue("it is not from the future", Whereabouts.clockTime(fix) <= System.currentTimeMillis())
    } finally {
      main.post(whereabouts::stop)
      tests.uiAutomation.dropShellPermissionIdentity()
    }
  }
}
