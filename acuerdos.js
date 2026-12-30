/* Acuerdos y chaflanes en las aristas de la pieza. Los hace OpenCASCADE sobre el sólido exacto; el resultado se guarda y se usa en
   todo lo demás: 3D, cortes del plano, masa, STEP y cálculo. Cada uno: {id,tipo:'acu'|'cha',r,en:[[x,y,z],…]}, con un punto de cada arista.
   También se cogen los empalmes dibujados donde un cilindro sale de otro. */
const Acu={};
{
/* ---- empalmes dibujados en el encuentro de dos cuerpos ---- */
const tang=(x,e,p)=>{const r=G.uni(G.sub(p,e.c));if(x.t==='L'){const u=G.uni(G.sub(x.p[1],x.p[0]));return Math.abs(u[0]*r[0]+u[1]*r[1])<.03}const q=G.uni(G.sub(p,x.c));return Math.abs(q[0]*r[1]-q[1]*r[0])<.03};
const rr=(a,b)=>{const[p,q]=a.p,[r,s]=b.p,d=(q[0]-p[0])*(s[1]-r[1])-(q[1]-p[1])*(s[0]-r[0]);if(Math.abs(d)<1e-9)return[];const t=((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0]))/d;return[[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]]};
const rc=(a,c)=>{const u=G.uni(G.sub(a.p[1],a.p[0])),w=G.sub(c.c,a.p[0]),t=w[0]*u[0]+w[1]*u[1],f=G.add(a.p[0],u,t),h=c.r*c.r-G.dist(f,c.c)**2;if(h<0)return[];const m=Math.sqrt(h);return[G.add(f,u,m),G.add(f,u,-m)]};
Acu.dibujados=(doc,reg)=>{const l=S.contorno(doc),o=[];for(const e of l){if(e.t!=='A')continue;const s=G.span(e);if(s<.3||s>2.5)continue;const ps=G.ends(e),x=ps.map(p=>l.find(y=>y!==e&&'LA'.includes(y.t)&&G.ends(y).some(q=>G.dist(p,q)<2e-3)&&tang(y,e,p)));if(!x[0]||!x[1]||x[0]===x[1]||x.every(y=>y.t==='A'))continue;
    const m=G.punto(e,.5),cs=x[0].t==='L'&&x[1].t==='L'?rr(...x):rc(...(x[0].t==='L'?x:[x[1],x[0]]));if(!cs.length)continue;const C=cs.sort((a,b)=>G.dist(a,m)-G.dist(b,m))[0];if(G.dist(C,m)>e.r*4||!reg.siluetas.some(z=>G.pip(z.outer,C)))continue;o.push({e,x,ps,C})}return o};
const sin=(doc,q)=>{const m=new Map(),de=e=>{if(!m.has(e.id))m.set(e.id,G.clone(e));return m.get(e.id)},fuera=new Set(q.map(z=>z.e.id));for(const{e,x,ps,C}of q)x.forEach((y,i)=>{const n=de(y);if(n.t==='L'){const k=G.dist(n.p[0],ps[i])<G.dist(n.p[1],ps[i])?0:1;n.p[k]=[...C]}else{const a=Math.atan2(C[1]-n.c[1],C[0]-n.c[0]),z=G.ends(n);if(G.dist(z[0],ps[i])<G.dist(z[1],ps[i]))n.a0=a;else n.a1=a}});return{...doc,ents:doc.ents.filter(e=>!fuera.has(e.id)).map(e=>m.get(e.id)||e)}};
/* interpreta las vistas; si hay empalmes en un cuello, lee la pieza sin ellos y los devuelve como acuerdos */
Acu.vistas=(doc,reg)=>{const q=Acu.dibujados(doc,reg);if(!q.length)return S.vistas(doc,reg);const T=.06,lee=l=>{const d=sin(doc,l);return S.vistas(d,G.regiones(S.contorno(d)))},ej=v=>v.findIndex(x=>x),aM=(f,p)=>[0,1,2].map(i=>f.O[i]+(p[0]-f.b[0])*f.U[i]+(p[1]-f.b[1])*f.V[i]);
  const casa=(r,z)=>{for(const k of S.ROL){const f=r.M[k];if(!f||z.C[0]<f.b[0]-T||z.C[1]<f.b[1]-T||z.C[0]>f.b[2]+T||z.C[1]>f.b[3]+T)continue;const p=aM(f,z.C),w=ej(f.W);for(const c of r.cuellos||[]){const g=r.M[c.o];if(c.o===k)continue;const a=aM(g,[c.bb[0],c.bb[1]]),b=aM(g,[c.bb[2],c.bb[3]]);for(const i of[ej(g.U),ej(g.V)])if(i!==w&&(Math.abs(p[i]-a[i])<T||Math.abs(p[i]-b[i])<T)){p[w]=(a[w]+b[w])/2;return{p,c}}}}return null};
  let r=lee(q);if(r.error||!r.M)return S.vistas(doc,reg);let ok=q.filter(z=>casa(r,z));if(!ok.length)return S.vistas(doc,reg);if(ok.length<q.length){r=lee(ok);if(r.error||!r.M)return S.vistas(doc,reg)}
  const por=new Map();for(const z of ok){const m=casa(r,z);if(!m)continue;const cl=m.c.o+m.c.bb.map(v=>v.toFixed(1));const y=por.get(cl);if(y){y.en.push(m.p);continue}por.set(cl,{id:'dib:'+cl,tipo:'acu',r:z.e.r,en:[m.p],dib:true})}r.acu=[...por.values()];return r};
