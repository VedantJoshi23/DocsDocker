import Network
import XCTest

/// As SignerTest.kt and SyncFilesTest.kt.
final class SyncTests: XCTestCase {
  private func hex(_ text: String) -> Data { try! Scrambler.fromHex(text) }

  /// The second example in RFC 8032, 7.1. Android has to accept what an iPhone signs and the
  /// other way round.
  func testSignaturesFollowTheStandard() throws {
    let secret = hex("4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb")
    let key = hex("3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c")
    let signature = hex(
      "92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da"
        + "085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00")
    let text = Data([0x72])
    XCTAssertEqual(try Signer.signKey(secret), key)
    XCTAssertTrue(Signer.isSigned(key, text, signature))
    // Apple mixes in chance, so it is a different signature each time.
    XCTAssertTrue(Signer.isSigned(key, text, try Signer.sign(secret, text)))
    XCTAssertFalse(Signer.isSigned(key, Data([0x73]), signature))
    XCTAssertFalse(Signer.isSigned(try Signer.signKey(Data(count: 32)), text, signature))
    var changed = signature
    changed[5] = 0
    XCTAssertFalse(Signer.isSigned(key, text, changed))
    XCTAssertFalse(Signer.isSigned(key, text, Data(count: 3)))
  }

  /// The example in RFC 7748, 6.1.
  func testBothSidesGetTheSameKey() throws {
    let alice = hex("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a")
    let bob = hex("5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb")
    let shared = hex("4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742")
    XCTAssertEqual(try Signer.agree(alice, Signer.boxKey(bob)), shared)
    XCTAssertEqual(try Signer.agree(bob, Signer.boxKey(alice)), shared)
    XCTAssertThrowsError(try Signer.agree(alice, Data(count: 32)))
  }

  private let key = Data((0..<32).map { UInt8($0) })
  private let plain = Data(String(repeating: "Made-up licence", count: 100).utf8)

  func testAFileComesBackOnlyWithItsKeyAndName() throws {
    let scrambled = try Scrambler.scramble(plain, key: key, name: "a/1")
    XCTAssertEqual(try Scrambler.unscramble(scrambled, key: key, name: "a/1"), plain)
    XCTAssertEqual(scrambled.count, plain.count + 12 + 16)
    XCTAssertNil(scrambled.range(of: Data("licence".utf8)))
    XCTAssertNotEqual(scrambled, try Scrambler.scramble(plain, key: key, name: "a/1"))
    var otherKey = key
    otherKey[0] = 9
    XCTAssertThrowsError(try Scrambler.unscramble(scrambled, key: otherKey, name: "a/1")) {
      XCTAssertEqual($0 as? Refused, .damaged)
    }
    XCTAssertThrowsError(try Scrambler.unscramble(scrambled, key: key, name: "a/2"))
    for at in [0, 12, scrambled.count - 1] {
      var changed = scrambled
      changed[at] &+= 1
      XCTAssertThrowsError(try Scrambler.unscramble(changed, key: key, name: "a/1"))
    }
    XCTAssertThrowsError(try Scrambler.scramble(plain, key: Data(count: 16), name: "a/1"))
  }

  /// Made by Android's way of doing it (12 bytes, then the text and 16 bytes): the fourth example
  /// in the GCM standard's paper, with a 256-bit key (case 16).
  func testWhatAndroidScrambledOpens() throws {
    let key = hex("feffe9928665731c6d6a8f9467308308feffe9928665731c6d6a8f9467308308")
    let text = hex(
      "d9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a72"
        + "1c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39")
    let scrambled = hex(
      "cafebabefacedbaddecaf888"
        + "522dc1f099567d07f47f37a32a84427d643a8cdcbfe5c0c97598a2bd2555d1aa"
        + "8cb08e48590dbb3da7b08b1056828838c5f61e6393ba7a0abcc9f662"
        + "76fc6ece0f4e1768cddf8853bb2d551b")
    // The example's name is not text, so only this one is opened the long way.
    let name = hex("feedfacedeadbeeffeedfacedeadbeefabaddad2")
    XCTAssertEqual(try Scrambler.unscramble(scrambled, key: key, sealed: name), text)
  }

  func testHexIsRead() throws {
    XCTAssertEqual(try Scrambler.fromHex("000fFf"), Data([0, 15, 255]))
    XCTAssertEqual(Scrambler.hex(Data([0, 15, 255])), "000fff")
    XCTAssertThrowsError(try Scrambler.fromHex("0g"))
    XCTAssertThrowsError(try Scrambler.fromHex("000"))
  }

