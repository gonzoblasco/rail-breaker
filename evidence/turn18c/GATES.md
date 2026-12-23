# Turn 18c — gates (written 23/12/2026 BEFORE changing any code; tag `turn18c-before` = d03714d)

Goal: A4 and both "D contact sheets" gates (tests/pixel-rng.mjs) compare the 15 `intro_*` frames against the APPROVED intro
(a build of tag `intro-merged` = d1903b7, turn 16) instead of the pre-fix frozen original. The other 20 frames keep comparing against the frozen original.
Decision by Gonzalo (23/12/2026): "Intro aprobada" (not "exclude the intro").

Rule (unchanged, no bar changes): a frame passes if byte-identical, or <= 0.01% of its pixels differ (36 px at 800x450) with max channel delta <= 32/255.
The reference build is opened with the SAME URL parameters as the build under test (?legacy=1 in A4; pinned random `?pin=0.5` + pinned procedure in D).

| # | Gate | Pass condition |
|---|------|----------------|
| A | A4 (800x450) and D contact sheets (800x450, 1366x768) | all three exit 0; numbers reported per group: intro (15 frames) / non-intro (20 frames) |
| B | Negative control: `--control` compares the intro frames against the FROZEN original (the pre-fix behaviour) | exits 0 only if ALL 15 intro frames FAIL the rule above (the gate can detect a changed intro). Run at A4 800x450 and D 800x450 |
| C | src/ vs `turn18b-after` | 0 lines of diff; `git status` clean after the run |

Not rerun: the other 24 gates (passed 22/12 on d03714d, nothing they test changes). Reported as "24 from the 22/12 run + 3 from today", not as a fresh 27/27.
If a gate fails: stop and report frames and numbers; the bar is not changed.
