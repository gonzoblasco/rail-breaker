// Pixel gates.
//   node tests/pixel-gate.mjs intro            A) replay evidence/turn11/intro_cap.js on the new build, compare with the turn-11 PNGs (800x450 and 1366x768)
//   node tests/pixel-gate.mjs oldnew <targets> B) same scripted session on the frozen original and on new builds, compare frame by frame
//      targets: comma list of reference,dist,single,dist-test   (default: reference,reference#2,dist,single,dist-test; the first one is the baseline,
//      'name#2' runs the same target again: original-vs-original shows how much noise the procedure itself has)
// Frames are PNG bytes from the same Chromium; equal bytes = equal pixels. On mismatch the pixels are decoded in the browser and counted.
import { chromium, LAUNCH, target, DETERMINISTIC, ROOT } from './lib.mjs';
import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] || 'intro';
const outRoot = process.env.OUT || path.join(ROOT, 'evidence/turn12');

async function pixelDiff(page, a, b) {
  return page.evaluate(async ([A, B]) => {
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
    const [ia, ib] = await Promise.all([load(A), load(B)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { size: [ia.width, ia.height, ib.width, ib.height] };
    const g = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
    const da = g(ia), db = g(ib); let n = 0, mx = 0;
    for (let k = 0; k < da.length; k += 4) { const d = Math.max(Math.abs(da[k] - db[k]), Math.abs(da[k + 1] - db[k + 1]), Math.abs(da[k + 2] - db[k + 2]), Math.abs(da[k + 3] - db[k + 3])); if (d) { n++; if (d > mx) mx = d; } }
    return { differingPixels: n, maxChannelDelta: mx, total: da.length / 4 };
  }, [a.toString('base64'), b.toString('base64')]);
}

// CSS animations/transitions run on the wall clock, not on the manual frame clock: the screenshot lands at a random point of
// them. The ORIGINAL game is not reproducible against itself because of this (frames 0,1,7,8 of the intro). `freeze` removes
// that one source of noise, identically on both sides, so that what is compared is only what the game draws.
const FREEZE_CSS = () => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); }); };

// ------------------------------------------------------------------ A) the turn-11 intro capture, replayed
async function introCapture(url, W, H, outDir, step = 0.5, freeze = false) {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(DETERMINISTIC); if (freeze) await p.addInitScript(FREEZE_CSS);
  await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__ts = 1000; (window.__test ? window.__test.startIntro : startIntro)(); window.__fr = () => { window.__ts += 1000 / 60; window.__cb(window.__ts); }; window.__fr(); });
  const files = []; const N = Math.round(15.5 / step);
  for (let i = 0; i <= N; i++) {
    const r = await p.evaluate(() => ({ t: +(window.__test ? window.__test.sceneT : sceneT).toFixed(2), scene: window.__dbg.scene }));
    const f = `f_${String(i).padStart(2, '0')}_${r.t.toFixed(1)}s.png`; files.push(f);
    await p.screenshot({ path: path.join(outDir, f) });
    if (i < N) await p.evaluate(n => { for (let k = 0; k < n; k++) window.__fr(); }, Math.round(step * 60));
    if (r.scene !== 'intro') break;
  }
  await b.close(); return { files, errs };
}

