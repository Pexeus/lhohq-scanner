#!/usr/bin/env node
// Search and pattern tools over what crawl.js collected.
//
//   node search.js build                       build crawl-data/lhohq.db from the crawl files (re-run any time)
//   node search.js search "mkultra OR haarp"   full-text search (SQLite FTS5 syntax: AND, OR, NOT, "phrase", prefix*)
//        [--kind page|generated|duplicate] [--host octagon.lhohq.info] [--topic mind-control] [--limit 20]
//   node search.js topics [--kind page]        every topic: pages, hits, top terms, and topics that co-occur
//   node search.js topic mind-control          pages ranked by hits for one topic
//   node search.js terms [--kind page] [--n 60]  most frequent words and two-word phrases
//   node search.js repeats [--min 3]           passages that appear on several pages (pasted documents, boilerplate)
//   node search.js page <url>                  one page: meta, topics, links in and out
//   node search.js hubs [--limit 30]           most-linked-to and most-linking pages
//   node search.js export [--kind page] [--out file.jsonl]   corpus for an AI or another tool, one page per line
//   node search.js sql "select ..."            raw SQL against the database
//
// Topics live in topics.json; edit it and run build again.

const fs = require("fs")
const path = require("path")
const crypto = require("crypto")
const { DatabaseSync } = require("node:sqlite")

const DIR = path.join(__dirname, "crawl-data")
const DB_FILE = path.join(DIR, "lhohq.db")
const [cmd, ...rest] = process.argv.slice(2)
const flag = (n, d) => { const i = rest.indexOf("--" + n); return i >= 0 ? rest[i + 1] : d }
const positional = rest.filter((a, i) => !a.startsWith("--") && !(i > 0 && rest[i - 1].startsWith("--")))

const STOP = new Set(("a about above after again against all am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves also may one two new said s t like get got us").split(" "))

function readJsonl(file) {
    const p = path.join(DIR, file)
    if (!fs.existsSync(p)) return []
    return fs.readFileSync(p, "utf8").split("\n").filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
}
const lastBy = (rows, k) => { const m = new Map(); for (const r of rows) m.set(r[k], r); return m }
function open() {
    if (!fs.existsSync(DB_FILE)) { console.error("No database yet. Run: node search.js build"); process.exit(1) }
    return new DatabaseSync(DB_FILE)
}
function hostDir(u) { const x = new URL(u); return [x.hostname, x.hostname + x.pathname.replace(/[^/]*$/, "")] }

