// Screenshots of the Figma «Search» states (FdJLs8M8DTim1XDzoFtePV 4267:1721) for a side-by-side check.
// node tools/test/shots.mjs → tools/test/out/fig-*.png (390 × 844, unscaled)
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(process.argv[2] || path.join(here, '..', '..', 'index.html'));
const out = path.join(here, 'out'); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto('file://' + file);
await p.evaluate(() => window.READY); await p.waitForTimeout(1500);
const shot = async (n) => { await p.waitForTimeout(900); await p.screenshot({ path: path.join(out, 'fig-' + n + '.png') }); };
await shot('1-discovery');
await p.evaluate(() => SEARCH.setOpen(true)); await shot('2-keyboard');
await p.evaluate(() => SEARCH.setQuery('پنیر')); await shot('3-autocomplete');
await p.evaluate(() => { SEARCH.setQuery('پنیر'); SEARCH.submit(); }); await shot('4-results');
await p.evaluate(() => { SEARCH.setQuery('سوپرمارکت'); SEARCH.submit(); }); await shot('5-vendor-match');
await p.evaluate(() => { SEARCH.setQuery('hjgjygbjgj'); SEARCH.submit(); }); await shot('6-no-results');
console.log(errors.length ? errors : '[]');
await b.close();
