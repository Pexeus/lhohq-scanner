// OCR a PDF with macOS Vision (no extra installs). Usage: swift tools/ocr.swift in.pdf out.txt
// Pages that already carry a text layer are taken as-is; image-only pages are rendered at 2x and recognised.
import Foundation
import PDFKit
import Vision
import AppKit

let args = CommandLine.arguments
guard args.count >= 3, let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else {
    fputs("usage: swift ocr.swift in.pdf out.txt\n", stderr); exit(1)
}
var out = ""
for i in 0..<doc.pageCount {
    guard let page = doc.page(at: i) else { continue }
    let existing = (page.string ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
    out += "\n===== page \(i + 1) =====\n"
    if existing.count > 40 { out += existing + "\n"; continue }
    let box = page.bounds(for: .mediaBox)
    let scale: CGFloat = 2
    let w = Int(box.width * scale), h = Int(box.height * scale)
    guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
                              space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { continue }
    ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
    ctx.scaleBy(x: scale, y: scale)
    page.draw(with: .mediaBox, to: ctx)
    guard let img = ctx.makeImage() else { continue }
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.usesLanguageCorrection = true
    req.recognitionLanguages = ["en-US", "fr-FR"]
    try? VNImageRequestHandler(cgImage: img, options: [:]).perform([req])
    let lines = (req.results ?? []).compactMap { $0.topCandidates(1).first?.string }
    out += lines.joined(separator: "\n") + "\n"
    if (i + 1) % 10 == 0 { fputs("  page \(i + 1)/\(doc.pageCount)\n", stderr) }
}
try out.write(toFile: args[2], atomically: true, encoding: .utf8)
print("\(doc.pageCount) pages -> \(args[2])")
