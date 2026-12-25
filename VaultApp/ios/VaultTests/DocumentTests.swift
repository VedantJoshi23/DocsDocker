import ImageIO
import UIKit
import UniformTypeIdentifiers
import XCTest

/// The project's folder on the Mac. The simulator can read it, a real iPhone cannot.
private let project = URL(fileURLWithPath: #filePath)
  .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()

/// Reads the made-up documents that the Android check reads too. As DocumentCheck.kt.
final class DocumentTests: XCTestCase {
  private func sample(_ name: String) throws -> Data {
    try Data(contentsOf: project.appendingPathComponent("../phone-checks/samples/\(name)"))
  }

  private func read(_ name: String, _ password: String = "") throws -> Details {
    DetailReader.read(try VaultDocument(sample(name), password: password).text())
  }

  private let licence = Details(
    kind: .LICENCE, number: "GJ01 20110000001", expiry: Day(2027, 2, 4))
  private let insurance = Details(
    kind: .MOTOR_INSURANCE, number: "3005/0000001/21", expiry: Day(2027, 3, 11))

  func testTextPdf() throws { XCTAssertEqual(try read("insurance.pdf"), insurance) }
  func testScannedPdf() throws { XCTAssertEqual(try read("licence-scan.pdf"), licence) }
  func testPhoto() throws { XCTAssertEqual(try read("licence.jpg"), licence) }
  func testTiltedPhoto() throws { XCTAssertEqual(try read("licence-tilted.jpg"), licence) }

  func testHindiAndGujarati() throws {
    XCTAssertEqual(
      try read("puc-hindi-gujarati.jpg"),
      Details(kind: .PUC, number: "GJ00100000001", expiry: Day(2027, 1, 11)))
  }

  func testLockedPdf() throws {
    let locked = try sample("insurance-locked.pdf")
    XCTAssertThrowsError(try VaultDocument(locked).page(0, width: 800)) {
      XCTAssertEqual($0 as? Refused, .locked)
    }
    XCTAssertThrowsError(try VaultDocument(locked, password: "wrong")) {
      XCTAssertEqual($0 as? Refused, .locked)
    }
    XCTAssertEqual(try read("insurance-locked.pdf", "sample123"), insurance)
    let page = try VaultDocument(locked, password: "sample123").page(0, width: 800)
    XCTAssertEqual(page.picture.width, 800)
  }

  /// The page is there, the right way up and not mirrored: it can be read again.
  func testADrawnPageCanBeRead() throws {
    let page = try VaultDocument(sample("insurance.pdf")).page(0, width: 2000).picture
    XCTAssertEqual(DetailReader.read(try VaultDocument.recognise(page)), insurance)
  }

  func testAPhotoTakenSidewaysIsTurned() throws {
    let wide = VaultDocument.draw(CGSize(width: 3000, height: 2000)) { _ in }
    let jpeg = NSMutableData()
    let to = CGImageDestinationCreateWithData(jpeg, UTType.jpeg.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(to, wide, [kCGImagePropertyOrientation: 6] as CFDictionary)
    XCTAssertTrue(CGImageDestinationFinalize(to))
    let page = try VaultDocument(jpeg as Data).page(0, width: 1000).picture
    XCTAssertTrue((990...1000).contains(page.width), "\(page.width) wide")
    XCTAssertTrue((1480...1500).contains(page.height), "\(page.height) high")
  }

  func testOtherFilesAreRefused() throws {
    XCTAssertThrowsError(try VaultDocument(Data("just text".utf8)).page(0, width: 800)) {
      XCTAssertEqual($0 as? Refused, .unreadable)
    }
  }
}

/// A relative's code, sent as a picture. Made up, with a name in two scripts. As CodeCheck.kt.
final class CodeTests: XCTestCase {
  private var code = ""
  private var picture: CGImage!

  override func setUpWithError() throws {
    let file = project.appendingPathComponent("storage-check/assets/code.txt")
    let lines = try String(contentsOf: file, encoding: .utf8)
      .split(separator: "\n").map(String.init)
    code = lines[0]
    picture = CodePicture.draw(
      Array(lines.dropFirst()),
      words: "આશા पटेल\nTo let me see your vault, open My family in Oritra.")
  }

  private func reads(_ picture: CGImage, quality: CGFloat) throws {
    let jpeg = UIImage(cgImage: picture).jpegData(compressionQuality: quality)!
    XCTAssertEqual(try CodePicture.read(jpeg), [code])
  }

  func testAsItWasSent() throws {
    XCTAssertEqual(try CodePicture.read(UIImage(cgImage: picture).pngData()!), [code])
  }

  func testMadeSmallerAndSqueezed() throws {
    let size = CGSize(width: 640, height: 640 * picture.height / picture.width)
    let small = VaultDocument.draw(size) { _ in
      UIImage(cgImage: picture).draw(in: CGRect(origin: .zero, size: size))
    }
    try reads(small, quality: 0.5)
  }

  func testTiltedInALargerPhoto() throws {
    let photo = VaultDocument.draw(CGSize(width: 3000, height: 4000)) { context in
      UIColor(red: 0.35, green: 0.43, blue: 0.47, alpha: 1).setFill()
      context.fill(CGRect(x: 0, y: 0, width: 3000, height: 4000))
      context.translateBy(x: 900, y: 1200)
      context.rotate(by: 12 * .pi / 180)
      UIImage(cgImage: picture).draw(at: .zero)
    }
    try reads(photo, quality: 0.7)
  }

  func testAPictureWithoutACode() throws {
    let empty = VaultDocument.draw(CGSize(width: 800, height: 600)) { _ in }
    let jpeg = UIImage(cgImage: empty).jpegData(compressionQuality: 0.8)!
    XCTAssertEqual(try CodePicture.read(jpeg), [])
  }
}

/// A way between two public places, from the road data inside the app. As RouteCheck.kt.
final class RouteTests: XCTestCase {
  private func trip(_ answer: String?) throws -> [String: Any] {
    let json = try JSONSerialization.jsonObject(with: Data(XCTUnwrap(answer).utf8))
    return try XCTUnwrap((json as? [String: Any])?["trip"] as? [String: Any])
  }

  func testARouteIsFoundWithoutTheInternet() throws {
    let map = project.appendingPathComponent("android/app/src/main/assets/map")
    try XCTSkipUnless(
      FileManager.default.fileExists(atPath: map.appendingPathComponent("routes.tar").path),
      "The map is made by scripts/map/make-map.sh")
    let planner = RoutePlanner(map: map)
    var code: NSString?
    let first = try trip(
      planner.route(
        fromLatitude: 23.0258, longitude: 72.5873, heading: -1, toLatitude: 23.05219,
        longitude: 72.60395, code: &code))
    let km = try XCTUnwrap((first["summary"] as? [String: Any])?["length"] as? Double)
    XCTAssertTrue((3...10).contains(km), "\(km) km")
    let leg = try XCTUnwrap((first["legs"] as? [[String: Any]])?.first)
    XCTAssertGreaterThan((leg["shape"] as? String ?? "").count, 50)
    let turns = try XCTUnwrap(leg["maneuvers"] as? [[String: Any]])
    XCTAssertGreaterThan(turns.count, 3)
    XCTAssertTrue(turns.allSatisfy { ($0["instruction"] as? String ?? "") != "" })

    // Asked again on the way, when the car faces north. The person is waiting for this one.
    let started = Date()
    _ = try trip(
      planner.route(
        fromLatitude: 23.03, longitude: 72.59, heading: 0, toLatitude: 23.05219,
        longitude: 72.60395, code: &code))
    XCTAssertLessThan(Date().timeIntervalSince(started), 3)

    XCTAssertNil(
      planner.route(
        fromLatitude: 23.0258, longitude: 72.5873, heading: -1, toLatitude: 19, longitude: 73,
        code: &code))
    XCTAssertEqual(code, "no_route")
  }

  func testWithoutTheMapItSaysSo() {
    var code: NSString?
    let planner = RoutePlanner(map: FileManager.default.temporaryDirectory)
    XCTAssertNil(
      planner.route(
        fromLatitude: 23, longitude: 72, heading: -1, toLatitude: 23, longitude: 73, code: &code))
    XCTAssertEqual(code, "no_map")
  }
}
