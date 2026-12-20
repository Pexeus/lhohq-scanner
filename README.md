# lhohq-scanner

Crawls lhohq.info and its subdomains, records every page it can reach, spots generated "trap" pages, and lets you search everything by topic.

## Crawl

    node crawl.js --rate 2          # resumes from crawl-data/state.json if it exists
    node crawl.js --fresh --rate 2  # start over

- Fetches one page at a time per host and honours robots.txt (Crawl-delay 10 s on most subdomains; www sets none, so `--rate` applies).
- Each new directory gets one made-up URL as a probe. A 200 means the server invents pages there. Once 8 pages in a directory match the probe's page skeleton, the directory counts as a trap: its links are recorded and the crawler stops fetching them.
- Output: `lhohq-crawl-log.md` (the Markdown log, built on top of `visit-log.md`), `crawl-data/pages.jsonl` (one line per URL), `crawl-data/content.jsonl` (text, meta tags, headings, links, anchors) and `crawl-data/html/*.html.gz` (the raw pages).

## Search and find patterns

    node search.js build                         # (re)build crawl-data/lhohq.db; runs fine during a crawl
    node search.js search "mkultra AND olson"    # full text: AND OR NOT "phrase" prefix*
    node search.js search haarp --kind page --topic mind-control --host www.lhohq.info
    node search.js topics --kind page            # topic counts, top terms, topics that occur together
    node search.js topic surveillance            # pages ranked for one topic
    node search.js terms --kind page --n 80      # most frequent words and phrases
    node search.js repeats --min 3               # passages that appear on several pages
    node search.js hubs                          # most-linked pages and external hosts
    node search.js page <url>                    # one page: meta, topics, links in and out
    node search.js export --kind page --out corpus.jsonl   # one page per line, for an AI or another tool
    node search.js sql "select kind, count(*) from pages group by kind"

`--kind` is `page` (real), `generated` (matches a catch-all template), `duplicate`, `redirect` or `error`.
Topics and their terms are in `topics.json`; edit it and run `build` again.

Tables in lhohq.db: pages, fts (full text), links (with anchor text), external, assets, meta (every meta tag), topics, topic_terms, passages.
