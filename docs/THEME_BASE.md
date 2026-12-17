# Turn 15, step 1 of 5: one theme object, Original reproduces main exactly (branch `theme-base`, NOT merged into main)
Survey and gates were written first: `evidence/turn15/SURVEY.md`, `GATES.md` (tag `theme-base-before`). Software rendering: it cannot show how this FEELS in your real browser; there is no visible change by design, and the final visual judgment is yours.

## What was built
- `src/theme/theme.ts` (91 lines): `Theme` type, `themes` registry (shipped: only `original`), `TH` (current theme, live binding, resolved once at startup), `setTheme(id)` (applies the CSS variables, runs the change listeners; called only by tests), `onThemeChange(fn)`.
- Groups: sky, fog, light, base, hills, track, station, marker, decor, obstacle (L, R, S), hero, train, pick, rubble, scene, fx (outline colour and width, popups, markers, speed streaks, danger vignette), and `css` (HUD/menu colours, 7 fonts, 7 radii as CSS custom properties).
- Reserved keys with Original values, NOT implemented and not read: `reserved.floorPerspective: true, vignette: 0, letterbox: 0, glow: 0, tiltShift: 0, hudShape: 'original'`. Only `fx.outlineWidth` (.12) and `fx.streaks` (today's speed lines) are read, because they are today's behaviour.
- `zone(Z)`: how render/ui read the zone palette that lives in `src/sim` (identity in Original). The obstacle-colour cache `OBSC` and the outline colour `OLC` rebuild once per theme change.
- Migration done by `tools/themeize.mjs` with an audit: each of the 107 replaced literals is checked against the theme value at that path (0 problems). CSS: 117 colour literals, 13 `Impact` uses, 2 `Trebuchet`, 3 mono/sans and 17 `border-radius` values became `var(--...)`.
- `src/test-hooks.ts` (test builds only) exposes `themes`, `setTheme`, `theme`. Name note: `ui.ts setTheme()` (zone sky gradient) keeps its name; the new function is `setTheme` in `src/theme/theme.ts`.

## Gate A: PASS
`git diff main -- src/sim` empty; bots (Node) byte-identical to `evidence/turn13/bots_new_node.json`; flow **17/17** (`evidence/turn15/flow.log`).

## Gate B: Original is identical to main
- 800x450, 35 frames, main vs theme-base: **33 identical + 2 within tolerance, 0 off, 0 intro frames changed**; noise baseline main vs main again: 33 identical + 2 within tolerance, 0 off (`gateB_800.log`).
- 1366x768, 35 frames (gameplay, menu and every other frame): **35/35 byte-identical**, 0 off; noise baseline main vs main 35/35 identical (`gateB_1366.log`).

## Gate C: coverage (grep census, `tools/color-census.mjs`)
| Group | Before | After |
|---|---|---|
| src/render | 105 | **1** |
| src/ui | 2 | 0 |
| src/scenes | 18 | 0 |
| CSS (index.html) | 117 (+31 font names, 17 radii) | 0 (0 font names, 0 literal radii) |
| src/sim (out of bounds) | 107 | 107 (unchanged) |
The single leftover is `src/render/overlay.ts:31`, the template `rgba(${TH.fx.danger.rgb},${...})`: it is the `rgba(` syntax wrapped around theme-provided channels and alpha, not a colour constant (the census regex sees the text `rgba(`). Bar met: no leftover colour in the groups. What stays out and why (zone palettes, obstacle S colours, shader bands, geometry) is in `SURVEY.md`.

## Gate D: switching works (`tests/theme-switch.mjs`, `evidence/turn15/gateD_switch.log`): PASS
A test-only theme built at runtime (not in the shipped build): `setTheme('test')` changes the same frame (intro: 281,939 of 360,000 px differ; play: 278,522) and the CSS variable `--accent` (#ffd31a -> #00ffff) and the sky gradient; `setTheme('original')` gives back frames **byte-identical to the main build** (intro and play) and the original CSS values. No page errors. PNGs in `evidence/turn15/switch/`. (My first version of the CSS check was wrong: main has no CSS variables, so it compared against the session's own Original value; the test was corrected, nothing else was relaxed.)

## Gate E: cost (no timing runs)
No per-frame allocation was added; two were removed:
- `frame.ts:29` `gl.uniform3fv(U.uL,TH.light)` replaces `new Float32Array([.4,.85,.35])` created every frame.
- `world.ts:111` `const cc=TH.train.critters` replaces a 4-element array literal built for every car every frame.
- Every other change is a property read of an existing string (`TH.x.y`), which `hx()` already caches by value: e.g. `gl.ts:81` `o.ot||TH.fx.outlineWidth`, `overlay.ts:29` `TH.fx.streaks`. The theme-change work (CSS variables, `OLC`, `OBSC`, sky) runs once per `setTheme`, never per frame. The popup font string was already built per popup before; it now uses `TH.fx.popFamily` inside the same template.

## Merge recommendation (yours to decide)
**Merge `theme-base` after you glance at the game in your real browser**: the evidence says Original is pixel-identical to main, nothing in the simulation changed, and the theme is the base the next steps need. The cost is a bigger diff in `world.ts` and `index.html` (mechanical, audited) and one name to remember (`setTheme` in two places). Nothing else is pending for this step.
