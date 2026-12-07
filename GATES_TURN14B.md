# Turn 14b: spike, planar shadows in the CURRENT renderer (written and committed BEFORE any code or measurement)

Branch `spike-shadows` (from tag `step1-after-rng`); tags `spike-shadows-before` (this file) and `spike-shadows-after`. `src/sim` is not touched. No packages, no assets, no other effects.
Software rendering (SwiftShader): only relative numbers mean anything.

## What is built (decided now)
A quality flag `quality.shadows`, default OFF (`?shadows=1` in the URL turns it on, tests can also set it). When ON, planar projected shadows of the obstacles, the train and the hero onto the floor,
using the renderer's existing directional light direction (the same `[.4,.85,.35]` constant the shader receives). Caster volumes are simplified (main bodies only: boxes/cylinders/sphere), each drawn through the game's own program as a flat colour
(`uE = 1`, no lighting), model matrix premultiplied by the shear that flattens y onto a plane just above the track. No new shader, no new buffer, no shadow map, no stencil.
Colour fixed now, per zone, never changed: shadow = 55% of the way from the zone's floor tone g2 to the outline navy `#0b1e5b`, opaque. No black outline on the shadows: an outline would add a draw per shadow primitive, so it is NOT free.

## Gate A (flag OFF = nothing changed)
1. `git diff step1-after-rng -- src/sim` is empty.
2. Node bots run once: JSON byte-identical to `evidence/turn13/bots_new_node.json`.
3. 35-frame scripted session (intro, menus, zone 1 play, swing, pause, crash, win, ending; frozen CSS, `?seed=1`, 800x450) of the branch build with the flag OFF vs the build of tag `step1-after-rng`:
   each frame byte-identical, or at most 36 px off by at most 32/255 per channel (the turn-12 criterion, which also had to hold for the same build against itself = noise baseline measured in the same run).
4. The default `dist/` build is not required to be byte-identical (the flag code is part of it); its size delta is reported in Gate D.

## Gate B (contrast, bar 3:1, no tuning)
Method of `evidence/turn10/palette.js` / `turn8/contrast2.js`: WCAG ratio between the obstacle body colours (`obsPalette`, worst colour per type) and the floor. With the flag ON the floor has THREE tones where an obstacle can stand against:
g1, g2 and the shadow colour; ratio = worst over the three. Reported for Zone 1 next to 3.13 / 3.20 / 3.09, and for all six zones (informative). If the shadow lowers a ratio under 3.0 it is reported as such; colours are not changed.

## Gate C (cost, relative; bar 1.30x)
Method of `evidence/turn10/perf2.js`: in-page, variants interleaved in rounds (8 x 4 calls, median, p25/p75), each ending with a synchronous 1-pixel `readPixels`. Same intro frame (sceneT 2.5 s, train placed in view), full frame (with scenery), flag OFF = 1.00 vs ON, at 800x450 and 1366x768. Draw calls and triangles counted by wrapping `drawArrays`.
PASS if ON/OFF <= 1.30 at both resolutions.

## Gate D (visual and size)
Side by side contact sheet OFF | ON of the same intro frame at both resolutions (plus one play frame with the hero, for context). KB delta of the single-file build (raw and gzip) vs tag `step1-after-rng`.

## Also
(3) ESTIMATE, labelled, of lines of `render/` added if it became the default. (4) go/no-go recommendation backed by these numbers; the decision is the user's. (5) nothing shared or pushed.
