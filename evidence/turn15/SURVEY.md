# Turn 15, step (1): survey of hardcoded look constants (report only, before any change; main = 845a397)
Method: `node tools/color-census.mjs [--list]` (grep of #rgb/#rrggbb/rgb()/rgba() and font-family names per file); the groups come from reading the code. Raw output: `evidence/turn15/census_before.txt`.

## Counts (colour literals; occurrences / distinct)
| Place | Occurrences | Distinct | Font names |
|---|---|---|---|
| src/render (frame 5, gl 1, overlay 15, world 84) | **105** | ~50 | 6 (canvas fonts in overlay) |
| src/ui (ui.ts 2, host-browser 0) | **2** | 2 | 0 |
| src/scenes (scenes.ts) | **18** | 13 | 0 |
| CSS (index.html `<style>`) | **117** | 41 | 31 (+17 `border-radius` values, 7 distinct) |
| **Subtotal that must move** | **242** | | 37 |
| src/sim (levels 54, gameplay 51, fx 1, state 1): out of bounds this turn | 107 | | 0 |
| main.ts, dom.ts, debug.ts, test-hooks.ts, audio | 0 | | 0 |

## Where each group lives
| Group | Places (file:what) | Literals |
|---|---|---|
| **sky** | ui.ts:13 `setTheme()` body gradient from the zone colours `Z.sky`/`Z.hor` (sim data) and the stop `55%`; index.html `html,body{background:#4aa8ff}`; clouds `#ffffff` world.ts (drawWorld, 1) | 2 + zone data |
| **fog** | frame.ts:28 fog colour `hx(Z.hor)` (zone data), range `uFr 70,210`, light `[.4,.85,.35]` allocated every frame (`new Float32Array`) | 0 + 3 numbers |
| **hills** | world.ts drawWorld: colour is the zone's `g2`, no outline | 0 (zone data) |
| **floor, two tones** | world.ts drawWorld ground box `Z.g1`/`Z.g2`; checker size 5.0 in the GLSL; station-arch checker `#ffffff`/`#222a44` | 2 + zone data |
| **track** | world.ts route: ballast `#7b7f8e`, ties `#6b4a2b`, rails `#e6ecff` x2; station arch white/red (6); pillars use zone `pil`/`acc`; decor (flower stem, 2nd tree leaf, lamp, gear: 9); tutorial marker (2) | 4 + 6 + 9 + 2 |
| **outline** | gl.ts:77 `OLC=hx('#0b1e5b')`, width `o.ot\|\|.12` (gl.ts:80), popups/markers stroke `#0b1e5b` (overlay: 6), CSS `.ol` text-shadow, panel outline | 1 + 6 + CSS |
| **train** | world.ts drawTrain (19: loco 8, car 6 + 4 critter colours + wheels) | 19 |
| **obstacles by type** | world.ts obsPalette (2: L `#ff8a00`, R `#8a96ad`), drawObstacle (8: L, R, S details), stripeBars (2); type S colours are `OCOL.S` in sim/gameplay.ts | 12 + sim |
| **hero** | world.ts drawHero (19), hammer back/swing (6), shadow in drawHero | 25 |
| **pickups, rubble, fx world** | drawPick 5, drawRubble 1, waves/beacon in frame.ts (5), particles take colours from sim | 11 |
| **fx (2D)** | overlay.ts: popups, edge markers (NEXT/CONVOY/GO HERE colours), speed lines `rgba(255,255,255,.55)` x22 lines, danger vignette `rgba(255,0,0,0)`/`rgba(255,40,30,a)` radii .35/.9; CSS flash `#fff` | 15 + 1 |
| **scenes** | scenes.ts: intro popups, ending critters/halo, flash colours | 18 |
| **hud** | index.html: panel gradient, box, borders, text, accent (`#ffd31a`), buttons, cards, medals, meters, toast, objective; fonts `Impact`/`Trebuchet MS`/`Arial Black`; radii 3-10px and 50%; ui.ts 2 inline styles | 117 + 2 |

## What cannot reasonably move into the theme, and why
1. **Zone palettes (sky, floor g1/g2, flower, trunk, leaf, pil, acc, deco) and obstacle colours of type S (`OCOL.S`), `src/sim/levels.ts`, `gameplay.ts`: 107 literals.** They live in `src/sim`, which this turn may not touch, and the obstacle-readability rule (>= 3:1 against both floor tones) is computed from them. What I CAN do without touching sim: the theme reads them through ONE function, `theme.zone(Z)`, which in Original returns the zone object itself (no copy, no allocation); a future theme can return a transformed palette. The sim data stays the source of truth.
2. **Shader constants (GLSL in gl.ts):** the 3 shading bands 1.0/0.8/0.6, the rim `.16`, the checker size 5.0. They are inside the fragment shader string; making them uniforms changes the shader (riskier than this turn's "no visible change"). They are listed and left; the keys for the future styles that need them (glow, floor perspective, tilt-shift) are reserved but not wired.
3. **Geometry and proportions** (positions, scales, mesh topology, hitboxes, camera, FOV): not a look constant; also protected by the gameplay rules.
4. **CSS layout and animation timings** (flex, grid, keyframes, transitions): structure, not skin. Colours, fonts and radii inside them do move (as CSS variables).
5. **The HSL "lift" algorithm** of obstacle colours is logic, it stays; only its input colours move, and its cache (`OBSC`) must be cleared when the theme changes.
6. **Colour literals in comments/strings that are not colours** (none found): the census would list them.

## Technical constraints that shape the design
- The name `setTheme` already exists (`ui.ts:13`, it paints the zone sky gradient; called from scenes.ts, ui.ts and host-browser.ts). The new API goes in a new module `src/theme/theme.ts` and is exported as `setTheme(id)` there; the old function keeps its name to keep the diff small (a rename is a later cleanup).
- Canvas/WebGL code reads colour STRINGS that `hx()` turns into arrays once and caches; theme values stay the same strings, so reads are plain property reads: no allocation, no string building per frame.
- CSS: colours/fonts/radii become CSS custom properties set once per theme change on `:root`.
