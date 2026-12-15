/* Production capture for the Search prototype — run IN the digikalajet.com page (Chrome), step by step.
   See README.md next to this file for the full procedure. Produces a download `jet-search-raw.json`
   ({DK, TH}) → copy it to data/raw.json → python3 tools/process.py → python3 tools/build.py

   Why in the page: api.digikalajet.ir needs the web app's own request headers (Authorization, session, ClientId, …).
   We hook XMLHttpRequest to copy them from the app's own requests, then make our requests WITH XHR (fetch() with
   those headers fails CORS/preflight). A fresh crypto.randomUUID() per request for X-Request-UUID is fine.
   Rate limit: on any non-200, back off 1.5 s × attempt. The CDN (dkstatics-public.digikala.com) allows fetch()
   and serves with referrerPolicy 'no-referrer'; only some x-oss-process combos work (200 / 400 px webp, q_60–80). */

/* ---------- STEP 1 — on https://www.digikalajet.com/search/v2 : hook, then TYPE a few letters in the search box ---------- */
window.__H = {};
(() => {
  const os = XMLHttpRequest.prototype.setRequestHeader, oo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) { this.__api = /api\.digikalajet/.test(u); return oo.apply(this, arguments); };
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) { if (this.__api) window.__H[k] = v; return os.apply(this, arguments); };
})();
// …type in the page's search box, then check: Object.keys(window.__H) → Accept, X-Request-UUID, Authorization, ClientId, …

/* ---------- STEP 2 — helpers ---------- */
window.xget = (path, uuid) => new Promise((res) => {
  const x = new XMLHttpRequest();
  x.open('GET', 'https://api.digikalajet.ir' + path + (path.includes('?') ? '&' : '?') + 'ch=jj');
  const h = Object.assign({}, window.__H); h['X-Request-UUID'] = uuid || crypto.randomUUID();
  for (const k in h) x.setRequestHeader(k, h[k]);
  x.onload = () => res({ s: x.status, t: x.responseText }); x.onerror = () => res({ s: 0, t: '' }); x.send();
});
const sleep = (ms) => new Promise((s) => setTimeout(s, ms));
async function J(path) {
  for (let t = 0; t < 7; t++) {
    const r = await xget(path);
    if (r.s === 200) { try { return JSON.parse(r.t).data; } catch (e) { return null; } }
    if (r.s === 401 || r.s === 404) return null;
    await sleep(1500 * (t + 1));
  }
  return null;
}

/* ---------- STEP 3 — search results, shelves, autocomplete (runs in the background; poll window.DK) ---------- */
const QUERIES = [
  // v1 (the Figma flows depend on these)
  'پنیر ورقه‌ای کاله','شیرکاکائو','چیپس سرکه‌نمکی','پفک','شیر کم‌چرب','پنیر','تن‌ماهی شیلتون','تن‌ماهی','بستنی','روغن سرخ‌کردنی','پنیر پگاه','پنیر کاله',
  'پنیر تبریز','پنیر ورقه‌ای','پنیر گودا','دستمال کاغذی','حوله کاغذی تنو','سس کچاپ','پنیر ورقه‌ای چدار کاله','شیر کم‌چرب ماهان','اسپاگتی زر','پروشیک کاله',
  'کره حیوانی','گرانولا اونا','لایمون فرش','پروبستنی کاله','نوشیدنی','خواروبار','میوه و سبزی','تنقلات','صبحانه','پروتئین','لبنیات','دخانیات','افزودنی',
  'لوازم پت','ماست','تخم مرغ','نان','مرغ','گوشت','قهوه','چای','برنج','شکلات','آب معدنی','نوشابه','خامه','میوه','کره بادام زمینی','سیب','شیرینی','غذای گربه','آجیل',
  // v2 (2026-11-15)
  ...'شیر،دوغ،کره،کشک،پنیر خامه‌ای،پنیر پیتزا،ماست میوه‌ای،شیر عسل،نان تست،نان لواش،نان باگت،کیک،بیسکویت،کلوچه،ویفر،پاستیل،آدامس،تخمه،پاپ کورن،کراکر،دلستر،آبمیوه،نوشیدنی انرژی‌زا،شربت،نسکافه،دمنوش،هات چاکلت،ماءالشعیر،آب گازدار،روغن،شکر،قند،نمک،آرد،ماکارونی،رشته،لوبیا،عدس،نخود،لپه،رب گوجه،سس مایونز،ادویه،زعفران،زردچوبه،سرکه،آبلیمو،ترشی،خیارشور،زیتون،کنسرو لوبیا،ذرت،عسل،مربا،حلوا ارده،شکلات صبحانه،کورن فلکس،جو دوسر،سوسیس،کالباس،همبرگر،ماهی،میگو،ناگت،فیله مرغ،گوشت چرخ کرده،موز،پرتقال،نارنگی،خیار،گوجه،پیاز،سیب زمینی،هویج،کاهو،لیمو،انار،سبزی خوردن،سیر،پسته،بادام،گردو،کشمش،خرما،گز،سوهان،دستمال توالت،مایع ظرفشویی،پودر لباسشویی،شامپو،صابون،خمیر دندان،مسواک،پوشک،نوار بهداشتی،مایع دستشویی،سفید کننده،کیسه زباله،دستمال مرطوب،دئودورانت،غذای سگ،خاک گربه،شیر خشک،سرلاک،پیتزا،سیب زمینی سرخ کرده،سبزیجات منجمد،کاله،پگاه،دامداران،میهن،هراز،رامک،مزمز،چی توز،کوکاکولا،پپسی،زر ماکارون،تک ماکارون،لادن،بهروز،طبیعت،دلپذیر،نستله،سن ایچ،تکدانه،گلستان'.split('،'),
].filter((q, i, a) => a.indexOf(q) === i);

