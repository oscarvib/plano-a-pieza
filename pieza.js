/* Pieza independiente del plano: guarda copia de los esbozos y de su sitio en el espacio, así que dibujar en 2D no la cambia.
   doc.pieza={esb:[{id,nom,ents,sem}], ops:[{id,nom,esb,modo,w0,w1 | eje,grados, b,O,U,V,W,gir}  |  {id,tipo:'plano',doc}], org:{plano→marco usado}} */
const Pieza={};
{
const CAP={cont:{n:'Contorno',con:true,lt:'cont'},eje:{n:'Ejes',lt:'eje'}},LET={planta:'P',alzado:'A',perfil:'L'},NOM={planta:'planta',alzado:'alzado',perfil:'perfil',cara:'cara'};
const cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],suma=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),red=v=>+v.toFixed(6);
const P=()=>App.doc.pieza||(App.doc.pieza={esb:[],ops:[],org:{}});
Pieza.datos=P;
/* ejes del esbozo sobre un plano de normal W: arriba es +Z, o +Y si el plano es horizontal */
Pieza.ejes=W=>{W=W.map(v=>Math.abs(v)<1e-6?0:v);let a=Math.abs(W[2])>.999?[0,1,0]:[0,0,1];const k=a[0]*W[0]+a[1]*W[1]+a[2]*W[2];a=suma(a,W,-k);const l=Math.hypot(...a),V=a.map(v=>v/l);return{U:cruz(V,W),V,W}};
const BASE={planta:[0,0,1],alzado:[0,-1,0],perfil:[-1,0,0]};
const marco=o=>{const k=P().esb.find(k=>k.id===o.esb);if(k&&k.pl)return Esb.marco(k.pl);if(o.R){const q=Esb.plano(o.R),d=q&&q.d-q.n.reduce((s,v,i)=>s+v*o.O[i],0);if(q&&Math.abs(d)>1e-9)o={...o,O:suma(o.O,q.n,d)}}const g=(o.gir||0)*Math.PI/180,c=Math.cos(g),s=Math.sin(g);return{b:o.b,O:o.O,U:o.U.map((u,i)=>u*c+o.V[i]*s),V:o.V.map((v,i)=>v*c-o.U[i]*s),W:o.W}};
Pieza.marco=marco;
/* desde y hasta dónde llega una extrusión: a una medida, repartida a los dos lados, por todo o hasta una cara */
const tope=new Map();
Pieza.alturas=(o,f=marco(o))=>{if(o.fin==='sim')return[-o.h/2,o.h/2];if(o.fin==='todo')return tope.get(o.id)||[-1e3,1e3];if(o.fin==='cara'){const q=Esb.plano(o.ha),z=q&&q.n.reduce((s,v,i)=>s+v*f.W[i],0);if(q&&Math.abs(z)>.999)return[o.w0||0,+((q.d-q.n.reduce((s,v,i)=>s+v*f.O[i],0))/z).toFixed(9)]}return[o.w0,o.w1]};
/* eje de una revolución: la línea de eje del esbozo, o un eje del plano */
const ejeDe=(o,k)=>{if(!o.ejq)return o.eje;const l=k&&Esb.ents(k).find(e=>e.la==='eje'&&e.t==='L');return o.ejq==='E'&&l?l.p:o.ejq==='H'?[[0,0],[10,0]]:o.ejq==='V'?[[0,0],[0,10]]:o.eje};
/* regiones del esbozo, recalculadas de sus propias líneas (curvas exactas para el STEP) */
const mem3=new Map();
Pieza.caras=k=>{if(k.pl){const en=Esb.ents(k).filter(e=>e.la==='cont'),cl=JSON.stringify(en);let m=mem3.get(k.id);if(!m||m.cl!==cl){const r=G.regiones(S.abre({ents:en,capas:CAP,bloques:App.doc.bloques}).ents.filter(e=>'LCA'.includes(e.t))),im=c=>{let n=0;for(let p=c;p;p=p.padre)n++;return n%2};m={cl,caras:r.caras.filter(im)};mem3.set(k.id,m)}return m.caras}k=k.ents===Esb.ents(k)?k:{...k,ents:Esb.ents(k)};const cl=JSON.stringify([k.ents,k.sem]);let m=mem3.get(k.id);if(!m||m.cl!==cl){const r=G.regiones(k.ents.filter(e=>e.la==='cont'));m={cl,caras:[...new Set(k.sem.map(s=>G.caraEn(r,s)).filter(Boolean))]};mem3.set(k.id,m)}return m.caras};
const caja=l=>l.map(c=>c.bb).reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]);
const toca2=(a,b,t=.01)=>a[0]<=b[2]+t&&b[0]<=a[2]+t&&a[1]<=b[3]+t&&b[1]<=a[3]+t,dentro=(a,b,t=.05)=>a[0]>=b[0]-t&&a[1]>=b[1]-t&&a[2]<=b[2]+t&&a[3]<=b[3]+t;
Pieza.base=()=>P().ops.find(o=>o.tipo==='plano');
/* lista de operaciones para construir el sólido */
Pieza.res=()=>{const d=App.doc,lista=[],avisos=[],r={avisos,lista,partes:new Map()};
  const ed=d.edit&&P().ops.findIndex(o=>o.esb===d.edit.esb),hasta=ed>=0&&d.edit?ed:1/0;r.atras=hasta<1/0;tope.clear();const cj=[];let nn=-1;
  for(const o of P().ops){if(++nn>=hasta)break;let l=[];
    if(o.tipo==='plano'){const q=V3.ops(o.doc,G.regiones(S.contorno(o.doc)));if(q.error){avisos.push(q.error);continue}r.M=q.M;for(const x of q.lista)if(x.caras&&x.caras.length&&!x.eje&&x.w0!==undefined){const b=G.caja(x.caras.flatMap(c=>c.outer||[])),f=x.f||{b:[0,0],O:[0,0,0],U:[1,0,0],V:[0,1,0],W:[0,0,1]};for(const p of[[b[0],b[1]],[b[2],b[3]]])for(const w of[x.w0,x.w1])cj.push(Esb.a3(f,p,isFinite(w)?w:0))}if(V3.caja&&V3.caja())cj.push(...V3.caja());if(q.acu)r.acu=[...(r.acu||[]),...q.acu];r.partes.set(o.id,q);l=q.lista}
    else{const k=P().esb.find(x=>x.id===o.esb),caras=k?Pieza.caras(k):[],f=marco(o),dl={ents:k?Esb.perfil(k):[],capas:CAP};if(o.fin==='todo'){const v=cj.map(p=>suma(p,f.O,-1).reduce((s,x,i)=>s+x*f.W[i],0)),a=Math.min(0,...v)-1,b=Math.max(0,...v)+1,R=k&&k.pl,ca=R&&!R.b&&!R.pl;tope.set(o.id,ca?o.modo==='resta'?[a,0]:[0,b]:[a,b])}const[w0,w1]=Pieza.alturas(o,f),eje=ejeDe(o,k),u={...o,caras,f,perdida:!caras.length,...(eje?{eje}:{w0,w1})};
      if(!o.off&&caras.length&&o.modo!=='resta'){const b=caja(caras);if(eje){const q=G.L(...eje),R=Math.max(...[[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]]].map(p=>G.dist(p,G.punto(q,G.par(q,p)))));for(const p of[[b[0],b[1]],[b[2],b[3]]]){const c=Esb.a3(f,p);cj.push(c.map(v=>v-R),c.map(v=>v+R))}}else for(const x of[b[0],b[2]])for(const y of[b[1],b[3]])for(const w of[w0,w1])cj.push(Esb.a3(f,[x,y],w))}
      const t=Taladro.aplica(dl,[u]),q=Rosca.ops(dl,t.ops,null,t.mapa);l=[...t.ops,...q.ops.map(x=>x.rosca&&!x.rosca.c?{...x,f}:x)].map(x=>x===u||x.id===o.id?x:{...x,id:o.id+'/'+x.id});r.partes.set(o.id,l)}
    lista.push(...(o.off?l.map(x=>({...x,off:true})):l))}
  return r};

