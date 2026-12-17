// Gate D (turn 15): switching works. A test-only second theme (built here at runtime, NOT in the shipped build) is registered through the test hook,
// setTheme('test') must change the colours of the same frame, and setTheme('original') must give back a frame byte-identical to the main build.
//   node tests/theme-switch.mjs <main dist-test folder>
// Both sessions run the same calls (same frames, so the same effects-RNG draws); the theme session only adds setTheme() calls between frames.
import { chromium, LAUNCH, serve, target, DETERMINISTIC } from './lib.mjs';
import path from 'node:path'; import fs from 'node:fs';
const mainDir = path.resolve(process.argv[2]); const out = path.resolve(process.argv[3] || 'evidence/turn15/switch'); fs.mkdirSync(out, { recursive: true });
const VT = () => { window.__timers = []; window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return 1; }; };
const FREEZE = () => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); }); };
async function session(url, withTheme) {
  const b = await chromium.launch(LAUNCH), p = await b.newPage({ viewport: { width: 800, height: 450 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(DETERMINISTIC); await p.addInitScript(VT); await p.addInitScript(FREEZE); await p.goto(url); await p.waitForTimeout(500);
  const adv = n => p.evaluate(n => { for (let k = 0; k < n; k++) { window.__ts += 1000 / 60; window.__cb(window.__ts); const d = window.__timers.filter(q => q.at <= window.__ts); window.__timers = window.__timers.filter(q => q.at > window.__ts); d.forEach(q => q.fn()); } }, n);
  const shot = async () => (await p.screenshot()); const css = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() + '|' + getComputedStyle(document.body).backgroundImage.slice(0, 60));
  const S = {}; await p.evaluate(() => { window.__ts = 1000; window.__cb(1000); });
  if (withTheme) await p.evaluate(() => { const t = window.__test, o = t.themes.original, x = JSON.parse(JSON.stringify(o)); x.id = 'test'; x.zone = Z => ({ ...Z, g1: '#aa00aa', g2: '#550055', sky: '#00ff88', hor: '#ff8800' }); x.light = o.light;
    x.train.loco.body = '#00ff00'; x.hero.body = '#ff00ff'; x.fx.outlineColor = '#ff0000'; x.fx.outlineWidth = .25; x.track.rail = '#00ffff'; x.obstacle.L.base = '#0000ff'; x.css['--accent'] = '#00ffff'; x.css['--body-bg'] = '#123456'; t.themes.test = x; });
  await adv(300); S.intro0 = await shot(); S.css0 = await css();
  if (withTheme) { await p.evaluate(() => window.__test.setTheme('test')); }
  await adv(1); S.intro1 = await shot(); S.css1 = await css();
  if (withTheme) { await p.evaluate(() => window.__test.setTheme('original')); }
  await adv(1); S.intro2 = await shot(); S.css2 = await css();
  await p.evaluate(() => window.__dbg.act('play', 0)); await adv(90); S.play0 = await shot();
  if (withTheme) { await p.evaluate(() => window.__test.setTheme('test')); }
  await adv(1); S.play1 = await shot(); S.css3 = await css();
  if (withTheme) { await p.evaluate(() => window.__test.setTheme('original')); }
  await adv(1); S.play2 = await shot(); S.css4 = await css();
  S.errs = errs; await b.close(); return S;
}
const M = await serve(mainDir), B = await target('dist-test');
const A = await session(M.url + 'index.html?seed=1', false), T = await session(B.url + 'index.html?seed=1', true); M.close(); B.close();
const dc = await chromium.launch(LAUNCH), dp = await dc.newPage();
const pd = (a, b) => dp.evaluate(async ([A, B]) => { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; }); const [ia, ib] = await Promise.all([load(A), load(B)]); const g = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const da = g(ia), db = g(ib); let n = 0, mx = 0; for (let k = 0; k < da.length; k += 4) { const d = Math.max(Math.abs(da[k] - db[k]), Math.abs(da[k + 1] - db[k + 1]), Math.abs(da[k + 2] - db[k + 2])); if (d) { n++; if (d > mx) mx = d; } } return { px: n, maxDelta: mx, total: da.length / 4 }; }, [a.toString('base64'), b.toString('base64')]);
const res = []; let ok = true; const note = (name, pass, extra) => { res.push(`${pass ? 'PASS' : 'FAIL'} ${name} ${extra || ''}`); if (!pass) ok = false; };
for (const k of ['intro0', 'intro2', 'play0', 'play2']) note(`original frame '${k}' byte-identical to the main build`, A[k].equals(T[k]), A[k].equals(T[k]) ? '' : JSON.stringify(await pd(A[k], T[k])));
for (const k of ['intro1', 'play1']) { const d = await pd(A[k], T[k]); note(`test theme changes the same frame '${k}'`, d.px > 1000, `${d.px} of ${d.total} px differ, max delta ${d.maxDelta}`); }
// the main build has no CSS variables (they are new), so the sky gradient is compared with main and the variable with the session's own Original value
const skyOf = c => c.split('|')[1];
note('CSS variable --accent and the sky gradient follow the theme and return', T.css0.startsWith('#ffd31a') && T.css1.startsWith('#00ffff') && T.css2 === T.css0 && T.css3.startsWith('#00ffff') && T.css4 === T.css0 && skyOf(T.css0) === skyOf(A.css0) && skyOf(T.css2) === skyOf(A.css0) && skyOf(T.css1) !== skyOf(A.css0), `original:${T.css0} | test:${T.css1} | back:${T.css2} | main sky:${skyOf(A.css0)}`);
note('no page errors', !A.errs.length && !T.errs.length, [...A.errs, ...T.errs].join(' ; '));
fs.writeFileSync(path.join(out, 'original_intro.png'), T.intro0); fs.writeFileSync(path.join(out, 'testtheme_intro.png'), T.intro1); fs.writeFileSync(path.join(out, 'original_again_intro.png'), T.intro2);
fs.writeFileSync(path.join(out, 'original_play.png'), T.play0); fs.writeFileSync(path.join(out, 'testtheme_play.png'), T.play1);
console.log(res.join('\n')); console.log(ok ? 'GATE D: PASS' : 'GATE D: FAIL'); await dc.close(); process.exit(ok ? 0 : 1);
