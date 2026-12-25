import UIKit
import UserNotifications

/// Reminds the person before documents expire, without a network and while the vault is closed.
/// iOS keeps only the days and the words: never which document they belong to. The screens' side
/// is src/native/NativeVaultReminders.ts.
@objc(VaultRemindersHost)
final class RemindersHost: NSObject, UNUserNotificationCenterDelegate {
  private static let morning = 9
  /// iOS keeps 64. Later ones are added when Oritra is opened again.
  private static let most = 60

  private let center = UNUserNotificationCenter.current()
  private var expiries: [Day]?

  @objc override init() {
    super.init()
    center.delegate = self
    // The person may have allowed them in the settings.
    NotificationCenter.default.addObserver(
      self, selector: #selector(arrange), name: UIApplication.didBecomeActiveNotification,
      object: nil)
  }

  @objc func set(_ dates: [String]) {
    DispatchQueue.main.async {
      self.expiries = dates.compactMap { Day($0) }
      self.arrange()
    }
  }

  @objc private func arrange() {
    guard let expiries else { return }
    let now = Date()
    let today = Day(now, in: .current)
    // Before nine in the morning, today has not come yet.
    let early = Calendar.current.component(.hour, from: now) < RemindersHost.morning
    center.removeAllPendingNotificationRequests()
    let plan = ReminderPlan.all(expiries, after: early ? today.adding(-1) : today)
    for (day, text) in plan.prefix(RemindersHost.most) {
      let content = UNMutableNotificationContent()
      content.title = text
      content.body = "Open Oritra to see which one."
      content.sound = .default
      let at = DateComponents(
        calendar: Calendar(identifier: .gregorian), year: day.year, month: day.month, day: day.day,
        hour: RemindersHost.morning)
      center.add(
        UNNotificationRequest(
          identifier: day.text, content: content,
          trigger: UNCalendarNotificationTrigger(dateMatching: at, repeats: false)))
    }
  }

  /// Not for the main thread: it waits for iOS.
  @objc var allowed: Bool {
    var allowed = false
    let done = DispatchSemaphore(value: 0)
    center.getNotificationSettings { settings in
      allowed = [.authorized, .provisional, .ephemeral].contains(settings.authorizationStatus)
      done.signal()
    }
    done.wait()
    return allowed
  }

  @objc func ask(_ resolve: @escaping Resolve) {
    DispatchQueue.main.async { vaultIsAsking = true }
    center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
      DispatchQueue.main.async {
        vaultIsAsking = false
        self.arrange()
      }
      resolve(granted)
    }
  }

  /// Also shown while Oritra is open.
  func userNotificationCenter(
    _ center: UNUserNotificationCenter, willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    completionHandler([.banner, .list, .sound])
  }
}