/* ---- del plano a la pieza ---- */
const copiaEnts=bb=>{const o=[],d=App.doc;for(const e of S.abre(d).ents){const c=d.capas[e.la];if(!c||!'LCA'.includes(e.t)||!(c.con||(c.lt==='eje'&&e.t==='L'))||!toca2(G.bbox(e),bb))continue;const n=G.clone(e);delete n.lg;n.la=c.con?'cont':'eje';o.push(n)}return o};
const igualito=(a,b)=>{const s=k=>JSON.stringify([k.ents.map(({id,...e})=>e),k.sem]);return s(a)===s(b)};
Pieza.esbozo=caras=>{const p=P(),k={id:nuevoId(),ents:copiaEnts(caja(caras)),sem:caras.map(c=>G.semilla(c).map(red))},ya=p.esb.find(x=>igualito(x,k));if(ya)return ya;let n=1;while(p.esb.some(x=>x.nom==='Esbozo '+n))n++;k.nom='Esbozo '+n;p.esb.push(k);return k};
function*pide(q){if($('visores').className==='v3')verModo('23');const r=yield*regionesPide(q);return r}
/* sitio que le toca al esbozo: el de su vista si pertenece a la pieza del plano, el mismo que otro esbozo de esa zona, o el origen */
const vistaDe=(M,bb)=>M&&S.ROL.find(k=>M[k]&&dentro(bb,M[k].b));
const deBase=()=>{const r=App.resS;return r&&App.doc.indep?r.M:null},delPlano=()=>App.res3&&!App.res3.error?App.res3.M:null;
function sitio(pl,bb,eje){const p=P(),org=p.org||(p.org={}),x=(M)=>{const f=M&&M[pl];if(!f||!dentro(bb,f.b))return null;return{b:f.b.slice(0,2),O:eje?suma(f.O,f.W,f.wm/2):[...f.O],U:f.U,V:f.V,W:f.W,wm:f.wm}};
  let s=x(deBase());if(s)return s;
  const g=org[pl];if(g&&!eje){const m=.1*Math.max(g.bb[2]-g.bb[0],g.bb[3]-g.bb[1]);if(toca2(bb,g.bb,m)){g.bb=[Math.min(g.bb[0],bb[0]),Math.min(g.bb[1],bb[1]),Math.max(g.bb[2],bb[2]),Math.max(g.bb[3],bb[3])];return{b:g.b,O:g.O,U:g.U,V:g.V,W:g.W}}}
  s=x(delPlano());if(!s){let b=[bb[0],bb[1]];if(eje)b=G.punto(G.L(...eje),G.par(G.L(...eje),b));s={b,O:[0,0,0],...Pieza.ejes(BASE[pl])}}
  if(!eje)org[pl]=JSON.parse(JSON.stringify({b:s.b,O:s.O,U:s.U,V:s.V,W:s.W,bb}));return s}
