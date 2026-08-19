# Brahma Surya — portfolio

Static site. Plain HTML + CSS + vanilla JS. No framework, no bundler, no build
step — `index.html` opens correctly by double-clicking it.

```
index.html            markup + hero
styles.css            the whole design system
main.js               rendering, playback governor, filter routing, lightbox
works.js              ← single source of truth for every work item
compress.sh           batch-encode source footage → vid/ + assets/posters/
tools/                dev-only helpers (placeholder media generator)
assets/logo.webp      header mark
assets/posters/*.webp one poster frame per video
fonts/                local fallback display face (see fonts/README.md)
vid/*.mp4             hero reel + compressed work files
```

## Adding a piece

One object in `works.js`. Nothing else is touched — the section, its count, the
filter chip, the grid slot, playback and lightbox navigation all derive from it.

```js
{
  id: "klara-04",
  title: "Klara — Winter Film",
  client: "Klara",
  year: 2026,
  category: "motion-ads",          // must match a CATEGORIES id
  src: "vid/klara-04.mp4",
  poster: "assets/posters/klara-04.webp",
  ratio: "9:16",                   // 16:9 | 9:16 | 1:1 | 4:5
  role: "Direction, edit",
  tools: ["After Effects"],
  featured: true
}
```

Every field except `id`, `title`, `category` and `src` is optional and degrades
gracefully. A category with no items is skipped entirely — no empty section, no
chip. Adding a category is one object in `CATEGORIES`.

## Concept work

`concept: true` puts a piece under the Concept section only. It can never appear
in a client section or a featured slot, it always carries the `Concept` badge on
the tile and in the lightbox, and the section head carries the non-affiliation
line. Concept entries deliberately have **no `client` field**.

## Encoding media

```bash
./compress.sh path/to/source          # tiles: H.264, crf 24, preset slow, max 1280 wide
./compress.sh path/to/source hero     # hero reel: keeps native width
```

Writes `vid/<name>.mp4` (faststart) and `assets/posters/<name>.webp`, which is
exactly what `src` and `poster` should point at. Requires ffmpeg with libx264
and libwebp.

## What is placeholder right now

Everything under `vid/` and `assets/posters/`, plus `assets/logo.webp`, is
generated filler produced by `tools/make-placeholders.py` so the page runs
before real footage exists. The 14 entries in `works.js` are shaped correctly
but their titles, years and credits are invented. Replace all of it.

Also verify before publishing:

- the four hero stat targets in `index.html` (`data-target` on `.stat__value`)
- the two headline lines — they are `white-space: nowrap`, so keep them short
- the Behance / LinkedIn / Fiverr URLs in the footer, which are bare domains

## Video playback

Tiles are `preload="none"` with a poster and never carry an `autoplay`
attribute. One IntersectionObserver (threshold 0.4) plays tiles entering view
and pauses them on exit, and playback is capped at **6 concurrent videos** — the
six nearest the viewport centre win, the rest stay on their poster. Under
`prefers-reduced-motion: reduce` or `navigator.connection.saveData` nothing
autoplays at all; tiles show a poster plus a play affordance and the lightbox
stays the way to watch anything.

## Browser support notes

- `works.js` is a classic script that declares `CATEGORIES` / `WORKS`, not an ES
  module. Module scripts are blocked by CORS on `file://`, and opening the page
  from disk is a requirement. To switch to ESM, prefix both declarations with
  `export`, load `main.js` with `type="module"`, and serve over http.
- Both scripts are `defer`red, so neither blocks the parser.
