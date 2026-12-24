package com.vaultapp.files

import kotlin.math.cos
import kotlin.math.sin

/** One line of text found in a picture, by the middle of its box. [angle] is its tilt in degrees. */
data class Piece(val text: String, val x: Float, val y: Float, val height: Float, val angle: Float)

/** Puts a label on the left and its value on the right back into one row, even when the picture is tilted. */
object Rows {
    fun join(pieces: List<Piece>): String {
        if (pieces.isEmpty()) return ""
        val tilt = Math.toRadians(pieces.map { it.angle }.sorted()[pieces.size / 2].toDouble())
        val level = pieces.map { it.copy(x = (it.x * cos(tilt) + it.y * sin(tilt)).toFloat(), y = (it.y * cos(tilt) - it.x * sin(tilt)).toFloat()) }
        val rows = mutableListOf<MutableList<Piece>>()
        level.sortedBy { it.y }.forEach { p ->
            val row = rows.lastOrNull()?.takeIf { p.y - it.last().y < p.height / 2 }
            if (row != null) row += p else rows += mutableListOf(p)
        }
        return rows.joinToString("\n") { row -> row.sortedBy { it.x }.joinToString(" ") { it.text } }
    }
}
