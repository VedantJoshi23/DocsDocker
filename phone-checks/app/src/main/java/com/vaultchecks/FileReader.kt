package com.vaultchecks

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.pdmodel.encryption.InvalidPasswordException
import com.tom_roush.pdfbox.text.PDFTextStripper
import java.io.File
import java.io.IOException

/** How the text was read, and the text itself. */
data class ReadText(val how: String, val text: String)

class LockedPdf : Exception()

/** Reads a shared file on the phone. Call it away from the main thread. */
class FileReader(private val context: Context) {
    /** Copies what another app shared, because its permission to read it is short-lived. */
    fun copyIn(uri: Uri): File {
        val out = File(context.cacheDir, "shared")
        val input = context.contentResolver.openInputStream(uri) ?: throw IOException("The other app did not hand over the file.")
        input.use { from ->
            out.outputStream().use { to ->
                val buffer = ByteArray(64 * 1024)
                var total = 0L
                while (true) {
                    val n = from.read(buffer)
                    if (n < 0) break
                    total += n
                    if (total > MAX_BYTES) throw IOException("The file is larger than 50 MB.")
                    to.write(buffer, 0, n)
                }
            }
        }
        return out
    }

    fun read(file: File, password: String = ""): ReadText {
        val head = file.inputStream().use { s -> ByteArray(5).also { s.read(it) } }
        return if (String(head, Charsets.ISO_8859_1) == "%PDF-") readPdf(file, password) else readPicture(file)
    }

    private fun readPdf(file: File, password: String): ReadText {
        PDFBoxResourceLoader.init(context)
        val text = try {
            PDDocument.load(file, password).use { PDFTextStripper().getText(it) }
        } catch (_: InvalidPasswordException) {
            throw LockedPdf()
        }
        if (text.count { it.isLetterOrDigit() } >= MIN_TEXT) return ReadText("PDF text, read directly", text)
        ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
            PdfRenderer(fd).use { pdf ->
                pdf.openPage(0).use { page ->
                    val scale = 2000f / maxOf(page.width, page.height)
                    val bitmap = Bitmap.createBitmap((page.width * scale).toInt(), (page.height * scale).toInt(), Bitmap.Config.ARGB_8888)
                    bitmap.eraseColor(Color.WHITE)
                    page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                    return ReadText("Scanned PDF, read as a picture", recognise(InputImage.fromBitmap(bitmap, 0)))
                }
            }
        }
    }

    private fun readPicture(file: File) = ReadText("Picture", recognise(InputImage.fromFilePath(context, Uri.fromFile(file))))

    /** The Devanagari reader also reads English. */
    private fun recognise(image: InputImage): String =
        TextRecognition.getClient(DevanagariTextRecognizerOptions.Builder().build()).use { reader ->
            val lines = Tasks.await(reader.process(image)).textBlocks.flatMap { it.lines }.mapNotNull { line ->
                line.boundingBox?.let { Piece(line.text, it.exactCenterX(), it.exactCenterY(), it.height().toFloat(), line.angle) }
            }
            Rows.join(lines)
        }

    private companion object {
        const val MAX_BYTES = 50L * 1024 * 1024
        const val MIN_TEXT = 20
    }
}
