/* Cotas que mandan: al cambiar una medida se recoloca la geometría.
   Cada coordenada distinta es una incógnita; las cotas, los arcos, las simetrías y «lo demás no se mueve» son ecuaciones
   que se añaden por orden de importancia. Las que contradicen a otra anterior se descartan (cotas que se recalculan). */
const Medidas={};
{
const T=.011,cl=x=>Math.round(x*1e4)/1e4;
function sistema(){const fil=[];return{
  mete(c,b){c=new Map(c);for(const f of fil){const k=c.get(f.p);if(!k)continue;for(const[v,q]of f.c){const n=(c.get(v)||0)-k*q;Math.abs(n)<1e-10?c.delete(v):c.set(v,n)}b-=k*f.b}
    let p=null,m=1e-8;for(const[v,q]of c)if(Math.abs(q)>m){m=Math.abs(q);p=v}if(p===null)return Math.abs(b)<1e-6;const k=c.get(p);for(const[v,q]of c)c.set(v,q/k);fil.push({p,c,b:b/k});return true},
  saca(){const r=new Map();for(let i=fil.length-1;i>=0;i--){const f=fil[i];let s=f.b;for(const[v,q]of f.c)if(v!==f.p)s-=q*(r.get(v)||0);r.set(f.p,s)}return r}}}
const enCaja=(b,c,t=.05)=>c[0]>=b[0]-t&&c[1]>=b[1]-t&&c[2]<=b[2]+t&&c[3]<=b[3]+t;
const lejos=(b,p)=>Math.hypot(Math.max(b[0]-p[0],0,p[0]-b[2]),Math.max(b[1]-p[1],0,p[1]-b[3]));
/* grupos: cada vista (coordenadas de pieza X,Y,Z compartidas) o cada pieza suelta */
function grupos(doc,reg){const v=S.detectar(doc,reg),M=v&&S.marcos(v),g=[];
  if(M)for(const k of['alzado','planta','perfil']){const f=M[k];if(!f)continue;const i=f.U.findIndex(x=>x),j=f.V.findIndex(x=>x);g.push({k,b:f.b,ej:['XYZ'[i],'XYZ'[j]],s:[f.U[i],f.V[j]],o:[f.O[i]-f.b[0]*f.U[i],f.O[j]-f.b[1]*f.V[j]]})}
  reg.siluetas.filter(s=>!s.padre&&!g.some(q=>enCaja(q.b,s.bb))).forEach((s,n)=>g.push({k:'s'+n,b:s.bb,ej:['x'+n,'y'+n],s:[1,1],o:[0,0]}));
  if(!g.length)g.push({k:'todo',b:[0,0,0,0],ej:['x','y'],s:[1,1],o:[0,0]});return{g,M}}
const centro=e=>{if(e.t==='D')return e.k==='dia'||e.k==='rad'||e.k==='ang'?e.p[0]:[(e.p[0][0]+e.p[1][0])/2,(e.p[0][1]+e.p[1][1])/2];if(e.c)return e.c;const b=G.bbox(e);return[(b[0]+b[2])/2,(b[1]+b[3])/2]};
Medidas.valor=e=>e.k==='h'?Math.abs(e.p[1][0]-e.p[0][0]):e.k==='v'?Math.abs(e.p[1][1]-e.p[0][1]):e.k==='ang'?(App.doc.edit?Restr.valor(e):null):G.dist(e.p[0],e.p[1])*(e.k==='dia'?2:1);

/* cambia la cota id al valor nuevo. Devuelve {error} o {doc,otras} sin tocar el original */
Medidas.cambia=(doc0,id,val)=>{
  if(doc0.edit)return Restr.cambia(doc0,id,val); // dentro de un esbozo manda el motor de restricciones
  const doc=JSON.parse(JSON.stringify(doc0)),cota=doc.ents.find(e=>e.id===id);if(!cota||cota.t!=='D')return{error:'Eso no es una cota.'};
  if(cota.k==='ang')return{error:'Las cotas de ángulo todavía no mueven el dibujo. Cambia el ángulo de la línea en «Selección».'};
  if(!(val>0))return{error:'La medida tiene que ser mayor que 0.'};
  const antes=new Map(doc.ents.filter(e=>e.t==='D').map(e=>[e.id,G.textoCota(e)])),viejo=Medidas.valor(cota);if(Math.abs(viejo-val)<1e-9)return{doc,otras:[]};
  const capa=e=>doc.capas[e.la]||{},con=e=>capa(e).con,geo=e=>'LCA'.includes(e.t)&&(con(e)||capa(e).lt==='oculta'),esEje=e=>'LCA'.includes(e.t)&&capa(e).lt==='eje';
  const reg=G.regiones(S.contorno(doc)),{g:gs,M}=grupos(doc,reg);
  const de=p=>{let m=gs[0],d=1/0;for(const g of gs){const q=lejos(g.b,p);if(q<d-1e-9){d=q;m=g}}return m},gr=new Map(doc.ents.map(e=>[e,de(centro(e))]));
  const mo=(g,a,x)=>g.o[a]+g.s[a]*x;
  /* cambios de radio */
  const dr=new Map();let lineal=true,pitch=null;
  const radio=(e,r)=>{if(r<=1e-3)return false;for(const x of e.lg||doc.ents.some(y=>y.lg===e.id)?Vinc.grupo(doc,e):[e])if(x===e||(x.r&&!x.ros))dr.set(x,r-x.r);return true};
  const iguales=(e,s)=>{const m=/^\s*(\d+)\s*x/i.exec(s||'');return m&&+m[1]>1?doc.ents.filter(x=>x.t==='C'&&x.la===e.la&&gr.get(x)===gr.get(e)&&Math.abs(x.r-e.r)<T&&!x.ros===!e.ros):[e]};
  if(cota.k==='dia'||cota.k==='rad'){lineal=false;const r0=G.dist(cota.p[0],cota.p[1]),r=cota.k==='dia'?val/2:val,c=doc.ents.find(e=>(e.t==='C'||e.t==='A')&&G.dist(e.c,cota.p[0])<T&&(Math.abs(e.r-r0)<T||(e.ros&&e.ros.d&&Math.abs(e.ros.d/2-r0)<T)));
    if(!c)return{error:'Esa cota no está puesta sobre ningún círculo del dibujo.'};
    if(c.ros&&c.ros.k==='int'&&c.ros.libre&&Math.abs(c.r-r0)<T){if(r*2>=c.ros.d-1e-6)return{error:`El agujero tiene que ser menor que la rosca, que es de Ø${G.num(c.ros.d)}.`}}
    else if(c.ros&&c.ros.k==='int')return{error:'Es un agujero roscado: haz clic en su círculo y cambia «Métrica M».'};
    if(c.t==='C'&&esEje(c))pitch={c,r};
    else if(c.t==='C')for(const x of iguales(c,cota.s))radio(x,r);
    else{ // arco: empalme entre dos líneas o colisa
      const ex=G.ends(c),ls=ex.map(p=>doc.ents.find(l=>l.t==='L'&&con(l)&&l.p.some(q=>G.dist(q,p)<T)));
      if(ls[0]&&ls[1]&&G.inter(ls[0],ls[1],true,true).length){const lej=(l,p)=>G.dist(l.p[0],p)>G.dist(l.p[1],p)?l.p[0]:l.p[1],k=G.empalme(ls[0],ls[1],lej(ls[0],ex[0]),lej(ls[1],ex[1]),r);
        const cabe=(l,n,p)=>{const i=G.dist(l.p[0],p)<G.dist(l.p[1],p)?0:1,u=G.sub(l.p[1-i],l.p[i]),v=G.sub(n.p[1-i],n.p[i]);return u[0]*v[0]+u[1]*v[1]>1e-6};
        if(!k||!cabe(ls[0],k.a,ex[0])||!cabe(ls[1],k.b,ex[1]))return{error:'Ese radio no cabe entre las dos líneas.'};
        const u=G.uni(G.sub(cota.p[1],cota.p[0]));ls[0].p=k.a.p;ls[1].p=k.b.p;Object.assign(c,{c:k.arco.c,r:k.arco.r,a0:k.arco.a0,a1:k.arco.a1});cota.p[0]=[...c.c];cota.p[1]=G.add(c.c,u,r);return fin()}
      const par=doc.ents.filter(x=>x.t==='A'&&con(x)&&Math.abs(x.r-c.r)<T&&(x===c||ls.some(l=>l&&G.ends(x).some(p=>l.p.some(q=>G.dist(p,q)<T)))));for(const x of par)radio(x,r)}
  }
  if(pitch){const{c,r}=pitch,r0=c.r;for(const x of doc.ents.filter(x=>x.t==='C'&&x!==c&&con(x)&&Math.abs(G.dist(x.c,c.c)-r0)<T)){const u=G.uni(G.sub(x.c,c.c)),d=[u[0]*(r-r0),u[1]*(r-r0)],k=[...x.c];
      for(const y of doc.ents){if(y===x||y===c)continue;if((y.c&&G.dist(y.c,k)<T)||(y.t==='L'&&esEje(y)&&G.dist(G.punto(y,.5),k)<T)||(y.t==='D'&&(y.k==='dia'||y.k==='rad')&&G.dist(y.p[0],k)<T))Object.assign(y,G.mover(y,d))
        else if(y.t==='D')for(let i=0;i<2;i++)if(G.dist(y.p[i],k)<T)y.p[i]=G.add(y.p[i],d)}
      for(const o of doc.ops)if(o.sem)o.sem=o.sem.map(p=>G.dist(p,k)<x.r?G.add(p,d):p);x.c=G.add(x.c,d)}
    const u=G.uni(G.sub(cota.p[1],cota.p[0]));c.r=r;cota.p[1]=G.add(cota.p[0],u,r);cota.p[2]=G.add(cota.p[2],u,r-r0);return fin()}

  /* incógnitas: por vista, eje de la pieza y clase (contorno u línea de eje), para no mezclar cosas que solo coinciden de casualidad */
  const esp=new Map(),clave=(g,a,c)=>g.k+'|'+g.ej[a]+'|'+(c||''),inc=(g,a,x,crea,c)=>{const k=clave(g,a,c);let l=esp.get(k);if(!l)esp.set(k,l=[]);for(const v of l)if(Math.abs(v.x-x)<T)return v;if(!crea)return null;const v={x,ax:g.ej[a],g,a,c:c||''};l.push(v);return v};
  const todas=(ax,x,c)=>[...esp.values()].flat().filter(v=>v.ax===ax&&Math.abs(v.x-x)<T&&(c===undefined||v.c===c));
  for(const e of doc.ents)if(geo(e)){const g=gr.get(e);for(const p of e.t==='L'?e.p:e.t==='A'?[e.c,...G.ends(e)]:[e.c])for(const a of[0,1])inc(g,a,mo(g,a,p[a]),true);if(e.t==='L'&&con(e))for(const a of[0,1])if(Math.abs(e.p[0][a]-e.p[1][a])<T)inc(g,a,mo(g,a,e.p[0][a])).muro=true;if(e.t==='C'&&con(e))for(const a of[0,1])inc(g,a,mo(g,a,e.c[a])).cen=true}
  const ejes=[];for(const e of doc.ents)if(e.t==='L'&&esEje(e)){const g=gr.get(e);for(const a of[0,1])if(Math.abs(e.p[0][a]-e.p[1][a])<T)ejes.push(inc(g,a,mo(g,a,e.p[0][a]),true,'e'))}
  const pun=(g,a,x)=>{let v=inc(g,a,x)||inc(g,a,x,false,'e');if(v)return v;for(const e of doc.ents)if((e.t==='C'||e.t==='A')&&con(e)&&gr.get(e)===g&&Math.abs(Math.abs(mo(g,a,e.c[a])-x)-e.r)<T)return inc(g,a,x,true);return null}; // borde de un círculo o de una colisa
  for(const e of doc.ents)if(e.t==='D'&&'h v ali'.split(' ').includes(e.k)){const g=gr.get(e);for(const p of e.p.slice(0,2))for(const a of e.k==='h'?[0]:e.k==='v'?[1]:[0,1])pun(g,a,mo(g,a,p[a]))}
  for(const l of esp.values())l.sort((a,b)=>a.x-b.x);
  const total=[...esp.values()].reduce((s,l)=>s+l.length,0);if(total>900)return{error:'El dibujo tiene demasiadas líneas para moverlo por cotas.'};
  const lin=e=>{ // ecuaciones de una cota lineal: [a, b, avance unitario]
    const g=gr.get(e),d=G.sub(e.p[1],e.p[0]),l=e.k==='h'?Math.abs(d[0]):e.k==='v'?Math.abs(d[1]):Math.hypot(...d);if(l<1e-6)return null;const r=[];
    for(const a of e.k==='h'?[0]:e.k==='v'?[1]:[0,1]){const A=pun(g,a,mo(g,a,e.p[0][a])),B=pun(g,a,mo(g,a,e.p[1][a]));if(!A||!B)return null;if(e.k==='ali'&&Math.abs(d[a])<1e-6)continue;r.push([A,B,g.s[a]*d[a]/l])}return r};
  const s=sistema(),dif=(a,b,k)=>a===b?Math.abs(k)<1e-9:s.mete([[b,1],[a,-1]],k),fijo=v=>s.mete([[v,1]],0);
  if(lineal){const q=lin(cota);if(!q)return{error:'Los extremos de esa cota no están sobre puntos del dibujo. Bórrala y vuelve a ponerla con las referencias activadas.'};
    // ¿es el diámetro de un círculo visto de lado?
    if(q.length===1){const[A,B]=q[0],lo=Math.min(A.x,B.x),hi=Math.max(A.x,B.x);if(!(A.cen&&B.cen))for(const e of doc.ents)if(e.t==='C'&&con(e)){const g=gr.get(e);for(const a of[0,1])if(g.ej[a]===A.ax&&Math.abs(mo(g,a,e.c[a])-e.r-lo)<T&&Math.abs(mo(g,a,e.c[a])+e.r-hi)<T){if(e.ros&&e.ros.k==='int')return{error:'Es un agujero roscado: haz clic en su círculo y cambia «Métrica M».'};radio(e,val/2)}}}
    if(!dr.size){for(const[A,B,k]of q)if(!dif(A,B,k*(val-viejo)))return{error:'Esa medida no se puede cambiar así.'};
      if(/[Øø]/.test(cota.s||'')&&q.length===1){const[A,B]=q[0],m=ejes.find(v=>v.g===A.g&&v.a===A.a&&Math.abs(v.x*2-A.x-B.x)<2*T);if(m){fijo(m);s.mete([[m,2],[A,-1],[B,-1]],0)}}}}
  /* líneas vinculadas: misma longitud que la que manda */
  for(const e of doc.ents)if(e.t==='L'&&e.lg&&geo(e)){const m=doc.ents.find(x=>x.id===e.lg);if(!m||m.t!=='L'||!geo(m))continue;const eq=(x,sg)=>{const g=gr.get(x),a=[0,1].find(a=>Math.abs(x.p[0][1-a]-x.p[1][1-a])<T);if(a===undefined)return null;const A=inc(g,a,mo(g,a,x.p[0][a])),B=inc(g,a,mo(g,a,x.p[1][a]));if(!A||!B)return null;const s=Math.sign(B.x-A.x)*sg;return[[B,s],[A,-s]]},p=eq(e,1),q=eq(m,-1);if(!p||!q)continue;
    const c=new Map();for(const[v,k]of[...p,...q])c.set(v,(c.get(v)||0)+k);for(const[v,k]of[...c])if(!k)c.delete(v);if(c.size)s.mete([...c],G.dist(...m.p)-G.dist(...e.p))}
  /* círculos y arcos: sus bordes van con el centro */
  const atado=(e,ds)=>{const g=gr.get(e);for(const a of[0,1]){const C=inc(g,a,mo(g,a,e.c[a]));if(!C)continue;for(const v of todas(g.ej[a],C.x,'e'))if(ejeDe(v,e))dif(C,v,0);const ps=e.t==='A'?G.ends(e).map(p=>mo(g,a,p[a])-C.x):[];for(const k of ps){const v=inc(g,a,C.x+k);if(v&&v!==C)dif(C,v,k/e.r*ds)}
    for(const k of[-e.r,e.r])for(const v of todas(g.ej[a],C.x+k,''))if(v!==C&&!(v.cen&&!v.muro))dif(C,v,k/e.r*ds)}};
  const ejeDe=(v,e)=>v.g!==gr.get(e)||e.t==='C';
  for(const[e,d]of dr)atado(e,d);
  for(const e of doc.ents)if(e.t==='A'&&geo(e)&&!dr.has(e))atado(e,0);
  /* las demás cotas, de menor a mayor: en una cadena cede la más larga */
  const otras=doc.ents.filter(e=>e.t==='D'&&e!==cota&&'h v ali'.split(' ').includes(e.k)).map(e=>[e,lin(e)]).filter(x=>x[1]).sort((a,b)=>Medidas.valor(a[0])-Medidas.valor(b[0]));
  for(const[,q]of otras)for(const[A,B]of q)dif(A,B,0);
  for(const e of doc.ents)if(e.t==='C'&&con(e)&&!dr.has(e))atado(e,0);
  for(const e of doc.ents)if(e.t==='L'&&geo(e)&&Math.abs(e.p[0][0]-e.p[1][0])>T&&Math.abs(e.p[0][1]-e.p[1][1])>T&&G.dist(...e.p)<15){const g=gr.get(e);for(const a of[0,1])dif(inc(g,a,mo(g,a,e.p[0][a])),inc(g,a,mo(g,a,e.p[1][a])),0)} // chaflanes
  const l1=[...esp.values()].flat();for(const c of['','e'])for(const v of l1)if(v.c===c)for(const w of l1)if(w!==v&&w.c===c&&w.ax===v.ax&&w.g!==v.g&&Math.abs(w.x-v.x)<T&&!(v.cen&&!v.muro&&w.muro&&!w.cen)&&!(w.cen&&!w.muro&&v.muro&&!v.cen))dif(v,w,0); // alineación entre vistas
  const conts=[...esp].filter(([k,l])=>k.endsWith('|')&&l.length).map(x=>x[1]);for(const l of conts)fijo(l[0]);for(const l of conts)fijo(l[l.length-1]);
  /* simetrías respecto a los ejes dibujados y los centros */
  const cen=new Set(ejes);for(const e of doc.ents)if(e.t==='C'&&con(e)){const g=gr.get(e);for(const a of[0,1])cen.add(inc(g,a,mo(g,a,e.c[a])))}
  const sim=[];for(const m of cen){const l=esp.get(clave(m.g,m.a))||[];let i=0,j=l.length-1;while(i<j){const q=l[i].x+l[j].x-2*m.x;if(Math.abs(q)<2*T){sim.push([m,l[i],l[j]]);i++;j--}else q<0?i++:j--}}
  sim.sort((a,b)=>(b[2].x-b[1].x)-(a[2].x-a[1].x));for(const[m,a,b]of sim)if(m!==a&&m!==b)s.mete([[m,2],[a,-1],[b,-1]],0);
  /* lo que no tiene cota acompaña a la pared que tiene antes; si no hay, no se mueve */
  for(const v of l1)if(v.c==='e'){const w=inc(v.g,v.a,v.x);if(w)dif(v,w,0)}
  for(const l of conts){let m=null;for(const v of l){m?dif(m,v,0):fijo(v);if(v.muro)m=v}}
  for(const v of l1)if(v.c==='e'){const l=(esp.get(clave(v.g,v.a))||[]).filter(w=>w.muro&&w.x<v.x);l.length?dif(l[l.length-1],v,0):fijo(v)}
  for(const l of esp.values())for(const v of l)fijo(v);
  const sol=s.saca();for(const l of esp.values())for(const v of l)v.n=v.x+(sol.get(v)||0);

  /* recolocar: entre incógnitas se interpola; por fuera se conserva la distancia */
  const f=(g,a,x,c)=>{if(c){const v=inc(g,a,x,false,c);if(v)return v.n+(x-v.x)}const l=esp.get(clave(g,a));if(!l||!l.length)return x;const v=inc(g,a,x);if(v)return v.n+(x-v.x);if(x<l[0].x)return x+l[0].n-l[0].x;const u=l[l.length-1];if(x>u.x)return x+u.n-u.x;let i=1;while(l[i].x<x)i++;const p=l[i-1],b=l[i];return p.n+(x-p.x)/(b.x-p.x)*(b.n-p.n)};
  const crece=ax=>{for(const l of conts)if(l[0].ax===ax){const u=l[l.length-1];return u.n-u.x}return 0};
  const al=gs.find(g=>g.k==='alzado');for(const g of gs){g.no=[...g.o];if(!al)continue; // mantener la separación entre vistas
    const pl=gs.find(q=>q.k==='planta'),pf=gs.find(q=>q.k==='perfil'),baja=pl&&pl.b[1]<al.b[1],sube=v=>g.no[1]-=g.s[1]*v,dcha=v=>g.no[0]-=g.s[0]*v;
    if((g.k==='alzado'||g.k==='perfil')&&baja)sube(crece('Y'));if(g.k==='planta'&&!baja)sube(crece('Z'));
    if(g.k==='perfil'){const der=pf.b[0]>al.b[0],D=g.s[0]<0?crece('Y'):0;dcha(der?crece('X')+D:D-crece('Y'))}}
  const mv=(g,p,c)=>[0,1].map(a=>cl((f(g,a,mo(g,a,p[a]),c&&c[a])-g.no[a])/g.s[a]));
  const semH=doc.ents.filter(e=>e.t==='H').map(e=>[e,G.semilla({outer:e.loops[0],holes:e.loops.slice(1)})]);
  const mapaOps=doc.ops.map(o=>({o,sem:(o.sem||[]).map(p=>mv(de(p),p)),eje:o.eje&&o.eje.map(p=>mv(de(p),p)),var:o.var}));
  for(const c of Object.values(doc.cortes||{}))if(c){if(c.p)c.p=mv(de(c.p),c.p);if(c.pts)c.pts=c.pts.map(p=>mv(de(p),p))}
  const cruces=new Map();for(const e of doc.ents)if(e.t==='L'&&esEje(e)){const c=doc.ents.find(x=>x.t==='C'&&con(x)&&gr.get(x)===gr.get(e)&&G.dist(x.c,G.punto(e,.5))<T);if(c)cruces.set(e,c)}
  const mal=[],lon=new Map(doc.ents.filter(e=>e.t==='L'&&con(e)).map(e=>[e,G.sub(e.p[1],e.p[0])]));const c0=new Map(doc.ents.filter(e=>e.c).map(e=>[e,[...e.c]]));
  for(const e of doc.ents){const g=gr.get(e);if(e.t==='L'&&!cruces.has(e)){const k=esEje(e)?[0,1].map(a=>Math.abs(e.p[0][a]-e.p[1][a])<T?'e':''):null;e.p=e.p.map(p=>mv(g,p,k))}else if(e.t==='C'||e.t==='A'){e.c=mv(g,e.c);if(dr.has(e))e.r=cl(e.r+dr.get(e));else if(e.t==='C'&&esEje(e))0}
    else if(e.t==='S'&&e.k==='cor'){const d=G.sub(mv(g,e.p[0]),e.p[0]);e.p=e.p.map(p=>G.add(p,d))}else if(e.t==='T'||e.t==='B'||e.t==='S')e.p=e.p.map(p=>mv(g,p));
    else if(e.t==='D'){if(e.k==='dia'||e.k==='rad'){const r0=G.dist(e.p[0],e.p[1]),u=G.uni(G.sub(e.p[1],e.p[0])),k=[...dr.keys()].find(x=>x!==e&&G.dist(c0.get(x),e.p[0])<T&&Math.abs(x.r-dr.get(x)-r0)<2*T||G.dist(c0.get(x),e.p[0])<T&&Math.abs(x.r-r0)<T),n=mv(g,e.p[0]),d=G.sub(n,e.p[0]);e._r=k?dr.get(k):0;const r=r0+e._r;delete e._r;e.p=[n,G.add(n,u,r),G.add(G.add(e.p[2],d),u,r-r0)]}else e.p=e.p.map(p=>mv(g,p))}}
  for(const[e,c]of cruces){const d=G.sub(c.c,c0.get(c)),u=G.uni(G.sub(e.p[1],e.p[0])),k=dr.get(c)||0;e.p=[G.add(G.add(e.p[0],d),u,-k),G.add(G.add(e.p[1],d),u,k)]}
  for(const[e,u]of lon){const v=G.sub(e.p[1],e.p[0]);if(u[0]*v[0]+u[1]*v[1]<=1e-6&&Math.hypot(...u)>1e-4)mal.push(e)}
  if(mal.length)return{error:`Con ${G.num(val)} el dibujo se cruza consigo mismo. Prueba otra medida o cambia antes las cotas de al lado.`};
  if(doc.ents.some(e=>e.r!==undefined&&!(e.r>1e-3)))return{error:'Ese diámetro no es posible.'};
  /* alturas de las operaciones 3D que coinciden con una altura del alzado */
  const alt=w=>{if(!al)return w;const v=inc(al,1,w);return v?cl(v.n-f(al,1,0)):w};
  for(const x of mapaOps){x.o.sem=x.sem;if(x.eje)x.o.eje=x.eje;else if(M&&(x.sem||[]).every(p=>true)&&typeof x.o.w0==='number'&&enPlanta(doc0.ops.find(o=>o.id===x.o.id))){x.o.w0=alt(x.o.w0);x.o.w1=alt(x.o.w1)}}
  function enPlanta(o){const p=gs.find(g=>g.k==='planta');return!!(p&&o&&o.sem&&o.sem.every(q=>de(q)===p))}
  const r2=semH.length&&G.regiones(S.contorno(doc));for(const[e,p]of semH){const q=G.caraEn(r2,mv(de(p),p));if(q&&capaRay(e))e.loops=[q.outer,...q.holes].map(l=>l.map(v=>[...v]));else e.loops=e.loops.map(l=>l.map(v=>mv(gr.get(e),v)))}
  function capaRay(e){const a=e.loops.reduce((s,l,i)=>s+(i?-1:1)*Math.abs(G.area(l)),0),c=G.caraEn(reg,G.semilla({outer:e.loops[0],holes:e.loops.slice(1)}));return c&&Math.abs(Math.abs(G.area(c.outer))-c.holes.reduce((s,l)=>s+Math.abs(G.area(l)),0)-a)<1e-2*Math.max(1,a)}
  return fin();
  function fin(){if(cota.s&&/^[\d.,\s]+$/.test(cota.s))cota.s='';
    const res=doc.ents.filter(e=>e.t==='D'&&e.id!==id&&antes.get(e.id)!==G.textoCota(e)).map(e=>`${antes.get(e.id)} → ${G.textoCota(e)}`);return{doc,otras:[...new Set(res)]}}
};
}
if(typeof module!=='undefined')module.exports=Medidas;