// ---------- topics ----------
function compileTopics() {
    const t = JSON.parse(fs.readFileSync(path.join(__dirname, "topics.json"), "utf8"))
    const out = []
    for (const [topic, terms] of Object.entries(t)) {
        if (topic.startsWith("_")) continue
        for (const term of terms) {
            const prefix = term.endsWith("*")
            const body = (prefix ? term.slice(0, -1) : term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")
            out.push({ topic, term, re: new RegExp(`(?<![\\p{L}\\p{N}])${body}${prefix ? "[\\p{L}\\p{N}-]*" : "(?![\\p{L}\\p{N}])"}`, "giu") })
        }
    }
    return out
}

// ---------- build ----------
function build() {
    const pages = lastBy(readJsonl("pages.jsonl"), "url")
    const content = lastBy(readJsonl("content.jsonl"), "url")
    if (!pages.size) { console.error("crawl-data/pages.jsonl is empty: run node crawl.js first"); process.exit(1) }
    try { fs.unlinkSync(DB_FILE) } catch { }
    const db = new DatabaseSync(DB_FILE)
    db.exec(`
      PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF;
      CREATE TABLE pages(url TEXT PRIMARY KEY, n INT, host TEXT, dir TEXT, kind TEXT, status INT, title TEXT, description TEXT,
        keywords TEXT, author TEXT, template_key TEXT, generator INT, words INT, fetched TEXT, body_sha TEXT, html_file TEXT, note TEXT,
        source TEXT, snapshot TEXT, original_url TEXT);
      CREATE VIRTUAL TABLE fts USING fts5(url UNINDEXED, title, description, keywords, headings, text, tokenize='porter unicode61');
      CREATE TABLE links(src TEXT, dst TEXT, anchor TEXT, is_img INT);
      CREATE TABLE external(src TEXT, url TEXT, host TEXT);
      CREATE TABLE assets(src TEXT, url TEXT);
      CREATE TABLE meta(url TEXT, name TEXT, content TEXT);
      CREATE TABLE topics(url TEXT, topic TEXT, hits INT, PRIMARY KEY(url, topic));
      CREATE TABLE topic_terms(url TEXT, topic TEXT, term TEXT, hits INT);
      CREATE TABLE passages(hash TEXT, url TEXT, passage TEXT);
    `)
    const ins = {
        page: db.prepare(`INSERT INTO pages VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`),
        fts: db.prepare(`INSERT INTO fts VALUES (?,?,?,?,?,?)`),
        link: db.prepare(`INSERT INTO links VALUES (?,?,?,?)`),
        ext: db.prepare(`INSERT INTO external VALUES (?,?,?)`),
        asset: db.prepare(`INSERT INTO assets VALUES (?,?)`),
        meta: db.prepare(`INSERT INTO meta VALUES (?,?,?)`),
        topic: db.prepare(`INSERT INTO topics VALUES (?,?,?)`),
        term: db.prepare(`INSERT INTO topic_terms VALUES (?,?,?,?)`),
        pass: db.prepare(`INSERT INTO passages VALUES (?,?,?)`),
    }
    const topics = compileTopics()
    db.exec("BEGIN")
    for (const [url, p] of pages) {
        const c = content.get(url) || {}
        const [host, dir] = hostDir(url)
        const text = c.text || ""
        const words = text ? text.split(/\s+/).length : 0
        ins.page.run(url, p.n ?? null, host, dir, p.kind ?? null, p.status ?? null, c.title ?? p.title ?? null, c.description ?? null,
            c.keywords ?? null, c.author ?? null, c.templateKey ?? null, c.generatorTemplate ? 1 : 0, words, c.fetched ?? p.time ?? null,
            c.bodySha ?? null, c.htmlFile ?? null, p.note ?? p.dupOf ?? null, "live", null, url)
        if (!c.url) continue
        indexContent(url, c)
    }
    // Archived copies from the Wayback Machine: one row per snapshot, keyed "<url>@<timestamp>", kind "archived"
    for (const c of readJsonl("wayback/content.jsonl")) {
        if (c.status !== 200 || !c.url) continue
        const key = `${c.url}@${c.snapshot}`
        const [host, dir] = hostDir(c.url)
        const words = c.text ? c.text.split(/\s+/).length : 0
        ins.page.run(key, null, host, dir, "archived", 200, c.title ?? null, c.description ?? null, c.keywords ?? null, c.author ?? null,
            null, 0, words, c.fetched ?? null, c.bodySha ?? null, c.htmlFile ?? null, c.why ?? null, "wayback", c.snapshot, c.url)
        indexContent(key, c)
    }
    function indexContent(url, c) {
        const text = c.text || ""
        ins.fts.run(url, c.title || "", c.description || "", c.keywords || "", (c.headings || []).join("\n"), text)
        const anchorText = new Map((c.anchors || []).map(a => [a[0], a]))
        for (const l of c.links || []) { const a = anchorText.get(l); ins.link.run(url, l, a ? a[1] : null, a ? a[2] : 0) }
        for (const e of c.external || []) { let h = null; try { h = new URL(e).hostname } catch { } ins.ext.run(url, e, h) }
        for (const a of c.assets || []) ins.asset.run(url, a)
        for (const [k, v] of Object.entries(c.meta || {})) ins.meta.run(url, k, v)
        // Topic tagging over title, meta and body
        const hay = [c.title, c.description, c.keywords, (c.headings || []).join(" "), text].join("\n")
        const per = {}
        for (const t of topics) {
            const n = (hay.match(t.re) || []).length
            if (!n) continue
            ins.term.run(url, t.topic, t.term, n)
            per[t.topic] = (per[t.topic] || 0) + n
        }
        for (const [t, n] of Object.entries(per)) ins.topic.run(url, t, n)
        // Passages for repeat detection (normalised paragraphs of 120+ chars)
        const seen = new Set()
        for (const para of text.split(/\n+/)) {
            const norm = para.replace(/\s+/g, " ").trim()
            if (norm.length < 120) continue
            const h = crypto.createHash("sha1").update(norm.toLowerCase()).digest("hex").slice(0, 16)
            if (seen.has(h)) continue
            seen.add(h); ins.pass.run(h, url, norm.slice(0, 400))
        }
    }
    db.exec("COMMIT")
    db.exec(`CREATE INDEX li_dst ON links(dst); CREATE INDEX li_src ON links(src); CREATE INDEX tp_topic ON topics(topic);
             CREATE INDEX ps_hash ON passages(hash); CREATE INDEX ex_host ON external(host);`)
    const n = db.prepare("SELECT kind, count(*) c FROM pages GROUP BY kind ORDER BY c DESC").all()
    console.log(`built ${DB_FILE}`)
    console.log(n.map(r => `${r.kind}: ${r.c}`).join(", "))
}

// ---------- queries ----------
function where(alias = "p") {
    const w = [], a = []
    if (flag("kind")) { w.push(`${alias}.kind = ?`); a.push(flag("kind")) }
    if (flag("host")) { w.push(`${alias}.host = ?`); a.push(flag("host")) }
    if (flag("topic")) { w.push(`${alias}.url IN (SELECT url FROM topics WHERE topic = ?)`); a.push(flag("topic")) }
    return { sql: w.length ? " AND " + w.join(" AND ") : "", args: a }
}
const trunc = (s, n) => (s || "").replace(/\s+/g, " ").slice(0, n)

function search(q) {
    const db = open(), w = where()
    const rows = db.prepare(`SELECT p.url, p.kind, p.title, snippet(fts, 5, '[', ']', ' … ', 18) snip, bm25(fts) score
        FROM fts JOIN pages p ON p.url = fts.url WHERE fts MATCH ? ${w.sql} ORDER BY score LIMIT ?`)
        .all(q, ...w.args, +flag("limit", 20))
    const total = db.prepare(`SELECT count(*) c FROM fts JOIN pages p ON p.url = fts.url WHERE fts MATCH ? ${w.sql}`).get(q, ...w.args).c
    console.log(`${total} pages match "${q}"${total > rows.length ? ` (showing ${rows.length}; use --limit)` : ""}\n`)
    for (const r of rows) console.log(`${r.url}\n  [${r.kind}] ${trunc(r.title, 90)}\n  ${trunc(r.snip, 240)}\n`)
}

function topicsCmd() {
    const db = open(), w = where()
    const rows = db.prepare(`SELECT t.topic, count(*) pages, sum(t.hits) hits FROM topics t JOIN pages p ON p.url = t.url WHERE 1 ${w.sql}
        GROUP BY t.topic ORDER BY pages DESC`).all(...w.args)
    const total = db.prepare(`SELECT count(*) c FROM pages p WHERE p.status = 200 ${w.sql}`).get(...w.args).c
    console.log(`Topics across ${total} fetched pages${flag("kind") ? ` (kind=${flag("kind")})` : ""}\n`)
    for (const r of rows) {
        const terms = db.prepare(`SELECT term, sum(hits) h FROM topic_terms tt JOIN pages p ON p.url = tt.url WHERE topic = ? ${w.sql}
            GROUP BY term ORDER BY h DESC LIMIT 6`).all(r.topic, ...w.args)
        console.log(`${r.topic.padEnd(24)} ${String(r.pages).padStart(5)} pages ${String(r.hits).padStart(7)} hits   ${terms.map(t => `${t.term}(${t.h})`).join(", ")}`)
    }
    console.log(`\nTopics that appear together most often (pages with both):`)
    const pairs = db.prepare(`SELECT a.topic x, b.topic y, count(*) c FROM topics a JOIN topics b ON a.url = b.url AND a.topic < b.topic
        JOIN pages p ON p.url = a.url WHERE 1 ${w.sql} GROUP BY x, y ORDER BY c DESC LIMIT 15`).all(...w.args)
    for (const r of pairs) console.log(`  ${String(r.c).padStart(5)}  ${r.x} + ${r.y}`)
}

function topicCmd(name) {
    const db = open(), w = where()
    const rows = db.prepare(`SELECT p.url, p.kind, p.title, t.hits, (SELECT group_concat(term || '(' || hits || ')', ', ') FROM
        (SELECT term, hits FROM topic_terms WHERE url = p.url AND topic = ? ORDER BY hits DESC LIMIT 5)) terms
        FROM topics t JOIN pages p ON p.url = t.url WHERE t.topic = ? ${w.sql} ORDER BY t.hits DESC LIMIT ?`)
        .all(name, name, ...w.args, +flag("limit", 30))
    if (!rows.length) console.log(`No pages for topic "${name}". Topics: ${db.prepare("SELECT DISTINCT topic FROM topics").all().map(r => r.topic).join(", ")}`)
    for (const r of rows) console.log(`${String(r.hits).padStart(5)}  [${r.kind}] ${r.url}\n       ${trunc(r.title, 80)} · ${r.terms}`)
}

function terms() {
    const db = open(), w = where()
    const rows = db.prepare(`SELECT f.text FROM fts f JOIN pages p ON p.url = f.url WHERE 1 ${w.sql}`).all(...w.args)
    const uni = new Map(), bi = new Map(), df = new Map()
    for (const { text } of rows) {
        const toks = (text || "").toLowerCase().match(/[\p{L}][\p{L}\p{N}'-]{2,}/gu) || []
        const inDoc = new Set()
        for (let i = 0; i < toks.length; i++) {
            const t = toks[i]
            if (STOP.has(t)) continue
            uni.set(t, (uni.get(t) || 0) + 1); inDoc.add(t)
            const n = toks[i + 1]
            if (n && !STOP.has(n)) { const b = t + " " + n; bi.set(b, (bi.get(b) || 0) + 1) }
        }
        for (const t of inDoc) df.set(t, (df.get(t) || 0) + 1)
    }
    const N = +flag("n", 60)
    const top = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, N)
    console.log(`Words (count, pages containing) over ${rows.length} pages:`)
    console.log(top(uni).map(([t, c]) => `${t} ${c}/${df.get(t)}`).join(" · "))
    console.log(`\nTwo-word phrases:`)
    console.log(top(bi).map(([t, c]) => `${t} ${c}`).join(" · "))
}

function repeats() {
    const db = open()
    const rows = db.prepare(`SELECT hash, count(*) c, min(passage) passage, group_concat(url, ' ') urls FROM passages
        GROUP BY hash HAVING c >= ? ORDER BY c DESC LIMIT ?`).all(+flag("min", 3), +flag("limit", 40))
    console.log(`Passages (120+ chars) found on ${flag("min", 3)}+ pages:\n`)
    for (const r of rows) {
        const urls = r.urls.split(" ")
        console.log(`${r.c} pages: "${trunc(r.passage, 200)}"\n   e.g. ${urls.slice(0, 3).join("  ")}\n`)
    }
}

function page(url) {
    const db = open()
    const p = db.prepare("SELECT * FROM pages WHERE url = ?").get(url)
    if (!p) { console.log("Not in the index:", url); return }
    console.log(p)
    console.log("\nTopics:", db.prepare("SELECT topic, hits FROM topics WHERE url = ? ORDER BY hits DESC").all(url).map(r => `${r.topic}(${r.hits})`).join(", "))
    console.log("\nMeta tags:"); for (const m of db.prepare("SELECT name, content FROM meta WHERE url = ?").all(url)) console.log(`  ${m.name}: ${trunc(m.content, 200)}`)
    console.log("\nLinked from:"); for (const r of db.prepare("SELECT src, anchor FROM links WHERE dst = ? LIMIT 50").all(url)) console.log(`  ${r.src}  "${trunc(r.anchor, 60)}"`)
    console.log("\nLinks to:"); for (const r of db.prepare("SELECT dst, anchor FROM links WHERE src = ? LIMIT 100").all(url)) console.log(`  ${r.dst}  "${trunc(r.anchor, 60)}"`)
    console.log("\nExternal:", db.prepare("SELECT url FROM external WHERE src = ?").all(url).map(r => r.url).join(" "))
}

function hubs() {
    const db = open(), L = +flag("limit", 30)
    console.log("Most linked-to (distinct linking pages):")
    for (const r of db.prepare(`SELECT l.dst, count(DISTINCT l.src) c, p.kind FROM links l LEFT JOIN pages p ON p.url = l.dst GROUP BY l.dst ORDER BY c DESC LIMIT ?`).all(L))
        console.log(`  ${String(r.c).padStart(5)}  [${r.kind || "not fetched"}] ${r.dst}`)
    console.log("\nMost outgoing links:")
    for (const r of db.prepare(`SELECT l.src, count(*) c, p.kind FROM links l JOIN pages p ON p.url = l.src GROUP BY l.src ORDER BY c DESC LIMIT ?`).all(L))
        console.log(`  ${String(r.c).padStart(5)}  [${r.kind}] ${r.src}`)
    console.log("\nExternal hosts linked (pages linking):")
    for (const r of db.prepare(`SELECT host, count(DISTINCT src) c FROM external GROUP BY host ORDER BY c DESC LIMIT ?`).all(L))
        console.log(`  ${String(r.c).padStart(5)}  ${r.host}`)
}

function exportCmd() {
    const db = open(), w = where()
    const out = flag("out") ? fs.createWriteStream(flag("out")) : process.stdout
    const rows = db.prepare(`SELECT p.*, f.headings, f.text FROM pages p JOIN fts f ON f.url = p.url WHERE 1 ${w.sql} ORDER BY p.n`).all(...w.args)
    const tq = db.prepare("SELECT topic, hits FROM topics WHERE url = ? ORDER BY hits DESC")
    const lq = db.prepare("SELECT dst FROM links WHERE src = ?")
    for (const r of rows) {
        out.write(JSON.stringify({
            url: r.url, host: r.host, kind: r.kind, title: r.title, description: r.description, keywords: r.keywords,
            topics: Object.fromEntries(tq.all(r.url).map(t => [t.topic, t.hits])), links: lq.all(r.url).map(l => l.dst),
            headings: r.headings, text: r.text,
        }) + "\n")
    }
    if (flag("out")) { out.end(); console.error(`wrote ${rows.length} pages to ${flag("out")}`) }
}

function sql(q) { const db = open(); console.table(db.prepare(q).all()) }

switch (cmd) {
    case "build": build(); break
    case "search": search(positional.join(" ")); break
    case "topics": topicsCmd(); break
    case "topic": topicCmd(positional[0]); break
    case "terms": terms(); break
    case "repeats": repeats(); break
    case "page": page(positional[0]); break
    case "hubs": hubs(); break
    case "export": exportCmd(); break
    case "sql": sql(positional.join(" ")); break
    default:
        console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(1, 17).map(l => l.replace(/^\/\/ ?/, "")).join("\n"))
}
