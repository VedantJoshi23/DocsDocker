package com.vaultapp

import android.app.NotificationManager
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.vaultapp.reminders.Reminders
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import org.junit.Assert.assertEquals
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

/** Shows a reminder on a real phone for a moment, and takes it away again. */
@RunWith(AndroidJUnit4::class)
class ReminderCheck {
  private val tests = InstrumentationRegistry.getInstrumentation()
  private val app = tests.targetContext.applicationContext

  @Test
  fun oneReminderOnTheRightMorning() {
    assumeTrue(app.packageName.endsWith(".check"))
    tests.uiAutomation.grantRuntimePermission(app.packageName, "android.permission.POST_NOTIFICATIONS")
    val notifications = app.getSystemService(NotificationManager::class.java)
    fun shown(): List<String> {
      Thread.sleep(500)
      return notifications.activeNotifications.map { it.notification.extras.getString("android.title").orEmpty() }
    }
    val expiry = LocalDate.now().plusDays(20)
    fun at(day: LocalDate, hour: Int) = day.atTime(LocalTime.of(hour, 1)).atZone(ZoneId.systemDefault())
    try {
      Reminders.set(app, listOf(expiry))
      assertEquals(emptyList<String>(), shown())
      Reminders.arrange(app, at(expiry.minusDays(7), 8))
      assertEquals(emptyList<String>(), shown())
      Reminders.arrange(app, at(expiry.minusDays(7), 9))
      assertEquals(listOf("A document expires in 7 days"), shown())
      notifications.cancelAll()
      // Restarting the phone the same day does not repeat it.
      Reminders.arrange(app, at(expiry.minusDays(7), 18))
      assertEquals(emptyList<String>(), shown())
    } finally {
      notifications.cancelAll()
      Reminders.set(app, emptyList())
    }
  }
}
