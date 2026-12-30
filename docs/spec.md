# Search · Suggestions — spec (v7.6)

Mirror of the claude.ai project doc `claude/search-suggestions-spec.md` (project «Presentation»), adapted to this
repo's layout. Keep both in sync when behaviour changes (bump the version, say what the user asked for).

One self-contained page, `index.html` (≈11 MB with the production data), built by `tools/build.py` from `src/`
(`page.html` template, `page.css`, `app.js`, `orb.js`, `icons.json`, `fonts/`, `assets/`) and `data/`
(`data.json`, `imgs.json`, `idle.json` — made by `tools/process.py` from a production capture).

**v7.0 (user: "the repo's UI is old" — use the Figma file «Search» for the UI, digikalajet.com for content):** the UI
follows file `FdJLs8M8DTim1XDzoFtePV` («Search»), section 4267:1721 — Discovery 4268:1737, Keyboard Open 4268:1753,
Autocomplete 4268:1868, Results/All 4268:2012, Results/Supermarket 4268:2047, All with Vendor Matches 4268:2081,
No Results 4268:2139. Its assets are in `src/assets/figma/` (icons as svg → `ICONS.fig` / `{{ICON:name}}` in the
template; aisle pictures 168px webp; the empty-cart picture). Where v7.0 differs, it wins over the older sections below:
- **Search row:** a separate 52px round back button (arrow-right, #f5f5f5, 1px #d6d6d6) left of the field, gap 12;
  the field holds the magnifier (`#go`: submits, or opens typing when empty), the query, and mic ⇄ ✕ (x-circle-fill #999).
- **Discovery:** recent chips (no clock icon) → «خریدهای قبلی» → **AisleGrid**: 3 columns, gap 8, 114px tiles,
  radius 24, #f5f5f5 + 1px #efeeeb, 56px Figma picture, 11/16 label (two lines). The 16 production supermarket shelves,
  each with the closest Figma aisle picture (`tools/build.py` AISLES; خشکبار… → آجیل, فندک… → دخانیات). Tap → results of that shelf.
- **Autocomplete:** a row of query chips (history matches, production autocomplete keywords, catalog; ≤ 8), then up to
  4 product rows (44px photo radius 12, title, «قفسه {aisle}»), a divider, up to 2 vendor rows (42px logo radius 12, or
  the storefront glyph). No history rows with ✕ any more. Shops: production autocomplete's, else shops whose name has the query.
- **Results:** «همه» is selected by default. VendorRow head: 48px logo radius 12, name Bold 15, meta 11px black —
  ★ rating · «N دقیقه» · «ارسال X ت» / «ارسال رایگان» with 2px #bdbdbd dots (production values; missing ones are skipped).
- **Vendor matches:** a query that matches shop names shows a terra band of 260px vendor cards (logo 44, name 13 bold,
  same meta) above the carousels, in «همه» only; a card searches that shop. A shop-name query with no product of that
  name (e.g. «سوپرمارکت») shows those shops' captured products.
- **No Results:** centred empty-cart picture (87px) + «کالایی پیدا نشد. با نام دیگری جست‌وجو کنید.» (15/24 #525252);
  no tabs, no end card.
- **Aisle chips** under the tabs aren't in the new file: hidden by default, back with Options › Aisle chips.
- **v7.1 (user: "wave bug", "thumbnails should be on the right", review the UI again, add a favicon and the title
  «Search» like kamyaryp.github.io/address):** suggestion rows and vendor cards put the picture / logo first, on the
  right (RTL). When the last carousel is terra, the end card continues its ground with no scallops in between (two terra
  grounds with white scallops read as a broken seam). The Figma frames don't agree on waves (Results/All flat,
  Results/Supermarket wavy bottom), so the Wave patterns option stays on. Tab title «Search»; favicon + touch icons =
  the address prototype's Jet smile (`src/assets/icon/`).

Older Figma states (file `Nq6IgbOViLtD5J3IT4MEEF`, «Kamyar»), kept for what v7.0 doesn't cover:
- idle: **657:914** ("search - suggestions - compact history chips & categories", 390 × 844);
- typing: **686:4525** ("Search / Focused / Empty query", the query «پنیر» with the Persian iOS keyboard);
- results: **693:5729** (the query «پنیر ورقه‌ای کاله»: activity-type tabs, aisle chips, one carousel per shop).

**Reference prototype for assistant hand-offs:** `docs/reference/3-search-assistant.html` («Search · Assistant | Kamyar»,
Figma 541:5696 — header assistant ↔ inline assistant at the page's end). Its hand-off choreography (tuck away → rise
in the new place → bubble after) and its springs (`birth` .42/.74, `pop` .46/.7, `go()` from the live computed values)
are the source of truth for the bot moving between places. Don't invent flights.

**Testing motion:** headless screenshots are too slow to catch frames; pause everything and seek instead —
`document.getAnimations().forEach(a => { a.pause(); a.currentTime = t })` — and read computed styles / screenshot per t.
For timer-driven sequences, log computed transform / opacity at intervals. WebGL (the orb) renders headless with
`--use-gl=swiftshader --enable-unsafe-swiftshader`. `tools/test/smoke.mjs` covers the main flows;
`tools/test/shots.mjs` saves the seven Figma states at 390 × 844 (`tools/test/out/fig-*.png`) to compare with the file.

**Performance rule (v6.7, user: "laggy"):** animate only transform / opacity on promoted layers (`will-change`);
no transitions of custom properties or blur radii, no `filter: drop-shadow` on large animating bubbles (use box-shadow).

## Frame
The Figma frame laid out at 390 × 844 and scaled (`--s = 0.92593 × window height / 844`), 40px corners on screen,
backdrop #dad7d3. ≤ 600px: full screen, unscaled; status bar hidden ≤ 430px (`--hdr` 116 → 76).

## Prototype options (v6.5) — panel at the top right of the window
`aside.opts`, outside the phone: white 86 % + blur 20, radius 18, 212 wide, LTR system font 13/20; header «Options»
(collapses the list); iOS-style switches (34 × 20, black when on). On ≤ 600px it sits at the bottom right instead and
starts collapsed. Choices persist in `localStorage['search-opts']` (try/catch).
1. **Wave patterns** (default on) — off: `.no-waves` hides the terra sections' white scallops (and the end card's).
2. **Shop logos** (default on) — off: `.no-logos` hides `.store-ava`; title and meta move to the right edge.
3. **Fixed tabs** (default **on** since v7.6, user's choice) — on: the tab bar never hides on scroll; off: it hides on the way down.
4. **Assistant bot** (default off) — see «Floating assistant bot».

## Floating assistant bot (option; v6.5 → v6.12)
- `.fbot`, bottom left of the phone at 32 / 32, **ball 64** (host 106.67; `will-change: transform`), orb engine / red
  skin, `direction: ltr`. Pops in (spring .42 / .62). Hidden (fade + 12px) while the keyboard is up.
- **Bubble:** to the bot's right, bottom-aligned (4px up), grows / folds from its bottom-left (`transform-origin: -8px 100%`);
  white, radius 16 16 16 4, 10 × 16 tail, p 10 14, **Base/Small 13/20**, max 216 wide; shadow
  `0 0 0 .5px rgba(0,0,0,.06), 0 2px 4px rgba(0,0,0,.06), 0 8px 20px rgba(0,0,0,.14)`. The whole bubble links to
  **https://www.digikalajet.com/jet-it/**; «جستجوی هوشمند» in it is Bold + #ED1944.
- **It suggests the smart search, adapted to the results and the user's behaviour:** results (too few shops / many
  activity types / general / 2+ searches / basket not empty), idle (shopping list / last history term / 2+ searches),
  behaviour moments once per search (item added 1.6 s, 3+ tab/aisle changes 1.2 s, scrolled past 55 % with nothing added
  0.8 s); otherwise every 11–16 s; quiet while the end card is > 15 % in view. Placeholder copy written by Claude.
- Motion: talking while the bubble pops out of its tail (spring .46 / .7, scale .2 → 1), words 45 ms apart, then the
  line's mood; folds after ~3.6 s (0.18 s). Tap on the bot = next line.
- **Hand-off to the end card (v6.12 — the reference prototype; no flight):** card starts empty; (1) floating bubble folds
  0.18 s, (2) floating bot tucks (`scale .3, +6px, 0`, ease-in 0.24 s from 90 ms), (3) at 260 ms the SAME bot (canvas
  moved into `.nf-bot`, `.in-card` scale 1.125) rises on the birth spring, (4) +170 ms the card's bubble unfolds (pop
  spring), words, button; happy → talking → neutral. Back = mirrored. When: card bot AND bubble fully on screen (layout
  positions) → to the card; card bot spot off the bottom → back. `go()` animates from live values; springs as CSS
  `linear()`. One orb only (`.bot-on .nf-host { display: none }`).
