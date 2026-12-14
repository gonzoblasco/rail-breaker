// Turn 14c diagnosis harness (read-only: touches nothing in src/). Steps the zone 1 intro with a FIXED simulated clock and records the camera.
//   node tools/intro-pan-diag.mjs <WxH> <stepMs> <out.json>      (needs dist-test; software rendering, only relative numbers)
import { chromium, LAUNCH, target, DETERMINISTIC } from '../tests/lib.mjs';
import fs from 'node:fs';
const [W, H] = (process.argv[2] || '800x450').split('x').map(Number), stepMs = +(process.argv[3] || 1000 / 60), out = process.argv[4] || 'out.json';
const VIRTUAL_TIMERS = () => { window.__timers = []; window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return window.__timers.length; }; };
const FREEZE_CSS = () => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); }); };
const T = await target('dist-test'); const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: W, height: H } });
await p.addInitScript(DETERMINISTIC); await p.addInitScript(VIRTUAL_TIMERS); await p.addInitScript(FREEZE_CSS);
await p.goto(T.url + 'index.html?seed=1'); await p.waitForTimeout(500);
const rows = await p.evaluate(stepMs => {
  window.__ts = 1000; window.__cb(window.__ts);
  const t = window.__test, d = window.__dbg, rows = [];
  const P = (x, y, z) => { const q = t.proj(x, y, z); return q ? [q.x, q.y] : null; };
  const pathAt = (s) => { const pts = d.W.pts, i = Math.floor(s), f = s - i, a = pts[i], c = pts[i + 1]; return { x: a.x + (c.x - a.x) * f, z: a.z + (c.z - a.z) * f }; };
  for (let k = 0; k < 4000; k++) {
    if (d.scene !== 'intro') break;
    const IS = t.IS, c = d.cam, F = IS.front, tr = pathAt(F), o = IS.obs[0], o2 = IS.obs[2];
    rows.push({ k, t: t.sceneT, ex: c.ex, ey: c.ey, ez: c.ez, tx: c.tx, ty: c.ty, tz: c.tz, front: F, trx: tr.x, trz: tr.z,
      loco: P(tr.x, 2, tr.z), anchor: P(o.x, 0, o.z), anchor2: P(o2.x, 0, o2.z), shake: t.gs.shake });
    window.__ts += stepMs; window.__cb(window.__ts);
    const due = window.__timers.filter(q => q.at <= window.__ts); window.__timers = window.__timers.filter(q => q.at > window.__ts); due.forEach(q => q.fn());
  }
  return rows;
}, stepMs);
fs.writeFileSync(out, JSON.stringify({ W, H, stepMs, rows })); console.log(W + 'x' + H, 'step', stepMs.toFixed(2), 'ms:', rows.length, 'rows, last t', rows.at(-1).t.toFixed(2));
await b.close(); T.close?.();
