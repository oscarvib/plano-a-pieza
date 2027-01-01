/* Esbozos dibujados en un plano de la pieza, a la manera de Pro/ENGINEER: planos de referencia o caras planas, referencias tomadas del 3D y cotas que mandan.
   Un plano es una referencia R:  {b:'planta'|'alzado'|'perfil'} · {pl:id} plano creado · {op,cap:'w0'|'w1',s} tapa de una extrusión · {op,ent,s} cara que sale de una línea del esbozo ·
   {n,d} fija. Las que dependen de otra operación llevan también n y d, por si esa operación desaparece.
   Mientras se dibuja, doc.edit={esb,ents (las del plano),antes,nuevo} y doc.ents son las del esbozo: así sirven todas las herramientas, deshacer y el guardado. */
const Esb={};
{
const pun=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mas=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],lar=a=>Math.hypot(...a),uni=a=>{const l=lar(a)||1;return a.map(v=>v/l)},red=v=>+v.toFixed(9);
const BASE={planta:[0,0,1],alzado:[0,-1,0],perfil:[-1,0,0]},NOM={planta:'Planta',alzado:'Alzado',perfil:'Perfil'};
const P=()=>Pieza.datos(),ops=()=>P().ops,esb=id=>P().esb.find(k=>k.id===id);
/* dibujo del esbozo k: el que se está editando vive en doc.ents */
Esb.ents=k=>App.doc.edit&&App.doc.edit.esb===k.id?App.doc.ents:k.ents;
Esb.perfil=k=>Esb.ents(k).filter(e=>e.la==='cont'||e.la==='eje');
/* ---- planos: normal n y distancia d al origen ---- */
let pila=[];
Esb.plano=R=>{if(!R)return null;const fijo=R.n?{n:R.n,d:R.d}:null;if(R.b)return{n:BASE[R.b],d:0};
  const cl=R.pl||(R.op?'o'+R.op:'');if(cl&&pila.includes(cl))return fijo;if(!cl)return fijo;pila.push(cl);try{
    if(R.pl){const p=(P().pla||[]).find(p=>p.id===R.pl);if(!p)return fijo;const a=Esb.plano(p.de);if(p.k==='fijo')return{n:p.n,d:p.d};if(!a)return fijo;
      if(p.k==='par')return{n:a.n,d:a.d+p.d};
      if(p.k==='med'){const b=Esb.plano(p.a);if(!b)return a;const s=pun(a.n,b.n)<0?-1:1;return{n:a.n,d:(a.d+b.d*s)/2}}
      if(p.k==='ang'){const u=uni(mas(p.eje[1],p.eje[0],-1)),g=p.g*Math.PI/180,c=Math.cos(g),n=uni(mas(mas(a.n.map(v=>v*c),cruz(u,a.n),Math.sin(g)),u,pun(u,a.n)*(1-c)));return{n,d:pun(n,p.eje[0])}}return fijo}
    const o=ops().find(o=>o.id===R.op);if(!o||o.tipo)return fijo;const f=Pieza.marco(o);
    if(R.cap){const w=Pieza.alturas(o,f)[R.cap==='w0'?0:1],n=f.W.map(v=>v*R.s);return{n,d:pun(n,mas(f.O,f.W,w))}}
    const k=esb(o.esb),e=k&&Esb.ents(k).find(e=>e.id===R.ent);if(!e||e.t!=='L')return fijo;const p=e.p.map(p=>Esb.a3(f,p)),n=o.eje?uni(mas(Esb.a3(f,o.eje[1]),Esb.a3(f,o.eje[0]),-1)).map(v=>v*R.s):uni(cruz(mas(p[1],p[0],-1),f.W)).map(v=>v*R.s);return{n,d:pun(n,p[0])}}finally{pila.pop()}};
