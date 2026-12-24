package com.vaultchecks

import android.content.Context
import com.valhalla.valhalla.Valhalla
import java.io.File
import org.json.JSONArray
import org.json.JSONObject

data class Route(val km: Double, val minutes: Int, val steps: List<String>, val tookMs: Long)

/** Works out a route from map data stored inside the app. */
class OfflineRoute(private val context: Context) {
    fun find(from: Pair<Double, Double>, to: Pair<Double, Double>): Route {
        val tiles = File(context.filesDir, "routes.tar")
        val size = context.assets.openFd("routes.tar").use { it.length }
        if (tiles.length() != size) context.assets.open("routes.tar").use { i -> tiles.outputStream().use { i.copyTo(it) } }
        val config = JSONObject(context.assets.open("valhalla.json").bufferedReader().use { it.readText() })
        config.getJSONObject("mjolnir").put("tile_extract", tiles.absolutePath).put("tile_dir", File(context.filesDir, "none").absolutePath)
        val configFile = File(context.filesDir, "valhalla.json").apply { writeText(config.toString()) }
        val request = JSONObject()
            .put("locations", JSONArray(listOf(from, to).map { JSONObject().put("lat", it.first).put("lon", it.second) }))
            .put("costing", "auto").put("units", "kilometers").put("language", "en-US")
        Valhalla(configFile.absolutePath).use { planner ->
            val start = System.nanoTime()
            val answer = JSONObject(planner.routeRaw(request.toString()))
            val took = (System.nanoTime() - start) / 1_000_000
            val trip = answer.optJSONObject("trip") ?: error("No route: ${answer.optString("message")}")
            val summary = trip.getJSONObject("summary")
            val steps = trip.getJSONArray("legs").getJSONObject(0).getJSONArray("maneuvers")
            return Route(
                summary.getDouble("length"),
                Math.round(summary.getDouble("time") / 60).toInt(),
                (0 until steps.length()).map { steps.getJSONObject(it).getString("instruction") },
                took,
            )
        }
    }
}
