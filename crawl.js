#!/usr/bin/env node
// lhohq crawler: indexes every reachable page on lhohq.info and its subdomains,
// detects generated "trap" pages so the crawl terminates, and writes a Markdown log.
//
// Usage: node crawl.js [--rate 1] [--max 20000] [--fresh]
//   --rate   requests per second per host when robots.txt gives no Crawl-delay (default 1)
//   --max    hard cap on fetched pages (default 20000)
//   --fresh  ignore saved state and start over
//
// Politeness: one request at a time per host, robots.txt Disallow and Crawl-delay honoured,
// hosts are crawled in parallel with each other. Images/video/PDF are listed, not downloaded.

const cheerio = require("cheerio")
const crypto = require("crypto")
const fs = require("fs")
const path = require("path")
const zlib = require("zlib")
const { request } = require("undici")

const args = process.argv.slice(2)
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def }
const RATE = parseFloat(opt("--rate", "1"))
const MAX_PAGES = parseInt(opt("--max", "20000"))
const FRESH = args.includes("--fresh")
const SEEDS_FILE = opt("--seeds", null)   // extra URLs, one per line (e.g. from wayback.js)

const UA = "lhohq-scanner/2.0 (research crawler; polite)"
const DATA_DIR = path.join(__dirname, "crawl-data")
const STATE_FILE = path.join(DATA_DIR, "state.json")
const LOG_FILE = path.join(__dirname, "lhohq-crawl-log.md")
const BASE_LOG = path.join(__dirname, "visit-log.md")
const MARK_START = "<!-- scanner:start -->"
const MARK_END = "<!-- scanner:end -->"

// Trap tuning
const TRAP_SAMPLE = 8        // pages sampled in a directory before it can be declared a trap
const TRAP_RATIO = 0.8       // share of those that must be generator/template pages
const TEMPLATE_CAP = 60      // max fetched pages per template family discovered only from that family
const DIR_CAP = 3000         // safety cap per directory

const ASSET_EXT = /\.(jpe?g|png|gif|bmp|svg|ico|webp|tiff?|mp4|webm|mov|avi|wmv|flv|mpe?g|m4v|mp3|wav|ogg|m4a|pdf|zip|gz|tgz|rar|7z|exe|dmg|iso|doc|docx|xls|xlsx|ppt|pptx|swf|css|js|woff2?|ttf|eot|txt)$/i
// Hosting control-panel and mail hosts (cpanel., webmail., webdisk., mail.) are login screens, not site content: never fetched.
const PANEL = /^(cpanel|webmail|webdisk|mail|autodiscover|autoconfig|cpcalendars|cpcontacts|whm)\./i
const IN_SCOPE = h => /(^|\.)lhohq\.info$/i.test(h) && !PANEL.test(h)

// ---------------- state ----------------
let S = {
    started: new Date().toISOString(),
    pages: {},       // url -> record
    order: [],       // fetch order of urls
    queue: [],       // [{url, from, seed}]
    seen: {},        // url -> true (queued or done)
    assets: {},      // asset url -> first referrer
    external: {},    // external host -> count
    hosts: {},       // host -> {robots, delay, disallow[], catchAll, probeKeys[], probes[]}
    dirs: {},        // host+dir -> {fetched, generated, trapped, skipped}
    templates: {},   // template key -> {count, samples[], dirs{}, generator}
    families: {},    // template key -> count of pages fetched only via same-template parents
    skipped: [],     // {url, reason}
    bodyHashes: {},  // body sha -> first url
}
if (!FRESH && fs.existsSync(STATE_FILE)) {
    S = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"))
    console.log(`resuming: ${S.order.length} fetched, ${S.queue.length} queued`)
}
fs.mkdirSync(DATA_DIR, { recursive: true })
if (FRESH) { for (const f of ["pages.jsonl", "content.jsonl"]) try { fs.unlinkSync(path.join(DATA_DIR, f)) } catch {} ; fs.rmSync(path.join(DATA_DIR, "html"), { recursive: true, force: true }); try { fs.unlinkSync(LOG_FILE) } catch {} }

