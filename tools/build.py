#!/usr/bin/env python3
"""Builds the single self-contained index.html (GitHub Pages serves it) from src/ + data/.

  python3 tools/build.py            # writes index.html
  python3 tools/build.py --check    # builds in memory and compares with the committed index.html
  python3 tools/build.py out.html   # writes elsewhere

Inlined: the Digikala font, the css-var images, icons, the production data (data/data.json), the inline
product / logo thumbnails (data/imgs.json), the idle page's photos (data/idle.json), orb.js and app.js."""
import base64, json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent
src, data = root / 'src', root / 'data'

def b64(path, mime): return 'data:%s;base64,%s' % (mime, base64.b64encode(path.read_bytes()).decode())
def text(path): return path.read_text(encoding='utf-8')

def build():
    css = text(src / 'page.css').replace('url(fonts/Digikala.woff2)', 'url(%s)' % b64(src / 'fonts' / 'Digikala.woff2', 'font/woff2'))
    css += ':root{--hl-tile:url(%s);--wave:url(%s);--hl-fill:url(%s)}' % (
        b64(src / 'assets' / 'hl-tile.svg', 'image/svg+xml'), b64(src / 'assets' / 'wave-tile.svg', 'image/svg+xml'),
        b64(src / 'assets' / 'hl-fill.png', 'image/png'))
    idle = json.loads(text(data / 'idle.json'))
    prev = ''.join('<button class="thumb product lit" data-q="%s" aria-label="%s"><img src="%s" alt=""></button>' % (q, name, uri)
                   for q, uri, name in idle['prev'])
    cats = idle['cats'][:10]
    grid = ''.join('<div class="cat-row">%s</div>' % ''.join(
        '<button class="cat" data-q="%s"><span class="thumb lit" style="--k:1"><img src="%s" alt=""></span><b>%s</b></button>' % (t, uri, t)
        for t, uri in cats[r:r + 5]) for r in (0, 5))
    scripts = ('<script>window.ICONS = %s;</script>\n<script>window.DATA = %s;</script>\n<script>window.IMGS = %s;</script>\n'
               '<script>%s</script>\n<script>%s</script>') % (
        text(src / 'icons.json'), text(data / 'data.json'), text(data / 'imgs.json'), text(src / 'orb.js'), text(src / 'app.js'))
    page = text(src / 'page.html')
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
