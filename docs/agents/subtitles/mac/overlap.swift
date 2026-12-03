// Finds on-screen text that the new Chinese subtitles cover.
// usage: overlap <dir>   (dir holds o_N.jpg = original, n_N.jpg = new subtitles, c_N.jpg = old subtitles,
// all the same crop and scale). For each N where the new subtitles are visible, OCRs the original frame
// around them and prints one JSON line per text box that the new subtitle block intersects.
import Foundation
import CoreGraphics
import ImageIO
import Vision

struct Img { let w: Int; let h: Int; let px: [UInt8]; let cg: CGImage }

func load(_ path: String) -> Img? {
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
          let cg = CGImageSourceCreateImageAtIndex(src, 0, nil) else { return nil }
    let w = cg.width, h = cg.height
    var px = [UInt8](repeating: 0, count: w * h * 4)
    px.withUnsafeMutableBytes { buf in
        let ctx = CGContext(data: buf.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                            space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
    }
    return Img(w: w, h: h, px: px, cg: cg)
}

struct Box { var x0: Int; var y0: Int; var x1: Int; var y1: Int }

// Bounding box of the subtitle block: pixels that differ strongly between two encodes of the same frame.
func diffBox(_ a: Img, _ b: Img) -> Box? {
    guard a.w == b.w && a.h == b.h else { return nil }
    var rows = [Int](repeating: 0, count: a.h)
    var mask = [Bool](repeating: false, count: a.w * a.h)
    for y in 0..<a.h {
        for x in 0..<a.w {
            let i = (y * a.w + x) * 4
            let d = max(abs(Int(a.px[i]) - Int(b.px[i])), abs(Int(a.px[i + 1]) - Int(b.px[i + 1])), abs(Int(a.px[i + 2]) - Int(b.px[i + 2])))
            if d > 70 { rows[y] += 1; mask[y * a.w + x] = true }
        }
    }
    let minRow = max(4, a.w / 120)
    // Group rows that have subtitle pixels, allowing small gaps between the two lines.
    var groups: [(Int, Int, Int)] = []
    var start = -1, last = -1, total = 0
    let gap = max(3, a.h / 40)
    for y in 0..<a.h where rows[y] >= minRow {
        if start >= 0 && y - last <= gap { last = y; total += rows[y] }
        else { if start >= 0 { groups.append((start, last, total)) }; start = y; last = y; total = rows[y] }
    }
    if start >= 0 { groups.append((start, last, total)) }
    guard let g = groups.max(by: { $0.2 < $1.2 }), g.2 > a.w / 4 else { return nil }
    var cols = [Int](repeating: 0, count: a.w)
    for y in g.0...g.1 { for x in 0..<a.w where mask[y * a.w + x] { cols[x] += 1 } }
    guard let x0 = cols.firstIndex(where: { $0 >= 2 }), let x1 = cols.lastIndex(where: { $0 >= 2 }) else { return nil }
    return Box(x0: x0, y0: g.0, x1: x1, y1: g.1)
}

func inter(_ a: Box, _ b: Box) -> (Int, Int) {
    (max(0, min(a.x1, b.x1) - max(a.x0, b.x0)), max(0, min(a.y1, b.y1) - max(a.y0, b.y0)))
}

let dir = CommandLine.arguments[1]
let files = (try? FileManager.default.contentsOfDirectory(atPath: dir)) ?? []
let ids = files.filter { $0.hasPrefix("o_") && $0.hasSuffix(".jpg") }.map { String($0.dropFirst(2).dropLast(4)) }.sorted()
var frames = 0, withSubs = 0
for id in ids {
    guard let o = load("\(dir)/o_\(id).jpg"), let n = load("\(dir)/n_\(id).jpg") else { continue }
    frames += 1
    guard let z = diffBox(o, n) else { continue }
    withSubs += 1
    let old: Box? = load("\(dir)/c_\(id).jpg").flatMap { diffBox(o, $0) }
    let zh = z.y1 - z.y0 + 1
    let top = max(0, z.y0 - zh * 6 / 10), bottom = min(o.h, z.y1 + zh * 3 / 10)
    guard let crop = o.cg.cropping(to: CGRect(x: 0, y: top, width: o.w, height: bottom - top)) else { continue }
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.usesLanguageCorrection = false
    req.automaticallyDetectsLanguage = true
    try? VNImageRequestHandler(cgImage: crop, options: [:]).perform([req])
    let ch = Double(bottom - top), cw = Double(o.w)
    for obs in req.results ?? [] {
        guard let cand = obs.topCandidates(1).first, cand.confidence >= 0.3 else { continue }
        let text = cand.string.trimmingCharacters(in: .whitespaces)
        if text.replacingOccurrences(of: " ", with: "").count < 2 { continue }
        let bb = obs.boundingBox
        let t = Box(x0: Int(bb.minX * cw), y0: top + Int((1 - bb.maxY) * ch), x1: Int(bb.maxX * cw), y1: top + Int((1 - bb.minY) * ch))
        let (ix, iy) = inter(t, Box(x0: z.x0 - 2, y0: z.y0 - 2, x1: z.x1 + 2, y1: z.y1 + 2))
        if ix <= 0 || iy * 5 < (t.y1 - t.y0) { continue }
        var wasOld = false
        if let ob = old { let (ox, oy) = inter(t, ob); wasOld = ox > 0 && oy * 5 >= (t.y1 - t.y0) }
        let rec: [String: Any] = ["id": id, "text": text, "conf": Double(cand.confidence), "t": [t.x0, t.y0, t.x1, t.y1],
                                  "z": [z.x0, z.y0, z.x1, z.y1], "old": old.map { [$0.x0, $0.y0, $0.x1, $0.y1] } ?? [], "was_old": wasOld]
        let data = try! JSONSerialization.data(withJSONObject: rec, options: [.sortedKeys])
        print(String(data: data, encoding: .utf8)!)
    }
}
FileHandle.standardError.write("frames=\(frames) with_subs=\(withSubs)\n".data(using: .utf8)!)
