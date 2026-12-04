// vrender <video> <audio> <srt|-> <boxes|-> <out.mp4> <duration> <bottomFrac> [videoKbps=1000]
// Burns Chinese subtitles (fixed bottom position; a cue may start with {b=0.72} to sit higher) and mosaic boxes.
// boxes: "t0 t1 x0 y0 x1 y1 [p|g] [x0b y0b x1b y1b]" normalized, top-left origin; the optional second rect is the box at t1 (linear move).
import AVFoundation
import CoreImage
import AppKit

let a = CommandLine.arguments
let duration = Double(a[6])!, baseBottom = Double(a[7])!, kbps = a.count > 8 ? Double(a[8])! : 1000

struct Cue { var s: Double; var e: Double; var text: String; var bottom: Double; var img: CIImage? = nil }
func ts(_ s: String) -> Double { let p = s.replacingOccurrences(of: ",", with: ".").split(separator: ":"); return Double(p[0])! * 3600 + Double(p[1])! * 60 + Double(p[2])! }
var cues: [Cue] = []
if a[3] != "-" {
  let raw = try! String(contentsOfFile: a[3], encoding: .utf8).replacingOccurrences(of: "\r", with: "")
  for block in raw.components(separatedBy: "\n\n") {
    let lines = block.split(separator: "\n", omittingEmptySubsequences: true).map(String.init)
    guard let ti = lines.firstIndex(where: { $0.contains("-->") }) else { continue }
    let t = lines[ti].components(separatedBy: " --> ")
    var text = lines[(ti + 1)...].joined(separator: "\n"), bottom = baseBottom
    if text.hasPrefix("{b="), let close = text.firstIndex(of: "}") {
      bottom = Double(text[text.index(text.startIndex, offsetBy: 3)..<close])!
      text = String(text[text.index(after: close)...])
    }
    cues.append(Cue(s: ts(t[0]), e: ts(t[1]), text: text, bottom: bottom))
  }
}
struct Box { var t0, t1: Double; var r0, r1: CGRect; var gray: Bool }
var boxes: [Box] = []
if a[4] != "-" {
  for l in try! String(contentsOfFile: a[4], encoding: .utf8).split(separator: "\n") where !l.hasPrefix("#") {
    let p = l.split(separator: " ").map(String.init); if p.count < 6 { continue }
    let n = p[0...5].map { Double($0)! }
    let r0 = CGRect(x: n[2], y: n[3], width: n[4] - n[2], height: n[5] - n[3])
    var r1 = r0
    if p.count >= 11 { let m = p[7...10].map { Double($0)! }; r1 = CGRect(x: m[0], y: m[1], width: m[2] - m[0], height: m[3] - m[1]) }
    boxes.append(Box(t0: n[0], t1: n[1], r0: r0, r1: r1, gray: p.count > 6 && p[6] == "g"))
  }
}

let vAsset = AVURLAsset(url: URL(fileURLWithPath: a[1])), aAsset = AVURLAsset(url: URL(fileURLWithPath: a[2]))
let vTrack = vAsset.tracks(withMediaType: .video)[0], aTrack = aAsset.tracks(withMediaType: .audio)[0]
let W = Int(vTrack.naturalSize.width), H = Int(vTrack.naturalSize.height)
let em = Double(H) * 0.064
let font = NSFont(name: "HiraginoSansGB-W6", size: em) ?? NSFont.boldSystemFont(ofSize: em)

func textImage(_ s: String) -> CIImage {
  let para = NSMutableParagraphStyle(); para.alignment = .center; para.lineSpacing = em * 0.12
  let stroke = NSShadow(); stroke.shadowOffset = NSSize(width: em * 0.03, height: -em * 0.03); stroke.shadowBlurRadius = em * 0.03; stroke.shadowColor = NSColor(white: 0, alpha: 0.6)
  let outline = NSAttributedString(string: s, attributes: [.font: font, .paragraphStyle: para, .strokeColor: NSColor.black, .strokeWidth: 22.0, .shadow: stroke])
  let fill = NSAttributedString(string: s, attributes: [.font: font, .paragraphStyle: para, .foregroundColor: NSColor.white])
  let size = fill.boundingRect(with: NSSize(width: Double(W) * 0.94, height: 2000), options: [.usesLineFragmentOrigin, .usesFontLeading]).size
  let pad = em * 0.25, w = Int(ceil(size.width + pad * 2)), h = Int(ceil(size.height + pad * 2))
  let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
  let rect = NSRect(x: pad, y: pad, width: size.width, height: size.height)
  outline.draw(with: rect, options: [.usesLineFragmentOrigin, .usesFontLeading])
  fill.draw(with: rect, options: [.usesLineFragmentOrigin, .usesFontLeading])
  NSGraphicsContext.current = nil
  return CIImage(cgImage: ctx.makeImage()!)
}
for i in cues.indices {
  let img = textImage(cues[i].text)
  let x = (Double(W) - img.extent.width) / 2, y = (1 - cues[i].bottom) * Double(H) - em * 0.25
  cues[i].img = img.transformed(by: CGAffineTransform(translationX: x.rounded(), y: y.rounded()))
}

