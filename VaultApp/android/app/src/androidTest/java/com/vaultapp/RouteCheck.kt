package com.vaultapp

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.valhalla.valhalla.ValhallaException
import com.vaultapp.routes.RoutePlanner
import org.json.JSONObject
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

/** Works out a way between two public places, from the road data inside the app. */
@RunWith(AndroidJUnit4::class)
class RouteCheck {
  private val app = InstrumentationRegistry.getInstrumentation().targetContext.applicationContext

  @Test
  fun aRouteIsFoundWithoutTheInternet() {
    assumeTrue(app.packageName.endsWith(".check"))
    RoutePlanner(app).use { planner ->
      val started = System.nanoTime()
      val first = trip(planner.route(23.0258, 72.5873, -1.0, 23.05219, 72.60395))
      val firstMs = (System.nanoTime() - started) / 1_000_000
      val km = first.getJSONObject("summary").getDouble("length")
      assertTrue("$km km", km > 3 && km < 10)
      val leg = first.getJSONArray("legs").getJSONObject(0)
      assertTrue("it has a line", leg.getString("shape").length > 50)
      val turns = leg.getJSONArray("maneuvers")
      assertTrue("it has turns", turns.length() > 3)
      for (i in 0 until turns.length()) {
        assertTrue("turn $i is in words", turns.getJSONObject(i).getString("instruction").isNotBlank())
      }

      // Asked again on the way, when the car faces north. The person is waiting for this one.
      val again = System.nanoTime()
      trip(planner.route(23.0300, 72.5900, 0.0, 23.05219, 72.60395))
      val againMs = (System.nanoTime() - again) / 1_000_000
      println("RouteCheck: first $firstMs ms, again $againMs ms, $km km")
      assertTrue("a new way took $againMs ms", againMs < 3_000)

      assertThrows(ValhallaException::class.java) { planner.route(23.0258, 72.5873, -1.0, 19.0, 73.0) }
    }
  }

  private fun trip(answer: String) = JSONObject(answer).getJSONObject("trip")
}