  func testFilesAreSentOnceAndFetched() throws {
    let server = try SmallServer()
    defer { server.stop() }
    let files = FileServer(url: server.address, key: "sb_publishable_x")
    XCTAssertEqual(try files.put("a/1", plain, session: "session"), 200)
    XCTAssertEqual(try files.put("a/1", plain, session: "session"), 409, "the real status")
    let (status, file) = try files.get("a/1", session: "session")
    XCTAssertEqual(status, 200)
    XCTAssertEqual(file, plain)
    let missing = try files.get("a/2", session: "session")
    XCTAssertEqual(missing.status, 404)
    XCTAssertNil(missing.file)
    XCTAssertEqual(Set(server.asked), ["POST Bearer session", "GET Bearer session"])
  }

  func testTheSessionDoesNotFollowARedirect() throws {
    let server = try SmallServer()
    defer { server.stop() }
    let files = FileServer(url: server.address, key: "sb_publishable_x")
    let (status, file) = try files.get("moved", session: "session")
    XCTAssertEqual(status, 302)
    XCTAssertNil(file)
    XCTAssertEqual(server.asked.count, 1)
  }

  func testWithoutAServerItIsOffline() throws {
    let server = try SmallServer()
    server.stop()
    let files = FileServer(url: server.address, key: "sb_publishable_x")
    XCTAssertThrowsError(try files.get("a/1", session: "session")) {
      XCTAssertEqual($0 as? Refused, .offline)
    }
  }
}

/// As much of Supabase Storage as these tests need.
private final class SmallServer {
  private let listener: NWListener
  private let queue = DispatchQueue(label: "small server")
  private var stored: [String: Data] = [:]
  private var seen: [String] = []

  var asked: [String] { queue.sync { seen } }
  var address: String { "http://127.0.0.1:\(port)" }
  private let port: UInt16

  init() throws {
    let settings = NWParameters.tcp
    settings.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: .any)
    listener = try NWListener(using: settings)
    let ready = DispatchSemaphore(value: 0)
    listener.stateUpdateHandler = { if case .ready = $0 { ready.signal() } }
    var serve: ((NWConnection) -> Void)?
    listener.newConnectionHandler = { serve?($0) }
    listener.start(queue: queue)
    guard ready.wait(timeout: .now() + 5) == .success, let port = listener.port?.rawValue else {
      throw Refused.offline
    }
    self.port = port
    serve = { [unowned self] connection in
      connection.start(queue: queue)
      read(connection, Data())
    }
  }

  func stop() { listener.cancel() }

  private func read(_ connection: NWConnection, _ before: Data) {
    connection.receive(minimumIncompleteLength: 1, maximumLength: 1 << 16) { part, _, _, _ in
      guard let part else { return connection.cancel() }
      let all = before + part
      guard let end = all.range(of: Data("\r\n\r\n".utf8)) else {
        return self.read(connection, all)
      }
      let lines = String(decoding: all[..<end.lowerBound], as: UTF8.self)
        .components(separatedBy: "\r\n")
      let headers = Dictionary(
        lines.dropFirst().map { line in
          let colon = line.firstIndex(of: ":")!
          return (line[..<colon].lowercased(), String(line[colon...].dropFirst(2)))
        }, uniquingKeysWith: { $1 })
      let body = Data(all[end.upperBound...])
      if body.count < Int(headers["content-length"] ?? "0")! { return self.read(connection, all) }
      let first = lines[0].components(separatedBy: " ")
      self.seen.append("\(first[0]) \(headers["authorization"] ?? "")")
      let name = first[1].components(separatedBy: "/vault/").last!
      let (status, answer) = self.answer(first[0], name, body)
      let head =
        "HTTP/1.1 \(status) X\r\nContent-Length: \(answer.count)\r\n"
        + "Location: /elsewhere\r\nConnection: close\r\n\r\n"
      connection.send(
        content: Data(head.utf8) + answer, completion: .contentProcessed { _ in connection.cancel() })
    }
  }

  private func answer(_ method: String, _ name: String, _ body: Data) -> (Int, Data) {
    if name == "moved" { return (302, Data()) }
    if method == "GET" {
      return stored[name].map { (200, $0) }
        ?? (400, Data(#"{"statusCode":"404","error":"not_found"}"#.utf8))
    }
    if stored[name] != nil { return (400, Data(#"{"statusCode":"409","error":"Duplicate"}"#.utf8)) }
    stored[name] = body
    return (200, Data("{}".utf8))
  }
}