function*plano(k,eje){const bb=caja(Pieza.caras(k)),v0=vistaDe(deBase(),bb)||vistaDe(delPlano(),bb)||(eje?'alzado':mem.pl||'planta');
  const v=yield{q:'¿Dónde va el esbozo?',ops:{P:'Planta',A:'Alzado',L:'Perfil',...(V3.malla?{C:'Sobre una cara del 3D'}:{})},def:LET[v0]};
  if(v.o==='C'){if($('visores').className==='v2')verModo('23');for(;;){const h=(yield{q:'Pincha en el 3D la cara, en el sitio donde va el centro del esbozo',p3:'cara'}).h;if(!h)return null;if(!h.n){aviso('Ahí hace falta una cara: pínchala en el 3D.');continue}if(!h.plana){aviso('Esa superficie es curva. El esbozo necesita una cara plana.');continue}return{pl:'cara',R:Esb.cara(h),b:eje?G.punto(G.L(...eje),.5):[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2],O:h.p.map(red),...Pieza.ejes(h.n)}}}
  const pl=Object.keys(LET).find(x=>LET[x]===v.o);if(!pl)return null;mem.pl=pl;return{pl,...sitio(pl,bb,eje)}}
function*modo(){if(!V3.malla)return'union';const v=yield{q:'¿Qué hago con la pieza?',ops:{A:'Añadir',Q:'Quitar',C:'Dejar lo común'},def:'A'};return{A:'union',Q:'resta',C:'comun'}[v.o]||'union'}
const pon=o=>{const{wm,...x}=o;P().ops.push({id:nuevoId(),gir:0,...x});if($('visores').className==='v2')verModo('23')};
const toma=id=>P().esb.find(k=>k.id===id);
const elegido=()=>{const k=mem.esb&&toma(mem.esb);mem.esb=null;return k};
/* ---- con un esbozo dibujado en su plano ---- */
const suelto=()=>[...P().esb].reverse().find(k=>k.pl&&!P().ops.some(o=>o.esb===k.id)&&Pieza.caras(k).length);
const antes=function*(cual){let k=elegido();if(App.doc.edit){Esb.tras=()=>{const r=Esb.cierra();if(!r)return aviso('El esbozo estaba vacío.');mem.esb=r.id;Cmd.lanza(cual)};return 0}k=k||suelto();if(!k&&!regs().caras.length){aviso('Primero dibuja un esbozo: elige su plano.');Esb.tras=()=>Cmd.lanza('nuevoEsb');return 0}return k};
const hacia=f=>{const v=V3.malla&&V3.malla.v;if(!v)return 1;let s=0;for(let i=0;i<v.length;i+=3)s+=(v[i]-f.O[0])*f.W[0]+(v[i+1]-f.O[1])*f.W[1]+(v[i+2]-f.O[2])*f.W[2];return s<0?-1:1};
const extruyePl=function*(k){if(!Pieza.caras(k).length)return aviso(`«${k.nom}» no tiene ningún contorno cerrado. Ábrelo y revísalo.`);const f=Esb.marco(k.pl),m=yield*modo();let sg=m==='union'?1:hacia(f),fin=null,ha=null,w0=0,w1=0,H=0;
  const ve=(a,b)=>V3.guia(lineas({esb:k.id,w0:a,w1:b}));
  for(;;){ve(fin==='sim'?-mem.h/2:0,fin==='sim'?mem.h/2:sg*mem.h);const v=yield{q:fin==='sim'?'Espesor total, mitad a cada lado':m==='union'?'Altura de la extrusión':'Profundidad',num:true,def:mem.h,ops:{I:'Al otro lado',...(fin==='sim'?{}:{S:'A los dos lados'}),...(m==='union'?{}:{T:'Por todo'}),...(V3.malla?{C:'Hasta una cara o plano'}:{})}};
    if(v.o==='I'){sg=-sg;fin=null;continue}if(v.o==='S'){fin='sim';continue}if(v.o==='T'){fin='todo';break}
    if(v.o==='C'){const a=yield*Esb.pidePlano('¿Hasta qué cara o plano?');if(!a||!a.R)return;const q=Esb.plano(a.R),z=q.n.reduce((s,x,i)=>s+x*f.W[i],0);if(Math.abs(z)<.999){aviso('Tiene que ser paralela al plano del esbozo.');continue}fin='cara';ha=a.R;w1=(q.d-q.n.reduce((s,x,i)=>s+x*f.O[i],0))/z;if(Math.abs(w1)<1e-6){aviso('Esa cara está en el mismo plano que el esbozo.');fin=null;continue}break}
    if(!v.n)return;H=Math.abs(v.n);mem.h=H;if(v.n<0)sg=-sg;if(!fin)w1=sg*H;break}
  P().ops.push({id:nuevoId(),nom:m==='resta'?'Vaciado':m==='comun'?'Común':'Extrusión',esb:k.id,modo:m,w0,w1,...(fin?{fin}:{}),...(fin==='sim'?{h:H}:{}),...(ha?{ha}:{})});if($('visores').className==='v2')verModo('23')};
