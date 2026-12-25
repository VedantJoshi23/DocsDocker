import UIKit
import UniformTypeIdentifiers

/// Brings documents in and out of Oritra, and draws and reads them. All of it in memory. The
/// screens' side is src/native/NativeVaultFiles.ts.
@objc(VaultFilesHost)
final class FilesHost: NSObject {
  private let worker = DispatchQueue(label: "vault.files", qos: .userInitiated)
  private var fetchedFile: Data?

  @objc init(onArrived: @escaping () -> Void) {
    super.init()
    Arrival.onArrived = onArrived
  }

  @objc func close() {
    Arrival.onArrived = nil
    fetchedFile = nil
  }

  // MARK: - In

  @objc func pick(_ what: String, _ resolve: @escaping Resolve, _ reject: @escaping Reject) {
    let answer = { (picked: Picker.Picked?) in
      switch picked {
      case .picture(let provider):
        let name = provider.suggestedName
        Arrival.picture(provider) { contents in
          DispatchQueue.main.async {
            Arrival.put(.init(contents: contents, name: name, from: "photos on this phone"))
          }
        }
      case .file(let url):
        let name = url.lastPathComponent
        self.worker.async {
          let contents = Arrival.take(url)
          DispatchQueue.main.async {
            Arrival.put(.init(contents: contents, name: name, from: "files on this phone"))
          }
        }
      case nil: break
      }
    }
    let shown = what == "photo" ? Picker.picture(answer) : Picker.file([.pdf, .image], answer)
    shown ? resolve(nil) : reject("nothing_to_pick_with")
  }

  @objc func fetch(_ resolve: @escaping Resolve, _ reject: @escaping Reject) {
    guard let file = Arrival.waiting else { return resolve(nil) }
    switch file.contents {
    case .success(let data):
      fetchedFile = data
      resolve(["name": file.name ?? NSNull(), "from": file.from ?? NSNull()] as [String: Any])
    case .failure(let refused): reject(refused.rawValue)
    }
  }

  @objc func fetched() -> Data? {
    defer { fetchedFile = nil }
    return fetchedFile
  }

  @objc func forget() {
    Arrival.forget()
    fetchedFile = nil
  }

  @objc func pickCode(_ resolve: @escaping Resolve, _ reject: @escaping Reject) {
    let shown = Picker.picture { picked in
      guard case .picture(let provider) = picked else { return resolve(nil) }
      Arrival.picture(provider) { contents in
        self.work(resolve, reject) { try CodePicture.read(contents.get()) }
      }
    }
    if !shown { reject("nothing_to_pick_with") }
  }

  // MARK: - Showing and reading

  @objc func page(
    _ file: Data, password: String, index: Int, width: Int, _ resolve: @escaping Resolve,
    _ reject: @escaping Reject
  ) {
    work(resolve, reject) {
      let document = try VaultDocument(file, password: password)
      let (picture, count) = try document.page(index, width: width)
      guard let jpeg = UIImage(cgImage: picture).jpegData(compressionQuality: 0.85) else {
        throw Refused.unreadable
      }
      return [
        "type": document.isPdf ? "pdf" : "picture",
        "count": count,
        "width": picture.width,
        "height": picture.height,
        "uri": "data:image/jpeg;base64," + jpeg.base64EncodedString(),
      ] as [String: Any]
    }
  }

  @objc func details(
    _ file: Data, password: String, _ resolve: @escaping Resolve, _ reject: @escaping Reject
  ) {
    work(resolve, reject) {
      let found = DetailReader.read(try VaultDocument(file, password: password).text())
      return [
        "kind": found.kind?.rawValue ?? NSNull(),
        "number": found.number ?? NSNull(),
        "expiry": found.expiry?.text ?? NSNull(),
        "neverExpires": found.neverExpires,
      ] as [String: Any]
    }
  }

  // MARK: - Out

