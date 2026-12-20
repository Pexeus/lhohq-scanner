# lhohq.info hand-made sections: summary

Scope: the cinema section, /orifice, /container, the "videography" contact page, the parody corporate pages, orifice.lhohq.info, and phonograph.lhohq.info. The generated /secret-corporate-documents/ maze was skipped on purpose. 20 Dec 2026.

## Files in this folder

| File | What's in it |
|---|---|
| `cinema.md` | The 6 films (2002 to 2008), formats, credits, date mismatches, how the pages link |
| `corporate-and-videography.md` | "about" page, corporate template, videography/contact page, orifice.lhohq.info, the decoded cipher block |
| `orifice-and-container.md` | Every /orifice and /container page, the "13" image hub, where the text comes from |
| `phonograph.md` | The hidden tempest C code, guestbook size and timeline |
| `pages.jsonl` | One line per page (65 pages): title, meta, headings, links, comments, hidden elements, alts, media, text excerpt, guestbook counts |
| `links.tsv` | Every link between these pages (from, to, anchor or alt text) |
| `tempest-cpu.c.txt` | The C file decoded from phonograph's image alt (for reading only) |
| `cipher-decoder.py` | Key for the substitution cipher on the "about" page |

## Method

Most pages were read from the crawler's saved raw HTML (`crawl-data/html/*.html.gz`), so this pass added almost no load on the site. 8 extra guestbook pages were fetched one at a time with WebFetch. No video, image or archive was downloaded, except the tar that was already inside the HTML.

## Patterns

1. **It's a long-running art project, not a conspiracy site.** The "about" page tags itself `webart`, uses the heading **LHOOQ** (Duchamp's *L.H.O.O.Q.*; "L.H.O.H.Q." reads as a play on it), and links to a real body of experimental films (Super 8 and DV, 2002 to 2008). The conspiracy material works as found-text collage around that core.
2. **Hidden layers for people who read the source.** The best material is never shown on screen:
   - an 8 KB **substitution-cipher block** in the `<head>` of the "about" page (decodes to a circulated conspiracy screed);
   - a **base64 tar of a 1999 TEMPEST radio-emission demo** in an image `alt` on phonograph;
   - **SubGenius/Theosophy riffs** ("BOB", "Slack") in an HTML comment on orifice.lhohq.info;
   - whole essays in **meta descriptions** (jury nullification, Philip Atkinson's "Conquering the Drawbacks of Democracy", a Nazi-ET paper on this_is_money) and in **image alts** (9/11 put options, "thin red cord" essay).
3. **A recurring cast of personas**, all pseudonyms: Applied Chaos Dynamics Control Association (ACDCA), "Bentley Ptythylhlyl" (editor), "Ambient Cognition" (processor, also a 2008 guestbook poster), the crew komendat sczricztzsky / Kaerl C. Kalving / Lulabell Petunia, "America Jones" (a fake third-party candidate). The only credit that looks real is **"photo by DM"** → dmitrymyaskovsky.blogspot.com.
4. **Mock bureaucracy.** Document numbers ("ACDCA Document #M-NPJ-21L-4A4-APN-BW-XXX, Summer 2007, Denotes Reserved Bits"), a "corporate template", a "videography for weddings, batmitzvas and funereal intoxications" business card, "Intercompart mental Massaging Center".
5. **Titles and alt text carry the meaning; bodies are filler.** Keyword-soup titles (nascar, bush, satan, mason, pepsi, friends, owl, 13, 777) over machine-mixed public texts (*Philip Dru: Administrator*, HTTP/1.1 spec, Java docs, wsws.org, SEC filings, Army handbook). Several pages are saved copies of other sites with the originals' HTML comments left in.
6. **Navigation as a maze.** `/cinema/` says "What Are You Looking For?"; the real index sits at a long filename. Film pages send "lhohq" to the contact page. `/orifice/13.html` is an image grid that fans out into chains of 1 to 4 links. One film (phenomenology of modern warfare) is reachable only from a single /busch_foto/ page.
7. **Dating.** Core build 2002 to 2008 (films, Copyright 1998-2006, a 26 Jan 2007 Mac log dump, Summer 2007 stamp, guestbook opened Jun 2008). Edits continued into the 2010s (TARP 2009, Walker recall 2012, XKeyscore 2013, HTML5 video players). Guestbook still live and busy in Dec 2026 (about 11,250 entries).
8. **Repeated numbers and motifs:** 13, 777, owls and Bohemian Grove, NASCAR, *Friends* / Jennifer Aniston, Bush family, mind control and "telepsychosis", beer.
9. **Caution on content:** several pages (and the cipher block) repeat unverified criminal accusations about real, named people. These notes describe that such material exists but don't repeat the names or addresses.

## Open threads

- Watch the films (mp4 URLs are in `cinema.md`) to confirm credits; the HTML names no director.
- Check whether `dmitrymyaskovsky.blogspot.com` mentions lhohq or the films.
- `symbology.lhohq.info` links to all three corporate pages; it's likely another hand-made hub and worth its own pass.
- The guestbook has about 750 pages; only 22 were read.