const revolucionaPl=function*(k){if(!Pieza.caras(k).length)return aviso(`«${k.nom}» no tiene ningún contorno cerrado. Ábrelo y revísalo.`);const l=k.ents.some(e=>e.la==='eje'&&e.t==='L');V3.guia(lineas({esb:k.id,w0:0,w1:0}));
  const v=yield{q:'¿Alrededor de qué eje?',ops:{...(l?{E:'Su línea de eje'}:{}),V:'Eje vertical del plano',H:'Eje horizontal del plano'},def:l?'E':'V'};if(!v.o)return;const eje=ejeDe({ejq:v.o},k),d=G.sub(eje[1],eje[0]),s=Pieza.caras(k).flatMap(c=>c.outer).map(p=>(d[0]*(p[1]-eje[0][1])-d[1]*(p[0]-eje[0][0]))/Math.hypot(...d));
  if(Math.min(...s)<-.01&&Math.max(...s)>.01)return aviso('El contorno cruza el eje. Tiene que quedar entero a un lado.');const m=yield*modo();V3.guia(lineas({esb:k.id,w0:0,w1:0}));const g=(yield{q:'Ángulo en grados',num:true,def:360}).n;if(!(g>0))return;
  P().ops.push({id:nuevoId(),nom:'Revolución',esb:k.id,modo:m,ejq:v.o,eje,grados:Math.min(360,g)});if($('visores').className==='v2')verModo('23')};
Pieza.extruir=function*(){let k=yield*antes('extruir');if(k===0)return;if(k&&k.pl)return yield*extruyePl(k);if(!k){const r=yield*pide('Pincha dentro de las regiones del esbozo, o encierra varias con una ventana');if(!r.length)return;App.resal=r;k=Pieza.esbozo(r)}
  const s=yield*plano(k);if(!s)return;const m=yield*modo();let w0=0,w1;
  if(s.pl==='cara'){const h=(yield{q:m==='union'?'Altura desde la cara':'Profundidad desde la cara',num:true,def:mem.h}).n;if(!h)return;mem.h=Math.abs(h);w1=m==='union'?h:-h}
  else{w0=(yield{q:'Desde qué altura',num:true,def:0}).n;w1=(yield{q:'Hasta qué altura',num:true,def:m!=='union'&&s.wm?+s.wm.toFixed(3):mem.h}).n;if(w0===w1)return;mem.h=Math.abs(w1-w0)}
  pon({nom:(m==='resta'?'Vaciado ':'Extrusión ')+G.num(Math.abs(w1-w0)),esb:k.id,modo:m,w0,w1,...s})};
Pieza.revolucionar=function*(){let k=yield*antes('revolucionar'),eje;if(k===0)return;if(k&&k.pl)return yield*revolucionaPl(k);
  if(k){const bb=caja(Pieza.caras(k)),l=k.ents.find(e=>e.la==='eje'),v=yield{q:'¿Alrededor de qué eje?',ops:{...(l?{E:'Su línea de eje'}:{}),I:'Lado izquierdo',D:'Lado derecho',A:'Abajo',R:'Arriba'},def:l?'E':'I'};
    eje={E:l&&l.p,I:[[bb[0],bb[1]],[bb[0],bb[3]]],D:[[bb[2],bb[1]],[bb[2],bb[3]]],A:[[bb[0],bb[1]],[bb[2],bb[1]]],R:[[bb[0],bb[3]],[bb[2],bb[3]]]}[v.o];if(!eje)return}
  else{if($('visores').className==='v3')verModo('23');const e=yield{q:'Designa la línea de eje',ent:'L'};if(!e.e)return;eje=e.e.p.map(p=>[...p]);const r=yield*regionesEje(eje);if(!r.length)return aviso('El eje no toca ningún contorno cerrado.');App.resal=r;k=Pieza.esbozo(r)}
  const s=yield*plano(k,eje);if(!s)return;const m=yield*modo(),g=(yield{q:'Ángulo en grados',num:true,def:360}).n;if(!(g>0))return;
  pon({nom:`Revolución ${G.num(g)}°`,esb:k.id,modo:m,eje,grados:g,...s})};
