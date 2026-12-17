// Gate D, pixel check: count loco-red pixels (#e83a30 body) per step around the projected entry, real frames, fixed clock.
import { chromium, LAUNCH, target, DETERMINISTIC } from '../tests/lib.mjs';
const T = await target('dist-test'); const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: 800, height: 450 } });
await p.addInitScript(DETERMINISTIC); await p.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*{animation:none!important;transition:none!important}'; document.head.appendChild(s); }); });
await p.goto(T.url + 'index.html?seed=1'); await p.waitForTimeout(500);
await p.evaluate(() => { window.__ts = 1000; window.__cb(1000); });
const out = [];
for (let k = 0; k < 300; k++) {
  await p.evaluate(() => { window.__ts += 1000 / 60; window.__cb(window.__ts); });
  if (k >= 215 && k <= 300) { const buf = await p.screenshot();
    const n = await p.evaluate(async s => { const i = new Image(); await new Promise(r => { i.onload = r; i.src = 'data:image/png;base64,' + s; }); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0, xmax = -1; for (let q = 0; q < d.length; q += 4) { const x = (q / 4) % c.width; if (x < 100 && d[q] > 190 && d[q + 1] < 90 && d[q + 2] < 80) { n++; if (x > xmax) xmax = x; } } return [n, xmax]; }, buf.toString('base64'));
    out.push([k + 1, n[0], n[1]]); } }
console.log('step | red px | rightmost red x (only x<100 counted)'); out.forEach(r => console.log(r.join(' | '))); await b.close(); T.close?.();
