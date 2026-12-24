package com.vaultchecks

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test
import org.junit.runner.RunWith

/** Runs on a real phone without opening a screen. It reads only the made-up documents in samples/. */
@RunWith(AndroidJUnit4::class)
class PhoneTest {
    private val tests = InstrumentationRegistry.getInstrumentation()
    private val app = tests.targetContext

    private fun read(name: String, password: String = ""): Details {
        val file = File(app.cacheDir, "sample")
        tests.context.assets.open(name).use { i -> file.outputStream().use { i.copyTo(it) } }
        return DetailReader.read(FileReader(app).read(file, password).text)
    }

    private val licence = Details(Kind.LICENCE, "GJ01 20110000001", LocalDate.of(2027, 2, 4))
    private val insurance = Details(Kind.MOTOR_INSURANCE, "3005/0000001/21", LocalDate.of(2027, 3, 11))

    @Test fun textPdf() = assertEquals(insurance, read("insurance.pdf"))
    @Test fun lockedPdf() {
        assertThrows(LockedPdf::class.java) { read("insurance-locked.pdf") }
        assertEquals(insurance, read("insurance-locked.pdf", "sample123"))
    }
    @Test fun scannedPdf() = assertEquals(licence, read("licence-scan.pdf"))
    @Test fun photo() = assertEquals(licence, read("licence.jpg"))
    @Test fun tiltedPhoto() = assertEquals(licence, read("licence-tilted.jpg"))
    @Test fun pucWithHindiAndGujarati() =
        assertEquals(Details(Kind.PUC, "GJ00100000001", LocalDate.of(2027, 1, 11)), read("puc-hindi-gujarati.jpg"))

    @Test fun offlineRoute() {
        val r = OfflineRoute(app).find(23.0706 to 72.5880, 23.0525 to 72.6035)
        assertEquals(9.558, r.km, 0.01)
        assertEquals(25, r.steps.size)
        println("route took ${r.tookMs} ms")
    }
}
