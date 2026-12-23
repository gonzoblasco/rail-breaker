# Turn 19 — gates (written 23/12/2026 BEFORE changing the style; tag `turn19-before` = 3ff9285)

Goal (Gonzalo: "Corregir contraste"): every HUD/menu text of `paper` readable. Original must look exactly the same. Outline, floors and obstacle rule untouched.

Measurement fixes, declared before measuring (harness only, the bar is the same):
- turn 18 never measured the level list (`act('levels')` does not exist, it is `act('start')`), How to play, the attempt log or the fail screen: added.
- a text covered by another element (e.g. HUD text behind the pause panel) is skipped: it is not visible.

| # | Gate | Pass condition |
|---|------|----------------|
| A | `src/sim` 0 lines vs `turn19-before`; `npm run test:gates` in full once at the end | 29/29 |
| B | Original unchanged on every measured screen (800x450 and 1366x768): frame after vs frame before (same harness) byte-identical or <= 0.01% of pixels off by <= 32/255 | all screens (needed because index.html changes and the 35 frames of the runner do not include How to play / levels / log) |
| C | Text contrast in `paper`, all screens, both sizes, rendered frames | every text >= 4.5:1. A failing text is reported; the bar is not changed. A measurement artifact is only called one if shown with a crop |
| D | Outline vs floor in `paper` | unchanged from turn 18 (min per zone >= 3:1) |
No push.
