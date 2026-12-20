# lhohq.info: cinema section ("video for cinema")

Read 20 Dec 2026 from the crawler's saved HTML (`crawl-data/html/`, fetched 08:33 to 08:41 UTC). No extra requests were made for these pages. Video files were not downloaded or watched.

## Entry points

| Page | What it is |
|---|---|
| `/cinema/` | Not a listing. Title "L.H.O.", one line: **"What Are You Looking For?"** on a background image `pokemeat.jpg`. `noindex,nofollow`. A decoy for anyone guessing the folder. |
| `/cinema/laughing_horses_orifice_headquarters_cinema_video.html` | The real index, titled "video for cinema". Top links: "about" → `/laughing_horses_orifice_corporate_headquarters.html`, "l.h.o.h.q." → `/orifice.html`. Background `telepsychosis_animal.gif`. |

Pages that link into the cinema index: `/index.html`, `/foot_ball_sport_television_weekend.html`, `/busch_foto/cigarete_smoke.html`, `/busch_foto/parapleptic_anomalous_fmri.html`, `/busch_foto/studio_six_rock_concert_poster.html`. The unlisted "phenomenology of modern warfare" page is linked only from `/busch_foto/videogameviolence.html`.

## The films

Each film has a 3-page pattern: a **title page** (still image + "watch" link), a **movie page** (HTML5 `<video>` with .mp4 and .webm, plus an old Flash .swf fallback), and sometimes an **excerpt page** (older QuickTime embed).

| Film | Index says | Title page says | Format | Still | Video files |
|---|---|---|---|---|---|
| the first time space girl on the farm | 9:30, DV, colour, stereo, **2008** | **9:32**, 2008 | DV | `spacegirl_still3_lhohq.jpg` | `lhohq-space-girl.mp4/.webm`, `lhohq-spacegirl.swf` |
| the pond | 5:45, DV, **2007** | 5:45, **2006** | DV | `pond.jpg`, "photo by DM" | `lhohq-the-pond.mp4/.webm`, `lhohq-pond.swf` |
| caelvengula | 6:45, DV, **2006** | 6:45, **2005** | DV | `caelvengula.jpg`, "photo by DM" | `lhohq-caelvengula.mp4/.webm/.swf`; excerpt `caelvengula_excerpt_320_24fps_mono.mp4` |
| goodbye zombie | 18 min, **Super 8**, colour/BW, 2002 | same | Super 8 | `goodbye-zombie-still.png` | `lhohq-goodbye-zombie-web.mp4/.webm/.swf` |
| how to overcome insomnia and sleep deeply | 3:15, DV, 2004 | same | DV | `insomnia.jpg` | `lhohq-insomnia.mp4/.webm/.swf`; excerpt `insomnia_excerpt.320_30fps_mono.mp4` |
| on the phenomenology of modern warfare | **not listed** on the index | no title page | ? | none | `on_the_phenomenology_of_modern_warfare_3ivx.mp4` (3ivx codec, mid-2000s) |

Other details:
- **goodbye zombie** is the only page with a meta description: *"Don't laugh, you are the zombie apocalypse."*
- **phenomenology of modern warfare** has the HTML comment `<!-- from this_is_money.html -->` and its "lhohq" link goes to `/this_is_money.html`, so it was once part of the "this is money" section.
- Credits: the only real credit is **"photo by DM"** linking to `dmitrymyaskovsky.blogspot.com` (on the pond and caelvengula pages). The contact page also shows `orifice/dmitry.jpg`. No director or cast is named anywhere in the section.
- Dates disagree between the index and the film pages for 3 of 5 films (one year earlier on the film page, and 9:30 vs 9:32). This looks like careless copy-editing rather than a code.

## Navigation quirks

- The "lhohq" link on most film pages goes to **`/laughing_horses_orifice_contact.html`** (the "videography" contact page), not the home page. Only space girl and goodbye zombie link "lhohq" to `/index.html`.
- All pages share the stylesheet `../this_is_money/money.css`, black background, yellow `#eeee33` titles, and blink IDs (`blink01` to `blink05`).
- All pages are `index,follow` except the decoy `/cinema/`.

## Build history visible in the HTML

1. QuickTime `<object>` embeds with 320-pixel mono excerpts (mid-2000s).
2. Flash .swf players (Macromedia Flash 5 codebase).
3. HTML5 `<video>` with mp4 and webm added later, with `<!DOCTYPE html>`, while title pages kept HTML 4.01.

So the section was maintained over many years, unlike the generated parts of the site.
