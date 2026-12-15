#!/usr/bin/env python3
"""One-off: rebuild the source tree from the built index.html (the original sources were lost with the cloud
workspace on 2026-12-15). Writes src/, data/ next to this tools/ folder. Run once; build.py then reproduces
index.html byte for byte (checked by `python3 tools/build.py --check`)."""
import base64, json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8') if len(sys.argv) < 2 else pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')

def w(rel, text): p = root / rel; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text, encoding='utf-8')
def wb(rel, data): p = root / rel; p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(data)
def datauri(uri): head, b64 = uri.split(',', 1); return base64.b64decode(b64)

# ---- css (+ the font, + the three css-var images appended by the build) ----
st = html.index('<style>') + len('<style>'); se = html.index('</style>')
css = html[st:se]
k = css.rfind(':root{--hl-tile:')
css, cssvars = css[:k], css[k:]
m = re.match(r':root\{--hl-tile:url\((data:[^)]*)\);--wave:url\((data:[^)]*)\);--hl-fill:url\((data:[^)]*)\)\}$', cssvars)
assert m, 'css vars not found'
wb('src/assets/hl-tile.svg', datauri(m.group(1)))
wb('src/assets/wave-tile.svg', datauri(m.group(2)))
wb('src/assets/hl-fill.png', datauri(m.group(3)))
fm = re.search(r'url\((data:font/woff2;base64,[^)]*)\)', css)
wb('src/fonts/Digikala.woff2', datauri(fm.group(1)))
css = css.replace(fm.group(0), 'url(fonts/Digikala.woff2)')
w('src/page.css', css)

# ---- scripts ----
scripts = []
for sm in re.finditer(r'<script>', html):
    e = html.index('</script>', sm.end()); scripts.append(html[sm.end():e])
icons, data, imgs, orb, app = scripts
assert icons.startswith('window.ICONS = ') and icons.endswith(';')
assert data.startswith('window.DATA = ') and data.endswith(';')
assert imgs.startswith('window.IMGS = ') and imgs.endswith(';')
w('src/icons.json', icons[len('window.ICONS = '):-1])
w('data/data.json', data[len('window.DATA = '):-1])
w('data/imgs.json', imgs[len('window.IMGS = '):-1])
w('src/orb.js', orb)
w('src/app.js', app)

# ---- markup: idle rail + category grid become data (data/idle.json) ----
first = html.index('<script>')
markup = html[se + len('</style>'):first]
ri = markup.index('<div class="rail">') + len('<div class="rail">'); re_ = markup.index('</div>', ri)
rail = markup[ri:re_]
prev = re.findall(r'<button class="thumb product lit" data-q="([^"]*)" aria-label="([^"]*)"><img src="([^"]*)" alt=""></button>', rail)
assert ''.join('<button class="thumb product lit" data-q="%s" aria-label="%s"><img src="%s" alt=""></button>' % p for p in prev) == rail
gi = markup.index('<div class="grid">') + len('<div class="grid">')
cats = re.findall(r'<button class="cat" data-q="([^"]*)"><span class="thumb lit" style="--k:1"><img src="([^"]*)" alt=""></span><b>([^<]*)</b></button>', markup[gi:])
assert len(cats) == 10
grid = ''.join('<div class="cat-row">%s</div>' % ''.join(
    '<button class="cat" data-q="%s"><span class="thumb lit" style="--k:1"><img src="%s" alt=""></span><b>%s</b></button>' % c for c in cats[r:r + 5]) for r in (0, 5))
assert markup[gi:gi + len(grid)] == grid
w('data/idle.json', json.dumps({'prev': [[q, uri, name] for q, name, uri in prev], 'cats': [[t, uri] for t, uri, _ in cats]}, ensure_ascii=False))
markup = markup[:ri] + '{{PREV}}' + markup[re_:gi] + '{{CATS}}' + markup[gi + len(grid):]

head = html[:st]
tail = html[html.rindex('</script>') + len('</script>'):]
template = head + '{{CSS}}</style>' + markup + '{{SCRIPTS}}' + tail
w('src/page.html', template)
print('ok', {k: len(v) for k, v in [('css', css), ('markup', markup), ('app', app), ('orb', orb)]}, 'prev', len(prev), 'cats', len(cats))
