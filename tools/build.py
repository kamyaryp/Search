#!/usr/bin/env python3
"""Builds the single self-contained index.html (GitHub Pages serves it) from src/ + data/.

  python3 tools/build.py            # writes index.html
  python3 tools/build.py --check    # builds in memory and compares with the committed index.html
  python3 tools/build.py out.html   # writes elsewhere

Inlined: the Digikala font, the css-var images, icons, the production data (data/data.json), the inline
product / logo thumbnails (data/imgs.json), the idle page's photos (data/idle.json), orb.js and app.js."""
import base64, json, pathlib, re, sys, urllib.parse

root = pathlib.Path(__file__).resolve().parent.parent
src, data = root / 'src', root / 'data'

# production supermarket shelves (data.json aisles.supermarket) → Figma shelf image index (Search file, AisleGrid 4239:5283)
AISLES = [('لبنیات و بستنی', 0), ('تنقلات', 1), ('پک خرید به صرفه', 2), ('پروتئین و تخم\u200cمرغ', 3), ('خواربار و نان', 4),
          ('نوشیدنی', 5), ('خانه و سبک زندگی', 6), ('چاشنی و افزودنی', 7), ('میوه و سبزیجات تازه', 8), ('کودک و نوزاد', 9),
          ('آرایشی و بهداشتی', 10), ('کنسرو و غذای\u200cآماده', 11), ('صبحانه', 12), ('شوینده و دستمال', 13),
          ('خشکبار، شیرینی و دسر', 20), ('فندک و لوازم دخانیات', 21)]

def b64(path, mime): return 'data:%s;base64,%s' % (mime, base64.b64encode(path.read_bytes()).decode())
def text(path): return path.read_text(encoding='utf-8')

def build():
    css = text(src / 'page.css').replace('url(fonts/Digikala.woff2)', 'url(%s)' % b64(src / 'fonts' / 'Digikala.woff2', 'font/woff2'))
    css += ':root{--hl-tile:url(%s);--wave:url(%s);--hl-fill:url(%s)}' % (
        b64(src / 'assets' / 'hl-tile.svg', 'image/svg+xml'), b64(src / 'assets' / 'wave-tile.svg', 'image/svg+xml'),
        b64(src / 'assets' / 'hl-fill.png', 'image/png'))
    fig = src / 'assets' / 'figma'
    FI = {f.stem: text(f).strip() for f in sorted(fig.glob('*.svg')) if f.stem != 'wave-border'}
    idle = json.loads(text(data / 'idle.json'))
    prev = ''.join('<button class="thumb product lit" data-q="%s" aria-label="%s"><img src="%s" alt=""></button>' % (q, name, uri)
                   for q, uri, name in idle['prev'])
    # «دسته‌بندی‌های پرفروش» (Figma Search 4268:1748 AisleGrid): the production supermarket shelves, in the Figma order,
    # each with its Figma 3D shelf image (src/assets/figma/aisles/NN.webp, 168px). A tap searches the shelf → its products.
    cards = ''.join('<button class="cat lit" data-q="%s"><img src="%s" alt=""><b>%s</b></button>' % (t, b64(fig / 'aisles' / ('%02d.webp' % n), 'image/webp'), t)
                    for t, n in AISLES)
    grid = '<div class="cat-grid">%s</div>' % cards
    scripts = ('<script>window.ICONS = %s;</script>\n<script>window.DATA = %s;</script>\n<script>window.IMGS = %s;</script>\n'
               '<script>%s</script>\n<script>%s</script>') % (
        text(src / 'icons.json').rstrip()[:-1] + ', "fig": ' + json.dumps(FI) + '}', text(data / 'data.json'), text(data / 'imgs.json'), text(src / 'orb.js'), text(src / 'app.js'))
    page = text(src / 'page.html')
    page = re.sub(r'\{\{ICON:([\w-]+)\}\}', lambda m: FI[m.group(1)], page)
    page = page.replace('{{EMPTY}}', b64(fig / 'empty-cart.webp', 'image/webp'))
    # favicon + touch icons: the same Jet smile as the address prototype (kamyaryp.github.io/address)
    ico = src / 'assets' / 'icon'
    page = (page.replace('{{FAV_SVG}}', 'data:image/svg+xml,' + urllib.parse.quote(text(ico / 'fav.svg').strip()))
                .replace('{{ICON192}}', b64(ico / 'icon192.png', 'image/png')).replace('{{ICON180}}', b64(ico / 'apple180.png', 'image/png')))
    for k, v in (('{{CSS}}', css), ('{{PREV}}', prev), ('{{CATS}}', grid), ('{{SCRIPTS}}', scripts)):
        assert page.count(k) == 1, k
        page = page.replace(k, v)
    return page

if __name__ == '__main__':
    out = build()
    if '--check' in sys.argv:
        same = out == text(root / 'index.html')
        print('index.html is', 'up to date' if same else 'DIFFERENT from a fresh build'); sys.exit(0 if same else 1)
    dest = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'index.html'
    dest.write_text(out, encoding='utf-8')
    print(dest, round(len(out.encode()) / 1e6, 2), 'MB')