Esb.a3=(f,p,w=0)=>[0,1,2].map(i=>f.O[i]+(p[0]-f.b[0])*f.U[i]+(p[1]-f.b[1])*f.V[i]+w*f.W[i]);
Esb.a2=(f,q)=>{const v=mas(q,f.O,-1);return[pun(v,f.U)+f.b[0],pun(v,f.V)+f.b[1]]};
/* marco de un plano: origen en la proyección del origen de la pieza, así sus ejes son las trazas de los planos de base */
Esb.marco=R=>{const q=Esb.plano(R)||{n:[0,0,1],d:0};return{b:[0,0],O:q.n.map(v=>red(v*q.d)),...Pieza.ejes(q.n)}};
Esb.nombre=R=>R.b?NOM[R.b]:R.pl?((P().pla||[]).find(p=>p.id===R.pl)||{nom:'plano borrado'}).nom:'cara'+(R.op?' de '+((ops().find(o=>o.id===R.op)||{}).nom||'una operación borrada'):'');
/* qué cara es la pinchada, para poder seguirla si la pieza cambia */
Esb.cara=h=>{const fijo={n:h.n.map(red),d:red(pun(h.n,h.o||h.p))},q=h.o||h.p;
  for(const o of[...ops()].reverse()){if(o.tipo||o.off)continue;const k=esb(o.esb);if(!k)continue;const f=Pieza.marco(o),p=Esb.a2(f,q),w=pun(mas(q,f.O,-1),f.W);
    if(!o.eje){const al=Pieza.alturas(o,f),z=pun(h.n,f.W);if(Math.abs(z)>.9999){for(const[i,c]of['w0','w1'].entries())if(Math.abs(w-al[i])<.02&&Pieza.caras(k).some(x=>G.enCara(x,p)))return{op:o.id,cap:c,s:Math.sign(z),...fijo};continue}if(Math.abs(z)>1e-3||w<Math.min(...al)-.02||w>Math.max(...al)+.02)continue;
      const e=Esb.perfil(k).find(e=>e.t==='L'&&e.la==='cont'&&G.dist(G.cerca(e,p),p)<.02);if(e){const n=uni(cruz(mas(Esb.a3(f,e.p[1]),Esb.a3(f,e.p[0]),-1),f.W));return{op:o.id,ent:e.id,s:Math.sign(pun(n,h.n))||1,...fijo}}}
    else{const a=Esb.a3(f,o.eje[0]),u=uni(mas(Esb.a3(f,o.eje[1]),a,-1)),z=pun(u,h.n);if(Math.abs(z)<.9999)continue;const t=pun(mas(q,a,-1),u),e=Esb.perfil(k).find(e=>e.t==='L'&&e.la==='cont'&&e.p.every(p=>Math.abs(pun(mas(Esb.a3(f,p),a,-1),u)-t)<.02));if(e)return{op:o.id,ent:e.id,s:Math.sign(z),...fijo}}}
  return fijo};
/* ---- curvas del 3D llevadas al esbozo ---- */
const curva=rf=>{const o=ops().find(o=>o.id===rf.op),k=o&&esb(o.esb),e=k&&Esb.ents(k).find(e=>e.id===(rf.ent||rf.pt[0]));if(!e)return null;const f=Pieza.marco(o),al=Pieza.alturas(o,f);if(rf.pt){const p=e.t==='L'?e.p[rf.pt[1]]:e.t==='A'?G.ends(e)[rf.pt[1]]:e.c;return{p:al.map(w=>Esb.a3(f,p,w))}}const w=al[rf.w==='w0'?0:1];return{e,f,w,p:e.t==='L'?e.p.map(p=>Esb.a3(f,p,w)):Array.from({length:49},(_,i)=>Esb.a3(f,G.punto(e,i/48),w))}};
const isom=(c,f)=>{const m=p=>Esb.a2(f,Esb.a3(c.f,p,c.w)).map(red),e=c.e;if(e.t==='L')return{t:'L',p:e.p.map(m)};const n={t:e.t,c:m(e.c),r:e.r};if(e.t==='A'){const q=G.ends(e).map(m),med=m(G.punto(e,.5));n.a0=G.nz(G.ang(n.c,q[0]));n.a1=G.nz(G.ang(n.c,q[1]));if(!G.inArc(n,G.ang(n.c,med)))[n.a0,n.a1]=[n.a1,n.a0]}return n};
const cir3=(a,b,c)=>{const d=2*((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));if(Math.abs(d)<1e-9)return null;const p=(b[0]-a[0])**2+(b[1]-a[1])**2,q=(c[0]-a[0])**2+(c[1]-a[1])**2,x=((c[1]-a[1])*p-(b[1]-a[1])*q)/d,y=((b[0]-a[0])*q-(c[0]-a[0])*p)/d;return{c:[a[0]+x,a[1]+y],r:Math.hypot(x,y)}};
/* polilínea 2D → líneas, arcos y círculos */
const trocea=ps=>{ps=ps.filter((p,i)=>!i||G.dist(p,ps[i-1])>1e-4);const n=ps.length,o=[];if(n<2)return o;const cer=G.dist(ps[0],ps[n-1])<1e-3,l=i=>G.dist(ps[i],ps[i+1]),TOL=.012;let i=0;
  const arco=i=>{if(i+4>=n)return null;let j=i+2;const c0=cir3(ps[i+1],ps[i+2],ps[i+3]);if(!c0||c0.r>1e5)return null;const L=l(i+1),gi=G.uni(G.sub(ps[i+2],ps[i+1])),gj=G.uni(G.sub(ps[i+3],ps[i+2]));if(gi[0]*gj[0]+gi[1]*gj[1]<.9||Math.abs(l(i+2)-L)>L*.06&&i+4<n-1)return null;let k=i;while(k+1<n&&Math.abs(G.dist(ps[k+1],c0.c)-c0.r)<Math.max(TOL,c0.r*2e-4)&&l(k)<L*1.06&&(k===i||l(k)>L*.94||k-i>2))k++;j=k;if(G.dist(ps[i],c0.c)-c0.r>TOL||j-i<4)return null;const c=cir3(ps[i],ps[i+((j-i)/3|0)],ps[i+((j-i)*2/3|0)])||c0;return{j,c}};
  while(i<n-1){const a=arco(i);if(a){const s=G.area([ps[i],ps[i+1],ps[i+2],a.c.c])>0;if(cer&&i===0&&a.j===n-1)o.push({t:'C',...a.c});else{const u=G.nz(G.ang(a.c.c,ps[i])),v=G.nz(G.ang(a.c.c,ps[a.j]));o.push({t:'A',...a.c,a0:s?u:v,a1:s?v:u})}i=a.j;continue}
    let j=i+1;const u=G.uni(G.sub(ps[j],ps[i]));while(j+1<n){const w=G.sub(ps[j+1],ps[i]);if(Math.abs(w[0]*u[1]-w[1]*u[0])>.004||w[0]*u[0]+w[1]*u[1]<G.dist(ps[j],ps[i]))break;j++}o.push({t:'L',p:[ps[i],ps[j]]});i=j}
  return o};