/* agujero directo sobre una cara del 3D, liso o roscado, sin pasar por el plano */
Pieza.agujero=function*(){if(!V3.malla)return aviso('Primero hace falta una pieza: usa Extruir o Revolucionar.');if($('visores').className==='v2')verModo('23');
  const D=(yield{q:'Diámetro del agujero',num:true,def:mem.D||10}).n;if(!(D>0))return;const pf=(yield{q:'Profundidad del agujero, sin la punta',num:true,def:'pasante'}).n;if(pf!==undefined&&!(pf>0))return aviso('La profundidad tiene que ser mayor que 0.');
  let ros=null;const m=yield{q:'Métrica de la rosca, mayor que el agujero',num:true,def:'sin rosca'};if(m.n!==undefined){const d=m.n;if(!(d>D&&d<=300))return aviso(`La métrica tiene que ser mayor que el agujero: más de ${G.num(D)}.`);const p=(yield{q:`Paso (${G.num(Rosca.paso(d))} es el normal)`,num:true,def:Rosca.paso(d)}).n;if(!Rosca.valida(d,p))return aviso('Ese paso no vale para ese diámetro.');
    const pr=(yield{q:'Profundidad de la rosca',num:true,def:pf?Math.max(p,Math.min(pf,Math.round(1.5*d))):Math.round(1.5*d)}).n;if(!(pr>0))return aviso('La profundidad tiene que ser mayor que 0.');if(pf&&pr>pf)return aviso('La rosca no puede ser más profunda que el agujero.');ros={k:'int',d,p,prof:pr}}
  mem.D=D;for(;;){const h=(yield{q:'Pincha en el 3D dónde va el centro del agujero',p3:'cara',fin:'Terminar'}).h;if(!h)return;if(!h.n){aviso('Ahí hace falta una cara: pínchala en el 3D.');continue}if(!h.plana){aviso('Esa superficie es curva. El agujero necesita una cara plana.');continue}
    const e={...G.C([0,0],D/2,'cont'),id:nuevoId(),...(pf?{prof:pf}:{})};if(ros){e.ros={...ros};Rosca.agujero(e,D)}
    const k={id:nuevoId(),nom:'Agujero',ag:true,ents:[e],sem:[[0,0]]},v=V3.malla.v;let hon=0;for(let i=0;i<v.length;i+=3)hon=Math.max(hon,(h.p[0]-v[i])*h.n[0]+(h.p[1]-v[i+1])*h.n[1]+(h.p[2]-v[i+2])*h.n[2]);
    P().esb.push(k);pon({nom:'Agujero',esb:k.id,modo:'resta',w0:0,w1:-red(hon),pl:'cara',R:Esb.cara(h),b:[0,0],O:h.p.map(red),...Pieza.ejes(h.n)});App.rev++;V3.pide(true)}};
const nomAg=e=>`Agujero Ø${G.num(e.r*2)}${e.prof?' x '+G.num(e.prof):' pasante'}${e.ros?` · ${Rosca.nombre(e.ros.d,e.ros.p)}${e.ros.prof?' x '+G.num(e.ros.prof):''}`:''}`;
/* medidas de un agujero, para cambiarlas en su tarjeta */
const medAg=e=>{const c=(l,q,f)=>h('label',{},h('small',{},l),campo('',q,f).lastChild),n=v=>typeof v==='number'?v:valor(v),r=e.ros,vac=(l,q,x,f)=>h('label',{},h('small',{},l),campo('',q>0?G.num(q,3):'',v=>f(n(v)),{placeholder:x}).lastChild);
  return h('div',{className:'val'},c('Ø agujero',e.r*2,v=>{if(!(v>0)||(r&&v>=r.d))return aviso('El agujero tiene que ser menor que la rosca.');r?Rosca.agujero(e,v):e.r=v/2}),vac('Prof. aguj.',e.prof,'pasante',v=>{if(v>0)e.prof=v;else delete e.prof}),
    vac('Métrica M',r&&r.d,'sin rosca',v=>{if(!(v>0)){delete e.ros;return}if(v<=e.r*2||v>300)return aviso(`La métrica tiene que ser mayor que el agujero, que es de Ø${G.num(e.r*2)}.`);if(!e.ros)e.ros={k:'int',prof:Math.round(1.5*v)};e.ros.libre=true;Rosca.metrica(e,v,Rosca.paso(v))}),
    ...(r?[c('Paso',r.p,v=>{if(!Rosca.valida(r.d,v))return aviso('Ese paso no vale para ese diámetro.');r.libre=true;Rosca.metrica(e,r.d,v)}),vac('Prof. rosca',r.prof,'toda',v=>{if(v>0)r.prof=v;else delete r.prof})]:[]))};
