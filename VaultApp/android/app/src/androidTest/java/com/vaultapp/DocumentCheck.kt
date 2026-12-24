package com.vaultapp

import android.graphics.Bitmap
import android.media.ExifInterface
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.vaultapp.files.DetailReader
import com.vaultapp.files.Details
import com.vaultapp.files.Document
import com.vaultapp.files.Kind
import com.vaultapp.files.LockedPdf
import com.vaultapp.files.SharedFile
import com.vaultapp.files.UnknownKind
import java.io.ByteArrayOutputStream
import java.io.File
import java.time.LocalDate
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/** Reads and draws made-up documents on a real phone. See storage-check/README.md. */
@RunWith(AndroidJUnit4::class)
class DocumentCheck {
  private val tests = InstrumentationRegistry.getInstrumentation()
  private val app = tests.targetContext

  private fun sample(name: String) = tests.context.assets.open(name).use { it.readBytes() }

  private fun read(name: String, password: String = "") =
      DetailReader.read(Document(app, sample(name), password).text())

  private val licence = Details(Kind.LICENCE, "GJ01 20110000001", LocalDate.of(2027, 2, 4))
  private val insurance =
      Details(Kind.MOTOR_INSURANCE, "3005/0000001/21", LocalDate.of(2027, 3, 11))

  @Test fun textPdf() = assertEquals(insurance, read("insurance.pdf"))

  @Test fun scannedPdf() = assertEquals(licence, read("licence-scan.pdf"))

  @Test fun photo() = assertEquals(licence, read("licence.jpg"))

  @Test fun tiltedPhoto() = assertEquals(licence, read("licence-tilted.jpg"))

  @Test
  fun hindiAndGujarati() =
      assertEquals(
          Details(Kind.PUC, "GJ00100000001", LocalDate.of(2027, 1, 11)),
          read("puc-hindi-gujarati.jpg"),
      )

  @Test
  fun lockedPdf() {
    val locked = sample("insurance-locked.pdf")
    assertThrows(LockedPdf::class.java) { Document(app, locked).page(0, 800) }
    assertThrows(LockedPdf::class.java) { Document(app, locked, "wrong") }
    assertEquals(insurance, read("insurance-locked.pdf", "sample123"))
    assertEquals(800, Document(app, locked, "sample123").page(0, 800).picture.width)
  }

  @Test
  fun aPhotoTakenSidewaysIsTurned() {
    val file = File(app.cacheDir, "turned.jpg")
    try {
      val wide = Bitmap.createBitmap(3000, 2000, Bitmap.Config.ARGB_8888)
      val jpeg = ByteArrayOutputStream().also { wide.compress(Bitmap.CompressFormat.JPEG, 80, it) }
      file.writeBytes(jpeg.toByteArray())
      ExifInterface(file.path).apply {
        setAttribute(ExifInterface.TAG_ORIENTATION, "${ExifInterface.ORIENTATION_ROTATE_90}")
        saveAttributes()
      }
      val page = Document(app, file.readBytes()).page(0, 1000).picture
      assertTrue("${page.width} x ${page.height}", page.width in 990..1000 && page.height in 1480..1500)
    } finally {
      file.delete()
    }
  }

  @Test
  fun otherFilesAreRefused() {
    assertThrows(UnknownKind::class.java) { Document(app, "just text".toByteArray()).page(0, 800) }
  }

  @Test
  fun aSharedDocumentComesFromMemory() {
    val bytes = sample("insurance.pdf")
    val uri = SharedFile.offer(app, "insurance.pdf", "application/pdf", bytes)
    val got = app.contentResolver.openInputStream(uri)!!.use { it.readBytes() }
    assertArrayEquals(bytes, got)
    // The next one takes its place.
    SharedFile.offer(app, "x", "application/pdf", ByteArray(1))
    assertThrows(Exception::class.java) { app.contentResolver.openInputStream(uri) }
  }
}
