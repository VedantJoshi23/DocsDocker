import CryptoKit
import Foundation

/// The files in which op-sqlite keeps the vaults, and the working copies of backups beside them.
enum VaultStore {
  static let backup = folder.appendingPathComponent("backup.tmp")
  static let restore = folder.appendingPathComponent("restore.tmp")

  private static let folder =
    FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask)[0]

  private static func vaults() throws -> [URL] {
    try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
      .filter { $0.lastPathComponent.hasPrefix("vault-") }
  }

  /// iOS keeps the key when the app is deleted, but not the vault it opened. A key without a
  /// vault is replaced, so if it is not sure, the answer is yes.
  static var hasVault: Bool { (try? vaults().contains { $0.pathExtension == "db" }) ?? true }

  /// The key never leaves this phone, so a copy in iCloud could not be opened anywhere.
  static func keepOutOfCloud() {
    for var file in ((try? vaults()) ?? []) + [backup, restore] {
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try? file.setResourceValues(values)
    }
  }

  static func dropBackups() {
    for file in [backup, restore] {
      for end in ["", "-journal", "-wal", "-shm"] {
        try? FileManager.default.removeItem(atPath: file.path + end)
      }
    }
  }

  /// Reads both in small parts, so that a large backup does not fill the memory.
  static func areSame(_ a: URL, _ b: URL) throws -> Bool { try seal(a) == seal(b) }

  private static func seal(_ file: URL) throws -> SHA256.Digest {
    let from = try FileHandle(forReadingFrom: file)
    defer { try? from.close() }
    var hash = SHA256()
    while try autoreleasepool(invoking: {
      guard let part = try from.read(upToCount: 1 << 20), !part.isEmpty else { return false }
      hash.update(data: part)
      return true
    }) {}
    return hash.finalize()
  }
}
