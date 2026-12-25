import Foundation

/// The folder for scrambled files in Supabase.
final class FileServer: NSObject, URLSessionTaskDelegate {
  private static let maxBytes = 25 * 1024 * 1024

  private let url: String
  private let key: String
  private lazy var session: URLSession = {
    // Nothing of it is written to the phone.
    let settings = URLSessionConfiguration.ephemeral
    settings.timeoutIntervalForRequest = 60
    settings.urlCache = nil
    settings.httpCookieStorage = nil
    return URLSession(configuration: settings, delegate: self, delegateQueue: nil)
  }()

  init(url: String, key: String) {
    self.url = url
    self.key = key
  }

  /// The server's status. 200 if the file is there now.
  func put(_ path: String, _ scrambled: Data, session: String) throws -> Int {
    try ask("POST", "object/vault/\(path)", session, scrambled).status
  }

  /// The status, and the file if it is 200.
  func get(_ path: String, session: String) throws -> (status: Int, file: Data?) {
    let (status, body) = try ask("GET", "object/authenticated/vault/\(path)", session, nil)
    if status == 200, body.count > FileServer.maxBytes { throw Refused.offline }
    return (status, status == 200 ? body : nil)
  }

  /// Waits for the answer, so it has to be called away from the main thread.
  private func ask(_ method: String, _ path: String, _ pass: String, _ body: Data?) throws
    -> (status: Int, body: Data)
  {
    guard let address = URL(string: "\(url)/storage/v1/\(path)") else { throw Refused.failed }
    var request = URLRequest(url: address)
    request.httpMethod = method
    request.setValue(key, forHTTPHeaderField: "apikey")
    request.setValue("Bearer \(pass)", forHTTPHeaderField: "Authorization")
    if body != nil {
      request.setValue("application/octet-stream", forHTTPHeaderField: "Content-Type")
    }
    var answer: (Int, Data)?
    let done = DispatchSemaphore(value: 0)
    let finish = { (data: Data?, response: URLResponse?, _: Error?) in
      if let response = response as? HTTPURLResponse {
        answer = (response.statusCode, data ?? Data())
      }
      done.signal()
    }
    let task =
      body.map { session.uploadTask(with: request, from: $0, completionHandler: finish) }
      ?? session.dataTask(with: request, completionHandler: finish)
    task.resume()
    done.wait()
    guard let (status, data) = answer else { throw Refused.offline }
    return (FileServer.realStatus(status, data), data)
  }

  /// Supabase answers many errors with 400 and puts the real status into the text.
  private static func realStatus(_ status: Int, _ body: Data) -> Int {
    guard status == 400,
      let answer = try? JSONSerialization.jsonObject(with: body) as? [String: Any]
    else { return status }
    return (answer["statusCode"] as? String).flatMap(Int.init) ?? answer["statusCode"] as? Int ?? 400
  }

  /// The session must not follow a redirect to another place.
  func urlSession(
    _ session: URLSession, task: URLSessionTask,
    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
    completionHandler: @escaping (URLRequest?) -> Void
  ) {
    completionHandler(nil)
  }

  func close() { session.finishTasksAndInvalidate() }
}
