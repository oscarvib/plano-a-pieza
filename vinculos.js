/* Medidas iguales y vinculadas. Al dibujar, el cursor se para en diámetros y longitudes que ya existen; al hacer clic
   queda e.lg = id del objeto que manda. Si cambia el que manda (o una cota de cualquiera), cambian todos;
   si se fuerza la medida de uno vinculado, se suelta. */
const Vinc={};
{
const L=e=>e.t==='L',val=e=>L(e)?G.dist(...e.p):e.r,clase=e=>L(e)?'L':e.t==='C'||e.t==='A'?'C':'';
const sirve=e=>{const c=App.doc.capas[e.la];return clase(e)&&c&&(c.con||c.lt==='oculta')&&!e.ab};
Vinc.val=val;
Vinc.manda=(d,e)=>{let r=e,n=0;while(r.lg&&n++<9){const x=d.ents.find(y=>y.id===r.lg);if(!x)break;r=x}return r};
Vinc.grupo=(d,e)=>{const k=e.lg||e.id;return d.ents.filter(x=>x.id===k||x.lg===k)};
Vinc.une=(d,e,ref)=>{const m=Vinc.manda(d,ref);if(m.id===e.id||clase(m)!==clase(e)||m.ros||e.ros)return false;for(const x of d.ents)if(x.lg===e.id)x.lg=m.id;e.lg=m.id;return true};
const nom=e=>L(e)?`línea de ${G.num(val(e))}`:e.t==='A'?`arco R${G.num(e.r)}`:`círculo Ø${G.num(e.r*2)}`;
Vinc.nombre=nom;

/* ---- parada al dibujar. r.igual: 'r' radio, 'd' diámetro, 'l' línea, 'c' rectángulo ---- */
Vinc.para=(r,pt,m)=>{App.igual=null;if(!App.igu||!r||!r.igual||!r.base||App.bloq)return pt;const b=r.base,t=8/App.v.z,fijo=App.snap&&['Extremo','Intersección','Centro','Inserción'].includes(App.snap.k),es=visibles().filter(sirve);
  const cerca=(l,v)=>{let q=null;for(const e of l){const d=Math.abs(val(e)-v);if(d<t&&(!q||d<q.d-1e-6||(d<q.d+1e-6&&!e.lg&&q.e.lg)))q={e,d}}return q&&q.e};
  if(fijo)return pt;
  if(r.igual==='r'||r.igual==='d'){const k=r.igual==='d'?2:1,d=G.dist(b,m);if(d<t)return pt;let q=null;for(const e of es)if(!L(e)&&!e.ros&&!(G.dist(e.c,b)<1e-6&&App.doc.ents.length>1&&e.t==='C')){const x=Math.abs(e.r*k-d);if(x<t&&(!q||x<q.x-1e-6||(x<q.x+1e-6&&!e.lg&&q.e.lg)))q={e,x}}
    if(!q)return pt;App.igual={r:q.e};App.snap=null;App.guias=[];return G.add(b,G.uni(G.sub(m,b)),q.e.r*k)}
  const ls=es.filter(e=>L(e)&&val(e)>1e-3);
  if(r.igual==='c'){const p=[...pt],o={};for(const a of[0,1]){if(App.guias.some(g=>g.ax===a))continue;const e=cerca(ls.filter(e=>Math.abs(e.p[0][1-a]-e.p[1][1-a])<1e-6),Math.abs(m[a]-b[a]));if(e){p[a]=b[a]+Math.sign(m[a]-b[a])*val(e);o[a?'alto':'ancho']=e}}if(o.ancho||o.alto){App.igual=o;App.snap=null}return p}
  // línea: primero la dirección paralela a otra, luego la longitud
  const d=G.sub(m,b),D=Math.hypot(...d);if(D<t)return pt;let u=null,par=null;const exa=G.sub(pt,b);
  if(Math.abs(exa[0])<1e-9||Math.abs(exa[1])<1e-9)u=G.uni(exa);
  else{let mej=t;for(const e of ls){const v=G.uni(G.sub(e.p[1],e.p[0])),c=Math.abs(d[0]*v[1]-d[1]*v[0]);if(c<mej-1e-9){const s=d[0]*v[0]+d[1]*v[1];if(Math.abs(s)<D*.5)continue;mej=c;u=[v[0]*Math.sign(s),v[1]*Math.sign(s)];par=e}}}
  if(!u)return pt;const s=d[0]*u[0]+d[1]*u[1],e=cerca(ls.filter(e=>{const v=G.uni(G.sub(e.p[1],e.p[0]));return Math.abs(v[0]*u[1]-v[1]*u[0])<1e-5}),s);
  if(e&&!(App.guias.length>1)){App.igual={l:e};App.snap=null;return G.add(b,u,val(e))}
  if(par&&!App.guias.length&&!App.snap){App.igual={par};return G.add(b,u,s)}return pt};
Vinc.texto=q=>q.txt?q.txt:q.cota?'Alineada':q.fila||q.columna?'En '+[q.fila&&'fila',q.columna&&'columna'].filter(Boolean).join(' y '):q.par?'Paralela':[q.r&&`= Ø${G.num(q.r.r*2)}`,q.l&&`= ${G.num(val(q.l))}`,q.ancho&&`ancho = ${G.num(val(q.ancho))}`,q.alto&&`alto = ${G.num(val(q.alto))}`].filter(Boolean).join(' · ');

/* ---- cambiar la medida de un objeto moviendo lo que está unido a él, como si tuviera una cota ---- */
Vinc.pon=(id,v)=>{const e=App.doc.ents.find(x=>x.id===id);if(!e||!(v>0))return false;if(Math.abs(val(e)-v)<1e-7)return true;
  // línea inclinada con un extremo suelto: basta con estirarla por ese extremo
  if(L(e)&&Math.abs(e.p[0][0]-e.p[1][0])>1e-6&&Math.abs(e.p[0][1]-e.p[1][1])>1e-6){const libre=i=>!App.doc.ents.some(x=>x!==e&&'LA'.includes(x.t)&&G.ends(x).some(p=>G.dist(p,e.p[i])<1e-3));const i=libre(1)?1:libre(0)?0:-1;if(i>=0){const a=G.clone(e);e.p[i]=G.add(e.p[1-i],G.uni(G.sub(e.p[i],e.p[1-i])),v);asocia([[a,e]],new Set());App.reg=null;return true}}
  const q=L(e)?{k:'ali',p:[e.p[0],e.p[1],G.add(e.p[0],[0,1])]}:{k:'rad',p:[e.c,G.pol(e.c,e.r,.7),G.pol(e.c,e.r*1.5,.7)]};let r=null;
  if(!e.ros)try{r=Medidas.cambia({...App.doc,ents:[...App.doc.ents,{id:'tmp#',t:'D',la:'cota',...JSON.parse(JSON.stringify(q))}]},'tmp#',v)}catch(x){console.error(x)}
  if(r&&!r.error&&Math.abs(val(r.doc.ents.find(x=>x.id===id))-v)<1e-3){r.doc.ents=r.doc.ents.filter(x=>x.id!=='tmp#');App.doc=r.doc;App.reg=null;return true}
  if(L(e))return false;const a=G.clone(e);e.r=v;asocia([[a,e]],new Set());return true};

/* ---- se revisa al terminar cada orden. App.edita: el cambio viene de tocar una medida, no de recortar o empalmar ---- */
Vinc.repasa=()=>{const ed=App.edita;App.edita=false;if(!App.doc.ents.some(e=>e.lg))return;let antes=null;try{antes=new Map((Hist.ult?JSON.parse(Hist.ult).ents:[]).filter(clase).map(e=>[e.id,val(e)]))}catch{antes=new Map()}
  const E=()=>new Map(App.doc.ents.map(e=>[e.id,e])),nuevoJefe=l=>{if(!l.length)return;const m=l[0];delete m.lg;for(const x of l.slice(1))x.lg=m.id};let I=E();
  for(const e of App.doc.ents)if(e.lg){const m=Vinc.manda(App.doc,e);if(m.id!==e.id)e.lg=m.id===e.lg?e.lg:m.lg||m.id}
  const gr=new Map();for(const e of App.doc.ents)if(e.lg){if(e.ros){delete e.lg;continue}gr.has(e.lg)?gr.get(e.lg).push(e.id):gr.set(e.lg,[e.id])}
  let sueltos=0;
  for(const[k,ids]of gr){const m=I.get(k),l=ids.map(i=>I.get(i));if(!m||m.ros||clase(m)!==clase(l[0])){nuevoJefe(l);continue}
    const mal=l.filter(e=>Math.abs(val(e)-val(m))>1e-4);if(!mal.length)continue;const movio=e=>antes.has(e.id)&&Math.abs(antes.get(e.id)-val(e))>1e-4;
    if(!movio(m)){for(const e of mal){delete e.lg;sueltos++}continue}
    if(!ed){const q=l.filter(e=>mal.includes(e)&&!movio(e));for(const e of l)if(!q.includes(e)&&mal.includes(e))delete e.lg;nuevoJefe(q);continue}
    const v=val(m);for(const e of mal){if(!Vinc.pon(e.id,v)){const x=App.doc.ents.find(y=>y.id===e.id);if(x){delete x.lg;sueltos++}}}
    I=E();for(const i of ids){const e=I.get(i),j=I.get(k);if(e&&e.lg&&Math.abs(val(e)-val(j))>1e-4){delete e.lg;sueltos++}}}
  if(sueltos&&ed!==false)setTimeout(()=>aviso(sueltos===1?'Esa medida ya no está vinculada.':`${sueltos} medidas han dejado de estar vinculadas.`),0)};

/* ---- panel ---- */
Vinc.panel=e=>{const d=App.doc,k=[];if(e.lg){const m=Vinc.manda(d,e);k.push(h('p',{className:'nota'},`Vinculado: igual que ${L(m)?'la':'el'} ${nom(m)}. Si escribes otra medida, se suelta.`),
    h('div',{className:'fila'},h('button',{className:'bt',title:'Selecciona el objeto que manda en esta medida',onclick:()=>{App.sel.clear();App.sel.add(m.id);selCambia()}},'Ver el que manda'),h('button',{className:'bt',onclick:()=>{delete e.lg;guardarHist()}},'Desvincular')))}
  else{const n=d.ents.filter(x=>x.lg===e.id).length;if(n)k.push(h('p',{className:'nota'},`Manda sobre ${n} ${L(e)?(n>1?'líneas vinculadas':'línea vinculada'):(n>1?'círculos o arcos vinculados':'círculo o arco vinculado')}: si lo cambias, ${n>1?'cambian':'cambia'} también.`))}
  return k};
/* campo de medida: en gris si está vinculada; al forzar otra, se suelta */
Vinc.campo=(l,e,k)=>{const c=campo(l,val(e)*k,v=>{v=Math.max(1e-3,v/k);const x=App.doc.ents.find(y=>y.id===e.id);App.edita=true;const c=App.doc.capas[x.la];if(x.lg){delete x.lg;setTimeout(()=>aviso('Medida forzada: ya no está vinculada.'),0)}
    if(c.con&&Vinc.pon(x.id,v))return;const y=App.doc.ents.find(z=>z.id===e.id),a=G.clone(y);if(L(y))y.p[1]=G.add(y.p[0],G.uni(G.sub(y.p[1],y.p[0])),v);else y.r=v;asocia([[a,y]],new Set())});
  if(e.lg){const i=c.lastChild;i.classList.add('vinc');i.title='Medida vinculada. Si escribes otra, se desvincula.'}return c};
}

