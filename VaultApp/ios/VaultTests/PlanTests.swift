import XCTest

/// As ReminderPlanTest.kt and FixTest.kt.
final class PlanTests: XCTestCase {
  private let expiry = Day(2027, 2, 4)!

  func testRemindsFourTimes() {
    let plan = ReminderPlan.all([expiry], after: expiry.adding(-90))
    XCTAssertEqual(plan.map(\.day), [-30, -7, -1, 0].map(expiry.adding))
    XCTAssertEqual(
      plan.map(\.text),
      [
        "A document expires in 30 days", "A document expires in 7 days",
        "A document expires tomorrow", "A document expires today",
      ])
  }

  func testWhatIsPastIsLeftOut() {
    XCTAssertEqual(
      ReminderPlan.all([expiry], after: expiry.adding(-7)).map(\.day), [expiry.adding(-1), expiry])
    XCTAssertTrue(ReminderPlan.all([expiry], after: expiry).isEmpty)
  }

  func testSeveralAreOneReminder() {
    let all = [expiry, expiry.adding(7), expiry.adding(9)]
    XCTAssertEqual(ReminderPlan.text(all, on: expiry), "2 documents need renewing")
    XCTAssertEqual(ReminderPlan.all(all, after: expiry.adding(-1)).filter { $0.day == expiry }.count, 1)
  }

  func testDays() {
    XCTAssertEqual(Day("2027-02-04"), expiry)
    XCTAssertEqual(expiry.text, "2027-02-04")
    XCTAssertNil(Day("2027-02-31"))
    XCTAssertEqual(Day(2028, 2, 28)!.adding(1).text, "2028-02-29")
    // The day where the person is, not in London.
    var india = Calendar(identifier: .gregorian)
    india.timeZone = TimeZone(identifier: "Asia/Kolkata")!
    XCTAssertEqual(Day(Date(timeIntervalSince1970: 20 * 3600), in: india).text, "1970-01-02")
  }

  private func fix(_ accuracy: Double, _ seconds: Double) -> Fix {
    Fix(latitude: 23, longitude: 72, accuracy: accuracy, time: seconds * 1000)
  }

  func testWhichPositionIsBetter() {
    XCTAssertTrue(fix(3000, 0).isBetter(than: nil))
    XCTAssertFalse(fix(800, 10).isBetter(than: fix(8, 0)), "rough, and the exact one is fresh")
    XCTAssertTrue(fix(800, 60).isBetter(than: fix(8, 0)), "the exact one is old")
    XCTAssertTrue(fix(10, 2).isBetter(than: fix(8, 0)))
    XCTAssertFalse(fix(5, 0).isBetter(than: fix(8, 10)), "measured earlier")
  }
}
