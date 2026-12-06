# Legacy test scripts (turns 1-11)

These drive the **old single-file game** through its script-level globals (`G`, `W`, `scene`, `runBot`, ...), which no longer
exist in the module build. They are kept as an archive and only work against the frozen reference copy:

    reference/rail-breaker.single-file.html

(`flow.js` already points there; pass that path to the scripts that take an `<html>` argument.)
They are CommonJS, hence the `package.json` in this folder (the project root is `"type": "module"`).

Their replacements for the new structure are in `tests/`: `flow.mjs` (17 checks), `bots-node.mjs` (bots in Node),
`pixel-gate.mjs` (pixel gates), `run-gates.mjs` (everything).
