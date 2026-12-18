// Turn 17: Settings screen before (build of main) and after (this branch), same deterministic session, at 800x450 and 1366x768, plus the pixel bounding box that changed.
//   node tests/settings-shots.mjs <main dist-test folder> <outDir>
import { chromium, LAUNCH, serve, target, DETERMINISTIC } from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path';
const mainDir = path.resolve(process.argv[2]); const out = path.resolve(process.argv[3]); fs.mkdirSync(out, { recursive: true });
const FREEZE = () => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); });
const VT = () => { window.__timers = []; window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return 1; }; };
const b = await chromium.launch(LAUNCH); const A = await serve(mainDir), B = await target('dist-test');
async function shot(url, W, H, name) {
  const p = await b.newPage({ viewport: { width: W, height: H } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(DETERMINISTIC); await p.addInitScript(VT); await p.addInitScript(FREEZE); await p.goto(url + 'index.html?seed=1'); await p.waitForTimeout(500);
  const adv = n => p.evaluate(n => { for (let k = 0; k < n; k++) { window.__ts += 1000 / 60; window.__cb(window.__ts); const d = window.__timers.filter(q => q.at <= window.__ts); window.__timers = window.__timers.filter(q => q.at > window.__ts); d.forEach(q => q.fn()); } }, n);
  await p.evaluate(() => { window.__ts = 1000; window.__cb(1000); }); await p.evaluate(() => window.__dbg.act('toMenu')); await adv(40); await p.evaluate(() => window.__dbg.act('settings')); await adv(5);
  const buf = await p.screenshot({ path: path.join(out, name) }); const panel = await p.evaluate(() => { const r = document.querySelector('.panel').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
  await p.close(); return { buf, errs, panel };
}
const dp = await b.newPage(); const res = {};
for (const [W, H] of [[800, 450], [1366, 768]]) {
  const before = await shot(A.url, W, H, `settings_before_${W}x${H}.png`), after = await shot(B.url, W, H, `settings_after_${W}x${H}.png`);
  const d = await dp.evaluate(async ([x, y]) => { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; }); const [ia, ib] = await Promise.all([load(x), load(y)]);
    const g = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const t = c.getContext('2d'); t.drawImage(i, 0, 0); return t.getImageData(0, 0, i.width, i.height); }; const a = g(ia), c = g(ib);
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let j = 0; j < a.data.length; j += 4) if (a.data[j] !== c.data[j] || a.data[j + 1] !== c.data[j + 1] || a.data[j + 2] !== c.data[j + 2]) { n++; const px = (j / 4) % a.width, py = Math.floor(j / 4 / a.width); x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    return { px: n, bbox: n ? [x0, y0, x1, y1] : null }; }, [before.buf.toString('base64'), after.buf.toString('base64')]);
  res[`${W}x${H}`] = { panelBefore: before.panel, panelAfter: after.panel, changed: d, errs: [...before.errs, ...after.errs] }; console.log(`${W}x${H}`, JSON.stringify(res[`${W}x${H}`]));
}
fs.writeFileSync(path.join(out, 'settings-shots.json'), JSON.stringify(res, null, 1)); await b.close(); A.close(); B.close();
