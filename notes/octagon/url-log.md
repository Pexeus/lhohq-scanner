# octagon URL log (this thread)

Every URL this thread requested, 20 Dec 2026 (UTC). Pages the local crawler had already saved were read from `crawl-data/` instead of being fetched again (see chain.md, source "crawler").

Method notes: direct `curl` from the cloud session got the robots.txt once, then every TLS handshake to octagon.lhohq.info was reset, so everything else went through WebFetch (one page at a time, roughly 10 s or more apart). WebFetch sometimes serves a stored copy; those are marked.

| # | Time | URL | Method | Result |
|---|---|---|---|---|
| 1 | 08:41 | https://octagon.lhohq.info/robots.txt | curl | 200. Crawl-delay 10; disallows /admin/ /includes/ /config/ /logs/ /backup/ /.env /wp-admin/ /wp-includes/ |
| 2 | 08:41-08:43 | https://octagon.lhohq.info/collection/the-hum.pdf (and robots.txt again) | curl x5 | TLS reset (exit 35) every time |
| 3 | 08:43 | https://octagon.lhohq.info/collection/the-hum.pdf | WebFetch | Read (Deming 2004) |
| 4 | 08:43 | .../collection/anthropocentric-sovereignty.pdf | WebFetch | Read |
| 5 | 08:43 | .../collection/biomagnetism-nerves.pdf | WebFetch | Read |
| 6 | 08:44 | .../collection/cia-mind-control-MKUltra_119.pdf | WebFetch | No text layer (scanned) |
| 7 | 08:44 | .../collection/exotic-aircraft-biefield-brown-ieee-2020-08991554.pdf | WebFetch | Read |
| 8 | 08:44 | .../collection/flight-characteristics-entropy-21-00939-v2.pdf | WebFetch | Read |
| 9 | 08:44 | .../collection/france-gepan-20130308204038cometa_part2_pdf.pdf | WebFetch (stored copy, 16 Nov 2026) | No text layer |
| 10 | 08:45 | .../collection/mind-control-low-power-rf.pdf | WebFetch | Read (OCR text) |
| 11 | 08:45 | .../collection/spherical-unidentified-anomalous-phenomena.pdf | WebFetch | Read |
| 12 | 08:45 | .../collection/ufo-quantum-mind.pdf | WebFetch (stored copy, 16 Dec 2026) | Read |
| 13 | 08:45 | .../collection/us-navy-patent-US10144532.pdf | WebFetch | Read |
| 14 | 08:46 | .../collection/us-navy-patent-US10322827.pdf | WebFetch | Read |
| 15 | 08:46 | .../collection/us-navy-patent-docs-message-editor_1603154042140-2020-004558+Patent+documents_Redacted.pdf | WebFetch | No text layer |
| 16 | 08:46 | .../collection/us-fbi-1949-VitalInstallationsMemo.pdf | curl | TLS reset |
| 17 | 08:47 | .../collection/us-navy-patent-emails-message-editor_1608150427314-2020-010057+FINAL+VERSION+Email.pdf | WebFetch | Read |
| 18 | 08:47 | .../collection/us-aerial-safety-report-20130419005320narcap_ir_4_dweinstein_new_3_21_12_pdf.pdf | WebFetch | Read |
| 19 | 08:47 | .../collection/us-congress-ufo-2022.pdf | WebFetch (stored copy, 30 Sep 2026) | Read |
| 20 | 08:47 | .../collection/us-dod-project-winterhaven.pdf | WebFetch | No text layer |
| 21 | 08:48 | .../collection/us-fbi-1949-VitalInstallationsMemo.pdf | WebFetch | Read (garbled OCR) |
| 22 | 08:48 | .../collection/us-nasa-brookings-alien-culture-study-summary-1960.pdf | WebFetch x2 | Read first 100k of 114k chars |
| 23 | 08:48 | .../collection/us-wilson-memo.pdf | WebFetch | No text layer |
| 24 | 08:49 | .../collection/us_gov_iran_1978-case.pdf | WebFetch | Read |
| 25 | 08:49 | .../collection/aguadilla-2013-puerto-rico-detailed-analysis.pdf | WebFetch | Read first 100k of 120k chars |
| 26 | 08:49 | .../collection/new-zealand-ufo-diplomatic-report-2004.pdf | WebFetch | Failed (83 MB) |
| 27 | 08:49 | .../collection/ufo-Aguadilla-2013.pdf | WebFetch | Same text as #25: duplicate confirmed |
| 28 | 08:50 | .../collection/24497 | WebFetch | Same page and same next link (23744) as the crawler saw: numbers are stable |
| 29 | 08:50 | .../werner-von-braun-space-conquest-presentation | WebFetch | Rate-limited by the fetch service; used crawler copy |
| 30 | 08:50 | .../collection/23883 | WebFetch | CIA OSINT article, next 10566 |
| 31 | 08:51 | .../collection/10566 | WebFetch | "Copyright Abuse", next 59416 |
| 32 | 08:51 | .../collection/59416 | WebFetch | Barry Seal (Wikipedia), next 23241 |
| 33 | 08:52 | .../collection/23241 | WebFetch | "US Courts Habeas", next 55507 |
| 34 | 08:52 | .../collection/55507 | WebFetch | Rex 84 (Wikipedia), next 25097 |
| 35 | 08:53 | .../collection/25097 | WebFetch | National Archives of Australia UFO file, 59 images, next 47511 |
| 36 | 08:53 | .../collection/47511 | WebFetch | Crescenzi "End of QEII", next 34553 |

Videos (17) were not downloaded; their names and sizes come from the directory listing. The 4 duplicate files listed only "by size" were not opened.

Resume points (not yet fetched): /collection/34553 (main chain), /collection/42817, /58237, /50405, /38566, /2343, /46324.
