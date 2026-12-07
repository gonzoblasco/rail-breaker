// Gate B (Node): the simulation must be reproducible from a seed and the recorded input, no matter what rendering and audio do.
//   node tests/determinism.mjs [outDir]
// 1. record bot runs with the NEW random streams (per-frame input + per-frame simulation hash), save evidence/turn13/recordings.json for the browser test
// 2. replay each one from the same seed and input: (a) idle (no rendering/audio) twice, (b) "busy": every frame the effects and audio streams are drained
//    (3 x N draws) and the render-side camera shake is built; hashes must be identical on EVERY frame, and equal to the recorded run
// 3. leak detector: the global Math.random must never be called in the new mode
// 4. negative control: with the legacy switch ON the same busy replay must diverge (proves the test can fail, and proves what turn 13 fixed)
import fs from 'node:fs';
import { buildLevel, applyShake, fxRand, audioRand, rngDraws, setLegacyRng, simHash } from '../src/sim/index.ts';
import { keys, mouse } from '../src/sim/state.ts';
import { createBot, installSeededRandom } from '../src/bots/bot.ts';
import { record, replay } from '../src/bots/replay.ts';

const outDir = process.argv[2] || 'evidence/turn13'; fs.mkdirSync(outDir, { recursive: true });
const DRAWS = 3000;   // per phase per frame, per stream -> 2 streams x 3 phases x 3000 = 18000 random numbers every frame (a real frame draws ~10-100)
const realRandom = Math.random; let mathCalls = 0;
Math.random = () => { mathCalls++; return realRandom(); };

const env = {   // Node input path: the same fields the DOM listeners write
  key(code, on) { if (on) keys[code] = true; else { keys[code] = false; if (code === 'KeyE') keys._e = false; } },
  mmove(x, y) { mouse.x = x; mouse.y = y; },
  mbtn(on) { if (on) { mouse.down = true; mouse.pressed = true; } else mouse.down = false; },
};
const bot = createBot(env);
const casual = (L, sd) => ({ reactRange: [.40, .55], boostSlack: 0, useGem: false, detour: false, mistakeId: sd % buildLevel(L).obs.length });
const comp = (id) => ({ reaction: .22, boostSlack: 6, detour: true, useGem: true, mistakeId: id });
const SCENARIOS = [
  { name: 'Z2 competent+error', L: 1, opts: comp(3), sd: 1 },
  { name: 'Z4 casual seed 4', L: 3, opts: casual(3, 4), sd: 4 },
  { name: 'Z5 casual seed 7', L: 4, opts: casual(4, 7), sd: 7 },
  { name: 'Z5 casual seed 12', L: 4, opts: casual(4, 12), sd: 12 },
  { name: 'Z6 casual seed 2', L: 5, opts: casual(5, 2), sd: 2 },
  { name: 'Z6 competent+error', L: 5, opts: comp(6), sd: 1 },
];

function busyHooks() {
  const burn = () => { let a = 0; for (let i = 0; i < DRAWS; i++) a += fxRand() + audioRand(); return a; };
  return { busy: (ph) => { burn(); if (ph === 'after') applyShake(); } };   // before / mid / after of every frame
}
function firstDiff(a, b) { const n = Math.max(a.length, b.length); for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i + 1; return -1; }

let bad = 0; const rows = []; const recordings = [];
for (const S of SCENARIOS) {
  const c0 = mathCalls, d0 = rngDraws();
  const { rec, hashes } = record(bot, S.L, S.opts, S.sd);
  const simDraws = rngDraws().sim - d0.sim, fxDraws = rngDraws().fx - d0.fx;
  const idle1 = replay(rec), idle2 = replay(rec);
  const f0 = rngDraws();
  const busy = replay(rec, busyHooks());
  const busyBurn = (rngDraws().fx - f0.fx);
  const distinct = new Set(hashes).size;
  const r = { name: S.name, frames: rec.frames.length, distinctHashes: distinct, simDraws, fxDrawsInRecord: fxDraws, busyFxDraws: busyBurn,
    idle_vs_idle: firstDiff(idle1, idle2), idle_vs_busy: firstDiff(idle1, busy), record_vs_idle: firstDiff(hashes, idle1), mathRandomCalls: mathCalls - c0 };
  rows.push(r); recordings.push({ name: S.name, rec, hashes: idle1 });
  const ok = r.idle_vs_idle === -1 && r.idle_vs_busy === -1 && r.record_vs_idle === -1 && r.mathRandomCalls === 0 && distinct > 100 && simDraws > 0;
  if (!ok) bad++;
  console.log((ok ? 'PASS ' : 'FAIL ') + S.name.padEnd(22), JSON.stringify(r));
}
fs.writeFileSync(outDir + '/recordings.json', JSON.stringify(recordings));

// negative control: legacy switch on, Math.random patched to a deterministic generator; the same busy replay must now DIVERGE from the idle one
installSeededRandom(); const seededRandom = Math.random; let ctl = 0;
for (const S of SCENARIOS) {
  const { rec } = recordings.find(x => x.name === S.name);
  Math.random = seededRandom; const idle = replay(rec);
  Math.random = seededRandom; const busy = replay(rec, busyHooks());
  const d = firstDiff(idle, busy); const diverged = d !== -1; if (diverged) ctl++;
  console.log((diverged ? 'DIVERGES (as the control should) ' : 'does not diverge ') + S.name.padEnd(22), 'first differing frame:', d);
}
setLegacyRng(false);
const controlOk = ctl > 0;
console.log(controlOk ? 'PASS negative control: legacy mode diverges in ' + ctl + '/' + SCENARIOS.length + ' scenarios' : 'FAIL negative control: legacy never diverged, the test cannot detect coupling');
console.log(bad === 0 && controlOk ? 'GATE B (Node): PASS' : 'GATE B (Node): FAIL');
process.exit(bad === 0 && controlOk ? 0 : 1);