/* un trozo de borde del 3D (puntos seguidos) → entidades del esbozo, con su origen si se reconoce */
const TR=.035;
Esb.trae=(pts,f,modo)=>{const o=[];const q2=pts.map(p=>Esb.a2(f,p));
  const b=[1/0,1/0,-1/0,-1/0];for(const p of q2){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])}if(b[2]-b[0]<.01&&b[3]-b[1]<.01)return o;
  let l=trocea(q2);if(!l.length)return o;
  for(const e of l){const m=e.t==='L'?e.p:[0,.25,.5,.75,1].map(t=>G.punto(e,t));let n=null;
    for(const op of ops()){if(op.tipo||op.off||op.eje||n)continue;const k=esb(op.esb);if(!k)continue;const g=Pieza.marco(op),al=Pieza.alturas(op,g),para=Math.abs(Math.abs(pun(g.W,f.W))-1)<1e-7;
      for(const w of['w0','w1']){const z=al[w==='w0'?0:1];if(!pts.every(p=>Math.abs(pun(mas(p,g.O,-1),g.W)-z)<.02))continue;
        for(const x of Esb.perfil(k)){if(x.la!=='cont'||n)continue;const c=curva({op:op.id,ent:x.id,w});if(!c)continue;
          if(para){const y=isom(c,f);if((y.t==='L')!==(e.t==='L')||!m.every(p=>G.dist(G.cerca(y,p),p)<TR))continue;n=modo==='ref'?{...y,rf:{op:op.id,ent:x.id,w}}:y.t==='L'?{t:'L',p:e.p.map(p=>G.cerca(y,p))}:e.t==='C'?y:{...e,c:y.c,r:y.r}}
          else if(pts.every(p=>{const r=Esb.a2(g,p);return G.dist(G.cerca(x,r),r)<TR})&&modo==='ref'&&e.t==='L'){const y=trocea(c.p.map(p=>Esb.a2(f,p)));if(y.length===1)n={...y[0],rf:{op:op.id,ent:x.id,w}}}}}
      if(!n&&modo==='ref'&&!para&&e.t==='L'){const a=pts.map(p=>Esb.a2(g,p));if(a.every(p=>G.dist(p,a[0])<.01))for(const x of Esb.perfil(k)){const i=x.t==='C'||x.la!=='cont'?-1:G.ends(x).findIndex(p=>G.dist(p,a[0])<.01);if(i>=0){const c=curva({op:op.id,pt:[x.id,i]});n={t:'L',p:c.p.map(p=>Esb.a2(f,p)),rf:{op:op.id,pt:[x.id,i]}};break}}}}
    n=n||e;if(n.p)n.p=n.p.map(p=>p.map(red));if(n.c){n.c=n.c.map(red);n.r=red(n.r)}n.la=modo==='ref'?'ref':'cont';if(!o.some(y=>igual(y,n)))o.push(n)}
  return o};
const igual=(a,b)=>a.t===b.t&&(a.t==='L'?[[0,1],[1,0]].some(([i,j])=>G.dist(a.p[0],b.p[i])<.002&&G.dist(a.p[1],b.p[j])<.002):G.dist(a.c,b.c)<.002&&Math.abs(a.r-b.r)<.002&&(a.t==='C'||Math.abs(G.nz(a.a0-b.a0+1)-1)<.002));
/* bordes de una cara plana del 3D: segmentos vivos que están en su plano, encadenados */
const cadenas=S=>{const cl=v=>v.map(n=>Math.round(n*500)).join(),m=new Map();S.forEach((s,i)=>s.forEach(p=>{const c=cl(p);m.has(c)?m.get(c).push(i):m.set(c,[i])}));const us=new Set(),o=[];
  const anda=(i,p)=>{const l=[];let c=i,q=p;for(;;){const s=S[c],n=cl(s[0])===cl(q)?s[1]:s[0];l.push(n);q=n;const k=(m.get(cl(q))||[]).filter(x=>!us.has(x));if((m.get(cl(q))||[]).length!==2||!k.length)return l;c=k[0];us.add(c)}};
  /* se empieza en una esquina para no partir un arco por la mitad */
  const giro=i=>S[i].some(p=>{const v=m.get(cl(p));if(v.length!==2)return true;const j=v.find(x=>x!==i);if(j===undefined)return true;const d=k=>uni(mas(S[k][1],S[k][0],-1)),z=lar(mas(S[i][1],S[i][0],-1))/lar(mas(S[j][1],S[j][0],-1));return Math.abs(pun(d(i),d(j)))<.94||z>1.5||z<.66});
  const or=[...S.keys()].sort((a,b)=>giro(b)-giro(a));for(const i of or){if(us.has(i))continue;us.add(i);const[a,b]=S[i],vivo=p=>{const v=m.get(cl(p));return v.length!==2||v.some(x=>x!==i&&giro(x))||v.every(x=>!giro(x))};const ini=vivo(a)?a:b,l=[ini,...anda(i,ini)];if(cl(l[0])!==cl(l[l.length-1])&&(m.get(cl(ini))||[]).length===2){const k=m.get(cl(ini)).find(x=>!us.has(x));if(k!==undefined){us.add(k);l.unshift(...anda(k,ini).reverse())}}o.push(l)}return o};