/* ---- cotas alineadas: la línea de cota se para a la altura de otra, o a una separación fija ---- */
const Cotas={SEP:8,PRI:10}; // mm de papel: entre cotas y de la primera al dibujo
{
const dir=d=>d.k==='h'?[1,0]:d.k==='v'?[0,1]:d.k==='ali'?G.uni(G.sub(d.p[1],d.p[0])):null,pr=(p,u)=>p[0]*u[0]+p[1]*u[1];
const mismo=(u,v)=>v&&Math.abs(u[0]*v[1]-u[1]*v[0])<1e-5,otras=id=>visibles().filter(e=>e.t==='D'&&e.id!==id);
Cotas.dir=dir;Cotas.paralelas=(a,b)=>{const u=dir(a);return!!u&&mismo(u,dir(b))};
/* d: la cota tal como quedaría; m: cursor. Devuelve el punto corregido */
Cotas.para=(d,pt,m,id)=>{if(!App.igu)return pt;const t=8/App.v.z,u=dir(d);
  if(!u){if(d.k!=='dia'&&d.k!=='rad')return pt; // rótulos de diámetro: en fila o en columna con otros
    const p=[...m],o={};for(const a of[0,1]){let q=null;for(const e of otras(id))if(e.k==='dia'||e.k==='rad'){const x=Math.abs(e.p[2][a]-m[a]);if(x<t&&(!q||x<q.x))q={e,x}}if(q){p[a]=q.e.p[2][a];o[a?'fila':'columna']=q.e}}
    if(!o.fila&&!o.columna)return pt;App.igual=o;App.snap=null;App.guias=[];return p}
  const n=[-u[1],u[0]],s=pr(m,n),i=[pr(d.p[0],u),pr(d.p[1],u)].sort((a,b)=>a-b),c=(i[0]+i[1])/2;let q=null;const l=otras(id).filter(e=>mismo(u,dir(e)));
  const pisa=e=>{const j=[pr(e.p[0],u),pr(e.p[1],u)].sort((a,b)=>a-b);return Math.min(i[1],j[1])-Math.max(i[0],j[0])>1e-6}; // encima de otra no: ahí toca separarse
  for(const e of l){if(pisa(e))continue;const v=pr(e.p[2],n),x=Math.abs(v-s),y=Math.abs((pr(e.p[0],u)+pr(e.p[1],u))/2-c);if(x<t&&(!q||x<q.x-1e-6||(x<q.x+1e-6&&y<q.y)))q={e,v,x,y}}
  if(q)App.igual={cota:q.e};
  else{const k=esc(),b=[pr(d.p[0],n),pr(d.p[1],n)],su=s>=Math.max(...b)?1:s<=Math.min(...b)?-1:0;if(!su)return pt;const prueba=(v,w)=>{const x=Math.abs(v-s);if(x<t*.75&&(!q||x<q.x))q={v,x,w}};
    prueba((su>0?Math.max(...b):Math.min(...b))+su*Cotas.PRI*k,{txt:`Separación ${Cotas.PRI}`});
    for(const e of l){const j=[pr(e.p[0],u),pr(e.p[1],u)].sort((a,b)=>a-b);if(j[1]<i[0]-1e-6||j[0]>i[1]+1e-6)continue;const v=pr(e.p[2],n);prueba(v+Cotas.SEP*k,{sep:e,txt:`Separación ${Cotas.SEP}`});prueba(v-Cotas.SEP*k,{sep:e,txt:`Separación ${Cotas.SEP}`})}
    if(!q)return pt;App.igual=q.w}
  App.snap=null;App.guias=[];return G.add(m,n,q.v-s)};
/* lleva la cota e a la línea de la cota ref */
Cotas.alinea=(ref,e)=>{const u=dir(ref);if(u){if(!mismo(u,dir(e)))return false;const n=[-u[1],u[0]];e.p[2]=G.add(e.p[2],n,pr(ref.p[2],n)-pr(e.p[2],n));return true}
  if(!['dia','rad'].includes(ref.k)||!['dia','rad'].includes(e.k))return false;const a=Math.abs(ref.p[2][0]-e.p[2][0])<Math.abs(ref.p[2][1]-e.p[2][1])?0:1;e.p[2][a]=ref.p[2][a];return true};
}
