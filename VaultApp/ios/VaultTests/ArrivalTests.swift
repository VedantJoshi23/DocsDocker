import XCTest

/// Files that another app shares.
final class ArrivalTests: XCTestCase {
  private let files = FileManager.default

  override func tearDown() {
    Arrival.forget()
    Arrival.tidy()
  }

  private func put(_ text: String, _ name: String, in folder: URL) throws -> URL {
    try files.createDirectory(at: folder, withIntermediateDirectories: true)
    let file = folder.appendingPathComponent(name)
    try Data(text.utf8).write(to: file)
    return file
  }

  func testEveryInboxIsRead() throws {
    for inbox in Arrival.inboxes {
      let file = try put("shared", "paper.pdf", in: inbox)
      Arrival.receive([file])
      XCTAssertEqual(Arrival.waiting?.name, "paper.pdf")
      XCTAssertEqual(try Arrival.waiting?.contents.get(), Data("shared".utf8))
      XCTAssertFalse(files.fileExists(atPath: file.path), "the copy stayed on the phone")
      Arrival.forget()
    }
  }

  func testOnlyTheFirstOfSeveralIsKept() throws {
    let two = try ["one", "two"].map { try put($0, "\($0).pdf", in: Arrival.inboxes[1]) }
    Arrival.receive(two)
    XCTAssertEqual(Arrival.waiting?.name, "one.pdf")
    XCTAssertFalse(files.fileExists(atPath: two[1].path))
  }

  func testNothingElseIsOpened() throws {
    let library = files.urls(for: .libraryDirectory, in: .userDomainMask)[0]
    let own = try put("own", "arrival-test.db", in: library)
    defer { try? files.removeItem(at: own) }
    let roundabout = Arrival.inboxes[1].appendingPathComponent("../../Library/arrival-test.db")
    Arrival.receive([own, roundabout, URL(string: "https://example.com/paper.pdf")!])
    XCTAssertNil(Arrival.waiting)
    XCTAssertTrue(files.fileExists(atPath: own.path))
  }

  func testAFileThatIsTooBigIsRefused() throws {
    let file = Arrival.inboxes[1].appendingPathComponent("big.pdf")
    try files.createDirectory(at: Arrival.inboxes[1], withIntermediateDirectories: true)
    files.createFile(atPath: file.path, contents: nil)
    let handle = try FileHandle(forWritingTo: file)
    try handle.truncate(atOffset: UInt64(Arrival.maxBytes + 1))
    try handle.close()
    Arrival.receive([file])
    XCTAssertThrowsError(try Arrival.waiting?.contents.get()) {
      XCTAssertEqual($0 as? Refused, .tooBig)
    }
  }
}
