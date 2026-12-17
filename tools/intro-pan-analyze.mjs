// node tools/intro-pan-analyze.mjs <raw.json> [--list]   -> stats for Gate B and D
import fs from 'node:fs';
const { W, H, stepMs, rows } = JSON.parse(fs.readFileSync(process.argv[2]));
const st = a => { const s = [...a].sort((x, y) => x - y), n = s.length, m = a.reduce((x, y) => x + y, 0) / n; return { mean: m, median: n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2, max: s.at(-1), sd: Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / n) }; };
const d3 = (a, b, k) => Math.hypot(a[k + 'x'] - b[k + 'x'], a[k + 'y'] - b[k + 'y'], a[k + 'z'] - b[k + 'z']);
const eye = [], tgt = [], anc = [], steps = [];
for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], b = rows[i];
  eye.push(Math.hypot(b.ex - a.ex, b.ey - a.ey, b.ez - a.ez)); tgt.push(Math.hypot(b.tx - a.tx, b.ty - a.ty, b.tz - a.tz));
  anc.push(a.anchor && b.anchor ? Math.hypot(b.anchor[0] - a.anchor[0], b.anchor[1] - a.anchor[1]) : NaN); steps.push(i); }
const f = (o, d = 4) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(d)]));
const dtT = rows.slice(1).map((r, i) => r.t - rows[i].t);
console.log(`== ${W}x${H}, step ${stepMs.toFixed(2)} ms, ${rows.length} rows, sceneT ${rows[0].t.toFixed(3)}..${rows.at(-1).t.toFixed(3)}; sceneT advance per step: ${JSON.stringify(f(st(dtT), 5))}`);
console.log('camera EYE  (world u/step)', JSON.stringify(f(st(eye))));
console.log('camera LOOK (world u/step)', JSON.stringify(f(st(tgt))));
const ancV = anc.filter(x => !isNaN(x)); console.log('anchor on screen (px/step, barricade 1 base, view.vp = no shake)', JSON.stringify(f(st(ancV), 3)));
const rep = (name, arr, idx) => { const med = st(arr.filter(x => !isNaN(x))).median, out = []; arr.forEach((v, i) => { if (v > 2 * med) out.push(`step ${idx[i]} (t=${rows[idx[i]].t.toFixed(2)}) ${v.toFixed(3)} = ${(v / med).toFixed(1)}x`); }); console.log(`> ${name}: median ${med.toFixed(4)}, ${out.length} step(s) above 2x median`); if (process.argv.includes('--list') || out.length <= 40) out.forEach(s => console.log('   ' + s)); };
rep('EYE', eye, steps); rep('LOOK-AT', tgt, steps); rep('ANCHOR px', anc, steps);
// Gate D: train entering the frame
const vis = r => r.loco && r.loco[0] > 0 && r.loco[0] < W && r.loco[1] > 0 && r.loco[1] < H;
const fv = rows.findIndex(vis);
const locoD = []; for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], b = rows[i]; locoD.push(a.loco && b.loco ? Math.hypot(b.loco[0] - a.loco[0], b.loco[1] - a.loco[1]) : NaN); }
const onD = locoD.filter((x, i) => vis(rows[i + 1]) && vis(rows[i]) && !isNaN(x)); const s = st(onD);
console.log(`Gate D: first step with loco on screen = ${fv} (t=${rows[fv]?.t.toFixed(2)}), loco px ${JSON.stringify(rows[fv]?.loco?.map(Math.round))}, previous step loco px ${JSON.stringify(rows[fv - 1]?.loco?.map(Math.round))}`);
console.log(`   jump into that step ${locoD[fv - 1]?.toFixed(1)} px; median on-screen loco move ${s.median.toFixed(2)} px/step, max ${s.max.toFixed(2)}; first on-screen steps:`, locoD.slice(fv - 1, fv + 4).map(x => x.toFixed(1)).join(', '));
console.log(`   train front s at that step ${rows[fv]?.front.toFixed(2)}, speed ${(rows[fv].front - rows[fv - 1].front).toFixed(4)} u/step; screen width ${W}`);
// Gate C(a): do the spikes coincide with path vertices? sc = path position of the camera anchor -> integer crossings. Print eye jumps vs trx (route s of the camera point is not recorded: use look-at)
