#!/usr/bin/env node
// Internet Archive (Wayback Machine) collection for lhohq.info.
//
//   node wayback.js cdx        download the capture index (every archived URL, first capture each, plus every
//                              distinct version of each host's homepage) into crawl-data/wayback/
//   node wayback.js seeds      write crawl-data/wayback/seeds.txt (archived URLs for: node crawl.js --seeds ...)
//   node wayback.js yearly     one archived copy per year of each homepage and main section
//   node wayback.js fetch [--max 1500] [--before 2020]
//                              download archived copies (raw, no toolbar) of pages that are gone or older
//                              versions, one request every 1.5 s; resumable
//
// Output: crawl-data/wayback/content.jsonl (same fields as crawl-data/content.jsonl plus snapshot/source) and
// crawl-data/wayback/html/*.html.gz

const fs = require("fs")
const path = require("path")
const zlib = require("zlib")
const crypto = require("crypto")
const cheerio = require("cheerio")
const { request } = require("undici")

const W = path.join(__dirname, "crawl-data", "wayback")
fs.mkdirSync(path.join(W, "html"), { recursive: true })
const [cmd, ...rest] = process.argv.slice(2)
const flag = (n, d) => { const i = rest.indexOf("--" + n); return i >= 0 ? rest[i + 1] : d }
const UA = "lhohq-scanner/2.0 (research crawler; polite)"
const DELAY = 1500
const sleep = ms => new Promise(r => setTimeout(r, ms))
const sha = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12)
const PANEL = /^(cpanel|webmail|webdisk|mail|autodiscover|autoconfig|cpcalendars|cpcontacts|whm)\./i
const ASSET_EXT = /\.(jpe?g|png|gif|bmp|svg|ico|webp|tiff?|mp4|webm|mov|avi|wmv|flv|mpe?g|m4v|mp3|wav|ogg|m4a|pdf|zip|gz|rar|7z|exe|swf|css|js|woff2?|ttf|eot)$/i
// Directories that the live crawl showed to be generators: sample only a few archived copies there
const TRAP_DIRS = [/\/secret-corporate-documents\//, /\/ohio-chemical-disaster-white-noise-machine\//, /octagon\.lhohq\.info\/collection\//, /\/info-ops\//, /\/ai-system\/google\.com\//]

async function get(url) {
    for (let attempt = 0; attempt < 4; attempt++) {
        try {
            const res = await request(url, { headers: { "user-agent": UA }, maxRedirections: 3, headersTimeout: 60000, bodyTimeout: 120000 })
            const body = await res.body.text()
            if (res.statusCode === 429 || res.statusCode >= 500) { await sleep(10000 * (attempt + 1)); continue }
            return { status: res.statusCode, body, ct: String(res.headers["content-type"] || "") }
        } catch (e) { await sleep(5000 * (attempt + 1)) }
    }
    return { status: 0, body: "" }
}

function parseCdx(file) {
    if (!fs.existsSync(file)) return []
    return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map(l => {
        const [ts, original, mime, status, digest] = l.split(" ")
        return { ts, original, mime, status, digest }
    })
}
function canon(u) {
    try {
        const x = new URL(u); x.protocol = "https:"; x.port = ""; x.hash = ""
        x.hostname = x.hostname.toLowerCase(); if (x.hostname === "lhohq.info") x.hostname = "www.lhohq.info"
        return x.toString()
    } catch { return null }
}
const inScope = u => { try { const h = new URL(u).hostname; return /(^|\.)lhohq\.info$/.test(h) && !PANEL.test(h) } catch { return false } }

async function cdx() {
    const base = "https://web.archive.org/cdx/search/cdx?fl=timestamp,original,mimetype,statuscode,digest"
    console.log("domain index (first capture per URL)…")
    let r = await get(`${base}&url=lhohq.info&matchType=domain&collapse=urlkey&limit=200000`)
    fs.writeFileSync(path.join(W, "cdx-domain.txt"), r.body)
    const hosts = [...new Set(parseCdx(path.join(W, "cdx-domain.txt")).map(c => { try { return new URL(c.original).hostname } catch { return null } }).filter(h => h && !PANEL.test(h)))]
    let all = ""
    for (const h of hosts) {
        await sleep(DELAY)
        console.log("versions of homepage:", h)
        r = await get(`${base}&url=${h}/&collapse=digest`)
        all += r.body
    }
    fs.writeFileSync(path.join(W, "cdx-homepages.txt"), all)
    console.log(`hosts: ${hosts.join(", ")}`)
}

function seeds() {
    const rows = parseCdx(path.join(W, "cdx-domain.txt"))
    const out = new Set()
    for (const c of rows) {
        if (!inScope(c.original) || !/^(200|301|302)$/.test(c.status)) continue
        const u = canon(c.original); if (!u || ASSET_EXT.test(new URL(u).pathname)) continue
        out.add(u)
    }
    fs.writeFileSync(path.join(W, "seeds.txt"), [...out].join("\n") + "\n")
    console.log(`wrote ${out.size} urls to crawl-data/wayback/seeds.txt`)
}

function extract(url, body) {
    const $ = cheerio.load(body)
    const meta = {}
    $("meta[name]").each((_, e) => { meta[$(e).attr("name")] = ($(e).attr("content") || "").replace(/\s+/g, " ").trim().slice(0, 20000) })
    const links = new Set(), external = new Set(), assets = new Set(), headings = []
    $("a[href], area[href], frame[src], iframe[src]").each((_, e) => {
        let u; try { u = new URL($(e).attr("href") || $(e).attr("src"), url).toString() } catch { return }
        u = u.replace(/^https?:\/\/web\.archive\.org\/web\/\d+(id_|im_)?\//, "")
        if (!/^https?:/.test(u)) return
        if (ASSET_EXT.test(u)) assets.add(u); else if (inScope(u)) links.add(canon(u)); else external.add(u)
    })
    $("img[src]").each((_, e) => { try { assets.add(new URL($(e).attr("src"), url).toString()) } catch { } })
    $("h1,h2,h3").each((_, e) => { const t = $(e).text().replace(/\s+/g, " ").trim(); if (t) headings.push(t.slice(0, 200)) })
    $("script,style,noscript").remove()
    return {
        title: $("title").first().text().replace(/\s+/g, " ").trim().slice(0, 200),
        description: meta.description || "", keywords: meta.keywords || "", author: meta.author || "", meta,
        headings: headings.slice(0, 300), links: [...links], external: [...external], assets: [...assets],
        text: $("body").text().replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim().slice(0, 1_000_000),
    }
}

async function fetchSnapshots() {
    const MAX = +flag("max", 1500), BEFORE = flag("before", "2020")
    const domain = parseCdx(path.join(W, "cdx-domain.txt"))
    const homes = parseCdx(path.join(W, "cdx-homepages.txt"))
    const livePages = new Set()
    const live = path.join(__dirname, "crawl-data", "pages.jsonl")
    if (fs.existsSync(live)) for (const l of fs.readFileSync(live, "utf8").split("\n").filter(Boolean)) { try { const p = JSON.parse(l); if (p.status === 200) livePages.add(p.url) } catch { } }
    const done = new Set()
    const outFile = path.join(W, "content.jsonl")
    if (fs.existsSync(outFile)) for (const l of fs.readFileSync(outFile, "utf8").split("\n").filter(Boolean)) { try { const p = JSON.parse(l); done.add(p.snapshot + " " + p.original) } catch { } }

    // Priority: every homepage version, then captures older than --before, then archived URLs the live crawl never fetched
    const trapCount = {}
    const pick = [], seen = new Set()
    const consider = (c, why) => {
        if (!inScope(c.original) || c.status !== "200" || !/html|text\/plain|unk/.test(c.mime)) return
        if (ASSET_EXT.test(c.original)) return
        const key = c.ts + " " + c.original
        if (seen.has(key) || done.has(key)) return
        const trap = TRAP_DIRS.find(r => r.test(c.original))
        if (trap) { trapCount[trap] = (trapCount[trap] || 0) + 1; if (trapCount[trap] > 15) return }
        seen.add(key); pick.push({ ...c, why })
    }
    for (const c of homes) consider(c, "homepage version")
    for (const c of domain) if (c.ts < BEFORE) consider(c, `captured before ${BEFORE}`)
    for (const c of domain) { const u = canon(c.original); if (u && !livePages.has(u)) consider(c, "not reachable in live crawl") }
    console.log(`${pick.length} snapshots to fetch (${done.size} already done), fetching up to ${MAX}`)

    let n = 0
    for (const c of pick.slice(0, MAX)) {
        await sleep(DELAY)
        const snapUrl = `https://web.archive.org/web/${c.ts}id_/${c.original}`
        const r = await get(snapUrl)
        n++
        const rec = { source: "wayback", snapshot: c.ts, original: c.original, url: canon(c.original), archiveUrl: snapUrl, why: c.why, status: r.status, fetched: new Date().toISOString(), digest: c.digest }
        if (r.status === 200 && r.body) {
            const file = `html/${sha(snapUrl)}.html.gz`
            fs.writeFileSync(path.join(W, file), zlib.gzipSync(r.body))
            Object.assign(rec, { htmlFile: "wayback/" + file, bodySha: sha(r.body) }, extract(c.original, r.body))
        }
        fs.appendFileSync(outFile, JSON.stringify(rec) + "\n")
        if (n % 25 === 0) console.log(`[${n}/${Math.min(MAX, pick.length)}] ${c.ts} ${c.original}`)
    }
    console.log(`done: ${n} snapshots`)
}

// One archived copy per year of each host homepage and each main www section (first path segment).
async function yearly() {
    const domain = parseCdx(path.join(W, "cdx-domain.txt"))
    const targets = new Set(["www.lhohq.info/", "octagon.lhohq.info/", "phonograph.lhohq.info/", "symbology.lhohq.info/", "orifice.lhohq.info/",
        "in-numeris-artem.lhohq.info/", "dirty-francis.lhohq.info/"])
    const segCount = new Map()
    for (const c of domain) {
        const u = canon(c.original); if (!u || !inScope(u) || c.status !== "200") continue
        const x = new URL(u); if (x.hostname !== "www.lhohq.info") continue
        const seg = x.pathname.split("/")[1]; if (!seg || ASSET_EXT.test(seg) || /secret-corporate|%/.test(seg)) continue
        segCount.set(seg, (segCount.get(seg) || 0) + 1)
    }
    for (const [seg, n] of [...segCount].sort((a, b) => b[1] - a[1]).slice(0, 30)) targets.add("www.lhohq.info/" + seg + (/\./.test(seg) ? "" : "/"))
    const outFile = path.join(W, "content.jsonl"), idxFile = path.join(W, "cdx-yearly.txt")
    const done = new Set()
    if (fs.existsSync(outFile)) for (const l of fs.readFileSync(outFile, "utf8").split("\n").filter(Boolean)) { try { const p = JSON.parse(l); done.add(p.snapshot + " " + p.original) } catch { } }
    let idx = ""
    const picks = []
    for (const t of targets) {
        await sleep(DELAY)
        const r = await get(`https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(t)}&fl=timestamp,original,mimetype,statuscode,digest&filter=statuscode:200&collapse=timestamp:4`)
        idx += r.body
        for (const c of r.body.split("\n").filter(Boolean).map(l => { const [ts, original, mime, status, digest] = l.split(" "); return { ts, original, mime, status, digest } }))
            if (!done.has(c.ts + " " + c.original)) picks.push(c)
    }
    fs.writeFileSync(idxFile, idx)
    console.log(`${targets.size} sections, ${picks.length} yearly snapshots to fetch`)
    let n = 0
    for (const c of picks) {
        await sleep(DELAY)
        const snapUrl = `https://web.archive.org/web/${c.ts}id_/${c.original}`
        const r = await get(snapUrl); n++
        const rec = { source: "wayback", snapshot: c.ts, original: c.original, url: canon(c.original), archiveUrl: snapUrl, why: "yearly section snapshot", status: r.status, fetched: new Date().toISOString(), digest: c.digest }
        if (r.status === 200 && r.body) {
            const file = `html/${sha(snapUrl)}.html.gz`
            fs.writeFileSync(path.join(W, file), zlib.gzipSync(r.body))
            Object.assign(rec, { htmlFile: "wayback/" + file, bodySha: sha(r.body) }, extract(c.original, r.body))
        }
        fs.appendFileSync(outFile, JSON.stringify(rec) + "\n")
        if (n % 20 === 0) console.log(`[${n}/${picks.length}] ${c.ts} ${c.original}`)
    }
    console.log(`done: ${n} yearly snapshots`)
}

;(async () => {
    if (cmd === "cdx") await cdx()
    else if (cmd === "seeds") seeds()
    else if (cmd === "fetch") await fetchSnapshots()
    else if (cmd === "yearly") await yearly()
    else console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(1, 13).map(l => l.replace(/^\/\/ ?/, "")).join("\n"))
})()
