const fs = require('fs');
const R = JSON.parse(fs.readFileSync(process.argv[2] || 'profiles_final.json'));
const names = Object.keys(R[0]);
console.log('Cada celda: win% | medallas entre las victorias  O=oro P=plata B=bronce');
console.log('perfil'.padEnd(30) + [1, 2, 3, 4, 5, 6].map(z => ('Z' + z).padEnd(26)).join(''));
for (const k of names) {
  let row = k.padEnd(30);
  for (let L = 0; L < 6; L++) {
    const rows = R[L][k], w = rows.filter(r => r.win);
    const c = { 3: 0, 2: 0, 1: 0 };
    w.forEach(r => c[r.medal]++);
    const pct = Math.round(w.length / rows.length * 100) + '%';
    row += (pct + ' | O' + c[3] + ' P' + c[2] + ' B' + c[1]).padEnd(26);
  }
  console.log(row);
}
