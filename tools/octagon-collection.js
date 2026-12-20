#!/usr/bin/env node
// octagon.lhohq.info/collection/ file dump: Last-Modified dates (HEAD) for every file, then download the
// image-only PDFs and the large New Zealand PDF for OCR. One request every 10 s (octagon's robots.txt Crawl-delay).
//
//   node tools/octagon-collection.js            dates + downloads
// Output: notes/octagon/collection-dates.md, crawl-data/octagon-pdfs/*.pdf (gitignored)

const fs = require("fs")
const path = require("path")
const { request } = require("undici")
const cheerio = require("cheerio")

const ROOT = path.join(__dirname, "..")
const BASE = "https://octagon.lhohq.info/collection/"
const UA = "lhohq-scanner/2.0 (research crawler; polite)"
const DELAY = 10000
const PDF_DIR = path.join(ROOT, "crawl-data", "octagon-pdfs")
const DOWNLOAD = ["cia-mind-control-MKUltra_119.pdf", "france-gepan-20130308204038cometa_part2_pdf.pdf", "us-dod-project-winterhaven.pdf",
    "us-navy-patent-docs-message-editor_1603154042140-2020-004558+Patent+documents_Redacted.pdf", "us-wilson-memo.pdf",
    "new-zealand-ufo-diplomatic-report-2004.pdf"]
const sleep = ms => new Promise(r => setTimeout(r, ms))

;(async () => {
    fs.mkdirSync(PDF_DIR, { recursive: true })
    const res = await request(BASE, { headers: { "user-agent": UA } })
    const $ = cheerio.load(await res.body.text())
    const files = []
    $("a[href]").each((_, e) => { const h = $(e).attr("href"); if (h && !h.startsWith("?") && !h.startsWith("/") && !h.endsWith("/")) files.push(h) })
    console.log(`${files.length} files in listing`)
    const rows = []
    for (const f of files) {
        await sleep(DELAY)
        const url = BASE + f
        try {
            const r = await request(url, { method: "HEAD", headers: { "user-agent": UA } })
            await r.body.dump()
            rows.push({ file: decodeURIComponent(f), status: r.statusCode, lastModified: r.headers["last-modified"] || "", size: r.headers["content-length"] || "", type: r.headers["content-type"] || "", etag: r.headers.etag || "" })
        } catch (e) { rows.push({ file: decodeURIComponent(f), status: e.code || e.message }) }
        console.log(rows[rows.length - 1].file, rows[rows.length - 1].lastModified)
    }
    rows.sort((a, b) => new Date(a.lastModified) - new Date(b.lastModified))
    const md = [`# octagon.lhohq.info/collection/: file dates`, "",
        `HEAD request for each of the ${rows.length} files in the listing, ${new Date().toISOString().slice(0, 10)}, one request every 10 s. "Last-Modified" is when the file was last written on the server (usually the upload date). Sorted oldest first.`, "",
        `| Last-Modified (UTC) | File | Bytes | Type |`, `|---|---|---|---|`,
        ...rows.map(r => `| ${r.lastModified ? new Date(r.lastModified).toISOString().replace("T", " ").slice(0, 19) : r.status} | ${r.file} | ${r.size} | ${r.type} |`)]
    const byDay = {}; for (const r of rows) if (r.lastModified) { const d = new Date(r.lastModified).toISOString().slice(0, 10); byDay[d] = (byDay[d] || 0) + 1 }
    md.push("", `Upload days: ${Object.entries(byDay).sort().map(([d, n]) => `${d} (${n})`).join(", ")}`)
    fs.writeFileSync(path.join(ROOT, "notes", "octagon", "collection-dates.md"), md.join("\n") + "\n")
    fs.writeFileSync(path.join(ROOT, "notes", "octagon", "collection-dates.json"), JSON.stringify(rows, null, 1))
    for (const f of DOWNLOAD) {
        const out = path.join(PDF_DIR, f)
        if (fs.existsSync(out)) continue
        await sleep(DELAY)
        console.log("downloading", f)
        const r = await request(BASE + encodeURIComponent(f).replace(/%2B/g, "+"), { headers: { "user-agent": UA }, bodyTimeout: 600000 })
        if (r.statusCode !== 200) { console.log("  HTTP", r.statusCode); await r.body.dump(); continue }
        fs.writeFileSync(out, Buffer.from(await r.body.arrayBuffer()))
        console.log("  saved", fs.statSync(out).size, "bytes")
    }
    console.log("done")
})()
