import AVFoundation
import UIKit

/// The camera, until it sees a QR code or the person goes back. No picture is kept.
final class CodeScanner: UIViewController, AVCaptureMetadataOutputObjectsDelegate {
  struct NoCamera: Error {}

  private let session = AVCaptureSession()
  /// Starting the camera takes a moment.
  private let worker = DispatchQueue(label: "vault.camera", qos: .userInitiated)
  private var answer: ((Result<String?, Error>) -> Void)?
  private lazy var preview = AVCaptureVideoPreviewLayer(session: session)

  /// Asks for the camera the first time. The answer is nil if the person went back.
  static func open(_ answer: @escaping (Result<String?, Error>) -> Void) {
    AVCaptureDevice.requestAccess(for: .video) { allowed in
      DispatchQueue.main.async {
        let scanner = CodeScanner()
        guard allowed, scanner.prepare(), let front = screenInFront() else {
          return answer(.failure(NoCamera()))
        }
        scanner.answer = answer
        scanner.modalPresentationStyle = .fullScreen
        front.present(scanner, animated: true)
      }
    }
  }

  private func prepare() -> Bool {
    let output = AVCaptureMetadataOutput()
    guard let camera = AVCaptureDevice.default(for: .video),
      let input = try? AVCaptureDeviceInput(device: camera),
      session.canAddInput(input), session.canAddOutput(output)
    else { return false }
    session.addInput(input)
    session.addOutput(output)
    guard output.availableMetadataObjectTypes.contains(.qr) else { return false }
    output.setMetadataObjectsDelegate(self, queue: .main)
    output.metadataObjectTypes = [.qr]
    return true
  }

  override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
  override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .black
    preview.videoGravity = .resizeAspectFill
    view.layer.addSublayer(preview)

    let words = UILabel()
    words.text = "Point the camera at the code"
    words.textColor = .white
    words.textAlignment = .center
    words.numberOfLines = 0
    words.font = .preferredFont(forTextStyle: .title2)
    words.adjustsFontForContentSizeCategory = true
    words.backgroundColor = UIColor.black.withAlphaComponent(0.6)

    var look = UIButton.Configuration.filled()
    look.title = "CANCEL"
    look.baseBackgroundColor = .white
    look.baseForegroundColor = .black
    look.contentInsets = .init(top: 18, leading: 32, bottom: 18, trailing: 32)
    let cancel = UIButton(
      configuration: look, primaryAction: UIAction { [weak self] _ in self?.finish(nil) })

    for part in [words, cancel] {
      part.translatesAutoresizingMaskIntoConstraints = false
      view.addSubview(part)
    }
    let safe = view.safeAreaLayoutGuide
    NSLayoutConstraint.activate([
      words.topAnchor.constraint(equalTo: safe.topAnchor, constant: 24),
      words.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 24),
      words.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -24),
      cancel.bottomAnchor.constraint(equalTo: safe.bottomAnchor, constant: -24),
      cancel.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 24),
      cancel.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -24),
    ])
  }

  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    preview.frame = view.bounds
  }

  override func viewWillAppear(_ animated: Bool) {
    super.viewWillAppear(animated)
    worker.async { [session] in session.startRunning() }
  }

  override func viewDidDisappear(_ animated: Bool) {
    super.viewDidDisappear(animated)
    worker.async { [session] in session.stopRunning() }
  }

  func metadataOutput(
    _ output: AVCaptureMetadataOutput, didOutput metadataObjects: [AVMetadataObject],
    from connection: AVCaptureConnection
  ) {
    let codes = metadataObjects.compactMap { $0 as? AVMetadataMachineReadableCodeObject }
    if let text = codes.lazy.compactMap(\.stringValue).first { finish(text) }
  }

  private func finish(_ text: String?) {
    guard let answer else { return }
    self.answer = nil
    dismiss(animated: true) { answer(.success(text)) }
  }
}
