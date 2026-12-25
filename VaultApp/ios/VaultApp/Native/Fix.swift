/// One measured position. `time` is in milliseconds since 1970.
struct Fix {
  var latitude: Double
  var longitude: Double
  var accuracy: Double
  var time: Double

  /// A rough new position does not replace a good one that is still fresh.
  func isBetter(than old: Fix?) -> Bool {
    guard let old else { return true }
    return time - old.time > 30_000 || (time >= old.time && accuracy <= old.accuracy * 1.5)
  }
}
