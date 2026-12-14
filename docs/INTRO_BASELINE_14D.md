# Intro camera smoothing, turn 14d: results and new intro baseline (branch `fix-intro-pan`, NOT merged into main)
Change: `src/scenes/scenes.ts`, 1 line (1 insertion, 1 deletion): the camera normal now comes from the chord between `pathAt(sc-2)` and `pathAt(sc+2)` instead of the tangent of the current polyline segment. Camera anchor position, duration, shake, train and `src/sim` untouched. Gates were written first: `evidence/turn14d/GATES.md` (tag `fix-intro-pan-before`).
Software rendering, no real GPU: it cannot show how the pan FEELS in your real browser. The final judgment of smoothness is yours.

Step 1: the gameplay camera does NOT share the tangent code. `camera.ts updateView` follows the hero (`tx=p.x+p.vx*.3`, exponential smoothing); its only `pathAt` use is the win phase, position only (camera.ts:17). Nothing to decide later for gameplay.

## Gate A: PASS
- `git diff main -- src/sim`: empty.
- Bots (Node) vs `evidence/turn13/bots_new_node.json`: byte-identical (`cmp`).
- Flow test: **17/17** (`evidence/turn14d/flow.log`).

## Gate B, smoothness (fixed simulated clock 1/60 s, 852 steps): PASS in 16:9 and square, see note for ultrawide
| Aspect | | eye mean | eye median | eye max | eye sd | steps > 2x median (eye / look-at) |
|---|---|---|---|---|---|---|
| 800x450 (16:9) | before | 0.0262 | 0.0193 | 2.4502 | 0.1397 | 7 / 4 |
| | after | 0.0268 | 0.0307 | **0.0417** | 0.0125 | **0 / 0** |
| 1000x1000 | before | 0.0263 | 0.0193 | 2.4502 | 0.1396 | 7 / 4 |
| | after | 0.0270 | 0.0307 | **0.0417** | 0.0121 | **0 / 0** |
| 2560x1080 | before | 0.0223 | 0.0098 | 2.4875 | 0.1423 | many (median distorted by the static start) |
| | after | 0.0201 | 0.0137 | **0.0417** | 0.0138 | 298 / 330 against the whole-intro median, **0 against the median of the moving part (t >= 7.2 s, 0.0309; max/median = 1.34)** |
Look-at before/after (800x450): mean 0.0170 -> 0.0153, median 0.0185 -> 0.0173, max 0.2217 -> 0.0231, sd 0.0140 -> 0.0071.
Max eye jump in one frame: 2.45 u -> 0.042 u (about 59 times smaller). The median rose (0.0193 -> 0.0307) because the eye now turns continuously around the route instead of in three steps; that is the intended trade.
2560x1080: the hold-still start comes from `Math.max(lerp, 45+hw)` (14c item 3), not changed here, so the whole-intro median is low and many ordinary steps count as "above 2x"; I declared this before measuring.

## Gate C, fidelity: duration PASS; both distance bars EXCEEDED (reported, not tuned)
- Same duration: 852 steps and last sceneT 14.183 before and after (`IN.end` untouched).
- Max deviation of the smoothed eye from the original eye: **1.213 u** (800x450 and 1000x1000, at 6.43 s), 1.249 u (2560x1080, at 4.95 s); look-at max 0.123 u. Bar 1.0: **exceeded**. Written before measuring: the original eye jumps ~2.4 u at three vertices, so any continuous camera is at least ~1.2 u away from one side of each jump; the value is the mathematical floor, not a tuning problem.
- End pose (declared tolerance 0.5 u): eye **0.776 u (exceeded)**, look-at 0.086 u. The last frame sits on a route vertex where the original's tangent jumps, so the smoothed camera is between the two original poses.

## Gate D, pixels: gameplay PASS; 2 menu frames outside the criterion (reported)
35-frame session at 800x450, main build vs fix build (noise baseline main vs main: 32/35 identical, 3 within tolerance, 0 off).
- Gameplay, fail, win, result, ending frames and pause: all identical or within tolerance.
- Intro: 15 of 15 frames changed (expected; the camera pose differs from t = 0 on).
- **Outside the criterion: `menu` 18 px (delta 43) and `levels` 8 px (delta 47)**, the two frames right after the intro. Probable cause (from the code, not isolated by experiment): `menuCam` eases from the last intro camera pose (`cam.tx+=(cx-cam.tx)*.1`), and that pose differs by 0.78 u (see Gate C); the residue decays (18 px, then 8 px). They are menu frames, not gameplay.
- Contact sheet (before | after, step before and step of each former jump 3.38 s, 6.43 s, 9.20 s): `docs/intro_before_after_14d.png` (copy in `evidence/turn14d/`). Before: the picture shifts at the jump step; after: consecutive frames are continuous.
- **New intro baseline** (fix build): camera trace sha256 over the 852 steps at 800x450 (eye and look-at, 5 decimals) = `4397e5804a04a5d1d06f6e94a6f9928f24fd540b371887e5b2c8109c77b4c5d2`; per-frame stats above; first on-screen step of the loco 272 (t = 4.53 s), entry jump 1.8 px against a median of 1.57 px (the train code is unchanged; only the camera moved, so it enters 4 steps later).
- The turn-12 pixel baseline of the intro frames is replaced by this one if you merge.

## Gate E, cost: no measurable difference, but the method's own noise is larger than the bar
Relative intro frame cost, fix vs main (software rendering, relative numbers only, 12 or 40 interleaved rounds, median, 1-pixel readPixels sync):
| run | 800x450 | 1366x768 |
|---|---|---|
| 12 rounds | 1.133 | 1.070 |
| 12 rounds (repeat) | 0.910 | 1.014 |
| 40 rounds | **0.983** | **0.991** |
| noise, main vs main, 12 rounds | 1.036 | 1.029 |
| noise, main vs main, 40 rounds | 1.042 | 0.917 |
The 40-round result is inside +-3 %, but main against itself varies by up to 8 %, so this sandbox cannot resolve +-3 %; I do not claim a pass beyond "no difference found". By construction the change adds two `pathAt` calls per frame (a handful of arithmetic operations) and no draw call.

## Merge recommendation (yours to decide)
**Merge, but only after you watch the intro in your real browser** (the one thing I cannot judge). The defect it fixes is proven and the fix is 1 line with no effect on sim, bots (identical) or the flow test (17/17). What you accept by merging: the two distance bars of Gate C are exceeded (1.21 u at the old jumps, which is unavoidable, and 0.78 u at the final pose), two menu frames differ by a few pixels because of that, the intro pixel baseline changes, and the cost could not be resolved better than the noise. If the final pose must stay within 0.5 u, say so and I will propose a different smoothing; otherwise nothing else is pending.