Pieza.tomar=function*(){const r=yield*pide('Pincha dentro de las regiones que forman el esbozo');if(!r.length)return;const n=P().esb.length,k=Pieza.esbozo(r);aviso(n===P().esb.length?`Ese ya lo tenías: es «${k.nom}».`:`«${k.nom}» guardado en la pieza. Ya puedes cambiar o borrar el dibujo.`)};
/* vuelve a tomar un esbozo; si el dibujo nuevo está en otro sitio de la hoja, la pieza no se mueve */
Pieza.cambiar=function*(){const k=elegido();if(!k)return;const r=yield*pide(`Pincha las regiones que sustituyen a «${k.nom}»`);if(!r.length)return;const a=Pieza.caras(k),b0=a.length&&caja(a),b1=caja(r);k.ents=copiaEnts(b1);k.sem=r.map(c=>G.semilla(c).map(red));
  if(b0&&!toca2(b0,b1)){const d=[b1[0]-b0[0],b1[1]-b0[1]];for(const o of P().ops)if(o.esb===k.id){o.b=G.add(o.b,d);if(o.eje)o.eje=o.eje.map(p=>G.add(p,d))}}aviso(`«${k.nom}» cambiado, y con él lo que se ha hecho con él.`)};
/* deja en el plano las líneas del esbozo que ya no estén */
Pieza.alPlano=k=>{const cl=e=>JSON.stringify([e.t,...(e.t==='L'?e.p.map(p=>p.map(v=>v.toFixed(2))).sort():[e.c.map(v=>v.toFixed(2)),e.r.toFixed(2),(e.a0||0).toFixed(3),(e.a1||0).toFixed(3)])]),ya=new Set(App.doc.ents.filter(e=>'LCA'.includes(e.t)).map(cl)),n=k.ents.filter(e=>!ya.has(cl(e))).map(e=>G.clone(e));mete(...n);for(const e of n)if(!App.doc.capas[e.la])e.la='cont';if($('visores').className==='v3')verModo('23');guardarHist();aviso(n.length?`He dejado «${k.nom}» en el plano. Cuando lo cambies, pulsa Cambiar en el esbozo.`:'Sus líneas ya están en el plano.')};
/* mueve una operación llevando un punto de la pieza a otro */
Pieza.colocar=function*(){const o=P().ops.find(x=>x.id===mem.op);mem.op=null;if(!o)return;if($('visores').className==='v2')verModo('23');const a=(yield{q:`${o.nom}: pincha en el 3D el punto que quieres mover`,p3:'punto'}).h;if(!a)return;const b=(yield{q:'Pincha dónde va, o escribe X;Y;Z',p3:'punto'}).h;if(b)o.O=suma(o.O,suma(b.p,a.p,-1)).map(red)};
/* copia fija de lo que hoy sale de las vistas (o de las operaciones unidas al plano) */
Pieza.traer=()=>{const d=App.doc,ents=S.abre(d).ents.filter(e=>'LCA'.includes(e.t)&&d.capas[e.la]).map(e=>{const n=G.clone(e);delete n.lg;return n}),capas={};for(const e of ents){const{n,con,lt,off}=d.capas[e.la];capas[e.la]={n,con,lt,off}}
  const doc=JSON.parse(JSON.stringify({ents,capas,ops:d.ops,ovr:d.ovr,modo:d.modo,vs:d.vs,diedro:d.diedro})),r=V3.ops(doc,G.regiones(S.contorno(doc)));if(r.error||!(r.lista||[]).some(o=>o.caras&&o.caras.length))return r.error||'El plano no tiene todavía nada que levantar.';
  const p=P();if(!(p.acu||[]).length&&(d.acu||[]).length)p.acu=JSON.parse(JSON.stringify(d.acu));p.ops=[{id:nuevoId(),tipo:'plano',nom:'Pieza sacada del plano',doc},...p.ops.filter(o=>o.tipo!=='plano')];return''};
Pieza.modo=v=>{const d=App.doc;if(v!=='indep'){d.indep=false;d.modo=v;return}d.indep=true;if(!P().ops.length){const e=Pieza.traer();if(!e)aviso('La pieza ya va por su cuenta: lo que cambies en el plano no la toca.',7000)}};

