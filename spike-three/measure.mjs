// Gates B, C, D of the three.js spike. Usage: node spike-three/measure.mjs   (needs: node spike-three/build-single.mjs)
// Writes evidence/turn14a/{contrast,cost}.json and contact sheets. Software rendering (SwiftShader): relative numbers only.
import { chromium, LAUNCH, DETERMINISTIC, ROOT } from '../tests/lib.mjs';
import fs from 'node:fs'; import path from 'node:path';
const out = path.join(ROOT, 'evidence/turn14a'); fs.mkdirSync(out, { recursive: true });
const URL = 'file://' + path.join(ROOT, 'dist-spike-single/spike-three.html') + '?seed=1';
const FREEZE = () => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); });
const R = { contrast: {}, cost: {}, stats: {} }; const shots = {};
for (const [W, H] of [[800, 450], [1366, 768]]) {
  const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(DETERMINISTIC); await p.addInitScript(FREEZE);
  await p.goto(URL); await p.waitForTimeout(500); await p.evaluate(() => window.__cb(1000));
  const info = await p.evaluate(() => ({ prep: window.__spike.prepare(false), three: window.__spike.THREE_REVISION }));
  console.log(W, 'prepared', JSON.stringify(info.prep.cam), 'three r' + info.three);
  R.contrast[W] = { headline_lights_1_2: await p.evaluate(() => window.__spike.contrast(1)), legacy_equivalent_pi: await p.evaluate(() => window.__spike.contrast(Math.PI)) };
  R.stats[W] = { current_full: await p.evaluate(() => window.__spike.currentStats(false)), current_reduced: await p.evaluate(() => window.__spike.currentStats(true)) };
  R.cost[W] = await p.evaluate(() => window.__spike.cost(8, 4));
  shots[W] = {};
  for (const [k, f] of [['current_reduced', () => { window.__spike.show('game'); window.__spike.renderGame(true); }], ['three', () => window.__spike.show('three')], ['three_pi', () => window.__spike.show('three_pi')], ['current_full', () => { window.__spike.show('game'); window.__spike.renderGame(false); }]]) {
    await p.evaluate(f); shots[W][k] = await p.screenshot(); fs.writeFileSync(path.join(out, `frame_${W}_${k}.png`), shots[W][k]);
  }
  R.cost[W].pageErrors = errs; console.log(W, 'errors', errs.length, JSON.stringify(R.cost[W].ms)); await b.close();
}
fs.writeFileSync(path.join(out, 'contrast.json'), JSON.stringify(R.contrast, null, 1)); fs.writeFileSync(path.join(out, 'cost.json'), JSON.stringify({ cost: R.cost, drawStats: R.stats }, null, 1));
// contact sheets: current (reduced) | three.js | three.js x PI lights | current (full)
const b = await chromium.launch(LAUNCH); const p = await b.newPage();
for (const W of [800, 1366]) {
  const png = await p.evaluate(async ({ s, names, cw }) => {
    const load = x => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + x; });
    const im = await Promise.all(names.map(n => load(s[n]))); const ch = Math.round(cw * im[0].height / im[0].width);
    const c = document.createElement('canvas'); c.width = cw * 2 + 30; c.height = (ch + 22) * 2 + 10; const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.font = '14px monospace';
    names.forEach((n, i) => { const cx = 10 + (i % 2) * (cw + 10), cy = 4 + ((i / 2) | 0) * (ch + 22); x.fillStyle = '#fff'; x.fillText(n, cx, cy + 14); x.drawImage(im[i], cx, cy + 20, cw, ch); });
    return c.toDataURL('image/png').split(',')[1];
  }, { s: Object.fromEntries(Object.entries(shots[W]).map(([k, v]) => [k, v.toString('base64')])), names: ['current_reduced', 'three', 'three_pi', 'current_full'], cw: Math.min(W, 800) });
  fs.writeFileSync(path.join(out, `contact_${W}.png`), Buffer.from(png, 'base64'));
}
await b.close();
