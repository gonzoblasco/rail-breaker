# Reference builds for the pixel gates (tests/pixel-rng.mjs)

| file | what it is | used for |
|------|------------|----------|
| `rail-breaker.single-file.html` | the frozen original (turn 11 final, old shared random stream, **pre-intro-fix**) | the 20 non-intro frames of A4 and of the D pinned experiment |
| `rail-breaker.intro-merged.html` | build of tag `intro-merged` = commit `d1903b7418231d69222a95ad1e9347583cb64078` (turn 16: the intro camera fix approved by Gonzalo, merged into main) | the 15 `intro_*` frames of A4 and of the D pinned experiment |

`rail-breaker.intro-merged.html` sha256 `289384f3d618bc11e1548cfd4945c4bd425392d9e1aeb18734abba19ab033cc3` (83,267 bytes).
Rebuild: `git worktree add --detach <dir> d1903b7`, symlink `node_modules`, `node tools/build-single.mjs`, copy `dist-single/rail-breaker.html` (the build is reproducible: same sha256).
The tag `intro-merged` exists only in the local clone (tags were never pushed), which is why the built file is committed here with its source commit.
