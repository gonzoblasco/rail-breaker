# Separating the random streams (turn 13)

## The problem, and why it matters

Before this turn the whole game drew from ONE stream, the global `Math.random`. Three kinds of code pulled numbers from it:

| who | what it drew | does it change the *result* of a run? |
|---|---|---|
| simulation | `dropLoot`: where the pickups an obstacle spills land | **yes** (they can be collected) |
| simulation code, cosmetic | sparks, fireworks, rubble layout, speed lines, stall smoke | no, but it consumed numbers |
| renderer | train smoke, `drawParts`, overlay flicker, the camera-shake offsets inside `updateView` | no, but it consumed numbers |
| audio | the 44100-sample noise buffer in `initAudio` (once per page), engine wobble | no, but it consumed numbers |

Because the streams were shared, *whether sound was on* or *how many frames were drawn* changed the loot a run got (turn 12 found this: the very first run of a page was shifted by exactly the 44100 audio draws).
And `updateView` mixed a random shake offset into the camera matrices that **aiming** reads, so a cosmetic effect fed back into the simulation.
Consequence: a run could not be replayed from a seed once a renderer or audio was attached.

## The design (`src/sim/rng.ts`)

Three independent mulberry32 streams:

* `rand()` simulation stream: consumed ONLY by events that change the outcome. Today that is exactly one call site (`dropLoot`).
* `fxRand()` effects/render stream: everything cosmetic, **even when triggered from inside the simulation step** (a burst of sparks is caused by a sim event, but which sparks fly where is not part of the result).
* `audioRand()` audio stream.

The rule is by *purpose*, not by *file*: "does the outcome of the run depend on this number?" decides the stream.

Camera shake: the aiming camera (`view`, used by `screenRay`/`proj`) has no jitter any more. The renderer builds its own shaken matrix (`applyShake()` -> `rview.vp`, 2 draws from `fxRand`) and the 2D overlay projects with it (`projR`),
so the picture shakes exactly as before while the simulation's camera is a pure function of simulation state.

Seeding: a page seeds the three streams from `crypto.getRandomValues` (does not touch `Math.random`); tests use `seedAll(n)`. `?seed=N` fixes them in a page, `?pin=0.5` makes every draw return 0.5, `?legacy=1` switches the compat mode on (tests only).

### Legacy switch (tests only)

`setLegacyRng(true)` (also done by `installSeededRandom()`) routes all three functions to the global `Math.random`, call for call in the old order, and keeps the shake jitter inside `updateView` (2 draws per call), so the pre-turn-13 consumption sequence is reproduced exactly,
including `initAudio`'s 44100 draws (the Node harness replays them explicitly). The game never turns it on.

## Gates (defined in `GATES_TURN13.md` before any code was written; results in `evidence/turn13/`)

**A. legacy on = old behaviour.** Bots in Node, in the browser on the multi-file build and on the single-file build: JSON byte-identical to `evidence/turn11/bots11_final.json`. Flow 17/17 on both builds.
Extra: the scripted 35-frame session of the new build in legacy mode is byte-identical to the frozen original (35/35).

**B. determinism.** 6 bot runs (zones 2, 4, 5, 5, 6, 6; wins and losses; 2,665-3,475 frames each, every frame a distinct state) recorded as per-frame input. Each replayed from the same seed: idle (sim only) twice, and "busy" (every frame 18,000 numbers drawn from the effects and audio streams,
render-side shake built; in the browser the real `frame()` with WebGL, 2D overlay and particles, plus an initialised AudioContext). The simulation-state hash (`src/sim/hash.ts`, floats by exact bits; excludes particles, floating texts, shake/flash, rubble layout) is identical on **every frame**, and equal to the hash of the recorded run.
`Math.random` is never called (counted). Negative control: with the legacy switch on, the same busy replay diverges in 6/6 scenarios (first divergence at frames 73-165), so the test can fail.
In the browser the digests of the multi-file and the single-file builds are identical.

Two things the test had to learn about state that survives `startLevel()` (found because the record-vs-replay check failed, not by reading the code):
the one-time hint table `seen`, and `SAVE.best` (a finished run writes its best score and the next run's result compares against it). A replay therefore starts from a canonical state: hints cleared, fresh save, nothing pressed, mouse centred, view derived from the snapped camera.

**C. new baseline** (no tuning): Z2 40/40, Z4 40/40, Z5 33/40, Z6 23/40; competent + one error wins 14/14, 22/22, 26/26, 30/30. Node and browser JSON byte-identical. All inside the bands.
Win counts are identical to the turn-11 reference; what changed is `casualScoreSum`, margins and clean-run scores a little (the loot that the simulation stream spills is now a different, equally fair, sequence).

**D. visuals** (`tests/pixel-rng.mjs`): see `evidence/turn13/pixels_*/report.json` and the contact sheets. 35-frame scripted session, before = frozen original, after = new build.
The test separates three causes of a pixel difference with extra runs: rasteriser noise (original twice), effects randomness (new build with 3 seeds), and a **pinned-random experiment**: with every random draw forced to 0.5 in BOTH builds
(`Math.random = () => .5` in the original, `?pin=0.5` in the new one) the sessions must be identical. 800x450: 32/35 byte-identical, the other 3 off by 20, 2 and 2 px = the original's own noise; 1366x768: 35/35 byte-identical.
That proves the two builds differ **only** by which random numbers they draw.

## Known limits (reported, not hidden)

* Camera-shake frames (`intro_08`, `intro_09` in the session): the shake jitter is a random number too, so those frames differ by a camera offset of the same magnitude, not only by particle positions.
  Since the aiming camera no longer carries the jitter, shake no longer perturbs where the mouse aims. That is a deliberate behaviour change (the point of the turn), invisible in the picture.
* Browser and Node hashes are not bit-equal: Chromium's V8 and Node's V8 round some `Math.sin/cos/atan2` results 1 ulp apart (obstacle rotation `ry` in `buildLevel`, e.g. -2.770247791777728 vs -2.7702477917777277). Reproducibility holds *within* an engine.
  (The bot JSONs are equal across engines because they round.)
* The `seen` hint table and `SAVE` are session-global state outside `gs`; they are reset only by the replay protocol, not by `startLevel()`.
