import UIKit

/// The file another app shared, or the person picked, until it is saved or turned down. It is
/// kept in memory only: the vault may still be closed, and nothing may stay on the phone
/// unencrypted. As Arrival.kt.
enum Arrival {
  struct File {
    let contents: Result<Data, Refused>
    let name: String?
    let from: String?
  }

  static let maxBytes = 20 * 1024 * 1024

  private(set) static var waiting: File?
  static var onArrived: (() -> Void)?

  /// Takes what another app shared. iOS has put a copy into one of Oritra's inboxes. A link to
  /// anything else, such as Oritra's own files, is not followed.
  static func receive(_ urls: [URL]) {
    let shared = urls.filter { url in url.isFileURL && inboxes.contains { isIn($0, url) } }
    if let url = shared.first { put(File(contents: take(url), name: url.lastPathComponent, from: nil)) }
    shared.dropFirst().forEach { try? FileManager.default.removeItem(at: $0) }
  }

  static func put(_ file: File) {
    waiting = file
    onArrived?()
  }

  static func forget() { waiting = nil }

  /// Reads a copy that iOS made for Oritra, and removes it.
  static func take(_ copy: URL) -> Result<Data, Refused> {
    defer { try? FileManager.default.removeItem(at: copy) }
    return read(copy)
  }

  private static func read(_ url: URL) -> Result<Data, Refused> {
    guard let size = try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize else {
      return .failure(.unreadable)
    }
    if size > maxBytes { return .failure(.tooBig) }
    return (try? Data(contentsOf: url)).map { .success($0) } ?? .failure(.unreadable)
  }

  static func picture(_ from: NSItemProvider, _ done: @escaping (Result<Data, Refused>) -> Void) {
    from.loadDataRepresentation(forTypeIdentifier: "public.image") { data, _ in
      guard let data else { return done(.failure(.unreadable)) }
      done(data.count > maxBytes ? .failure(.tooBig) : .success(data))
    }
  }

  /// Copies are left behind if Oritra was closed before it could read them.
  static func tidy() {
    let files = FileManager.default
    for folder in inboxes + [files.temporaryDirectory] {
      let left = (try? files.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
      left.forEach { try? files.removeItem(at: $0) }
    }
  }

  /// Which of the two iOS uses depends on its version and on the other app.
  static var inboxes: [URL] {
    let files = FileManager.default
    return [
      files.urls(for: .documentDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("Inbox", isDirectory: true),
      files.temporaryDirectory
        .appendingPathComponent("\(Bundle.main.bundleIdentifier ?? "")-Inbox", isDirectory: true),
    ]
  }

  private static func isIn(_ folder: URL, _ file: URL) -> Bool {
    file.resolvingSymlinksInPath().deletingLastPathComponent().path
      == folder.resolvingSymlinksInPath().path
  }
}
