import Foundation

/// Sends and fetches the documents themselves, scrambled and unscrambled here. The screens' side
/// is src/native/NativeVaultSync.ts.
@objc(VaultSyncHost)
final class SyncHost: NSObject {
  /// Written into the app by the build, from server.properties. Without it, one phone only.
  private struct Server: Decodable {
    var url = ""
    var key = ""
  }

  private let worker = DispatchQueue(label: "vault.sync", qos: .userInitiated)
  private let server: Server
  private let files: FileServer
  private let lock = NSLock()
  private var receivedFile: Data?

  @objc override init() {
    let saved = Bundle.main.url(forResource: "server", withExtension: "json")
    server =
      saved.flatMap { try? JSONDecoder().decode(Server.self, from: Data(contentsOf: $0)) } ?? Server()
    files = FileServer(url: server.url, key: server.key)
  }

  @objc func close() {
    keep(nil)
    files.close()
  }

  @objc var address: [String: String] { ["url": server.url, "key": server.key] }

  @objc func send(
    _ file: Data, fileKey: String, path: String, session: String, _ resolve: @escaping Resolve,
    _ reject: @escaping Reject
  ) {
    work(resolve, reject) {
      let scrambled = try Scrambler.scramble(file, key: Scrambler.fromHex(fileKey), name: path)
      return try self.files.put(path, scrambled, session: session)
    }
  }

  @objc func receive(
    _ path: String, fileKey: String, session: String, _ resolve: @escaping Resolve,
    _ reject: @escaping Reject
  ) {
    keep(nil)
    work(resolve, reject) {
      let (status, scrambled) = try self.files.get(path, session: session)
      if let scrambled {
        self.keep(
          try Scrambler.unscramble(scrambled, key: Scrambler.fromHex(fileKey), name: path))
      }
      return status
    }
  }

  @objc func received() -> Data? { keep(nil) }

  /// Answers what was there before.
  @discardableResult
  private func keep(_ file: Data?) -> Data? {
    lock.lock()
    defer { lock.unlock() }
    let before = receivedFile
    receivedFile = file
    return before
  }

  @objc func signKey(_ secret: String) throws -> String {
    Scrambler.hex(try Signer.signKey(Scrambler.fromHex(secret)))
  }

  @objc func sign(_ secret: String, text: String) throws -> String {
    Scrambler.hex(try Signer.sign(Scrambler.fromHex(secret), Data(text.utf8)))
  }

  @objc func isSigned(_ key: String, text: String, signature: String) -> Bool {
    guard let key = try? Scrambler.fromHex(key), let signature = try? Scrambler.fromHex(signature)
    else { return false }
    return Signer.isSigned(key, Data(text.utf8), signature)
  }

  @objc func boxKey(_ secret: String) throws -> String {
    Scrambler.hex(try Signer.boxKey(Scrambler.fromHex(secret)))
  }

  @objc func agree(_ secret: String, key: String) throws -> String {
    Scrambler.hex(try Signer.agree(Scrambler.fromHex(secret), Scrambler.fromHex(key)))
  }

  @objc func scan(_ resolve: @escaping Resolve, _ reject: @escaping Reject) {
    CodeScanner.open { result in
      switch result {
      case .success(let text): resolve(text)
      case .failure: reject("no_scanner")
      }
    }
  }

  /// Failures reach the app as a short code, never with addresses or contents.
  private func work(
    _ resolve: @escaping Resolve, _ reject: @escaping Reject, _ job: @escaping () throws -> Int
  ) {
    worker.async {
      do {
        let status = try autoreleasepool { try job() }
        resolve(status)
      } catch {
        reject((error as? Refused ?? .failed).rawValue)
      }
    }
  }
}
