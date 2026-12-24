package com.vaultapp.routes

import android.content.Context
import com.valhalla.valhalla.Valhalla
import java.io.Closeable
import java.io.File
import org.json.JSONArray
import org.json.JSONObject

/** Works out routes from the road data inside the app, with no network. */
class RoutePlanner(private val context: Context) : Closeable {
  private var planner: Valhalla? = null

  /** [heading] is where the car is facing in degrees, or negative if unknown. */
  fun route(fromLat: Double, fromLon: Double, heading: Double, toLat: Double, toLon: Double): String {
    val from = place(fromLat, fromLon)
    if (heading >= 0) from.put("heading", heading.toInt() % 360)
    val request =
        JSONObject()
            .put("locations", JSONArray(listOf(from, place(toLat, toLon))))
            .put("costing", "auto")
            .put("units", "kilometers")
            .put("language", "en-US")
    return open().routeRaw(request.toString())
  }

  private fun place(lat: Double, lon: Double) = JSONObject().put("lat", lat).put("lon", lon)

  private fun open(): Valhalla {
    planner?.let { return it }
    val settings = JSONObject(context.assets.open("map/routes.json").bufferedReader().use { it.readText() })
    settings
        .getJSONObject("mjolnir")
        .put("tile_extract", roads().absolutePath)
        .put("tile_dir", File(folder, "none").absolutePath)
    val file = File(folder, "routes.json").apply { writeText(settings.toString()) }
    return Valhalla(file.absolutePath).also { planner = it }
  }

  private val folder = File(context.noBackupFilesDir, "map").apply { mkdirs() }

  /** The planner needs a real file, so the road data is unpacked once for each version of the app. */
  private fun roads(): File {
    val installed = context.packageManager.getPackageInfo(context.packageName, 0).lastUpdateTime
    val file = File(folder, "routes-$installed.tar")
    if (!file.exists()) {
      folder.listFiles()?.forEach { it.delete() }
      val half = File(folder, "unpacking")
      context.assets.open("map/routes.tar").use { from -> half.outputStream().use { from.copyTo(it) } }
      check(half.renameTo(file)) { "The road data could not be stored" }
    }
    return file
  }

  override fun close() {
    planner?.close()
    planner = null
  }
}
