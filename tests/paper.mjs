// Turn 18: Paper diorama measurements (gates C, D, E of evidence/turn18/GATES.md) + Original-vs-paper contact sheets.
//   node tests/paper.mjs <outDir> [800x450]      (needs `npm run build:test`; run once per size)
// One deterministic session per style (?style=<id>, test builds only): same script, same virtual clock -> frames are comparable.
//   C  switching Original -> paper -> Original through the Settings select returns the Original frame; reload keeps the choice.
//   D  contrast on RENDERED frames: outline vs the two ground colours of the frame; every visible text element vs its rendered background.
//   E  zone(Z) returns the same object on every call (no allocation per frame).
import { chromium, LAUNCH, target, DETERMINISTIC, ROOT } from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path';
const out = path.resolve(process.argv[2] || path.join(ROOT, 'evidence/turn18')); const [W, H] = (process.argv[3] || '800x450').split('x').map(Number); fs.mkdirSync(out, { recursive: true });
const FREEZE = () => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); });
const VT = () => { window.__timers = []; window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return window.__timers.length; }; };
const KEY = 'railbreaker.prefs.v1';
const T = await target('dist-test'); const b = await chromium.launch(LAUNCH);
const results = { size: `${W}x${H}`, gates: {} }; const log = (...a) => console.log(...a);

const gatherTexts = () => {   // visible text nodes with their tight rectangle and computed colour, collected at the instant of the screenshot
  const res = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    const t = n.textContent.trim(); const e = n.parentElement; if (!t || !e || ['SCRIPT', 'STYLE', 'OPTION', 'TEXTAREA', 'SELECT'].includes(e.tagName)) continue;
    let hidden = false; for (let a = e; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) { hidden = true; break; } } if (hidden) continue;
    const r = document.createRange(); r.selectNodeContents(n); const q = r.getBoundingClientRect(); if (q.width < 2 || q.height < 2) continue;
    { const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}#ui,#hud,#fx,#flash,canvas{pointer-events:none!important}'; document.head.appendChild(st); const top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); st.remove(); if (top && top !== e && !e.contains(top) && !top.contains(e)) continue; }   // covered by another element: not visible
    const cs = getComputedStyle(e); const m = cs.color.match(/[\d.]+/g).map(Number); res.push({ t: t.slice(0, 36), x: q.x, y: q.y, w: q.width, h: q.height, c: [m[0], m[1], m[2]], a: m[3] === undefined ? 1 : m[3], fs: parseFloat(cs.fontSize), tag: e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).split(' ')[0] : '') });
  } return res;
};

