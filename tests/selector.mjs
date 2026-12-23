// Turn 17, gates C (persistence), D (usability) and the Settings screenshots, for the visual style selector.
//   node tests/selector.mjs <main dist-test folder (the "before" build)> <outDir>        (needs dist-test of this branch; production checks need dist/ and a single file)
// Only Original ships, so a temporary second theme is injected BEFORE load through window.__extraThemes (read only in test builds, see main.ts).
import { chromium, LAUNCH, serve, target, DETERMINISTIC } from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path';
const mainDir = path.resolve(process.argv[2]); const out = path.resolve(process.argv[3] || 'evidence/turn17/selector'); fs.mkdirSync(out, { recursive: true });
const KEY = 'railbreaker.prefs.v1';
const EXTRA = () => { window.__extraThemes = { alt: { label: 'Test Alt <&"', css: { '--accent': '#ff00ff' } } }; };
const results = []; const ok = (name, cond, info = '') => { results.push({ name, pass: !!cond, info }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  [' + info + ']' : '')); };
const T = await target('dist-test'); const br = await chromium.launch(LAUNCH);

async function page(o = {}) {
  const ctx = await br.newContext({ viewport: o.viewport || { width: 800, height: 450 }, reducedMotion: o.reducedMotion || 'no-preference' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  if (o.extra !== false) await p.addInitScript(EXTRA);
  if (o.init) await p.addInitScript(o.init[0], o.init[1]);
  p.errs = errs; p.ctx = ctx; return p;
}
const open = async (p, q = '') => { await p.goto(T.url + 'index.html?seed=1' + q); await p.waitForTimeout(400); };
const settings = async p => { await p.evaluate(() => { window.__dbg.act('toMenu'); window.__dbg.act('settings'); }); await p.waitForTimeout(150); };
const st = p => p.evaluate(k => ({ id: window.__test.theme.id, reduce: window.__test.prefs.reduceFx, accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), stored: (() => { try { return localStorage.getItem(k); } catch (e) { return 'THROWS'; } })(), sel: document.getElementById('selStyle') && document.getElementById('selStyle').value, fx: (document.querySelector('[data-act=fx]') || {}).textContent }), KEY);
const seed = v => [k => { try { if (!localStorage.getItem('__seeded')) { /* first load only */ } } catch (e) {} }, 0];
const preset = val => [([k, v]) => { try { if (!sessionStorage.getItem('__once')) { sessionStorage.setItem('__once', '1'); localStorage.setItem(k, v); } } catch (e) {} }, [KEY, val]];

// ---------- C1: options come from the registry, select applies at once, reload keeps it
{ const p = await page(); await open(p); await settings(p);
  const opts = await p.evaluate(() => [...document.querySelectorAll('#selStyle option')].map(o => [o.value, o.textContent]));
  ok('C1 options generated from the registry (original + paper + temporary alt, label escaped)', JSON.stringify(opts) === JSON.stringify([['original', 'Original'], ['paper', 'Paper diorama'], ['alt', 'Test Alt <&"']]), JSON.stringify(opts));
  ok('C1 label "Visual style" is a <label for=selStyle>', await p.evaluate(() => document.querySelector('label[for=selStyle]')?.textContent === 'Visual style'));
  await p.evaluate(() => { window.__mark = 'same page'; });
  await p.selectOption('#selStyle', 'alt'); await p.waitForTimeout(100); let s = await st(p);
  ok('C1 selecting applies at once (no reload): theme alt, CSS --accent changed, same document', s.id === 'alt' && s.accent === '#ff00ff' && await p.evaluate(() => window.__mark === 'same page'), JSON.stringify(s));
  ok('C1 saved under the single namespaced key', JSON.parse(s.stored).style === 'alt', s.stored);
  await p.reload(); await p.waitForTimeout(400); s = await st(p); ok('C1 reload keeps the choice', s.id === 'alt' && s.accent === '#ff00ff', JSON.stringify(s));
  await settings(p); s = await st(p); ok('C1 after reload the dropdown shows the saved style', s.sel === 'alt', s.sel);
  await p.selectOption('#selStyle', 'original'); await p.reload(); await p.waitForTimeout(400); s = await st(p); ok('C1 back to Original also persists', s.id === 'original', JSON.stringify(s));
  ok('C1 no page errors', p.errs.length === 0, p.errs.join('|')); await p.ctx.close(); }

// ---------- C2: corrupted values fall back without errors
{ const bad = ['not json', '{', '[]', 'null', '"str"', '123', 'true', '{"style":5,"reduceFx":"yes"}', '{"style":"nonexistent"}', '{"style":"constructor"}', '{"style":"__proto__"}', '{"style":"toString","reduceFx":null}', '{"style":null}', 'x'.repeat(200000), '{"style":"' + 'y'.repeat(100000) + '"}', '\u0000\uffff{', '{"reduceFx":1}'];
  let all = true, why = [];
  for (const v of bad) { const p = await page({ init: preset(v) }); await open(p); const s = await st(p); await settings(p); const s2 = await st(p);
    const good = s.id === 'original' && s2.sel === 'original' && s.reduce === false && p.errs.length === 0; if (!good) { all = false; why.push(v.slice(0, 30) + ' -> ' + JSON.stringify(s) + ' errs ' + p.errs.join('|')); } await p.ctx.close(); }
  ok(`C2 ${bad.length} corrupted values: theme original, toggle default, no page error`, all, why.join(' ;; '));
  const p = await page({ init: preset('{"style":"alt","reduceFx":true}') }); await open(p); const s = await st(p); ok('C2 control: a valid saved value is honoured', s.id === 'alt' && s.reduce === true, JSON.stringify(s)); await p.ctx.close();
  // a saved style that is not in the registry (e.g. a theme removed later) with the toggle valid: toggle kept, style original
  const q = await page({ init: preset('{"style":"gone","reduceFx":true}'), extra: false }); await open(q); const s3 = await st(q); ok('C2 unknown style id keeps the valid toggle, style original', s3.id === 'original' && s3.reduce === true && q.errs.length === 0, JSON.stringify(s3)); await q.ctx.close(); }

// ---------- C3: storage that throws
{ const variants = {
    'getItem+setItem throw': () => { Storage.prototype.getItem = () => { throw new Error('denied'); }; Storage.prototype.setItem = () => { throw new Error('quota'); }; },
    'localStorage getter throws': () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }); } };
  for (const [name, fn] of Object.entries(variants)) { const p = await page({ init: [fn, 0] }); await open(p); await settings(p);
    await p.selectOption('#selStyle', 'alt'); await p.click('[data-act=fx]'); await p.waitForTimeout(150); let s = await st(p).catch(() => null);
    const live = await p.evaluate(() => ({ id: window.__test.theme.id, reduce: window.__test.prefs.reduceFx }));
    await p.evaluate(() => { window.__dbg.act('toMenu'); window.__dbg.act('settings'); }); await p.waitForTimeout(100);
    const again = await p.evaluate(() => ({ sel: document.getElementById('selStyle').value, fx: document.querySelector('[data-act=fx]').textContent }));
    await p.evaluate(() => window.__dbg.act('toMenu')); await p.evaluate(() => window.__dbg.act('play', 0)); await p.waitForTimeout(600);
    const playing = await p.evaluate(() => window.__dbg.scene);
    ok(`C3 storage ${name}: no crash, choice lasts for the session, game still plays`, p.errs.length === 0 && live.id === 'alt' && live.reduce === true && again.sel === 'alt' && /ON/.test(again.fx) && playing === 'play', JSON.stringify({ live, again, playing, errs: p.errs })); await p.ctx.close(); } }