let vReader = try! AVAssetReader(asset: vAsset)
let vOut = AVAssetReaderTrackOutput(track: vTrack, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
vOut.alwaysCopiesSampleData = false; vReader.add(vOut)
let aReader = try! AVAssetReader(asset: aAsset)
let aOut = AVAssetReaderTrackOutput(track: aTrack, outputSettings: nil); aReader.add(aOut)
let outURL = URL(fileURLWithPath: a[5]); try? FileManager.default.removeItem(at: outURL)
let writer = try! AVAssetWriter(outputURL: outURL, fileType: .mp4); writer.shouldOptimizeForNetworkUse = true
let vIn = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: kbps * 1000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: 90, AVVideoAllowFrameReorderingKey: true]])
vIn.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: vIn, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
let aIn = AVAssetWriterInput(mediaType: .audio, outputSettings: nil, sourceFormatHint: (aTrack.formatDescriptions[0] as! CMFormatDescription))
aIn.expectsMediaDataInRealTime = false
writer.add(vIn); writer.add(aIn)
vReader.startReading(); aReader.startReading(); writer.startWriting(); writer.startSession(atSourceTime: .zero)
let ci = CIContext(options: [.workingColorSpace: CGColorSpace(name: CGColorSpace.sRGB)!])
let group = DispatchGroup()
var frames = 0
group.enter()
vIn.requestMediaDataWhenReady(on: DispatchQueue(label: "v")) {
  while vIn.isReadyForMoreMediaData {
    guard let sb = vOut.copyNextSampleBuffer(), let pb = CMSampleBufferGetImageBuffer(sb) else { vIn.markAsFinished(); group.leave(); return }
    let pts = CMSampleBufferGetPresentationTimeStamp(sb); let t = pts.seconds
    if t >= duration { vReader.cancelReading(); vIn.markAsFinished(); group.leave(); return }
    var img = CIImage(cvPixelBuffer: pb)
    for b in boxes where t >= b.t0 && t <= b.t1 {
      let f = b.t1 > b.t0 ? (t - b.t0) / (b.t1 - b.t0) : 0
      let nx = b.r0.minX + (b.r1.minX - b.r0.minX) * f, ny = b.r0.minY + (b.r1.minY - b.r0.minY) * f
      let nw = b.r0.width + (b.r1.width - b.r0.width) * f, nh = b.r0.height + (b.r1.height - b.r0.height) * f
      let r = CGRect(x: nx * Double(W), y: (1 - ny - nh) * Double(H), width: nw * Double(W), height: nh * Double(H)).integral
      let scale = b.gray ? max(24, min(r.width, r.height) / 6) : max(10, min(r.width, r.height) / 4)
      var m = img.cropped(to: r).clampedToExtent().applyingFilter("CIPixellate", parameters: [kCIInputScaleKey: scale, kCIInputCenterKey: CIVector(x: r.minX, y: r.minY)])
      if b.gray { m = m.applyingFilter("CIColorControls", parameters: [kCIInputSaturationKey: 0, kCIInputBrightnessKey: -0.05, kCIInputContrastKey: 0.6]) }
      img = m.cropped(to: r).composited(over: img)
    }
    for c in cues where t >= c.s && t < c.e { img = c.img!.composited(over: img) }
    var outPB: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &outPB)
    ci.render(img, to: outPB!, bounds: CGRect(x: 0, y: 0, width: W, height: H), colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    adaptor.append(outPB!, withPresentationTime: pts); frames += 1
  }
}
group.enter()
aIn.requestMediaDataWhenReady(on: DispatchQueue(label: "a")) {
  while aIn.isReadyForMoreMediaData {
    guard let sb = aOut.copyNextSampleBuffer() else { aIn.markAsFinished(); group.leave(); return }
    if CMSampleBufferGetPresentationTimeStamp(sb).seconds >= duration { aReader.cancelReading(); aIn.markAsFinished(); group.leave(); return }
    aIn.append(sb)
  }
}
group.wait()
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()
print("frames", frames, "status", writer.status.rawValue, writer.error?.localizedDescription ?? "")