window.DK = { prods: {}, shops: {}, queries: {}, ac: {}, shelves: {}, phase: 'search', i: 0, n: QUERIES.length, done: false };
(() => {
  const D = window.DK;
  function shop(s) {
    if (!s || D.shops[s.id]) return;
    const dl = s.delivery || {}, rt = s.rating || {};
    D.shops[s.id] = { t: s.title, at: s.activity_type, desc: s.activity_description, fee: dl.cost == null ? null : dl.cost,
      eta: dl.estimate_time || null, r: rt.rate || null, rc: rt.rate_count || null, logo: (s.media || '').split('?')[0] };
  }
  function prod(p) {
    const k = String(p.id);
    if (!D.prods[k]) {
      shop(p.shop); const pr = p.price || {};
      D.prods[k] = [p.title.trim(), String(p.shop && p.shop.id), (p.category && p.category.title) || '', (pr.price || 0) - (pr.discount || 0),
        pr.discount ? pr.price : 0, pr.discount_percentage || 0, (p.media || '').split('?')[0], p.stock && p.stock.has_stock ? 1 : 0];
    }
    return k;
  }
  (async () => {
    for (const q of QUERIES) {                                        // 1. search, up to 2 pages of 20
      D.i++; const ids = [];
      for (let pg = 1; pg <= 2; pg++) {
        const d = await J('/products/search/all/?q=' + encodeURIComponent(q) + '&page=' + pg + '&shopId=');
        if (!d) break; (d.result || []).forEach((p) => ids.push(prod(p))); await sleep(220);
        if (!d.pager || d.pager.total_pages <= pg) break;
      }
      D.queries[q] = ids;
    }
    D.phase = 'shelves';                                              // 2. shelves (supermarket / all_mart answer)
    const byType = {}; Object.entries(D.shops).forEach(([id, s]) => { (byType[s.at] = byType[s.at] || []).push(id); });
    for (const at of Object.keys(byType)) for (const id of byType[at].slice(0, 2)) {
      const d = await J('/shop/' + id + '/shelves/'); await sleep(220);
      if (d && d.body && d.body.categories) (D.shelves[at] = D.shelves[at] || []).push(
        d.body.categories.map((c) => [c.main_category.title, (c.main_category.image || '').split('?')[0], c.leaf_categories.map((l) => l.title)]));
    }
    D.phase = 'ac';                                                   // 3. autocomplete for every prefix of the queries
    const P = new Set(); QUERIES.forEach((q) => { const w = q.split(/\s+/); for (let L = 2; L <= w[0].length; L++) P.add(w[0].slice(0, L));
      if (w[1]) for (let L = 1; L <= w[1].length; L++) P.add(w[0] + ' ' + w[1].slice(0, L)); P.add(q); });
    const PA = [...P]; D.acN = PA.length; D.acI = 0; let ptr = 0;
    async function worker() { while (ptr < PA.length) { const pf = PA[ptr++]; D.acI++;
      const d = await J('/v2/autocomplete/?q=' + encodeURIComponent(pf)); await sleep(180); if (!d) continue;
      (d.shops || []).forEach((s) => shop(s));
      D.ac[pf] = { k: (d.auto_complete || []).map((a) => a.keyword), c: (d.categories || []).map((c) => [c.keyword, c.category && c.category.title]), s: (d.shops || []).map((s) => String(s.id)) }; } }
    await Promise.all([worker(), worker()]);                          // 2 workers: ~1.5 req/s without 429 storms
    D.done = true;
  })();
})();
// poll: (({phase,i,n,acI,acN,done}) => ({phase,i,n,acI,acN,done, prods: Object.keys(DK.prods).length}))(DK)