const segs=()=>{const l=V3.segs||[],o=[];for(let i=0;i<l.length;i+=6)o.push([l.slice(i,i+3),l.slice(i+3,i+6)]);return o};
Esb.bordes=q=>cadenas(segs().filter(s=>s.every(p=>Math.abs(pun(p,q.n)-q.d)<.01)));
const nuevas=(l,ya)=>l.filter(n=>!ya.some(e=>e.la===n.la&&'LCA'.includes(e.t)&&igual(e,n)));
/* ---- empezar y terminar ---- */
const capas=d=>{const b=capasBase();for(const k of['cont','eje','cota','aux'])d.capas[k]??=b[k];d.capas.ref??={n:'Referencias',col:'#c2570c',lt:'oculta',g:.18};for(const k of['cont','eje','cota','ref'])d.capas[k].off=d.capas[k].blq=false};
const ejes=()=>[{t:'L',p:[[-1e4,0],[1e4,0]],la:'ref',ax:'x',id:'ejX'},{t:'L',p:[[0,-1e4],[0,1e4]],la:'ref',ax:'y',id:'ejY'}];
let vista2=null,modoV=null;
Esb.activo=()=>!!(App.doc&&App.doc.edit);
Esb.abre=(k,nuevo)=>{const d=App.doc;if(d.edit)Esb.cierra();capas(d);vista2={...App.v};modoV=$('visores').className.slice(1);App.sel.clear();d.edit={esb:k.id,ents:d.ents,antes:JSON.parse(JSON.stringify(k.ents)),nuevo:!!nuevo,ver:d.hoja.ver};d.hoja.ver=false;k.ents.forEach(e=>{if(!e.id||e.id[0]==='r')e.id=nuevoId()});d.ents=JSON.parse(JSON.stringify(k.ents));App.capa='cont';App.reg=null;if(innerWidth>900)verModo('23');else verModo('2');guardarHist();Esb.encuadra()};
/* encuadre: el esbozo y la pieza proyectada, sin los ejes */
Esb.encuadra=()=>{const d=App.doc,l=[...d.ents.filter(e=>!e.ax).flatMap(e=>{const b=G.bbox(e);return[[b[0],b[1]],[b[2],b[3]]]}),...fondo().flat()].filter(p=>p.every(isFinite));let b=l.length?G.caja([...l,[0,0]]):[-60,-45,60,45];const w=Math.max(b[2]-b[0],10),q=Math.max(b[3]-b[1],10);App.v.z=Math.min(W/w,H/q)*.62;App.v.x=(b[0]+b[2])/2-W/2/App.v.z;App.v.y=(b[1]+b[3])/2-H/2/App.v.z;pinta()};
Esb.cierra=descarta=>{const d=App.doc,x=d.edit;if(!x)return null;const k=esb(x.esb);if(Cmd.g)Cmd.cancela();let sale=k;if(k){if(descarta){k.ents=x.antes;if(x.nuevo){P().esb=P().esb.filter(y=>y!==k);sale=null}}else{k.ents=d.ents.flatMap(e=>e.t==='B'?G.abre(e):[e]).map(e=>({...e,id:e.id&&!String(e.id).includes('#')?e.id:nuevoId()}));if(x.nuevo&&!k.ents.some(e=>e.la!=='ref')){P().esb=P().esb.filter(y=>y!==k);sale=null}}}
  d.ents=x.ents;d.hoja.ver=x.ver;delete d.edit;App.sel.clear();App.reg=null;if(vista2)App.v=vista2;else encuadra();if(modoV&&modoV!=='2')verModo(modoV);else verModo('23');vista2=null;guardarHist();return sale};
