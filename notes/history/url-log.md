# notes/history: URL log

Every source this history pass opened or tried, 20 Dec 2026 (UTC). Read as text through a web-fetch tool unless noted. Facts quoted from third-party lookup sites are their claims, not verified.

| # | Time (UTC) | URL | Method | Result |
|---|---|---|---|---|
| H1 | 08:40 | https://web.archive.org/cdx/search/cdx?url=lhohq.info | curl (container and Mac) | Blocked: host not on this session's network allowlist; the Mac shell has no network. |
| H2 | 08:40 | https://crt.sh/?q=lhohq.info&output=json | curl | Blocked (allowlist). |
| H3 | 08:40 | https://dns.google/resolve?name=lhohq.info&type=A | curl | Blocked (allowlist). |
| H4 | 08:40 | https://rdap.org/domain/lhohq.info | curl | Blocked (allowlist). |
| H5 | 08:40 | https://cloudflare-dns.com/dns-query?name=lhohq.info | curl | Blocked (allowlist). |
| H6 | 08:41 | https://web.archive.org/cdx/search/cdx?url=lhohq.info&limit=3 | WebFetch | "SITE_BLOCKED". |
| H7 | 08:41 | https://crt.sh/?q=lhohq.info&output=json | WebFetch | Refused by crt.sh robots.txt. |
| H8 | 08:41 | Search: "lhohq" | WebSearch | Only unrelated results. |
| H9 | 08:41 | Search: "Applied Chaos Dynamics Control Association" | WebSearch | Only academic chaos-control papers; no mention of the site. |
| H10 | 08:42 | Search: "Laughing Horses Orifice" | WebSearch | Unrelated, except starved.neocities.org (not opened). |
| H11 | 08:42 | Search: "America Jones" blogspot conspiracy | WebSearch | Only Alex Jones / InfoWars results; nothing on the persona. |
| H12 | 08:42 | Search: "appliedchaosdynamicscontrolassociation" | WebSearch | Nothing relevant. |
| H13 | 08:42 | Search: "lhohq.info" (extended) | WebSearch | 9 results: WHOIS and site-stat pages, an EverybodyWiki article, a Grokipedia article. |
| H14 | 08:43 | https://en.everybodywiki.com/Laughing_Horse's_Orifice_Headquarters | WebFetch | Wiki article treating LHOHQ as an "internet mystery". See mentions.md. |
| H15 | 08:43 | https://grokipedia.com/page/LHOHQ | WebFetch | AI-written encyclopedia article. See mentions.md. |
| H16 | 08:43 | https://www.whois.com/whois/lhohq.info | WebFetch | Current WHOIS: DreamHost, created 2007-11-11. See dns-whois.md. |
| H17 | 08:43 | https://lhohq.info.ipaddress.com/ | WebFetch | 302 to the next URL. |
| H18 | 08:43 | https://webrate.org/site/lhohq.info/ | WebFetch | Older stat snapshot (2022-2025 data): Fastdomain/Bluehost era. |
| H19 | 08:43 | https://lhohq.info.w3snoop.com/ | WebFetch | Failed (site error). |
| H20 | 08:44 | https://www.ipaddress.com/website/lhohq.info | WebFetch | Current DNS: 69.163.178.14, DreamHost NS, MailChannels MX. |
| H21 | 08:44 | https://www.emailveritas.com/url-checker/lhohq-info | WebFetch | Failed (site error). |
| H22 | 08:44 | Search: LHOHQ laughing horses orifice reddit rabbit hole website | WebSearch | Leads: a Pizzagate Reddit archive thread (Nov 2016), discuss.urlert.com/d/lhohq.info, r/TalesFromTheInternet. Not yet opened. |
| H23 | 08:45 | https://reddit.pizzagate.hackliberty.org/r/pizzagate/5dpgmq.html | WebFetch | Archived r/pizzagate thread "Owner of LHOHQ", 18 Nov 2016. See mentions.md. |
| H24 | 08:45 | https://discuss.urlert.com/d/lhohq.info | WebFetch (stored copy) | Short profile: "chaotic blog", DreamHost-AS, rank #223,813, since Nov 2007. No comments. |
| H25 | 08:45 | https://starved.neocities.org | WebFetch (first 100k chars) | Neocities page that repeats "Laughing Horse's Orifice" boilerplate. Looks like a copy or spin-off of the site's text style. |
| H26 | 08:45 | dns.google lookups for lhohq.info, 8 subdomains and both appliedchaosdynamicscontrolassociation domains | scanner on walt's Mac | Saved as raw/dns-2026-12-20.txt. See dns-whois.md. |
| H27 | 08:45 | https://crt.sh/?q=lhohq.info&output=json | scanner on walt's Mac | 477 certs, raw/crtsh-lhohq.json. New hosts: dirty-francis, moof. |
| H28 | 08:45 | WHOIS lhohq.info | scanner on walt's Mac | Returned only "created: 2001-06-26" (the .info TLD record, not the domain). |
| H29 | 08:45 | https://web.archive.org/cdx/search/cdx (domain and homepages) | scanner (wayback.js) | crawl-data/wayback/cdx-domain.txt (23,152 URLs), raw/cdx-homepages.txt (1,023 homepage captures). |
| H30 | 08:45- | Wayback yearly snapshots (id_ raw copies) | scanner (wayback.js fetch, running) | crawl-data/wayback/content.jsonl; summarised in wayback-by-year.md by build_wayback_notes.py. |
