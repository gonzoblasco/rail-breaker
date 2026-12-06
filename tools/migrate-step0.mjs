// One-shot migration (turn 12, step 0): reference/rail-breaker.single-file.html  ->  src/**/*.ts
//
// WHY a script and not hand copy-paste: the move must not change behaviour. This file *is* the diff:
// every module is a list of line ranges of the frozen reference, plus a short list of exact-text patches
// (each must match exactly once or the script aborts). Re-running it regenerates src/ from the reference.
// After the migration src/ is maintained by hand; this script stays as the audit trail.
//
// Mechanical rewrites (done with a small tokenizer that skips strings, template text, regex and comments):
//   * script-global mutable state (W, G, scene, paused, ...)  ->  gs.W, gs.G, ...   (see sim/state.ts)
//   * in sim modules: sfx/boostSnd/music/showUI -> host.* hooks (no-ops in Node, real in the browser)
//   * top-level declarations are exported, and imports are generated from a name -> module table.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'reference/rail-breaker.single-file.html'), 'utf8').split('\n');
const R = (a, b) => SRC.slice(a - 1, b).join('\n');

const STATE = ['W', 'G', 'scene', 'paused', 'lvl', 'now', 'parts', 'pops', 'waves', 'sparks', 'shake', 'flashA', 'flashC', 'hitstop', 'slowmo', 'tension', 'duck'];
const SIM_HOST = { sfx: 'host.sfx', boostSnd: 'host.boostSnd', music: 'host.music', showUI: 'host.screen' };

// ---------------------------------------------------------------- tokenizer
// Returns identifier occurrences in *code* position, with context needed for safe rewriting.
function scan(code) {
  const ids = []; const decls = [];
  const n = code.length; let i = 0;
  const frames = [{ t: 'code', tpl: false, d: 0 }]; // stack: code frame / template-text frame
  const br = []; // bracket stack of the base code frame
  let last = '', last2 = ''; // last two significant chars in code (comments/whitespace skipped)
  let declList = false; // inside a top-level const/let/var list
  const isIdStart = c => /[A-Za-z_$]/.test(c), isId = c => /[A-Za-z0-9_$]/.test(c);
  const sigBefore = p => { let k = p - 1; while (k >= 0 && /\s/.test(code[k])) k--; return k; };
  const sigAfter = p => { let k = p; while (k < n && /\s/.test(code[k])) k++; return k; };
  while (i < n) {
    const f = frames[frames.length - 1];
    if (f.t === 'tpl') {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { frames.pop(); last2 = last; last = '`'; i++; continue; }
      if (c === '$' && code[i + 1] === '{') { frames.push({ t: 'code', tpl: true, d: 0 }); i += 2; last2 = last; last = '{'; continue; }
      i++; continue;
    }
    const c = code[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && code[i + 1] === '/') { while (i < n && code[i] !== '\n') i++; continue; }
    if (c === '/' && code[i + 1] === '*') { i = code.indexOf('*/', i + 2) + 2; continue; }
    if (c === "'" || c === '"') { const q = c; i++; while (i < n && code[i] !== q) { if (code[i] === '\\') i++; i++; } i++; last2 = last; last = q; continue; }
    if (c === '`') { frames.push({ t: 'tpl' }); i++; continue; }
    if (c === '/' && (last === '' || '(,=:[!&|?{};'.includes(last))) { // regex literal
      i++; let cls = false;
      while (i < n) { const d = code[i]; if (d === '\\') { i += 2; continue; } if (d === '[') cls = true; else if (d === ']') cls = false; else if (d === '/' && !cls) break; i++; }
      i++; while (i < n && /[a-z]/.test(code[i])) i++; last2 = last; last = '/'; continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] || '') && !(isId(last) || last === ')' || last === ']'))) {
      const m = /^(0[xX][0-9a-fA-F]+|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)/.exec(code.slice(i)); i += m[0].length; last2 = last; last = '0'; continue;
    }
    if (isIdStart(c)) {
      let j = i; while (j < n && isId(code[j])) j++;
      const name = code.slice(i, j);
      const nk = sigAfter(j);
      const prev = last, next = nk < n ? code[nk] : '';
      const prevDot = prev === '.' && last2 !== '.';
      const base = frames.length === 1;
      const depth = base ? br.length : -1;
      ids.push({ name, start: i, end: j, prev, next, prevDot, depth, encl: base ? br[br.length - 1] || '' : '(' });
      if (base && depth === 0) {
        if (['function', 'const', 'let', 'var'].includes(name) && (prev === '' || prev === ';' || prev === '}' || /export\s*$/.test(code.slice(0, i)))) {
          decls.push({ kw: name, at: i });
          if (name === 'function') { const m = /^\s*([A-Za-z_$][\w$]*)/.exec(code.slice(j)); if (m) decls.push({ name: m[1], fn: true }); }
          else declList = true;
        } else if (declList && (prev === ',' || /(?:^|[^\w$])(const|let|var)\s+$/.test(code.slice(Math.max(0, i - 12), i))) && (next === '=' || next === ',' || next === ';' || next === ':' || nk >= n)) {
          if (!['function', 'const', 'let', 'var'].includes(name)) decls.push({ name });
        }
      }
      last2 = last; last = code[j - 1]; i = j; continue;
    }
    if (frames.length === 1) {
      if ('([{'.includes(c)) br.push(c);
      else if (')]}'.includes(c)) br.pop();
      if (c === ';' && br.length === 0) declList = false;
    } else {
      if (c === '{') f.d++;
      else if (c === '}') { if (f.d === 0) { frames.pop(); i++; last2 = last; last = '}'; continue; } f.d--; }
    }
    last2 = last; last = c; i++;
  }
  return { ids, decls };
}