Esb.nuevo=(R,cara)=>{const p=P();let n=1;while(p.esb.some(x=>x.nom==='Esbozo '+n))n++;const k={id:nuevoId(),nom:'Esbozo '+n,pl:R,sem:[],ents:ejes()};const f=Esb.marco(R);if(cara)for(const c of Esb.bordes(Esb.plano(R)))k.ents.push(...nuevas(Esb.trae(c,f,'ref'),k.ents).map(e=>({...e,id:nuevoId()})));p.esb.push(k);Esb.abre(k,true);return k};
Esb.f=k=>{if(k.pl)return Esb.marco(k.pl);const o=ops().find(o=>o.esb===k.id);return o?Pieza.marco(o):{b:[0,0],O:[0,0,0],...Pieza.ejes([0,0,1])}};
const fEd=()=>{const k=App.doc.edit&&esb(App.doc.edit.esb);return k?Esb.f(k):null};
/* la pieza vista de frente al plano, en gris, detrás del dibujo */
let fo={};const fondo=()=>{const f=fEd();if(!f||!V3.segs||!V3.malla)return[];const c=JSON.stringify(f);if(fo.g!==V3.segs||fo.c!==c)fo={g:V3.segs,c,l:segs().map(s=>s.map(p=>Esb.a2(f,p))).filter(s=>G.dist(...s)>1e-3)};return fo.l};
Esb.fondo=(cx,aP)=>{cx.save();cx.setLineDash([]);cx.strokeStyle=tema.sua;cx.globalAlpha=.38;cx.lineWidth=1;cx.beginPath();for(const[a,b]of fondo()){cx.moveTo(...aP(a));cx.lineTo(...aP(b))}cx.stroke();cx.restore()};
/* ---- al cambiar algo: las referencias van a su sitio nuevo y el esbozo las sigue ---- */
const malos=new Map();Esb.malos=malos;
Esb.repasa=()=>{const d=App.doc;if(!d.pieza)return;malos.clear();if(d.edit){const k=esb(d.edit.esb);if(k&&k.pl)for(const e of ejes())if(!d.ents.some(x=>x.ax===e.ax))d.ents.unshift(e)}for(const[o,c]of Pieza.refs()){const R=o[c];if(R.op){const q=Esb.plano(R);if(q){R.n=q.n.map(red);R.d=red(q.d)}}}const ya=new Set(),sig=k=>{if(!k||ya.has(k.id))return;ya.add(k.id);const en=Esb.ents(k);if(!en.some(e=>e.rf))return;const f=Esb.f(k);let mv=false;const n=en.map(e=>{if(!e.rf)return e;const c=curva(e.rf);if(!c)return e;const para=c.f&&Math.abs(Math.abs(pun(c.f.W,f.W))-1)<1e-7,y=c.e&&para?isom(c,f):trocea(c.p.map(p=>Esb.a2(f,p)))[0];if(!y||y.t!==e.t)return e;const z={...e,...y};if(z.p)z.p=z.p.map(p=>p.map(red));if(z.c)z.c=z.c.map(red);if(igual(e,z)&&(e.t!=='L'||G.dist(e.p[0],z.p[0])<1e-6&&G.dist(e.p[1],z.p[1])<1e-6))return e;mv=true;return z});
    if(!mv)return;const r=Restr.sigue(n,en);if(!r){malos.set(k.id,'Una referencia ha cambiado y este esbozo no puede seguirla con sus cotas. Ábrelo y revísalo.');return}if(d.edit&&d.edit.esb===k.id)d.ents=r;else k.ents=r};
  for(const o of d.pieza.ops)if(!o.tipo)sig(esb(o.esb));for(const k of d.pieza.esb)sig(k)};
