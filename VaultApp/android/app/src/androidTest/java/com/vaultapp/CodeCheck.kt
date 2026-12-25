package com.vaultapp

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.vaultapp.files.CodePicture
import java.io.ByteArrayOutputStream
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith

/** A relative's code, sent as a picture. Made up, and with a name in three scripts. */
@RunWith(AndroidJUnit4::class)
class CodeCheck {
  private val tests = InstrumentationRegistry.getInstrumentation()
  private val lines =
      tests.context.assets.open("code.txt").bufferedReader().use { it.readLines() }.filter { it.isNotEmpty() }
  private val picture =
      CodePicture.draw(lines.drop(1), "આશા पटेल\nTo let me see your vault, open My family in Oritra.")

  private fun reads(picture: Bitmap, quality: Int) {
    val jpeg = ByteArrayOutputStream().also { picture.compress(Bitmap.CompressFormat.JPEG, quality, it) }
    assertEquals(listOf(lines[0]), CodePicture.read(tests.targetContext, jpeg.toByteArray()))
  }

  @Test
  fun asItWasSent() {
    val png = ByteArrayOutputStream().also { picture.compress(Bitmap.CompressFormat.PNG, 100, it) }
    File(tests.targetContext.externalCacheDir, "code.png").writeBytes(png.toByteArray())
    assertEquals(listOf(lines[0]), CodePicture.read(tests.targetContext, png.toByteArray()))
  }

  @Test
  fun madeSmallerAndSqueezed() =
      reads(Bitmap.createScaledBitmap(picture, 640, 640 * picture.height / picture.width, true), 50)

  @Test
  fun tiltedInALargerPhoto() {
    val photo = Bitmap.createBitmap(3000, 4000, Bitmap.Config.ARGB_8888)
    val place = Matrix().apply { postRotate(12f); postTranslate(900f, 1200f) }
    Canvas(photo).apply { drawColor(Color.rgb(90, 110, 120)) }.drawBitmap(picture, place, null)
    reads(photo, 70)
  }

  @Test
  fun aPictureWithoutACode() {
    val empty = Bitmap.createBitmap(800, 600, Bitmap.Config.ARGB_8888)
    val jpeg = ByteArrayOutputStream().also { empty.compress(Bitmap.CompressFormat.JPEG, 80, it) }
    assertEquals(emptyList<String>(), CodePicture.read(tests.targetContext, jpeg.toByteArray()))
  }
}
