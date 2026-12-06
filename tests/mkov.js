// build overrides: node mkov.js '{"3":{"len":222,"s":[...],"speed":..,"grace":..}}' > file
const c=JSON.parse(process.argv[2]);const o={};
for(const k in c){const x=c[k];o[k]={speed:x.speed,grace:x.grace,us:x.s.map(v=>+(v/x.len).toFixed(3))};}
console.log(JSON.stringify(o));