async function gateIntro() {
  const T = await target('dist-test'), O = await target('reference'); const report = []; let hard = true;
  const dc = await chromium.launch(LAUNCH); const dp = await dc.newPage();
  const say = l => { console.log(l); report.push(l); };
  for (const [W, H, refDir, tag] of [[800, 450, 'after', '800x450'], [1366, 768, 'after_1366', '1366x768']]) {
    // (1) literal gate: new build vs the PNGs archived at the end of turn 11 (up to 4 attempts: the wall-clock CSS noise hits a few frames at random)
    const covered = new Set(); let total = 0, firstSame = 0;
    for (let run = 1; run <= 4; run++) {
      const out = path.join(outRoot, `intro_${tag}_run${run}`);
      const { files, errs } = await introCapture(T.url + 'index.html', W, H, out); total = files.length;
      const bad = []; let same = 0;
      for (const f of files) {
        const rf = path.join(ROOT, 'evidence/turn11', refDir, f);
        if (!fs.existsSync(rf)) { bad.push(f + ' (no archived frame)'); continue; }
        if (fs.readFileSync(path.join(out, f)).equals(fs.readFileSync(rf))) { same++; covered.add(f); } else bad.push(f);
      }
      if (run === 1) firstSame = same;
      say(`[${tag}] literal run ${run}: ${same}/${files.length} byte-identical to evidence/turn11/${refDir}${bad.length ? '  (differ: ' + bad.join(' ') + ')' : ''}${errs.length ? '  PAGE ERRORS: ' + errs.join('|') : ''}`);
      if (same === files.length) break;
    }
    say(`[${tag}] literal coverage over the runs: ${covered.size}/${total} archived frames reproduced exactly by the new build`);
    hard &&= covered.size === total;
    // (2) frozen gate: original vs new with the same capture procedure and the CSS clock removed
    const outO = path.join(outRoot, `frozen_${tag}_original`), outN = path.join(outRoot, `frozen_${tag}_new`);
    const a = await introCapture(O.url, W, H, outO, 0.5, true), b = await introCapture(T.url + 'index.html', W, H, outN, 0.5, true);
    let same = 0; const bad = [];
    if (a.files.length !== b.files.length) bad.push(`frame count ${a.files.length} vs ${b.files.length}`);
    for (const f of a.files) { if (!b.files.includes(f)) { bad.push(f + ' (missing in new)'); continue; } const x = fs.readFileSync(path.join(outO, f)), y = fs.readFileSync(path.join(outN, f)); if (x.equals(y)) same++; else bad.push(f + ' ' + JSON.stringify(await pixelDiff(dp, x, y))); }
    say(`[${tag}] frozen gate (original vs new, same procedure): ${same}/${a.files.length} frames byte-identical${bad.length ? '\n   MISMATCH: ' + bad.join('\n   MISMATCH: ') : ''}; errors original/new: ${a.errs.length || 'none'}/${b.errs.length || 'none'}`);
    hard &&= same === a.files.length && a.files.length === b.files.length && !a.errs.length && !b.errs.length;
    // (3) baseline: is the ORIGINAL reproducible against itself under the frozen procedure?
    if (tag === '800x450') { const c = await introCapture(O.url, W, H, path.join(outRoot, `frozen_${tag}_original_again`), 0.5, true); let s2 = 0; for (const f of a.files) if (c.files.includes(f) && fs.readFileSync(path.join(outO, f)).equals(fs.readFileSync(path.join(outRoot, `frozen_${tag}_original_again`, f)))) s2++; say(`[${tag}] baseline: original vs original (frozen): ${s2}/${a.files.length} identical`); }
  }
  await dc.close(); T.close();
  fs.writeFileSync(path.join(outRoot, 'pixel_intro_report.txt'), report.join('\n') + '\n');
  console.log(hard ? 'GATE intro pixels: PASS' : 'GATE intro pixels: FAIL'); process.exit(hard ? 0 : 1);
}

// ------------------------------------------------------------------ B) scripted session, hook-free (only __dbg + DOM events), virtual timers
const VIRTUAL_TIMERS = () => {
  window.__timers = []; const real = window.setTimeout.bind(window);
  window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return window.__timers.length; };
  window.__real = real;
};
async function session(url, W, H) {
  const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(DETERMINISTIC); await p.addInitScript(VIRTUAL_TIMERS); await p.addInitScript(FREEZE_CSS);
  await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__ts = 1000; window.__cb(window.__ts); });
  const frames = [];
  const adv = n => p.evaluate(n => { for (let k = 0; k < n; k++) { window.__ts += 1000 / 60; const cb = window.__cb; cb(window.__ts); const due = window.__timers.filter(t => t.at <= window.__ts); window.__timers = window.__timers.filter(t => t.at > window.__ts); due.forEach(t => t.fn()); } }, n);
  const snap = async name => { frames.push({ name, buf: await p.screenshot() }); };
  const key = (code, on) => p.evaluate(([c, o]) => window.dispatchEvent(new KeyboardEvent(o ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })), [code, on]);
  const mouse = (type, x, y) => p.evaluate(([t, x, y]) => window.dispatchEvent(new MouseEvent(t, { clientX: x, clientY: y, button: 0, bubbles: true })), [type, x, y]);
  const dbg = (expr) => p.evaluate(new Function('return (' + expr + ')'));
  const sceneIs = s => p.evaluate(s => window.__dbg.scene === s, s);

  // 1) intro every second
  for (let i = 0; i < 16; i++) { await snap('intro_' + String(i).padStart(2, '0')); await adv(60); if (!(await sceneIs('intro'))) break; }
  // 2) menus
  await dbg("window.__dbg.act('toMenu')"); await adv(40); await snap('menu');
  await dbg("window.__dbg.act('levels')"); await adv(20); await snap('levels');
  // 3) zone 1: grace, move, swing, pause
  await dbg("window.__dbg.act('play',0)"); await adv(90); await snap('z1_grace');
  await key('KeyD', true); await adv(80); await snap('z1_run_right'); await key('KeyD', false); await key('KeyW', true); await adv(60); await key('KeyW', false);
  await mouse('mousemove', Math.round(W * 0.65), Math.round(H * 0.4)); await adv(2); await mouse('mousedown', Math.round(W * 0.65), Math.round(H * 0.4)); await adv(6); await snap('z1_swing'); await mouse('mouseup', 0, 0); await adv(40); await snap('z1_after_swing');
  await key('Escape', true); await key('Escape', false); await adv(10); await snap('z1_pause'); await key('Escape', true); await key('Escape', false); await adv(10);
  // 4) idle convoy crash -> fail screen
  let guard = 0; while (!(await sceneIs('fail')) && guard++ < 60) { await adv(60); if (guard === 8) await snap('z1_convoy_near'); if (guard === 16) await snap('z1_convoy_closer'); }
  await snap('fail_screen');
  // 5) win flow on zone 3 (forced win: result screen, medals, fireworks via virtual timers)
  await dbg("window.__dbg.act('play',2)"); await adv(30); await dbg("window.__dbg.winLevel()"); await adv(45); await snap('win_clear'); await adv(150); await snap('win_late');
  guard = 0; while (!(await sceneIs('result')) && guard++ < 20) await adv(30); await adv(10); await snap('result');
  // 6) ending cinematic (first 12 s, every 2 s)
  await dbg("window.__dbg.startEnding()"); for (let i = 0; i < 7; i++) { await adv(i ? 120 : 20); await snap('ending_' + i); }
  await b.close(); return { frames, errs };
}

