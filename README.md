# Rail Breaker: Zone Rush

Original 3D convoy-clearing game (custom WebGL, generated art/audio, original names and logos only).

**Jugar online / Play online:** https://gonzoblasco.github.io/rail-breaker/
This tree is **migration step 0 + turn 13** of `evidence/turn10/ARCHITECTURE_PROPOSAL.md`: the same game, a Vite + TypeScript
project, with the simulation separated from the renderer and, since turn 13, three independent random streams (simulation / effects / audio),
so a run is reproducible from a seed whatever rendering or audio do (`docs/RNG_SEPARATION.md`). Nothing visible changed on purpose.

## Commands

| command | what it does |
|---|---|
| `npm install` | installs Vite + TypeScript (only dev dependencies, see `MIGRATION_STEP0.md`) |
| `npm run dev` | Vite dev server |
| `npm run build` | `dist/` multi-file build (serve over http) |
| `npm run build:single` | `dist-single/rail-breaker.html`: ONE self-contained file, opens from `file://` (fallback build) |
| `npm run build:test` / `build:single-test` | same builds plus `window.__test` hooks for the tests (never in the normal builds) |
| `npm run typecheck` | `tsc --noEmit` (the `sim/` modules are fully type-checked; legacy renderer/UI files carry `@ts-nocheck`) |
| `npm run test:bots` | bot battery in Node against the pure simulation, no browser |
| `npm run test:gates` (alias `test:gates13`) | **the official runner**: every gate of turn 13 (A legacy, B determinism, C new baseline, D visuals) in one go (`--skip-slow` leaves out the ~40 min of browser replays and pixel sessions); writes to the untracked `.gates/turn13/`, so it never dirties tracked files |
| `npm run test:determinism` | Gate B in Node: record, replay idle vs busy, per-frame state hash, `Math.random` leak check, negative control |
| `npm run test:gates-legacy12` | historical turn-12 runner (`tools/legacy/`): compares against the frozen turn-11 baseline and is expected to fail on bots and pixels |

Test-only URL parameters (test builds or any build): `?seed=N` fixed seeds, `?pin=0.5` every random draw = 0.5, `?legacy=1` old shared-`Math.random` sequence.

## Layout

```
index.html                    HTML/CSS shell (HUD + overlays), loads src/main.ts
reference/                    frozen single-file original (turn 11 final, md5 0940bec0...); never edited
src/
  main.ts                     browser entry: viewport getters, host hooks, first frame
  debug.ts                    window.__dbg (kept from the original)
  test-hooks.ts               window.__test, only in `--mode test` builds
  dom.ts                      $()
  sim/        PURE, runs in Node: no document / window / WebGL / audio
    rng.ts                    the 3 random streams (rand / fxRand / audioRand) + legacy switch; hash.ts: simulation-state hash
    state.ts                  the shared mutable state object `gs` + keys/mouse/cam/view + `viewport`
    host.ts                   hooks the sim calls for anything that is not simulation (sound, HUD text, screens, timers); no-ops by default
    levels.ts  game.ts  gameplay.ts  step.ts  camera.ts  fx.ts  math3d.ts  util.ts  save.ts
    index.ts                  Node entry (re-exports everything)
  bots/bot.ts replay.ts       the test bot (same code in Node and browser, input injected); record/replay of a run for the determinism gate
  render/     gl.ts world.ts frame.ts overlay.ts      the renderer, moved unchanged
  audio/      audio.ts                                 generated audio, unchanged
  scenes/     scenes.ts                                intro + ending cinematics, unchanged
  ui/         ui.ts host-browser.ts                    menus/HUD glue; host-browser.ts = the real implementation of sim/host.ts
tests/        bots-node bots-browser flow determinism determinism-browser pixel-gate pixel-rng smoke check-bands run-gates run-gates13 lib (.mjs)   (legacy/: turn 1-11 scripts, archived)
tools/        migrate-step0.mjs (how src/ was cut from the reference), build-single.mjs, check-names.mjs
evidence/     per-turn evidence; turn12/ migration, turn13/ random streams
docs/         RNG_SEPARATION.md (turn 13), PIXEL_NOISE.md (why screenshot comparisons are noisy: read before trusting one)
```

## The rule that keeps `sim/` pure

`sim/` may import only from `sim/`. It reaches the outside world exclusively through `host` (`sim/host.ts`).
In the browser `ui/host-browser.ts` fills `host` with the real thing; in Node the no-op defaults stay.
`tools/check-names.mjs` + the Node bot run enforce it: if `sim/` touched the DOM it could not run in Node.
