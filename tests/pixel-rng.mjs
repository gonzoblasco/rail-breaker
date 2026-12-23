// Gate D (turn 13): before/after contact sheets and a per-frame list of every difference.
//   node tests/pixel-rng.mjs <800x450|1366x768> [outDir]
// before = the frozen original (reference/, turn 11 final, the old shared random stream); after = the current build with the separated streams.
// The scripted session is the one of tests/pixel-gate.mjs (35 frames: intro, menus, zone 1 play/swing/pause, convoy crash, win, result, ending), CSS clock frozen on both sides.
// Why 5 runs: a pixel can differ for three reasons and the test has to tell them apart.
//   noise    = original run twice (reference vs reference#2): the software rasteriser's own run-to-run noise
//   random   = new build run with 3 different seeds: the pixels that depend on the effects stream (particles, smoke, shake jitter, rubble layout, ...)
//   unexplained = pixels that differ before/after and are NOT within 24 px of a noise or random pixel  -> would be a real change
import { chromium, LAUNCH, target, DETERMINISTIC, ROOT } from './lib.mjs';
import fs from 'node:fs';
import path from 'node:path';

const [W, H] = (process.argv[2] || '800x450').split('x').map(Number);
const outDir = path.resolve(process.argv[3] || path.join(ROOT, 'evidence/turn13/pixels_' + W + 'x' + H)); fs.mkdirSync(outDir, { recursive: true });
const FREEZE_CSS = () => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); }); };
const VIRTUAL_TIMERS = () => { window.__timers = []; window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return window.__timers.length; }; };

const PIN = () => { window.__cb = null; window.requestAnimationFrame = cb => { window.__cb = cb; return 1; }; Math.random = () => 0.5; };   // original side of the pinned experiment
async function session(url, pin = false) {
  const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(pin ? PIN : DETERMINISTIC); await p.addInitScript(VIRTUAL_TIMERS); await p.addInitScript(FREEZE_CSS);
  await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__ts = 1000; window.__cb(window.__ts); });
  const frames = [];
  const adv = n => p.evaluate(n => { for (let k = 0; k < n; k++) { window.__ts += 1000 / 60; const cb = window.__cb; cb(window.__ts); const due = window.__timers.filter(t => t.at <= window.__ts); window.__timers = window.__timers.filter(t => t.at > window.__ts); due.forEach(t => t.fn()); } }, n);
  const meta = () => p.evaluate(() => { const t = window.__test; if (!t) return null; const g = t.gs; return { scene: g.scene, shake: +g.shake.toFixed(2), parts: g.parts.length, pops: g.pops.length, rubble: g.G ? g.G.rub.length : 0 }; });
  const snap = async name => { frames.push({ name, buf: await p.screenshot(), meta: await meta() }); };
  const key = (code, on) => p.evaluate(([c, o]) => window.dispatchEvent(new KeyboardEvent(o ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })), [code, on]);
  const mouse = (type, x, y) => p.evaluate(([t, x, y]) => window.dispatchEvent(new MouseEvent(t, { clientX: x, clientY: y, button: 0, bubbles: true })), [type, x, y]);
  const dbg = expr => p.evaluate(new Function('return (' + expr + ')'));
  const sceneIs = s => p.evaluate(s => window.__dbg.scene === s, s);
  for (let i = 0; i < 16; i++) { await snap('intro_' + String(i).padStart(2, '0')); await adv(60); if (!(await sceneIs('intro'))) break; }
  await dbg("window.__dbg.act('toMenu')"); await adv(40); await snap('menu');
  await dbg("window.__dbg.act('levels')"); await adv(20); await snap('levels');
  await dbg("window.__dbg.act('play',0)"); await adv(90); await snap('z1_grace');
  await key('KeyD', true); await adv(80); await snap('z1_run_right'); await key('KeyD', false); await key('KeyW', true); await adv(60); await key('KeyW', false);
  await mouse('mousemove', Math.round(W * 0.65), Math.round(H * 0.4)); await adv(2); await mouse('mousedown', Math.round(W * 0.65), Math.round(H * 0.4)); await adv(6); await snap('z1_swing'); await mouse('mouseup', 0, 0); await adv(40); await snap('z1_after_swing');
  await key('Escape', true); await key('Escape', false); await adv(10); await snap('z1_pause'); await key('Escape', true); await key('Escape', false); await adv(10);
  let guard = 0; while (!(await sceneIs('fail')) && guard++ < 60) { await adv(60); if (guard === 8) await snap('z1_convoy_near'); if (guard === 16) await snap('z1_convoy_closer'); }
  await snap('fail_screen');
  await dbg("window.__dbg.act('play',2)"); await adv(30); await dbg("window.__dbg.winLevel()"); await adv(45); await snap('win_clear'); await adv(150); await snap('win_late');
  guard = 0; while (!(await sceneIs('result')) && guard++ < 20) await adv(30); await adv(10); await snap('result');
  await dbg("window.__dbg.startEnding()"); for (let i = 0; i < 7; i++) { await adv(i ? 120 : 20); await snap('ending_' + i); }
  await b.close(); return { frames, errs };
}