  @objc func share(
    _ file: Data, name: String, _ resolve: @escaping Resolve, _ reject: @escaping Reject
  ) {
    let type = VaultDocument.isPdf(file) ? UTType.pdf : VaultDocument.pictureType(file)
    send(file, type, name, resolve, reject)
  }

  @objc func shareCode(
    _ rows: [String], words: String, name: String, _ resolve: @escaping Resolve,
    _ reject: @escaping Reject
  ) {
    worker.async {
      let png = UIImage(cgImage: CodePicture.draw(rows, words: words)).pngData()
      DispatchQueue.main.async {
        guard let png else { return reject(Refused.unreadable.rawValue) }
        self.send(png, .png, name, resolve, reject)
      }
    }
  }

  /// The phone's share menu. The other app gets it from memory: Oritra writes no copy.
  private func send(
    _ data: Data, _ type: UTType, _ name: String, _ resolve: Resolve, _ reject: Reject
  ) {
    guard let front = screenInFront() else { return reject("closed") }
    let item = NSItemProvider()
    // iOS adds the ending itself.
    item.suggestedName = (name as NSString).deletingPathExtension
    item.registerDataRepresentation(forTypeIdentifier: type.identifier, visibility: .all) { done in
      done(data, nil)
      return nil
    }
    let shared = UIActivityItemsConfiguration(itemProviders: [item])
    shared.metadataProvider = { $0 == .title ? name : nil }
    let menu = UIActivityViewController(activityItemsConfiguration: shared)
    // An iPad shows it as a bubble, which has to point at something.
    menu.popoverPresentationController?.sourceView = front.view
    menu.popoverPresentationController?.sourceRect = CGRect(
      x: front.view.bounds.midX, y: front.view.bounds.maxY - 80, width: 1, height: 1)
    front.present(menu, animated: true)
    resolve(nil)
  }

  // MARK: - Backups

  @objc func saveBackup(_ name: String, _ resolve: @escaping Resolve, _ reject: @escaping Reject) {
    // The picker takes the file's own name. A second name for the same file needs no space.
    let named = FileManager.default.temporaryDirectory
      .appendingPathComponent((name as NSString).lastPathComponent)
    try? FileManager.default.removeItem(at: named)
    do {
      try FileManager.default.linkItem(at: VaultStore.backup, to: named)
    } catch {
      return reject(Refused.unreadable.rawValue)
    }
    let shown = Picker.place(for: named) { picked in
      self.work(resolve, reject) {
        defer { try? FileManager.default.removeItem(at: named) }
        guard case .file(let there) = picked else { return false }
        let allowed = there.startAccessingSecurityScopedResource()
        defer { if allowed { there.stopAccessingSecurityScopedResource() } }
        guard try VaultStore.areSame(VaultStore.backup, there) else { throw Refused.unreadable }
        return true
      }
    }
    if !shown { reject("nothing_to_pick_with") }
  }

  @objc func chooseBackup(_ resolve: @escaping Resolve, _ reject: @escaping Reject) {
    let shown = Picker.file([.item]) { picked in
      self.work(resolve, reject) {
        guard case .file(let copy) = picked else { return false }
        try? FileManager.default.removeItem(at: VaultStore.restore)
        try FileManager.default.moveItem(at: copy, to: VaultStore.restore)
        return true
      }
    }
    if !shown { reject("nothing_to_pick_with") }
  }

  @objc func dropBackups() { VaultStore.dropBackups() }

  @objc func hasVault() -> Bool { VaultStore.hasVault }

  /// Runs `job` away from the screen. Failures reach the app as a short code, never with contents.
  private func work(
    _ resolve: @escaping Resolve, _ reject: @escaping Reject, _ job: @escaping () throws -> Any?
  ) {
    worker.async {
      do {
        let answer = try autoreleasepool { try job() }
        resolve(answer)
      } catch {
        reject((error as? Refused ?? .unreadable).rawValue)
      }
    }
  }
}