/* ---- órdenes ---- */
const ponPieza=()=>{const d=App.doc;if(!d.indep){Pieza.modo('indep');aviso('La pieza pasa a ir por su cuenta: el plano ya no la cambia.',6000);guardarHist()}};
const letras=()=>{const o={P:'Planta',A:'Alzado',L:'Perfil'};(P().pla||[]).slice(0,9).forEach((p,i)=>o[i+1]=p.nom);return o};
function*pidePlano(q,mas){if($('visores').className==='v2')verModo('23');Esb.ver=true;Esb.pinta3();try{const v=yield{q,p3:'plano',ops:{...letras(),...mas}};if(v.o&&{P:1,A:1,L:1}[v.o])return{R:{b:{P:'planta',A:'alzado',L:'perfil'}[v.o]}};if(v.o&&+v.o)return{R:{pl:P().pla[+v.o-1].id}};if(v.o)return{o:v.o};if(!v.h)return null;if(v.h.R)return{R:v.h.R};if(!v.h.plana){aviso('Esa superficie es curva. Hace falta una cara plana o un plano.');return yield*pidePlano(q,mas)}return{R:Esb.cara(v.h),cara:true,h:v.h}}finally{Esb.ver=false;Esb.pinta3()}}
Esb.pidePlano=pidePlano;
ORD.nuevoEsb={n:'Nuevo esbozo en un plano',a:'ne',i:'M3 17L9 7H21L15 17ZM11 14L14 10M6 21H18',*f(){ponPieza();if(App.doc.edit){aviso('Termina antes el esbozo que tienes abierto.');return}const v=yield*pidePlano('¿Dónde dibujas? Pincha en el 3D un plano o una cara plana');if(v&&v.R)Esb.tras=()=>Esb.nuevo(v.R,v.cara)}};
ORD.plano3={n:'Plano de referencia',a:'plr',i:'M3 15L9 5H21L15 15ZM6 20L9 15M15 20H6',*f(){ponPieza();const t=yield{q:'¿Qué plano creas?',ops:{P:'Paralelo a otro',G:'Girado en una arista',M:'Medio entre dos',T:'Por tres puntos'},def:'P'},p=P(),pla=p.pla||(p.pla=[]);let n=1;while(pla.some(x=>x.nom==='Plano '+n))n++;const x={id:nuevoId(),nom:'Plano '+n};
  if(t.o==='T'){if($('visores').className==='v2')verModo('23');const q=[];for(const c of['Primer','Segundo','Tercer']){const h=(yield{q:c+' punto',p3:'punto'}).h;if(!h)return;q.push(h.p)}const w=cruz(mas(q[1],q[0],-1),mas(q[2],q[0],-1));if(lar(w)<1e-6)return aviso('Esos tres puntos están en línea.');const m=uni(w).map(red);Object.assign(x,{k:'fijo',n:m,d:red(pun(m,q[0]))})}
  else{const a=yield*pidePlano(t.o==='M'?'Primera cara o plano':'¿De qué plano o cara parte?');if(!a||!a.R)return;x.de=a.R;
    if(t.o==='P'){x.k='par';const v=(yield{q:'Distancia (con signo menos, hacia el otro lado)',num:true,def:mem.pla||20}).n;if(v===undefined)return;x.d=v;mem.pla=v}
    else if(t.o==='M'){const b=yield*pidePlano('Segunda cara o plano');if(!b||!b.R)return;if(Math.abs(Math.abs(pun(Esb.plano(a.R).n,Esb.plano(b.R).n))-1)>1e-6)return aviso('Las dos caras tienen que ser paralelas.');x.k='med';x.a=b.R}
    else{if(!V3.malla)return aviso('Hace falta una pieza con una arista sobre la que girar.');const h=(yield{q:'Pincha la arista sobre la que gira',p3:'arista'}).h;if(!h)return;if(!h.cad)return aviso('Acércate más a una arista recta.');const q=[h.cad[0],h.cad[h.cad.length-1]],pl=Esb.plano(a.R);if(Esb.trae(h.cad,{b:[0,0],O:q[0],...Pieza.ejes(pl.n)},'x').some(e=>e.t!=='L'))return aviso('La arista tiene que ser recta.');const g=(yield{q:'Ángulo en grados',num:true,def:45}).n;if(!isFinite(g))return;Object.assign(x,{k:'ang',eje:q.map(p=>p.map(red)),g})}}
  pla.push(x);p.ver=true;aviso(`«${x.nom}» creado. Ya puedes dibujar en él.`)}};
const soloEsb=()=>{if(App.doc.edit)return true;aviso('Esto es para dibujar un esbozo de la pieza. Empieza con «Nuevo esbozo».');return false};
ORD.borde={n:'Tomar bordes del 3D',a:'bo',i:'M4 16L10 20V11L4 7ZM10 11L16 7M14 15H21M18 12L21 15L18 18',*f(){if(!soloEsb())return;if(!V3.malla)return aviso('Aún no hay pieza de la que tomar bordes.');if($('visores').className==='v2')verModo('23');let m=mem.bor||'ref',n=0;
  for(;;){const r=m==='ref',v=yield{q:`Pincha un borde en el 3D para usarlo como ${r?'referencia':'contorno'}`,p3:'arista',ops:{C:r?'Cambiar a contorno':'Cambiar a referencia',T:'Toda una cara'},fin:'Terminar'};if(v.o==='C'){m=mem.bor=r?'cont':'ref';continue}let l=null;const f=fEd();
    if(v.o==='T'){const h=(yield{q:'Pincha la cara',p3:'cara'}).h;if(!h)continue;if(!h.plana){aviso('Esa superficie es curva: toma sus bordes uno a uno.');continue}l=Esb.bordes({n:h.n,d:pun(h.n,h.o)})}
    else if(!v.h){if(n)guardarHist();return}else if(!v.h.cad){aviso('Acércate más a un borde.');continue}else l=[v.h.cad];
    const e=nuevas(l.flatMap(c=>Esb.trae(c,f,m)),App.doc.ents);if(!e.length){aviso(l.length?'Ese borde ya lo tienes, o desde este plano se ve como un punto.':'Esa cara no tiene bordes.');continue}mete(...e);n+=e.length;App.rev++;App.reg=null;guardarHist()}}};