const runs = {};
// Turn 18c: the 15 intro_* frames are compared against the APPROVED intro (reference/rail-breaker.intro-merged.html, tag intro-merged), opened with the same URL parameters as the build under test.
// The other 20 frames keep comparing against the frozen original. The bar is unchanged (byte-identical, or <= 0.01% of pixels off by <= 32/255).
// --control (negative control, gate B): the intro frames are compared against the FROZEN original instead (pre-fix); exits 0 only if ALL intro frames FAIL, proving the gate can see a changed intro.
const CONTROL = process.argv.includes('--control'), INTRO_REF = CONTROL ? 'reference' : 'reference-intro';
const isIntro = name => /^intro_/.test(name);
const group = (rows, ok) => { const g = { intro: { n: 0, bad: 0 }, other: { n: 0, bad: 0 } }; for (const r of rows) { const k = isIntro(r.name) ? g.intro : g.other; k.n++; if (!ok(r)) k.bad++; } return `intro ${g.intro.n - g.intro.bad}/${g.intro.n} ok, non-intro ${g.other.n - g.other.bad}/${g.other.n} ok`; };
if (process.argv.includes('--legacy')) {   // Gate A4: with the legacy switch on, the new build must draw exactly like the original -> same pixels (up to rasteriser noise)
  async function once(name, tgt, q) { const T = await target(tgt); const url = T.url + (T.url.startsWith('http') ? 'index.html' : '') + q; console.log('session', name, tgt, q); runs[name] = await session(url, false); T.close(); }
  await once('before', 'reference', ''); await once('before2', 'reference', ''); await once('legacy', 'dist-test', '?legacy=1');
  if (!CONTROL) await once('introRef', 'reference-intro', '?legacy=1');   // the approved intro, same ?legacy=1 as the build under test
  const dc2 = await chromium.launch(LAUNCH); const dp2 = await dc2.newPage(); const TOL2 = Math.round(W * H * 0.0001);
  const pd = (a, b) => dp2.evaluate(async ([A, B]) => { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; }); const [ia, ib] = await Promise.all([load(A), load(B)]); const g = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const da = g(ia), db = g(ib); let n = 0, mx = 0; for (let k = 0; k < da.length; k += 4) { const d = Math.max(Math.abs(da[k] - db[k]), Math.abs(da[k + 1] - db[k + 1]), Math.abs(da[k + 2] - db[k + 2])); if (d) { n++; if (d > mx) mx = d; } } return { px: n, maxDelta: mx }; }, [a.toString('base64'), b.toString('base64')]);
  let exact = 0, tol = 0, bad = []; const nz = [], res = [];
  for (let i = 0; i < runs.before.frames.length; i++) {
    const nm = runs.before.frames[i].name; const a = (isIntro(nm) && !CONTROL ? runs.introRef : runs.before).frames[i].buf, b = runs.legacy.frames[i].buf, c = runs.before2.frames[i].buf;
    if (a.equals(b)) { exact++; res.push({ name: nm, ok: true }); continue; }
    const d = await pd(a, b), base = a.equals(c) ? { px: 0 } : await pd(a, c); nz.push(`${nm} ${d.px}px d${d.maxDelta} (original-vs-original ${base.px}px)`);
    const okF = d.px <= TOL2 && d.maxDelta <= 32; res.push({ name: nm, ok: okF }); if (okF) tol++; else bad.push(nm + ' ' + d.px + 'px d' + d.maxDelta);
  }
  console.log(`legacy switch ON vs original, ${W}x${H}: ${exact}/${runs.before.frames.length} byte-identical, ${tol} more within tolerance (<=${TOL2}px, delta<=32)` + (nz.length ? ': ' + nz.join('; ') : '') + (bad.length ? '\nFAIL: ' + bad.join(', ') : '') + '; page errors ' + (runs.legacy.errs.length || 'none'));
  const introRes = res.filter(r => isIntro(r.name)), introAllFail = introRes.length > 0 && introRes.every(r => !r.ok);
  console.log(`A4 by group (${CONTROL ? 'CONTROL: intro vs the FROZEN original' : 'intro vs the approved intro, rest vs the frozen original'}): ${group(res, r => r.ok)}`);
  if (CONTROL) { console.log(`A4 negative control: ${introRes.filter(r => !r.ok).length}/${introRes.length} intro frames fail against the frozen original => ${introAllFail ? 'PASS (the gate detects the changed intro)' : 'FAIL (the gate would NOT detect it)'}`); await dc2.close(); process.exit(introAllFail ? 0 : 1); }
  await dc2.close(); process.exit(bad.length || runs.legacy.errs.length ? 1 : 0);
}
const plan = [['before', 'reference', '', false], ['before2', 'reference', '', false], ['after1', 'dist-test', '?seed=1', false], ['after2', 'dist-test', '?seed=2', false], ['after3', 'dist-test', '?seed=3', false],
  ['pinBefore', 'reference', '', true], ['pinAfter', 'dist-test', '?pin=0.5', true]];