async function gateOldNew() {
  const names = (process.argv[3] || 'reference,reference#2,dist,single,dist-test').split(',');
  const W = 800, H = 450, TOL = Math.round(W * H * 0.0001); const runs = {};
  for (const n of names) { const T = await target(n.split('#')[0]); const url = T.url + (T.url.startsWith('http') ? 'index.html' : ''); console.log('session on', n); runs[n] = await session(url, W, H); T.close(); }
  const base = names[0]; const dc = await chromium.launch(LAUNCH); const dp = await dc.newPage(); let allOk = true; const report = [];
  fs.mkdirSync(path.join(outRoot, 'oldnew'), { recursive: true });
  for (const f of runs[base].frames) fs.writeFileSync(path.join(outRoot, 'oldnew', `${base}_${f.name}.png`), f.buf);
  for (const n of names.slice(1)) {
    let same = 0, withinTol = 0; const bad = []; const A = runs[base].frames, B = runs[n].frames;
    if (A.length !== B.length) bad.push(`frame count ${A.length} vs ${B.length}`);
    for (let i = 0; i < Math.min(A.length, B.length); i++) {
      if (A[i].name !== B[i].name) { bad.push(`frame ${i} name ${A[i].name} vs ${B[i].name}`); continue; }
      if (A[i].buf.equals(B[i].buf)) same++; else {
        const d = await pixelDiff(dp, A[i].buf, B[i].buf); bad.push(A[i].name + ' ' + JSON.stringify(d)); fs.writeFileSync(path.join(outRoot, 'oldnew', `${n.replace('#', '_')}_${A[i].name}.png`), B[i].buf);
        if (d.differingPixels !== undefined && d.differingPixels <= TOL && d.maxChannelDelta <= 32) withinTol++;
      }
    }
    // Software rasteriser noise: even original-vs-original ('reference#2' below) is not always byte-identical, so the criterion is
    // "byte-identical, or at most TOL pixels (0.01% of the frame) off by at most 32/255 per channel", with the same rule applied to the baseline pair.
    const ok = same + withinTol === A.length && A.length === B.length && !runs[n].errs.length && !runs[base].errs.length; allOk &&= ok;
    const line = `${base} vs ${n}: ${same}/${A.length} frames byte-identical, ${withinTol} more within tolerance (<=${TOL}px, delta<=32) -> ${ok ? 'OK' : 'NOT OK'}; page errors: ${runs[n].errs.length || 'none'} (baseline ${runs[base].errs.length || 'none'})${bad.length ? '\n   MISMATCH: ' + bad.join('\n   MISMATCH: ') : ''}`;
    console.log(line); report.push(line);
  }
  await dc.close(); fs.writeFileSync(path.join(outRoot, 'pixel_oldnew_report.txt'), `frames: ${runs[base].frames.map(f => f.name).join(' ')}\n` + report.join('\n') + '\n');
  console.log(allOk ? 'GATE old-vs-new pixels: PASS' : 'GATE old-vs-new pixels: FAIL'); process.exit(allOk ? 0 : 1);
}

if (mode === 'intro') await gateIntro(); else await gateOldNew();
