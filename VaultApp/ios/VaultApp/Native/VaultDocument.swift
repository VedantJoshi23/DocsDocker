import CoreGraphics
import ImageIO
import PDFKit
import UIKit
import UniformTypeIdentifiers
import Vision

/// A document in memory. Slow: use it away from the main thread. As Document.kt.
final class VaultDocument {
  private static let readingWidth = 2000
  private static let maxSide = 4000
  private static let maxPages = 10
  private static let minText = 20

  let isPdf: Bool
  private let data: Data
  private var pdf: PDFDocument?

  init(_ data: Data, password: String = "") throws {
    self.data = data
    isPdf = VaultDocument.isPdf(data)
    guard isPdf else { return }
    guard let pdf = PDFDocument(data: data) else { throw Refused.unreadable }
    if pdf.isLocked, !password.isEmpty, !pdf.unlock(withPassword: password) {
      throw Refused.locked
    }
    self.pdf = pdf
  }

  /// One page as a picture, and how many there are.
  func page(_ index: Int, width: Int) throws -> (picture: CGImage, count: Int) {
    guard isPdf else { return (try picture(width: width), 1) }
    let pdf = try opened()
    guard let page = pdf.page(at: index) else { throw Refused.unreadable }
    let box = page.bounds(for: .cropBox)
    let onItsSide = page.rotation % 180 != 0
    let size = onItsSide ? CGSize(width: box.height, height: box.width) : box.size
    guard size.width > 0, size.height > 0 else { throw Refused.unreadable }
    let scale = min(
      CGFloat(width) / size.width, CGFloat(VaultDocument.maxSide) / size.height)
    let canvas = CGSize(
      width: max(1, (size.width * scale).rounded()), height: max(1, (size.height * scale).rounded()))
    let drawn = VaultDocument.draw(canvas) { context in
      // A PDF counts from the bottom.
      context.translateBy(x: 0, y: canvas.height)
      context.scaleBy(x: scale, y: -scale)
      page.draw(with: .cropBox, to: context)
    }
    return (drawn, pdf.pageCount)
  }

  /// All the text that can be found, on this phone and without a network.
  func text() throws -> String {
    guard isPdf else { return try VaultDocument.recognise(picture(width: VaultDocument.readingWidth)) }
    let pdf = try opened()
    let written = (0..<min(pdf.pageCount, VaultDocument.maxPages))
      .compactMap { pdf.page(at: $0)?.string }.joined(separator: "\n")
    if written.filter({ $0.isLetter || $0.isNumber }).count >= VaultDocument.minText {
      return written
    }
    // A scan: the pages are pictures. A card's back is often the second one.
    return try (0..<min(pdf.pageCount, 2)).map {
      try VaultDocument.recognise(page($0, width: VaultDocument.readingWidth).picture)
    }.joined(separator: "\n")
  }

  private func opened() throws -> PDFDocument {
    guard let pdf else { throw Refused.unreadable }
    if pdf.isLocked { throw Refused.locked }
    return pdf
  }

  /// The picture the right way up, no wider than `width`.
  private func picture(width: Int) throws -> CGImage {
    guard let source = CGImageSourceCreateWithData(data as CFData, nil),
      let facts = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
      let across = facts[kCGImagePropertyPixelWidth] as? Double,
      let down = facts[kCGImagePropertyPixelHeight] as? Double, across > 0, down > 0
    else { throw Refused.unreadable }
    // Cameras store how the phone was held instead of turning the picture.
    let onItsSide = (facts[kCGImagePropertyOrientation] as? Int ?? 1) >= 5
    let (w, h) = onItsSide ? (down, across) : (across, down)
    let scale = min(1, Double(width) / w, Double(VaultDocument.maxSide) / h)
    let options: [CFString: Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways: true,
      kCGImageSourceCreateThumbnailWithTransform: true,
      kCGImageSourceThumbnailMaxPixelSize: Int((max(w, h) * scale).rounded()),
    ]
    guard let picture = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
    else { throw Refused.unreadable }
    return picture
  }

  /// English and, where this iOS can read it, Hindi. There is no reader for Gujarati.
  static func recognise(_ picture: CGImage) throws -> String {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    // It would turn numbers and names into ordinary words.
    request.usesLanguageCorrection = false
    let known = (try? request.supportedRecognitionLanguages()) ?? []
    request.recognitionLanguages = ["en-US", "hi-IN"].filter(known.contains)
    try VNImageRequestHandler(cgImage: picture).perform([request])
    let (width, height) = (Double(picture.width), Double(picture.height))
    return Rows.join(
      (request.results ?? []).compactMap { line in
        guard let best = line.topCandidates(1).first else { return nil }
        // Vision counts from the bottom, and from 0 to 1.
        let point = { (p: CGPoint) in (x: p.x * width, y: (1 - p.y) * height) }
        let (left, right) = (point(line.topLeft), point(line.topRight))
        let below = point(line.bottomLeft)
        let far = point(line.bottomRight)
        return Piece(
          text: best.string,
          x: (left.x + far.x) / 2,
          y: (left.y + far.y) / 2,
          height: hypot(below.x - left.x, below.y - left.y),
          angle: atan2(right.y - left.y, right.x - left.x) * 180 / .pi)
      })
  }

  /// White, and exactly this many pixels.
  static func draw(_ size: CGSize, _ content: (CGContext) -> Void) -> CGImage {
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    return UIGraphicsImageRenderer(size: size, format: format).image { context in
      UIColor.white.setFill()
      context.fill(CGRect(origin: .zero, size: size))
      content(context.cgContext)
    }.cgImage!
  }

  static func pictureType(_ data: Data) -> UTType {
    CGImageSourceCreateWithData(data as CFData, nil).flatMap(CGImageSourceGetType)
      .flatMap { UTType($0 as String) } ?? .image
  }

  static func isPdf(_ data: Data) -> Bool {
    // A PDF may have a little other data in front.
    data.prefix(1024).range(of: Data("%PDF-".utf8)) != nil
  }
}