/* ---- guardados con la pieza ---- */
Acu.datos=()=>{const d=App.doc,o=d.indep?Pieza.datos():d;return o.acu||(o.acu=[])};
/* ---- sólido con los acuerdos: si aún no está hecho, devuelve el de aristas vivas y lo encarga ---- */
const hechos=new Map();let marcha=false,pend=null;
const clave=(l,a)=>JSON.stringify([l.map(o=>[o.modo,o.w0,o.w1,o.off,o.nulo,o.eje,o.grados,o.f,o.caras]),a.map(x=>[x.tipo,x.r,x.en])]);
Acu.solido=(M,lista,acu)=>{acu=(acu||[]).filter(a=>!a.off&&a.r>0&&a.en.length);if(!acu.length)return S.solido(M,lista);const k=clave(lista,acu),q=hechos.get(k);if(q){Acu.est=q;if(q.m)try{const x=new M.Mesh({numProp:3,vertProperties:q.m.v,triVerts:q.m.t});x.merge&&x.merge();return new M.Manifold(x)}catch(e){console.error(e);q.m=null;q.error='El sólido con acuerdos no ha salido bien cerrado; enseño la pieza sin ellos.'}return S.solido(M,lista)}
  Acu.est={espera:true};pend={k,lista,acu};if(!marcha)haz();return S.solido(M,lista)};
async function haz(){marcha=true;while(pend){const{k,lista,acu}=pend;pend=null;const q={mal:new Map()};try{const s=await Paso.solido(lista),r=await Paso.acuerda(s,acu);q.mal=r.mal;if(r.n)q.m=await Paso.malla(r.s)}catch(e){console.error(e);q.error='No he podido hacer los acuerdos: '+(e&&e.aviso||'esta geometría se me resiste')+'.'}
    hechos.set(k,q);while(hechos.size>12)hechos.delete(hechos.keys().next().value)}marcha=false;V3.otra()}
/* ---- orden y tarjetas ---- */
ORD.acuerdo={n:'Acuerdo en 3D',a:'acu',i:'M4 20H20V14A10 10 0 0 1 10 4H4ZM10 4L6 8M20 14L16 18',*f(){if(!V3.malla)return aviso('Primero hace falta una pieza en 3D.');const v=yield{q:'¿Qué pongo en la arista?',ops:{A:'Acuerdo',C:'Chaflán'},def:'A'},cha=v.o==='C',r=(yield{q:cha?'Distancia del chaflán':'Radio del acuerdo',num:true,def:mem.acu||3}).n;if(!(r>0))return;mem.acu=r;if($('visores').className==='v2')verModo('23');let a=null;
  for(;;){const x=(yield{q:`Pincha en el 3D ${a?'otra arista, o Terminar':'la arista'}`,p3:'arista',fin:'Terminar'}).h;if(!x)return;if(!x.arista){aviso('Acércate más a una arista.');continue}if(!a){a={id:nuevoId(),tipo:cha?'cha':'acu',r,en:[]};Acu.datos().push(a)}a.en.push(x.arista.map(q=>+q.toFixed(4)));App.rev++;V3.otra()}}};
ALIAS.acu=ALIAS.acuerdo='acuerdo';
Acu.tarjetas=dib=>{const l=Acu.datos(),q=Acu.est||{},k=[],mal=a=>q.mal&&q.mal.get(a.id);if(!l.length&&!(dib||[]).length)return k;if(q.espera)k.push(h('p',{className:'nota'},'Haciendo los acuerdos… La primera vez tarda un poco más.'));if(q.error)k.push(h('p',{className:'nota err'},q.error));
  for(const a of dib||[])k.push(h('div',{className:'op'},h('div',{className:'cab'},h('span',{},`Acuerdo R${G.num(a.r)}`,h('small',{},' · dibujado en el plano'))),mal(a)?h('small',{className:'err'},mal(a)):null));
  for(const a of l)k.push(h('div',{className:'op'+(a.off?' off':'')},h('div',{className:'cab'},h('input',{type:'checkbox',checked:!a.off,'aria-label':'Usar el acuerdo',onchange:e=>{a.off=!e.target.checked;guardarHist()}}),h('span',{},a.tipo==='cha'?`Chaflán ${G.num(a.r)}`:`Acuerdo R${G.num(a.r)}`,h('small',{},` · ${a.en.length} ${a.en.length===1?'arista':'aristas'}`)),h('button',{title:'Eliminar','aria-label':'Eliminar el acuerdo',onclick:()=>{l.splice(l.indexOf(a),1);guardarHist()}},'✕')),
    h('div',{className:'val',style:'grid-template-columns:1fr 1fr'},h('label',{},h('small',{},'Tipo'),elige('',a.tipo,[['acu','Acuerdo'],['cha','Chaflán']],v=>a.tipo=v)),h('label',{},h('small',{},a.tipo==='cha'?'Distancia':'Radio'),campo('',a.r,v=>{if(v>0)a.r=v;else aviso('Tiene que ser mayor que 0.')}).lastChild)),mal(a)?h('small',{className:'err'},mal(a)):null));
  return k};
}
