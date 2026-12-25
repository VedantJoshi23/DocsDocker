/// Which days a reminder is due, and what it says. The same words as in ReminderPlan.kt.
enum ReminderPlan {
  private static let daysBefore = [30, 7, 1, 0]

  /// Every day after `after` on which anything is due, with its words.
  ///
  /// iOS keeps them all by itself, so nothing is missed while the phone is off. The text never
  /// names a document: it can be read on a locked phone.
  static func all(_ expiries: [Day], after: Day) -> [(day: Day, text: String)] {
    Set(expiries.flatMap(marks)).filter { $0 > after }.sorted().map { ($0, text(expiries, on: $0)!) }
  }

  static func text(_ expiries: [Day], on today: Day) -> String? {
    let due = expiries.filter { marks($0).contains(today) }
    if due.isEmpty { return nil }
    if due.count > 1 { return "\(due.count) documents need renewing" }
    switch today.days(to: due[0]) {
    case 0: return "A document expires today"
    case 1: return "A document expires tomorrow"
    case let days: return "A document expires in \(days) days"
    }
  }

  private static func marks(_ expiry: Day) -> [Day] { daysBefore.map { expiry.adding(-$0) } }
}
