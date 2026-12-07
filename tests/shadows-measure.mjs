// Gates B, C, D of the planar-shadow spike (turn 14b).  node tests/shadows-measure.mjs   (needs npm run build:test)
// Software rendering (SwiftShader): relative numbers only. Writes evidence/turn14b/{contrast,cost}.json and the contact sheets.
import { chromium, LAUNCH, DETERMINISTIC, target, ROOT } from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path';
const out = path.join(ROOT, 'evidence/turn14b'); fs.mkdirSync(out, { recursive: true });
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const FREEZE = () => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); });
const T = await target('dist-test'); const R = { contrast: null, cost: {}, draw: {} }; const shots = {};
for (const [W, H] of [[800, 450], [1366, 768]]) {
  const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(DETERMINISTIC); await p.addInitScript(FREEZE);
  await p.goto(T.url + 'index.html?seed=1'); await p.waitForTimeout(500);
  const adv = n => p.evaluate(n => { for (let i = 0; i < n; i++) { window.__ts += 1000 / 60; window.__cb(window.__ts); } }, n);
  await p.evaluate(() => { window.__ts = 1000; window.__cb(window.__ts); });
  if (W === 800) {   // Gate B data: obstacle body colours and floor/shadow tones for every zone
    R.contrast = await p.evaluate(() => { const t = window.__test; return t.ZONES.map((Z, zi) => ({ zone: 'Z' + (zi + 1) + ' ' + Z.name, g1: Z.g1, g2: Z.g2, shadow: t.shadowHex(Z), types: Object.fromEntries(['L', 'R', 'S'].map(k => [k, t.obsPalette(zi, k).cols])) })); });
  }
  const scenes = {};
  // scene 1: the intro frame (sceneT 2.5 s, train placed in view); scene 2: zone 1 in play (hero, convoy, obstacles)
  const setIntro = async () => { await adv(150); await p.evaluate(() => { window.__test.IS.front = 56; }); };
  const setPlay = async () => { await p.evaluate(() => window.__dbg.act('play', 0)); await adv(120); };
  const hide = () => p.evaluate(() => { for (const id of ['fx', 'ui', 'hud', 'center', 'toast', 'warn']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; } });
  for (const [name, setup] of [['intro', setIntro], ['play', setPlay]]) {
    await setup(); await hide();
    const draw = await p.evaluate(() => { const t = window.__test, gl = t.gl, o = {}; for (const on of [false, true]) { t.quality.shadows = on; let calls = 0, tris = 0; const d = gl.drawArrays; gl.drawArrays = (m, f, c) => { calls++; tris += c / 3; return d.call(gl, m, f, c); }; t.gs.parts = []; t.render(.016, .016); gl.drawArrays = d; o[on ? 'on' : 'off'] = { drawCalls: calls, triangles: Math.round(tris) }; } return o; });
    const ms = await p.evaluate(() => { const t = window.__test, gl = t.gl, px = new Uint8Array(4); const fns = { off: () => { t.quality.shadows = false; t.gs.parts = []; t.render(.016, .016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }, on: () => { t.quality.shadows = true; t.gs.parts = []; t.render(.016, .016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } };
      const S = { off: [], on: [] }; for (const k of Object.keys(fns)) fns[k](); for (let r = 0; r < 12; r++) for (const k of Object.keys(fns)) for (let i = 0; i < 4; i++) { const a = performance.now(); fns[k](); S[k].push(performance.now() - a); }
      const q = (a, p) => { a = [...a].sort((x, y) => x - y); return a[Math.floor((a.length - 1) * p)]; }; const o = {}; for (const k of Object.keys(S)) o[k] = { med: +q(S[k], .5).toFixed(2), p25: +q(S[k], .25).toFixed(2), p75: +q(S[k], .75).toFixed(2) }; return o; });
    (R.cost[W] ||= {})[name] = { ...ms, ratioOnOff: +(ms.on.med / ms.off.med).toFixed(3) }; (R.draw[W] ||= {})[name] = draw;
    for (const on of [false, true]) { await p.evaluate(on => { const t = window.__test; t.quality.shadows = on; t.gs.parts = []; t.render(.016, .016); }, on); shots[`${W}_${name}_${on ? 'on' : 'off'}`] = await p.screenshot(); }
    console.log(W, name, JSON.stringify(R.cost[W][name]), JSON.stringify(draw));
  }
  R.cost[W].pageErrors = errs; await b.close();
}
T.close();
for (const [k, v] of Object.entries(shots)) fs.writeFileSync(path.join(out, `frame_${k}.png`), v);
// Gate B numbers: worst over body colours and over floor tones (g1, g2) = palette.js 'ra'; and with the shadow tone as a third tone
const rows = R.contrast.map(z => { const o = { zone: z.zone, shadow: z.shadow }; for (const t of ['L', 'R', 'S']) { const cols = z.types[t]; o[t] = { floorOnly: +Math.min(...cols.map(c => Math.min(cr(c, z.g1), cr(c, z.g2)))).toFixed(2), withShadow: +Math.min(...cols.map(c => Math.min(cr(c, z.g1), cr(c, z.g2), cr(c, z.shadow)))).toFixed(2), vsShadowOnly: +Math.min(...cols.map(c => cr(c, z.shadow))).toFixed(2) }; } return o; });
fs.writeFileSync(path.join(out, 'contrast.json'), JSON.stringify(rows, null, 1)); fs.writeFileSync(path.join(out, 'cost.json'), JSON.stringify({ cost: R.cost, draw: R.draw }, null, 1));
for (const r of rows) console.log(r.zone.padEnd(20), r.shadow, ['L', 'R', 'S'].map(t => `${t} ${r[t].floorOnly}->${r[t].withShadow} (vs shadow ${r[t].vsShadowOnly})`).join(' | '));
// contact sheets OFF | ON  (intro on top, play below)
const b = await chromium.launch(LAUNCH); const p = await b.newPage();
for (const W of [800, 1366]) {
  const png = await p.evaluate(async ({ s, keys, cw }) => { const load = x => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + x; });
    const im = await Promise.all(keys.map(k => load(s[k]))); const ch = Math.round(cw * im[0].height / im[0].width); const c = document.createElement('canvas'); c.width = cw * 2 + 30; c.height = (ch + 22) * 2 + 10; const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.font = '14px monospace';
    keys.forEach((k, i) => { const cx = 10 + (i % 2) * (cw + 10), cy = 4 + ((i / 2) | 0) * (ch + 22); x.fillStyle = '#fff'; x.fillText(k.replace(/^\d+_/, ''), cx, cy + 14); x.drawImage(im[i], cx, cy + 20, cw, ch); }); return c.toDataURL('image/png').split(',')[1]; },
    { s: Object.fromEntries(Object.entries(shots).map(([k, v]) => [k, v.toString('base64')])), keys: [`${W}_intro_off`, `${W}_intro_on`, `${W}_play_off`, `${W}_play_on`], cw: Math.min(W, 800) });
  fs.writeFileSync(path.join(out, `contact_${W}.png`), Buffer.from(png, 'base64'));
}
await b.close();
