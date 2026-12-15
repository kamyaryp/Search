#!/usr/bin/env python3
"""Turns a production capture (data/raw.json — saved from digikalajet.com in Chrome by tools/capture/collect.js,
see tools/capture/README.md) into data/data.json + data/imgs.json + data/idle.json, which tools/build.py inlines.

raw = {DK: {prods, shops, queries, ac, shelves}, TH: {p, s, c, x, xp}}
  prods[pid]  = [title, shopId, leafCategory, sell, orig, pct, imageUrl, inStock]
  shops[id]   = {t, at, desc, fee, eta, r, rc, logo}
  queries[q]  = [pid, …]  (production ranking, up to 2 pages)
  ac[prefix]  = {k: [keyword…], c: [[keyword, category]…], s: [shopId…]}
  shelves[at] = [[ [mainTitle, imageUrl, [leafTitle…]] … ] per sampled shop]
  TH.p[pid] / TH.s[shopId] = small inline thumbnails (placeholders); TH.c[mainTitle] = category image;
  TH.x[q] = 200px photo of the first in-stock product for an idle-page «previous purchase», TH.xp[q] = its pid

data.json  = {types, shops[{t, at, fee, eta, r, rc, logo(imgs idx), lr(CDN path)}],
              products[[title, shopIdx, aisle, sell, orig, pct, imgIdx, inStock, cdnPath]],
              queries{q: [productIdx]}, aisles{type: [aisle…]}, allAisles, ac{normPrefix: [[keywords], [shopIdx]]}, cdn}
"""
import json, re, collections, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
raw = json.load(open(sys.argv[1] if len(sys.argv) > 1 else root / 'data' / 'raw.json', encoding='utf-8'))
D, T = raw['DK'], raw['TH']
CDN = 'https://dkstatics-public.digikala.com/'

def norm(s):                                     # same as app.js norm()
    s = re.sub('[‌‍]', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s.replace('ي', 'ی').replace('ك', 'ک')
def path(u): return u[len(CDN):] if u and u.startswith(CDN) else (u or '')

IMGS = []
def img(uri):
    if not uri: return -1
    IMGS.append(uri); return len(IMGS) - 1

# tab labels = the digikalajet home's names; unknown types: the first part of the shop's own description
LABELS = {'supermarket': 'سوپرهای محل', 'all_mart': 'تازه‌بازار', 'meat_shop': 'پروتئینی', 'produce': 'میوه و سبزیجات',
          'pastry': 'شیرینی و آجیل', 'pet_shop': 'پت شاپ', 'organic': 'ارگانیک', 'culture_and_art': 'فرهنگ و هنر', 'bakery': 'نانوایی'}
types = {}
for s in D['shops'].values():
    at = s.get('at')
    if at and at not in types: types[at] = LABELS.get(at) or (s.get('desc') or at).split('،')[0].strip()

shop_ids = list(D['shops'].keys()); SI = {k: i for i, k in enumerate(shop_ids)}
shops = []
for k in shop_ids:
    s = D['shops'][k]
    shops.append({'t': s['t'], 'at': s['at'], 'fee': s['fee'], 'eta': s['eta'], 'r': s['r'], 'rc': s['rc'],
                  'logo': img(T['s'].get(k)), 'lr': path(s.get('logo'))})

# aisles: supermarket / all_mart → the shop's shelf (main category) via its leaf titles; others → the leaf itself
leaf2main, shelf_order = {}, {}
for at, lists in D['shelves'].items():
    m, order = {}, []
    for lst in lists:
        for main, _img, leaves in lst:
            if main not in order: order.append(main)
            for l in leaves: m.setdefault(norm(l), main)
    leaf2main[at], shelf_order[at] = m, order

pids = list(D['prods'].keys()); PI = {k: i for i, k in enumerate(pids)}
products, seen_aisles = [], collections.defaultdict(collections.Counter)
for k in pids:
    t, sid, leaf, sell, orig, pct, url, stock = D['prods'][k]
    at = D['shops'].get(sid, {}).get('at')
    aisle = leaf2main.get(at, {}).get(norm(leaf), leaf) if at in leaf2main else leaf
    if aisle: seen_aisles[at][aisle] += 1
    products.append([t, SI.get(sid, -1), aisle, sell, orig, pct, img(T['p'].get(k)), stock, path(url)])

aisles = {}
for at, cnt in seen_aisles.items():
    aisles[at] = [a for a in shelf_order.get(at, []) if a in cnt] + [a for a, _ in cnt.most_common() if a not in shelf_order.get(at, [])]
all_aisles = []
for at in aisles:
    for a in aisles[at]:
        if a not in all_aisles: all_aisles.append(a)

queries = {q: [PI[k] for k in ids if k in PI] for q, ids in D['queries'].items()}
ac = {norm(pf): [[norm(x) for x in e['k']], [SI[s] for s in e['s'] if s in SI]] for pf, e in D['ac'].items()}

data = {'types': types, 'shops': shops, 'products': products, 'queries': queries, 'aisles': aisles,
        'allAisles': all_aisles, 'ac': ac, 'cdn': CDN}
json.dump(data, open(root / 'data' / 'data.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(IMGS, open(root / 'data' / 'imgs.json', 'w'), separators=(',', ':'))

# idle page: previous purchases (staples → their real products) and best-selling categories (production shelf images)
PREV = ['شیر کم‌چرب', 'نان تست', 'تخم مرغ', 'ماست', 'پنیر', 'برنج', 'روغن', 'چای', 'تن‌ماهی', 'سس کچاپ', 'دستمال کاغذی', 'آب معدنی', 'شیرکاکائو', 'پفک']
prev = [[q, T['x'][q], D['prods'][T['xp'][q]][0].strip()] for q in PREV if q in T['x']]
CATS = ['لبنیات و بستنی', 'تنقلات', 'نوشیدنی', 'خواربار و نان', 'پروتئین و تخم‌مرغ',
        'میوه و سبزیجات تازه', 'صبحانه', 'چاشنی و افزودنی', 'شوینده و دستمال', 'آرایشی و بهداشتی']
cats = [[c, T['c'][c]] for c in CATS if c in T['c']]
json.dump({'prev': prev, 'cats': cats}, open(root / 'data' / 'idle.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('types', len(types), 'shops', len(shops), 'products', len(products), 'queries', len(queries), 'ac', len(ac),
      'imgs', len(IMGS), 'prev', len(prev), 'cats', len(cats))
