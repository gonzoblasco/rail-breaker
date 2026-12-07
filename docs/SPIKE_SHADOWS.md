# Spike: planar projected shadows in the current renderer (turn 14b, branch `spike-shadows`)

Gates written and committed first (`GATES_TURN14B.md`, tag `spike-shadows-before`); result tag `spike-shadows-after`. Software rendering (SwiftShader): **cost numbers are relative only**.
Reproduce: `npm run build:test && node tests/shadows-measure.mjs`; Gate A3: `node tests/pixel-shadows.mjs <step1 dist-test dir>`.

## What was built
`src/render/shadows.ts` (55 lines) + hooks in `render/frame.ts` (play and menu backdrop), `scenes/scenes.ts` (intro), `main.ts` (`?shadows=1`). Flag `quality.shadows`, **default OFF**.
Each caster volume (obstacle bodies, loco and cars, hero body+head; simplified, no small parts) is drawn through the game's own program with the model matrix premultiplied by a shear onto the plane y = .22 along the existing light direction
(the same `[.4,.85,.35]` constant now shared by the shader uniform and the shear), flat colour, opaque. No new shader/buffer/texture, no shadow map, no stencil, no outline (an outline would add one draw per primitive).
Shadow colour fixed before measuring: 55% from the zone's g2 towards the outline navy (Z1: `#226354`). `src/sim` untouched.

## Gate A: flag OFF = nothing changed: PASS
1. `git diff step1-after-rng -- src/sim`: empty.
2. Bots in Node: byte-identical to `evidence/turn13/bots_new_node.json`.
3. 35-frame session (800x450, frozen CSS, `?seed=1`) flag OFF vs the build of tag `step1-after-rng`: **34/35 byte-identical, 1 within tolerance (<=36 px, delta <= 32)**; the step1 build against itself gives the same (34/35 + 1): that one frame is rasteriser noise.
(Flag ON for reference: 26 of 35 frames differ by more than the tolerance, as expected.)

## Gate B: contrast, bar 3:1: **FAIL where the shadow touches the obstacle** (not tuned)
Method of palette.js: WCAG ratio, worst obstacle body colour against the floor. With the flag ON the obstacle also stands against the shadow colour, so it is the worst of {g1, g2, shadow}.

| Zone 1 | Roadblock | Steel Barrier | Stacked Blockade |
|---|---|---|---|
| floor only (turn 10) | 3.13 | 3.20 | 3.09 |
| with the shadow tone | **1.14** | **1.17** | **1.13** |

All six zones (floor only -> with shadow): Z1 and Z5 and Z2 fall to 1.0-1.2 (below 3:1); Z3 4.45/3.53/3.27, Z4 3.07/3.14/3.09 and Z6 3.49/3.16/3.23 are unchanged (their floors are dark, the shadow is darker than the obstacles, so the shadow tone is not the worst case).
Why: the readability rule of turn 8 lifted the obstacle colours until they were >= 3:1 against the light floors, so in light zones they are DARK; a dark shadow at their base is close to them in luminance. The rule is violated only along the strip where obstacle and shadow touch (the rest of each obstacle still stands against the floor),
and a different shadow colour (lighter/translucent) or a longer shadow would change it, but changing colours to pass was excluded for this spike.

## Gate C: cost, bar <= 1.30x: PASS (median of 12 rounds x 4, 1-pixel readPixels sync; relative, software)

| frame | 800x450 ON/OFF | 1366x768 ON/OFF | draw calls OFF -> ON | triangles OFF -> ON |
|---|---|---|---|---|
| zone 1 intro (train placed in view) | **1.04x** (17.8 -> 18.5 ms) | **1.03x** (36.8 -> 37.8 ms) | 673 -> 687 | 96,196 -> 96,468 |
| zone 1 in play (hero, convoy) | 1.02x | 1.01x | 744 -> 758 | 143,568 -> 144,732 |

+14 draws and +0.3-1.2k triangles per frame: the shadow reuses the existing program and the existing meshes, and it needs no extra pass.

## Gate D: visual and size
Contact sheets OFF | ON (intro on top, play below): `evidence/turn14b/contact_800.png`, `contact_1366.png`. What you see: only small dark slivers at the bases of the Roadblock, the Barrier and the Blockade and a dark patch beside the hero.
The shadows are short and mostly hidden behind the casters: the existing light is high (elevation about 58 degrees) and falls towards -x/-z, away from this camera, so the shadow lengths are about 0.47 of each caster's height and lie behind it. The train's shadow is not visible in the intro frame.
Single-file build: **77,437 B -> 79,501 B (+2,064 B = +2.0 KB raw), gzip 29,817 -> 30,456 (+639 B)**.

## (3) ESTIMATE, lines of `render/` if this became the default
Measured here: `shadows.ts` 55 lines + about 14 changed lines outside it (`frame.ts` 5, `scenes.ts` 2, `main.ts` 3, `test-hooks.ts` 5 for tests only). As a default (no flag, no URL parameter, hooks for ending and pick-ups): estimate **about 50-60 lines in `render/`** (render/ is 326 lines today, so +15-18%), most of it in one new file, plus 2-3 lines in `scenes/`. Casters for the ending scene, rubble and the extra small parts would add roughly 15-25 more lines.

## (4) Recommendation (yours to decide)
**NO-GO as a default, as built.** Cost and size are not the problem (1.01-1.04x, +14 draws, +2 KB). The numbers against it:
1. Gate B fails in 3 of 6 zones, including Zone 1 (1.13-1.17 where the shadow meets the obstacle), and a documented 3:1 readability rule is the one thing this game promised to keep;
2. the visible gain is small: with the existing light direction and the game camera the shadows are slivers at the base of the objects.
Keeping the flag OFF in a branch costs nothing. It would become worth reconsidering only if you accept changing one of the two things this spike was told not to touch: a lighter/translucent shadow colour (then re-run Gate B) or a lower light elevation (a longer, more visible shadow, which also changes the shading of the whole scene).
