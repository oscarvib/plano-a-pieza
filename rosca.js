/* Roscas métricas ISO (perfil de 60°): medidas, símbolo en el plano y hélice en 3D.
   La entidad roscada lleva ros:{k:'int'|'ext',d,p,izq,len,ini}. En 'ext' el diámetro sale de la geometría. */
const Rosca={};
{
const TAB={1.6:[.35,1.25],2:[.4,1.6],2.5:[.45,2.05],3:[.5,2.5],4:[.7,3.3],5:[.8,4.2],6:[1,5],8:[1.25,6.8],10:[1.5,8.5],12:[1.75,10.2],14:[2,12],16:[2,14],18:[2.5,15.5],20:[2.5,17.5],22:[2.5,19.5],24:[3,21],27:[3,24],30:[3.5,26.5],33:[3.5,29.5],36:[4,32],39:[4,35],42:[4.5,37.5],45:[4.5,40.5],48:[5,43],52:[5,47],56:[5.5,50.5],60:[5.5,54.5],64:[6,58]};
const fila=d=>TAB[+d.toFixed(3)];
Rosca.normal=d=>!!fila(d);
Rosca.paso=d=>{const f=fila(d);if(f)return f[0];let p=.35;for(const k of Object.keys(TAB).map(Number).sort((a,b)=>a-b))if(k<=d)p=TAB[k][0];return p};
Rosca.broca=(d,p)=>{const f=fila(d);return f&&Math.abs(f[0]-p)<1e-6?f[1]:+(d-p).toFixed(3)};
Rosca.valida=(d,p)=>p>=.1&&p<=d/3;
Rosca.fondo=(d,p)=>d-1.22687*p; // núcleo del tornillo
Rosca.nombre=(d,p,izq)=>`M${G.num(d)}${Math.abs(Rosca.paso(d)-p)<1e-6?'':'x'+G.num(p)}${izq?' LH':''}`;
/* Con ros.libre el círculo es el agujero que sigue por debajo de la rosca y su diámetro no depende de la métrica.
   Si es menor que la broca, la rosca lleva un escalón: broca hasta donde acaba y cono de 120° hasta el agujero. Devuelve el radio de esa broca, o 0 */
Rosca.grande=e=>{const r=e.ros;if(e.t!=='C'||!r||r.k!=='int'||!r.libre)return 0;const b=Rosca.broca(r.d,r.p)/2;return b>e.r+1e-6?b:0};
/* cambian el agujero o la métrica sin que uno arrastre al otro cuando el agujero es libre */
Rosca.agujero=(e,D)=>{e.r=D/2;if(Math.abs(D-Rosca.broca(e.ros.d,e.ros.p))>1e-6)e.ros.libre=true;else delete e.ros.libre};
Rosca.metrica=(e,d,p)=>{const r=e.ros;if(r.libre){if(d<=e.r*2)return`La métrica tiene que ser mayor que el agujero, que es de Ø${G.num(e.r*2)}.`;r.d=d;r.p=p;Rosca.agujero(e,e.r*2)}else{r.d=d;r.p=p;e.r=Rosca.broca(d,p)/2}return''};
Rosca.tramo=(e,z)=>{const l=e.ros.prof>0?Math.min(e.ros.prof,z[1]-z[0]):z[1]-z[0];return e.abajo?[z[0],z[0]+l]:[z[1]-l,z[1]]};
/* z: altura del agujero; q y rq: dónde acaba el cono y con qué radio; resto: tramo que queda con el diámetro del agujero */
Rosca.escalon=(e,z)=>{const R=Rosca.grande(e);if(!R)return null;const t=Rosca.tramo(e,z),s=e.abajo?1:-1,top=e.abajo?z[0]:z[1],otro=e.abajo?z[1]:z[0],fin=e.abajo?t[1]:t[0],hay=Math.abs(otro-fin);if(hay<1e-6)return{R,top,fin,q:fin,rq:R,todo:true,resto:null};
  const c=Math.min(hay,Taladro.punta(R-e.r)),q=fin+s*c;return{R,top,fin,q,rq:R-c/Taladro.punta(1),resto:hay-c<1e-6?null:e.abajo?[q,otro]:[otro,q]}};
Rosca.rotulo=(d,p,izq,larga,broca,prof,libre)=>Rosca.nombre(d,p,izq)+(larga?' x '+G.num(larga):'')+(libre&&!prof?` / Ø${G.num(broca)} pasante`:'')+(prof?` / Ø${G.num(broca)} x ${G.num(prof)}`:'');
Rosca.eje=(e,doc)=>{const u=G.uni(G.sub(e.p[1],e.p[0]));let m=null;for(const x of doc.ents){if(x.t!=='L'||x.id===e.id||doc.capas[x.la]?.lt!=='eje')continue;const v=G.uni(G.sub(x.p[1],x.p[0]));if(Math.abs(u[0]*v[1]-u[1]*v[0])>1e-4)continue;const w=G.sub(e.p[0],x.p[0]),n=w[0]*-v[1]+w[1]*v[0],d=Math.abs(n);if(d>1e-3&&(!m||d<m.d)){const pie=p=>{const s=(p[0]-x.p[0][0])*v[0]+(p[1]-x.p[0][1])*v[1];return G.add(x.p[0],v,s)};m={d,pie}}}return m};
/* datos resueltos de una entidad roscada */
Rosca.datos=(e,doc)=>{const r=e.ros;if(!r)return null;
  if(e.t==='C')return{...r,d:r.k==='int'?r.d:e.r*2,c:e.c};
  if(e.t!=='L')return null;const x=Rosca.eje(e,doc);if(!x)return null;
  const i=r.ini||0,a=e.p[i],b=e.p[1-i],L=G.dist(a,b),len=Math.min(r.len||L,L);return{...r,d:x.d*2,a,t:G.uni(G.sub(b,a)),o:x.pie(a),len,todo:len>L-1e-6}};
Rosca.simbolo=(e,doc)=>{const q=Rosca.datos(e,doc);if(!q||!doc.capas.rosca||doc.capas.rosca.off)return[];const la='rosca';
  const gr=Rosca.grande(e);
  if(q.c)return[...(gr?[G.C(q.c,gr,e.abajo&&doc.capas.oculta?'oculta':e.la)]:[]),{...G.A(q.c,(q.k==='int'?q.d:Rosca.fondo(q.d,q.p))/2,G.TAU*.265,G.TAU*.01,la)}];
  const n=G.uni(G.sub(q.a,q.o)),r=Rosca.fondo(q.d,q.p)/2,o=[];for(const s of[1,-1]){const x=G.add(q.o,n,s*r);o.push(G.L(x,G.add(x,q.t,q.len),la))}
  if(!q.todo){const x=G.add(q.o,q.t,q.len);o.push({...G.L(G.add(x,n,q.d/2),G.add(x,n,-q.d/2),la),gr:.5})}return o};

/* operaciones 3D: busca en la lista a qué profundidad está cada agujero o cilindro */
Rosca.ops=(doc,ops,M,ciegos)=>{const sal=[],avisos=[];
  for(const e of doc.ents){const q=Rosca.datos(e,doc);if(!e.ros)continue;if(!q){avisos.push('Una rosca exterior se ha quedado sin línea de eje paralela en el plano.');continue}
    const nom='Rosca '+Rosca.nombre(q.d,q.p,q.izq),pon=(f,w0,w1,n=0,hz)=>sal.push({ent:e.id,hz,id:'r-'+e.id+(n?'-'+n:''),nom,auto:true,rosca:q,f,w0,w1,modo:'rosca'});
    if(!Rosca.valida(q.d,q.p)){avisos.push(`${nom}: el paso no cuadra con el diámetro.`);continue}
    if(!q.c){let f=null;if(M)for(const k of['planta','alzado','perfil']){const g=M[k];if(g&&q.a[0]>=g.b[0]-.05&&q.a[0]<=g.b[2]+.05&&q.a[1]>=g.b[1]-.05&&q.a[1]<=g.b[3]+.05)f=g}pon(f,0,q.len);continue}
    const larga=(f,z,n)=>{const t=q.k==='int'?Rosca.tramo(e,z):z,x=Rosca.escalon(e,z);
      if(x){const m=f||S.MARCO,O=[0,1,2].map(i=>m.O[i]+(e.c[0]-m.b[0])*m.U[i]+(e.c[1]-m.b[1])*m.V[i]),pol=[[0,x.q],...(x.todo?[]:[[x.rq,x.q]]),[x.R,x.fin],[x.R,x.top],[0,x.top]];if(G.area(pol)<0)pol.reverse();
        sal.push({id:'b-'+e.id+(n?'-'+n:''),ent:e.id,nom:`Broca Ø${G.num(x.R*2)} para ${Rosca.nombre(q.d,q.p,q.izq)}`,esc:true,auto:true,modo:'resta',eje:[[0,0],[0,1]],grados:360,caras:[{outer:pol,holes:[]}],f:{b:[0,0],O,U:m.U,V:m.W,W:m.V.map(v=>-v)},w0:t[0],w1:t[1]})}
      pon(f,t[0],t[1],n,z)};
    const cg=ciegos&&ciegos.get(e.id);if(cg&&q.k==='int'){larga(cg.f,cg.z,0);continue}
    const b=G.bbox(e),es=l=>{const c=G.caja(l);return l.length>40&&c.every((v,i)=>Math.abs(v-b[i])<.05)};let n=0;const tr=[];
    for(const o of ops){if(o.off||o.eje||!o.caras)continue;const fuera=o.caras.some(c=>es(c.outer)),hueco=o.caras.some(c=>c.holes.some(es));
      const z=[Math.min(o.w0,o.w1),Math.max(o.w0,o.w1)];
      if(q.k==='int'){if((fuera&&o.modo==='resta'&&!/^t/.test(o.id))||(hueco&&o.modo!=='resta'))tr.push({f:o.f,z:o.dudosa?[z[0],(ops.find(x=>!x.off&&x.modo==='resta'&&/^t/.test(x.id)&&x.f===o.f&&x.caras.some(c=>c.holes.some(es)))||{w0:z[1]}).w0]:z})}
      else if(fuera&&!hueco&&o.modo!=='resta'&&!o.base&&!/^x/.test(o.id))tr.push({f:o.f,z});
      else if(hueco&&o.modo==='resta'){const s=ops.find(x=>x!==o&&!x.off&&x.modo==='resta'&&/^t/.test(x.id)&&x.f===o.f&&x.caras.some(c=>es(c.outer)));tr.push({f:o.f,z:[z[0],s?s.w0:z[1]]})}}
    // un mismo agujero repartido en extrusiones que se tocan es una sola rosca
    tr.sort((a,b)=>a.z[0]-b.z[0]);const un=[];for(const t of tr){const u=un[un.length-1];if(u&&u.f===t.f&&t.z[0]<=u.z[1]+.01)u.z[1]=Math.max(u.z[1],t.z[1]);else un.push({f:t.f,z:[...t.z]})}
    for(const t of un)larga(t.f,t.z,n++);
    if(!un.length)avisos.push(`${nom}: ese círculo todavía no forma parte de ningún sólido.`)}
  return{ops:sal,avisos}};
/* símbolo de las roscas vistas de frente en las demás vistas: trazos finos si van ocultas, línea fina en corte o al exterior */
const entorno=(doc,reg)=>{const v=S.detectar(doc,reg);return v&&S.marcos(v)};
const ix=v=>v.findIndex(x=>x),en=(b,c,t=.05)=>c[0]>=b[0]-t&&c[1]>=b[1]-t&&c[2]<=b[2]+t&&c[3]<=b[3]+t;
const lados=(M,e)=>{const k=['planta','alzado','perfil'].find(k=>M[k]&&en(M[k].b,G.bbox(e)));if(!k)return null;const f=M[k],c=[0,1,2].map(i=>f.O[i]+(e.c[0]-f.b[0])*f.U[i]+(e.c[1]-f.b[1])*f.V[i]),iw=ix(f.W);
  return{k,f,c,iw,otras:['planta','alzado','perfil'].filter(o=>o!==k&&M[o]).map(o=>{const g=M[o],eu=ix(g.U),ev=ix(g.V),i=eu===iw?ev:eu;return{g,i,n:o,pt:(a,w)=>{const m=[...c];m[i]=a;m[iw]=w;return[g.b[0]+(m[eu]-g.O[eu])*g.U[eu],g.b[1]+(m[ev]-g.O[ev])*g.V[ev]]}}})}};
const paralela=(e,a,b)=>{const u=G.uni(G.sub(b,a));return e.t==='L'&&e.p.every(p=>Math.abs((p[0]-a[0])*u[1]-(p[1]-a[1])*u[0])<.05)&&G.dist(...e.p)>.05};
/* huecos del sólido y cómo se ven en las demás vistas: sirve para que el rayado de un corte los respete */
Rosca.huecos=(doc,reg,lista)=>{const M=entorno(doc,reg),sal=[];if(!M||!lista)return{M,huecos:sal};const vis=new Set();
  const pon=(id,nom,bb,f,z,ex={})=>{const k=['planta','alzado','perfil'].find(k=>M[k]&&en(M[k].b,bb));if(!k||(!f&&k!=='planta'))return;const m=id+'|'+z.map(v=>v.toFixed(2));if(vis.has(m))return;vis.add(m);const g=M[k],iw=ix(g.W),a=aModelo(g,[bb[0],bb[1]]),b=aModelo(g,[bb[2],bb[3]]),alt=w=>g.O[iw]+w*g.W[iw];
    for(const o of['planta','alzado','perfil']){if(o===k||!M[o])continue;const v=M[o],eu=ix(v.U),ev=ix(v.V),i=eu===iw?ev:eu,pt=(p,w)=>{const m=[0,0,0];m[i]=p;m[iw]=alt(w);return[v.b[0]+(m[eu]-v.O[eu])*v.U[eu],v.b[1]+(m[ev]-v.O[ev])*v.V[ev]]},l=Math.min(a[i],b[i]),h=Math.max(a[i],b[i]);
      const pol=ex.p===undefined?[pt(l,z[0]),pt(h,z[0]),pt(h,z[1]),pt(l,z[1])]:(()=>{const t=ex.fin===z[0]?z[1]:z[0];return[pt(l,t),pt(l,ex.fin),pt((l+h)/2,ex.p),pt(h,ex.fin),pt(h,t)]})();
      const x=ex.e&&Rosca.escalon(ex.e,z);let lad=[[pt(l,z[0]),pt(l,z[1])],[pt(h,z[0]),pt(h,z[1])]];
      if(x){const m=(l+h)/2,r=(h-l)/2,per=[[x.R,x.top],[x.R,x.fin],...(x.todo?[]:[[x.rq,x.q]])];if(ex.p!==undefined)per.push([x.todo?x.R:r,ex.fin],[0,ex.p]);else if(x.resto)per.push([r,x.top===z[0]?z[1]:z[0]]);pol.length=0;pol.push(...per.map(([a,w])=>pt(m-a,w)),...per.reverse().map(([a,w])=>pt(m+a,w)));lad=x.resto?lad.map((_,i)=>x.resto.map(w=>pt(i?h:l,w))):[]}
      sal.push({id,nom,vista:o,pol,ciego:ex.p!==undefined,ros:/^Rosca/.test(nom),red:!!cir(bb),eje:[pt((l+h)/2,z[0]),pt((l+h)/2,z[1])],lados:[...lad,...z.filter(w=>w>.05&&w<g.wm-.05).map(w=>[pt(l,w),pt(h,w)])]})}};
  const cir=bb=>doc.ents.find(e=>e.t==='C'&&doc.capas[e.la].con&&G.bbox(e).every((v,i)=>Math.abs(v-bb[i])<.05)),nombre=(bb,e)=>e?(e.ros?'Rosca '+Rosca.nombre(e.ros.d||e.r*2,e.ros.p):'Taladro Ø'+G.num(e.r*2)):`Hueco ${G.num(bb[2]-bb[0])}×${G.num(bb[3]-bb[1])}`;
  for(const o of lista){if(o.off||o.rosca)continue;
    if(o.ciego){const e=doc.ents.find(x=>x.id===o.ent);if(e)pon(e.id,nombre(0,e),G.bbox(e),lista.length&&M?{}:null,[o.w0,o.w1],{e,fin:o.fin,p:o.p});continue}
    if(o.eje)continue;const z=[Math.min(o.w0,o.w1),Math.max(o.w0,o.w1)];
    if(o.dudosa){const t=lista.find(x=>!x.off&&x.modo==='resta'&&/^t/.test(x.id)&&x.f===o.f&&x.caras.some(c=>c.holes.some(h=>G.caja(h).every((v,i)=>Math.abs(v-G.caja(o.caras[0].outer)[i])<.05))));if(t)z[1]=t.w0}
    if(o.modo==='resta'){if(/^t/.test(o.id)&&o.auto)continue;for(const c of o.caras){const bb=G.caja(c.outer),e=cir(bb);pon(e?e.id:o.id,nombre(bb,e),bb,o.f,z,{e})}}
    else if(!o.base)for(const c of o.caras)for(const h of c.holes){const bb=G.caja(h),igual=l=>G.caja(l).every((v,i)=>Math.abs(v-bb[i])<.05);
      if(lista.some(x=>!x.off&&!x.eje&&!x.rosca&&x.modo!=='resta'&&x.caras.some(k=>igual(k.outer))&&Math.min(x.w0,x.w1)<z[1]-.01&&Math.max(x.w0,x.w1)>z[0]+.01))continue; // lo rellena otra extrusión
      const e=cir(bb);pon(e?e.id:'z'+bb.map(v=>v.toFixed(1)),nombre(bb,e),bb,o.f,z,{e})}}
  return{M,huecos:sal}};
const aModelo=(f,p)=>[0,1,2].map(i=>f.O[i]+(p[0]-f.b[0])*f.U[i]+(p[1]-f.b[1])*f.V[i]);
/* qué corta cada rayado: {quita: rayado→polígonos, cortes: hueco|vista, ocultas que pasan a vistas, aristas que faltan} */
Rosca.cortes=(doc,reg,lista)=>{const r={quita:new Map(),de:new Map(),si:new Map(),cortes:new Set(),llenas:new Set(),lineas:[]};if(!doc.ents.some(e=>e.t==='H'))return r;const{M,huecos}=Rosca.huecos(doc,reg,lista);r.M=M;
  for(const e of doc.ents){if(e.t!=='H')continue;const k=M&&['planta','alzado','perfil'].find(k=>M[k]&&en(M[k].b,G.bbox(e)));if(!k)continue;
    const toca=h=>{const b=G.caja(h.pol),t=[.5,.2,.8].flatMap(x=>[.5,.2,.8].map(y=>[b[0]+(b[2]-b[0])*x+1e-4,b[1]+(b[3]-b[1])*y+1e-4]));return t.some(p=>e.loops.reduce((s,l)=>s^G.pip(l,p),0))};
    const mios=huecos.filter(h=>h.vista===k&&(toca(h)||h.pol.length>4&&e.loops.length>0&&toca({pol:h.pol.slice(0,3)})));r.de.set(e.id,mios);let si;if(e.sin)si=mios.filter(h=>!e.sin.includes(h.id));
    else{ // un corte pasa por uno solo de los huecos que se tapan entre sí; se propone el roscado o el ciego
      si=[];const pisa=(a,b)=>{const p=G.caja(a.pol),q=G.caja(b.pol),x=Math.min(p[2],q[2])-Math.max(p[0],q[0])>.01&&Math.min(p[3],q[3])-Math.max(p[1],q[1])>.01;return x&&!(p.every((v,i)=>Math.abs(v-q[i])<.01)&&a.ciego===b.ciego)};
      for(const h of[...mios].sort((a,b)=>(b.ros*2+b.ciego)-(a.ros*2+a.ciego)))if(!si.some(x=>x.id!==h.id&&pisa(x,h)))si.push(h)}
    r.si.set(e.id,new Set(si.map(h=>h.id)));r.quita.set(e.id,si.map(h=>h.pol));
    for(const h of si){r.cortes.add(h.id+'|'+k);for(const[a,b]of h.lados){let hay=h.ciego;for(const x of doc.ents)if(x.t==='L'&&doc.capas[x.la]&&paralela(x,a,b)&&en(M[k].b,G.bbox(x))){if(doc.capas[x.la].lt==='oculta'){r.llenas.add(x.id);hay=true}else if(doc.capas[x.la].con)hay=true}
      if(!hay&&!r.lineas.some(x=>G.dist(x.p[0],a)<.01&&G.dist(x.p[1],b)<.01))r.lineas.push(G.L(a,b,'cont'))}}}
  return r};
/* aristas ocultas y ejes de cualquier hueco en las vistas donde nadie los ha dibujado */
Rosca.ocultas=(doc,reg,lista,cor)=>{const o=[],{M,huecos}=Rosca.huecos(doc,reg,lista);if(!M)return o;const ya=(l,a,b)=>l.some(x=>x.t==='L'&&(G.dist(x.p[0],a)<.02&&G.dist(x.p[1],b)<.02||G.dist(x.p[0],b)<.02&&G.dist(x.p[1],a)<.02));
  for(const h of huecos){if(cor.secc&&cor.secc.has(h.vista)&&!cor.cortes.has(h.id+'|'+h.vista))continue; // el corte no pasa por él
    const b=M[h.vista].b,de=doc.ents.filter(x=>x.t==='L'&&doc.capas[x.la]&&en(b,G.bbox(x),12));
    if(h.red){const[p,q]=h.eje,u=G.uni(G.sub(q,p)),a=G.add(p,u,-4),c=G.add(q,u,4);if(!de.some(x=>doc.capas[x.la].lt==='eje'&&paralela(x,p,q))&&!ya(o,a,c))o.push(G.L(a,c,doc.capas.eje?'eje':'oculta'))}
    if(h.ros||h.ciego||cor.cortes.has(h.id+'|'+h.vista))continue; // estos ya tienen su propio dibujo
    for(const[p,q]of h.lados)if(!de.some(x=>(doc.capas[x.la].con||doc.capas[x.la].lt==='oculta')&&paralela(x,p,q))&&!ya(o,p,q))o.push(G.L(p,q,'oculta'))}
  return o};
Rosca.enVistas=(doc,reg,lista,cor)=>{const o=[];if(!doc.ents.some(e=>(e.ros||e.prof>0)&&e.t==='C'))return o;const M=entorno(doc,reg);if(!M||!doc.capas.rosca||doc.capas.rosca.off)return o;
  for(const e of doc.ents){if(!(e.ros||e.prof>0)||e.t!=='C')continue;const q=Rosca.datos(e,doc),L=lados(M,e);if(!L)continue;
    const ci=(lista||[]).find(r=>r.ciego&&!r.off&&r.ent===e.id),alt=w=>L.f.O[L.iw]+w*L.f.W[L.iw];
    if(ci)for(const v of L.otras){const corte=cor.cortes.has(e.id+'|'+v.n),la=corte?'cont':'oculta',c=L.c[v.i],ex=Rosca.escalon(e,[ci.w0,ci.w1]),b=ex?ex.q:ci.fin===ci.w0?ci.w1:ci.w0,P=(a,w)=>v.pt(c+a,alt(w));
      o.push(G.L(P(-e.r,b),P(-e.r,ci.fin),la),G.L(P(e.r,b),P(e.r,ci.fin),la),G.L(P(-e.r,ci.fin),P(e.r,ci.fin),la),G.L(P(-e.r,ci.fin),P(0,ci.p),la),G.L(P(e.r,ci.fin),P(0,ci.p),la))}
    if(!q)continue;
    for(const r of lista||[]){if(!r.rosca||r.off||r.ent!==e.id||(!r.f&&L.k!=='planta'))continue;
      const z=[r.w0,r.w1].map(alt),hw=r.hz||[r.w0,r.w1],hz=hw.map(alt),x=Rosca.escalon(e,hw),hr=x?x.resto&&x.resto.map(alt):hz;
      for(const v of L.otras){const corte=cor.cortes.has(e.id+'|'+v.n),la=q.k==='ext'||corte?'rosca':'oculta',R=(q.k==='ext'?Rosca.fondo(q.d,q.p):q.d)/2,c=L.c[v.i];
        for(const s of[-1,1]){o.push(G.L(v.pt(c+s*R,z[0]),v.pt(c+s*R,z[1]),la));
          if(x){const l2=corte?'cont':'oculta',P=(a,w)=>v.pt(c+a,alt(w));o.push({...G.L(P(s*x.R,x.top),P(s*x.R,x.fin),l2),aris:corte});if(!x.todo)o.push(G.L(P(s*x.R,x.fin),P(s*x.rq,x.q),l2));if(s>0&&!x.todo)o.push(G.L(P(-x.R,x.fin),P(x.R,x.fin),l2),G.L(P(-x.rq,x.q),P(x.rq,x.q),l2))}
          if(q.k==='int'&&!ci&&hr){const a=v.pt(c+s*e.r,hr[0]),b=v.pt(c+s*e.r,hr[1]);if(!doc.ents.some(x=>doc.capas[x.la]&&(doc.capas[x.la].con||doc.capas[x.la].lt==='oculta')&&paralela(x,a,b)))o.push({...G.L(a,b,corte?'cont':'oculta'),aris:corte})}}
        ['w0','w1'].forEach((n,j)=>{if(Math.abs(z[j]-hz[j])>.01)o.push({...G.L(v.pt(c-q.d/2,z[j]),v.pt(c+q.d/2,z[j]),la),gr:corte||q.k==='ext'?.5:undefined})})}}}
  return o};
/* círculos cuyo centro cae en el plano de corte de una vista: se dibujan como cortados */
/* taladros y roscas por los que pasa la línea de un corte quebrado */
Rosca.enLinea=(doc,M,k,c)=>{const tr=Corte.tramos(M,k,c);if(!tr)return[];const f=M[k],D=Corte.vert(M,k,c)?f.V:f.U,is=ix(D),iw=ix(f.W);return doc.ents.filter(e=>{if(e.t!=='C'||!doc.capas[e.la].con)return false;const L=lados(M,e);if(!L||L.k===k||L.iw===iw)return false;const t=(L.c[is]-f.O[is])*D[is],w=(L.c[iw]-f.O[iw])*f.W[iw];return tr.some(q=>t>=q.a&&t<=q.b&&Math.abs(q.w-w)<.05)}).map(e=>e.id)};
Rosca.enPlano=(doc,M,k,pos)=>doc.ents.filter(e=>{if(e.t!=='C'||!doc.capas[e.la].con)return false;const L=lados(M,e);return L&&L.k!==k&&ix(M[L.k].W)!==ix(M[k].W)&&Math.abs(L.c[ix(M[k].W)]-pos)<.05}).map(e=>e.id);
/* al roscar un taladro ya dibujado, lleva sus aristas de las otras vistas a la broca nueva */
Rosca.ajusta=(doc,reg,es)=>{const M=entorno(doc,reg);if(!M)return;const mov=new Map();
  const quita=new Set();for(const{e,r0}of es){const solo=e.prof||Rosca.grande(e);if(Math.abs(e.r-r0)<1e-6&&!solo)continue;const L=lados(M,e);if(!L)continue;
    for(const v of L.otras){const c=L.c[v.i];if(doc.ents.some(x=>{if(x.t!=='C'||x===e||!doc.capas[x.la].con||Math.abs(x.r-r0)>.05||!en(L.f.b,G.bbox(x)))return false;const y=lados(M,x);return y&&Math.abs(y.c[v.i]-c)<.05}))continue; // otro taladro sin roscar comparte esas líneas
      for(const s of[-1,1]){const a=v.pt(c+s*r0,0),b=v.pt(c+s*r0,1),d=G.sub(v.pt(c+s*e.r,0),a);for(const x of doc.ents)if(doc.capas[x.la].lt==='oculta'&&!mov.has(x)&&en(v.g.b,G.bbox(x))&&paralela(x,a,b))solo?quita.add(x):mov.set(x,d)}}}
  if(quita.size)doc.ents=doc.ents.filter(x=>!quita.has(x)); // un taladro ciego se dibuja solo en las otras vistas
  for(const[x,d]of mov)x.p=x.p.map(p=>G.add(p,d))};
/* aplica las hélices sobre el sólido; devuelve uno nuevo */
Rosca.talla=(MF,s,ops)=>{const{CrossSection,Manifold}=MF,ba=[],g=x=>(ba.push(x),x);let r=s;const vueltas=ops.reduce((a,o)=>a+Math.abs(o.w1-o.w0)/o.rosca.p,0),N=vueltas>160?24:vueltas>70?32:48;
  try{for(const o of ops){const q=o.rosca,w0=Math.min(o.w0,o.w1),len=Math.abs(o.w1-o.w0);if(o.off||len<1e-3)continue;
    const prof=(q.k==='int'?.54127:.61343)*q.p,c=1/16,b=c+prof/q.p*Math.tan(Math.PI/6),R=q.d/2;
    const us=[...Array(N)].map((_,i)=>i/N).concat([c,1-c,b,1-b]).sort((x,y)=>x-y).filter((x,i,v)=>!i||x-v[i-1]>1e-4);
    const poli=us.map(u=>{const k=Math.min(u,1-u),z=k<=c?R:k>=b?R-prof:R-prof*(k-c)/(b-c);return G.pol([0,0],z,u*G.TAU)});
    let m=g(g(CrossSection.ofPolygons([poli])).extrude(len,Math.max(1,Math.ceil(len/q.p*N/2)),360*len/q.p));
    if(q.izq)m=g(m.mirror([1,0,0]));
    if(q.k==='ext')m=g(g(Manifold.cylinder(len,R*1.02+.02,-1,96)).subtract(m));
    const f=o.f||S.MARCO,A=(x,y,w)=>[0,1,2].map(i=>f.O[i]+(x-f.b[0])*f.U[i]+(y-f.b[1])*f.V[i]+w*f.W[i]),D=(x,y,w)=>[0,1,2].map(i=>x*f.U[i]+y*f.V[i]+w*f.W[i]);
    if(q.c)m=g(m.transform([...f.U,0,...f.V,0,...f.W,0,...A(q.c[0],q.c[1],w0),1]));
    else{const n=G.uni(G.sub(q.a,q.o)),k=q.t[0]*n[1]-q.t[1]*n[0],p=G.add(q.o,q.t,w0);m=g(m.transform([...D(n[0],n[1],0),0,...D(0,0,k),0,...D(q.t[0],q.t[1],0),0,...A(p[0],p[1],o.f?f.wm/2:0),1]))}
    const v=r.subtract(m);if(r!==s)ba.push(r);r=v}
    return r}finally{for(const b of ba)try{b.delete()}catch{}}};
}
if(typeof module!=='undefined')module.exports=Rosca;