/* cota eligiendo objetos, como en Pro/E: uno (largo, diámetro, radio) o dos (distancia o ángulo) */
const hace=(a,b,q)=>{const D=(k,...p)=>({t:'D',k,p,la:cotaCap()}),u=e=>G.uni(G.sub(e.p[1],e.p[0])),pie=(e,p)=>{const v=u(e),w=G.sub(p,e.p[0]);return G.add(e.p[0],v,w[0]*v[0]+w[1]*v[1])};
  const pt=x=>x.pt||(x.e.t!=='L'?x.e.c:null);if(!b){if(a.pt)return null;const e=a.e;if(e.t==='C'||e.t==='A')return D(e.t==='C'?'dia':'rad',[...e.c],G.pol(e.c,e.r,G.ang(e.c,q)),q);if(e.ax)return null;const v=u(e);return D(Math.abs(v[1])<1e-6?'h':Math.abs(v[0])<1e-6?'v':'ali',...e.p.map(p=>[...p]),q)}
  const p=pt(a),r=pt(b);if(p&&r){if(G.dist(p,r)<1e-6)return null;const c=[(p[0]+r[0])/2,(p[1]+r[1])/2],x0=Math.min(p[0],r[0]),x1=Math.max(p[0],r[0]),y0=Math.min(p[1],r[1]),y1=Math.max(p[1],r[1]),fx=q[0]<x0||q[0]>x1,fy=q[1]<y0||q[1]>y1;let k=x1-x0<1e-6?'v':y1-y0<1e-6?'h':fy&&!fx?'h':fx&&!fy?'v':'ali';return D(k,[...p],[...r],q)}
  const perp=(l,p)=>{const f=pie(l,p),v=u(l);if(G.dist(f,p)<1e-6)return null;return D(Math.abs(v[0])<1e-6?'h':Math.abs(v[1])<1e-6?'v':'ali',[...p],f,q)};
  if(p||r)return perp(p?b.e:a.e,p||r);
  const A=a.e,B=b.e,v=u(A),w=u(B);if(Math.abs(v[0]*w[1]-v[1]*w[0])<1e-6){const l=A.ax?[A,B]:[B,A];return perp(l[0],l[1].p[0])}
  const X=G.inter(A,B,true,true)[0];if(!X)return null;const s=(e,z)=>G.add(X,z,((q[0]-X[0])*z[0]+(q[1]-X[1])*z[1]>=0?1:-1)*Math.max(...e.p.map(p=>Math.min(60,G.dist(p,X))),1));
  /* el cuadrante del ángulo es el que tiene el ratón */
  const dq=G.sub(q,X),det=v[0]*w[1]-v[1]*w[0],al=(dq[0]*w[1]-dq[1]*w[0])/det,be=(v[0]*dq[1]-v[1]*dq[0])/det,m=e=>Math.max(1,...e.p.map(p=>Math.min(60,G.dist(p,X))));return D('ang',X,G.add(X,v,(al<0?-1:1)*m(A)),G.add(X,w,(be<0?-1:1)*m(B)),q)};
const caza=m=>{const t=10/App.v.z;let b=null;const ve=(p,w)=>{const d=G.dist(p,m);if(d<t*w&&(!b||d<b.d))b={pt:p.map(v=>v),d}};for(const e of visibles())if('LCA'.includes(e.t)){if(e.t==='L'){if(!e.ax)e.p.forEach(p=>ve(p,.8))}else{ve(e.c,.9);if(e.t==='A')G.ends(e).forEach(p=>ve(p,.8))}}if(Esb.activo())ve([0,0],.8);if(b)return b;for(const e of visibles())if('LCA'.includes(e.t)){const d=G.dist(G.cerca(e,m),m)+(e.ax?t*.55:e.la==='ref'?t*.3:0);if(d<t&&(!b||d<b.d-1e-9))b={e,d}}return b};
const marca=x=>!x?[]:x.e?[x.e]:[G.C(x.pt,5/App.v.z)];
ORD.acota={n:'Acotar objetos',a:'ct',i:'M4 4V20M20 4V20M4 9H20M7 6L4 9L7 12M17 6L20 9L17 12M9 17H15',*f(){for(;;){const a=yield{q:'Pincha lo que quieres acotar: línea, círculo, arco, punto o referencia',zona:true,fin:'Terminar',prev:()=>marca(caza(aM(...App.raton)))};if(!a.p)return;const x=caza(a.p);if(!x){aviso('Ahí no hay nada que acotar.');continue}
  const rc=e=>{const u=G.uni(G.sub(e.p[1],e.p[0]));return Math.abs(u[0])<1e-6||Math.abs(u[1])<1e-6},otro=m=>{const y=caza(m);if(y&&y.e&&x.e&&y.e.t==='L'&&x.e.t==='L'&&rc(y.e)&&rc(x.e)){const u=G.sub(x.e.p[1],x.e.p[0]),v=G.sub(y.e.p[1],y.e.p[0]);if(Math.abs(u[0]*v[0]+u[1]*v[1])<1e-6*Math.hypot(...u)*Math.hypot(...v))return null}return y&&!(y.e&&x.e&&y.e.id===x.e.id)&&!(y.pt&&x.pt&&G.dist(y.pt,x.pt)<1e-6)&&!(y.pt&&x.e&&x.e.t==='L'&&!x.e.ax&&x.e.p.some(p=>G.dist(p,y.pt)<1e-6))?y:null};
  const b=yield{q:'Pincha el otro objeto, o un sitio libre para dejar la medida',zona:true,prev:()=>{const m=aM(...App.raton),y=otro(m);if(y)return[...marca(x),...marca(y),hace(x,y,G.add(m,[0,14/App.v.z]))].filter(Boolean);const d=hace(x,null,m);return[...marca(x),...(d?[d]:[])]}};if(!b.p)return;const y=otro(b.p);let d=null;
  if(y){const pr=m=>{const z=hace(x,y,m);return z?[z]:[]};if(!hace(x,y,b.p)){aviso('Entre esos dos no hay distancia que medir.');continue}const c=yield{q:'Dónde va la medida',pt:true,prev:pr,cota:m=>hace(x,y,m)};if(!c.p)return;d=hace(x,y,c.p)}else d=hace(x,null,b.p);
  if(!d){aviso('Falta el otro objeto: pincha otra línea, punto o círculo.');continue}mete(d);const id=d.id;App.rev++;guardarHist();
  if(Esb.activo()){const v=Restr.valor(d),n=(yield{q:'Medida',num:true,def:+v.toFixed(4)}).n;if(n!==undefined&&Math.abs(n-v)>1e-4)cambiaCota(id,String(n))}}}};
