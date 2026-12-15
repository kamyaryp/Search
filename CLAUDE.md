# Search prototype (Digikala Jet) — notes for Claude Code

A clickable, high-fidelity **front-end prototype** of Digikala Jet's search (idle → typing → results), built for
design reviews. One self-contained page, `index.html`, served by GitHub Pages from this repo (`kamyaryp/Search`).
Persian, RTL, a 390 × 844 phone frame scaled to the window. The owner (Kamyar, product designer) reviews it in the
browser and gives visual / motion feedback, often with annotated screenshots.

## Layout
```
index.html              BUILT output (GitHub Pages serves it) — never edit by hand; rebuild
src/page.html           markup template ({{CSS}} {{PREV}} {{CATS}} {{SCRIPTS}})
src/page.css            all styles (font url(fonts/Digikala.woff2) is inlined at build)
src/app.js              all behaviour (one IIFE): typing, keyboard, results, tabs, counter, end card, bot, options
src/orb.js              the "Jetyar" WebGL orb engine (from kamyaryp/JT) + 2 small patches (lookX / setLook)
src/icons.json          window.ICONS (inline SVG strings)
src/fonts, src/assets   Digikala.woff2, css-var images (hl-tile, wave-tile, hl-fill)
data/data.json          window.DATA — production products, shops, queries, aisles, autocomplete
data/imgs.json          window.IMGS — inline thumbnails (product 64px / logo 104px webp data URIs)
data/idle.json          idle page: previous purchases + best-selling categories (photos inline)
tools/build.py          src + data → index.html   (`--check` compares with the committed index.html)
tools/process.py        production capture data/raw.json → data/*.json
tools/capture/          how to recapture production data in Chrome (collect.js + README)
tools/test/smoke.mjs    Playwright smoke test of the main flows (screenshots → tools/test/out/)
tools/split.py          one-off that recreated src/ + data/ from index.html (sources were lost once; keep for reference)
docs/spec.md            THE spec — behaviour, measurements, motion values, decisions; read before changing things
docs/reference/3-search-assistant.html   owner's prototype: source of truth for the assistant hand-off motion
```

## Commands
```
python3 tools/build.py              # rebuild index.html after any change in src/ or data/
python3 tools/build.py --check      # is index.html in sync with src + data?
npm test                            # smoke test (first: npm i && npx playwright install chromium)
cp ~/Downloads/jet-search-raw.json data/raw.json && python3 tools/process.py && python3 tools/build.py   # re-process the last capture
```
Always rebuild and run the smoke test before handing back. Open `index.html` in a browser to look at it; the
product photos load from Digikala's CDN (dkstatics-public.digikala.com) over the inline thumbnails.

## Working with the owner
- He commits and pushes from **GitHub Desktop**. Don't commit or push unless he asks.
- Feedback arrives as short lines or annotated screenshots; when a sketch marks paths/areas with ✗, those are the
  REJECTED options — do the un-crossed one. When unsure what a sketch means, ask (one short question) rather than guess.
- After a change: say what changed in plain words, and what you verified. Update `docs/spec.md` (version bump +
  the user's words) when behaviour changes; the same spec lives in his claude.ai project «Presentation»
  (`claude/search-suggestions-spec.md`) — mention if it should be updated there too.
- Copy in the UI is Persian; placeholder copy you write must be marked as such in the spec.

## Hard-won rules (don't repeat old mistakes)
- **Motion = composited only.** Animate transform / opacity on promoted layers. No transitions of custom properties,
  no animating `backdrop-filter` blur radius, no `filter: drop-shadow` on big animating things, no rAF inline
  transforms on unpromoted elements. A half-transparent backdrop-blur layer shows sharp content through it — fade the
  glass late (after its edge is hidden) instead.
- **The assistant bot moves between places by the reference hand-off** (tuck away → the same bot rises in the new
  place → its bubble after it lands). Never a flight/arc between places — 6 flight versions were rejected.
  There is only ONE orb on screen: its host element is moved in the DOM (keeps the WebGL context); scale it, don't
  resize it (a resize clears the canvas for a frame).
- A dialog/bubble never shows without its bot in place; it appears after the bot has landed.
- The bot looks straight ahead; it glances right now and then (`setLook`). It doesn't follow the pointer.
- Keep the Figma measurements (spec has them). Design-system parts (Counter, ProductCard, chips, type styles
  `--type-*`) follow the Figma file / storybook, not invention.
- Data comes from **production** (digikalajet.com), captured in the owner's Chrome — never invent products, prices
  or shops. Capture details and pitfalls: `tools/capture/README.md`.

## Sources
- Figma (UI since v7.0): file `FdJLs8M8DTim1XDzoFtePV` («Search»), section 4267:1721 — Discovery 4268:1737,
  Keyboard Open 4268:1753, Autocomplete 4268:1868, Results/All 4268:2012, Results/Supermarket 4268:2047,
  Vendor Matches 4268:2081, No Results 4268:2139. Assets exported to `src/assets/figma/`.
- Older Figma: file `Nq6IgbOViLtD5J3IT4MEEF` («Kamyar») — idle 657:914, typing 686:4525, results 693:5729,
  search-assistant 541:5696 (still the source for the assistant bot). The Figma MCP (desktop) is set up on this Mac.
- Design system storybook «jet-redesign-v7» (alamut) — Counter / ProductCard motion tokens.
- Orb engine & motion language: `kamyaryp/JT` (presentation teaser).

## Open items
- Owner hasn't answered: grey overlay on white carousels — grey card backgrounds, or a lighter even grey over the section?
- The floating bot's lines are placeholder copy (by Claude) — real copy pending.
