package com.vaultapp.reminders

import java.time.LocalDate
import java.time.temporal.ChronoUnit.DAYS

/** Which days a reminder is due, and what it says. No Android code, so it is easy to test. */
object ReminderPlan {
  private val DAYS_BEFORE = longArrayOf(30, 7, 1, 0)

  /** The first day after [after] on which anything is due. */
  fun next(expiries: List<LocalDate>, after: LocalDate): LocalDate? =
      expiries.flatMap(::marks).filter { it > after }.minOrNull()

  /**
   * What to say on [today], including anything missed since [last], for example because the phone
   * was off. The text never names a document: it can be read on a locked phone.
   */
  fun text(expiries: List<LocalDate>, last: LocalDate, today: LocalDate): String? {
    val due = expiries.filter { expiry -> marks(expiry).any { it > last && it <= today } }
    if (due.isEmpty()) return null
    if (due.size > 1) return "${due.size} documents need renewing"
    return when (val days = DAYS.between(today, due.single())) {
      0L -> "A document expires today"
      1L -> "A document expires tomorrow"
      else -> if (days < 0) "A document has expired" else "A document expires in $days days"
    }
  }

  private fun marks(expiry: LocalDate) = DAYS_BEFORE.map(expiry::minusDays)
}
