import Foundation

/// What was found in a document's text. Always a suggestion: the person has to confirm it.
struct Details: Equatable {
  var kind: Kind?
  var number: String?
  var expiry: Day?
  var neverExpires = false
}

/// The names are the ones the app knows, so they are the same as in DetailReader.kt.
enum Kind: String {
  case PASSPORT, LICENCE, PUC, MOTOR_INSURANCE, RC, AADHAAR, PAN
}

/// Finds a document's kind, number and expiry date in plain text. The same rules as
/// DetailReader.kt, so that both kinds of phone find the same.
enum DetailReader {
  // Most telling words first: an insurance policy also mentions the vehicle's registration.
  private static let kinds: [(Kind, Pattern)] = [
    (.PASSPORT, Pattern(#"P<IND|REPUBLIC OF INDIA[\s\S]*PASSPORT|PASSPORT NO"#)),
    (.MOTOR_INSURANCE, Pattern(#"INSURANCE|POLICY (NO|NUMBER)"#)),
    (.PUC, Pattern(#"POLLUTION UNDER CONTROL|\bPUCC?\b"#)),
    (.LICENCE, Pattern(#"DRIVING LICEN[CS]E"#)),
    (.RC, Pattern(#"CERTIFICATE OF REGISTRATION|REGISTRATION CERTIFICATE"#)),
    (.PAN, Pattern(#"PERMANENT ACCOUNT NUMBER"#)),
    (.AADHAAR, Pattern(#"AADHAAR|UNIQUE IDENTIFICATION AUTHORITY"#)),
  ]

  private static let numbers: [Kind: Pattern] = [
    .PASSPORT: Pattern(#"\b[A-Z][0-9]{7}\b"#),
    .LICENCE: Pattern(#"\b[A-Z]{2}[- ]?[0-9O]{2}[- ]?(?:19|2[0O])[0-9O]{2}[- ]?[0-9O]{7}\b"#),
    .PUC: Pattern(#"\b[A-Z]{2}[0-9O]{8,}\b"#),
    .MOTOR_INSURANCE: Pattern(#"(?<=POLICY (?:NO|NUMBER)[ .:]{0,4})[A-Z0-9][A-Z0-9/-]{6,}"#),
    .RC: Pattern(#"\b[A-Z]{2}[ -]?[0-9]{2}[ -]?[A-Z]{1,3}[ -]?[0-9]{4}\b"#),
    .PAN: Pattern(#"\b[A-Z]{5}[0-9]{4}[A-Z]\b"#),
  ]
  private static let aadhaarNumber = Pattern(#"\b[0-9X*]{4} ?[0-9X*]{4} ?([0-9]{4})\b"#)

  private static let expiryLabel = Pattern(
    #"VALID(?:ITY)?\s*(?:\([A-Z]+\))?\s*(?:TILL|UP ?TO|UNTIL|TO)?\b|EXPIR(?:Y|ES)|\bTO MIDNIGHT OF\b"#)
  private static let startLabel = Pattern(
    #"VALID FROM|DATE OF ISSUE|ISSUED? (?:ON|DATE)|BIRTH|\bDOB\b"#)
  private static let months = [
    "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
  ]
  private static let date = Pattern(
    #"\b(\d{1,2})\s?[/.\- ]\s?(\d{1,2}|(?:"# + months.joined(separator: "|")
      + #")[A-Z]*)\s?[/.\- ,]\s?(\d{4})\b"#)

  static func read(_ raw: String) -> Details {
    let text = raw.uppercased().replacingOccurrences(of: "–", with: "-")
      .replacingOccurrences(of: "—", with: "-")
    if let passport = passportCode(text) { return passport }
    let kind = kinds.first { $0.1.find(text) != nil }?.0
    if kind == .PAN || kind == .AADHAAR {
      return Details(kind: kind, number: number(kind, text), neverExpires: true)
    }
    return Details(kind: kind, number: number(kind, text), expiry: expiry(text))
  }

  private static func number(_ kind: Kind?, _ text: String) -> String? {
    guard let kind else { return nil }
    switch kind {
    // The full Aadhaar number is never kept.
    case .AADHAAR:
      return aadhaarNumber.find(text).map { "XXXX XXXX \($0.groups[1])" }
    // Pictures often give the letter O for a zero. After the two state letters these hold
    // digits only.
    case .LICENCE, .PUC:
      return numbers[kind]?.find(text).map {
        $0.text.prefix(2) + $0.text.dropFirst(2).replacingOccurrences(of: "O", with: "0")
      }
    default:
      return numbers[kind]?.find(text)?.text.trimmingCharacters(in: .whitespaces)
    }
  }

  private static func lines(_ text: String) -> [String] {
    text.components(separatedBy: .newlines)
  }

  /// Only a date with an expiry label counts. If several do and they disagree, none is offered.
  private static func expiry(_ text: String) -> Day? {
    let lines = lines(text).map { $0.trimmingCharacters(in: .whitespaces) }
      .filter { !$0.isEmpty }
    var found = Set<Day>()
    for (i, line) in lines.enumerated() {
      guard let label = expiryLabel.find(line) else { continue }
      if startLabel.find(label.text + label.after) != nil { continue }
      var all = dates(label.after)
      // In pictures the date is often read as the line below its label.
      if all.isEmpty, i + 1 < lines.count {
        let next = lines[i + 1]
        if !next.contains(where: { ("A"..."Z").contains($0) }) || date.isAll(next) {
          all = dates(next)
        }
      }
      // "Valid 12/03/2026 to 11/03/2027": the last one is the end.
      if let last = all.max() { found.insert(last) }
    }
    return found.count == 1 ? found.first : nil
  }

  private static func dates(_ text: String) -> [Day] {
    date.all(text).compactMap { match in
      let (d, m, y) = (match.groups[1], match.groups[2], match.groups[3])
      let month = Int(m) ?? (months.firstIndex(of: String(m.prefix(3))) ?? -1) + 1
      return Day(Int(y)!, month, Int(d)!)
    }
  }

  /// The two coded lines at the foot of a passport carry check digits, so a misread is caught.
  private static func passportCode(_ text: String) -> Details? {
    let coded = lines(text).lazy
      .map { Array($0.replacingOccurrences(of: " ", with: "").replacingOccurrences(of: "«", with: "<")) }
      .first { line in
        line.count == 44 && !(line[0] == "P" && line[1] == "<")
          && line[10..<13].allSatisfy { ("A"..."Z").contains($0) || $0 == "<" }
      }
    guard let line = coded else { return nil }
    let number = line[0..<9]
    let expiry = line[21..<27]
    if check(number) != line[9] || check(expiry) != line[27] {
      return Details(kind: .PASSPORT)
    }
    let parts = stride(from: 21, to: 27, by: 2).compactMap { Int(String(line[$0..<$0 + 2])) }
    let end = parts.count == 3 ? Day(2000 + parts[0], parts[1], parts[2]) : nil
    var written = String(number)
    while written.hasSuffix("<") { written.removeLast() }
    return Details(kind: .PASSPORT, number: written, expiry: end)
  }

  private static func check(_ text: ArraySlice<Character>) -> Character {
    let weights = [7, 3, 1]
    let sum = text.enumerated().reduce(0) { sum, each in
      let (i, c) = each
      let value: Int
      switch c {
      case "0"..."9": value = c.wholeNumberValue ?? 0
      case "A"..."Z": value = Int(c.asciiValue ?? 65) - 65 + 10
      default: value = 0
      }
      return sum + value * weights[i % 3]
    }
    return Character(String(sum % 10))
  }
}

/// A search pattern, and what it found.
private struct Pattern {
  struct Match {
    let text: String
    let groups: [String]
    let after: String
  }

  private let expression: NSRegularExpression

  init(_ pattern: String) {
    // The patterns are all in this file.
    expression = try! NSRegularExpression(pattern: pattern)
  }

  func all(_ text: String) -> [Match] {
    let whole = text as NSString
    return expression.matches(in: text, range: NSRange(location: 0, length: whole.length)).map {
      result in
      let groups = (0..<result.numberOfRanges).map { i -> String in
        let range = result.range(at: i)
        return range.location == NSNotFound ? "" : whole.substring(with: range)
      }
      return Match(
        text: groups[0], groups: groups, after: whole.substring(from: NSMaxRange(result.range)))
    }
  }

  func find(_ text: String) -> Match? { all(text).first }

  func isAll(_ text: String) -> Bool { find(text)?.text == text }
}
