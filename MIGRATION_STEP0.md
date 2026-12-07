# Migration step 0 (turn 12): single file -> Vite + TypeScript, simulation separated from rendering

Goal: move the game without changing anything the player sees or any number the bots measure. Renderer, audio and scenes are
moved **unchanged**; only the seams between simulation and the rest were cut.

## How it was done (and why this way)

`tools/migrate-step0.mjs` cuts the frozen reference (`reference/rail-breaker.single-file.html`, md5 `0940bec0...`) by line ranges
into modules and applies a short list of exact-text patches (each must match exactly once). Re-running it regenerates `src/`.
Doing it by script instead of copy-paste means the move is auditable: the script *is* the diff, and nothing was retyped.

| module | reference lines | notes |
|---|---|---|
| `sim/util, save, math3d` | 100-102, 103-105, 190-196 | helpers, localStorage save, matrix math |
| `sim/levels` | 264-323 | zones, tuning table, `buildLevel` (imports only `util`) |
| `sim/game` | 331-337 | `newG`, `startLevel` |
| `sim/fx` | 341-347 | particles/pops/shake/flash/toast |
| `sim/gameplay` | 350-375, 379-510 | scoring, demolish, hammer, power, convoy, fail/win, medals |
| `sim/camera` | 376-378, 514, 644-656, 685-686 | `screenRay`, `snapCam`, `updateView`, `menuCam`, `proj` |
| `sim/step` | 624-635 | `simStep` |
| `render/gl, world, frame, overlay` | 108-189, 515-623, 513+636-643+657-684, 687-739 | WebGL, drawing, frame loop, 2D overlay/HUD |
| `audio/audio` | 199-261 | generated audio |
| `scenes/scenes` | 742-846 | intro + ending |
| `ui/ui` | 338, 849-922 | screens, `act`, listeners |
| `sim/state`, `sim/host`, `main`, `debug`, `test-hooks`, `bots/bot`, `ui/host-browser` | new | the seams (see below) |

### The four seams (everything that is not a verbatim move)

1. **Shared state.** ~20 script-level `let`s (`W, G, scene, paused, lvl, now, parts, pops, waves, sparks, shake, flashA, flashC, hitstop, slowmo, tension, duck`)
   became fields of one object, `gs` (`sim/state.ts`): an ES module cannot reassign an imported binding, an object field it can. A tokenizer (skips strings, template text, regexes,
   comments) rewrote every use mechanically.
2. **`host` hooks** (`sim/host.ts`). The sim used to call `sfx`, `boostSnd`, `music`, `showUI`, and touch `$('toast')`, `$('center')`, `$('warn')`, `$('hud')`, `$('lvlN')`, `setTimeout`
   inline. Those became `host.sfx/boostSnd/music/screen/toast/center/warn/hud/zone/theme/go/later`. Defaults are no-ops (Node); `ui/host-browser.ts` installs the real ones, with the
   same DOM operations in the same order.
3. **`viewport`** (`sim/state.ts`). Aiming (`screenRay`), `proj` and the projection aspect read `innerWidth/innerHeight/glc.width/glc.height`. In the browser `main.ts` installs live getters
   (exactly the same reads as before); in Node they default to 960x540, the viewport the bot harness always used.
4. **`bots/bot.ts`**: `tests/bot.js` ported 1:1; input is injected, so the same logic runs on DOM events (browser) and on direct field writes (Node).

### Every other change to the code, listed

- `curMesh=null` in `render()` assigned an imported binding (illegal in ES modules) -> `resetMesh()` exported by `render/gl.ts`.
- `newG()` had the key `cnt` twice (`cnt:W.grace` ... `cnt:{ring:0,boost:0}`); the first was dead (the later one wins). Removed so the literal type-checks.
- Typing only: `$` returns `any`, `SAVE:any`, `W:any` in `buildLevel`, optional `?` on a few sim function parameters.
- `'use strict'` is implicit in modules. `t0=performance.now()` (unused) dropped.
- 7 legacy modules (`render/*`, `audio`, `scenes`, `ui`) start with `// @ts-nocheck`: they are about 600 dense lines of untyped JS moved verbatim, and typing them is step 1.
  `tools/check-names.mjs` type-checks them *without* the marker and fails on any "cannot find name / import / assign to import" error, so a forgotten import cannot hide behind it.
- `window.__dbg` is kept (always present, as before). `window.__test` exists **only** in `--mode test` builds.

## Installed from npm (nothing else was downloaded)

`npm install -D vite typescript` -> 2 direct + 15 transitive packages, 17 in `node_modules` (67 MB). The lockfile also lists the other-platform binaries, which were not installed.

| package | version | license | role |
|---|---|---|---|
| vite | 8.4.1 | MIT | dev server + bundler (direct) |
| typescript | 7.0.2 | Apache-2.0 | type checker (direct) |
| @typescript/typescript-linux-x64 | 7.0.2 | Apache-2.0 | native compiler binary for this platform |
| rolldown | 1.3.4 | MIT | Vite 8's bundler |
| @rolldown/binding-linux-x64-gnu | 1.3.4 | MIT | its native binary |
| @rolldown/pluginutils | 1.1.1 | MIT | |
| @oxc-project/types | 0.160.0 | MIT | |
| lightningcss | 1.33.0 | **MPL-2.0** | CSS minifier used by Vite |
| lightningcss-linux-x64-gnu | 1.33.0 | **MPL-2.0** | its native binary |
| postcss | 8.5.34 | MIT | |
| nanoid | 3.3.20 | MIT | |
| picocolors | 1.1.1 | ISC | |
| picomatch | 4.0.7 | MIT | |
| fdir | 6.5.0 | MIT | |
| tinyglobby | 0.2.17 | MIT | |
| source-map-js | 1.3.0 | BSD-3-Clause | |
| detect-libc | 2.1.2 | Apache-2.0 | |

