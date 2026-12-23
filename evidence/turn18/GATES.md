# Turn 18 — gates (written 23/12/2026 BEFORE changing any code; tag `turn18-before` = 3e04cf8)

Goal: a second visual style "Paper diorama" (id `paper`), selectable in Settings > Visual style. Colours and outline only; Original stays the default and stays identical.
Scope of the code change: ONE new entry in the `themes` registry (src/theme/theme.ts). Anything outside src/theme, tests/, evidence/, docs is out of scope.

Interpretation fixed before coding (so it cannot be tuned afterwards):
- "g1/g2 mixed N% with #FFF4DC" = N% of #FFF4DC + (100-N)% of the Original value, per RGB channel, rounded.
- Zones 2 and 5 (Coral Coast, Cloud Citadel): N = 25. Zones 3, 4, 6 (Neon Speedway, Crystal Caverns, Scrap Foundry): N = 50. Zone 1 (Sunny Meadow): the explicit values of the brief (g1 #A8D8A0, g2 #9CCF96, sky #9ED8F0, hor #FFF4DC). Sky/hor of zones 2-6 keep the Original value.
- The zone palettes are built once per zone and cached (Map keyed by the zone object).

| # | Gate | Pass condition |
|---|------|----------------|
| A | src/sim and the full runner | `src/sim`: 0 lines of diff vs `turn18-before`. `npm run test:gates` run in full ONCE at the end: 29/29. While fixing, only the failed gate is rerun |
| B | Original did not change | covered by A4 and both D gates of that single full run (35 frames, 800x450 and 1366x768); no separate comparison |
| C | Switching | Original frame F0 -> choose `paper` in the Settings select -> frame P -> choose Original again -> frame F1: F1 vs F0 byte-identical or <= 36 px (0.01% at 800x450) off by <= 32/255 (same criterion as turn 12); P must differ clearly from F0 (>= 5% of pixels). Reload with `paper` saved: select reads `paper`, `--accent` = #C42F22, frame equals P under the same criterion. Reload after going back to Original: Original |
| D | Contrast, all 6 zones, measured on RENDERED frames (paper) | (1) outline vs floor >= 3:1: the outline colour is the exact RGB found on the outline pixels of the frame; the floor colours are the two dominant ground colours of the frame (the checker pair as rendered); the minimum over the pair is reported. (2) HUD text >= 4.5:1: for every visible HUD/menu text element (HUD boxes, menu, Settings, pause, result), text colour = computed colour, background = the dominant non-text colour of that element's rectangle in the screenshot. Table zone by zone. A failing number is reported, the bar is not changed |
| E | No per-frame allocation added | `zone(Z)` returns the SAME object on repeated calls for every zone (identity check), the only runtime code added is that cache lookup, and `git diff turn18-before -- src` touches only src/theme/theme.ts |

Out of scope (later turns): fonts, icons, train clock, blur, vignette, shadows, style C. No git push of turn 18 until Gonzalo has seen the style.
Report keys of `paper` that look out of place (dark text on a dark surface, etc.) without inventing colours for them. `obsPalette()` is NOT disabled for either style; what it produces for `paper` is reported with screenshots.
