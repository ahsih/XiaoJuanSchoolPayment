// vframes <video> <out.jpg> <thumbWidth> t1 t2 ...   (4 columns, time label)
import AVFoundation
import AppKit
let a = CommandLine.arguments
let gen = AVAssetImageGenerator(asset: AVURLAsset(url: URL(fileURLWithPath: a[1])))
gen.requestedTimeToleranceBefore = .zero; gen.requestedTimeToleranceAfter = .zero
let tw = Double(a[3])!
let times = a[4...].map { Double($0)! }
var imgs: [(Double, CGImage)] = []
for t in times { if let i = try? gen.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) { imgs.append((t, i)) } }
let cols = min(4, imgs.count), th = tw * Double(imgs[0].1.height) / Double(imgs[0].1.width)
let rows = (imgs.count + cols - 1) / cols, W = Int(tw) * cols, H = Int(th) * rows
let ctx = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
for (i, (t, img)) in imgs.enumerated() {
  let x = Double(i % cols) * tw, y = Double(H) - Double(i / cols + 1) * th
  ctx.draw(img, in: CGRect(x: x, y: y, width: tw, height: th))
  NSAttributedString(string: String(format: "%.1f", t), attributes: [.font: NSFont.boldSystemFont(ofSize: 14), .foregroundColor: NSColor.yellow, .backgroundColor: NSColor.black]).draw(at: CGPoint(x: x + 2, y: y + 2))
}
try! NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .jpeg, properties: [.compressionFactor: 0.6])!.write(to: URL(fileURLWithPath: a[2]))