- **Gaze:** `followPointer: false`, `lookX: 0`; every 5–9 s `setLook(.6)` for 1.1–1.8 s.

## Type styles (Figma text styles of 693:5729, as CSS vars in `:root`)
`--type-base-medium` Medium 15/28 · `--type-base-small` Medium 13/20 · `--type-prominent-small` Bold 15/24 ·
`--type-prominent-xsmall` Bold 13/20 · `--type-subtle-small` Regular 13/20.

## Header — floating, with a scroll-edge glass
- Header (status bar + search row, `--hdr` = 116) floats; every page scrolls underneath and is padded by `--hdr`.
- **Top fade (v7.2, user: "a bit more fade at the top so the search input reads better on scroll"):** `.topfade`,
  height `--hdr` + 36: solid white down to the field's bottom edge (`--hdr` − 12), then an eased fall-off to 0.
- **Scroll-edge glass:** white 90 % + blur 24, fades in once content passes under. Typing: `.topglass`. Idle: none.
  Results: the tab bar's `::before` (top at −`--hdr`), solid white since v7.5 (see «Tab bar ground»).
- **Search Input**: 52 tall pill, 1px #D6D6D6, inner light, fill #F5F5F5 80 % + blur 5, no shadows. Placeholder
  «جستجوی» + ticker; placeholder disappears at once when text lands.

