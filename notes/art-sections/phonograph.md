# phonograph.lhohq.info: the "tempest" code and the guestbook

## Home page: https://phonograph.lhohq.info/

- Title "LAUGHING HORSES ORIFICE HEADQUARTERS". Description "LEADING NEUROLINGUSTIC PROGRAMMERS OF POSTHYPNOTIC OPERATING SYSTEMS FOR DISTRIBUTED COMPUTING OVER HUMAN BOTNETS." (same as www).
- Body: a full-screen image `BLM.jpg` linking to `index.php` (the guestbook), over a background `./mainway/leo-wanta.gif`. (Leo Wanta is a figure in financial-conspiracy lore.)
- **Hidden payload:** the image's `alt` attribute is about 13 KB of base64. Decoded, it's a **10,240-byte tar archive** (ustar, owner and group `berke`) holding:
  - `tempest-cpu/cpu.c` (1,402 bytes, dated 18 Aug 1999)
  - `tempest-cpu/run-cpu` (46 bytes, 16 Aug 1999): `./cpu 1000 1000 20000 20000 60 60`

### What the code is

`cpu.c` is **Berke Durak's 1999 "tempest-cpu" proof of concept**. The header comment reads:

> Your CPU makes radio noise ? Use it for hidden data transmissions !
> On *my* system (Pentium 120) the following parameters: 1000 1000 20000 20000 60 60 produce a sweeping tone on FM 87.5 MHz.
> Berke Durak <durakb@crit2.univ-montp2.fr> 18081999

It switches between a memory-writing loop and a `nop` loop. The pattern changes the CPU's electromagnetic emissions so that a nearby FM radio picks up a tone. It's a well-known public demo of TEMPEST-style side channels (the same idea as the later "Tempest for Eliza"). It does nothing harmful: no network access, no file access, and it can't run unless someone compiles it. A copy for reading is in `tempest-cpu.c.txt`. Nothing was compiled or run.

**Why it's there:** "Tempest" ties in with the www folder `/psycho-soft-tempest/`. Hiding a covert-channel program inside an image alt on a page named "phonograph" (a sound device) is in keeping with the site's jokes about hidden signals. Like the cipher on the corporate page, it's something only a source-code reader finds.

## Guestbook: index.php ("LHOHQ Intercompart mental Massaging Center")

- Header "LHOHQ ONLINE WEBHOME", "CLICK HERE" → `addentry.php` ("Send LHOHQ Info": name, homepage, email, comment, plus a "Yes or No?" anti-spam field and a hidden `secretcode` value). Footer comment: *"Powered by the Applied Chaos Dynamics Control Association"*.
- 15 entries per page, newest first, paged with `?start=N`.
- **Size:** about **11,251 entries / 751 pages** (the page at `start=11250` holds the single oldest entry; `start=12000` and `start=15000` are empty).
- **Timeline** (sampled):
  - Oldest: **6 Jun 2008** ("Arnulf", viagra spam). The first page of 2008 to 2009 entries is all spam or nonsense, plus **"Ambient Cognition" (8 Jun 2008)**, the same name as the "Processed by" signature on orifice.lhohq.info, and names like "tristan zarathustra" ("quack, quack. quack.") and "Ernesto Borgniño" (literary nonsense). These may be the author seeding the guestbook.
  - May 2020: huge bot bursts (alphabetical first names a few seconds apart, e.g. pages 598 and 698).
  - Dec 2020 to Jan 2021: visitors start treating the site as a mystery ("what is this place?", "Merry Christmas weirdos"). Repeated YouTube spam.
  - 2026: very active, about 15 entries every 1 to 2 weeks (pages 1 to 14 cover 11 May to 15 Dec 2026). Mostly young internet-mystery visitors: greetings, memes, "is there an end to this site?", "Guys im a horse im lying", a "J. R. 'Bob' Dobbs" entry, plus some offensive posts and one claim that "some guy posted the passport of the owner". That claim was not followed up.
- **Homepage field quirk:** when a poster enters a homepage without `http://`, the guestbook builds a relative link like `phonograph.lhohq.info/Pornhub.com`. These make up most of the 404 URLs the crawler found on this host. Older posts' links go through a `phonograph.lhohq.info` redirect wrapper.
- The guestbook content is from the public, not the site author. Treat it as visitor reaction, not as information about the site.

## Requests made for this file

Pages 1 to 14 came from the crawler's saved copies. Extra pages were read with WebFetch, one at a time: `start=6210`, `6315`, `9000`, `10500`, `11250`, `11235`, `12000`, `15000`. The fetch service rate-limited twice; both retries went through.
