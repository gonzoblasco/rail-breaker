// Turn 15: grep-based census of hardcoded colour literals (#rgb/#rrggbb/rgb()/rgba()) and font-family names, per file. Read-only.
//   node tools/color-census.mjs [--list]   -> counts per file (occurrences / distinct) for render, ui, scenes, css(index.html); sim and others for reference
import fs from 'node:fs';
const FILES = { render: ['src/render/frame.ts', 'src/render/gl.ts', 'src/render/overlay.ts', 'src/render/world.ts'], ui: ['src/ui/ui.ts', 'src/ui/host-browser.ts'], scenes: ['src/scenes/scenes.ts'], css: ['index.html'],
  'sim (cannot move, src/sim is out of bounds)': ['src/sim/gameplay.ts', 'src/sim/levels.ts', 'src/sim/fx.ts', 'src/sim/state.ts'], other: ['src/main.ts', 'src/dom.ts', 'src/debug.ts', 'src/test-hooks.ts'] };
const COL = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)/g, FONT = /\b(Impact|Trebuchet MS|Arial Black|Verdana|monospace|sans-serif)\b/g;
let tot = {}; const out = [];
for (const [g, fs_] of Object.entries(FILES)) for (const f of fs_) { if (!fs.existsSync(f)) continue; const s = fs.readFileSync(f, 'utf8'); const c = s.match(COL) || [], ft = s.match(FONT) || [];
  const d = new Set(c.map(x => x.toLowerCase())); (tot[g] ||= { occ: 0, dis: 0, font: 0 }); tot[g].occ += c.length; tot[g].font += ft.length; out.push(`${g.padEnd(8)} ${f.padEnd(26)} colour literals ${String(c.length).padStart(4)}  distinct ${String(d.size).padStart(3)}  font names ${String(ft.length).padStart(3)}`);
  if (process.argv.includes('--list')) { const m = {}; c.forEach(x => m[x.toLowerCase()] = (m[x.toLowerCase()] || 0) + 1); out.push('     ' + Object.entries(m).map(([k, v]) => k + '×' + v).join(' ')); } }
console.log(out.join('\n')); console.log('--- totals per group'); for (const [g, t] of Object.entries(tot)) console.log(g.padEnd(46), 'colour literals', t.occ, 'font names', t.font);