## Idle page (657:914) — production since v6.13
- **Content** (657:925): pt `--hdr` + 24, pb24, gap 24: recent chips, «خریدهای قبلی» rail of 86px thumbnails,
  «دسته‌بندی‌های پرفروش» two rows of five 64px cards.
- **«خریدهای قبلی»:** 14 real products — the first in-stock production hit for شیر کم‌چرب, نان تست, تخم مرغ, ماست, پنیر,
  برنج, روغن, چای, تن‌ماهی, سس کچاپ, دستمال کاغذی, آب معدنی, شیرکاکائو, پفک (200px webp inlined); a tap searches that staple.
- **«دسته‌بندی‌های پرفروش»:** the production supermarket shelves with their own images (144px inline): لبنیات و بستنی,
  تنقلات, نوشیدنی, خواربار و نان, پروتئین و تخم‌مرغ / میوه و سبزیجات تازه, صبحانه, چاشنی و افزودنی, شوینده و دستمال,
  آرایشی و بهداشتی. A tap searches the shelf name → results = every captured product in that aisle.
- **Thumbnail** (`hasBackground=True`, 265:10798): white, 1px #D6D6D6, vignette, inner light.

## Typing state (686:4525)
- Field: custom 2 × 20 brand-red caret.
- **Suggestion list** (686:5481): rows px16, gap 12, Medium 15/28: history (max 2), dividers, suggestions (max 4),
  stores (max 2 — row class `shop`). FLIP-animated rows.
- **Production autocomplete (v6.13):** `DATA.ac[normalized prefix] = [keywords, shop indexes]` from `/v2/autocomplete/`
  for every prefix of the 181 captured queries (766 prefixes). `acFor(q)`: the longest captured prefix of what's typed;
  exact → its keywords and shops as production returned them; shorter → keywords filtered to what's typed, shops filtered
  by name. Nothing → the local catalog (captured queries + autocomplete keywords) and the production shop names.
  A shop row searches that shop → results = its captured products.
- Keyboard predictions use the same production vocabulary.
- **iOS Alphabetic Keyboard / Persian** (686:4611); the prediction bar only after 2 letters; tapping outside drops it.

## Search → results transition (v6.4)
Reading-order build-in on the presentation's springs: previous page dissolves 0.14 s, results fade 0.18 s; tabs drop in
22 ms apart, active bar grows; aisle chips rise 28 ms apart; on-screen carousels rise 36px (spring .65 / .82) 80 ms
apart, logo pops, first 4 cards follow 35 ms apart. Filter change: shorter rise.

## Results page (693:5729)
- Tabs pinned and always visible (Fixed tabs, default). With the option off they hide on scroll down (scroll-linked, compositor-only), come
  back after 16px up (0.46 s glide). Rejected before: folding into the field, a fixed timed
  slide ("dumb"), early opacity fade ("too fast", showed content through), `@property` + blur-radius transitions ("laggy").
