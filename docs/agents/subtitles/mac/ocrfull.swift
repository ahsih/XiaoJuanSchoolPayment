// OCR every o_N.jpg in a directory and print one JSON line per frame with all text boxes (pixel coordinates
// of that image, origin top-left). usage: ocrfull <dir>
import Foundation
import CoreGraphics
import ImageIO
import Vision

let dir = CommandLine.arguments[1]
let files = ((try? FileManager.default.contentsOfDirectory(atPath: dir)) ?? []).filter { $0.hasPrefix("o_") && $0.hasSuffix(".jpg") }.sorted()
for f in files {
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: "\(dir)/\(f)") as CFURL, nil),
          let cg = CGImageSourceCreateImageAtIndex(src, 0, nil) else { continue }
    let w = Double(cg.width), h = Double(cg.height)
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.usesLanguageCorrection = false
    req.automaticallyDetectsLanguage = true
    try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
    var boxes: [[String: Any]] = []
    for obs in req.results ?? [] {
        guard let cand = obs.topCandidates(1).first, cand.confidence >= 0.3 else { continue }
        let text = cand.string.trimmingCharacters(in: .whitespaces)
        if text.replacingOccurrences(of: " ", with: "").count < 2 { continue }
        let bb = obs.boundingBox
        boxes.append(["text": text, "b": [Int(bb.minX * w), Int((1 - bb.maxY) * h), Int(bb.maxX * w), Int((1 - bb.minY) * h)]])
    }
    let id = String(f.dropFirst(2).dropLast(4))
    let data = try! JSONSerialization.data(withJSONObject: ["id": id, "w": Int(w), "h": Int(h), "boxes": boxes], options: [.sortedKeys])
    print(String(data: data, encoding: .utf8)!)
}
