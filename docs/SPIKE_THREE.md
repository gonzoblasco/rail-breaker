# Spike: would three.js be a better renderer? (turn 14a, branch `spike-three`)

Gates were written before measuring (`GATES_TURN14A.md`, tag `spike-three-before`). Result tag: `spike-three-after`.
Everything is software rendering (SwiftShader on CPU): **only relative numbers mean anything**; absolute milliseconds say nothing about a GPU.
The current renderer, `src/` and the default build were not touched (Gate A). All spike code is in `spike-three/` and `spike-three.html`; its builds are `dist-spike-*` (gitignored).
Reproduce: `node spike-three/build-single.mjs && node spike-three/measure.mjs`.

## Installed (exactly this, from npm; `npm install three` + `npm install -D @types/three`)

| package | version | licence | role |
|---|---|---|---|
| three | 0.187.0 | MIT | the library (the only one that can end up in a build) |
| @types/three | 0.187.0 | MIT | TypeScript types (dev only) |
| @dimforge/rapier3d-compat | 0.12.0 | **Apache-2.0** | dependency of @types/three (types only, dev) |
| @tweenjs/tween.js | 23.1.3 | MIT | dependency of @types/three (dev) |
| @types/stats.js | 0.17.4 | MIT | dependency of @types/three (dev) |
| @types/webxr | 0.5.24 | MIT | dependency of @types/three (dev) |
| fflate | 0.8.4 | MIT | dependency of @types/three (dev) |
| meshoptimizer | 1.1.1 | MIT | dependency of @types/three (dev) |

8 new lockfile entries, nothing else. All are on the allowed licence list (MIT, Apache-2.0). No assets, no models, no textures: the floor checker is vertex geometry.

## What was built
Zone 1 intro frame (sceneT = 2.5 s, train placed in view, same camera as the game): floor, route, train, Roadblock, Steel Barrier, Stacked Blockade.
`MeshStandardMaterial` (roughness .85, metalness 0), one `HemisphereLight` + one `DirectionalLight`, sRGB output, ACES filmic. No shadows, bloom, post, outlines. Light intensities (1.0 and 2.0) were fixed before measuring and never changed.
Fairness: the CURRENT renderer is measured on the same reduced scene (scenery arrays emptied in page state) and on its full frame.

## Gate A: default untouched: PASS
`git diff step1-after-rng -- src` empty; default `dist/` sha256 identical file by file before/after (`evidence/turn14a/dist_before.sha`); Node bots byte-identical to `evidence/turn13/bots_new_node.json`.

## Gate B: contrast, bar 3:1 (no tuning)
Method: palette.js's WCAG ratio, but on pixels of the three.js frame (id-colour mask, no antialiasing, mean rendered colour of each body material vs mean rendered colour of each floor tone, worst case). Resolution does not matter (800x450 and 1366x768 agree to 0.01).

| | Roadblock | Steel Barrier | Stacked Blockade |
|---|---|---|---|
| current renderer, hex method (turn 10, Zone 1) | 3.13 | 3.20 | 3.09 |
| three.js, mean colour, lights 1.0/2.0 (headline) | **5.32** | **5.74** | **5.10** |
| three.js, brightest 10% of the pixels (informative) | 3.82 | 4.81 | 3.57 |
| three.js, darkest 10% (informative) | 6.31 | 5.91 | 5.56 |
| three.js, secondary variant lights x PI ("legacy-equivalent"), mean | 4.02 | 4.62 | 3.62 |
| same variant, brightest 10% | **2.47** | 3.32 | **2.27** |

Reading it honestly: all three headline ratios clear 3:1 and nothing was tuned. But (1) it is not the same quantity as the hex method (that one compares unlit material colours; this one compares lit pixels, and PBR renders the vertical faces of obstacles darker than the lit floor, which inflates the ratio);
(2) the lit faces are the dangerous ones: the brightest tenth of the Roadblock/Blockade pixels is at 3.6-3.8 with the headline lights and **under 3:1 (2.3-2.5) with brighter lighting**. With PBR the contrast depends on the light rig, which the current flat palette does not. The hex palette itself is unchanged by the move (same colours in = same 3.13/3.20/3.09 by construction).

## Gate C: cost, relative to the current renderer on the same reduced scene (median of 8 rounds x 4, 1-pixel readPixels sync)

