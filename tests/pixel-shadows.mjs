// Gate A3 (turn 14b): 35-frame scripted session (same as tests/pixel-rng.mjs) of the branch build with the flag OFF vs the build of tag step1-after-rng.
//   node tests/pixel-shadows.mjs <step1 dist-test folder> [800x450] [outDir]
// criterion (turn 12): byte-identical, or at most 36 px (0.01% at 800x450) off by at most 32/255; the SAME criterion must hold for the step1 build against itself (noise baseline).
import { chromium, LAUNCH, serve, target, DETERMINISTIC, ROOT } from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path';
const step1 = path.resolve(process.argv[2]); const [W, H] = (process.argv[3] || '800x450').split('x').map(Number); const outDir = path.resolve(process.argv[4] || path.join(ROOT, 'evidence/turn14b/pixels'));
fs.mkdirSync(outDir, { recursive: true });
const FREEZE = () => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); });
const VT = () => { window.__timers = []; window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return window.__timers.length; }; };
async function session(url) {
  const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(DETERMINISTIC); await p.addInitScript(VT); await p.addInitScript(FREEZE);
  await p.goto(url); await p.waitForTimeout(500); await p.evaluate(() => { window.__ts = 1000; window.__cb(window.__ts); });
  const frames = [];
  const adv = n => p.evaluate(n => { for (let k = 0; k < n; k++) { window.__ts += 1000 / 60; const cb = window.__cb; cb(window.__ts); const due = window.__timers.filter(t => t.at <= window.__ts); window.__timers = window.__timers.filter(t => t.at > window.__ts); due.forEach(t => t.fn()); } }, n);
  const snap = async name => { frames.push({ name, buf: await p.screenshot() }); };
  const key = (code, on) => p.evaluate(([c, o]) => window.dispatchEvent(new KeyboardEvent(o ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })), [code, on]);
  const mouse = (type, x, y) => p.evaluate(([t, x, y]) => window.dispatchEvent(new MouseEvent(t, { clientX: x, clientY: y, button: 0, bubbles: true })), [type, x, y]);
  const dbg = expr => p.evaluate(new Function('return (' + expr + ')')); const sceneIs = s => p.evaluate(s => window.__dbg.scene === s, s);
  for (let i = 0; i < 16; i++) { await snap('intro_' + String(i).padStart(2, '0')); await adv(60); if (!(await sceneIs('intro'))) break; }
  await dbg("window.__dbg.act('toMenu')"); await adv(40); await snap('menu'); await dbg("window.__dbg.act('levels')"); await adv(20); await snap('levels');
  await dbg("window.__dbg.act('play',0)"); await adv(90); await snap('z1_grace');
  await key('KeyD', true); await adv(80); await snap('z1_run_right'); await key('KeyD', false); await key('KeyW', true); await adv(60); await key('KeyW', false);
  await mouse('mousemove', Math.round(W * 0.65), Math.round(H * 0.4)); await adv(2); await mouse('mousedown', Math.round(W * 0.65), Math.round(H * 0.4)); await adv(6); await snap('z1_swing'); await mouse('mouseup', 0, 0); await adv(40); await snap('z1_after_swing');
  await key('Escape', true); await key('Escape', false); await adv(10); await snap('z1_pause'); await key('Escape', true); await key('Escape', false); await adv(10);
  let g = 0; while (!(await sceneIs('fail')) && g++ < 60) { await adv(60); if (g === 8) await snap('z1_convoy_near'); if (g === 16) await snap('z1_convoy_closer'); } await snap('fail_screen');
  await dbg("window.__dbg.act('play',2)"); await adv(30); await dbg("window.__dbg.winLevel()"); await adv(45); await snap('win_clear'); await adv(150); await snap('win_late');
  g = 0; while (!(await sceneIs('result')) && g++ < 20) await adv(30); await adv(10); await snap('result');
  await dbg("window.__dbg.startEnding()"); for (let i = 0; i < 7; i++) { await adv(i ? 120 : 20); await snap('ending_' + i); }
  await b.close(); return { frames, errs };
}
const S1 = await serve(step1), BR = await target('dist-test'); const U = (t, q) => t.url + 'index.html?seed=1' + q;
const runs = {}; for (const [n, t, q] of [['step1', S1, ''], ['step1_again', S1, ''], ['flagOff', BR, ''], ['flagOn', BR, '&shadows=1']]) { console.log('session', n); runs[n] = await session(U(t, q)); }
S1.close(); BR.close();
const dc = await chromium.launch(LAUNCH); const dp = await dc.newPage(); const TOL = Math.round(W * H * 0.0001), tol36 = 36;
const pd = (a, b) => dp.evaluate(async ([A, B]) => { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; }); const [ia, ib] = await Promise.all([load(A), load(B)]); const g = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const da = g(ia), db = g(ib); let n = 0, mx = 0; for (let k = 0; k < da.length; k += 4) { const d = Math.max(Math.abs(da[k] - db[k]), Math.abs(da[k + 1] - db[k + 1]), Math.abs(da[k + 2] - db[k + 2])); if (d) { n++; if (d > mx) mx = d; } } return { px: n, maxDelta: mx }; }, [a.toString('base64'), b.toString('base64')]);
const cmp = async (A, B) => { let exact = 0, within = 0; const off = []; for (let i = 0; i < A.frames.length; i++) { if (A.frames[i].buf.equals(B.frames[i].buf)) { exact++; continue; } const d = await pd(A.frames[i].buf, B.frames[i].buf); if (d.px <= tol36 && d.maxDelta <= 32) within++; else off.push(`${A.frames[i].name} ${d.px}px d${d.maxDelta}`); } return { frames: A.frames.length, exact, within, off }; };
const base = await cmp(runs.step1, runs.step1_again), off = await cmp(runs.step1, runs.flagOff), on = await cmp(runs.step1, runs.flagOn);
const ok = off.off.length === 0 && base.off.length === 0 && !runs.flagOff.errs.length && !runs.step1.errs.length;
console.log(`noise baseline (step1 vs step1 again): ${base.exact}/${base.frames} identical, ${base.within} within tolerance, off: ${base.off.join(', ') || 'none'}`);
console.log(`FLAG OFF vs step1: ${off.exact}/${off.frames} identical, ${off.within} within tolerance (<=36 px, delta<=32), off: ${off.off.join(', ') || 'none'}; page errors ${runs.flagOff.errs.length || 'none'}`);
console.log(`(info) FLAG ON vs step1: ${on.exact}/${on.frames} identical, ${on.within} within tolerance, ${on.off.length} frames differ more: ${on.off.join(', ')}`);
console.log(ok ? 'GATE A3: PASS' : 'GATE A3: FAIL');
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({ base, off, on, ok }, null, 1)); await dc.close(); process.exit(ok ? 0 : 1);
