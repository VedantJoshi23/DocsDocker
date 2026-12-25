package com.vaultapp.files

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage

/** The code with which relatives join, as a picture that can be sent and read again. */
object CodePicture {
  private const val WIDTH = 1080
  /** Readers need a light edge of four squares. */
  private const val EDGE = 4
  private const val READING_WIDTH = 2000

  /** [rows] has a 1 for every dark square. [words] go below it, the first line larger. */
  fun draw(rows: List<String>, words: String): Bitmap {
    val square = WIDTH / (rows.size + 2 * EDGE)
    val start = (WIDTH - rows.size * square) / 2
    val name = lines(words.substringBefore('\n'), 52f, bold = true)
    val rest = lines(words.substringAfter('\n', ""), 38f, bold = false)
    val below = start + rows.size * square + EDGE * square
    val picture = Bitmap.createBitmap(WIDTH, below + name.height + rest.height + start, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(picture)
    canvas.drawColor(Color.WHITE)
    val ink = Paint().apply { color = Color.BLACK }
    rows.forEachIndexed { y, row ->
      row.forEachIndexed { x, dark ->
        if (dark == '1') {
          val left = (start + x * square).toFloat()
          val top = (start + y * square).toFloat()
          canvas.drawRect(left, top, left + square, top + square, ink)
        }
      }
    }
    canvas.translate((WIDTH - name.width) / 2f, below.toFloat())
    name.draw(canvas)
    canvas.translate(0f, name.height.toFloat())
    rest.draw(canvas)
    return picture
  }

  private fun lines(text: String, size: Float, bold: Boolean): StaticLayout {
    val paint =
        TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.BLACK
          textSize = size
          isFakeBoldText = bold
        }
    return StaticLayout.Builder.obtain(text, 0, text.length, paint, WIDTH - 120)
        .setAlignment(Layout.Alignment.ALIGN_CENTER)
        .setLineSpacing(0f, 1.2f)
        .build()
  }

  /** What every code in the picture says. Read on this phone. Slow: not for the main thread. */
  fun read(context: Context, bytes: ByteArray): List<String> {
    val picture = Document(context, bytes).page(0, READING_WIDTH).picture
    val onlyThese = BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()
    return BarcodeScanning.getClient(onlyThese).use { reader ->
      Tasks.await(reader.process(InputImage.fromBitmap(picture, 0))).mapNotNull { it.rawValue }
    }
  }
}