for(const k of['nuevoEsb','plano3','borde','acota']){ALIAS[k]=k;ALIAS[ORD[k].a]=k}
{const v=Object.entries(ORD),de={valor:['acota'],extruir:[]},s=['acota'];for(const[k]of v)delete ORD[k];for(const[k,o]of v){if(s.includes(k)||['nuevoEsb','plano3','borde'].includes(k))continue;if(k==='extruir')for(const x of['nuevoEsb','plano3','borde'])ORD[x]=v.find(q=>q[0]===x)[1];if(k==='cota')ORD.acota=v.find(q=>q[0]==='acota')[1];ORD[k]=o}}
/* ---- barra del esbozo ---- */
const ban=h('div',{id:'esbB',hidden:true});$('w2').append(ban);let est=null;
Esb.sueltos=()=>est&&est.rev===App.rev?est.sueltos:null;
const MAXE=260;
Esb.barra=()=>{const d=App.doc,x=d.edit,k=x&&esb(x.esb);ban.hidden=!k;document.body.classList.toggle('enEsb',!!k);if(!k){est=null;return}
  const gs=d.ents.filter(e=>'LCA'.includes(e.t)&&e.la!=='ref'&&e.la!=='aux');est={rev:App.rev,sueltos:new Set(),faltan:-1};if(gs.length&&gs.length<MAXE)try{const r=Restr.estado(d.ents);est={rev:App.rev,...r}}catch(e){console.error(e)}
  const c=Pieza.caras(k).length,t=!gs.length?'Vacío':est.faltan<0?'':est.faltan===0?'Totalmente acotado':`${est.faltan===1?'Falta 1 cota':`Faltan ${est.faltan} cotas`}`,y=(s,f,o={})=>h('button',{className:'bt',onclick:f,...o},s),sig=q=>()=>{const r=Esb.cierra();if(!r)return aviso('El esbozo estaba vacío.');mem.esb=r.id;Cmd.lanza(q)};
  ban.replaceChildren(h('div',{},h('strong',{},k.nom),h('small',{},` en ${k.pl?Esb.nombre(k.pl):'su plano'}`),h('small',{className:est.faltan===0?'ok':''},t&&' · '+t),gs.length&&!c?h('small',{},' · sin contorno cerrado'):null),
    h('div',{},y('Acotar',()=>Cmd.lanza('acota')),y('Tomar bordes',()=>Cmd.lanza('borde'),{title:'Usar bordes de la pieza como referencia o como contorno'}),...(x.nuevo||!ops().some(o=>o.esb===k.id)?[y('Extruir',sig('extruir'),{className:'bt pr',disabled:!c}),y('Revolucionar',sig('revolucionar'),{className:'bt pr',disabled:!c})]:[]),y('Terminar',()=>{Esb.cierra()},{className:'bt'+(x.nuevo?'':' pr')}),y('Descartar',()=>{Esb.cierra(true)},{title:'Dejarlo como estaba'})));Esb.pinta3()};
/* ---- planos y esbozos en el 3D ---- */
Esb.ver=false;
Esb.lista=()=>{const l=Object.keys(BASE).map(b=>({R:{b},nom:NOM[b],base:true}));return[...l,...(P().pla||[]).map(p=>({R:{pl:p.id},nom:p.nom}))]};
Esb.enVista=()=>{const d=App.doc;if(!d||!d.indep||!d.pieza)return[];const p=d.pieza;if(Esb.ver||p.ver||(!p.ops.length&&!d.edit))return Esb.lista();if(d.edit){const k=esb(d.edit.esb);return k&&k.pl?[{R:k.pl,nom:''}]:[]}return[]};
/* líneas de los esbozos que se ven en 3D: el abierto y los que aún no se han usado */
Esb.lineas3=()=>{const d=App.doc;if(!d||!d.indep||!d.pieza)return[];const o=[];for(const k of d.pieza.esb){const ab=d.edit&&d.edit.esb===k.id;if(!ab&&(!k.pl||d.pieza.ops.some(x=>x.esb===k.id)))continue;const f=Esb.f(k);for(const e of Esb.perfil(k)){if(!'LCA'.includes(e.t))continue;const n=e.t==='L'?1:48;for(let i=0;i<n;i++)o.push(Esb.a3(f,G.punto(e,i/n)),Esb.a3(f,G.punto(e,(i+1)/n)))}}return o};
Esb.pinta3=()=>{if(window.V3&&V3.planos)V3.planos(Esb.enVista().map(x=>({...x,f:Esb.marco(x.R)})),Esb.lineas3())};
}
