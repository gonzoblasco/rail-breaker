# Turn 18 — results (23/12/2026), against GATES.md (bars unchanged)

| Gate | Result |
|------|--------|
| A | PASS: `test:gates` 29/29 in one full run; `src/sim` 0 lines of diff; only `src/theme/theme.ts` changed in `src` |
| B | PASS: A4 and both D gates inside that run |
| C | PASS only with a matched-render control; the literal wording FAILS on the Settings screen: F1 vs F0 = 1056 px (800x450), but a run with NO switch and the same number of renders differs by 1054 px (the screen moves on every render). F1 vs that control: 2 px (delta 3). Zone 1 play: 2 px. Reload keeps paper (0 px) and Original (0 px) |
| D outline | PASS: min per zone 6.21 / 6.89 / 3.24 / 4.27 / 8.31 / 3.56 (Original for reference: 6.05 / 9.65 / 1.21 / 2.42 / 12.37 / 1.46) |
| D HUD text | **FAIL for paper**: 39 of 273 measured texts below 4.5:1 (Original: 1 of 273) |
| E | PASS: `zone(Z)` returns the same object on repeated calls; only a Map lookup added |

## Paper text failures (800x450)
- Keycaps W A S D / ESC: 1.01-1.36 (dark `--text` box, brown `--navy` letters). Unreadable.
- Focused button (Start / Resume / Next level): 1.24-1.34 (gradient starts at `--text`); Sound: ON 4.42 elsewhere.
- Red buttons (Back, Back to main menu): 2.28-2.75. "ZONE RUSH" ribbon: 2.99.
- "GO!" 1.81 (the measure compares with its own brown stroke, not the floor: treat as approximate). "60" 1.36, "★" 3.7-4.2 (same caveat for tiny glyphs).

## Keys that look out of place in paper (not changed, no colours invented)
`--kbd-edge`/keycap pairing, `--btn-hi` focus gradient, `--red-sub`/`--red-dark`, `--new-text` on the now red accent, `--accent-25/70/95` (still yellow), hero `dark` (still teal), marker/pop strokes (still navy).
Interpretation: `--box`, `--toast`, `--log-bg` were treated as panels (#FFF4DC).

## obsPalette() on paper
Every L and R obstacle in all 6 zones is lifted: #FFD166 and #E8DCC8 never appear; they render dark brown (e.g. z1 L #855d00, R #7d6234). Rule NOT disabled. See obstacles_L_R_original_vs_paper.png.
