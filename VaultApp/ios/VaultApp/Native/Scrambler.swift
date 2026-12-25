import CryptoKit
import Foundation

enum Refused: String, Error {
  /// The file is larger than Oritra takes.
  case tooBig = "too_big"
  /// The PDF needs a password, or was given a wrong one.
  case locked
  /// Neither a PDF nor a picture this phone can show.
  case unreadable
  case offline
  /// The key does not fit, or something in the file is different.
  case damaged
  case failed
}

/// AES-256-GCM as Apple provides it. The result starts with 12 random bytes, as in Scrambler.kt.
enum Scrambler {
  /// `name` is sealed in, so that one file cannot be passed off as another.
  static func scramble(_ plain: Data, key: Data, name: String) throws -> Data {
    let sealed = try AES.GCM.seal(plain, using: checked(key), authenticating: Data(name.utf8))
    guard let combined = sealed.combined else { throw Refused.failed }
    return combined
  }

  /// Throws if a single bit is different, or the key or name is another one.
  static func unscramble(_ scrambled: Data, key: Data, name: String) throws -> Data {
    try unscramble(scrambled, key: key, sealed: Data(name.utf8))
  }

  static func unscramble(_ scrambled: Data, key: Data, sealed: Data) throws -> Data {
    let key = try checked(key)
    do {
      let box = try AES.GCM.SealedBox(combined: scrambled)
      return try AES.GCM.open(box, using: key, authenticating: sealed)
    } catch {
      throw Refused.damaged
    }
  }

  private static func checked(_ key: Data) throws -> SymmetricKey {
    guard key.count == 32 else { throw Refused.failed }
    return SymmetricKey(data: key)
  }

  static func fromHex(_ text: String) throws -> Data {
    let letters = Array(text.utf8)
    guard letters.count % 2 == 0 else { throw Refused.failed }
    return try Data(
      stride(from: 0, to: letters.count, by: 2).map { i in
        guard let high = digit(letters[i]), let low = digit(letters[i + 1]) else {
          throw Refused.failed
        }
        return high << 4 | low
      })
  }

  private static func digit(_ letter: UInt8) -> UInt8? {
    switch letter {
    case 48...57: return letter - 48
    case 97...102: return letter - 87
    case 65...70: return letter - 55
    default: return nil
    }
  }

  static func hex(_ data: Data) -> String { data.map { String(format: "%02x", $0) }.joined() }
}

/// Signatures (Ed25519) and the key two people share (X25519). They fit those of Signer.kt.
enum Signer {
  static func signKey(_ secret: Data) throws -> Data {
    try Curve25519.Signing.PrivateKey(rawRepresentation: secret).publicKey.rawRepresentation
  }

  static func sign(_ secret: Data, _ text: Data) throws -> Data {
    try Curve25519.Signing.PrivateKey(rawRepresentation: secret).signature(for: text)
  }

  /// False for anything that is not a signature of this text by this key.
  static func isSigned(_ key: Data, _ text: Data, _ signature: Data) -> Bool {
    guard let key = try? Curve25519.Signing.PublicKey(rawRepresentation: key) else { return false }
    return key.isValidSignature(signature, for: text)
  }

  static func boxKey(_ secret: Data) throws -> Data {
    try Curve25519.KeyAgreement.PrivateKey(rawRepresentation: secret).publicKey.rawRepresentation
  }

  /// The same for both sides. Refuses keys that would give the same to everybody.
  static func agree(_ secret: Data, _ key: Data) throws -> Data {
    let mine = try Curve25519.KeyAgreement.PrivateKey(rawRepresentation: secret)
    let theirs = try Curve25519.KeyAgreement.PublicKey(rawRepresentation: key)
    let shared = try mine.sharedSecretFromKeyAgreement(with: theirs).withUnsafeBytes { Data($0) }
    guard shared.contains(where: { $0 != 0 }) else { throw Refused.failed }
    return shared
  }
}
