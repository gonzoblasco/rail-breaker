// Gate C acceptance bands for the NEW random streams (defined before running anything, GATES_TURN13.md). No value is ever tuned to get inside a band.
//   node tests/check-bands.mjs <bots.json>        casual Z5 29..37 wins of 40, Z6 19..27 of 40, Z2 and Z4 at most 2 losses each, competent+one error wins everything
import fs from 'node:fs';
const R = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const rows = [
  ['Z2 casual wins >= 38/40', R[1].casual >= 38, R[1].casual], ['Z4 casual wins >= 38/40', R[3].casual >= 38, R[3].casual],
  ['Z5 casual wins in 29..37/40', R[4].casual >= 29 && R[4].casual <= 37, R[4].casual], ['Z6 casual wins in 19..27/40', R[5].casual >= 19 && R[5].casual <= 27, R[5].casual],
  ...[1, 3, 4, 5].map(L => [`Z${L + 1} competent+1 error wins all`, R[L].comp === R[L].pt, R[L].comp + '/' + R[L].pt]),
];
let bad = 0; for (const [n, ok, v] of rows) { console.log((ok ? 'PASS ' : 'FAIL ') + n + '  -> ' + v); if (!ok) bad++; }
console.log(bad ? 'GATE C: OUTSIDE THE BANDS - stop and report, do not tune' : 'GATE C: all inside the bands'); process.exit(bad ? 1 : 0);