- **Tab bar ground (v7.5, user: "while scrolling, the content behind is visible for a moment"):** `.tabbar::before` is solid white,
  always there, behind the header and the tabs; it only moves with the bar and never fades. The glass it replaces (white 90 % +
  blur 24, fading in / out) showed the products through the tabs until its fade had finished. Don't bring a fading ground back.
- Tabs: «همه» + activity types by hit count; labels = digikalajet home names (`tools/process.py` LABELS).
- **Child chips = that activity type's aisles.** Supermarket / all_mart: the product's leaf category mapped to its shop
  **shelf** through the production shelves' leaf titles; other types: the leaf category itself.
- **One carousel per shop**, alternating white / terra sections (scallops = Wave patterns option).
  **Open question to the user:** grey overlay on the white carousels (grey card backgrounds vs a lighter even grey over the section).
- **Sharper images (v6.13):** inline thumbnail at once (products 64px webp, logos 104px), then the production CDN image
  on top — products `h_400,w_400/format,webp/quality,q_80`, logos `h_200,w_200/format,webp/quality,q_80` —
  `loading=lazy`, `referrerpolicy=no-referrer`, fading in (0.28 s). Offline: the thumbnail stays.
  Product path `p[8]`, logo path `shop.lr`, CDN root `DATA.cdn`.
- **Overscroll (v7.3, user: "its bottom shouldn't turn white"):** the results scroller's own background is white in its
  upper half and terra in its lower half, so the elastic bounce under the end card stays terra (white in the empty state).
- **Shop actions (v7.4, user: "the previous design had «ادامه خرید» and «مشاهده همه» when something from the shop was in the
  basket, and only «مشاهده همه» when not; use the new design system"):** under every carousel, the design system's
  ButtonGroup (Components `cS9U9qcCJZGv2RdBE5iNUr`, 95:3443: medium, full width, px16, gap 12) of Buttons 41:150 (44 tall, pill,
  Medium 15/24). Nothing from the shop in the basket → «مشاهده همه» (ghost). Something → «ادامه خرید» (primary, right,
  no icon, label centred; the count is a white 24px badge in the pill's left end, concentric with it: 10px from the left,
  top and bottom — user's request; it counts all this shop's items, also from earlier searches) + «مشاهده همه» (ghost, left), half each. «مشاهده همه» shrinks to its half and uncovers «ادامه خرید» (smart ease,
  0.4 s); the count rolls like the counter's. Hover 4 % black; pressed grows 2px per side (400 ms, the file's bezier).
  Ghost's inner light lies over the stroke too (user, Figma 41:326): the #D6D6D6 line reads ≈ #EDEDED at the top, #DADADA at the bottom.
  **Neither button leads anywhere yet:** the prototype has no shop, see-all or basket page.
- **Fixed rule (user): the flow is shop-first — in the product, «+» on a result opens the shop page.** The prototype has no shop
  page, so its counter still counts in place; that stands for the state after coming back from the shop.
- Counter = the design-system Counter (float). End card «چیزی که میخواستی رو پیدا نکردی؟» + «جستجوی هوشمند» (→ jet-it)
  with the hand-off above when the bot option is on.

## Flows
Field / mic → keyboard. Recent chip, previous-purchase tile, category tile (aisle), suggestion row, shop row (shop),
«برو» → results. In results: tap the field → typing with the query; x → clear; back → idle. «جستجوی هوشمند» → jet-it.

## Production data
See `tools/capture/README.md`. Captured 2026-11-15 in the user's Chrome (address «محل کار», ونک): 181 queries →
6,609 products, 846 shops, 10 activity types, 766 autocomplete prefixes. Prices are rial (selling = price − discount),
shown in toman with Persian digits.

## Other sources
- Design-system Counter / ProductCard: storybook «jet-redesign-v7» (alamut) — bundles fetchable in-page.
- Orb engine + teaser timing: `kamyaryp/JT` (https://kamyaryp.github.io/JT/), `git clone https://github.com/kamyaryp/JT.git`.
  Prototype patches in `src/orb.js`: `lookX` + `setLook(v)`. Moving an orb's host in the DOM keeps its WebGL context;
  resizing it clears the canvas for a frame (scale instead).
- Font: Digikala 2.2 variable woff2.
