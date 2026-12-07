// The 17 end-to-end flow checks of turn 11 (tests/flow.js), against the NEW structure.
//   node tests/flow.mjs <dist-test|single-test> [outDir] [--new-rng]   (default: legacy compat RNG as in turns 11-12; --new-rng: separated streams)
import { chromium, LAUNCH, target } from './lib.mjs';
import fs from 'node:fs';
const which = process.argv[2] || 'dist-test';
const outDir = process.argv[3] || '/tmp/flow-out'; fs.mkdirSync(outDir, { recursive: true });
const T = await target(which);
const b = await chromium.launch(LAUNCH);
const p = await b.newPage({ viewport: { width: 800, height: 450 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const reqs = []; p.on('request', r => { if (!r.url().startsWith('data:')) reqs.push(r.url()); });
await p.goto(T.url + (T.url.startsWith('http') ? 'index.html' : '')); await p.waitForTimeout(500);
await p.waitForFunction(() => window.__test, null, { timeout: 5000 });
if (!process.argv.includes('--new-rng')) await p.evaluate(() => window.__test.installSeededRandom());   // the old flow script injected bot.js here, which did the same
const st = () => p.evaluate(() => { const { gs } = window.__test; return { scene: gs.scene, paused: gs.paused, t: gs.G ? +gs.G.t.toFixed(2) : null, cs: gs.G ? +gs.G.conv.s.toFixed(2) : null, px: gs.G ? +gs.G.P.x.toFixed(2) : null }; });
let pass = 0, total = 0; const ok = (n, c) => { total++; if (c) pass++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
await p.keyboard.press('Space'); await p.waitForTimeout(300);
ok('intro skipped -> menu', (await st()).scene === 'menu');
await p.click('text=Start'); await p.click('.card >> nth=0'); await p.waitForTimeout(800);
ok('level started', (await st()).scene === 'play');
// PAUSE
await p.keyboard.press('Escape'); await p.waitForTimeout(300); const a = await st(); await p.screenshot({ path: outDir + '/f_pause.png' });
await p.keyboard.down('KeyD'); await p.waitForTimeout(1500); await p.keyboard.up('KeyD'); const c = await st();
ok('pause freezes time, convoy and player', a.paused && c.t === a.t && c.cs === a.cs && c.px === a.px);
await p.click('text=Resume'); await p.waitForTimeout(800); const d = await st(); ok('resume runs again', !d.paused && d.t > a.t);
// RESTART from pause
await p.waitForTimeout(1500); const before = (await st()).t;
await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.click('text=Restart level'); await p.waitForTimeout(400); const e = await st();
ok('restart level resets the clock', e.scene === 'play' && !e.paused && e.t < before);
// BACK TO MENU from pause
await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.click('text=Back to main menu'); await p.waitForTimeout(300); ok('pause -> main menu', (await st()).scene === 'menu');
// FAIL -> RETRY (idle until convoy hits)
await p.click('text=Start'); await p.click('.card >> nth=0');
await p.waitForFunction(() => window.__test.gs.scene === 'fail', null, { timeout: 120000 }); await p.waitForTimeout(300); await p.screenshot({ path: outDir + '/f_fail.png' }); ok('idle convoy crash -> fail screen', true);
await p.click('text=Retry'); await p.waitForTimeout(500); ok('fail Retry restarts level', (await st()).scene === 'play' && (await st()).t < 2);
// WIN (bot via fixed-step) -> result -> Retry
await p.evaluate(() => { window.__r = window.__test.runBot(0, { reaction: .22, boostSlack: 6 }, 1); });
ok('bot wins zone 1', (await st()).scene === 'result'); await p.screenshot({ path: outDir + '/f_result_800.png' });
await p.click('text=Retry'); await p.waitForTimeout(400); ok('result Retry restarts', (await st()).scene === 'play');
await p.evaluate(() => { window.__r = window.__test.runBot(0, { reaction: .22, boostSlack: 6 }, 1); });
await p.click('text=Next level'); await p.waitForTimeout(500); const nx = await p.evaluate(() => ({ scene: window.__test.gs.scene, lvl: window.__test.gs.lvl, name: window.__test.gs.W.name }));
ok('Next level -> zone 2 (' + nx.name + ')', nx.scene === 'play' && nx.lvl === 1);
await p.keyboard.press('Escape'); await p.click('text=Back to main menu');
// unlock persisted
ok('zone 2 unlocked + best kept', await p.evaluate(() => window.__test.SAVE.unlocked >= 2 && window.__test.SAVE.best[0].score > 0));
// ENDING via settings, natural end with button
await p.click('text=Settings'); await p.click('text=Play ending scene'); await p.waitForTimeout(500); ok('ending scene starts', (await st()).scene === 'ending');
await p.waitForSelector('text=Back to main menu', { timeout: 240000 }); await p.screenshot({ path: outDir + '/f_ending.png' });
await p.click('text=Back to main menu'); await p.waitForTimeout(400); ok('ending -> main menu', (await st()).scene === 'menu');
// FINALE after beating zone 6
await p.evaluate(() => { window.__test.SAVE.unlocked = 6; window.__r = window.__test.runBot(5, { reaction: .22, boostSlack: 6 }, 1); });
ok('bot wins zone 6', (await st()).scene === 'result'); await p.screenshot({ path: outDir + '/f_result_z6.png' });
await p.click('text=Finale'); await p.waitForTimeout(600); ok('Finale -> ending scene', (await st()).scene === 'ending');
await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok('Esc in ending -> main menu', (await st()).scene === 'menu');
const external = reqs.filter(u => !u.startsWith(T.url) && !u.startsWith('file://'));
console.log('errs', errs.join('|') || '(none)'); console.log('requests outside the page itself:', external.length ? external.join(' ') : 'none');
console.log(`FLOW ${pass}/${total} on ${which}`);
await b.close(); T.close(); process.exit(pass === 17 && total === 17 && !errs.length ? 0 : 1);
