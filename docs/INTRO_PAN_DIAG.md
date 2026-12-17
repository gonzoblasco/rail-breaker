# Diagnosis: why the zone 1 intro camera pan looks jumpy (turn 14c, branch `diag-intro`)

Diagnosis only. Nothing in `src/` was changed (Gate A below). Gates were written before measuring: `evidence/turn14c/GATES.md` (tag `diag-intro-before`).
Method: the REAL `frame()` stepped with a fixed simulated clock (manual rAF, `ts += 1000/60`, `?seed=1`, no real time), recording `window.__dbg.cam` (eye + look-at) and the train at every step.
Tools: `tools/intro-pan-diag.mjs`, `intro-pan-analyze.mjs`, `intro-pan-vertices.mjs`, `intro-pan-train-px.mjs`. Raw data and per-run reports: `evidence/turn14c/`.
**Software rendering (SwiftShader):** the camera numbers do not depend on render speed (they come from the simulated clock), but I have no real GPU here, so how it looks in your real browser may differ. No sandbox frame time is used as proof.

## Verdict
**Cause (a) is proven: the camera path has discontinuities.** The camera eye jumps about 2.2 to 2.5 world units in ONE frame, three times (t = 3.38 s, 6.43 s, 9.20 s), plus four smaller jumps. Each jump happens exactly when the camera's anchor point crosses a vertex of the level's polyline where the route turns ~6.5-7 degrees. (b) is refuted, (c) is real but only below 20 fps, (d) is fine, (e) cannot be proven here.

## Gate B: camera displacement per step (60 Hz simulated, whole intro, 852 steps)
| Run | Eye median (u/step) | Eye mean | Eye max | Eye sd | Look-at median / max | Steps with eye > 2x median |
|---|---|---|---|---|---|---|
| 800x450 and 1366x768 (16:9) | 0.0193 | 0.0262 | **2.450** | 0.140 | 0.0185 / 0.222 | 7 |
| 1000x1000 (square) | 0.0193 | 0.0263 | 2.450 | 0.140 | 0.0185 / 0.222 | 7 |
| 2560x1080 (ultrawide) | 0.0098 | 0.0223 | 2.488 | 0.142 | 0.0074 / 0.239 | 269 (see note) |

Steps above 2x the median (16:9, no hard cuts declared; the end of the intro is excluded):
| step | t (s) | eye jump (u) | x median | on-screen jump of barricade 1 (px; 800 / 1366 wide) |
|---|---|---|---|---|
| 140 | 2.33 | 0.079 | 4.1x | |
| **203** | **3.38** | **2.371** | **123x** | (look-at also jumps 0.211 = 11x) |
| 344 | 5.73 | 0.066 | 3.4x | |
| **386** | **6.43** | **2.450** | **127x** | 5.7 / 9.8 px vs median 0.39 / 0.67 |
| 509 | 8.48 | 0.278 | 14x | 1.1 / 1.8 px |
| **552** | **9.20** | **2.210** | **115x** | **12.6 / 21.5 px** vs median 0.39 / 0.67 (32x) |
| 713 | 11.88 | 0.538 | 28x | 4.7 / 8.1 px |
In words: the camera moves about 0.02 u per frame, and three times it teleports 2.2-2.5 u in one frame (a 5-21 px hitch in the picture where the normal motion is under 1 px per frame).
Ultrawide note: with a low median (the camera barely moves at the start) the "above 2x" list is long, but the real jumps are the same three (2.49 at 4.97 s, 2.45 at 6.43 s, 2.21 at 9.20 s) and 0.54 at 11.88 s.

## Gate C: attribution
| Candidate | Verdict | Evidence |
|---|---|---|
| **(a) discontinuity in the camera path** | **PROVEN, main cause** | `scenes.ts` introTick: `qc=pathAt(gs.W,sc)` with `sc=lerp(66,80,ez)`, and the eye is `qc + normal*lat` with `normal=(-qc.dz,qc.dx)/k`. `pathAt` (levels.ts:25-28) returns the TANGENT of the current polyline segment (`dx=b.x-a.x`): position is continuous but the tangent changes abruptly at every integer s. The eye sits `lat` = 21 to 18 units away, so a turn of angle a at a vertex moves it by `2*lat*sin(a/2)`. Table below: prediction vs measured, error under 0.03 u for every vertex. |
| (b) quantized or too-coarse time step, no interpolation | Refuted | `sceneT` advances exactly by each step (sd 0); the camera is a closed-form function of `sceneT`, evaluated on every frame. Median displacement scales linearly with the step: 0.0193 (16.7 ms), 0.0387 (33 ms), 0.0584 (50 ms). |
| (c) dt clamp / dependence on real frame time | Real, minor | `frame.ts:17` `dt=Math.min(.05, ...)`. With 100 ms steps `sceneT` only advances 0.05 per step (measured: max 0.05): below 20 fps the intro runs in slow motion (twice as long in wall time at 10 fps). That is not jitter, and it does not occur at normal frame rates. |
| (d) non-continuous easing | Not the cause | `EZ.smooth = x*x*(3-2x)`: continuous with continuous derivative. One related defect: `sc=Math.max(lerp(66,80,ez), 45+hw)` makes the camera anchor position continuous but its VELOCITY discontinuous where the two curves cross when the window is wide (2560x1080: the camera holds still and starts moving at t = 7.10 s). A kink, not a jump. Does not occur at 16:9 (the lerp is always the larger). |
| (e) render cost | Not provable here | Software rendering. The jumps above are deterministic and independent of render speed, so they would be there even at a perfect 60 fps. A slow real machine would add judder on top; this cannot be measured in the sandbox. |