async function run(name, tgt, q, pin) { const T = await target(tgt); const url = T.url + (T.url.startsWith('http') ? 'index.html' : '') + q; console.log('session', name, tgt, q); runs[name] = await session(url, pin); T.close(); }
for (const [name, tgt, q, pin] of plan) await run(name, tgt, q, pin);
if (!CONTROL) await run('pinIntroRef', 'reference-intro', '?pin=0.5', true);   // the approved intro under the same pinned procedure and ?pin=0.5 as the build under test
const dc = await chromium.launch(LAUNCH); const dp = await dc.newPage();
// analysis in the page: pixel masks from the PNG bytes
const analyse = (set) => dp.evaluate(async (S) => {
  const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
  const px = async s => { const i = await load(s); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: x.getImageData(0, 0, i.width, i.height).data }; };
  const [B, B2, A1, A2, A3] = await Promise.all([S.before, S.before2, S.after1, S.after2, S.after3].map(px));
  const n = B.w * B.h; const diff = (X, Y, t) => { const m = new Uint8Array(n); for (let i = 0; i < n; i++) { const k = i * 4; if (Math.max(Math.abs(X.d[k] - Y.d[k]), Math.abs(X.d[k + 1] - Y.d[k + 1]), Math.abs(X.d[k + 2] - Y.d[k + 2])) > t) m[i] = 1; } return m; };
  const on = diff(B, A1, 0), noise = diff(B, B2, 0), r1 = diff(A1, A2, 0), r2 = diff(A1, A3, 0), r3 = diff(A2, A3, 0);
  const R = 24, near = new Uint8Array(n), seeds = new Uint8Array(n); let cnt = { on: 0, noise: 0, random: 0, unexpl: 0 };
  for (let i = 0; i < n; i++) if (noise[i] || r1[i] || r2[i] || r3[i]) seeds[i] = 1;
  // separable box dilation by R
  const tmp = new Uint8Array(n);
  for (let y = 0; y < B.h; y++) { let last = -1e9; for (let x = 0; x < B.w; x++) { if (seeds[y * B.w + x]) last = x; if (x - last <= R) tmp[y * B.w + x] = 1; } last = 1e9; for (let x = B.w - 1; x >= 0; x--) { if (seeds[y * B.w + x]) last = x; if (last - x <= R) tmp[y * B.w + x] = 1; } }
  for (let x = 0; x < B.w; x++) { let last = -1e9; for (let y = 0; y < B.h; y++) { if (tmp[y * B.w + x]) last = y; if (y - last <= R) near[y * B.w + x] = 1; } last = 1e9; for (let y = B.h - 1; y >= 0; y--) { if (tmp[y * B.w + x]) last = y; if (last - y <= R) near[y * B.w + x] = 1; } }
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; const hl = document.createElement('canvas'); hl.width = B.w; hl.height = B.h; const hx = hl.getContext('2d'); const id = hx.createImageData(B.w, B.h);
  for (let i = 0; i < n; i++) {
    const k = i * 4; const g = (B.d[k] + B.d[k + 1] + B.d[k + 2]) / 3 * 0.35 + 30; id.data[k] = id.data[k + 1] = id.data[k + 2] = g; id.data[k + 3] = 255;
    if (on[i]) cnt.on++; if (noise[i]) cnt.noise++; if (r1[i] || r2[i] || r3[i]) cnt.random++;
    if (on[i] && !near[i]) { cnt.unexpl++; const x = i % B.w, y = (i / B.w) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); id.data[k] = 255; id.data[k + 1] = 40; id.data[k + 2] = 40; }
    else if (on[i]) { id.data[k] = 255; id.data[k + 1] = 190; id.data[k + 2] = 0; }
    else if (noise[i]) { id.data[k] = 120; id.data[k + 1] = 120; id.data[k + 2] = 255; }
  }
  hx.putImageData(id, 0, 0);
  return { ...cnt, bbox: cnt.unexpl ? [x0, y0, x1, y1] : null, total: n, mask: hl.toDataURL('image/png').split(',')[1] };
}, set);

