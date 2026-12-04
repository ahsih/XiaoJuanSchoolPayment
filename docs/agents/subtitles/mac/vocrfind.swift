// vocrfind <video> <t0> <t1> <fps> <regex>  -> "t x0 y0 x1 y1 text" (normalized, top-left origin)
import AVFoundation
import Vision
let a = CommandLine.arguments
let gen = AVAssetImageGenerator(asset: AVURLAsset(url: URL(fileURLWithPath: a[1])))
gen.requestedTimeToleranceBefore = .zero; gen.requestedTimeToleranceAfter = .zero
let t0 = Double(a[2])!, t1 = Double(a[3])!, fps = Double(a[4])!
let re = try! NSRegularExpression(pattern: a[5], options: [.caseInsensitive])
var t = t0
while t <= t1 {
  if let img = try? gen.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) {
    let r = VNRecognizeTextRequest(); r.recognitionLevel = .accurate; r.usesLanguageCorrection = false; r.minimumTextHeight = 0.008
    try? VNImageRequestHandler(cgImage: img).perform([r])
    for o in r.results ?? [] {
      guard let s = o.topCandidates(1).first?.string else { continue }
      if re.firstMatch(in: s, range: NSRange(s.startIndex..., in: s)) == nil { continue }
      let b = o.boundingBox
      print(String(format: "%.2f %.3f %.3f %.3f %.3f %@", t, b.minX, 1 - b.maxY, b.maxX, 1 - b.minY, s))
    }
  }
  t += 1 / fps
}
