# Rail Breaker: Zone Rush

Original Sonic-world-inspired 3D convoy-clearing game (custom WebGL, generated art/audio, original names and logos only).
This tree is **migration step 0** of `evidence/turn10/ARCHITECTURE_PROPOSAL.md`: the same game, now a Vite + TypeScript
project, with the simulation separated from the renderer. Nothing visible changed on purpose.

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
| `npm run test:gates` | every gate of turn 12 in one go (writes `evidence/turn12/GATES.txt`) |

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
    state.ts                  the shared mutable state object `gs` + keys/mouse/cam/view + `viewport`
    host.ts                   hooks the sim calls for anything that is not simulation (sound, HUD text, screens, timers); no-ops by default
    levels.ts  game.ts  gameplay.ts  step.ts  camera.ts  fx.ts  math3d.ts  util.ts  save.ts
    index.ts                  Node entry (re-exports everything)
  bots/bot.ts                 the test bot; same code in Node and in the browser, input injected
  render/     gl.ts world.ts frame.ts overlay.ts      the renderer, moved unchanged
  audio/      audio.ts                                 generated audio, unchanged
  scenes/     scenes.ts                                intro + ending cinematics, unchanged
  ui/         ui.ts host-browser.ts                    menus/HUD glue; host-browser.ts = the real implementation of sim/host.ts
tests/        bots-node.mjs bots-browser.mjs flow.mjs pixel-gate.mjs run-gates.mjs lib.mjs   (legacy/: turn 1-11 scripts, archived)
tools/        migrate-step0.mjs (how src/ was cut from the reference), build-single.mjs, check-names.mjs
evidence/     per-turn evidence; turn12/ has this migration's
```

## The rule that keeps `sim/` pure

`sim/` may import only from `sim/`. It reaches the outside world exclusively through `host` (`sim/host.ts`).
In the browser `ui/host-browser.ts` fills `host` with the real thing; in Node the no-op defaults stay.
`tools/check-names.mjs` + the Node bot run enforce it: if `sim/` touched the DOM it could not run in Node.
