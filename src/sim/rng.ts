// Three independent seeded random streams, so that what the simulation does can never depend on what is drawn or heard.
//   rand()      SIMULATION stream: consumed only by simulation events that change the outcome (today: dropLoot, i.e. the pickups an obstacle spills).
//   fxRand()    EFFECTS/RENDER stream: sparks, smoke, fireworks, rubble layout, camera-shake jitter, overlay flicker, intro/ending scenes.
//   audioRand() AUDIO stream: the noise buffer of initAudio() and the engine-pitch wobble.
// Rule: simulation code calls rand() only for events that matter to the result; everything cosmetic calls fxRand(), even when it is
// triggered from inside the simulation step (a burst of sparks is spawned by a sim event but is not part of the result).
//
// Legacy switch (tests only): setLegacyRng(true) routes all three to the global Math.random, call for call in the old order, which reproduces
// the pre-turn-13 consumption sequence exactly (including initAudio's 44100 draws). It is never switched on by the game itself.

interface Stream { s: number; n: number }
const simS: Stream = { s: 0x2545F491, n: 0 }, fxS: Stream = { s: 0x9E3779B1, n: 0 }, auS: Stream = { s: 0x85EBCA6B, n: 0 };   // fixed defaults: even unseeded runs are reproducible
let legacy = false;
let pinned: number | null = null;   // tests only: every stream returns this constant (?pin=0.5), used to prove that two builds differ ONLY by their random numbers
let simSeedValue = 0x2545F491;

function next(st: Stream): number {   // mulberry32
  if (pinned !== null) return pinned;
  st.n++;
  st.s = (st.s + 0x6D2B79F5) | 0;
  let t = Math.imul(st.s ^ st.s >>> 15, 1 | st.s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

export function setLegacyRng(on: boolean) { legacy = on; }
export function pinRandom(v: number | null) { pinned = v; }
export function isLegacyRng() { return legacy; }

export function rand(): number { return legacy ? Math.random() : next(simS); }
export function fxRand(): number { return legacy ? Math.random() : next(fxS); }
export function audioRand(): number { return legacy ? Math.random() : next(auS); }

export function seedSim(n: number) { simSeedValue = n >>> 0; simS.s = simSeedValue; }
export function seedFx(n: number) { fxS.s = n >>> 0; }
export function seedAudio(n: number) { auS.s = n >>> 0; }
/** seeds the three streams from one number (distinct, fixed offsets so the streams are unrelated) */
export function seedAll(n: number) { seedSim(n); seedFx((n ^ 0x9E3779B9) + 1); seedAudio((n ^ 0x7F4A7C15) + 2); }
/** the seed the simulation stream was last given: store it with a recorded run to replay it */
export function simSeed() { return simSeedValue; }
/** how many numbers each stream has produced (new mode only; legacy draws go to Math.random). For tests: proves the simulation stream is exercised and, in the leak check, who consumed what. */
export function rngDraws() { return { sim: simS.n, fx: fxS.n, audio: auS.n }; }
