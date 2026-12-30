/* Del plano al sólido: detecta vistas, deduce operaciones y las ejecuta con Manifold */
const S={};
{
const TOL=.05, d=G.dist;
const NOM={planta:'Planta',alzado:'Alzado',perfil:'Perfil'};
/* doc:{ents,capas}; capa.con=contorno, capa.lt==='oculta' → aristas ocultas */
/* los bloques marcados «da contorno» se abren para leer las vistas */
const abre=doc=>doc.ents.some(e=>e.t==='B'&&e.con)?{...doc,ents:doc.ents.flatMap(e=>e.t==='B'&&e.con&&!doc.capas[e.la]?.off?G.abre(e,doc.bloques):[e])}:doc;
const contorno=doc=>abre(doc).ents.filter(e=>'LCA'.includes(e.t)&&doc.capas[e.la]?.con);
const junta=(v)=>{v.sort((a,b)=>a[0]-b[0]);const o=[];for(const i of v){const u=o[o.length-1];if(u&&i[0]<=u[1]+TOL)u[1]=Math.max(u[1],i[1]);else o.push([...i])}return o};
const cruza=(a,b)=>{const o=[];for(const x of a)for(const y of b){const l=Math.max(x[0],y[0]),h=Math.min(x[1],y[1]);if(h-l>TOL)o.push([l,h])}return o};

/* Las vistas reconocidas quedan fijas en doc.vs={alzado,planta,perfil}: {ids de sus líneas, caja} o {no:true} si el usuario la descarta.
   Se siguen por sus líneas aunque se muevan o cambien de medida; un contorno nuevo solo puede ocupar un hueco libre. */
const ROL=['alzado','planta','perfil'];
const tops=reg=>reg.siluetas.filter(s=>!s.padre);
const idsDe=(doc,s)=>contorno(doc).filter(e=>{const b=G.bbox(e);return b[0]>=s.bb[0]-TOL&&b[1]>=s.bb[1]-TOL&&b[2]<=s.bb[2]+TOL&&b[3]<=s.bb[3]+TOL}).map(e=>e.id);
function sigue(doc,reg){const r={},vs=doc.vs||{},sil=tops(reg),de=new Map(sil.map(s=>[s,new Set(idsDe(doc,s))]));
  for(const k of ROL){const v=vs[k];if(!v||v.no)continue;let m=null,n=0;for(const s of sil){const c=v.ids.filter(i=>de.get(s).has(i)).length;if(c>n){n=c;m=s}}
    if(!m)for(const s of sil){const a=s.bb,b=v.bb,x=Math.min(a[2],b[2])-Math.max(a[0],b[0]),y=Math.min(a[3],b[3])-Math.max(a[1],b[1]);if(x>0&&y>0&&x*y>.5*Math.max((a[2]-a[0])*(a[3]-a[1]),(b[2]-b[0])*(b[3]-b[1])))m=s}
    r[k]=m}
  return r}
function busca(doc,reg){
  const med=s=>s&&({s,b:s.bb,w:s.bb[2]-s.bb[0],h:s.bb[3]-s.bb[1]}),vs=doc.vs||{},fij=sigue(doc,reg),usadas=ROL.map(k=>fij[k]).filter(Boolean),avisos=[];
  const juntas=new Set(usadas).size<usadas.length;
  if(juntas)return{m:null,juntas,fij,avisos:['Hay líneas de contorno que unen dos vistas; de momento no las cuento. Pasa las líneas de proyección a la capa Auxiliar.']};
  const libres=tops(reg).filter(s=>!usadas.includes(s)).map(med).sort((a,b)=>b.s.area-a.s.area).slice(0,24);
  const ops=k=>vs[k]&&vs[k].no?[]:fij[k]?[med(fij[k])]:libres;
  const ig=(a,b)=>Math.abs(a-b)<=Math.max(TOL,.002*Math.max(a,b)),dda=doc.diedro||1;let m=null;
  for(const a of ops('alzado'))for(const p of[null,...ops('planta')])for(const q of[null,...ops('perfil')]){
    if((!p&&!q)||p===a||q===a||(p&&p===q))continue;let n=0,pt=0,dd=null,lado='izq';
    const fa=a.s===fij.alzado;
    if(p){const f=fa&&p.s===fij.planta;if(!ig(p.w,a.w)||(!f&&Math.abs(p.b[0]-a.b[0])>TOL))continue;if(p.b[3]<=a.b[1]+TOL)dd=1;else if(p.b[1]>=a.b[3]-TOL)dd=3;else if(f)dd=dda;else continue;n+=f?1.2:1;if(dd===dda)pt+=.5}
    if(q){const f=fa&&q.s===fij.perfil;if(!ig(q.h,a.h)||(!f&&Math.abs(q.b[1]-a.b[1])>TOL))continue;const der=q.b[0]>=a.b[2]-TOL,izq=q.b[2]<=a.b[0]+TOL;if(!der&&!izq&&!f)continue;
      const sis=dd||dda;lado=(sis===1)===(der||!izq)?'izq':'der';n+=f?1.2:1;if(der)pt+=.25;if(p&&!ig(q.w,p.h))continue}
    const ar=a.s.area+(p?p.s.area:0)+(q?q.s.area:0);
    n+=pt;if(!m||n>m.n+1e-9||(Math.abs(n-m.n)<1e-9&&ar>m.ar+1e-6))m={n,ar,alzado:a.b,planta:p&&p.b,perfil:q&&q.b,diedro:dd||dda,lado,sil:{alzado:a.s,planta:p&&p.s,perfil:q&&q.s}};
  }
  /* por qué no se usa una vista fijada, o un contorno que casi encaja */
  const A=med((m&&m.sil.alzado)||fij.alzado),P=med((m&&m.sil.planta)||fij.planta),N=v=>G.num(v),dif=(que,x,y)=>`${que}: ${x}. No la uso hasta que ${y}.`;
  if(A)for(const k of['planta','perfil']){if(vs[k]&&vs[k].no)continue;if(m&&m.sil[k])continue;const f=med(fij[k]);
    const prueba=(o,que)=>{if(k==='planta'){if(!ig(o.w,A.w))return dif(que,`mide ${N(o.w)} de ancho y el alzado ${N(A.w)}`,'midan lo mismo');if(Math.abs(o.b[0]-A.b[0])>TOL)return dif(que,`está desplazada ${N(Math.abs(o.b[0]-A.b[0]))} respecto al alzado`,'estén alineadas')}
      else{if(!ig(o.h,A.h))return dif(que,`mide ${N(o.h)} de alto y el alzado ${N(A.h)}`,'midan lo mismo');if(P&&!ig(o.w,P.h))return dif(que,`mide ${N(o.w)} de ancho y la planta ${N(P.h)} de fondo`,'midan lo mismo');if(Math.abs(o.b[1]-A.b[1])>TOL)return dif(que,`está desplazado ${N(Math.abs(o.b[1]-A.b[1]))} respecto al alzado`,'estén alineados').replace('No la uso','No lo uso')}return null};
    if(f){const t=prueba(f,NOM[k]);if(t)avisos.push(t);continue}
    if(vs[k])continue; // fijada, pero ahora mismo sin contorno cerrado
    for(const o of libres){if(m&&ROL.some(r=>m.sil[r]===o.s))continue;const cx=(o.b[0]+o.b[2])/2,cy=(o.b[1]+o.b[3])/2;if(o.s.area<.04*A.s.area)continue;
      if(k==='planta'?(cx>A.b[0]&&cx<A.b[2]&&(o.b[3]<=A.b[1]||o.b[1]>=A.b[3])):(cy>A.b[1]&&cy<A.b[3]&&(o.b[0]>=A.b[2]||o.b[2]<=A.b[0]))){const t=prueba(o,`El contorno que parece ${k==='planta'?'la planta':'el perfil'}`);if(t){avisos.push(t.replace('No lo uso','No la uso').replace('No la uso','No lo uso'));break}}}}
  for(const k of ROL)if(vs[k]&&!vs[k].no&&!fij[k])avisos.push(`${NOM[k]}: su contorno no está cerrado o lo has borrado.`);
  return{m,fij,avisos}}
const detectar=(doc,reg)=>busca(doc,reg).m;
/* guarda qué contorno es cada vista. Se llama al terminar cada orden */
function fija(doc,reg){const{m,fij}=busca(doc,reg);if(!m&&!doc.vs)return;const vs=doc.vs={...(doc.vs||{})};for(const k of ROL){const s=(m&&m.sil[k])||fij[k];if(s&&!(vs[k]&&vs[k].no)&&new Set(ROL.map(r=>fij[r]).filter(Boolean)).size===ROL.filter(r=>fij[r]).length)vs[k]={...(vs[k]||{}),ids:idsDe(doc,s),bb:s.bb}}}
function designa(doc,reg,k,p){const s=tops(reg).filter(s=>G.pip(s.outer,p)).sort((a,b)=>a.area-b.area)[0];if(!s)return false;const f=sigue(doc,reg),vs=doc.vs={...(doc.vs||{})};for(const r of ROL)if(r!==k&&f[r]===s)delete vs[r];vs[k]={ids:idsDe(doc,s),bb:s.bb,man:true};return true}
/* marcos 3D: P=O+(x-b0)U+(y-b1)V+wW ; x=ancho, y=fondo (0=delante), z=alto */
function marcos(v){
  const L=v.alzado[2]-v.alzado[0],H=v.alzado[3]-v.alzado[1],D=v.planta?v.planta[3]-v.planta[1]:v.perfil[2]-v.perfil[0];
  const m={dim:[L,D,H]};
  if(v.planta)m.planta={b:v.planta,O:[0,0,0],U:[1,0,0],V:[0,1,0],W:[0,0,1],wm:H};
  m.alzado={b:v.alzado,O:[0,D,0],U:[1,0,0],V:[0,0,1],W:[0,-1,0],wm:D};
  if(v.perfil)m.perfil=v.lado==='izq'?{b:v.perfil,O:[L,D,0],U:[0,-1,0],V:[0,0,1],W:[-1,0,0],wm:L}:{b:v.perfil,O:[0,0,0],U:[0,1,0],V:[0,0,1],W:[1,0,0],wm:L};
  return m;
}
const aM=(f,p)=>[0,1,2].map(i=>f.O[i]+(p[0]-f.b[0])*f.U[i]+(p[1]-f.b[1])*f.V[i]);
const eje=v=>v.findIndex(x=>x);
/* Un cilindro visto de punta del que sale otro se dibuja con el arco recortado bajo el cuello. Se completa el círculo
   (solo para interpretar) y así se distingue el cuerpo del cuello */
function completa(doc,reg){const l=contorno(doc),o=[];for(const e of l){if(e.t!=='A')continue;const s=G.span(e);if(s<Math.PI*1.02||s>2*Math.PI-.05)continue;const a=e.a1,b=e.a0,m=a+(2*Math.PI-s)/2,p=[e.c[0]+e.r*Math.cos(m),e.c[1]+e.r*Math.sin(m)];
    if(l.some(x=>x!==e&&(x.t==='C'||x.t==='A')&&d(x.c,e.c)<TOL&&Math.abs(x.r-e.r)<TOL&&G.dist(G.cerca(x,p),p)<TOL))continue;if(!reg.siluetas.some(z=>G.pip(z.outer,p)))continue;o.push({...G.A(e.c,e.r,a,b,e.la),id:e.id+'~'})}
  return o.length?G.regiones(l.concat(o)):reg}
function vistas(doc,reg,rep){
  reg=completa(doc,reg);
  const bu=busca(doc,reg),v=bu.m;
  if(bu.juntas&&!rep){const ids=new Set(ROL.flatMap(k=>doc.vs[k]&&doc.vs[k].ids||[])),r=vistas(doc,G.regiones(contorno(doc).filter(e=>ids.has(e.id))),true);if(!r.error)r.avisos.unshift(...bu.avisos);return r}
  if(!v)return{fij:bu.fij,error:bu.avisos.length?bu.avisos.join(' '):'No encuentro dos vistas alineadas. La planta debe tener el mismo ancho que el alzado y estar justo encima o debajo; el perfil, la misma altura y a un lado.'};
  const M=marcos(v),ops=[],avisos=[...bu.avisos],nom=Object.keys(NOM).filter(k=>M[k]);
  const dentro=(b,q)=>q[0]>=b[0]-TOL&&q[1]>=b[1]-TOL&&q[2]<=b[2]+TOL&&q[3]<=b[3]+TOL;
  const info={};
  for(const k of nom){const f=M[k];info[k]={sil:reg.siluetas.filter(s=>!s.padre&&dentro(f.b,s.bb)),caras:reg.caras.filter(c=>dentro(f.b,c.bb)),seg:[],hat:doc.ents.filter(e=>e.t==='H'&&dentro(f.b,G.bbox(e)))};
    for(const e of doc.ents){const c=doc.capas[e.la];if(e.t!=='L'||!c||!(c.con||c.lt==='oculta')||!dentro(f.b,G.bbox(e)))continue;info[k].seg.push({a:aM(f,e.p[0]),b:aM(f,e.p[1]),oc:c.lt==='oculta',e})}
    if(!info[k].sil.length)return{error:`En ${NOM[k].toLowerCase()} no hay ningún contorno cerrado. Revisa que las líneas se toquen en las esquinas.`}}
  /* círculo tangente al contorno por dentro (dos cilindros del mismo diámetro): es un saliente aunque toque el borde */
  for(const k of nom){const I=info[k];I.caras=I.caras.map(c=>{const r=(c.bb[2]-c.bb[0])/2;if(c.padre||!c.sil||c.outer.length<=40||Math.abs(c.bb[3]-c.bb[1]-2*r)>TOL||Math.abs(c.area/(Math.PI*r*r)-1)>.01)return c;
      const her=I.caras.filter(x=>x!==c&&x.sil===c.sil&&!x.padre),l=c.sil.outer;if(!her.length)return c;
      const toca=c.outer.filter(p=>l.some((a,i)=>d(G.cerca({t:'L',p:[a,l[(i+1)%l.length]]},p),p)<1e-3)).length;return toca>c.outer.length*.1?c:{...c,padre:{varios:her},sil:{outer:c.outer,bb:c.bb,padre:{}}}})}
  nom.forEach((k,i)=>ops.push({id:'v-'+k,nom:'Contorno de '+NOM[k].toLowerCase(),vista:k,modo:i?'comun':'union',caras:info[k].sil.map(s=>({outer:s.outer,holes:[]})),f:M[k],w0:0,w1:M[k].wm,base:true}));
  // intervalos de profundidad de una arista situada en coord=c del eje i, a lo largo del eje j
  /* de dónde a dónde puede haber material en la columna que ocupa un contorno, según las siluetas de las otras vistas */
  const material=(k,bb)=>{const f=M[k],iu=eje(f.U),iv=eje(f.V),iw=eje(f.W),p=aM(f,[bb[0],bb[1]]),q=aM(f,[bb[2],bb[3]]);let R=[0,f.wm];
    for(const o of nom){if(o===k)continue;const g=M[o],i=[eje(g.U),eje(g.V)].includes(iu)?iu:iv,lo=Math.min(p[i],q[i])+.01,hi=Math.max(p[i],q[i])-.01;let a=1/0,b=-1/0;
      for(const s of info[o].sil){const l=s.outer.map(z=>{const m=aM(g,z);return[m[i],(m[iw]-f.O[iw])*f.W[iw]]});l.forEach((x,n)=>{const y=l[(n+1)%l.length];let t0=0,t1=1;const dx=y[0]-x[0];if(Math.abs(dx)<1e-9){if(x[0]<lo||x[0]>hi)return}else{const u=(lo-x[0])/dx,v=(hi-x[0])/dx;t0=Math.max(0,Math.min(u,v));t1=Math.min(1,Math.max(u,v));if(t0>t1)return}
        for(const t of[t0,t1]){const h=x[1]+(y[1]-x[1])*t;a=Math.min(a,h);b=Math.max(b,h)}})}
      if(b>a)R=[Math.max(R[0],a),Math.min(R[1],b)]}
    return R[1]-R[0]>TOL?{w0:R[0],w1:R[1]}:{w0:0,w1:f.wm}};
  const sale=new Map(); // salientes: tramos de profundidad que se ven desde fuera
  const tramos=(k,i,j,c,oc)=>{const o=[];for(const s of info[k].seg)if(s.oc===oc&&Math.abs(s.a[i]-c)<TOL&&Math.abs(s.b[i]-c)<TOL&&Math.abs(s.a[j]-s.b[j])>TOL)o.push([Math.min(s.a[j],s.b[j]),Math.max(s.a[j],s.b[j])]);return junta(o)};
  for(const k of nom){
    const f=M[k],iu=eje(f.U),iv=eje(f.V),iw=eje(f.W),tope=new Map(),baja=(c,h)=>{for(const x of c.varios||[c])tope.set(x,Math.max(tope.get(x)??-1,h))},aW=t=>{const a=(t[0]-f.O[iw])*f.W[iw],b=(t[1]-f.O[iw])*f.W[iw];return[Math.min(a,b),Math.max(a,b)]};
    for(const c of info[k].caras){
      if(!c.padre)continue;
      let p=aM(f,[c.bb[0],c.bb[1]]),q=aM(f,[c.bb[2],c.bb[3]]);const busca=oc=>{let r=null;
        for(const o of nom){if(o===k)continue;const g=M[o],eu=eje(g.U),ev=eje(g.V),i=[eu,ev].includes(iu)?iu:iv;const t=cruza(tramos(o,i,iw,p[i],oc),tramos(o,i,iw,q[i],oc)).map(t=>({t,o,i}));if(!t.length)continue;
          if(!r)r=t;else{const x=cruza(r.map(z=>z.t),t.map(z=>z.t));if(x.length)r=x.map(t=>({t,o,i}))}}return r||[]};
      const id=k[1]+':'+[...c.bb].map(x=>x.toFixed(1)).join(','),red=c.outer.length>40&&Math.abs((c.bb[2]-c.bb[0])-(c.bb[3]-c.bb[1]))<TOL;
      const que=red?`Ø${G.num(c.bb[2]-c.bb[0])}`:`${G.num(c.bb[2]-c.bb[0])}×${G.num(c.bb[3]-c.bb[1])}`;
      let oc=busca(true),vi=busca(false),hay=false;
      // si otra vista lo enseña como resalte visible, las ocultas que coinciden en esta son de otro agujero
      if(oc.length&&vi.length&&!info[oc[0].o].hat.length&&nom.some(o=>{if(o===k)return false;const g=M[o],i=[eje(g.U),eje(g.V)].includes(iu)?iu:iv,en=b=>cruza(tramos(o,i,iw,p[i],b),tramos(o,i,iw,q[i],b)).length;return!en(true)&&en(false)}))oc=[];
      // agujero roscado: las ocultas pueden estar al diámetro que tenía antes de roscar o al nominal
      if(red&&!oc.length&&!vi.length){const mx=(c.bb[0]+c.bb[2])/2,my=(c.bb[1]+c.bb[3])/2,e=doc.ents.find(e=>e.t==='C'&&e.ros&&e.ros.k==='int'&&d(e.c,[mx,my])<TOL);if(e)for(const r of[e.ros.r0,e.ros.d/2]){if(!r||oc.length)continue;p=aM(f,[mx-r,my-r]);q=aM(f,[mx+r,my+r]);oc=busca(true)}}
      const luz=c.sil.outer===c.outer||c.sil?[{outer:c.outer,holes:[]}]:[];
      const quita=(t,s)=>{hay=true;let[a,b]=aW(t);ops.push({id:id+(s||''),nom:(red?'Taladro ':'Vaciado ')+que,vista:k,modo:'resta',caras:luz,f,w0:a,w1:b})};
      oc.forEach((x,n)=>quita(x.t,n?'-'+n:''));
      if(!hay&&vi.length){
        // en una vista en corte, el hueco es la zona sin rayar
        const x=vi[0],g=M[x.o],h=info[x.o].hat,mc=(p[x.i]+q[x.i])/2,mw=(x.t[0]+x.t[1])/2;
        const pt=(()=>{const eu=eje(g.U),ev=eje(g.V),m=[0,0,0];m[x.i]=mc;m[iw]=mw;return[g.b[0]+(m[eu]-g.O[eu])*g.U[eu],g.b[1]+(m[ev]-g.O[ev])*g.V[ev]]})();
        const ray=h.some(e=>e.loops.reduce((s,l)=>s^G.pip(l,pt),0));
        if(h.length&&!ray&&red)vi.forEach((y,n)=>quita(y.t,n?'-'+n:''));
        else{const z=vi.map(y=>aW(y.t)).sort((x,y)=>y[1]-x[1]),[a,b]=z[0];sale.set(c,z);baja(c,b);if(a>TOL)baja(c.padre,a);hay=true}
      }
      if(!hay&&red&&!c.holes.length){ops.push({id,nom:'Taladro '+que+' pasante',vista:k,modo:'resta',caras:luz,f,...material(k,c.bb),dudosa:true});if(!doc.ents.some(e=>e.t==='C'&&(e.prof>0||e.ros&&e.ros.libre)&&Math.abs(e.r*2-(c.bb[2]-c.bb[0]))<TOL&&d(e.c,[(c.bb[0]+c.bb[2])/2,(c.bb[1]+c.bb[3])/2])<TOL))avisos.push(`${que} en ${NOM[k].toLowerCase()}: no hay aristas que digan la profundidad, lo tomo como pasante. Si es ciego, haz clic en el círculo y pon «Prof. taladro».`)}
    }
    let n=0;for(const[c,h]of tope)if(h<f.wm-TOL){ops.push({id:'t'+k[1]+':'+c.bb.map(x=>x.toFixed(1)).join(','),nom:`Rebaje a ${G.num(h)}`,vista:k,modo:'resta',caras:[{outer:c.outer,holes:c.holes}],f,w0:h,w1:f.wm});n++}
  }
  /* Encuentros (un cilindro que sale de otro): la zona del cuello en una vista no recorre toda la pieza. Se quita de ese contorno
     y el saliente se añade entero, desde el centro del cuerpo hasta su extremo, para que la intersección salga exacta. */
  const quitar=new Map(),pon=new Map();
  /* los salientes de la cara de atrás se ven a trazos: cuentan los círculos ocultos cuyos bordes son líneas vistas en las otras vistas */
  for(const o of nom){const g=M[o],iu=eje(g.U),iv=eje(g.V),iw=eje(g.W),I=info[o];I.sal=I.caras.filter(x=>x.padre&&sale.has(x));
    for(const e of doc.ents){if(e.t!=='C'||doc.capas[e.la]?.lt!=='oculta'||!dentro(g.b,G.bbox(e)))continue;const c=G.regiones([e]).caras[0];if(!c||I.sal.some(x=>x.sil.bb.every((v,i)=>Math.abs(v-c.bb[i])<TOL)))continue;
      const p=aM(g,[c.bb[0],c.bb[1]]),q=aM(g,[c.bb[2],c.bb[3]]);let z=null;for(const k of nom){if(k===o)continue;const h=M[k],i=[eje(h.U),eje(h.V)].includes(iu)?iu:iv,t=cruza(tramos(k,i,iw,p[i],false),tramos(k,i,iw,q[i],false));if(!t.length)continue;const x=z&&cruza(z,t);z=x&&x.length?x:z||t}
      if(!z)continue;const n={...c,padre:{},sil:{outer:c.outer,bb:c.bb}};sale.set(n,z.map(t=>[(t[0]-g.O[iw])*g.W[iw],(t[1]-g.O[iw])*g.W[iw]].sort((a,b)=>a-b)));I.sal.push(n)}}
  for(const k of nom){const f=M[k],iu=eje(f.U),iv=eje(f.V);
    for(const c of info[k].caras){const her=info[k].caras.filter(x=>x!==c&&x.sil===c.sil&&!x.padre);if(c.padre||!her.length)continue;const p=aM(f,[c.bb[0],c.bb[1]]),q=aM(f,[c.bb[2],c.bb[3]]);
      for(const o of nom){if(o===k)continue;const g=M[o],i=[eje(g.U),eje(g.V)].includes(iu)?iu:iv,otro=i===iu?iv:iu,iw=eje(g.W),lo=Math.min(p[i],q[i]),hi=Math.max(p[i],q[i]),W=x=>(x-g.O[iw])*g.W[iw],w=[W(p[otro]),W(q[otro])].sort((a,b)=>a-b);
        const N=info[o].sal.filter(x=>{const a=aM(g,[x.sil.bb[0],x.sil.bb[1]])[i],b=aM(g,[x.sil.bb[2],x.sil.bb[3]])[i],z=sale.get(x);
          return Math.abs(Math.min(a,b)-lo)<TOL&&Math.abs(Math.max(a,b)-hi)<TOL&&(z.some(t=>Math.abs(t[1]-w[1])<TOL&&t[0]>w[0]-TOL)||z.some(t=>Math.abs(t[0]-w[0])<TOL&&t[1]<w[1]+TOL))});
        if(!N.length)continue;
        const en=(b,n)=>b[0]>=n.sil.bb[0]-TOL&&b[1]>=n.sil.bb[1]-TOL&&b[2]<=n.sil.bb[2]+TOL&&b[3]<=n.sil.bb[3]+TOL,borde=v=>Math.abs(v)<TOL||Math.abs(v-M.dim[i])<TOL;
        if(info[o].seg.some(s=>!s.oc&&[lo,hi].some(v=>!borde(v)&&Math.abs(s.a[i]-v)<TOL&&Math.abs(s.b[i]-v)<TOL)&&!N.some(n=>en(G.bbox(s.e),n))))continue; // hay una arista que lo prolonga: es un nervio de verdad
        if(!her.some(x=>!(quitar.get(k)||[]).includes(x)))continue;
        quitar.set(k,[...(quitar.get(k)||[]),c]);for(const n of N){const y=pon.get(n)||{o,it:[]};y.it.push({w,k,otro});pon.set(n,y)}break}}}
  for(const[k,l]of quitar)ops.find(o=>o.id==='v-'+k).caras=info[k].caras.filter(x=>!x.padre&&!l.includes(x)).map(x=>({outer:x.outer,holes:[]}));
  /* cada saliente ocupa su tramo; solo el que nace del cuerpo se prolonga hacia dentro, para que la unión con una superficie curva salga exacta */
  const pisa=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>TOL&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>TOL;
  for(const[n,y]of pon){const g=M[y.o],iw=eje(g.W),v=[];for(const{w,k,otro}of y.it){const bb=G.caja(ops.find(o=>o.id==='v-'+k).caras.flatMap(c=>c.outer)),f=M[k],m=((aM(f,[bb[0],bb[1]])[otro]+aM(f,[bb[2],bb[3]])[otro])/2-g.O[iw])*g.W[iw],sobre=x=>[...pon].some(([u,z])=>u!==n&&z.o===y.o&&pisa(u.sil.bb,n.sil.bb)&&z.it.some(t=>t.w.some(q=>Math.abs(q-x)<TOL)));
      v.push(w[1]>m+TOL?[sobre(w[0])?w[0]:Math.min(m,w[0]),w[1]]:[w[0],sobre(w[1])?w[1]:Math.max(m,w[1])])}
    y.w=junta(v)}
  /* un rebaje que ya no quita nada, porque el cuerpo sin el cuello no llega a esa altura, no se ejecuta */
  for(const y of ops)if(/^t/.test(y.id)){const g=M[y.vista],iw=eje(g.W);for(const k of quitar.keys()){const f=M[k];if(![eje(f.U),eje(f.V)].includes(iw))continue;const h=Math.max(...ops.find(o=>o.id==='v-'+k).caras.flatMap(c=>c.outer).map(p=>(aM(f,p)[iw]-g.O[iw])*g.W[iw]));if(h<=y.w0+TOL)y.nulo=true}}
  /* un taladro que acaba en otro agujero cilíndrico que lo cruza llega hasta su centro: si parase en la tangente, quedaría rebaba */
  const redo=o=>{const l=o.caras.length===1&&o.caras[0].outer,b=l&&G.caja(l);return l&&l.length>40&&Math.abs(b[2]-b[0]-b[3]+b[1])<TOL?{c:aM(M[o.vista],[(b[0]+b[2])/2,(b[1]+b[3])/2]),r:(b[2]-b[0])/2}:null},tal=ops.filter(o=>o.modo==='resta'&&/^Taladro/.test(o.nom)&&!o.base).map(o=>({o,z:redo(o),f:M[o.vista]})).filter(t=>t.z);
  for(const a of tal)for(const b of tal){const iw=eje(a.f.W),jw=eje(b.f.W);if(a===b||iw===jw||b.z.r<a.z.r-TOL)continue;const x=3-iw-jw;if(Math.abs(a.z.c[x]-b.z.c[x])+a.z.r>b.z.r+TOL)continue;const p=(a.z.c[jw]-b.f.O[jw])*b.f.W[jw];if(p<b.o.w0-TOL||p>b.o.w1+TOL)continue;const m=(b.z.c[iw]-a.f.O[iw])*a.f.W[iw],h=Math.sqrt(Math.max(0,b.z.r**2-(Math.abs(a.z.c[x]-b.z.c[x])+a.z.r)**2));
    if(a.o.w0>m+h-TOL&&a.o.w0<m+b.z.r+TOL)a.o.w0=m;if(a.o.w1<m-h+TOL&&a.o.w1>m-b.z.r-TOL)a.o.w1=m}
  let nb=ops.filter(o=>o.base).length;for(const[n,y]of pon){const b=n.sil.bb,r=n.sil.outer.length>40&&Math.abs(b[2]-b[0]-b[3]+b[1])<TOL;y.w.forEach((w,q)=>ops.splice(nb++,0,{id:'x'+y.o[1]+':'+b.map(x=>x.toFixed(1)).join(',')+(q?'-'+q:''),nom:r?`Cilindro Ø${G.num(b[2]-b[0])}`:`Saliente ${G.num(b[2]-b[0])}×${G.num(b[3]-b[1])}`,vista:y.o,modo:'union',caras:[{outer:n.sil.outer,holes:[]}],f:M[y.o],w0:w[0],w1:w[1]}))}
  return{v,M,ops,avisos,fij:bu.fij,cuellos:[...pon].map(([n,y])=>({o:y.o,bb:n.sil.bb}))};
}

/* ---- ejecución ---- */
const alturas=(o,f)=>{let a=Math.min(o.w0,o.w1),b=Math.max(o.w0,o.w1);if(b-a>1e-6&&o.modo==='resta'&&o.vista){if(a<TOL)a-=1;if(b>f.wm-TOL)b+=1}return[a,b]};
const MARCO={b:[0,0],O:[0,0,0],U:[1,0,0],V:[0,1,0],W:[0,0,1]};
function solido(MF,ops,orig){
  const {CrossSection,Manifold}=MF,basura=[],g=x=>(basura.push(x),x);let r=null;
  const limpio=l=>{const r=[];for(const p of l)if(!r.length||d(p,r[r.length-1])>.012)r.push(p);while(r.length>3&&d(r[0],r[r.length-1])<=.012)r.pop();return r.length>2?r:l}; // puntos casi repetidos: darían facetas falsas
  const seccion=caras=>{let s=null;for(const c of caras){const q=g(CrossSection.ofPolygons([c.outer,...c.holes].map(limpio),'EvenOdd'));s=s?g(s.add(q)):q}return s};
  const mat=f=>[...f.U,0,...f.V,0,...f.W,0,...[0,1,2].map(i=>f.O[i]-f.b[0]*f.U[i]-f.b[1]*f.V[i]),1];
  try{
    for(const o of ops){
      if(o.off||o.nulo||!o.caras.length)continue;let m;
      const f=o.f||MARCO;
      if(o.eje){
        const[p,q]=o.eje,t=G.uni(G.sub(q,p));let n=[-t[1],t[0]],lado=0;
        for(const c of o.caras)for(const l of[c.outer]){const a=Math.abs(G.area(l)),z=l.reduce((s,v)=>s+(v[0]-p[0])*n[0]+(v[1]-p[1])*n[1],0)/l.length;lado+=a*z}
        const k=lado<-1e-6?-1:1;n=[n[0]*k,n[1]*k];
        const loc=o.caras.map(c=>({outer:c.outer.map(v=>[(v[0]-p[0])*n[0]+(v[1]-p[1])*n[1],(v[0]-p[0])*t[0]+(v[1]-p[1])*t[1]]),holes:c.holes.map(h=>h.map(v=>[(v[0]-p[0])*n[0]+(v[1]-p[1])*n[1],(v[0]-p[0])*t[0]+(v[1]-p[1])*t[1]]))}));
        m=g(g(seccion(loc).revolve(96,Math.min(360,o.grados||360))).transform([n[0],n[1],0,0,0,0,k,0,t[0],t[1],0,0,p[0],p[1],0,1]));
      }else{
        const[a,b]=alturas(o,f);if(b-a<1e-6)continue;
        m=g(g(seccion(o.caras).extrude(b-a)).translate([0,0,a]));
      }
      m=g(m.transform(mat(f)));
      r=!r?(o.modo==='resta'?null:m):o.modo==='resta'?g(r.subtract(m)):o.modo==='comun'?g(r.intersect(m)):g(r.add(m));
    }
    if(!r||r.isEmpty())return null;
    basura.splice(basura.indexOf(r),1);return r;
  }finally{for(const b of basura)try{b.delete()}catch{}}
}
const malla=m=>{const x=m.getMesh(),n=x.numProp,v=new Float32Array(x.vertProperties.length/n*3);for(let i=0;i<v.length/3;i++)for(let k=0;k<3;k++)v[i*3+k]=x.vertProperties[i*n+k];return{v,t:new Uint32Array(x.triVerts)}};
/* Normales fiables: los triángulos finísimos que dejan las operaciones entre sólidos no tienen orientación propia;
   toman la de la cara vecina por su lado más largo. Devuelve normales y aristas con sus dos caras. */
function caras3D({v,t}){const n=t.length/3,N=new Array(n),LL=new Array(n),fino=[],ar=new Map(),lg=new Int32Array(n),P=i=>[v[i*3],v[i*3+1],v[i*3+2]],cl=(a,b)=>a<b?a*4294967296+b:b*4294967296+a;
  for(let i=0;i<n;i++){const I=[t[i*3],t[i*3+1],t[i*3+2]],[a,b,c]=I.map(P),u=[0,1,2].map(k=>b[k]-a[k]),w=[0,1,2].map(k=>c[k]-a[k]),m=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...m),L=[[a,b],[b,c],[c,a]].map(([p,q])=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])),k=L.indexOf(Math.max(...L));
    lg[i]=k;LL[i]=L;N[i]=l>1e-12?m.map(x=>x/l):null;if(!(l/L[k]>.006))fino.push(i);
    for(let j=0;j<3;j++){const y=cl(I[j],I[(j+1)%3]),z=ar.get(y);z?z.c.push(i):ar.set(y,{a:I[j],b:I[(j+1)%3],c:[i]})}}
  // primero por el lado más largo; si dos finos se miran entre sí, uno sale por el segundo lado, y solo al final por el corto
  const pend=new Set(fino),lado=(i,r)=>[lg[i],...[0,1,2].filter(j=>j!==lg[i]).sort((a,b)=>LL[i][b]-LL[i][a])][r];
  const toma=(r,uno)=>{let hay=false;for(const i of[...pend]){const j=lado(i,r),z=ar.get(cl(t[i*3+j],t[i*3+(j+1)%3])),o=z.c.find(x=>x!==i&&!pend.has(x));if(o!==undefined){N[i]=N[o];pend.delete(i);hay=true;if(uno)break}}return hay};
  while(pend.size&&(toma(0)||toma(1,true)||toma(2,true)));for(const i of pend)N[i]=N[i]||[0,0,1];
  return{N,aristas:[...ar.values()].filter(z=>z.c.length===2)}}