All are build-time tools; none is shipped inside the game (`dist-single/rail-breaker.html` has no third-party code and no external requests).
The two MPL-2.0 entries are dev-only; they are outside the asset policy (which is about game assets) but are flagged because MPL-2.0 is not on the allowed list.
`ASSETS.md` is unchanged: no external assets.

## Gate results (clean run of `npm run test:gates`: 13/13 passed; details in `evidence/turn12/`)

| gate | result |
|---|---|
| `tsc --noEmit` | clean; `sim/` fully typed. `tools/check-names.mjs`: 0 missing names/imports in the 7 `@ts-nocheck` modules |
| bots in **Node** (no browser, no DOM) | JSON **byte-identical** to `evidence/turn11/bots11_final.json`, 5 s. Casual strict: Z2 40/40, Z4 40/40, Z5 33/40, Z6 23/40. Competent + one error: 14/14, 22/22, 26/26, 30/30 |
| bots in **browser**, real DOM events: `dist` build over http, single-file over `file://` | both **byte-identical** to the same JSON, 7 s each |
| flow, 17 checks | **17/17** on the multi-file build (http) and **17/17** on the single-file build (`file://`); 0 page errors; 0 requests outside the page |
| pixels, intro vs the archived turn-11 PNGs | 1366x768: **30/30 byte-identical** in the first run. 800x450: single runs gave 27, 26, 27, 30 of 30; every archived frame was reproduced exactly by the new build (coverage 30/30, the 4th run was 30/30 on its own) |
| pixels, intro original vs new, CSS clock removed on both sides | **30/30 and 30/30** byte-identical (800x450 and 1366x768); baseline original-vs-original under the same procedure: 30/30 |
| pixels, scripted session (menu, levels, play, swing, pause, convoy, crash, win, result, ending; 35 frames) original vs new | `dist-test` 35/35 byte-identical; `dist` and `single` 34/35 plus one frame off by 2 px (max channel delta 1). Baseline original-vs-original: 33/35 plus two frames off by 20 and 2 px (delta 22 and 3). Criterion: byte-identical, or <= 36 px / delta <= 32, applied to the baseline too |

What the pixel numbers mean: the 3 literal-run misses at 800x450 are exactly the frames the *original* also fails to reproduce (it reproduced 26-27/30 of its own archived frames when re-run: wall-clock CSS animation
phase), and the 2-px scripted-session differences are the same size as the original's own run-to-run noise (software rasteriser). No frame differs in a way that is specific to the new code.

## Findings worth knowing (they decide what step 1 must do)

1. **Audio initialisation consumes the game's RNG.** `initAudio()` fills a 1-second noise buffer with 44100 `Math.random()` calls on first use, i.e. on the simulation's own random stream.
   The turn-11 bot reference contains that shift (it only moves the first run of a page: Z2 `casualScoreSum` 86818 vs 86838 without it). Proof, both directions: the original page *without* `AudioContext`
   gives `86838`, and so does Node without the draws; the original page *with* audio gives the reference, and so does Node with the 44100 draws replayed (`tests/bots-node.mjs`, documented there).
   Step 1: give audio and cosmetic effects their own RNG so that simulation results never depend on whether sound is on.
2. **The renderer also draws from the simulation's RNG** (`drawTrain` smoke, `updateView` camera-shake offsets called from `render()` as well as from the sim step, particle code in `drawParts`),
   and `drawParts`/`drawOverlay` still *advance* particles and floating texts (`parts`, `pops`) from inside drawing code. These are the remaining couplings between sim and renderer.
   They were deliberately left (the renderer must stay unchanged in step 0); they are why live play cannot be replayed from a seed yet. Bot runs are unaffected because they step synchronously, with no frames drawn.
3. **The original is not pixel-reproducible against itself** with the turn-11 capture script: CSS transitions/animations (`transition:opacity .8s` on the title card, `animation:cap .6s`, `blink`, `pulse`)
   run on the wall clock, not on the manual frame clock, so a few frames (0, 1, 7, 8, 11 depending on the run) vary between runs of the *same* build.
   The gate therefore has three parts (see `tests/pixel-gate.mjs`): literal comparison with the archived PNGs, the same with the CSS clock removed on both sides, and an original-vs-original baseline.
4. **`"type": "module"` broke the ~22 old CommonJS scripts** (`require`). They now live in `tests/legacy/` (own `package.json`, pointed at the reference copy), and `evidence/` got a CommonJS `package.json` too.

> Findings 1 and 2 were fixed in turn 13 (`docs/RNG_SEPARATION.md`); finding 3 is written up in `docs/PIXEL_NOISE.md`.

## Undo

`git tag`: `baseline-before-move` = the single-file game exactly as it ended turn 11; `step0-after-move` = this state. `git checkout baseline-before-move` restores the old project; no remote exists.