async function boot(p, url) { await p.goto(url); await p.waitForTimeout(500); await p.evaluate(() => { window.__ts = 1000; window.__cb(window.__ts); }); }
function driver(p) {
  const adv = n => p.evaluate(n => { for (let k = 0; k < n; k++) { window.__ts += 1000 / 60; const cb = window.__cb; cb(window.__ts); const due = window.__timers.filter(t => t.at <= window.__ts); window.__timers = window.__timers.filter(t => t.at > window.__ts); due.forEach(t => t.fn()); } }, n);
  const redraw = () => p.evaluate(() => { window.__cb(window.__ts); });   // same virtual time: a re-render without advancing the simulation
  const dbg = expr => p.evaluate(new Function('return (' + expr + ')'));
  const key = (c, on) => p.evaluate(([c, o]) => window.dispatchEvent(new KeyboardEvent(o ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })), [c, on]);
  const sceneIs = s => p.evaluate(s => window.__dbg.scene === s, s);
  return { adv, redraw, dbg, key, sceneIs };
}
async function newPage() { const p = await b.newPage({ viewport: { width: W, height: H } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(DETERMINISTIC); await p.addInitScript(VT); await p.addInitScript(FREEZE); return { p, errs }; }

/** the scripted session of one style: menu, Settings, levels, zones 1-6 (grace + running), pause, result */
async function session(style) {
  const { p, errs } = await newPage(); const d = driver(p); const frames = {}; const zones = [];
  const snap = async name => { const buf = await p.screenshot(); frames[name] = { buf, texts: await p.evaluate(gatherTexts) }; };
  await boot(p, T.url + 'index.html?seed=1&style=' + style);
  for (let i = 0; i < 16 && (await d.sceneIs('intro')); i++) await d.adv(60);
  await d.dbg("window.__dbg.act('toMenu')"); await d.adv(40); await snap('menu');
  await d.dbg("window.__dbg.act('settings')"); await d.adv(5); await snap('settings');
  await d.dbg("window.__dbg.act('toMenu')"); await d.adv(5); await d.dbg("window.__dbg.act('start')"); await d.adv(20); await snap('levels');
  await d.dbg("window.__dbg.act('toMenu')"); await d.adv(5); await d.dbg("window.__dbg.act('how')"); await d.adv(5); await snap('how');
  await d.dbg("window.__dbg.act('toMenu')"); await d.adv(5); await d.dbg("window.__dbg.act('log')"); await d.adv(5); await snap('log');
  for (let i = 0; i < 6; i++) {
    await d.dbg("window.__dbg.act('toMenu')"); await d.adv(30); await d.dbg(`window.__dbg.act('play',${i})`); await d.adv(90); await snap(`z${i + 1}_grace`);
    await d.key('KeyD', true); await d.adv(70); await d.key('KeyD', false); await snap(`z${i + 1}_run`);
    zones.push(await p.evaluate(() => { const Z = window.__test.gs.W.Z; const th = window.__test.theme; const a = th.zone(Z), c = th.zone(Z); return { name: Z.name, g1: Z.g1, g2: Z.g2, rg1: a.g1, rg2: a.g2, rsky: a.sky, rhor: a.hor, same: a === c }; }));
    if (i === 0) { await d.key('Escape', true); await d.key('Escape', false); await d.adv(10); await snap('pause'); await d.key('Escape', true); await d.key('Escape', false); await d.adv(10); }
  }
  await d.dbg("window.__dbg.act('play',0)"); await d.adv(30); await d.dbg('window.__dbg.winLevel()'); let g = 0; while (!(await d.sceneIs('result')) && g++ < 30) await d.adv(30); await d.adv(10); await snap('result');
  await d.dbg("window.__dbg.act('toMenu')"); await d.adv(30); await d.dbg("window.__dbg.act('play',0)"); g = 0; while (!(await d.sceneIs('fail')) && g++ < 80) await d.adv(60); await d.adv(10); await snap('fail');
  const th = await p.evaluate(() => ({ id: window.__test.theme.id, outline: window.__test.theme.fx.outlineColor, ow: window.__test.theme.fx.outlineWidth }));
  await p.close(); return { frames, errs, zones, th };
}

// ---- in-page analysis of a PNG: dominant ground colours, outline-colour pixels, text contrast ----
const dp = await b.newPage();
const analyse = (buf, texts, outlineHex, W, H) => dp.evaluate(async ([B64, texts, outlineHex, W, H]) => {
  const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
  const im = await load(B64); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, im.width, im.height).data;
  const lum = (r, g, b) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const cr = (a, b) => { const x = lum(...a), y = lum(...b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const hex = a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join('');
  // ground: the two most common colours of the bottom band
  const hist = new Map(); for (let yy = Math.floor(H * .78); yy < H; yy++) for (let xx = 0; xx < W; xx++) { const k = (yy * im.width + xx) * 4; const key = D[k] << 16 | D[k + 1] << 8 | D[k + 2]; hist.set(key, (hist.get(key) || 0) + 1); }
  const top = [...hist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, n]) => ({ rgb: [k >> 16 & 255, k >> 8 & 255, k & 255], n }));
  const o = [1, 3, 5].map(i => parseInt(outlineHex.slice(i, i + 2), 16)); let oc = 0; for (let k = 0; k < D.length; k += 4) if (Math.abs(D[k] - o[0]) <= 6 && Math.abs(D[k + 1] - o[1]) <= 6 && Math.abs(D[k + 2] - o[2]) <= 6) oc++;
  const ground = top.map(t => ({ hex: hex(t.rgb), share: +(t.n / (W * H * .22)).toFixed(3), vsOutline: +cr(t.rgb, o).toFixed(2) }));
  // text: background = most common colour in the glyph rectangle that is not close to the text colour
  const tx = [];
  for (const t of texts) {
    const x0 = Math.max(0, Math.floor(t.x)), y0 = Math.max(0, Math.floor(t.y)), x1 = Math.min(im.width, Math.ceil(t.x + t.w)), y1 = Math.min(im.height, Math.ceil(t.y + t.h)); if (x1 <= x0 || y1 <= y0) continue;
    const h = new Map(); for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { const k = (yy * im.width + xx) * 4; if (Math.max(Math.abs(D[k] - t.c[0]), Math.abs(D[k + 1] - t.c[1]), Math.abs(D[k + 2] - t.c[2])) <= 6) continue; const key = D[k] << 16 | D[k + 1] << 8 | D[k + 2]; h.set(key, (h.get(key) || 0) + 1); }
    if (!h.size) continue; const bg = [...h.entries()].sort((a, b) => b[1] - a[1])[0][0]; const B = [bg >> 16 & 255, bg >> 8 & 255, bg & 255];
    const fg = t.a < 1 ? t.c.map((v, i) => Math.round(v * t.a + B[i] * (1 - t.a))) : t.c;
    tx.push({ t: t.t, tag: t.tag, fs: t.fs, fg: hex(fg), bg: hex(B), cr: +cr(fg, B).toFixed(2) });
  }
  return { ground, outlinePx: oc, text: tx };
}, [buf.toString('base64'), texts, outlineHex, W, H]);

// ================= styles =================
log('session original'); const A = await session('original'); log('session paper'); const P = await session('paper');
results.pageErrors = { original: A.errs, paper: P.errs };

// ---- contact sheets (Original | paper), per frame + one overview ----
const names = Object.keys(A.frames);
const sheet = await dp.evaluate(async ([pairs, W, H]) => {
  const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
  const out = {}; const imgs = await Promise.all(pairs.map(async ([n, a, b]) => [n, await load(a), await load(b)]));
  for (const [n, a, b] of imgs) { const c = document.createElement('canvas'); c.width = a.width * 2 + 12; c.height = a.height + 26; const x = c.getContext('2d'); x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height); x.drawImage(a, 0, 26); x.drawImage(b, a.width + 12, 26); x.fillStyle = '#fff'; x.font = 'bold 16px sans-serif'; x.fillText('Original  -  ' + n, 8, 18); x.fillText('Paper diorama  -  ' + n, a.width + 20, 18); out[n] = c.toDataURL('image/png').split(',')[1]; }
  const order = ['levels', 'how', 'log', 'fail', 'z1_run', 'z2_run', 'z3_run', 'z4_run', 'z5_run', 'z6_run', 'menu', 'settings', 'pause', 'result']; const cw = Math.round(W * .5), ch = Math.round(H * .5), cols = 2, rows = Math.ceil(order.length / cols);
  const c = document.createElement('canvas'); c.width = cols * (cw * 2 + 20) + 10; c.height = rows * (ch + 32) + 10; const x = c.getContext('2d'); x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height); x.font = 'bold 14px sans-serif';
  order.forEach((n, i) => { const f = imgs.find(q => q[0] === n); if (!f) return; const ox = 10 + (i % cols) * (cw * 2 + 20), oy = 10 + Math.floor(i / cols) * (ch + 32); x.fillStyle = '#fff'; x.fillText(n + ':  Original (left)  |  Paper diorama (right)', ox, oy + 14); x.drawImage(f[1], ox, oy + 20, cw, ch); x.drawImage(f[2], ox + cw + 6, oy + 20, cw, ch); });
  out.__overview = c.toDataURL('image/png').split(',')[1]; return out;
}, [names.map(n => [n, A.frames[n].buf.toString('base64'), P.frames[n].buf.toString('base64')]), W, H]);
for (const n of names) { fs.writeFileSync(path.join(out, `original_${n}_${W}x${H}.png`), A.frames[n].buf); fs.writeFileSync(path.join(out, `paper_${n}_${W}x${H}.png`), P.frames[n].buf); fs.writeFileSync(path.join(out, `sheet_${n}_${W}x${H}.png`), Buffer.from(sheet[n], 'base64')); }
fs.writeFileSync(path.join(out, `overview_original_vs_paper_${W}x${H}.png`), Buffer.from(sheet.__overview, 'base64'));

