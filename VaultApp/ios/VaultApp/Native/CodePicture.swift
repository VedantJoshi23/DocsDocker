import CoreImage
import UIKit

/// The code with which relatives join, as a picture that can be sent and read again.
enum CodePicture {
  private static let width = 1080
  /// Readers need a light edge of four squares.
  private static let edge = 4
  private static let readingWidth = 2000

  /// `rows` has a 1 for every dark square. `words` go below it, the first line larger.
  static func draw(_ rows: [String], words: String) -> CGImage {
    let square = width / (rows.count + 2 * edge)
    let start = (width - rows.count * square) / 2
    let below = start + rows.count * square + edge * square
    let parts = words.split(separator: "\n", maxSplits: 1, omittingEmptySubsequences: false)
    let name = lines(String(parts.first ?? ""), size: 52, weight: .bold)
    let rest = lines(parts.count > 1 ? String(parts[1]) : "", size: 38, weight: .regular)
    let room = CGSize(width: width - 120, height: 4000)
    let height = { (text: NSAttributedString) in
      ceil(text.boundingRect(with: room, options: .usesLineFragmentOrigin, context: nil).height)
    }
    let (first, second) = (height(name), height(rest))
    let size = CGSize(
      width: CGFloat(width), height: CGFloat(below) + first + second + CGFloat(start))
    return VaultDocument.draw(size) { context in
      UIColor.black.setFill()
      for (y, row) in rows.enumerated() {
        for (x, dark) in row.enumerated() where dark == "1" {
          context.fill(
            CGRect(x: start + x * square, y: start + y * square, width: square, height: square))
        }
      }
      name.draw(
        with: CGRect(x: 60, y: CGFloat(below), width: room.width, height: first),
        options: .usesLineFragmentOrigin, context: nil)
      rest.draw(
        with: CGRect(x: 60, y: CGFloat(below) + first, width: room.width, height: second),
        options: .usesLineFragmentOrigin, context: nil)
    }
  }

  private static func lines(_ text: String, size: CGFloat, weight: UIFont.Weight)
    -> NSAttributedString
  {
    let style = NSMutableParagraphStyle()
    style.alignment = .center
    style.lineHeightMultiple = 1.2
    return NSAttributedString(
      string: text,
      attributes: [
        .font: UIFont.systemFont(ofSize: size, weight: weight),
        .foregroundColor: UIColor.black,
        .paragraphStyle: style,
      ])
  }

  /// What every code in the picture says. Read on this phone. Slow: not for the main thread.
  static func read(_ data: Data) throws -> [String] {
    let picture = try VaultDocument(data).page(0, width: readingWidth).picture
    // Vision finds them too, but not on a simulator, so it could not be tested there.
    let reader = CIDetector(
      ofType: CIDetectorTypeQRCode, context: nil,
      options: [CIDetectorAccuracy: CIDetectorAccuracyHigh])
    let codes = reader?.features(in: CIImage(cgImage: picture)) ?? []
    return codes.compactMap { ($0 as? CIQRCodeFeature)?.messageString }
  }
}