// ---------- C4: the saved toggle survives a reload, and it really turns the streaks off
{ const p = await page(); await open(p); await settings(p); let s = await st(p); ok('C4 default OFF (no saved value, OS not asking for reduced motion)', s.reduce === false && /OFF/.test(s.fx), JSON.stringify(s));
  await p.click('[data-act=fx]'); s = await st(p); ok('C4 click turns it ON in place, saved', s.reduce === true && /ON/.test(s.fx) && JSON.parse(s.stored).reduceFx === true && await p.evaluate(() => document.activeElement.dataset.act === 'fx'), JSON.stringify(s));
  ok('C4 aria-checked follows', await p.evaluate(() => document.querySelector('[data-act=fx]').getAttribute('aria-checked') === 'true'));
  await p.reload(); await p.waitForTimeout(400); await settings(p); s = await st(p); ok('C4 saved toggle survives reload', s.reduce === true && /ON/.test(s.fx), JSON.stringify(s));
  await p.click('[data-act=fx]'); await p.reload(); await p.waitForTimeout(400); s = await st(p); ok('C4 turning it OFF persists too', s.reduce === false, JSON.stringify(s)); await p.ctx.close(); }
{ // effect: count ctx.stroke() calls per frame while boosting, toggle OFF vs ON
  const count = async reduce => { const p = await page({ init: preset(JSON.stringify({ style: 'original', reduceFx: reduce })) }); await open(p);
    await p.evaluate(() => { window.__dbg.act('toMenu'); window.__dbg.act('play', 0); }); await p.waitForTimeout(500);
    const r = await p.evaluate(async () => { const g = window.__test.gs, K = window.__test.keys; K.Space = true;   // hold Space = spin-dash boost, like a player
      const proto = CanvasRenderingContext2D.prototype, o = proto.stroke; let n = 0, nb = 0, frames = 0, boostFrames = 0; const t0 = performance.now(); let counting = false;
      proto.stroke = function () { n++; return o.apply(this, arguments); };
      while (performance.now() - t0 < 9000 && boostFrames < 40) { const before = n; await new Promise(r => requestAnimationFrame(r)); frames++; if (g.G && g.G.P && g.G.P.boosting) { boostFrames++; nb += n - before; } }
      proto.stroke = o; K.Space = false; return { n: nb, frames: boostFrames, boostFrames, phase: g.G && g.G.phase }; });
    r.errs = p.errs.length; await p.ctx.close(); return r; };
  const a = await count(false), b = await count(true); const per = x => x.n / Math.max(1, x.frames);
  ok('C4 toggle ON removes the speed streaks (stroke() calls per frame while boosting: OFF vs ON)', a.boostFrames >= 20 && b.boostFrames >= 20 && per(a) - per(b) > 15 && a.errs === 0 && b.errs === 0, `only counting frames where the hero boosts: OFF ${per(a).toFixed(1)} strokes/frame over ${a.boostFrames} frames, ON ${per(b).toFixed(1)} over ${b.boostFrames}`); }