const names = runs.before.frames.map(f => f.name); const rows = []; let unexplainedFrames = 0, differing = 0, identical = 0;
fs.mkdirSync(path.join(outDir, 'diff'), { recursive: true });
for (let i = 0; i < names.length; i++) {
  const set = {}; for (const k of Object.keys(runs)) set[k] = runs[k].frames[i].buf.toString('base64');
  const same = runs.before.frames[i].buf.equals(runs.after1.frames[i].buf);
  const m = runs.after1.frames[i].meta;
  if (same) { identical++; rows.push({ frame: names[i], status: 'identical' }); continue; }
  const a = await analyse(set); differing++;
  fs.writeFileSync(path.join(outDir, 'diff', names[i] + '.png'), Buffer.from(a.mask, 'base64'));
  const unexplained = a.unexpl > 0; if (unexplained) unexplainedFrames++;
  rows.push({ frame: names[i], status: unexplained ? 'UNEXPLAINED' : 'random/noise only', differingPixels: a.on, ofTotal: a.total, pctOfFrame: +(100 * a.on / a.total).toFixed(3), originalNoisePx: a.noise, randomDependentPx: a.random, unexplainedPx: a.unexpl, unexplainedBBox: a.bbox, newBuildState: m });
}
// pinned experiment: every random draw = 0.5 on both sides -> before and after must be identical (up to rasteriser noise), whatever the effects code does
const pinRows = []; let pinBad = 0, pinNoiseRun = null;
const pixelDiff = (a, b) => dp.evaluate(async ([A, B]) => {
  const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
  const [ia, ib] = await Promise.all([load(A), load(B)]); const g = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
  const da = g(ia), db = g(ib); let n = 0, mx = 0; for (let k = 0; k < da.length; k += 4) { const d = Math.max(Math.abs(da[k] - db[k]), Math.abs(da[k + 1] - db[k + 1]), Math.abs(da[k + 2] - db[k + 2])); if (d) { n++; if (d > mx) mx = d; } } return { px: n, maxDelta: mx }; }, [a.toString('base64'), b.toString('base64')]);
for (let i = 0; i < names.length; i++) {
  const a = (isIntro(names[i]) && !CONTROL ? runs.pinIntroRef : runs.pinBefore).frames[i].buf, b = runs.pinAfter.frames[i].buf;
  if (a.equals(b)) { pinRows.push({ frame: names[i], px: 0, maxDelta: 0 }); continue; }
  pinRows.push({ frame: names[i], ...(await pixelDiff(a, b)) });
}
const TOL = Math.round(W * H * 0.0001);
let pinExact = pinRows.filter(r => r.px === 0).length; const pinOff = pinRows.filter(r => r.px > 0);
if (pinOff.length) { await run('pinBefore2', 'reference', '', true); }   // baseline: how much does the ORIGINAL differ from itself under the same pinned procedure
const pinNoise = pinOff.length ? await Promise.all(names.map(async (n, i) => { const a = runs.pinBefore.frames[i].buf, b = runs.pinBefore2.frames[i].buf; return a.equals(b) ? { px: 0, maxDelta: 0 } : pixelDiff(a, b); })) : [];
for (const r of pinOff) { const i = names.indexOf(r.frame); r.baselineNoisePx = isIntro(r.frame) && !CONTROL ? 'n/a' : pinNoise[i].px; r.ok = r.px <= TOL && r.maxDelta <= 32; if (!r.ok) pinBad++; }

