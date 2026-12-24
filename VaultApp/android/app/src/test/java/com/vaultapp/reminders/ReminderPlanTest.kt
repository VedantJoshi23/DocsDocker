package com.vaultapp.reminders

import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ReminderPlanTest {
  private val expiry = LocalDate.of(2027, 2, 4)

  private fun text(today: LocalDate, last: LocalDate = today.minusDays(1), vararg all: LocalDate = arrayOf(expiry)) =
      ReminderPlan.text(all.toList(), last, today)

  @Test
  fun remindsFourTimes() {
    assertEquals("A document expires in 30 days", text(expiry.minusDays(30)))
    assertEquals("A document expires in 7 days", text(expiry.minusDays(7)))
    assertEquals("A document expires tomorrow", text(expiry.minusDays(1)))
    assertEquals("A document expires today", text(expiry))
    for (days in listOf(31L, 29L, 8L, 6L, 2L, -1L)) assertNull(text(expiry.minusDays(days)))
  }

  @Test
  fun saysWhatWasMissedWhileThePhoneWasOff() {
    assertEquals("A document expires in 5 days", text(expiry.minusDays(5), last = expiry.minusDays(9)))
    assertEquals("A document has expired", text(expiry.plusDays(3), last = expiry.minusDays(3)))
    assertNull(text(expiry.minusDays(5), last = expiry.minusDays(7)))
  }

  @Test
  fun severalAreOneReminder() =
      assertEquals(
          "2 documents need renewing",
          text(expiry, all = arrayOf(expiry, expiry.plusDays(7), expiry.plusDays(9))),
      )

  @Test
  fun findsTheNextDay() {
    val both = listOf(expiry, expiry.plusDays(3))
    assertEquals(expiry.minusDays(30), ReminderPlan.next(both, expiry.minusDays(90)))
    assertEquals(expiry.minusDays(27), ReminderPlan.next(both, expiry.minusDays(30)))
    assertEquals(expiry.plusDays(3), ReminderPlan.next(both, expiry.plusDays(2)))
    assertNull(ReminderPlan.next(both, expiry.plusDays(3)))
  }
}
