# Refreshing the production data

The prototype's results, typing suggestions, shops, aisles, idle-page photos and image thumbnails all come from
**digikalajet.com production**, captured in the user's Chrome (signed-in session, address «محل کار», ونک).
Last capture: **2026-11-15** — 181 queries → 6,609 products, 846 shops, 766 autocomplete prefixes.
The raw file of that capture is `~/Downloads/jet-search-raw.json` (12 MB; not in git — copy it to `data/raw.json`).

## Procedure (Claude in Chrome / the Chrome extension's JavaScript tool)

1. Open `https://www.digikalajet.com/search/v2` in a new tab.
2. Run STEP 1 of `collect.js` (the XHR header hook), then **type a few letters in the page's search box** so the
   app makes an autocomplete request; check `Object.keys(window.__H)` lists Authorization, session, ClientId, ….
3. Run STEP 2 (helpers) and STEP 3 (collector). Poll `window.DK` (`phase`, `i/n`, `acI/acN`, `done`).
   ~5 min for the searches, ~8 min for autocomplete. Edit `QUERIES` to add coverage.
4. When `DK.done`, run STEP 4 (images). Poll `window.TH` (`i/n`, `err`, `done`); ~2 min.
5. Run `downloadCapture()` (STEP 5) → Chrome saves `jet-search-raw.json` to Downloads.
6. `cp ~/Downloads/jet-search-raw.json data/raw.json && python3 tools/process.py && python3 tools/build.py`

Notes
- Tool output that looks like cookies / query strings is blocked by the Chrome tool: print counts and key names,
  never raw URLs or header values.
- `fetch()` to api.digikalajet.ir with the copied headers fails (CORS) — use the XHR helper. A burst of failures
  means rate limiting: wait ~1 min.
- CDN image resize: `h_200,w_200/format,webp/quality,q_60|70` and `h_400,w_400/format,webp/quality,q_80` work;
  other sizes (e.g. 120) return 400. `referrerPolicy: 'no-referrer'` is fine.
- Prices are rial (selling = price − discount); the UI shows toman with Persian digits.