/* ---- panel ---- */
const dib=k=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),c=Pieza.caras(k);s.setAttribute('class','mini');if(!c.length)return s;const b=caja(c),m=.06*Math.max(b[2]-b[0],b[3]-b[1]);s.setAttribute('viewBox',[b[0]-m,-b[3]-m,b[2]-b[0]+2*m,b[3]-b[1]+2*m].join(' '));const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',c.flatMap(f=>[f.outer,...f.holes]).map(l=>'M'+l.map(q=>q[0].toFixed(3)+' '+(-q[1]).toFixed(3)).join('L')+'Z').join(''));s.append(p);return s};
const lineas=o=>{const k=toma(o.esb);if(!k)return[];const f=marco(o),al=Pieza.alturas(o,f);if(o.ejq)o={...o,eje:ejeDe(o,k)};const pt=(p,w)=>suma(suma(suma(f.O,f.U,p[0]-f.b[0]),f.V,p[1]-f.b[1]),f.W,w),L=[];for(const w of o.eje?[0]:al)for(const c of Pieza.caras(k))for(const l of[c.outer,...c.holes])l.forEach((p,i)=>L.push(pt(p,w),pt(l[(i+1)%l.length],w)));if(o.eje)L.push(pt(o.eje[0],0),pt(o.eje[1],0));return L};
const bot=(t,f,o={})=>h('button',{className:'bm',onclick:f,...o},t);
/* un plano o una cara cambia de nombre fácil: lo que dependía de un plano borrado se queda donde estaba */
const refs=()=>{const p=P();return[...p.esb.map(k=>[k,'pl']),...p.ops.flatMap(o=>[[o,'ha'],[o,'R']]),...(p.pla||[]).flatMap(x=>[[x,'de'],[x,'a']])].filter(([o,c])=>o[c]&&typeof o[c]==='object')};
Pieza.refs=refs;
const borraPla=x=>{const q=Esb.plano({pl:x.id});for(const[o,c]of refs())if(o[c].pl===x.id)o[c]={n:q.n,d:q.d};P().pla=P().pla.filter(y=>y!==x);guardarHist()};
const planos=()=>{const p=P(),l=p.pla||[],k=[h('label',{},'Ver los planos',h('input',{type:'checkbox',checked:!!p.ver,onchange:e=>{p.ver=e.target.checked;guardarHist()}}))];for(const x of l)k.push(h('div',{className:'op'},h('div',{className:'cab'},h('span',{},x.nom,h('small',{},x.k==='par'?` · paralelo a ${Esb.nombre(x.de)}`:x.k==='ang'?` · girado desde ${Esb.nombre(x.de)}`:x.k==='med'?' · a medio camino':' · por tres puntos')),h('button',{title:'Eliminar el plano','aria-label':'Eliminar '+x.nom,onclick:()=>borraPla(x)},'✕')),x.k==='par'?h('div',{className:'val'},h('label',{},h('small',{},'Distancia'),campo('',x.d,v=>x.d=v).lastChild)):x.k==='ang'?h('div',{className:'val'},h('label',{},h('small',{},'Grados'),campo('',x.g,v=>x.g=v).lastChild)):null));return k};
const hastaCara=function*(){const o=P().ops.find(x=>x.id===mem.op);mem.op=null;if(!o)return;const a=yield*Esb.pidePlano('¿Hasta qué cara o plano?');if(!a||!a.R)return;const f=marco(o),q=Esb.plano(a.R),z=q.n.reduce((s,x,i)=>s+x*f.W[i],0);if(Math.abs(z)<.999)return aviso('Tiene que ser paralela al plano del esbozo.');o.fin='cara';o.ha=a.R;o.w0=0;o.w1=(q.d-q.n.reduce((s,x,i)=>s+x*f.O[i],0))/z};
INT.hastaCara={n:'Hasta una cara',*f(){yield*hastaCara()}};
Pieza.panel=r=>{const p=P(),k=[],abre=Pieza.abre||(Pieza.abre=new Set());
  if(App.doc.edit){const e=p.esb.find(x=>x.id===App.doc.edit.esb);k.push(h('p',{className:'nota'},`Estás dibujando «${e?e.nom:''}»${r.atras?'. La pieza se ve como estaba antes de usarlo':''}. Lo azul todavía se puede mover; lo negro ya está fijado por las cotas.`));return k}
  const b=(t,o,c='')=>h('button',{className:'bt'+c,onclick:()=>Cmd.lanza(o)},t);
  k.push(h('div',{className:'fila'},b('Nuevo esbozo','nuevoEsb',' pr'),b('Extruir','extruir',' pr'),b('Revolucionar','revolucionar',' pr'),b('Agujero','agujero'),b('Crear plano','plano3'),b('Tomar del plano 2D','esbozo')),...planos());
  if((r.lista||[]).some(o=>o.rosca))k.push(elige('Roscas',App.doc.ros3||'real',[['real','Hélice real'],['simple','Lisas']],v=>App.doc.ros3=v));
  if(r.error)k.push(h('p',{className:'nota err'},r.error));for(const a of r.avisos||[])k.push(h('p',{className:'nota'},a));
  const det=(id,tit,...c)=>h('details',{open:abre.has(id),ontoggle:e=>{e.target.open?abre.add(id):abre.delete(id)}},h('summary',{},tit),h('div',{className:'cu',style:'padding:6px 0 0'},...c));
  p.ops.forEach((o,i)=>{const num=(l,q,f)=>h('label',{},h('small',{},l),campo('',q,f).lastChild),base=o.tipo==='plano',kk=!base&&toma(o.esb),ex=r.partes&&r.partes.get(o.id);
    const pl=kk&&kk.pl,mm=pl?v=>{const a=Pieza.alturas(o);if(v==='sim'){o.fin='sim';o.h=Math.abs(a[1]-a[0])||10}else if(v==='todo')o.fin='todo';else if(v==='cara'){mem.op=o.id;setTimeout(()=>Cmd.lanza('hastaCara'))}else{if(o.fin==='todo'){const s=a[0]<-Math.abs(a[1])?-1:1;o.w0=0;o.w1=s*(mem.h||10)}else[o.w0,o.w1]=a;delete o.fin}}:null,ab=()=>Esb.abre(kk);
    k.push(h('div',{className:'op'+(o.off?' off':''),onmouseenter:()=>base||V3.guia(lineas(o)),onmouseleave:()=>V3.guia([])},
      h('div',{className:'cab'},h('input',{type:'checkbox',checked:!o.off,'aria-label':'Usar '+o.nom,onchange:e=>{o.off=!e.target.checked;guardarHist()}}),h('span',{},kk&&kk.ag?nomAg(kk.ents[0]):o.nom,kk&&!kk.ag?h('small',{},` · ${kk.nom}, ${pl?Esb.nombre(pl).toLowerCase():NOM[o.pl]||''}`):null),
        i>(p.ops[0].tipo==='plano'?1:0)&&!base?h('button',{title:'Hacer antes que la anterior','aria-label':'Subir '+o.nom,onclick:()=>{p.ops.splice(i-1,0,...p.ops.splice(i,1));guardarHist()}},'↑'):null,h('button',{title:'Eliminar la operación','aria-label':'Eliminar '+o.nom,onclick:()=>{p.ops.splice(i,1);if(kk&&kk.ag)p.esb=p.esb.filter(x=>x!==kk);guardarHist()}},'✕')),
      base?det(o.id,'Sus operaciones',...(ex?tarjetas(ex,o.doc):[])):!kk||!Pieza.caras(kk).length?h('small',{className:'err'},'Su esbozo no tiene un contorno cerrado.'):null,kk&&Esb.malos.has(kk.id)?h('small',{className:'err'},Esb.malos.get(kk.id)):null,
      base?null:kk&&kk.ag?medAg(kk.ents[0]):h('div',{className:'val'},h('label',{},h('small',{},'Tipo'),elige('',o.modo,[['union','Añadir'],['resta','Quitar'],['comun','Común']],v=>o.modo=v)),...(o.eje?[num('Grados',o.grados,v=>o.grados=Math.max(.1,Math.min(360,v)))]:!pl?[num('Desde',o.w0,v=>o.w0=v),num('Hasta',o.w1,v=>o.w1=v)]:[h('label',{style:'grid-column:span 2'},h('small',{},'Alcance'),elige('',o.fin||'',[['','Medida'],['sim','A los dos lados'],['todo','Por todo'],['cara','Hasta una cara']],mm)),...(o.fin==='sim'?[num('Espesor',o.h,v=>o.h=Math.abs(v)||o.h)]:o.fin==='todo'?[]:o.fin==='cara'?[num('Desde',o.w0||0,v=>o.w0=v)]:[num('Desde',o.w0,v=>o.w0=v),num('Hasta',o.w1,v=>o.w1=v)])])),
      pl?h('div',{className:'fila'},bot('Editar esbozo',ab),!o.eje&&(!o.fin||o.fin==='sim')?bot('Invertir',()=>{[o.w0,o.w1]=[-o.w0||0,-o.w1||0];guardarHist()},{disabled:o.fin==='sim'}):null):null,
      !(kk&&kk.ag)&&Array.isArray(ex)&&ex.some(x=>x.ciego||x.rosca)?h('small',{},[...new Set(ex.filter(x=>x.ciego||x.rosca).map(x=>x.nom))].join(' · ')):null,
      base||pl?null:det(o.id,'Sitio y giro',h('div',{className:'val'},...['X','Y','Z'].map((l,j)=>num(l,o.O[j],v=>o.O[j]=v))),h('div',{className:'val'},num('Giro (°)',o.gir||0,v=>o.gir=v),h('label',{style:'grid-column:span 2'},h('small',{},'De un punto a otro'),bot('Colocar en el 3D',()=>{mem.op=o.id;Cmd.lanza('colocar')}))))))});
  if(p.esb.some(e=>!e.ag))k.push(h('strong',{style:'font-weight:600;margin-top:6px'},'Esbozos'));
  p.esb.filter(e=>!e.ag).forEach(e=>{const uso=p.ops.some(o=>o.esb===e.id),va=o=>()=>{mem.esb=e.id;Cmd.lanza(o)};
    k.push(h('div',{className:'op esb'},dib(e),h('div',{},h('div',{className:'cab'},h('span',{},e.nom,e.pl?h('small',{},' · '+Esb.nombre(e.pl).toLowerCase()):null),uso?null:h('button',{title:'Eliminar el esbozo','aria-label':'Eliminar '+e.nom,onclick:()=>{p.esb=p.esb.filter(x=>x!==e);guardarHist()}},'✕')),
      h('div',{className:'fila'},bot('Editar',()=>Esb.abre(e)),bot('Extruir',va('extruir')),bot('Revolucionar',va('revolucionar')),e.pl?null:bot('Cambiar',va('cambiarEsb'),{title:'Sustituirlo por otras regiones del plano'}),bot('Al plano',()=>Pieza.alPlano(e),{title:'Volver a dibujar sus líneas en el plano'})))))});
  const hay=Pieza.base(),pu=App.res3&&!App.res3.error&&(App.res3.lista||[]).length;if(pu||hay)k.push(h('button',{className:'bt',disabled:!pu,title:'Copia en la pieza lo que sale de alzado, planta y perfil',onclick:()=>{const e=Pieza.traer();e?aviso(e):guardarHist()}},hay?'Volver a traer la pieza de las vistas':'Traer la pieza de las vistas'));
  return k};
}