// contact sheets: before | after, 3 pairs per row, red frame label = differs
const sheet = await dp.evaluate(async ({ pairs, cols, cw }) => {
  const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
  const imgs = await Promise.all(pairs.flatMap(p => [load(p.b), load(p.a)]));
  const ch = Math.round(cw * imgs[0].height / imgs[0].width), pad = 6, lab = 16, cellW = cw * 2 + pad * 3, cellH = ch + lab + pad;
  const rowsN = Math.ceil(pairs.length / cols); const c = document.createElement('canvas'); c.width = cellW * cols; c.height = cellH * rowsN; const x = c.getContext('2d');
  x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.font = '12px monospace';
  pairs.forEach((p, i) => { const cx = (i % cols) * cellW, cy = ((i / cols) | 0) * cellH; x.drawImage(imgs[i * 2], cx + pad, cy + lab, cw, ch); x.drawImage(imgs[i * 2 + 1], cx + pad * 2 + cw, cy + lab, cw, ch); x.fillStyle = p.same ? '#9f9' : '#fa0'; x.fillText((p.same ? '= ' : '≠ ') + p.name + (p.same ? '' : '  ' + p.info), cx + pad, cy + 12); });
  return c.toDataURL('image/png').split(',')[1];
}, { pairs: names.map((n, i) => ({ name: n, b: runs.before.frames[i].buf.toString('base64'), a: runs.after1.frames[i].buf.toString('base64'), same: rows[i].status === 'identical', info: rows[i].status === 'identical' ? '' : rows[i].differingPixels + 'px' })), cols: 2, cw: Math.round(Math.min(W, 800) * 0.5) });
fs.writeFileSync(path.join(outDir, `contact_${W}x${H}_before_after.png`), Buffer.from(sheet, 'base64'));
for (const [k, r] of Object.entries(runs)) for (const f of r.frames) { fs.mkdirSync(path.join(outDir, k), { recursive: true }); fs.writeFileSync(path.join(outDir, k, f.name + '.png'), f.buf); }
const report = { pinned: { rule: 'every random draw = 0.5 in both builds; frame must be byte-identical or <= ' + TOL + ' px off by <= 32/255', identical: pinExact, ofFrames: names.length, offFrames: pinOff, failing: pinBad }, resolution: `${W}x${H}`, frames: names.length, identical, differing, framesWithUnexplainedDifferences: unexplainedFrames, pageErrors: Object.fromEntries(Object.entries(runs).map(([k, r]) => [k, r.errs.length])), rows };
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 1));
console.log(`${W}x${H}: ${identical}/${names.length} frames byte-identical before vs after; ${differing} differ; ${unexplainedFrames} with unexplained pixels`);
for (const r of rows) if (r.status !== 'identical') console.log('  ' + r.frame.padEnd(16), r.status.padEnd(18), r.differingPixels + 'px (' + r.pctOfFrame + '%)', 'noise ' + r.originalNoisePx, 'random ' + r.randomDependentPx, 'unexplained ' + r.unexplainedPx, JSON.stringify(r.newBuildState));
console.log(`pinned experiment (all random draws = 0.5, both builds): ${pinExact}/${names.length} byte-identical` + (pinOff.length ? `; off: ` + pinOff.map(r => `${r.frame} ${r.px}px d${r.maxDelta} (original-vs-original noise ${r.baselineNoisePx}px)${r.ok ? '' : ' FAIL'}`).join(', ') : '') + (pinBad ? '  => FAIL' : '  => PASS'));
const pinRes = pinRows.map(r => ({ name: r.frame, ok: r.px === 0 || r.ok === true })), introPin = pinRes.filter(r => isIntro(r.name)), introAllFailD = introPin.length > 0 && introPin.every(r => !r.ok);
console.log(`D by group (${CONTROL ? 'CONTROL: intro vs the FROZEN original' : 'intro vs the approved intro, rest vs the frozen original'}): ${group(pinRes, r => r.ok)}`);
if (CONTROL) { console.log(`D negative control: ${introPin.filter(r => !r.ok).length}/${introPin.length} intro frames fail against the frozen original => ${introAllFailD ? 'PASS (the gate detects the changed intro)' : 'FAIL (the gate would NOT detect it)'}`); await dc.close(); process.exit(introAllFailD ? 0 : 1); }
await dc.close(); process.exit(pinBad ? 1 : 0);
