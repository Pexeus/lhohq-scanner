# octagon /collection/: OCR of the image-only PDFs

Downloaded from octagon.lhohq.info/collection/ on 20 Dec 2026, one request every 10 s. Text recognized with macOS Vision (`swift tools/ocr.swift in.pdf out.txt`). The full text for each file is in `notes/octagon/ocr/<name>.txt`, with one `===== page N =====` marker per page. OCR errors remain (for example "huran" for "human"). The PDFs themselves are in `crawl-data/octagon-pdfs/` and are kept out of git because of their size.

Summaries cover the opening pages only and are my reading of the OCR, not a full review.

| File | Pages | What the OCR shows |
|---|---|---|
| cia-mind-control-MKUltra_119.pdf | 1–2 | CIA memorandum for the record, "MKULTRA, Subproject 119" (1960). It funds a critical literature review on "recording, analysis and interpretation of bio-electric signals from the human organism, and activation of human behavior by remote means". This confirms what the earlier filename-only guess said. |
| france-gepan-…cometa_part2_pdf.pdf | ~60 | English translation of the French COMETA report "UFOs and Defence" (1999), Part 2, chapter 6 on. It covers how French UFO research was organized: CNES set up GEPAN in 1977, which became SEPRA in 1988, plus the study methods. |
| new-zealand-ufo-diplomatic-report-2004.pdf (83 MB) | 109 | New Zealand Ministry of Foreign Affairs file 3/58/13, "Political – Outer Space – Unidentified Flying Objects, Part I", from the NZ Mission to the UN in New York. It was declassified for public access in July 2004. It opens with a Dec 1982 cable titled "Galactic spacecraft: suppression of information", forwarding a letter about US administrations suppressing information on such craft. |
| us-dod-project-winterhaven.pdf | 66 | "Project Winterhaven: A Proposal for Joint Services Research and Development Contract" by the Townsend Brown Foundation, Washington DC. Thomas Townsend Brown's 1950s electrogravitics (Biefeld–Brown effect) proposal, with his CV. |
| us-navy-patent-docs-…Patent+documents_Redacted.pdf | 59 | FOIA release (case 2020-004558) of Navy (NAWCAD, Patuxent River) internal papers on patent 10,144,532, "Craft using an inertial mass reduction device" (the Salvatore Pais patent). It includes the inventor-award letter, with names redacted under (b)(6). It's a duplicate of the `ufo-us-navy-pantent-docs…` file. |
| us-wilson-memo.pdf | 15 | Typed "EWD notes 10/16/02": Eric W. Davis's account of a meeting with "Adm. Wilson" at an EG&G building in Las Vegas. It covers crashed/retrieved UFO craft and an "MJ-12 like" group. This is the document widely circulated since 2019 as the "Wilson–Davis memo"; its authenticity is disputed. |

## File dates (HEAD requests)

All 46 files in /collection/ have the same Last-Modified day, **8 Feb 2024, 16:36 UTC**, within about 2 seconds of each other (see `collection-dates.md`). That points to a bulk upload or server restore, not files added one by one. Static pages on www.lhohq.info have the same date: 25 of the 28 live pages that send Last-Modified show 2024-02-08 (for example /bob.html at 16:16:14). So the whole hosting account was most likely restored or migrated that day, and the real upload dates aren't recoverable from the server.
