# octagon.lhohq.info: summary and patterns

Files in this folder: [collection.md](collection.md) (all 46 files with summaries) · [chain.md](chain.md) (the next-page chain and other pages) · [url-log.md](url-log.md) (every request) · [index.jsonl](index.jsonl) (one JSON record per file or page).

## What is there

- **/collection/ is a real file dump**, 46 files: 29 PDFs (23 distinct after removing 6 renamed copies) and 17 videos. No dates are shown.
- **About two thirds is UFO/UAP material** that circulates widely in UFO communities: the three Navy videos the Pentagon released in 2020 (FLIR, GIMBAL, GOFAST), Aguadilla 2013, Belgium 1990, Chile 2014, Nellis 1995; the 2022 House UAP hearing; NARCAP pilot-safety reports; the Knuth et al. Entropy paper; MUFON material; an FBI 1949 memo; the Iran 1976 case; French COMETA; a New Zealand file.
- **A second cluster is "electrogravity" and the Navy's Pais patents**: both Salvatore Pais patents (inertial mass reduction, gravitational-wave generator), FOIA releases about them, a Biefeld-Brown wind-tunnel paper, an ion-lifter video and Project Winterhaven (T. Townsend Brown). The collector seems interested in the idea that the military has field-propulsion tech.
- **A third cluster is "mind control" via radio waves**: two Allan Frey papers (nerves emitting IR, 1968; low-power modulated RF and the nervous system, 1970), an MKULTRA document, Deming's "The Hum" (which blames Navy TACAMO transmitters), and Bearden's 1979 "psychotronic" UFO paper. The real papers are mainstream science; the "mind-control" labels are the site's framing.

## Patterns

1. **Filenames carry the editorial framing.** A neutral paper becomes `mind-control-low-power-rf.pdf` or `anthropocentric-sovereignty.pdf`; the Brookings NASA proposal becomes `...alien-culture-study...`. Each file is filed under a prefix (`us-`, `ufo-`, `exotic-aircraft-`, `mind-control-`).
2. **Duplicates under two prefixes.** Six PDFs exist as both `us-navy-...`/`ufo-us-navy-...` (one with the typo "pantent"), `exotic-aircraft-...`/`ufo-...`, and two Aguadilla names. It looks like the collection was re-sorted at some point and old copies left behind.
3. **The octagon pages form one endless chain.** Each page links to exactly one next page. The hand-made front section runs / → 1991-vg → gamma-ray-bursts → stephenville → von Braun, then drops into numbered /collection/NNNNN pages, which keep going (10 followed here, no end).
4. **Numbered pages wrap real documents.** Each /collection/NNNNN page shows page images of a genuine-looking document (LA Times, CIA website, Wikipedia, Microsoft law-enforcement handbook, National Archives of Australia UFO file, bank research notes) with OCR text hidden in the meta description. Topics swing between surveillance, intelligence scandals (Iran-Contra, Rex 84), banking collapse and UFOs, the same themes as the rest of lhohq.info.
5. **Numbers are stable but the entry point moved.** /collection/24497 returned the same page and next link on two fetches, so a number maps to a fixed page. But the von Braun page now leads to /collection/23883 where an older cached copy led to 24497, so the chain has been rewired over time.
6. **Shared numbers with the spam maze.** The www /secret-corporate-documents/ spam pages link into /collection/NNNNN with matching numbers (see visit-log.md), so these document pages are also the endpoints of the crawler trap. The crawler marks /collection/ as a catch-all trap directory (made-up paths return a page).
7. **Catch-all elsewhere too.** Any unknown octagon path returns "Conquering the Drawbacks of Democracy by Philip Atkinson"; typo variants of real page names all return that page.
8. **Leaked contact lists.** Three octagon pages (exploit-nomophobia, justin-bieber, francais_institut_octroyer) carry long dumps of names, emails, phone numbers and some home addresses of journalists, officials and public figures, under a jury-nullification blurb. I did not copy any of it into these notes.
9. **Noise pages.** /adl/ and /omail/ pages are hundreds of KB of repeated characters (I and backslash; H, L and O). They might encode something, but nothing obvious.

## Gaps

- 6 PDF files (5 distinct) are scans without text (MKULTRA 119, COMETA part 2, Navy FOIA patent docs and its twin, Project Winterhaven, Wilson memo), and the 83 MB New Zealand file could not be fetched. They need downloading and OCR, for example with `ocrmypdf` run from the Mac, which can reach the site.
- File dates are unknown: the listing hides them and HEAD requests were blocked here. The Mac scanner can get `Last-Modified` headers.
- Video contents are described from filenames only.
