// Smoke test for index.html — run: npm test  (or: node tools/test/smoke.mjs [path/to/index.html])
// Needs Playwright + Chromium (`npm i` then `npx playwright install chromium`). WebGL (the orb) runs on SwiftShader.
// Checks: idle page (aisle grid), production typing suggestions (query chips, product rows), results (tabs / carousels /
// vendor band / empty state), the tab
// bar's scroll-linked hide, and the assistant-bot hand-off into the end card (and back). Screenshots → tools/test/out/.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(process.argv[2] || path.join(here, '..', '..', 'index.html'));
const out = path.join(here, 'out'); fs.mkdirSync(out, { recursive: true });
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) fails++; };

const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 912 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto('file://' + file);
await p.evaluate(() => window.READY); await p.waitForTimeout(1200);
const box = await (await p.$('.phone')).boundingBox();
const shot = (n) => p.screenshot({ path: path.join(out, n + '.png'), clip: { x: box.x, y: box.y, width: box.width, height: box.height } });

console.log('idle');
ok(await p.$$eval('.rail .product', (e) => e.length) >= 12, 'previous purchases are production products');
ok(await p.$$eval('.cat-grid .cat img', (e) => e.length) === 16, '16 supermarket aisles with their Figma pictures');
await shot('idle');

console.log('typing (production autocomplete)');
for (const [q, want] of [['پن', 'پنیر'], ['دستمال', 'دستمال کاغذی']]) {
  await p.evaluate((q) => { SEARCH.setOpen(true); SEARCH.setQuery(q); }, q); await p.waitForTimeout(400);
  const rows = await p.$$eval('.suggest .qchip', (e) => e.map((x) => x.textContent.trim()));
  ok(rows.includes(want), `«${q}» suggests «${want}» (${rows.slice(0, 6).join(' | ')})`);
}
ok(await p.$$eval('.suggest .row .pimg', (e) => e.length) >= 1, 'product rows with photos');
await shot('typing');

console.log('results');
for (const q of ['ماست', 'لبنیات و بستنی', 'پودر لباسشویی']) {
  await p.evaluate((q) => { SEARCH.setQuery(q); SEARCH.submit(); }, q); await p.waitForTimeout(900);
  const [tabs, stores, cards] = await p.evaluate(() => [document.querySelectorAll('.tab').length, document.querySelectorAll('.store').length, document.querySelectorAll('.card').length]);
  ok(tabs >= 2 && stores >= 1 && cards >= 1, `«${q}»: ${tabs} tabs, ${stores} carousels, ${cards} cards`);
}
await p.evaluate(() => { SEARCH.setQuery('سوپرمارکت'); SEARCH.submit(); }); await p.waitForTimeout(900);
ok(await p.$$eval('.vmatch .vcard', (e) => e.length) >= 1, 'a shop-name query shows the vendor-match band');
await p.evaluate(() => { SEARCH.setQuery('hjgjygbjgj'); SEARCH.submit(); }); await p.waitForTimeout(900);
ok(await p.evaluate(() => !document.querySelector('.noresult').hidden && !document.querySelector('.store')), 'nonsense shows the empty state');
await p.evaluate(() => { SEARCH.setQuery('ماست'); SEARCH.submit(); }); await p.waitForTimeout(1200);
ok(await p.evaluate(() => document.querySelector('.noresult').hidden), 'empty state goes with results');
await shot('results');

console.log('shop actions («ادامه خرید» / «مشاهده همه»)');
const acts = () => p.evaluate(() => { const s = document.querySelector('.store .sact'); return { has: s.classList.contains('has'), all: s.querySelector('.all').offsetWidth, w: s.offsetWidth, go: getComputedStyle(s.querySelector('.go')).visibility, n: s.querySelector('.n').dataset.q }; });
let a = await acts();
ok(!a.has && a.all === a.w && a.go === 'hidden', 'nothing from the shop: only «مشاهده همه», full width');
await p.click('.store .ctl .inc'); await p.waitForTimeout(700); a = await acts();
ok(a.has && a.all < a.w / 2 && a.go === 'visible' && a.n === '1', 'one added: «ادامه خرید» (۱) next to it');
await shot('shop-actions');
await p.evaluate(() => { SEARCH.setQuery('ماست'); SEARCH.submit(); }); await p.waitForTimeout(1200); a = await acts();
ok(a.has && a.n === '1', 'still there after searching again');
await p.click('.store .ctl .inc'); await p.waitForTimeout(700); await p.click('.store .ctl .dec'); await p.waitForTimeout(700); a = await acts();
ok(!a.has && a.all === a.w && a.go === 'hidden', 'removed: back to «مشاهده همه» alone');

console.log('tabs stay while scrolling (Fixed tabs, default); with it off they hide on scroll down, come back on scroll up');
const ground = () => p.evaluate(() => { const s = getComputedStyle(document.querySelector('.tabbar'), '::before'); return s.opacity + ' ' + s.backgroundColor; });
await p.evaluate(() => { document.querySelector('.results').scrollTop = 30; }); await p.waitForTimeout(30);
ok(await ground() === '1 rgb(255, 255, 255)', 'the ground under the tabs is solid white from the first moment of a scroll');
await p.evaluate(() => { document.querySelector('.results').scrollTop = 400; }); await p.waitForTimeout(900);
ok(await p.evaluate(() => !document.querySelector('.phone').classList.contains('tabs-hidden') && document.querySelector('input[data-opt="fixedTabs"]').checked), 'Fixed tabs is on by default: still there after scrolling down');
await p.click('.opt:has(input[data-opt="fixedTabs"])');
await p.evaluate(() => { document.querySelector('.results').scrollTop = 0; }); await p.waitForTimeout(300);
await p.evaluate(() => { document.querySelector('.results').scrollTop = 400; }); await p.waitForTimeout(900);
ok(await p.evaluate(() => document.querySelector('.phone').classList.contains('tabs-hidden')), 'hidden after scrolling down');
await p.evaluate(() => { document.querySelector('.results').scrollTop = 300; }); await p.waitForTimeout(700);
ok(await p.evaluate(() => !document.querySelector('.phone').classList.contains('tabs-hidden')), 'shown after scrolling up');
await p.click('.opt:has(input[data-opt="fixedTabs"])');

console.log('assistant bot hand-off (Options › Assistant bot)');
await p.click('.opt:has(input[data-opt="bot"])'); await p.waitForTimeout(1500);
await p.evaluate(() => { SEARCH.setQuery('شیرکاکائو'); SEARCH.submit(); }); await p.waitForTimeout(900);
ok(await p.evaluate(() => getComputedStyle(document.querySelector('.nf-say')).opacity === '0'), 'end card waits empty (no bubble without the bot)');
await p.evaluate(() => { const r = document.querySelector('.results'); r.scrollTop = r.scrollHeight; }); await p.waitForTimeout(2200);
ok(await p.evaluate(() => !!document.querySelector('.nf-bot .fbot-host')), 'the same bot moved into the end card');
ok(await p.evaluate(() => getComputedStyle(document.querySelector('.nf-say')).opacity === '1'), 'its bubble is up once it is there');
await shot('end-card');
await p.evaluate(() => { document.querySelector('.results').scrollTop = 200; }); await p.waitForTimeout(1500);
ok(await p.evaluate(() => !!document.querySelector('.fbot-ball .fbot-host')), 'back in its corner after scrolling up');

ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' / ') : ''));
await b.close();
console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
process.exit(fails ? 1 : 0);