/* masa, c.d.g. e inercias en el c.d.g. ; mm, kg/m3 → kg, mm, kg·m2 */
function masas({v,t},ro){
  let V=0,c=[0,0,0],q=[0,0,0,0,0,0],s=0;const P=i=>[v[i*3],v[i*3+1],v[i*3+2]];
  for(let i=0;i<t.length;i+=3){const a=P(t[i]),b=P(t[i+1]),e=P(t[i+2]);
    const dt=a[0]*(b[1]*e[2]-b[2]*e[1])-a[1]*(b[0]*e[2]-b[2]*e[0])+a[2]*(b[0]*e[1]-b[1]*e[0]);V+=dt/6;
    const u=[0,1,2].map(k=>b[k]-a[k]),w=[0,1,2].map(k=>e[k]-a[k]);s+=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2;
    for(let k=0;k<3;k++)c[k]+=dt/24*(a[k]+b[k]+e[k]);
    [[0,0],[1,1],[2,2],[0,1],[1,2],[0,2]].forEach(([x,y],n)=>q[n]+=dt/120*((a[x]+b[x]+e[x])*(a[y]+b[y]+e[y])+a[x]*a[y]+b[x]*b[y]+e[x]*e[y]))}
  c=c.map(x=>x/V);const m=V*1e-9*ro,Q=(n,x,y)=>(q[n]-V*c[x]*c[y])*1e-15*ro,xx=Q(0,0,0),yy=Q(1,1,1),zz=Q(2,2,2);
  return{V,S:s,m,c,I:[yy+zz,xx+zz,xx+yy],P:[-Q(3,0,1),-Q(4,1,2),-Q(5,0,2)]};
}
Object.assign(S,{abre,caras3D,fija,designa,ROL,marcos,alturas,MARCO,contorno,detectar,vistas,solido,malla,masas,NOM});
}
if(typeof module!=='undefined')module.exports=S;
