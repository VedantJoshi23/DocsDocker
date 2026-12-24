package com.vaultapp.files

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.pdf.PdfRenderer
import android.media.ExifInterface
import android.os.Build
import android.os.ParcelFileDescriptor
import android.system.Os
import android.system.OsConstants
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.pdmodel.encryption.InvalidPasswordException
import com.tom_roush.pdfbox.text.PDFTextStripper
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** The PDF needs a password, or was given a wrong one. */
class LockedPdf : Exception()

/** Neither a PDF nor a picture this phone can show. */
class UnknownKind : Exception()

/** A document in memory. Slow: use it away from the main thread. */
class Document(private val context: Context, bytes: ByteArray, password: String = "") {
  val isPdf = isPdf(bytes)
  private val bytes = if (isPdf && password.isNotEmpty()) unlock(bytes, password) else bytes

  /** One page as a picture, and how many there are. */
  class Page(val picture: Bitmap, val count: Int)

  fun page(index: Int, width: Int): Page = if (isPdf) pdfPage(index, width) else Page(picture(width), 1)

  /** All the text that can be found, on this phone and without a network. */
  fun text(): String {
    if (!isPdf) return recognise(picture(READING_WIDTH))
    PDFBoxResourceLoader.init(context)
    val written =
        try {
          PDDocument.load(bytes).use { PDFTextStripper().apply { endPage = MAX_PAGES }.getText(it) }
        } catch (_: InvalidPasswordException) {
          throw LockedPdf()
        }
    if (written.count { it.isLetterOrDigit() } >= MIN_TEXT) return written
    // A scan: the pages are pictures. A card's back is often the second one.
    val first = page(0, READING_WIDTH)
    val pages = listOf(first.picture) + (1 until min(first.count, 2)).map { page(it, READING_WIDTH).picture }
    return pages.joinToString("\n") { recognise(it) }
  }

  private fun unlock(locked: ByteArray, password: String): ByteArray {
    PDFBoxResourceLoader.init(context)
    try {
      PDDocument.load(locked, password).use { pdf ->
        pdf.isAllSecurityToBeRemoved = true
        return ByteArrayOutputStream().also(pdf::save).toByteArray()
      }
    } catch (_: InvalidPasswordException) {
      throw LockedPdf()
    }
  }

  private fun pdfPage(index: Int, width: Int): Page {
    val pdf =
        try {
          PdfRenderer(inMemory())
        } catch (_: SecurityException) {
          throw LockedPdf()
        }
    pdf.use {
      it.openPage(index).use { page ->
        val scale = min(width.toFloat() / page.width, MAX_SIDE.toFloat() / page.height)
        val picture =
            Bitmap.createBitmap(
                max(1, (page.width * scale).roundToInt()),
                max(1, (page.height * scale).roundToInt()),
                Bitmap.Config.ARGB_8888,
            )
        picture.eraseColor(Color.WHITE)
        page.render(picture, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
        return Page(picture, it.pageCount)
      }
    }
  }

  /** Android draws PDFs only from a file. This one has no name and disappears when closed. */
  private fun inMemory(): ParcelFileDescriptor {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val memory = Os.memfd_create("page", 0)
      try {
        FileOutputStream(memory).write(bytes)
        Os.lseek(memory, 0, OsConstants.SEEK_SET)
        return ParcelFileDescriptor.dup(memory)
      } finally {
        Os.close(memory)
      }
    }
    val file = File.createTempFile("page", null, context.noBackupFilesDir)
    try {
      file.writeBytes(bytes)
      return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
    } finally {
      file.delete()
    }
  }

  /** The picture the right way up, no wider than [width]. */
  private fun picture(width: Int): Bitmap {
    val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, size)
    if (size.outWidth <= 0) throw UnknownKind()
    val turned = Matrix()
    val onItsSide = turn(turned)
    val across = if (onItsSide) size.outHeight else size.outWidth
    val down = if (onItsSide) size.outWidth else size.outHeight
    val scale = min(1f, min(width.toFloat() / across, MAX_SIDE.toFloat() / down))
    val options = BitmapFactory.Options().apply { inSampleSize = max(1, Integer.highestOneBit((1 / scale).toInt())) }
    val raw = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options) ?: throw UnknownKind()
    val rest = scale * options.inSampleSize
    if (rest < 1f) turned.postScale(rest, rest)
    return Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, turned, true)
  }

  /** Cameras store how the phone was held instead of turning the picture. */
  private fun turn(matrix: Matrix): Boolean {
    val held =
        runCatching {
              ExifInterface(ByteArrayInputStream(bytes))
                  .getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
            }
            .getOrDefault(ExifInterface.ORIENTATION_NORMAL)
    when (held) {
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.setScale(-1f, 1f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.setRotate(180f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.setScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> matrix.apply { setRotate(90f); postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.setRotate(90f)
      ExifInterface.ORIENTATION_TRANSVERSE -> matrix.apply { setRotate(-90f); postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.setRotate(-90f)
    }
    return held >= ExifInterface.ORIENTATION_TRANSPOSE
  }

  /** The Devanagari reader also reads English. There is none for Gujarati. */
  private fun recognise(picture: Bitmap): String =
      TextRecognition.getClient(DevanagariTextRecognizerOptions.Builder().build()).use { reader ->
        val lines =
            Tasks.await(reader.process(InputImage.fromBitmap(picture, 0))).textBlocks.flatMap { it.lines }
        Rows.join(
            lines.mapNotNull { line ->
              line.boundingBox?.let {
                Piece(line.text, it.exactCenterX(), it.exactCenterY(), it.height().toFloat(), line.angle)
              }
            }
        )
      }

  companion object {
    private const val READING_WIDTH = 2000
    private const val MAX_SIDE = 4000
    private const val MAX_PAGES = 10
    private const val MIN_TEXT = 20

    fun pictureType(bytes: ByteArray): String {
      val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)
      return options.outMimeType ?: "image/*"
    }

    fun isPdf(bytes: ByteArray): Boolean {
      // A PDF may have a little other data in front.
      val head = String(bytes, 0, min(bytes.size, 1024), Charsets.ISO_8859_1)
      return "%PDF-" in head
    }
  }
}