/* ---------- STEP 4 — images (after DK.done) — runs in the background; poll window.TH ---------- */
window.TH = { p: {}, s: {}, c: {}, x: {}, xp: {}, i: 0, n: 0, err: 0, done: false };
async function canvasThumb(url, size, q, proc) {
  const r = await fetch(url + '?x-oss-process=image/resize,m_lfit,' + proc, { referrerPolicy: 'no-referrer' });
  if (!r.ok) throw r.status;
  const bm = await createImageBitmap(await r.blob()), c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), s = Math.min(size / bm.width, size / bm.height);
  g.drawImage(bm, (size - bm.width * s) / 2, (size - bm.height * s) / 2, bm.width * s, bm.height * s);
  return c.toDataURL('image/webp', q);
}
(async () => {
  const D = window.DK, T = window.TH, jobs = [];
  Object.entries(D.prods).forEach(([k, p]) => p[6] && jobs.push(['p', k, p[6], 64, .45, 'h_200,w_200/format,webp/quality,q_70']));     // product placeholders
  Object.entries(D.shops).forEach(([id, s]) => s.logo && jobs.push(['s', id, s.logo, 104, .7, 'h_200,w_200/format,webp/quality,q_70'])); // logos
  ((D.shelves.supermarket || [[]])[0].concat((D.shelves.all_mart || [[]])[0])).forEach((c) => c[1] && jobs.push(['c', c[0], c[1], 144, .75, 'h_300,w_300/quality,q_80'])); // categories
  T.n = jobs.length; let ptr = 0;
  async function worker() { while (ptr < jobs.length) { const j = jobs[ptr++]; try { T[j[0]][j[1]] = await canvasThumb(j[2], j[3], j[4], j[5]); } catch (e) { T.err++; } T.i++; } }
  await Promise.all([0, 1, 2, 3, 4, 5].map(worker));
  // idle page «خریدهای قبلی»: the first in-stock product of each staple, 200px webp as is
  for (const q of ['شیر کم‌چرب', 'نان تست', 'تخم مرغ', 'ماست', 'پنیر', 'برنج', 'روغن', 'چای', 'تن‌ماهی', 'سس کچاپ', 'دستمال کاغذی', 'آب معدنی', 'شیرکاکائو', 'پفک']) {
    const k = (D.queries[q] || []).filter((id) => D.prods[id][7] && D.prods[id][6])[0]; if (!k) continue;
    try { const r = await fetch(D.prods[k][6] + '?x-oss-process=image/resize,m_lfit,h_200,w_200/format,webp/quality,q_70', { referrerPolicy: 'no-referrer' });
      const b = await r.blob(); T.x[q] = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }); T.xp[q] = k; } catch (e) {}
  }
  T.done = true;
})();

/* ---------- STEP 5 — download (after TH.done): Chrome saves jet-search-raw.json to Downloads ---------- */
function downloadCapture() {
  const D = window.DK, T = window.TH;
  const blob = new Blob([JSON.stringify({ DK: { prods: D.prods, shops: D.shops, queries: D.queries, ac: D.ac, shelves: D.shelves },
    TH: { p: T.p, s: T.s, c: T.c, x: T.x, xp: T.xp } })], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'jet-search-raw.json';
  document.body.appendChild(a); a.click(); a.remove();
  return (blob.size / 1e6).toFixed(2) + ' MB';
}
