package com.vaultapp

import android.graphics.Bitmap
import android.os.Handler
import android.os.Looper
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.maplibre.android.MapLibre
import org.maplibre.android.camera.CameraPosition
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.maps.Style
import org.maplibre.android.snapshotter.MapSnapshotter

/** Draws the saved map with the app's own style, without a screen. */
@RunWith(AndroidJUnit4::class)
class MapCheck {
  private val tests = InstrumentationRegistry.getInstrumentation()
  private val app = tests.targetContext.applicationContext

  @Test
  fun theMapIsDrawnWithoutTheInternet() {
    assumeTrue(app.packageName.endsWith(".check"))
    val style = tests.context.assets.open("map-style.json").bufferedReader().use { it.readText() }
    for (zoom in listOf(11.0, 15.5)) {
      val picture = draw(style, zoom)
      File(app.externalCacheDir, "map-$zoom.png").outputStream().use {
        picture.compress(Bitmap.CompressFormat.PNG, 100, it)
      }
      val pixels = IntArray(picture.width * picture.height)
      picture.getPixels(pixels, 0, picture.width, 0, 0, picture.width, picture.height)
      val ground = pixels.toList().groupingBy { it }.eachCount().values.max()
      val drawn = 100 - 100 * ground / pixels.size
      println("MapCheck: at zoom $zoom, $drawn% is not plain ground")
      assertTrue("at zoom $zoom only $drawn% is drawn", drawn > 5)
      val wet = 100 * pixels.count { it == WATER } / pixels.size
      println("MapCheck: at zoom $zoom, $wet% is water")
      assertTrue("at zoom $zoom, $wet% of a dry city is water", wet < 12)
    }
  }

  private fun draw(style: String, zoom: Double): Bitmap {
    val done = CountDownLatch(1)
    var picture: Bitmap? = null
    var problem: String? = null
    lateinit var snapshotter: MapSnapshotter
    Handler(Looper.getMainLooper()).post {
      MapLibre.getInstance(app)
      val middle = CameraPosition.Builder().target(LatLng(23.0258, 72.5873)).zoom(zoom).build()
      val options =
          MapSnapshotter.Options(400, 300)
              .withPixelRatio(2f)
              .withLogo(false)
              .withStyleBuilder(Style.Builder().fromJson(style))
              .withCameraPosition(middle)
      snapshotter = MapSnapshotter(app, options)
      snapshotter.start({
        picture = it.bitmap
        done.countDown()
      }) {
        problem = it
        done.countDown()
      }
    }
    assertTrue("no picture within 20 seconds", done.await(20, TimeUnit.SECONDS))
    assertNull(problem)
    return picture!!
  }

  private companion object {
    /** The colour of the layer "water" in src/map/style.ts. */
    const val WATER = 0xFFBCD7EE.toInt()
  }
}