| variant | 800x450 | 1366x768 | draw calls / triangles |
|---|---|---|---|
| current, reduced scene (= 1.00) | 11.1 ms | 25.3 ms | 424 / 17,332 (with its outline passes) |
| current, full intro frame | 1.84x | 1.59x | 673 / 96,196 |
| three.js base (unlit, no lights, no tone mapping, sRGB out) | 0.88x | 0.92x | 227 / 10,224 |
| three.js + lights (standard PBR, hemisphere + directional) | 1.46x | 1.64x | same |
| three.js + ACES tone mapping (= final look) | **1.54x** | **1.74x** | same |

p25-p75 bands are in `evidence/turn14a/cost.json` (about +-5%). The three.js draw count is lower mostly because it has no outline pass (the current renderer draws each object twice); three.js did **not** reproduce the black outlines or the stepped cel shading, so the looks differ (see the contact sheets).
Where the cost comes from: the PBR fragment shader (+0.58..+0.72 of the reduced current frame for the two lights), not the tone mapping (+0.08..+0.10). Software rendering is fragment-bound, so a GPU would likely shrink this gap, but this test cannot show that.

## Gate D: visual and size
Contact sheets: `evidence/turn14a/contact_800.png`, `contact_1366.png` (current reduced | three.js | three.js lights x PI | current full). Differences you can see:
* the current renderer has black outlines and 3-band cel shading with a rim light; the PBR version has smooth shading, no outlines, softer, more muted colours and a darker train/obstacles (headline lights);
* with lights x PI the whole picture washes out (pastel floor) which is what the same numbers gave in older three.js; so the look depends strongly on the rig;
* no fog: the floor ends in a visible horizon line (fog was not in the allowed list), and the checker is a vertex-coloured grid instead of a shader.

Size of the single-file build (raw / gzip -9): default **77,437 B / 29,817 B** (75.6 KB); same game with three.js linked (spike page) **620,035 B / 163,396 B** (605.5 KB) → **delta +530 KB raw, +130 KB gzip** (includes ~10 KB of spike code).
Naming only the used classes (`import { WebGLRenderer, ... }`) did not shrink it: `WebGLRenderer` pulls the whole shader library. The game would become about 8x its size.

## (4) ESTIMATE of a full migration (an estimate, not a measurement)
Basis: `src/render/*.ts` 4 files / 326 lines, `src/ui/*.ts` 2 files / 105 lines, `src/scenes/scenes.ts` 120 lines, but the lines are very dense (about 60 `D()` draw calls in `world.ts`, 62 raw `gl.` uses in `gl.ts`, 60 2D-canvas uses in `overlay.ts`). Which files touch the GL: `gl.ts`, `world.ts`, `frame.ts`, `scenes.ts` (2 `D()` calls + imports), `main.ts`/`test-hooks.ts` (imports), `overlay.ts` (only through `proj`).
* `render/`: 3 files rewritten (`gl.ts`, `world.ts`, `frame.ts`: ~260 dense lines), 1 lightly touched (`overlay.ts`, 2D HUD, ~5 lines if the sim camera stays the source of `proj`);
* `ui/`: 0 files (DOM/CSS HUD, no GL), maybe 1-2 lines for the canvas element;
* outside: `scenes.ts` ~10 lines, `main.ts` + `test-hooks.ts` ~5 lines.
So roughly **5-6 files, 300-350 existing lines replaced**, plus new code the estimate cannot size well: scene-graph or instancing to keep draw calls down (673 per full frame), a replacement for the outline + cel look if that identity is kept, particles/torus/hero, and re-baselining every pixel gate (turn 12/13) and the perf harness. Risk to bots and sim: low if `view`/`proj` for aiming stays the sim's own matrix and three.js only draws.

## (5) Recommendation (yours to decide)
**NO-GO for a full move now**, on these numbers:
1. the benefit this spike could show (PBR lighting) is not what the game's look is built on: the current identity (outlines + cel bands + flat palette with checked contrast) is not reproduced by standard PBR, and bringing it back means writing custom shaders on top of three.js, i.e. the current renderer again;
2. cost: 1.5-1.75x the frame time of the current renderer on the same scene (relative, software), before adding anything back; weight: +130 KB gzip (the gzipped game would be about 5.5x larger);
3. contrast: passes the headline measure but becomes light-rig dependent (lit faces fall under 3:1 with brighter lighting), a new risk for a game with a documented 3:1 palette rule.
It would become a GO if a need appears that three.js gives cheaply and the current renderer does not: real shadows, glTF models/skinning, a post-processing chain, or WebGPU/XR. Cheaper alternative to evaluate first: the effect costs already measured for the current renderer (turn 10 `perf2.json`: shadows, bloom, grading) added there.
