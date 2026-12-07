// Smoke test of the NORMAL builds (no test hooks): boots, runs real frames, no page errors, no external requests, no window.__test, Math.random never called by the game.
//   node tests/smoke.mjs <dist|single>
import { chromium, LAUNCH, target } from './lib.mjs';
const which = process.argv[2] || 'single';
const T = await target(which); const b = await chromium.launch(LAUNCH); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errs = [], reqs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('request', r => { if (!r.url().startsWith('data:')) reqs.push(r.url()); });
await p.addInitScript(() => { window.__mr = 0; const o = Math.random; Math.random = () => { window.__mr++; return o(); }; });
await p.goto(T.url + (T.url.startsWith('http') ? 'index.html' : '')); await p.waitForTimeout(2500);
await p.evaluate(() => { window.__dbg.act('toMenu'); }); await p.waitForTimeout(300); await p.evaluate(() => { window.__dbg.act('play', 0); }); await p.waitForTimeout(2500);
const r = await p.evaluate(() => ({ scene: window.__dbg.scene, hooks: typeof window.__test, mathRandomCalls: window.__mr }));
const png = await p.screenshot(); const nonBlank = png.length > 5000;
const outside = reqs.filter(u => !(u.startsWith('file://') || u.startsWith('http://127.0.0.1')));
const ok = !errs.length && r.scene === 'play' && r.hooks === 'undefined' && r.mathRandomCalls === 0 && !outside.length && nonBlank;
console.log(`${which}: scene=${r.scene} test-hooks=${r.hooks} Math.random calls by the game=${r.mathRandomCalls} page errors=${errs.length || 'none'} external requests=${outside.length || 'none'} screenshot ${png.length} bytes -> ${ok ? 'PASS' : 'FAIL'}`);
await b.close(); T.close(); process.exit(ok ? 0 : 1);
