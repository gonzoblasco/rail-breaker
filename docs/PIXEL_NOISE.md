# Pixel-comparison noise: what it is, so it is not rediscovered

Found in turn 12, written down in turn 13. Read this before trusting (or distrusting) any screenshot comparison of this game.

## 1. CSS animations and transitions run on the wall clock, not on the game clock

The deterministic capture setup (manual `requestAnimationFrame`, fixed `Math.random`, virtual `setTimeout`) controls everything the **JavaScript** does.
It does **not** control the browser's CSS engine. These keep running in real time while a test steps frames as fast as it can:

| where | what |
|---|---|
| title card | `transition: opacity .8s` |
| captions | `animation: cap .6s` |
| prompts | `animation: blink`, `animation: pulse` |

A screenshot therefore lands at a random point of those animations. Consequences measured in turn 12:

* the **original** single-file game is not reproducible against itself: re-running the same capture, intro frames 0, 1, 7, 8 and 11 (depending on the run) differ;
* at 800x450 only 26-27 of the 30 archived turn-11 intro frames were reproduced by a re-run of the original; at 1366x768 all 30.

**Fix used by every pixel gate:** inject on both sides `*,*::before,*::after{animation:none!important;transition:none!important}` (`FREEZE_CSS` in `tests/pixel-gate.mjs`, `tests/pixel-rng.mjs`).
With it, original vs original is 30/30 byte-identical. Never compare frames from a page that still has its CSS clock running.

## 2. The software rasteriser adds a few pixels of noise

Headless Chromium here draws WebGL with SwiftShader (CPU). Even with the CSS clock frozen, the same scripted session run twice on the same build can differ by about 2-24 pixels with a channel delta of 1-22 on some frames.
So "byte-identical" is the goal, not the requirement. The tolerance used when comparing sessions (`tests/pixel-gate.mjs oldnew`): byte-identical, or at most 0.01% of the frame's pixels off by at most 32/255 per channel,
**applied to the baseline pair (original vs original) too**. `tests/pixel-rng.mjs` measures this noise explicitly on every run (`before` vs `before2`) and subtracts it.

## 3. Randomness itself (since turn 13)

Particles, smoke, camera-shake jitter and the layout of rubble chunks come from the *effects* random stream (`src/sim/rng.ts`), seeded per page from `crypto`.
For a reproducible capture open the page with `?seed=N` (all three streams get fixed seeds). Two captures with different seeds differ in exactly the pixels that depend on those effects; `tests/pixel-rng.mjs` uses three seeds to find them.

## Checklist for a new pixel test

1. freeze CSS on both sides; 2. manual rAF + virtual timers; 3. fixed seed (`?seed=`) for the new build; 4. run the baseline pair (same build twice) and measure the noise before reading anything into a difference; 5. compare with the criterion in section 2, not with `==` alone.
