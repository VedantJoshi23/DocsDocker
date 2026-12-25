package com.vaultapp.reminders

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import com.vaultapp.MainActivity
import com.vaultapp.R
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZonedDateTime

/**
 * Reminds the person before documents expire, without a network and while the vault is closed. For
 * that, the bare dates are kept outside the vault: never which document they belong to.
 */
object Reminders {
  private const val DATES = "dates"
  private const val LAST = "last"
  private const val CHANNEL = "expiry"
  private const val ID = 1
  private val MORNING = LocalTime.of(9, 0)

  private fun saved(context: Context) =
      context.getSharedPreferences("reminders", Context.MODE_PRIVATE)

  fun set(context: Context, expiries: List<LocalDate>) {
    val edit = saved(context).edit().putString(DATES, expiries.joinToString(","))
    // A new document is not reported at once: the person has just typed its date.
    if (!saved(context).contains(LAST)) edit.putString(LAST, LocalDate.now().toString())
    edit.apply()
    arrange(context)
  }

  /** Shows what is due and sets the alarm for the next time. Safe to call at any moment. */
  fun arrange(context: Context, now: ZonedDateTime = ZonedDateTime.now()) {
    val saved = saved(context)
    val expiries =
        saved.getString(DATES, "").orEmpty().split(",").filter { it.isNotEmpty() }.map(LocalDate::parse)
    // Before nine in the morning, today has not come yet.
    val today = if (now.toLocalTime() < MORNING) now.toLocalDate().minusDays(1) else now.toLocalDate()
    // A clock that was wrong for a while must not silence later reminders.
    val last = saved.getString(LAST, null)?.let(LocalDate::parse)?.takeIf { it <= today } ?: today
    ReminderPlan.text(expiries, last, today)?.let { show(context, it) }
    saved.edit().putString(LAST, today.toString()).apply()

    val alarms = context.getSystemService(AlarmManager::class.java)
    val alarm =
        PendingIntent.getBroadcast(
            context,
            0,
            Intent(context, ReminderReceiver::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
    val next = ReminderPlan.next(expiries, today)
    if (next == null) {
      alarms.cancel(alarm)
    } else {
      val at = next.atTime(MORNING).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm)
    }
  }

  private fun show(context: Context, text: String) {
    val notifications = context.getSystemService(NotificationManager::class.java)
    notifications.createNotificationChannel(
        NotificationChannel(CHANNEL, "Expiry reminders", NotificationManager.IMPORTANCE_DEFAULT)
    )
    val open =
        PendingIntent.getActivity(
            context,
            0,
            Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_IMMUTABLE,
        )
    // Without the person's permission, Android leaves it out by itself.
    notifications.notify(
        ID,
        NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_reminder)
            .setContentTitle(text)
            .setContentText("Open Oritra to see which one.")
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(open)
            .setAutoCancel(true)
            .build(),
    )
  }
}

/** Runs on the alarm, after a restart or update, and when the clock is changed. */
class ReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) = Reminders.arrange(context)
}
