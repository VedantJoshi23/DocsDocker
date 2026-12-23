// Makes every app icon and splash image from the one vault picture.
// Run from VaultApp:  swift scripts/make-icons.swift "../Document Vault App Icon.png"
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

/// The vault itself; the rest of the 3456px picture is empty apart from a
/// small sparkle mark in the bottom-right corner, which this leaves out.
let vaultArea = CGRect(x: 554, y: 246, width: 2351, height: 2975)
let vaultRatio = vaultArea.width / vaultArea.height
let sRGB = CGColorSpace(name: CGColorSpace.sRGB)!
/// accent900, the app's dark header colour.
let ground = CGColor(colorSpace: sRGB, components: [29 / 255, 45 / 255, 61 / 255, 1])!

guard CommandLine.arguments.count == 2,
  let source = CGImageSourceCreateWithURL(
    URL(fileURLWithPath: CommandLine.arguments[1]) as CFURL, nil),
  let picture = CGImageSourceCreateImageAtIndex(source, 0, nil),
  let vault = picture.cropping(to: vaultArea)
else { fatalError("Give the path of the vault picture") }

enum Shape { case none, square, rounded, circle }

func make(
  _ path: String, _ width: Int, _ height: Int, vaultHeight: CGFloat,
  on shape: Shape = .none, grey: Bool = false
) {
  let alpha: CGImageAlphaInfo = shape == .square ? .noneSkipLast : .premultipliedLast
  let c = CGContext(
    data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
    space: sRGB, bitmapInfo: alpha.rawValue)!
  c.interpolationQuality = .high
  let all = CGRect(x: 0, y: 0, width: width, height: height)
  c.setFillColor(ground)
  switch shape {
  case .none: break
  case .square: c.fill(all)
  case .circle: c.fillEllipse(in: all)
  case .rounded:
    let r = all.width * 0.18
    c.addPath(CGPath(roundedRect: all, cornerWidth: r, cornerHeight: r, transform: nil))
    c.fillPath()
  }
  let h = vaultHeight * all.height
  let box = CGRect(x: all.midX - h * vaultRatio / 2, y: all.midY - h / 2, width: h * vaultRatio, height: h)
  c.draw(vault, in: box)
  if grey {
    // Keep the light and dark of the picture, drop its colour.
    c.clip(to: box, mask: vaultMask)
    c.setBlendMode(.saturation)
    c.setFillColor(CGColor(colorSpace: sRGB, components: [0.5, 0.5, 0.5, 1])!)
    c.fill(box)
  }
  let url = URL(fileURLWithPath: path)
  try! FileManager.default.createDirectory(
    at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
  let out = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(out, c.makeImage()!, nil)
  guard CGImageDestinationFinalize(out) else { fatalError("Could not write \(path)") }
}

/// The vault's outline, as a mask for recolouring only the vault.
let vaultMask: CGImage = {
  let w = vault.width, h = vault.height
  let c = CGContext(
    data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: sRGB,
    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  c.draw(vault, in: CGRect(x: 0, y: 0, width: w, height: h))
  c.setBlendMode(.sourceIn)
  c.setFillColor(CGColor(colorSpace: sRGB, components: [1, 1, 1, 1])!)
  c.fill(CGRect(x: 0, y: 0, width: w, height: h))
  let g = CGContext(
    data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
  g.draw(c.makeImage()!, in: CGRect(x: 0, y: 0, width: w, height: h))
  return g.makeImage()!
}()

// iOS app icon: normal, dark (iOS supplies the background) and tinted.
let icons = "ios/VaultApp/Images.xcassets/AppIcon.appiconset"
make("\(icons)/icon.png", 1024, 1024, vaultHeight: 0.80, on: .square)
make("\(icons)/icon-dark.png", 1024, 1024, vaultHeight: 0.80)
make("\(icons)/icon-tinted.png", 1024, 1024, vaultHeight: 0.80, grey: true)

// Android app icon. Phones cut the 108dp foreground to a shape of their own;
// 56dp keeps the vault inside every one. The other two are for Android 7.
let res = "android/app/src/main/res"
for (density, scale) in [("mdpi", 1.0), ("hdpi", 1.5), ("xhdpi", 2.0), ("xxhdpi", 3.0), ("xxxhdpi", 4.0)] {
  let full = Int(108 * scale), old = Int(48 * scale)
  make("\(res)/mipmap-\(density)/ic_launcher_foreground.png", full, full, vaultHeight: 56 / 108)
  make("\(res)/mipmap-\(density)/ic_launcher.png", old, old, vaultHeight: 0.80, on: .rounded)
  make("\(res)/mipmap-\(density)/ic_launcher_round.png", old, old, vaultHeight: 0.74, on: .circle)
}

// Launch screens: the vault 120 × 152, the size the in-app splash starts from.
make("\(res)/drawable-xxhdpi/splash_vault.png", 864, 864, vaultHeight: 152 / 288)
// In-app splash: the vault 150 × 190.
for scale in [1, 2, 3] {
  let suffix = scale == 1 ? "" : "@\(scale)x"
  let launch = "ios/VaultApp/Images.xcassets/SplashVault.imageset/vault\(suffix).png"
  make(launch, 120 * scale, 152 * scale, vaultHeight: 1)
  make("assets/images/splash-vault\(suffix).png", 150 * scale, 190 * scale, vaultHeight: 1)
}
