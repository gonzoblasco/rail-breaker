// Gate C(a): path vertices the camera anchor crosses (s = 66..80) and the eye jump they predict: |n_after - n_before| * lat(t).
import { chromium, LAUNCH, target, DETERMINISTIC } from '../tests/lib.mjs';
import fs from 'node:fs';
const T = await target('dist-test'); const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: 800, height: 450 } });
await p.addInitScript(DETERMINISTIC); await p.goto(T.url + 'index.html?seed=1'); await p.waitForTimeout(500);
const pts = await p.evaluate(() => { window.__cb(1000); return window.__dbg.W.pts.slice(60, 84).map(q => [q.x, q.z]); }); await b.close(); T.close?.();
const raw = JSON.parse(fs.readFileSync('evidence/turn14c/raw_800x450_60hz.json')).rows;
const ez = t => { const e = Math.min(1, t / 14.2); return e * e * (3 - 2 * e); }, scOf = t => 66 + 14 * ez(t), latOf = t => 21 - 3 * ez(t);
console.log('vertex s | turn angle (deg) | t at crossing | lat | predicted eye jump (2*lat*sin(a/2)) | measured eye jump at that step');
for (let v = 67; v <= 79; v++) { const i = v - 60, a = pts[i - 1], c = pts[i], d = pts[i + 1];
  const a1 = Math.atan2(c[0] - a[0], c[1] - a[1]), a2 = Math.atan2(d[0] - c[0], d[1] - c[1]); let da = a2 - a1; da = Math.atan2(Math.sin(da), Math.cos(da));
  const k = raw.findIndex(r => scOf(r.t) >= v); const t = raw[k].t, lat = latOf(t), pred = 2 * lat * Math.sin(Math.abs(da) / 2);
  const meas = Math.hypot(raw[k].ex - raw[k - 1].ex, raw[k].ez - raw[k - 1].ez);
  console.log(`${v} | ${(da * 180 / Math.PI).toFixed(2)} | ${t.toFixed(2)} | ${lat.toFixed(2)} | ${pred.toFixed(3)} | ${meas.toFixed(3)}`); }
