import Foundation
import NaturalLanguage
// stdin: one text per line; stdout: the same line with "|" at every word boundary
let tok = NLTokenizer(unit: .word)
tok.setLanguage(.simplifiedChinese)
while let line = readLine() {
    tok.string = line
    var cuts = Set<String.Index>()
    tok.enumerateTokens(in: line.startIndex..<line.endIndex) { r, _ in cuts.insert(r.lowerBound); cuts.insert(r.upperBound); return true }
    var out = ""
    for i in line.indices { if cuts.contains(i) && i != line.startIndex { out += "|" }; out.append(line[i]) }
    print(out)
}