Vertex table (`evidence/turn14c/gateC_vertices.txt`, 16:9):
| vertex s | turn (deg) | t (s) | predicted eye jump (u) | measured (u) |
|---|---|---|---|---|
| 67 | 0.18 | 2.33 | 0.065 | 0.079 |
| **68** | **6.56** | 3.38 | **2.353** | **2.371** |
| 71 | 0.12 | 5.73 | 0.042 | 0.065 |
| **72** | **7.06** | 6.43 | **2.426** | **2.450** |
| 75 | 0.76 | 8.48 | 0.254 | 0.278 |
| **76** | **6.65** | 9.20 | **2.187** | **2.210** |
| 79 | 1.65 | 11.88 | 0.524 | 0.538 |
| 69, 70, 73, 74, 77, 78 | 0.00 | | 0.000 | 0.018-0.025 (normal motion) |
The measured jump contains about 0.02 u of normal motion; prediction plus 0.02 matches in all 13 vertices.

Separate factor, not part of the pan itself: camera shake from the hit effects (`introShake`, from t = 5.30 s, 69 steps, max 0.66) is random per frame by design (effects stream); it does not exist when the OS asks for reduced motion. It is intentional feedback, but it adds visual noise during t = 5.3 to ~9.6 s, exactly when the second and third pan jumps happen.

## Gate D: the train entering the frame (separate)
- Projection of the loco centre: first on-screen step 268 (t = 4.47 s), jump into that step 1.5 px (800 wide) / 2.6 px (1366), equal to the median on-screen move of the loco (1.46 / 2.49 px per step). No jump.
- Pixel check (loco-red pixels in the left 100 px strip, real frames): the first one appears at step 230 (t = 3.83 s; the nose enters before the centre, which is 2.4 u behind it), then 1, 3, 6, 11, 17, 27, 39, 51, 67, 83, 99, ... a smooth entry with no pop-in (`gateD_train_pixels.txt`).
- Therefore the train does NOT appear discontinuously in the data. What can read as "sudden": (1) it already runs at 6.4 u/s when it enters (the acceleration from rest, t = 0.3 to 4.3 s, happens off-screen); (2) the first big camera jump (t = 3.38 s) happens 0.45 s before the nose enters (t = 3.83 s), so the hitch and the entry blend together. (2) is a hypothesis from timing, labeled as such; I did not test it with people.

## Ranked causes
1. **Camera anchor follows the level polyline and takes its normal from the segment tangent** (a): proven, 3 big hitches (~2.3 u) plus 4 small ones, every ~3 s. Numbers above.
2. **Hits' random shake overlapping the 2nd and 3rd hitch** (not in the list of five): measured, intentional, increases the feel of jerkiness t = 5.3 to ~9.6 s.
3. **Velocity kink of `max()` on wide screens** (d-related): proven by code and by the 2560x1080 run, no position jump.
4. **dt clamp at 50 ms** (c): real, only below 20 fps; slow motion, not jitter.
5. **Render cost** (e): not provable here; may add judder on slow machines.
Refuted: (b).

## Proposed fix (described, NOT implemented). Size is an ESTIMATE.
Stop deriving the eye offset from the per-segment tangent. Take the camera's tangent from a smoothed path (for example `pathAt(sc+4)-pathAt(sc-4)`, a central difference over ~8 units) or low-pass the angle, so the normal rotates continuously; keep the eye `lat` away along that smoothed normal. Optional: replace `Math.max` by a smooth maximum to remove the velocity kink in wide windows.
- Files: 1 (`src/scenes/scenes.ts`), render side only; `src/sim` untouched, the intro stays a pure function of `sceneT`.
- Lines: about 4 to 8 changed (estimate); +0 files.
- Side effects to plan for: the intro pixels will change on purpose (the camera path is slightly different), so the turn-12 pixel criterion for the intro frames needs a new baseline; the probe positions used by tests move slightly.
- Gate to verify it, same method: eye max displacement <= 2x median at 800x450, 1366x768, 1000x1000 and 2560x1080 (today 127x), and the train entry unchanged.

## Gate A
`git diff main -- src` is empty (checked at the end); working tree on `main` clean; the harness only reads `window.__dbg` and writes under `tools/` and `evidence/turn14c/`.

## Recommendation (yours to decide)
**GO for a small fix in a separate turn**, because the cause is proven, deterministic, cheap (about 4-8 lines in one render file, no sim impact) and verifiable with the same instrumentation, which is already in `tools/`. Items 3 to 5 do not need to be fixed now. If you prefer not to touch the intro yet, the evidence supports waiting: nothing here is a correctness or gameplay problem, it is visual polish.
