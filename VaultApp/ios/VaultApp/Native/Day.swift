import Foundation

/// A day of the calendar, without a time or a time zone.
struct Day: Comparable, Hashable {
  let year: Int
  let month: Int
  let day: Int

  private static let calendar: Calendar = {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "UTC")!
    return calendar
  }()

  /// Nothing if there is no such day.
  init?(_ year: Int, _ month: Int, _ day: Int) {
    let parts = DateComponents(year: year, month: month, day: day)
    guard parts.isValidDate(in: Day.calendar) else { return nil }
    self.init(year: year, month: month, day: day)
  }

  private init(year: Int, month: Int, day: Int) {
    self.year = year
    self.month = month
    self.day = day
  }

  /// Written as YYYY-MM-DD.
  init?(_ text: String) {
    let parts = text.split(separator: "-").compactMap { Int($0) }
    guard parts.count == 3 else { return nil }
    self.init(parts[0], parts[1], parts[2])
  }

  /// The day it is somewhere at this moment.
  init(_ moment: Date, in calendar: Calendar) {
    let parts = calendar.dateComponents([.year, .month, .day], from: moment)
    self.init(year: parts.year!, month: parts.month!, day: parts.day!)
  }

  var text: String { String(format: "%04d-%02d-%02d", year, month, day) }

  private var moment: Date {
    Day.calendar.date(from: DateComponents(year: year, month: month, day: day))!
  }

  func adding(_ days: Int) -> Day {
    Day(Day.calendar.date(byAdding: .day, value: days, to: moment)!, in: Day.calendar)
  }

  func days(to other: Day) -> Int {
    Day.calendar.dateComponents([.day], from: moment, to: other.moment).day!
  }

  static func < (a: Day, b: Day) -> Bool {
    (a.year, a.month, a.day) < (b.year, b.month, b.day)
  }
}
