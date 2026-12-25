import Foundation

/// One line of text found in a picture, by the middle of its box. `angle` is its tilt in degrees.
struct Piece {
  var text: String
  var x: Double
  var y: Double
  var height: Double
  var angle: Double
}

/// Puts a label on the left and its value on the right back into one row, even when the picture
/// is tilted. As in Rows.kt.
enum Rows {
  static func join(_ pieces: [Piece]) -> String {
    if pieces.isEmpty { return "" }
    let tilt = pieces.map(\.angle).sorted()[pieces.count / 2] * .pi / 180
    let level = pieces.map { piece in
      var turned = piece
      turned.x = piece.x * cos(tilt) + piece.y * sin(tilt)
      turned.y = piece.y * cos(tilt) - piece.x * sin(tilt)
      return turned
    }
    var rows: [[Piece]] = []
    for piece in level.sorted(by: { $0.y < $1.y }) {
      if let last = rows.last?.last, piece.y - last.y < piece.height / 2 {
        rows[rows.count - 1].append(piece)
      } else {
        rows.append([piece])
      }
    }
    return rows.map { row in
      row.sorted { $0.x < $1.x }.map(\.text).joined(separator: " ")
    }.joined(separator: "\n")
  }
}
