import XCTest

/// The same as DetailReaderTest.kt. All documents here are made up.
final class DetailReaderTests: XCTestCase {
  private func expiry(_ text: String) -> Day? { DetailReader.read(text).expiry }

  func testLicence() {
    let read = DetailReader.read(
      "DRIVING LICENCE\nDL No: GJ01 20110000001\nDate of Issue 05/02/2011\nDOB 01-01-1990\nValid Till: 04/02/2027")
    XCTAssertEqual(read, Details(kind: .LICENCE, number: "GJ01 20110000001", expiry: Day(2027, 2, 4)))
  }

  func testDateOnTheLineBelowItsLabel() {
    XCTAssertEqual(
      expiry("Pollution Under Control Certificate\nValid upto\n11/01/2027"), Day(2027, 1, 11))
  }

  func testALabelIsNotJoinedToSomeOtherField() {
    XCTAssertNil(expiry("Driving Licence\nValid till\nDate of birth 01/01/1990"))
  }

  func testInsurancePeriodUsesTheEnd() {
    let read = DetailReader.read(
      "Motor Insurance\nPolicy No: 3005/0000001/21\nValid 12 Mar 2026 to 11 Mar 2027")
    XCTAssertEqual(
      read, Details(kind: .MOTOR_INSURANCE, number: "3005/0000001/21", expiry: Day(2027, 3, 11)))
  }

  func testDatesThatAreNotOffered() {
    XCTAssertNil(expiry("PUC\nValid from 12/01/2026"), "a start")
    XCTAssertNil(expiry("Driving Licence\n04/02/2027"), "without a label")
    XCTAssertNil(
      expiry("Driving Licence\nValidity (NT) 04/02/2031\nValidity (TR) 04/02/2027"), "they disagree")
    XCTAssertNil(expiry("Driving Licence\nValid till 31/02/2027"), "no such day")
  }

  func testAadhaarKeepsOnlyFourDigits() {
    let read = DetailReader.read("Unique Identification Authority of India\n0000 1111 2222")
    XCTAssertEqual(read, Details(kind: .AADHAAR, number: "XXXX XXXX 2222", neverExpires: true))
  }

  /// The specimen passport from the ICAO 9303 standard, not a real person's.
  private let specimen =
    "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO7408122F1204159ZE184226B<<<<<10"

  func testPassportCode() {
    XCTAssertEqual(
      DetailReader.read(specimen),
      Details(kind: .PASSPORT, number: "L898902C3", expiry: Day(2012, 4, 15)))
  }

  func testMisreadPassportCodeIsRefused() {
    XCTAssertNil(expiry(specimen.replacingOccurrences(of: "1204159", with: "1204189")))
  }

  func testLetterOReadForZeroInALicenceNumber() {
    XCTAssertEqual(
      DetailReader.read("Driving Licence\nDL No GJO1 2011000O001").number, "GJ01 20110000001")
  }

  func testTiltedPagesKeepLabelsWithTheirValues() {
    for degrees in [-15.0, -4, 0, 4, 15] {
      let a = degrees * .pi / 180
      let pieces = [
        ("Date of Issue", 200.0, 600.0), ("05/02/2011", 900, 600), ("Valid Till", 200, 705),
        ("04/02/2027", 900, 705),
      ].map { text, x, y in
        Piece(
          text: text, x: x * cos(a) - y * sin(a), y: x * sin(a) + y * cos(a), height: 90,
          angle: degrees)
      }
      XCTAssertEqual(Rows.join(pieces), "Date of Issue 05/02/2011\nValid Till 04/02/2027")
    }
  }
}