// ---- gate D: contrast on rendered frames ----
const D = { zones: [], hud: {} };
for (const [id, S] of [['original', A], ['paper', P]]) {
  for (let i = 1; i <= 6; i++) { const f = S.frames[`z${i}_run`]; const an = await analyse(f.buf, [], S.th.outline, W, H); const z = S.zones[i - 1];
    D.zones.push({ style: id, zone: i, name: z.name, floorPair: z.rg1 + ' / ' + z.rg2, outline: S.th.outline, outlinePixelsInFrame: an.outlinePx, groundRendered: an.ground, minOutlineVsFloor: Math.min(...an.ground.map(g => g.vsOutline)) }); }
  for (const n of names) { const an = await analyse(S.frames[n].buf, S.frames[n].texts, S.th.outline, W, H); D.hud[`${id}/${n}`] = an.text; }
}
results.gates.D = D;
// ---- gate E: zone(Z) identity ----
results.gates.E = { zoneIdentity: P.zones.map(z => ({ zone: z.name, same: z.same })), allSame: P.zones.every(z => z.same) && A.zones.every(z => z.same) };

// ---- gate C: switching through the Settings select, and reload ----
const C = {};
const crit = async (a, c) => dp.evaluate(async ([A, B, W, H]) => { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; }); const [ia, ib] = await Promise.all([load(A), load(B)]);
  const g = i => { const q = document.createElement('canvas'); q.width = i.width; q.height = i.height; const x = q.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const da = g(ia), db = g(ib); let n = 0, mx = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let k = 0; k < da.length; k += 4) { const d = Math.max(Math.abs(da[k] - db[k]), Math.abs(da[k + 1] - db[k + 1]), Math.abs(da[k + 2] - db[k + 2])); if (d) { n++; if (d > mx) mx = d; const px = (k / 4) % W, py = Math.floor(k / 4 / W); x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); } } const tol = Math.round(W * H * .0001); return { px: n, maxDelta: mx, bbox: n ? [x0, y0, x1, y1] : null, tol, ok: n === 0 || (n <= tol && mx <= 32), pct: +(100 * n / (da.length / 4)).toFixed(2) }; }, [a.toString('base64'), c.toString('base64'), W, H]);
{
  const { p, errs } = await newPage(); const d = driver(p); const shot = () => p.screenshot();
  await boot(p, T.url + 'index.html?seed=1'); for (let i = 0; i < 16 && (await d.sceneIs('intro')); i++) await d.adv(60);
  await d.dbg("window.__dbg.act('toMenu')"); await d.adv(40); await d.dbg("window.__dbg.act('settings')"); await d.adv(5); await d.redraw();
  const opts = await p.evaluate(() => [...document.querySelectorAll('#selStyle option')].map(o => [o.value, o.textContent])); C.options = opts;
  const F0 = await shot(); await p.selectOption('#selStyle', 'paper'); await d.redraw(); const P1 = await shot(); const stP = await p.evaluate(k => ({ id: window.__test.theme.id, accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), stored: localStorage.getItem(k) }), KEY);
  await p.selectOption('#selStyle', 'original'); await d.redraw(); const F1 = await shot(); const stO = await p.evaluate(k => ({ id: window.__test.theme.id, accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), stored: localStorage.getItem(k) }), KEY);
  if (process.env.DUMP) { fs.writeFileSync(path.join(out, 'c_F0.png'), F0); fs.writeFileSync(path.join(out, 'c_F1.png'), F1); }
  // control: the Settings screen moves a little on every render even when nothing changes, so F1 is also compared with a frame that had the SAME number of renders and NO switch
  const ctl = await newPage(); { const q = driver(ctl.p); await boot(ctl.p, T.url + 'index.html?seed=1'); for (let i = 0; i < 16 && (await q.sceneIs('intro')); i++) await q.adv(60); await q.dbg("window.__dbg.act('toMenu')"); await q.adv(40); await q.dbg("window.__dbg.act('settings')"); await q.adv(5); await q.redraw(); await q.redraw(); await q.redraw(); }
  const N = await ctl.p.screenshot(); await ctl.p.close();
  C.settings_original_to_paper_to_original = { control_no_switch_vs_F0: await crit(N, F0), F1_vs_control_same_renders: await crit(F1, N), F1_vs_F0: await crit(F1, F0), P_vs_F0: await crit(P1, F0), afterPaper: stP, afterBack: stO };
  // reload keeps the choice
  await p.selectOption('#selStyle', 'paper'); await d.redraw(); const P2 = await shot();
  await boot(p, T.url + 'index.html?seed=1'); for (let i = 0; i < 16 && (await d.sceneIs('intro')); i++) await d.adv(60); await d.dbg("window.__dbg.act('toMenu')"); await d.adv(40); await d.dbg("window.__dbg.act('settings')"); await d.adv(5); await d.redraw(); await d.redraw(); await d.redraw(); await d.redraw();   // P2 had had 4 renders
  const R1 = await shot(); const stR = await p.evaluate(() => ({ id: window.__test.theme.id, accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), select: document.getElementById('selStyle').value }));
  C.reload_paper = { state: stR, frame_vs_paper_before_reload: await crit(R1, P2) };
  await p.selectOption('#selStyle', 'original'); await d.redraw();
  await boot(p, T.url + 'index.html?seed=1'); for (let i = 0; i < 16 && (await d.sceneIs('intro')); i++) await d.adv(60); await d.dbg("window.__dbg.act('toMenu')"); await d.adv(40); await d.dbg("window.__dbg.act('settings')"); await d.adv(5); await d.redraw();
  const R2 = await shot(); C.reload_original = { state: await p.evaluate(() => ({ id: window.__test.theme.id, accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), select: document.getElementById('selStyle').value })), frame_vs_original: await crit(R2, F0) };
  // in-play switching (no Settings screen during play: through the test hook)
  await d.dbg("window.__dbg.act('toMenu')"); await d.adv(30); await d.dbg("window.__dbg.act('play',0)"); await d.adv(120); await d.redraw();
  const G0 = await shot(); await p.evaluate(() => window.__test.setTheme('paper')); await d.redraw(); const GP = await shot(); await p.evaluate(() => window.__test.setTheme('original')); await d.redraw(); const G1 = await shot();
  C.play_original_to_paper_to_original = { F1_vs_F0: await crit(G1, G0), P_vs_F0: await crit(GP, G0) }; C.pageErrors = errs; await p.close();
}
results.gates.C = C;
fs.writeFileSync(path.join(out, `paper-results_${W}x${H}.json`), JSON.stringify(results, null, 1));
await b.close(); T.close();
// ---- summary ----
log('\nC:', JSON.stringify({ settings_literal: C.settings_original_to_paper_to_original.F1_vs_F0, control_no_switch: C.settings_original_to_paper_to_original.control_no_switch_vs_F0, F1_vs_control: C.settings_original_to_paper_to_original.F1_vs_control_same_renders, differs: C.settings_original_to_paper_to_original.P_vs_F0.pct + '%', reloadPaper: C.reload_paper, reloadOriginal: C.reload_original, play: C.play_original_to_paper_to_original }));
log('E: all zone() identical on repeated calls:', results.gates.E.allSame);
log('D outline vs floor (paper):'); for (const z of D.zones.filter(z => z.style === 'paper')) log(`  zone ${z.zone} ${z.name}: outline ${z.outline} px-in-frame ${z.outlinePixelsInFrame}  ground ${z.groundRendered.map(g => g.hex + '(' + g.vsOutline + ')').join(' ')}  min ${z.minOutlineVsFloor}`);
for (const id of ['original', 'paper']) { log(`D text contrast (${id}), elements below 4.5:`); for (const [k, v] of Object.entries(D.hud).filter(([k]) => k.startsWith(id + '/'))) { const bad = v.filter(e => e.cr < 4.5); log(`  ${k.split('/')[1]}: ${v.length} texts, min ${v.length ? Math.min(...v.map(e => e.cr)) : '-'}${bad.length ? '  LOW: ' + bad.map(e => `"${e.t}" ${e.fg} on ${e.bg} = ${e.cr}`).join('; ') : ''}`); } }
log('page errors:', JSON.stringify(results.pageErrors));