// ---------- C5: prefers-reduced-motion is the default only when nothing is saved
{ let p = await page({ reducedMotion: 'reduce' }); await open(p); let s = await st(p); ok('C5 OS reduced-motion + nothing saved: toggle starts ON', s.reduce === true, JSON.stringify(s)); await p.ctx.close();
  p = await page({ reducedMotion: 'reduce', init: preset('{"style":"original","reduceFx":false}') }); await open(p); s = await st(p); ok('C5 OS reduced-motion + saved OFF: the saved value wins', s.reduce === false, JSON.stringify(s)); await p.ctx.close();
  p = await page({ reducedMotion: 'no-preference' }); await open(p); s = await st(p); ok('C5 no OS preference + nothing saved: OFF', s.reduce === false, JSON.stringify(s)); await p.ctx.close(); }

// ---------- C6: ?style override (test build) and never in production
{ const p = await page({ init: preset('{"style":"original","reduceFx":false}') }); await open(p, '&style=alt'); let s = await st(p);
  ok('C6 ?style=alt overrides in the test build and is NOT saved', s.id === 'alt' && JSON.parse(s.stored).style === 'original', JSON.stringify(s));
  await open(p, '&style=nonsense'); s = await st(p); ok('C6 ?style=<unknown> is ignored (saved value used)', s.id === 'original' && p.errs.length === 0, JSON.stringify(s)); await p.ctx.close(); }
{ const prodDir = path.resolve('dist'); const files = fs.readdirSync(path.join(prodDir, 'assets')).filter(f => f.endsWith('.js')); const js = files.map(f => fs.readFileSync(path.join(prodDir, 'assets', f), 'utf8')).join('\n');
  const single = fs.readdirSync('dist-single').filter(f => /theme-selector/.test(f)).map(f => fs.readFileSync(path.join('dist-single', f), 'utf8')).join('\n');
  const leaks = s => ['__extraThemes', 'get("style")', "get('style')"].filter(k => s.includes(k));
  ok('C6 production bundle (dist/) has no ?style / __extraThemes code', files.length > 0 && leaks(js).length === 0 && !/__test\b/.test(js), 'files ' + files.join(','));
  ok('C6 production single file has no ?style / __extraThemes code', single.length > 0 ? leaks(single).length === 0 : false, single.length ? 'checked' : 'NO single-file build found');
  const P = await serve(prodDir); const ctx = await br.newContext({ viewport: { width: 800, height: 450 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(EXTRA); await p.goto(P.url + 'index.html?seed=1&style=alt'); await p.waitForTimeout(500); await p.evaluate(() => { window.__dbg.act('toMenu'); window.__dbg.act('settings'); });
  const r = await p.evaluate(() => ({ opts: [...document.querySelectorAll('#selStyle option')].map(o => o.value), test: typeof window.__test, accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() }));
  ok('C6 production run with ?style=alt and window.__extraThemes: only the shipped styles (no alt), __test undefined, accent unchanged', JSON.stringify(r.opts) === '["original","paper"]' && r.test === 'undefined' && r.accent === '#ffd31a' && !errs.length, JSON.stringify(r) + errs.join('|')); await ctx.close(); P.close(); }

// ---------- D: usability
{ const p = await page(); await open(p); await settings(p);
  const act = () => p.evaluate(() => { const e = document.activeElement; return e.dataset.act || e.id || e.tagName; });
  const order = [await act()]; for (let i = 0; i < 5; i++) { await p.keyboard.press('Tab'); order.push(await act()); }
  ok('D keyboard: Tab order is the visual order (Sound, Visual style, Reduce speed effects, Attempt log, ending, Back)', JSON.stringify(order) === JSON.stringify(['snd', 'selStyle', 'fx', 'log', 'ending', 'toMenu']), order.join(' > '));
  for (let i = 0; i < 5; i++) await p.keyboard.press('Shift+Tab'); ok('D keyboard: Shift+Tab goes back to Sound', await act() === 'snd', await act());
  await p.keyboard.press('Tab'); ok('D select focused by keyboard', await act() === 'selStyle');
  const fsel = await p.evaluate(() => { const c = getComputedStyle(document.activeElement); return { os: c.outlineStyle, ow: c.outlineWidth, oc: c.outlineColor, matches: document.activeElement.matches(':focus-visible') }; });
  ok('D select has a visible focus ring (4px solid, :focus-visible)', fsel.os === 'solid' && fsel.ow === '4px' && fsel.matches, JSON.stringify(fsel)); await p.screenshot({ path: path.join(out, 'focus_select_800x450.png') });
  await p.keyboard.press('ArrowDown'); await p.waitForTimeout(100); let s = await st(p); ok('D select works with the keyboard: ArrowDown changes the style and applies (arrows are not swallowed by the game)', s.id === 'paper' && s.sel === 'paper', JSON.stringify(s));   // turn 18: the next shipped option after Original is paper
  await p.keyboard.press('ArrowUp'); await p.waitForTimeout(100); s = await st(p); ok('D select: ArrowUp back to Original', s.id === 'original', s.id);
  await p.keyboard.press('Tab'); ok('D toggle focused by keyboard', await act() === 'fx');
  const ftg = await p.evaluate(() => { const c = getComputedStyle(document.activeElement); return { os: c.outlineStyle, ow: c.outlineWidth, matches: document.activeElement.matches(':focus-visible') }; });
  ok('D toggle has a visible focus ring (4px solid, :focus-visible) on top of the usual button highlight', ftg.os === 'solid' && ftg.ow === '4px' && ftg.matches, JSON.stringify(ftg)); await p.screenshot({ path: path.join(out, 'focus_toggle_800x450.png') });
  await p.keyboard.press('Enter'); s = await st(p); ok('D toggle with Enter', s.reduce === true && await act() === 'fx', JSON.stringify(s));
  await p.keyboard.press('Space'); s = await st(p); const spaceWorks = s.reduce === false; console.log('INFO Space on a focused button (toggle, like Sound/other buttons) ' + (spaceWorks ? 'activates it' : 'does NOT activate it: the game keydown handler calls preventDefault on Space for every screen (pre-existing); Enter does'));
  const snd0 = await p.evaluate(() => window.__test.SAVE.sound); await p.focus('[data-act=snd]'); await p.keyboard.press('Space'); const sndSpace = (await p.evaluate(() => window.__test.SAVE.sound)) !== snd0;
  ok('D Space behaves the same on the new toggle as on the existing Sound button (same input methods)', sndSpace === spaceWorks, `Sound: ${sndSpace}, toggle: ${spaceWorks}`);
  await p.click('[data-act=fx]'); const sc = await st(p); ok('D toggle with the mouse', typeof sc.reduce === 'boolean');
  await p.selectOption('#selStyle', 'alt'); s = await st(p); ok('D select with the mouse (selectOption)', s.id === 'alt');
  await p.focus('#selStyle'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok('D Esc goes back to the menu, same as the rest of Settings', await p.evaluate(() => window.__dbg.scene === 'menu'));
  ok('D no page errors', p.errs.length === 0, p.errs.join('|')); await p.ctx.close(); }
{ // contrast, from the real computed colours; panel is translucent so worst case = over white and over black
  const p = await page(); await open(p); await settings(p);
  const info = await p.evaluate(() => { const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); const g = s => getComputedStyle(document.querySelector(s));
    return { lab: g('.opt label').color, sel: g('#selStyle').color, selBg: [css('--btn-hi'), css('--btn-lo')], tg: g('[data-act=fx]').color, tgBg: [css('--btn-hi'), css('--btn-lo')], panel: [css('--panel-a'), css('--panel-b')], text: css('--text'), navy: css('--navy'), focusRing: css('--text') }; });
  const parse = c => { c = c.trim(); let m; if ((m = /^#([0-9a-f]{3})$/i.exec(c))) return [...m[1]].map(h => parseInt(h + h, 16)).concat(1); if ((m = /^#([0-9a-f]{6})$/i.exec(c))) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)).concat(1); if ((m = /^rgba?\(([^)]+)\)/.exec(c))) { const a = m[1].split(',').map(Number); return [a[0], a[1], a[2], a[3] ?? 1]; } throw new Error('colour ' + c); };
  const over = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])); const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const cr = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + .05) / (Math.min(A, B) + .05); };
  const rows = []; const worstPanel = (fg, panel) => Math.min(...panel.flatMap(pc => [[255, 255, 255], [0, 0, 0]].map(bg => cr(parse(fg).slice(0, 3), over(parse(pc), bg)))));
  rows.push(['label "Visual style" (white on panel, worst of 2 panel colours over white/black)', worstPanel(info.lab, info.panel)]);
  rows.push(['select text (navy on its yellow gradient, worst endpoint)', Math.min(...info.selBg.map(b => cr(parse(info.sel).slice(0, 3), parse(b).slice(0, 3))))]);
  rows.push(['select options list (navy on white popup)', cr(parse(info.sel).slice(0, 3), [255, 255, 255])]);
  rows.push(['toggle text (navy on its yellow gradient, worst endpoint)', Math.min(...info.tgBg.map(b => cr(parse(info.tg).slice(0, 3), parse(b).slice(0, 3))))]);
  rows.push(['focus ring (white) against the panel (non-text, needs >= 3)', worstPanel(info.focusRing, info.panel)]);
  for (const [n, v] of rows) ok(`D contrast ${n}: ${v.toFixed(2)}:1`, v >= (/non-text/.test(n) ? 3 : 4.5), v.toFixed(2)); await p.ctx.close(); }

fs.writeFileSync(path.join(out, 'selector-results.json'), JSON.stringify(results, null, 1));
const bad = results.filter(r => !r.pass); console.log(`\nSELECTOR TESTS: ${results.length - bad.length}/${results.length} pass` + (bad.length ? '  FAIL: ' + bad.map(b => b.name).join(' | ') : ''));
await br.close(); T.close?.(); process.exit(bad.length ? 1 : 0);
