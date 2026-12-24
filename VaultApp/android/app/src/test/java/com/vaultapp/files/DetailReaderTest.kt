package com.vaultapp.files

import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** All documents here are made up. */
class DetailReaderTest {
    private fun d(y: Int, m: Int, day: Int) = LocalDate.of(y, m, day)

    @Test fun licence() {
        val r = DetailReader.read("DRIVING LICENCE\nDL No: GJ01 20110000001\nDate of Issue 05/02/2011\nDOB 01-01-1990\nValid Till: 04/02/2027")
        assertEquals(Details(Kind.LICENCE, "GJ01 20110000001", d(2027, 2, 4)), r)
    }

    @Test fun dateOnTheLineBelowItsLabel() =
        assertEquals(d(2027, 1, 11), DetailReader.read("Pollution Under Control Certificate\nValid upto\n11/01/2027").expiry)

    @Test fun aLabelIsNotJoinedToSomeOtherField() =
        assertNull(DetailReader.read("Driving Licence\nValid till\nDate of birth 01/01/1990").expiry)

    @Test fun insurancePeriodUsesTheEnd() {
        val r = DetailReader.read("Motor Insurance\nPolicy No: 3005/0000001/21\nValid 12 Mar 2026 to 11 Mar 2027")
        assertEquals(Details(Kind.MOTOR_INSURANCE, "3005/0000001/21", d(2027, 3, 11)), r)
    }

    @Test fun startDateIsNeverTakenAsExpiry() =
        assertNull(DetailReader.read("PUC\nValid from 12/01/2026").expiry)

    @Test fun unlabelledDateIsNeverGuessed() =
        assertNull(DetailReader.read("Driving Licence\n04/02/2027").expiry)

    @Test fun datesThatDisagreeAreLeftToThePerson() =
        assertNull(DetailReader.read("Driving Licence\nValidity (NT) 04/02/2031\nValidity (TR) 04/02/2027").expiry)

    @Test fun impossibleDateIsIgnored() =
        assertNull(DetailReader.read("Driving Licence\nValid till 31/02/2027").expiry)

    @Test fun aadhaarKeepsOnlyFourDigits() {
        val r = DetailReader.read("Unique Identification Authority of India\n0000 1111 2222")
        assertEquals("XXXX XXXX 2222", r.number)
        assertNull(r.expiry)
    }

    // The specimen passport from the ICAO 9303 standard, not a real person's.
    private val specimen = "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO7408122F1204159ZE184226B<<<<<10"

    @Test fun passportCode() =
        assertEquals(Details(Kind.PASSPORT, "L898902C3", d(2012, 4, 15)), DetailReader.read(specimen))

    @Test fun misreadPassportCodeIsRefused() =
        assertNull(DetailReader.read(specimen.replace("1204159", "1204189")).expiry)

    @Test fun letterOReadForZeroInALicenceNumber() =
        assertEquals("GJ01 20110000001", DetailReader.read("Driving Licence\nDL No GJO1 2011000O001").number)

    /** Positions as they come out when the page is turned by [degrees]. */
    private fun page(degrees: Double): List<Piece> {
        val a = Math.toRadians(degrees)
        return listOf("Date of Issue" to "05/02/2011", "Valid Till" to "04/02/2027").flatMapIndexed { i, (l, r) ->
            listOf(Triple(l, 200.0, 600.0 + i * 105), Triple(r, 900.0, 600.0 + i * 105))
        }.map { (s, x, y) ->
            Piece(s, (x * Math.cos(a) - y * Math.sin(a)).toFloat(), (x * Math.sin(a) + y * Math.cos(a)).toFloat(), 90f, degrees.toFloat())
        }
    }

    @Test fun tiltedPagesKeepLabelsWithTheirValues() {
        for (degrees in listOf(-15.0, -4.0, 0.0, 4.0, 15.0)) {
            assertEquals("Date of Issue 05/02/2011\nValid Till 04/02/2027", Rows.join(page(degrees)))
        }
    }
}