// ---------------- url helpers ----------------
function norm(raw, base) {
    let u
    try { u = new URL(raw.trim(), base) } catch { return null }
    if (!/^https?:$/.test(u.protocol)) return null
    u.hash = ""
    u.hostname = u.hostname.toLowerCase()
    if (IN_SCOPE(u.hostname)) {
        u.protocol = "https:"; u.port = ""                       // every lhohq host 301s to https
        if (u.hostname === "lhohq.info") u.hostname = "www.lhohq.info" // bare and www serve identical bytes
    }
    return u.toString()
}
const hostOf = u => new URL(u).hostname
function dirOf(u) {
    const x = new URL(u)
    const p = x.pathname.endsWith("/") ? x.pathname : x.pathname.replace(/[^/]*$/, "")
    return x.hostname + p
}
const sha = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12)
const sleep = ms => new Promise(r => setTimeout(r, ms))

// ---------------- fetching ----------------
async function get(url, redirects = 0) {
    const t0 = Date.now()
    const res = await request(url, {
        method: "GET",
        headers: { "user-agent": UA, accept: "text/html,*/*;q=0.5" },
        headersTimeout: 30000, bodyTimeout: 60000,
    })
    const ct = String(res.headers["content-type"] || "")
    const loc = res.headers.location
    let body = ""
    if (res.statusCode >= 300 && res.statusCode < 400 && loc) {
        await res.body.dump()
        return { status: res.statusCode, location: norm(String(loc), url), ct, ms: Date.now() - t0 }
    }
    if (/html|xml|text\/plain/i.test(ct) || !ct) {
        const buf = Buffer.from(await res.body.arrayBuffer())
        body = buf.slice(0, 5_000_000).toString("latin1")
    } else {
        await res.body.dump()
    }
    const keep = ["last-modified", "etag", "server", "x-powered-by", "content-length", "set-cookie", "link", "x-robots-tag"]
    const headers = Object.fromEntries(keep.filter(k => res.headers[k]).map(k => [k, String(res.headers[k]).slice(0, 300)]))
    return { status: res.statusCode, ct, body, headers, ms: Date.now() - t0 }
}

// ---------------- robots + probes ----------------
async function setupHost(host) {
    if (S.hosts[host]) return S.hosts[host]
    const H = S.hosts[host] = { delay: 1000 / RATE, disallow: [], robots: null, catchAll: false, probeKeys: [], probes: [], error: null }
    try {
        let r = await get(`https://${host}/robots.txt`)
        if (r.status >= 300 && r.status < 400 && r.location) r = await get(r.location)
        if (r.status === 200 && /text\/plain/.test(r.ct)) {
            H.robots = r.body.trim() || "(empty)"
            let applies = false
            for (const line of r.body.split(/\r?\n/)) {
                const [k, ...rest] = line.split(":"); const v = rest.join(":").trim(); const key = (k || "").trim().toLowerCase()
                if (key === "user-agent") applies = v === "*" || /lhohq-scanner/i.test(v)
                else if (applies && key === "disallow" && v) H.disallow.push(v)
                else if (applies && key === "crawl-delay") H.delay = Math.max(H.delay, parseFloat(v) * 1000)
            }
        } else H.robots = `(none: HTTP ${r.status})`
    } catch (e) {
        H.error = e.code || e.message
        return H
    }
    if (H.disallow.includes("/")) return H
    // Catch-all probes: made-up URLs. A 200 means the host invents pages for any path.
    for (const p of [`/zz-scanner-probe-${sha(host + "a")}.html`, `/zz-${sha(host + "b")}/probe/${Math.floor(Math.random() * 1e5)}`]) {
        await sleep(H.delay)
        try {
            const r = await get(`https://${host}${p}`)
            const rec = { url: `https://${host}${p}`, status: r.status }
            if (r.status === 200 && r.body) {
                const $ = cheerio.load(r.body)
                rec.key = templateKey($, r.body)
                rec.title = $("title").first().text().trim().slice(0, 80)
                H.catchAll = true
                if (!H.probeKeys.includes(rec.key)) H.probeKeys.push(rec.key)
            }
            H.probes.push(rec)
        } catch (e) { H.probes.push({ url: `https://${host}${p}`, error: e.code || e.message }) }
    }
    return H
}
function robotsAllowed(url) {
    const H = S.hosts[hostOf(url)]
    if (!H) return true
    const p = new URL(url).pathname + new URL(url).search
    return !H.disallow.some(d => p.startsWith(d))
}

