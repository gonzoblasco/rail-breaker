const fs = require('fs');
const R = JSON.parse(fs.readFileSync(process.argv[2] || 'profiles_raw.json'));
const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const fmt = x => Math.round(x).toString();
for (let L = 0; L < 6; L++) {
  console.log('\nZONA ' + (L + 1));
  console.log('perfil'.padEnd(32), 'win%'.padEnd(10), 'score min/media/max'.padEnd(24), 'cadena media', ' anillos(n->pts)', ' boost(n->pts)', ' bonus(min..max)');
  for (const k of Object.keys(R[L])) {
    const rows = R[L][k], w = rows.filter(r => r.win);
    if (!w.length) { console.log(k.padEnd(32), ('0% (0/' + rows.length + ')').padEnd(10), '-'); continue; }
    const sc = w.map(r => r.score), bn = w.map(r => r.ring + r.boost);
    console.log(
      k.padEnd(32),
      (Math.round(w.length / rows.length * 100) + '% (' + w.length + '/' + rows.length + ')').padEnd(10),
      (Math.min(...sc) + '/' + fmt(avg(sc)) + '/' + Math.max(...sc)).padEnd(24),
      fmt(avg(w.map(r => r.chain))).padEnd(12),
      (fmt(avg(w.map(r => r.cr))) + '->' + fmt(avg(w.map(r => r.ring)))).padEnd(15),
      (fmt(avg(w.map(r => r.cb))) + '->' + fmt(avg(w.map(r => r.boost)))).padEnd(14),
      Math.min(...bn) + '..' + Math.max(...bn)
    );
  }
}