// rewrite identifiers (name -> replacement), skipping property names and object keys
function rewrite(code, map, label) {
  const { ids } = scan(code);
  let out = '', pos = 0; const counts = {};
  for (const t of ids) {
    if (!(t.name in map) || t.prevDot) continue;
    const key = t.next === ':' && (t.prev === '{' || t.prev === ',') && t.encl === '{';          // {W: 1}
    if (key) { console.warn(`  [${label}] left object key '${t.name}' alone`); continue; }
    if (/^(get|set)$/.test(code.slice(Math.max(0, t.start - 4), t.start).trim())) continue;       // get G(){}
    if (t.prev === ':' && /\bcase\b/.test(t.pkw)) { /* never happens here */ }
    let rep = map[t.name];
    const shorthand = (t.prev === '{' || t.prev === ',') && (t.next === ',' || t.next === '}') && t.encl === '{';
    if (shorthand) { console.warn(`  [${label}] shorthand '${t.name}' expanded`); rep = `${t.name}:${rep}`; }
    out += code.slice(pos, t.start) + rep; pos = t.end; counts[t.name] = (counts[t.name] || 0) + 1;
  }
  return { code: out + code.slice(pos), counts };
}

function patch(code, list, label) {
  for (const [a, b, want = 1] of list) {
    const k = code.split(a).length - 1;
    if (k !== want) throw new Error(`[${label}] patch must match ${want}x (found ${k}): ${a.slice(0, 90)}`);
    code = code.split(a).join(b);
  }
  return code;
}

// ---------------------------------------------------------------- module table
// kind 'sim'   : pure simulation (must run in Node). State -> st.*, side effects -> host.*
// kind 'plain' : browser-side (renderer / audio / ui / scenes). State -> st.*, direct imports of everything else.
const M = [];
const mod = (file, kind, ranges, o = {}) => M.push({ file, kind, ranges, patches: [], ...o });

