# Turn 14a: spike, three.js as a possible renderer (written and committed BEFORE any measurement)

Branch `spike-three`; tags `spike-three-before` (this file) and `spike-three-after`. The current renderer is NOT replaced. All spike code lives in `spike-three/` (outside `src/`).
Software rendering (SwiftShader, CPU) everywhere: absolute milliseconds mean nothing for a GPU; only relative numbers are reported.

## Scene (what is rebuilt in three.js, nothing else)
Zone 1 intro scene: floor (checker 5x5, g1/g2 of Zone 1), the route (rails and ties), the train (loco + 4 cars), Roadblock (L), Steel Barrier (R), Stacked Blockade (S).
Standard PBR material (`MeshStandardMaterial`), ONE hemisphere light + ONE directional light, `outputColorSpace = sRGB`, ACES filmic tone mapping.
No shadows, no bloom, no post effects, no outlines, no new assets (floor checker is vertex-coloured geometry, not a texture), no hero/trees/sky objects/particles.
Same frame in both renderers: the intro at sceneT = 2.5 s, same camera (`cam` from the sim). For a fair cost comparison the CURRENT renderer is also measured on the same reduced scene
(scenery, hero, particles removed from the page state, not from the code), next to its full frame.

## Gate A (default stays untouched)
`git diff step1-after-rng -- src` is empty; the default `dist/` build is byte-identical (sha256 of every file) to the one made before the spike (`evidence/turn14a/dist_before.sha`);
the Node bot battery run once equals `evidence/turn13/bots_new_node.json` byte for byte.

## Gate B (contrast, bar 3:1 minimum, no tuning)
Method of `evidence/turn10/palette.js` (WCAG ratio, `L = .2126R+.7152G+.0722B` on linearised sRGB, ratio = (max+.05)/(min+.05), per obstacle type the WORST of its body colours against the WORSE of the two floor tones).
Reference (hex method, current renderer, Zone 1): Roadblock 3.13, Steel Barrier 3.20, Stacked Blockade 3.09; all zones 3.07 .. 3.49.
Three.js measurement, headline defined now: render the frame with the final look; identify pixels per material with an id-colour mask pass (same camera, no antialiasing in both passes so the mask is exact);
colour of a material = MEAN rendered pixel colour; floor tones = mean rendered colour of g1 pixels and of g2 pixels; ratio as above. Informational extras (not the headline): the same with the darkest 10% of the material's pixels.
If a ratio is under 3.0 it is reported as under; lights, exposure and colours are NOT changed to pass.

## Gate C (cost, relative only)
Method of `evidence/turn10/perf2.js`: one page, variants interleaved in rounds (8 rounds x 4 calls each, median, p25/p75), each call ends with a synchronous 1-pixel `readPixels` so the GPU/CPU work is finished.
Variants: `current_full`, `current_reduced` (reference = 1.00), `three_base` (unlit MeshBasicMaterial, no lights, no tone mapping, sRGB output), `three_lights` (MeshStandardMaterial + hemisphere + directional), `three_tone` (+ ACES = the final look).
At 800x450 and 1366x768. Draw calls and triangles reported for each.

## Gate D (visual and size)
Side-by-side contact sheet of the same frame (current reduced | three.js | current full for context) at both resolutions; the visible differences are listed (e.g. the current renderer's black outlines and cel bands).
Size delta of the single-file build in KB (raw and gzip): default vs the same game with three.js linked (spike build).

## Also
(4) an ESTIMATE, labelled as such, of files and lines of `render/` and `ui/` that a full migration would touch. (5) a go/no-go recommendation backed by these numbers; the decision is the user's.
(6) nothing shared or pushed; only `three` and `@types/three` installed (with their transitive dependencies listed with licences); no assets, no effects.
