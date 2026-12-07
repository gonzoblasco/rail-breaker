// The test bot of turns 8-11 (tests/bot.js), ported 1:1 to a module that works in Node AND in the browser.
// Only the way input reaches the game differs, so it is injected:
//   - browser harness: dispatches real KeyboardEvent/MouseEvent on window (exactly what bot.js did)
//   - Node harness:    writes the same fields the DOM listeners write (keys / mouse), see tests/bots-node.mjs
// The decision logic below is a line-for-line copy; do not "improve" it, the reference numbers depend on it.
import { gs } from '../sim/state.ts';
import { nextObs } from '../sim/gameplay.ts';
import { proj } from '../sim/camera.ts';
import { seedSim, setLegacyRng } from '../sim/rng.ts';

export interface BotIO {
  key(code: string, on: boolean): void;
  mmove(x: number, y: number): void;
  mbtn(on: boolean): void;
}
export interface BotEnv extends BotIO {
  /** start a level the way the UI does (browser: __dbg.act('play', n)) */
  begin(level: number): void;
  /** one fixed simulation step (simStep + updateView) */
  step(dt: number): void;
}

/** legacy mode only: deterministic global Math.random (same generator as bot.js). In the new RNG mode the simulation has its own seeded stream and Math.random is never read. */
let _s = 1;
function mul() { _s |= 0; _s = _s + 0x6D2B79F5 | 0; let t = Math.imul(_s ^ _s >>> 15, 1 | _s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
/** the legacy compat switch: patches the global Math.random AND routes all three streams (sim, effects, audio) to it, call for call, in the old order */
export function installSeededRandom() { Math.random = mul; setLegacyRng(true); }
/** seeds the run: the simulation stream (new RNG) and, for legacy mode, the patched global Math.random. Effects and audio streams are not touched. */
export function seed(n: number) { _s = n * 7919 + 13; seedSim(n * 7919 + 13); }

function mk(sd: number) { let a = (sd * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function createBot(io: BotIO) {
  const down: Record<string, boolean> = {};
  let S: any = null;
  function key(code: string, on: boolean) { if (!!down[code] === on) return; down[code] = on; io.key(code, on); }
  function mmove(x: number, y: number) { io.mmove(x, y); }
  function mbtn(on: boolean) { io.mbtn(on); }
  function releaseMove() { ['KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach(k => key(k, false)); }
  function releaseAll() { releaseMove(); key('Space', false); key('KeyE', false); }
  const dead = (o: any) => gs.W.grace + (o.s - 3.7) / gs.W.speed;      // game time at which the convoy reaches this obstacle
  function reset(opts: any, sd: number) {
    releaseAll();
    S = Object.assign({ reaction: .22, boostSlack: 6, detour: true, useGem: true, mistakeId: -1, dawdleId: -1, mistDone: false, aim: 0, hes: 0, clicking: false, log: {}, gemTap: false, mx: 0, my: 0, rng: mk((sd || 1) + 99), acq: 0, lastTgt: -1, curReact: null, boostBreak: false }, opts || {});
    S.draw = () => S.reactRange ? S.reactRange[0] + S.rng() * (S.reactRange[1] - S.reactRange[0]) : S.reaction; S.curReact = S.draw();
  }
  function aimAt(x: number, z: number) { const q = proj(x, 1, z); if (q) { S.mx = q.x; S.my = q.y; mmove(q.x, q.y); } }
  function tick(dt: number) {
    const g = gs.G; const W = gs.W; if (!g || gs.scene !== 'play' || g.phase !== 'run' || gs.paused) { releaseAll(); return; }
    const p = g.P;
    if (S.clicking) { mbtn(false); S.clicking = false; }
    if (S.gemTap) { key('KeyE', false); S.gemTap = false; }
    for (const o of W.obs) if (!o.alive && !S.log[o.id]) S.log[o.id] = { tc: g.t, type: o.type };
    const o = nextObs(); if (!o) { releaseAll(); return; }
    const sp = Math.hypot(p.vx, p.vz);
    if (S.reactRange && !S.noAcq && S.lastTgt !== o.id) { S.lastTgt = o.id; S.acq = S.draw(); }
    if (S.acq > 0) { S.acq -= dt; releaseMove(); key('Space', false); return; }
    if (p.stall > 0) { releaseAll(); return; }
    // power charge: use on clusters (>=2 inside the blast) or as an emergency
    if (S.useGem && g.gem) {
      const near = W.obs.filter((q: any) => q.alive && Math.hypot(q.x - p.x, q.z - p.z) < 9).length;
      if (near >= 2 || (near >= 1 && dead(o) - g.t < 2.5)) { key('KeyE', true); S.gemTap = true; }
    }
    // choose goal
    const dO = Math.hypot(o.x - p.x, o.z - p.z), slack = dead(o) - g.t - dO / 13;
    let gx, gz, mode;
    if (o.type === 'L') { gx = o.x; gz = o.z; mode = 'ram'; }
    else { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 1; gx = o.x + dx / d * (o.r + 2.2); gz = o.z + dz / d * (o.r + 2.2); mode = 'swing'; }
    let detour = false;
    if (S.detour && slack > (S.detourSlack ?? 5)) { let best: any = null, bd = S.detourR ?? 9; for (const k of g.pick) { if (k.dead || !k.land) continue; const d = Math.hypot(k.x - p.x, k.z - p.z); if (d < bd) { bd = d; best = k; } } if (best && (S.ringHunt || g.boost < 85 || best.t !== 'ring')) { gx = best.x; gz = best.z; detour = true; } }
    // mistake: hesitate before a roadblock
    if (!S.mistDone && o.id === S.mistakeId && o.type === 'L' && dO < 14 && !detour) { S.hes = 1.6; S.mistDone = true; }
    if (S.dawdleId >= 0 && !S.dawdleDone && o.id === S.dawdleId && dO < 14) { S.hes = S.dawdleSec || 5; S.dawdleDone = true; }
    if (S.hes > 0) { S.hes -= dt; releaseAll(); return; }
    // steering with simple avoidance of pillars and other obstacles
    let sx = gx - p.x, sz = gz - p.z; const dg = Math.hypot(sx, sz) || 1; sx /= dg; sz /= dg;
    const rep = (q: any, r: number) => { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1, lim = r + 3.2; if (d < lim) { const w = (1 - (d - r) / 3.2) * 2.2; sx += dx / d * w; sz += dz / d * w; } };
    for (const q of W.pillars) rep(q, q.r);
    for (const q of W.obs) if (q.alive && q !== o) rep(q, q.r);
    const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;
    let go = true;
    if (mode === 'swing' && !detour) { if (dg < sp / 3.4 + .5) go = false; }
    if (!go) releaseMove(); else { key('KeyD', sx > .38); key('KeyA', sx < -.38); key('KeyS', sz > .38); key('KeyW', sz < -.38); }
    // boost: only when running late and far from the target; never into a barrier
    const wantBoost = !detour && S.boostSlack > 0 && slack < S.boostSlack && dg > 12 && g.boost > 6;
    const bb = S.boostBreak && o.type === 'L' && !detour && g.boost > 5 && dg > 1.2;
    key('Space', wantBoost || bb);
    // hammer
    if (mode === 'swing' && !detour) {
      const reach = dO - o.r;
      if (reach < 9) aimAt(o.x, o.z);
      if (reach <= 3.2 && p.swing < 0 && p.commit <= 0) {
        S.aim += dt;
        if (S.aim >= S.curReact) {
          if (!S.mistDone && o.id === S.mistakeId) { S.mistDone = true; aimAt(p.x - (o.x - p.x) * 2, p.z - (o.z - p.z) * 2); } // swing at thin air: a real miss
          mbtn(true); S.clicking = true; S.aim = 0; S.curReact = S.draw();
        }
      } else if (reach > 3.2) S.aim = 0;
    }
  }
  return { reset, tick, releaseAll, get S() { return S; }, dead };
}

/** run one full attempt exactly like window.runBot did: seed -> start level -> bot ticks + fixed 1/60 steps until the scene changes */
export function runBot(bot: ReturnType<typeof createBot>, env: BotEnv, level: number, opts: any, sd: number) {
  seed(sd || 1); env.begin(level); bot.reset(opts, sd || 1); const dt = 1 / 60; let n = 0;
  while (gs.scene === 'play' && n < 60 * 240) { bot.tick(dt); env.step(dt); n++; }
  bot.releaseAll();
  const W = gs.W, G = gs.G;
  const obs = W.obs.map((o: any) => { const l = bot.S.log[o.id]; const dl = bot.dead(o); return { id: o.id, type: o.type, s: Math.round(o.s), dead: +dl.toFixed(1), tc: l ? +l.tc.toFixed(1) : null, margin: l ? +(dl - l.tc).toFixed(1) : null }; });
  return { win: gs.scene === 'result', scene: gs.scene, t: +G.t.toFixed(1), score: G.score, maxChain: G.maxChain, sc: Object.assign({}, G.sc), cnt: Object.assign({}, G.cnt), bonus: G.sc.ring + G.sc.boost, obs, crash: G.crash ? G.crash.id : null, res: G.res || null };
}

/** the exact battery tests/…/bots8.js ran per zone (casual strict x40 seeds, competent with one error x2 seeds, clean run) */
export function zoneBattery(bot: ReturnType<typeof createBot>, env: BotEnv, buildLevel: (i: number) => any, L: number) {
  const n = buildLevel(L).obs.length, N = 40; let cw = 0, csum = 0; const lost: Record<string, number> = {};
  for (let sd = 1; sd <= N; sd++) { seed(sd); const r = runBot(bot, env, L, { reactRange: [.40, .55], boostSlack: 0, useGem: false, detour: false, mistakeId: sd % n }, sd); if (r.win) cw++; else lost[r.crash as any] = (lost[r.crash as any] || 0) + 1; csum += r.score || 0; }
  let pw = 0, pt = 0, pm = 99, sumM = 0, cnt = 0;
  for (let id = 0; id < n; id++) for (const sd of [1, 2]) { seed(sd); const r = runBot(bot, env, L, { reaction: .22, boostSlack: 6, detour: true, useGem: true, mistakeId: id }, sd); pt++; if (r.win) pw++; const ms = r.obs.map((o: any) => o.margin ?? -99); pm = Math.min(pm, Math.min(...ms)); sumM += ms.reduce((a: number, b: number) => a + b, 0); cnt += ms.length; }
  seed(1); const c = runBot(bot, env, L, { reaction: .22, boostSlack: 6, detour: true, useGem: true }, 1);
  return { casual: cw, N, lost, casualScoreSum: csum, comp: pw, pt, worst: +pm.toFixed(3), meanMargin: +(sumM / cnt).toFixed(4), cleanMin: +Math.min(...c.obs.map((o: any) => o.margin)).toFixed(3), cleanScore: c.score };
}
