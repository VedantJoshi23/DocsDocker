import ContactsUI
import CoreLocation
import MessageUI
import UIKit

/// Calls, the help message and the phone's position. The person always does the last step. The
/// screens' side is src/native/NativeVaultHelp.ts. Used on the main thread, except `state`.
@objc(VaultHelpHost)
final class HelpHost: NSObject, MFMessageComposeViewControllerDelegate, CNContactPickerDelegate,
  UIAdaptivePresentationControllerDelegate
{
  private let whereabouts: Whereabouts
  private var picking: Resolve?

  @objc init(onPosition: @escaping ([String: Any]) -> Void) {
    whereabouts = Whereabouts { fix in
      onPosition([
        "latitude": fix.latitude, "longitude": fix.longitude, "accuracy": fix.accuracy,
        "time": fix.time,
      ])
    }
  }

  /// iOS asks "Call this number?" itself.
  @objc func dial(_ number: String, _ resolve: @escaping Resolve, _ reject: @escaping Reject) {
    let digits = number.filter { "+0123456789,;*#".contains($0) }
    guard let encoded = digits.addingPercentEncoding(withAllowedCharacters: .init(charactersIn: "+0123456789,;*")),
      !encoded.isEmpty, let url = URL(string: "tel:\(encoded)")
    else { return reject("no_app") }
    UIApplication.shared.open(url) { $0 ? resolve(nil) : reject("no_app") }
  }

  @objc func message(
    _ numbers: [String], text: String, _ resolve: @escaping Resolve, _ reject: @escaping Reject
  ) {
    guard MFMessageComposeViewController.canSendText(), let front = screenInFront() else {
      return reject("no_app")
    }
    let screen = MFMessageComposeViewController()
    screen.recipients = numbers
    screen.body = text
    screen.messageComposeDelegate = self
    front.present(screen, animated: true)
    resolve(nil)
  }

  func messageComposeViewController(
    _ controller: MFMessageComposeViewController, didFinishWith result: MessageComposeResult
  ) {
    controller.dismiss(animated: true)
  }

  @objc func pickContact(_ resolve: @escaping Resolve, _ reject: @escaping Reject) {
    guard let front = screenInFront() else { return reject("no_app") }
    chosen(nil)
    picking = resolve
    let screen = CNContactPickerViewController()
    screen.delegate = self
    screen.displayedPropertyKeys = [CNContactPhoneNumbersKey]
    screen.predicateForEnablingContact = NSPredicate(format: "phoneNumbers.@count > 0")
    // With several numbers, the person chooses one of them.
    screen.predicateForSelectionOfContact = NSPredicate(format: "phoneNumbers.@count == 1")
    screen.predicateForSelectionOfProperty = NSPredicate(format: "key == 'phoneNumbers'")
    screen.presentationController?.delegate = self
    front.present(screen, animated: true)
  }

  func contactPicker(_ picker: CNContactPickerViewController, didSelect contact: CNContact) {
    chosen(contact, contact.phoneNumbers.first?.value)
  }

  func contactPicker(
    _ picker: CNContactPickerViewController, didSelect contactProperty: CNContactProperty
  ) {
    chosen(contactProperty.contact, contactProperty.value as? CNPhoneNumber)
  }

  func contactPickerDidCancel(_ picker: CNContactPickerViewController) { chosen(nil) }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    chosen(nil)
  }

  private func chosen(_ contact: CNContact?, _ number: CNPhoneNumber? = nil) {
    let resolve = picking
    picking = nil
    guard let contact, let number else {
      resolve?(nil)
      return
    }
    resolve?([
      "name": CNContactFormatter.string(from: contact, style: .fullName) ?? "",
      "phone": number.stringValue,
    ])
  }

  @objc var positionState: String { whereabouts.state }
  @objc func startPosition() { whereabouts.start() }
  @objc func stopPosition() { whereabouts.stop() }
  @objc func askPosition(_ resolve: @escaping Resolve) { whereabouts.ask { resolve($0) } }
}

/// Where the phone is. Nothing leaves the phone, and nothing is measured behind another app.
final class Whereabouts: NSObject, CLLocationManagerDelegate {
  private let manager = CLLocationManager()
  private let onFix: (Fix) -> Void
  private var best: Fix?
  private var asked: [(Bool) -> Void] = []

  init(onFix: @escaping (Fix) -> Void) {
    self.onFix = onFix
    super.init()
    manager.delegate = self
    manager.desiredAccuracy = kCLLocationAccuracyBest
  }

  private var isAllowed: Bool {
    [.authorizedWhenInUse, .authorizedAlways].contains(manager.authorizationStatus)
  }

  /// Not for the main thread: iOS may take a moment to answer.
  var state: String {
    if !CLLocationManager.locationServicesEnabled() { return "off" }
    return isAllowed ? "allowed" : "notAllowed"
  }

  /// False at once if the person has turned it down before: iOS asks only once.
  func ask(_ answer: @escaping (Bool) -> Void) {
    if manager.authorizationStatus != .notDetermined { return answer(isAllowed) }
    asked.append(answer)
    vaultIsAsking = true
    manager.requestWhenInUseAuthorization()
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    if manager.authorizationStatus == .notDetermined { return }
    let waiting = asked
    asked = []
    vaultIsAsking = false
    waiting.forEach { $0(isAllowed) }
  }

  /// Again after the permission has changed.
  func start() {
    best = nil
    guard isAllowed else { return }
    if let last = manager.location { take(last) }
    manager.startUpdatingLocation()
  }

  func stop() { manager.stopUpdatingLocation() }

  func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    locations.forEach(take)
  }

  /// It keeps trying by itself.
  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {}

  private func take(_ place: CLLocation) {
    guard place.horizontalAccuracy >= 0 else { return }
    let fix = Fix(
      latitude: place.coordinate.latitude, longitude: place.coordinate.longitude,
      accuracy: place.horizontalAccuracy, time: place.timestamp.timeIntervalSince1970 * 1000)
    if fix.isBetter(than: best) {
      best = fix
      onFix(fix)
    }
  }
}
