// Bot battery against the pure simulation, in Node, no browser, no DOM.
//   node tests/bots-node.mjs [out.json] [--legacy]      (Node >= 22.18 runs the .ts modules directly)
// default = the NEW random streams (simulation RNG separated from effects/audio): a new baseline, nothing to compare byte-for-byte.
// --legacy = old consumption sequence (everything on the patched global Math.random, audio draws replayed): must be byte-identical to evidence/turn11/bots11_final.json.
import fs from 'node:fs';
import { gs, keys, mouse, startLevel, simStep, updateView, buildLevel } from '../src/sim/index.ts';
import { createBot, installSeededRandom, zoneBattery } from '../src/bots/bot.ts';

const LEGACY = process.argv.includes('--legacy');
if (LEGACY) installSeededRandom();   // patches Math.random AND switches the legacy compat mode on

// The browser harness started every run through the UI (act('play')), and the very first act() called initAudio(),
// which fills a 1-second noise buffer with Math.random(): 44100 draws on the game's own RNG, once per page.
// That shifts the loot RNG of the first run only, and the turn-11 reference numbers contain it.
// There is no audio here, so the draws are replayed explicitly to stay byte-identical. (Step 1 should give audio its own RNG.)
const AUDIO_NOISE_DRAWS = !LEGACY || process.env.RB_NO_AUDIO_DRAWS === '1' ? 0 : 44100;   // new RNG: audio has its own stream, nothing to replay   // 0 only for the cross-check against a page without AudioContext
let audioInitDone = false;

const env = {
  key(code, on) { if (on) keys[code] = true; else { keys[code] = false; if (code === 'KeyE') keys._e = false; } },   // keydown / keyup listeners
  mmove(x, y) { mouse.x = x; mouse.y = y; },                                                                        // mousemove listener
  mbtn(on) { if (on) { mouse.down = true; mouse.pressed = true; } else mouse.down = false; },                       // mousedown / mouseup
  begin(level) { if (!audioInitDone) { audioInitDone = true; for (let i = 0; i < AUDIO_NOISE_DRAWS; i++) Math.random(); } startLevel(level); },
  step(dt) { simStep(dt); updateView(dt); },
};
const bot = createBot(env);

const out = process.argv.slice(2).find(a => !a.startsWith('--')) || 'bots-node.json';
const R = {};
const t0 = Date.now();
for (const L of [1, 3, 4, 5]) R[L] = zoneBattery(bot, env, buildLevel, L);
fs.writeFileSync(out, JSON.stringify(R));
for (const L of Object.keys(R)) { const r = R[L]; console.log('Z' + (+L + 1), 'casual', r.casual + '/' + r.N, JSON.stringify(r.lost), '| comp+1err', r.comp + '/' + r.pt, 'worst margin', r.worst, 'mean margin', r.meanMargin, '| clean min margin', r.cleanMin, 'score', r.cleanScore); }
console.log('wrote', out, 'in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