mod('dom.ts', 'plain', [[99, 99]], {
  patches: [[`const $=id=>document.getElementById(id);`, `const $=(id:string):any=>document.getElementById(id);`]],
});
mod('sim/util.ts', 'sim', [[100, 102]], { noState: true });
mod('sim/save.ts', 'sim', [[103, 105]], {
  noState: true,
  patches: [[`let SAVE={unlocked:1,best:[],sound:true};`, `let SAVE:any={unlocked:1,best:[],sound:true};`]],
});
mod('sim/math3d.ts', 'sim', [[190, 196]], { noState: true });
mod('sim/levels.ts', 'sim', [[264, 323]], {
  noState: true, only: ['rng', 'lerp', 'TAU'],
  // typing only: W is built up field by field; give it an open type
  patches: [[`const pts=resample(chaikin(C,3));const W={idx,`, `const pts=resample(chaikin(C,3));const W:any={idx,`]],
});
mod('sim/fx.ts', 'sim', [[341, 347]], {
  patches: [
    [`function toast(s,t){const e=$('toast');e.textContent=s;e.style.display='block';G.hintT=t||4;}`, `function toast(s,t?){host.toast(s);G.hintT=t||4;}`],
    // typing only: optional parameters (the old JS simply left them undefined)
    [`function P(x,y,z,vx,vy,vz,life,size,col,o){`, `function P(x,y,z,vx,vy,vz,life,size,col,o?){`],
    [`function burst(x,y,z,n,col,spd,size,life,o){`, `function burst(x,y,z,n,col,spd,size,life,o?){`],
    [`function popText(x,y,z,s,col,size){`, `function popText(x,y,z,s,col?,size?){`],
  ],
});
mod('sim/gameplay.ts', 'sim', [[350, 375], [379, 510]], {
  patches: [
    [`if(g.hintT>0){g.hintT-=dt;if(g.hintT<=0)$('toast').style.display='none';}`, `if(g.hintT>0){g.hintT-=dt;if(g.hintT<=0)host.toast(null);}`],
    [`if(g.grace<=0){sfx('horn');$('center').textContent='GO!';setTimeout(()=>{if($('center').textContent==='GO!')$('center').textContent='';},900);}`, `if(g.grace<=0){sfx('horn');host.go();}`],
    [`o.alive=false;$('warn').style.display='none';\n $('center').style.color='#ff3b30';$('center').textContent='CRASH!';}`, `o.alive=false;host.warn(false);\n host.center('CRASH!','#ff3b30');}`],
    [`boostSnd(false);sfx('win');doFlash('#ffffff',.7);$('warn').style.display='none';$('center').style.color='#ffd31a';$('center').textContent='ZONE CLEAR!';`, `boostSnd(false);sfx('win');doFlash('#ffffff',.7);host.warn(false);host.center('ZONE CLEAR!','#ffd31a');`],
    [`function addScore(base,x,z,yoff){`, `function addScore(base,x,z,yoff?){`],
    [`function addBonus(kind,pts,x,y,z,text,col,size){`, `function addBonus(kind,pts,x,y,z,text,col?,size?){`],
    [`for(let i=0;i<4;i++)setTimeout(()=>{if(G===g&&scene==='play')`, `for(let i=0;i<4;i++)host.later(()=>{if(G===g&&scene==='play')`],
    [`scene='result';$('hud').style.display='none';$('center').textContent='';showUI('result');}`, `scene='result';host.hud(false);host.center('');showUI('result');}`],
  ],
});
mod('sim/camera.ts', 'sim', [[376, 378], [514, 514], [644, 656], [685, 686]], {
  patches: [
    [`const a=view.aspect,nx=mx/innerWidth*2-1,ny=1-my/innerHeight*2;`, `const a=view.aspect,nx=mx/viewport.vw*2-1,ny=1-my/viewport.vh*2;`],
    [`const w=glc.width,h=glc.height,T=now/1000;\n // camera`, `const w=viewport.cw,h=viewport.ch,T=now/1000;\n // camera`],
    [`return{x:(cx/cw*.5+.5)*innerWidth,y:(.5-cy/cw*.5)*innerHeight,w:cw};}`, `return{x:(cx/cw*.5+.5)*viewport.vw,y:(.5-cy/cw*.5)*viewport.vh,w:cw};}`],
  ],
});
mod('sim/game.ts', 'sim', [[331, 337]], {
  patches: [
    // the literal had `cnt:W.grace` and, further down, `cnt:{ring:0,boost:0}`: the first is dead (the later key wins in JS). Dropped so the object type-checks.
    [`hintT:0,cnt:W.grace,pid:0,`, `hintT:0,pid:0,`],
    [
    `scene='play';setTheme();snapCam();showUI('');$('hud').style.display='block';music('play');tension=0;$('center').textContent='';\n $('lvlN').textContent='ZONE '+(i+1);$('lvlT').textContent=W.name.toUpperCase();$('toast').style.display='none';}`,
    `scene='play';host.theme();snapCam();showUI('');host.hud(true);music('play');tension=0;host.center('');\n host.zone(i+1,W.name);host.toast(null);}`,
  ]],
});
mod('sim/step.ts', 'sim', [[624, 635]], {
  patches: [[`scene='fail';$('hud').style.display='none';$('center').textContent='';showUI('fail');`, `scene='fail';host.hud(false);host.center('');showUI('fail');`]],
});
mod('audio/audio.ts', 'plain', [[199, 261]], {
  nocheck: true,
  patches: [[`let AC=null,master,musG,sfxG,NB,musicMode='off',nextT=0,stepI=0,tension=0,duck=false,boostNode=null,seqTimer=null;`, `let AC=null,master,musG,sfxG,NB,musicMode='off',nextT=0,stepI=0,boostNode=null,seqTimer=null;`]],
});
// `curMesh=null` is assigned from render(); an imported binding cannot be assigned, so gl.ts exports a reset function.
mod('render/gl.ts', 'plain', [[108, 189]], { exclude: ['P'], nocheck: true, append: 'export function resetMesh(){curMesh=null;}' });
mod('render/world.ts', 'plain', [[515, 623]], { nocheck: true });
mod('render/frame.ts', 'plain', [[513, 513], [636, 643], [657, 684]], { nocheck: true, patches: [[` curMesh=null;\n`, ` resetMesh();\n`]] });
mod('render/overlay.ts', 'plain', [[687, 739]], { nocheck: true });
mod('scenes/scenes.ts', 'plain', [[742, 846]], { nocheck: true });
mod('ui/ui.ts', 'plain', [[338, 338], [849, 922]], { nocheck: true });

