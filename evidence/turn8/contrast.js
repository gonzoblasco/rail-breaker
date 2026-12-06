// usage: node contrast.js [html]  -> table of obstacle body colour vs floor (both checker colours), per zone & type
const fs=require('fs');const html=fs.readFileSync(process.argv[2]||'/home/user/rail-breaker/index.html','utf8');
const Z=[...html.matchAll(/\{name:'([^']+)',sky:'[^']+',hor:'[^']+',g1:'(#\w+)',g2:'(#\w+)'/g)].map(m=>({name:m[1],g1:m[2],g2:m[3]}));
const OC=JSON.parse(html.match(/const OCOL=(\{[^;]*\});/)[1].replace(/'/g,'"').replace(/([LRS]):/g,'"$1":'));
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const cr=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
// body colours that carry the silhouette: Roadblock orange slab; barrier steel slab (+ dark base); each blockade layer
let BODY={L:['#ff8a00'],R:['#8a96ad'],S:OC.S};
if(process.argv[3]==='zone'){}
console.log('zona'.padEnd(16),'tipo'.padEnd(9),'cuerpo'.padEnd(9),'suelo g1/g2'.padEnd(18),'contraste g1','g2 ',' dif.lum g1','g2 ','minimo','estado');
for(const [i,z] of Z.entries())for(const t of ['L','R','S']){let worst=null;for(const c of BODY[t]){for(const g of [z.g1,z.g2]){const r=cr(c,g),d=Math.abs(lum(c)-lum(g));if(!worst||r<worst.r)worst={c,r,d};}}
 const row=BODY[t].map(c=>({c,a:cr(c,z.g1),b:cr(c,z.g2),da:Math.abs(lum(c)-lum(z.g1)),db:Math.abs(lum(c)-lum(z.g2))}));
 const w=row.reduce((m,x)=>Math.min(x.a,x.b)<Math.min(m.a,m.b)?x:m);
 console.log(('Z'+(i+1)+' '+z.name).padEnd(16),t.padEnd(9),w.c.padEnd(9),(z.g1+'/'+z.g2).padEnd(18),w.a.toFixed(2).padStart(6),w.b.toFixed(2).padStart(6),w.da.toFixed(2).padStart(8),w.db.toFixed(2).padStart(6),Math.min(w.a,w.b).toFixed(2).padStart(7),Math.min(w.a,w.b)<3?'  < 3:1':'  ok');}
