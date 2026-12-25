import PhotosUI
import UIKit
import UniformTypeIdentifiers

/// How an answer or a refusal gets back to the app.
typealias Resolve = (Any?) -> Void
typealias Reject = (String) -> Void

/// Oritra has just made iOS ask the person something, so the app stays visible behind the question.
var vaultIsAsking = false

/// For the speech part, which is not Swift.
@objc(VaultAsking)
final class Asking: NSObject {
  @objc static func set(_ asking: Bool) {
    DispatchQueue.main.async { vaultIsAsking = asking }
  }
}

/// The screen in front, on which another one can be opened.
func screenInFront() -> UIViewController? {
  let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
  // Not any window: the cover in SceneDelegate.swift, or the keyboard, has one too.
  let window = scenes.lazy.compactMap { ($0.delegate as? UIWindowSceneDelegate)?.window }.first
  var front = window??.rootViewController
  while let next = front?.presentedViewController, !next.isBeingDismissed { front = next }
  return front
}

/// One of iOS's own pickers, until the person has chosen or gone back. Oritra gets only what is
/// chosen, so it needs no permission.
final class Picker: NSObject, PHPickerViewControllerDelegate, UIDocumentPickerDelegate,
  UIAdaptivePresentationControllerDelegate
{
  enum Picked {
    case picture(NSItemProvider)
    case file(URL)
  }

  /// iOS does not keep the one that listens to a picker.
  private static var open: Picker?
  private var answer: ((Picked?) -> Void)?

  /// False if there is no screen to open it on.
  static func picture(_ answer: @escaping (Picked?) -> Void) -> Bool {
    var settings = PHPickerConfiguration()
    settings.filter = .images
    // As a JPEG where the photo is of a newer kind, which the family's other phones may not know.
    settings.preferredAssetRepresentationMode = .compatible
    let screen = PHPickerViewController(configuration: settings)
    return show(screen, answer) { screen.delegate = $0 }
  }

  /// iOS makes a copy for Oritra, which Oritra has to remove.
  static func file(_ types: [UTType], _ answer: @escaping (Picked?) -> Void) -> Bool {
    let screen = UIDocumentPickerViewController(forOpeningContentTypes: types, asCopy: true)
    return show(screen, answer) { screen.delegate = $0 }
  }

  /// The answer is the place where the copy is now.
  static func place(for file: URL, _ answer: @escaping (Picked?) -> Void) -> Bool {
    let screen = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
    return show(screen, answer) { screen.delegate = $0 }
  }

  private static func show(
    _ screen: UIViewController, _ answer: @escaping (Picked?) -> Void, listen: (Picker) -> Void
  ) -> Bool {
    guard let front = screenInFront() else { return false }
    open?.finish(nil)
    let picker = Picker()
    picker.answer = answer
    open = picker
    listen(picker)
    screen.presentationController?.delegate = picker
    front.present(screen, animated: true)
    return true
  }

  private func finish(_ picked: Picked?) {
    let answer = answer
    self.answer = nil
    if Picker.open === self { Picker.open = nil }
    answer?(picked)
  }

  func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
    picker.dismiss(animated: true)
    finish(results.first.map { .picture($0.itemProvider) })
  }

  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    finish(urls.first.map { .file($0) })
  }

  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finish(nil) }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    finish(nil)
  }
}
