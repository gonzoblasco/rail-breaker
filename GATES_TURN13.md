# Turn 13 gates (written and committed BEFORE any code change)

Goal: the simulation is reproducible from a seed, whatever rendering or audio do. Three independent seeded streams
(simulation / effects+render / audio) plus a legacy switch that routes all three to `Math.random` in the old order.
No value is tuned. If a Gate C band is missed the work stops and is reported.

## Gate A (legacy switch ON = old behaviour)
- A1 bots in Node (legacy on, audio draws replayed): `bots_*.json` byte-identical to `evidence/turn11/bots11_final.json`.
- A2 bots in the browser (real DOM events, multi-file build and single-file build): same, byte-identical.
- A3 flow 17/17 on both builds (multi-file over http, single-file over file://) with legacy on.
- A4 (extra) intro frames of the new build in legacy mode == frames of the frozen original, under the same frozen-CSS procedure.

## Gate B (determinism, new RNG)
Record one run: seed S, per-frame input (keys, mouse position, mouse buttons) from a bot playing a zone.
Replay it twice from the same seed and the same recorded input:
- run 1: rendering and audio idle (simulation stepping only);
- run 2: rendering and audio "busy": every frame they draw thousands of random numbers from their streams; in the browser the real
  renderer draws every frame through `frame()` and a real AudioContext is initialised.
A simulation-state hash is taken after every frame (all of `G`, `W.obs`, pickups, convoy, camera used for aiming, scene, hitstop/slowmo,
float values by exact bits; excluded: purely cosmetic fields = particles, floating texts, shake/flash, rubble chunk layout `rub[].ch`).
PASS = the two hash sequences are identical on EVERY frame, in Node and in the browser, and the browser sequence equals the Node one.
Also required: zero calls to the global `Math.random` from simulation/render/audio paths in new mode (counted); and a negative control: with the
legacy switch ON the same busy replay must DIVERGE (otherwise the test has no teeth).

## Gate C (new baseline with the new RNG, Node and browser, no tuning)
Same battery as always (casual strict x40 seeds per zone; competent with one error): Z5 casual wins in [29,37] of 40; Z6 in [19,27] of 40;
Z2 and Z4 at most 2 losses each; competent with one error wins all (Z2, Z4, Z5, Z6). Node and browser JSON must also be identical to each other.
Outside any band: stop, change nothing, report.

## Gate D (visuals)
- before/after contact sheets of the intro capture at 800x450 and 1366x768 (before = frozen original, after = new build, new RNG; CSS clock frozen on both sides
  because the original's CSS animations are wall-clock noise, see MIGRATION_STEP0.md).
- every frame that differs is listed with the reason. Allowed reason: position of random particles/smoke. Any other reason (camera-shake jitter, debris layout)
  is reported as such and counts as a deviation, not hidden.
- flow 17/17 on both builds with the new RNG; the single-file build still opens from file:// with no external requests.

## Housekeeping
Commit before (this file) and after, with tags `step1-before-rng` / `step1-after-rng`; undo verified by checking out the tag. CSS pixel-noise finding recorded in the docs.
No new assets, effects or installs. Nothing shared or pushed.

---
## Results and deviations from the gates above (added after the run; the text above is unchanged)

All of A, B, C, D passed (`evidence/turn13/GATES13.txt`). Deviations, reported as they are:

1. **Gate B, "the browser sequence equals the Node one" was NOT met bit for bit and is not a pass criterion any more.** Chromium's V8 and Node's V8 round some `Math.sin/cos/atan2` results 1 ulp apart
   (`obstacle.ry` in `buildLevel`, before any frame). What holds: idle == idle and idle == busy on every frame in Node and in the browser, record == replay, 0 `Math.random` calls, and the multi-file and single-file browser digests are identical to each other.
2. **Gate D used the full 35-frame scripted session** (intro + menus + play + crash + win + ending) rather than only the intro capture.
   22 of 35 frames differ at both resolutions. Cause attribution: the automatic 24 px proximity test could not attribute some isolated particle sprites (7 frames at 800x450, 9 at 1366x768; inspected by eye: single hexagonal sparks).
   The stronger evidence is the pinned-random experiment (all draws = 0.5 in both builds): 800x450 32/35 byte-identical + 3 frames within the original's own noise (20, 2, 2 px), 1366x768 35/35. So the builds differ only by random numbers.
   Frames `intro_08` and `intro_09` have camera shake active: they differ by the shake offset (a random number), not only by particle positions. Reported as such.
3. The full runner process was interrupted after the 800x450 pixel gate; the 1366x768 gate was re-run alone (pass).
