// vscan <video> <seconds> <step> <sheet.jpg> [sheetStep]
// Prints OCR text (deduped) and QR codes per sampled time; writes a contact sheet (one thumb per sheetStep seconds).
import AVFoundation
import Vision
import AppKit
let a = CommandLine.arguments
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let total = Double(a[2])!, step = Double(a[3])!, sheetStep = a.count > 5 ? Double(a[5])! : 4
let gen = AVAssetImageGenerator(asset: asset)
gen.requestedTimeToleranceBefore = .zero; gen.requestedTimeToleranceAfter = .zero
gen.maximumSize = CGSize(width: 960, height: 960)
var seen = Set<String>()
var thumbs: [(Double, CGImage)] = []
var t = 0.0
while t < total {
  if let img = try? gen.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) {
    let text = VNRecognizeTextRequest(); text.recognitionLevel = .accurate; text.recognitionLanguages = ["en-US", "zh-Hans"]
    let codes = VNDetectBarcodesRequest()
    try? VNImageRequestHandler(cgImage: img).perform([text, codes])
    var items: [String] = []
    for o in text.results ?? [] {
      guard let s = o.topCandidates(1).first?.string, s.count > 1 else { continue }
      let key = s.lowercased()
      if seen.contains(key) { continue }
      seen.insert(key)
      items.append("\(s)@\(Int((1 - o.boundingBox.maxY) * 100))-\(Int((1 - o.boundingBox.minY) * 100))")
    }
    for c in codes.results ?? [] { items.append("[CODE \(c.symbology.rawValue): \(c.payloadStringValue ?? "?")]") }
    if !items.isEmpty { print(String(format: "%.1f", t) + " | " + items.joined(separator: " ; ")) }
    if t.truncatingRemainder(dividingBy: sheetStep) < step / 2 { thumbs.append((t, img)) }
  }
  t += step
}
// Contact sheet: 8 columns, 200px wide thumbs, time stamp in the corner.
let cols = 8, tw = 200.0
guard let first = thumbs.first?.1 else { exit(0) }
let th = tw * Double(first.height) / Double(first.width)
let rows = (thumbs.count + cols - 1) / cols
let W = Int(tw) * cols, H = Int(th) * rows
let ctx = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
for (i, (time, img)) in thumbs.enumerated() {
  let x = Double(i % cols) * tw, y = Double(H) - Double(i / cols + 1) * th
  ctx.draw(img, in: CGRect(x: x, y: y, width: tw, height: th))
  let label = NSAttributedString(string: String(format: "%.0f", time), attributes: [.font: NSFont.boldSystemFont(ofSize: 13), .foregroundColor: NSColor.yellow, .backgroundColor: NSColor.black])
  label.draw(at: CGPoint(x: x + 2, y: y + 2))
}
let out = ctx.makeImage()!
let rep = NSBitmapImageRep(cgImage: out)
try! rep.representation(using: .jpeg, properties: [.compressionFactor: 0.6])!.write(to: URL(fileURLWithPath: a[4]))
