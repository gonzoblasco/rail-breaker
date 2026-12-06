const fs=require('fs');const html=fs.readFileSync('/home/user/rail-breaker/index.html','utf8');
const Z=[...html.matchAll(/\{name:'([^']+)',sky:'(#\w+)',hor:'(#\w+)',g1:'(#\w+)',g2:'(#\w+)',acc:'(#\w+)',leaf:'(#\w+)',trunk:'(#\w+)',flower:'(#\w+)',pil:'(#\w+)',deco:'(\w+)'/g)].map(m=>({name:m[1],sky:m[2],hor:m[3],g1:m[4],g2:m[5],acc:m[6],leaf:m[7],trunk:m[8],flower:m[9],pil:m[10],deco:m[11]}));
const AO=JSON.parse(fs.readFileSync('contrast_after.json'));
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const cr=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const hsv=h=>{const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b);const d=mx-mn;let H=0;if(d){H=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;}return{h:Math.round(H*60),s:+(mx?d/mx:0).toFixed(2),v:+mx.toFixed(2)};};
const HERO='#14b8a6',RING='#ffd31a',RAIL='#7b7f8e';
const rows=[];
Z.forEach((z,i)=>{const ob=t=>AO.find(r=>r.z.startsWith('Z'+(i+1)+' ')&&r.t===t);
 rows.push({z:'Z'+(i+1)+' '+z.name,sky:z.sky,hor:z.hor,g1:z.g1,g2:z.g2,acc:z.acc,
  skyHor:+cr(z.sky,z.hor).toFixed(2),checker:+cr(z.g1,z.g2).toFixed(2),
  hero:+Math.min(cr(HERO,z.g1),cr(HERO,z.g2)).toFixed(2),ring:+Math.min(cr(RING,z.g1),cr(RING,z.g2)).toFixed(2),rail:+Math.min(cr(RAIL,z.g1),cr(RAIL,z.g2)).toFixed(2),
  L:ob('L').ra,R:ob('R').ra,S:ob('S').ra,hsvG:hsv(z.g1),hsvSky:hsv(z.sky),lumG:+lum(z.g1).toFixed(2),lumSky:+lum(z.sky).toFixed(2)});});
console.log('zona'.padEnd(20),'cielo'.padEnd(8),'horiz.'.padEnd(8),'suelo1'.padEnd(8),'suelo2'.padEnd(8),'acento'.padEnd(8),'cielo/hor','tablero','heroe','anillo','riel','Roadblock','Barrera','Bloque','sat.suelo','lum.suelo');
for(const r of rows)console.log(r.z.padEnd(20),r.sky.padEnd(8),r.hor.padEnd(8),r.g1.padEnd(8),r.g2.padEnd(8),r.acc.padEnd(8),String(r.skyHor).padEnd(9),String(r.checker).padEnd(7),String(r.hero).padEnd(5),String(r.ring).padEnd(6),String(r.rail).padEnd(5),String(r.L).padEnd(9),String(r.R).padEnd(7),String(r.S).padEnd(6),String(r.hsvG.s).padEnd(9),r.lumG);
// UI text pairs (constant across zones)
const ui=[['Texto blanco sobre panel azul','#ffffff','#0e2878'],['Titulo amarillo #ffd31a sobre panel','#ffd31a','#0e2878'],['Boton: texto marino sobre amarillo','#0b1e5b','#ffb800'],['Boton rojo: blanco sobre #d93a2f','#ffffff','#d93a2f'],['Cartel objetivo: marino sobre amarillo','#0b1e5b','#ffe45c'],['HUD: blanco sobre caja','#ffffff','#08164a']];
console.log('\nUI (constante en las 6 zonas)');for(const[n,a,b]of ui)console.log(' ',n.padEnd(42),cr(a,b).toFixed(2));
fs.writeFileSync('palette.json',JSON.stringify({rows,ui}));
