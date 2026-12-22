/* Taladros ciegos: el círculo lleva prof (parte cilíndrica) y, si se quiere, abajo:true (se taladra desde la cara inferior).
   El sólido se hace por revolución de un perfil con punta de 120°, igual en pantalla y en STEP. */
const Taladro={};
{
const K=1/Math.tan(Math.PI/3); // altura de la punta por unidad de radio
Taladro.punta=r=>r*K;
Taladro.es=e=>{const b=G.bbox(e);return l=>l.length>40&&G.caja(l).every((v,i)=>Math.abs(v-b[i])<.05)};
Taladro.aplica=(doc,ops)=>{ops=[...ops];const mapa=new Map(),avisos=[],reb=x=>x.modo==='resta'&&/^t/.test(x.id);
  for(const e of doc.ents){if(e.t!=='C'||!(e.prof>0)||!doc.capas[e.la]?.con)continue;const es=Taladro.es(e);
    const hue=ops.filter(o=>!o.off&&!o.eje&&o.modo!=='resta'&&o.caras.some(c=>c.holes.some(es))),res=ops.filter(o=>!o.off&&!o.eje&&o.modo==='resta'&&!reb(o)&&o.caras.some(c=>es(c.outer)));
    const de=hue.length?hue:res;if(!de.length){avisos.push(`Taladro Ø${G.num(e.r*2)}: ese círculo todavía no forma parte de ningún sólido.`);continue}
    const f=de[0].f||S.MARCO;let z0=Math.min(...de.map(o=>Math.min(o.w0,o.w1))),z1=Math.max(...de.map(o=>Math.max(o.w0,o.w1)));
    if(!hue.length&&de[0].dudosa){const t=ops.find(x=>!x.off&&reb(x)&&x.f===de[0].f&&x.caras.some(c=>c.holes.some(es)));if(t)z1=t.w0}
    if(e.prof>=z1-z0-1e-6)continue; // llega al final: pasante
    ops=ops.filter(o=>!res.includes(o)).map(o=>hue.includes(o)?{...o,caras:o.caras.map(c=>c.holes.some(es)?{...c,holes:c.holes.filter(h=>!es(h))}:c)}:o);
    const s=e.abajo?-1:1,b=e.abajo?z0:z1,fin=b-s*e.prof,p=fin-s*Taladro.punta(e.r);let pol=[[0,p],[e.r,fin],[e.r,b],[0,b]];if(G.area(pol)<0)pol.reverse();
    const O=[0,1,2].map(i=>f.O[i]+(e.c[0]-f.b[0])*f.U[i]+(e.c[1]-f.b[1])*f.V[i]),z=[Math.min(b,fin),Math.max(b,fin)];
    ops.push({id:'h-'+e.id,ent:e.id,nom:`Taladro Ø${G.num(e.r*2)}`,ciego:true,auto:true,modo:'resta',eje:[[0,0],[0,1]],grados:360,caras:[{outer:pol,holes:[]}],f:{b:[0,0],O,U:f.U,V:f.W,W:f.V.map(v=>-v)},w0:z[0],w1:z[1],fin,p});
    mapa.set(e.id,{f:de[0].f,z,fin,p})}
  return{ops,mapa,avisos}};
}
if(typeof module!=='undefined')module.exports=Taladro;
