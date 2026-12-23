# Turn 18d — gates (written 23/12/2026 BEFORE changing code; tag `turn18d-before` = 69ac0af, which includes the turn-19 contrast fix)

Goal: "Paper diorama" readable AND showing its yellow (#FFD166) L and cream (#E8DCC8) R obstacles. Confirmed by Gonzalo in this session ("turno 18d").
Colours allowed for paper changes: #FFF4DC #3B2A1E #5A3B28 #C42F22 #FFD166 #E8DCC8 #9ED8F0 (turn 19 used #8F1F16 and #D9924F: they are replaced).
Obstacles: a theme flag; when off, obsPalette() keeps the L/R colour but the stripe cue is still drawn on the same obstacles as today. Original and S unchanged.

| # | Gate | Pass condition |
|---|------|----------------|
| A | Every measured HUD/menu text in paper, all screens, 800x450 and 1366x768 | >= 4.5:1. Tiny/covered/outlined glyphs where the measure is unreliable are listed with a screenshot |
| B | Outline vs floor, 6 zones | >= 3:1. Fill (#FFD166, #E8DCC8) vs floor reported, information only |
| C | `npm run test:gates` once at the end; `src/sim` | 29/29; 0 lines of diff |
| D | Original unchanged | the 20 measured screens at both sizes identical or <= 0.01% px / 32 vs the turn-19 baseline frames |
No push, no sharing.