// ---------------- page analysis ----------------
// Structural fingerprint: the opening skeleton of the document (tags, classes, meta names, style text),
// ignoring all visible text. Generated pages share it even though their words differ.
function templateKey($, body) {
    const parts = []
    $("*").slice(0, 5).each((_, el) => {
        let s = el.tagName
        const c = $(el).attr("class"); if (c) s += "." + c
        const n = $(el).attr("name"); if (el.tagName === "meta" && n) s += "[" + n + "]"
        parts.push(s)
    })
    const style = $("style").first().text().replace(/\s+/g, " ").trim()
    return sha(parts.join(">") + "|" + style)
}

function analyse(url, body) {
    const $ = cheerio.load(body)
    const links = new Set(), assets = new Set(), external = new Set()
    const add = (raw, isAsset) => {
        if (!raw) return
        const u = norm(raw, url); if (!u) return
        if (isAsset || ASSET_EXT.test(new URL(u).pathname)) assets.add(u)
        else if (IN_SCOPE(hostOf(u))) links.add(u)
        else external.add(u)
    }
    $("a[href], area[href]").each((_, e) => add($(e).attr("href")))
    $("frame[src], iframe[src]").each((_, e) => add($(e).attr("src")))
    $("img[src], video[src], source[src], embed[src], audio[src]").each((_, e) => add($(e).attr("src"), true))
    $("video[poster]").each((_, e) => add($(e).attr("poster"), true))
    $("body[background]").each((_, e) => add($(e).attr("background"), true))
    $("meta[http-equiv]").each((_, e) => {
        if (/refresh/i.test($(e).attr("http-equiv"))) {
            const m = /url\s*=\s*['"]?([^'";]+)/i.exec($(e).attr("content") || ""); if (m) add(m[1])
        }
    })
    const robotsMeta = ($('meta[name="robots"]').attr("content") || "").toLowerCase()
    const meta = n => ($(`meta[name="${n}" i]`).attr("content") || "").replace(/\s+/g, " ").trim()
    const metaAll = {}
    $("meta[name]").each((_, e) => { metaAll[$(e).attr("name")] = ($(e).attr("content") || "").replace(/\s+/g, " ").trim().slice(0, 20000) })
    const headings = []
    $("h1,h2,h3").each((_, e) => { const t = $(e).text().replace(/\s+/g, " ").trim(); if (t) headings.push(t.slice(0, 200)) })
    const anchors = []
    $("a[href]").each((_, e) => { const t = $(e).text().replace(/\s+/g, " ").trim(); const u = norm($(e).attr("href"), url); if (u) anchors.push([u, t.slice(0, 120), $(e).find("img").attr("src") ? 1 : 0]) })
    const $t = cheerio.load(body); $t("script,style,noscript").remove()
    const fullText = $t("body").text().replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim()
    return {
        description: meta("description"), keywords: meta("keywords"), author: meta("author"), metaAll,
        headings: headings.slice(0, 300), anchors: anchors.slice(0, 3000), external: [...external], fullText,
        title: $("title").first().text().replace(/\s+/g, " ").trim().slice(0, 120),
        key: templateKey($, body),
        links: [...links], assets: [...assets],
        noindex: /noindex/.test(robotsMeta), nofollow: /nofollow/.test(robotsMeta),
        text: $("body").text().replace(/\s+/g, " ").trim().length,
    }
}

// ---------------- trap logic ----------------
function dirState(url) { const d = dirOf(url); return S.dirs[d] || (S.dirs[d] = { fetched: 0, generated: 0, trapped: false, skipped: 0 }) }
// A key is a generator template when a made-up URL (host root or the page's own directory) returned it.
function catchAllKeys() {
    const k = new Set()
    for (const H of Object.values(S.hosts)) for (const x of H.probeKeys) k.add(x)
    for (const D of Object.values(S.dirs)) if (D.probeKey) k.add(D.probeKey)
    return k
}
function isGenerator(url, key) {
    const H = S.hosts[hostOf(url)]; const D = dirState(url)
    return (H && H.probeKeys.includes(key)) || D.probeKey === key
}
async function probeDir(url, H) {
    const D = dirState(url)
    if (D.probed) return
    D.probed = true
    const d = dirOf(url); if (d === hostOf(url) + "/") return // host root already probed
    const purl = "https://" + d + "zz-scanner-probe-" + sha(d) + ".html"
    if (!robotsAllowed(purl)) return
    await sleep(Math.max(0, (lastHit[hostOf(url)] || 0) + H.delay - Date.now()))
    lastHit[hostOf(url)] = Date.now()
    try {
        const r = await get(purl)
        D.probeStatus = r.status
        if (r.status === 200 && r.body) { D.catchAll = true; D.probeKey = templateKey(cheerio.load(r.body), r.body) }
    } catch (e) { D.probeStatus = e.code || e.message }
}
function shouldSkip(item) {
    const { url, from } = item
    if (!robotsAllowed(url)) return "robots.txt disallow"
    const D = dirState(url)
    if (D.trapped) return "trap directory"
    if (D.fetched >= DIR_CAP) return "directory cap"
    // Template family: a page found only by pages of one template, when that template has already
    // produced TEMPLATE_CAP pages, is another copy of the same generator.
    const ck = catchAllKeys()
    if (from && from.length && from.every(k => k && ck.has(k) && (S.families[k] || 0) >= TEMPLATE_CAP)) return "template family cap"
    return null
}

function enqueue(url, fromKey, seed = false) {
    if (!url) return
    const h = hostOf(url)
    if (!IN_SCOPE(h)) { S.external[h] = (S.external[h] || 0) + 1; return }
    if (S.seen[url]) {
        const q = S.queue.find(x => x.url === url)
        if (q && fromKey && !q.from.includes(fromKey)) q.from.push(fromKey)
        return
    }
    S.seen[url] = true
    S.queue.push({ url, from: fromKey ? [fromKey] : [], seed })
}

// ---------------- crawl loop ----------------
let fetchedThisRun = 0
const busy = new Set()
let lastLogged = -1
const lastHit = {}

function record(url, rec) {
    rec.n = S.order.length + 1
    rec.time = new Date().toISOString()
    S.pages[url] = rec
    S.order.push(url)
    fs.appendFileSync(path.join(DATA_DIR, "pages.jsonl"), JSON.stringify({ url, ...rec }) + "\n")
}

async function crawlOne(item) {
    const { url } = item
    const host = hostOf(url)
    const H = await setupHost(host)
    if (H.error) { record(url, { status: 0, kind: "error", note: `host unreachable (${H.error})` }); return }
    const why = shouldSkip(item)
    if (why) { S.skipped.push({ url, reason: why }); dirState(url).skipped++; return }
    await probeDir(url, H)
    const wait = (lastHit[host] || 0) + H.delay - Date.now()
    if (wait > 0) await sleep(wait)
    lastHit[host] = Date.now()

    let r
    try { r = await get(url) } catch (e) { record(url, { status: 0, kind: "error", note: e.code || e.message }); return }
    fetchedThisRun++
    if (r.location) {
        record(url, { status: r.status, kind: "redirect", note: "→ " + r.location })
        enqueue(r.location, null, item.seed)
        return
    }
    if (r.status !== 200 || !r.body) {
        record(url, { status: r.status, kind: r.status === 200 ? "non-html" : "error", ct: r.ct })
        return
    }
    const a = analyse(url, r.body)
    const bh = sha(r.body)
    // Content store for search/pattern work: gzipped raw HTML plus one JSON line of extracted fields.
    fs.mkdirSync(path.join(DATA_DIR, "html"), { recursive: true })
    fs.writeFileSync(path.join(DATA_DIR, "html", sha(url) + ".html.gz"), zlib.gzipSync(r.body))
    fs.appendFileSync(path.join(DATA_DIR, "content.jsonl"), JSON.stringify({
        url, n: S.order.length + 1, fetched: new Date().toISOString(), headers: r.headers, ms: r.ms, bodySha: bh, htmlFile: "html/" + sha(url) + ".html.gz",
        templateKey: a.key, generatorTemplate: isGenerator(url, a.key), title: a.title, description: a.description,
        keywords: a.keywords, author: a.author, meta: a.metaAll, headings: a.headings, links: a.links, external: a.external,
        assets: a.assets, anchors: a.anchors, text: a.fullText.slice(0, 1_000_000),
    }) + "\n")
    const dup = S.bodyHashes[bh]; if (!dup) S.bodyHashes[bh] = url

    const T = S.templates[a.key] || (S.templates[a.key] = { count: 0, samples: [], dirs: {}, hosts: {} })
    T.count++; T.dirs[dirOf(url)] = (T.dirs[dirOf(url)] || 0) + 1; T.hosts[host] = 1
    if (T.samples.length < 5) T.samples.push(url)
    // Family count: this page reached only through pages that share its own template
    if (item.from.length && item.from.every(k => k === a.key)) S.families[a.key] = (S.families[a.key] || 0) + 1

    const gen = isGenerator(url, a.key)
    const D = dirState(url); D.fetched++; if (gen) D.generated++
    if (!D.trapped && D.fetched >= TRAP_SAMPLE && D.generated / D.fetched >= TRAP_RATIO && dirOf(url) !== host + "/") {
        D.trapped = true; D.trappedAt = S.order.length + 1
        console.log(`  TRAP directory: ${dirOf(url)} (${D.generated}/${D.fetched} generated)`)
    }

    let kind = "page"
    if (dup && dup !== url) kind = "duplicate"
    else if (gen) kind = "generated"
    record(url, {
        status: 200, kind, title: a.title, key: a.key, links: a.links.length, assets: a.assets.length,
        text: a.text, dupOf: dup && dup !== url ? dup : undefined, noindex: a.noindex || undefined, nofollow: a.nofollow || undefined,
        bytes: r.body.length,
    })
    for (const as of a.assets) if (!S.assets[as]) S.assets[as] = url
    for (const l of a.links) enqueue(l, a.key)
    for (const e of a.external) { const h = hostOf(e); S.external[h] = (S.external[h] || 0) + 1 }
}

async function run() {
    if (!S.order.length && !S.queue.length) seed()
    if (SEEDS_FILE) {
        const before = S.queue.length
        for (const line of fs.readFileSync(SEEDS_FILE, "utf8").split(/\r?\n/)) {
            const u = norm(line); if (!u) continue
            if (ASSET_EXT.test(new URL(u).pathname)) { if (IN_SCOPE(hostOf(u)) && !S.assets[u]) S.assets[u] = "(seed file)"; continue }
            enqueue(u, null, true)
        }
        console.log(`seeds file added ${S.queue.length - before} new urls`)
    }
    const timer = setInterval(save, 15000)
    // One worker per host; a worker takes the next queued URL for a host that isn't busy.
    const workers = new Map()
    while (true) {
        if (S.order.length >= MAX_PAGES) { console.log("max pages reached"); break }
        let started = false
        for (let i = 0; i < S.queue.length; i++) {
            const h = hostOf(S.queue[i].url)
            if (busy.has(h)) continue
            const item = S.queue.splice(i, 1)[0]; i--
            busy.add(h); started = true
            const p = crawlOne(item).catch(e => console.error("worker error", item.url, e.message))
                .finally(() => { busy.delete(h); workers.delete(p) })
            workers.set(p, h)
            if (S.order.length % 25 === 0 && S.order.length !== lastLogged && (lastLogged = S.order.length)) console.log(`[${S.order.length} done, ${S.queue.length} queued, ${busy.size} hosts busy] ${item.url}`)
        }
        if (!started) {
            if (!workers.size && !S.queue.length) break
            await Promise.race([...workers.keys(), sleep(200)])
        }
    }
    clearInterval(timer)
    S.finished = new Date().toISOString()
    save()
    console.log(`done: ${S.order.length} recorded, ${S.skipped.length} skipped. Log: ${LOG_FILE}`)
}

function seed() {
    const seeds = ["https://www.lhohq.info/", "https://www.lhohq.info/index.html", "https://www.lhohq.info/sitemap.xml"]
    for (const s of ["octagon", "phonograph", "symbology", "orifice", "kek-ordo-salutis", "in-numeris-artem", "space", "cpc"]) seeds.push(`https://${s}.lhohq.info/`)
    // Every lhohq URL already known: the earlier visit log and the 2022/2023 scanner dumps
    if (fs.existsSync(BASE_LOG)) for (const m of fs.readFileSync(BASE_LOG, "utf8").matchAll(/https?:\/\/[a-z0-9.-]*lhohq\.info[^\s|)`'"]*/gi)) seeds.push(m[0])
    for (const f of fs.readdirSync(__dirname).filter(f => /^sites-.*\.json$/.test(f))) {
        const d = JSON.parse(fs.readFileSync(path.join(__dirname, f), "utf8"))
        for (const [k, v] of Object.entries(d)) { seeds.push(k); for (const l of v.links || []) seeds.push(l) }
    }
    for (const s of seeds) {
        const u = norm(s); if (!u) continue
        if (ASSET_EXT.test(new URL(u).pathname)) { if (IN_SCOPE(hostOf(u)) && !S.assets[u]) S.assets[u] = "(seed)"; continue }
        enqueue(u, null, true)
    }
    console.log(`seeded ${S.queue.length} urls`)
}

// ---------------- output ----------------
function save() {
    fs.writeFileSync(STATE_FILE + ".tmp", JSON.stringify(S))
    fs.renameSync(STATE_FILE + ".tmp", STATE_FILE)
    writeLog()
}

const esc = s => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ")
function writeLog() {
    const pages = S.order.map(u => ({ url: u, ...S.pages[u] }))
    const by = k => pages.reduce((m, p) => (m[p[k]] = (m[p[k]] || 0) + 1, m), {})
    const kinds = by("kind")
    const hostCount = pages.reduce((m, p) => { const h = hostOf(p.url); m[h] = (m[h] || 0) + 1; return m }, {})
    const skipBy = S.skipped.reduce((m, s) => (m[s.reason] = (m[s.reason] || 0) + 1, m), {})
    const L = []
    L.push(MARK_START)
    L.push(`## Automated scan (scanner v2)`)
    L.push("")
    L.push(`Run by \`node crawl.js\` in lhohq-scanner. Started ${S.started}${S.finished ? `, finished ${S.finished}` : " (still running when this was written)"}. ` +
        `One request at a time per host, robots.txt Crawl-delay honoured (10 s on most subdomains, ${1 / RATE} s on www, which sets none). Images and video were listed, not downloaded. Full records: \`crawl-data/pages.jsonl\`.`)
    L.push("")
    L.push(`### Totals`)
    L.push(`- URLs recorded: **${pages.length}** (${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(", ")})`)
    L.push(`- Real (non-generated, non-duplicate) pages: **${kinds.page || 0}**`)
    L.push(`- Not fetched: ${S.skipped.length} (${Object.entries(skipBy).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}); still queued: ${S.queue.length}`)
    L.push(`- Assets listed (not downloaded): ${Object.keys(S.assets).length}`)
    L.push(`- By host: ${Object.entries(hostCount).sort((a, b) => b[1] - a[1]).map(([h, c]) => `${h} ${c}`).join(" · ")}`)
    L.push("")
    L.push(`### Hosts, robots.txt and catch-all probes`)
    L.push(`| Host | Crawl-delay | Disallow | Made-up URL returns | Note |`)
    L.push(`|---|---|---|---|---|`)
    for (const [h, H] of Object.entries(S.hosts)) {
        const pr = H.probes.map(p => p.status ?? p.error).join(", ") || "-"
        L.push(`| ${h} | ${H.error ? "-" : (H.delay / 1000) + " s"} | ${esc(H.disallow.join(" ")) || "-"} | ${pr} | ${H.error ? "unreachable: " + H.error : H.catchAll ? "**catch-all**: invents a page for any path" : H.disallow.includes("/") ? "blocks all crawlers" : ""} |`)
    }
    L.push("")
    L.push(`### Trap and template detection`)
    const ca = Object.entries(S.dirs).filter(([, D]) => D.catchAll).map(([d]) => d)
    L.push(`Every new directory is probed with one made-up URL. Directories that answered 200 (they invent pages): ${ca.length ? ca.map(esc).join(" · ") : "none"}.`)
    L.push("")
    L.push(`A directory is marked a trap once ${TRAP_SAMPLE}+ pages have been sampled there and at least ${TRAP_RATIO * 100}% match the host's catch-all template (the skeleton the made-up URL returned). Pages reached only through ${TEMPLATE_CAP}+ pages of a catch-all template are also not fetched. After that its links are recorded but not fetched.`)
    L.push("")
    L.push(`| Trapped directory | Sampled | Generated | Links not fetched |`)
    L.push(`|---|---|---|---|`)
    for (const [d, D] of Object.entries(S.dirs).filter(([, D]) => D.trapped).sort((a, b) => b[1].skipped - a[1].skipped)) L.push(`| ${esc(d)} | ${D.fetched} | ${D.generated} | ${D.skipped} |`)
    L.push("")
    L.push(`Largest page templates (same skeleton, different words):`)
    L.push("")
    L.push(`| Template | Pages | Hosts | Top directories | Example |`)
    L.push(`|---|---|---|---|---|`)
    for (const [k, T] of Object.entries(S.templates).sort((a, b) => b[1].count - a[1].count).slice(0, 15)) {
        const dirs = Object.entries(T.dirs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([d, c]) => `${d} (${c})`).join(", ")
        L.push(`| ${k}${catchAllKeys().has(k) ? " (catch-all)" : ""} | ${T.count} | ${Object.keys(T.hosts).join(", ")} | ${esc(dirs)} | ${esc(T.samples[0])} |`)
    }
    L.push("")
    L.push(`### Every URL fetched`)
    L.push(`| # | Time (UTC) | URL | HTTP | Kind | Title | Links | Note |`)
    L.push(`|---|---|---|---|---|---|---|---|`)
    for (const p of pages) {
        const note = [p.note, p.dupOf ? "same as " + p.dupOf : "", p.noindex ? "noindex" : "", p.nofollow ? "nofollow" : ""].filter(Boolean).join("; ")
        L.push(`| ${p.n} | ${p.time.slice(11, 19)} | ${esc(p.url)} | ${p.status} | ${p.kind} | ${esc(p.title)} | ${p.links ?? ""} | ${esc(note)} |`)
    }
    L.push("")
    L.push(`### Found but not fetched`)
    const skipGroups = {}
    for (const s of S.skipped) { const k = s.reason + " · " + dirOf(s.url); (skipGroups[k] = skipGroups[k] || []).push(s.url) }
    for (const [k, us] of Object.entries(skipGroups).sort((a, b) => b[1].length - a[1].length)) {
        L.push(`- ${esc(k)}: ${us.length} URLs, e.g. ${us.slice(0, 3).map(esc).join(" · ")}`)
    }
    L.push("")
    L.push(`### Assets listed (by directory)`)
    const ad = {}
    for (const a of Object.keys(S.assets)) { const h = hostOf(a); const d = IN_SCOPE(h) ? dirOf(a) : h; ad[d] = (ad[d] || 0) + 1 }
    L.push(Object.entries(ad).sort((a, b) => b[1] - a[1]).map(([d, c]) => `${esc(d)} (${c})`).join(" · "))
    L.push("")
    L.push(`### External hosts linked`)
    L.push(Object.entries(S.external).sort((a, b) => b[1] - a[1]).map(([h, c]) => `${h} (${c})`).join(" · "))
    L.push(MARK_END)

    let base = fs.existsSync(LOG_FILE) ? fs.readFileSync(LOG_FILE, "utf8") : (fs.existsSync(BASE_LOG) ? fs.readFileSync(BASE_LOG, "utf8") : "# lhohq.info: pages visited\n")
    const i = base.indexOf(MARK_START), j = base.indexOf(MARK_END)
    if (i >= 0 && j > i) base = base.slice(0, i) + L.join("\n") + base.slice(j + MARK_END.length)
    else base = base.trimEnd() + "\n\n" + L.join("\n") + "\n"
    fs.writeFileSync(LOG_FILE, base)
}

process.on("SIGINT", () => { console.log("\nsaving and exiting"); save(); process.exit(0) })
run()
