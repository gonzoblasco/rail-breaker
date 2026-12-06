const fs = require('fs');
const B = JSON.parse(fs.readFileSync('before.json'));
const A = JSON.parse(fs.readFileSync('after.json'));
const mn = a => Math.min(...a.map(o => (o.margin === null ? -99 : o.margin)));
const worst = x => Math.min(...x.mist.map(r => r.minM));
const winRate = x => x.mist.filter(r => r.win).length / x.mist.length;
const casualRate = x => x.casual.filter(r => r.win).length / x.casual.length;

console.log('RESUMEN');
for (const L of [0, 1, 2, 3, 4, 5]) {
  const b = B[L], a = A[L];
  console.log(
    'Z' + (L + 1),
    '| vel', b.info.speed + '->' + a.info.speed,
    '| gracia', b.info.grace + '->' + a.info.grace,
    '| obst', a.info.n,
    '| margen min competente', mn(b.clean.obs).toFixed(1) + '->' + mn(a.clean.obs).toFixed(1),
    '| peor con 1 error', worst(b).toFixed(1) + '->' + worst(a).toFixed(1),
    '| gana con 1 error', Math.round(winRate(a) * 100) + '% de ' + a.mist.length,
    '| casual', Math.round(casualRate(b) * 100) + '%->' + Math.round(casualRate(a) * 100) + '%'
  );
}
for (const L of [3, 4, 5]) {
  console.log('\nZONA ' + (L + 1));
  const b = B[L].clean.obs, a = A[L].clean.obs;
  const n = Math.max(a.length, b.length);
  const f = o => (o ? [o.type, String(o.s).padStart(3), String(o.dead).padStart(5), String(o.tc).padStart(5), String(o.margin).padStart(5)].join(' ') : '-');
  console.log(' # | ANTES tipo s llega despeja margen | DESPUES tipo s llega despeja margen');
  for (let i = 0; i < n; i++) console.log(String(i + 1).padStart(2), '|', f(b[i]), '|', f(a[i]));
}
console.log('\nPuntaje del bot competente (sin error) vs umbrales bronce-plata-oro, despues:');
for (const L of [0, 1, 2, 3, 4, 5]) console.log('Z' + (L + 1), A[L].clean.score, A[L].info.medals.map(Math.round).join('-'));