// hand-written modules: only their exported names are needed here
const HAND = {
  'sim/state.ts': ['gs', 'keys', 'mouse', 'cam', 'view', 'seen', 'viewport'],
  'sim/host.ts': ['host'],
};

// ---------------------------------------------------------------- phase 1: bodies + declarations
const where = {}; // top-level name -> module file
for (const [f, names] of Object.entries(HAND)) for (const nm of names) where[nm] = f;
for (const m of M) {
  let code = m.ranges.map(([a, b]) => R(a, b)).join('\n');
  code = patch(code, m.patches, m.file);
  if (m.append) code += '\n' + m.append;
  if (!m.noState) {
    const map = {}; for (const s of STATE) map[s] = 'gs.' + s;
    if (m.kind === 'sim') Object.assign(map, SIM_HOST);
    const r = rewrite(code, map, m.file); code = r.code; m.counts = r.counts;
  }
  // export every top-level declaration
  const { decls } = scan(code);
  const names = decls.filter(d => d.name).map(d => d.name);
  const inserts = decls.filter(d => d.kw).map(d => d.at).sort((a, b) => b - a);
  for (const at of inserts) { if (!/export\s*$/.test(code.slice(0, at))) code = code.slice(0, at) + 'export ' + code.slice(at); }
  m.code = code; m.names = [...new Set(names)];
  for (const nm of m.names) { if (where[nm]) throw new Error(`duplicate top-level name ${nm}: ${where[nm]} and ${m.file}`); where[nm] = m.file; }
}

// ---------------------------------------------------------------- phase 2: imports + write
const rel = (from, to) => { let r = path.posix.relative(path.posix.dirname(from), to); if (!r.startsWith('.')) r = './' + r; return r; };
for (const m of M) {
  const { ids } = scan(m.code);
  const used = new Set();
  for (const t of ids) {
    if (t.prevDot) continue;
    if (t.next === ':' && (t.prev === '{' || t.prev === ',') && t.encl === '{') continue;
    if (where[t.name] && where[t.name] !== m.file && !m.names.includes(t.name)) used.add(t.name);
  }
  if (/\bgs\./.test(m.code)) used.add('gs');
  if (/\bhost\./.test(m.code)) used.add('host');
  let want = [...used];
  if (m.only) want = want.filter(x => m.only.includes(x) || x === 'gs' || x === 'host');
  if (m.exclude) want = want.filter(x => !m.exclude.includes(x));
  if (m.kind === 'sim') { const bad = want.filter(nm => !where[nm].startsWith('sim/')); if (bad.length) console.log(`  [${m.file}] not importing non-sim names (locals with the same name, tsc will flag real misses): ${bad.join(' ')}`); want = want.filter(nm => where[nm].startsWith('sim/')); }
  const byFile = {};
  for (const nm of want) (byFile[where[nm]] ||= []).push(nm);
  const imports = Object.entries(byFile).sort().map(([f, ns]) => `import { ${ns.sort().join(', ')} } from '${rel(m.file, f)}';`).join('\n');
  const first = m.ranges[0][0], last = m.ranges[m.ranges.length - 1][1];
  for (const t of ids) {
    if (t.prevDot || !want.includes(t.name)) continue;
    const after = m.code.slice(t.end), before = m.code.slice(0, t.start);
    if (/^\s*(=(?![=>])|\+=|-=|\*=|\/=|\+\+|--)/.test(after) || /(\+\+|--)\s*$/.test(before)) console.warn(`  [${m.file}] WARNING assignment to '${t.name}' (also exported by ${where[t.name]}); check it is a local variable`);
  }
  const header = (m.nocheck ? `// @ts-nocheck -- legacy renderer/UI code moved verbatim in step 0; it gets real types in step 1.\n` : '') + `// Migrated verbatim from reference/rail-breaker.single-file.html lines ${m.ranges.map(r => r.join('-')).join(', ')} (turn 12, step 0).\n// Generated by tools/migrate-step0.mjs; from here on this file is maintained by hand.\n`;
  const out = path.join(ROOT, 'src', m.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, header + (imports ? imports + '\n' : '') + '\n' + m.code + '\n');
  console.log(m.file.padEnd(22), 'lines', String(m.code.split('\n').length).padStart(4), '| exports', m.names.length, '| gs/host rewrites', m.counts ? Object.values(m.counts).reduce((a, b) => a + b, 0) : 0);
}
