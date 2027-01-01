/* Esbozos con cotas que mandan. Incógnitas: puntos y radios; los extremos que coinciden comparten punto y las referencias (capa 'ref') no se mueven.
   Ecuaciones por orden: la cota que se cambia, lo que no se puede romper (arcos, horizontal/vertical, puntos sobre líneas), las demás cotas,
   tangencias y paralelas, y por último simetrías y alineaciones. Lo que contradice a algo anterior se descarta. Paso de norma mínima (se mueve lo justo). */
const Restr={};
{
const T=2e-3,geo=e=>e.t==='L'||e.t==='C'||e.t==='A',cte=k=>({c:[],k}),V=i=>({c:[[i,1]],k:0}),mez=(a,b,t)=>({c:[...a.c.map(([i,q])=>[i,q*(1-t)]),...b.c.map(([i,q])=>[i,q*t])],k:a.k*(1-t)+b.k*t}),mas=(a,b,q)=>({c:[...a.c,...b.c.map(([i,z])=>[i,z*q])],k:a.k+b.k*q});
const val=(e,x)=>{let s=e.k;for(const[i,q]of e.c)s+=q*x[i];return s};
function monta(ents,ref0){ // ref0: referencias en su sitio anterior, para reconocer qué toca a qué
  const x=[],nod=[],E=new Map(),R=new Map(),viejo=new Map((ref0||[]).map(e=>[e.id,e])),pos=e=>viejo.get(e.id)||e;
  const nodo=(p,f)=>{let n=nod.find(n=>G.dist(n.p,p)<T&&(!n.f||!f));if(!n){n={p:[...p],f:null};nod.push(n)}if(f&&!n.f)n.f=f;return n};
  for(const e of ents)if(geo(e)&&e.la==='ref'){const a=pos(e),q=a.t==='L'?a.p:[a.c,...(a.t==='A'?G.ends(a):[])],z=e.t==='L'?e.p:[e.c,...(e.t==='A'?G.ends(e):[])];E.set(e.id,{e,a,ref:true,n:q.map((p,i)=>nodo(p,z[i]))})}
  for(const e of ents)if(geo(e)&&e.la!=='ref')E.set(e.id,{e,a:e,n:(e.t==='L'?e.p:[e.c,...(e.t==='A'?G.ends(e):[])]).map(p=>nodo(p))});
  for(const n of nod)if(n.f)n.x=n.f.map(cte);else{n.x=[V(x.length),V(x.length+1)];x.push(...n.p)}
  const veces=ents.some(d=>d.t==='D'&&/^\s*\d+\s*[x×]/i.test(d.s||''))?ents.filter(d=>d.t==='D'&&(d.k==='dia'||d.k==='rad')&&/^\s*\d+\s*[x×]/i.test(d.s||'')).map(d=>G.dist(d.p[0],d.p[1])):[];
  for(const q of E.values()){const e=q.e;if(e.t==='L')continue;if(q.ref){q.r=cte(e.r);continue}const k=veces.some(r=>Math.abs(r-e.r)<T)?'v'+e.r.toFixed(2):e.lg&&E.has(e.lg)?e.lg:e.id;if(!R.has(k)){R.set(k,V(x.length));x.push(e.r)}q.r=R.get(k)}
  const S={x,nod,E,ec:[]},ec=(pr,f,a,o)=>{if(a.some(q=>q.c.length))S.ec.push({pr,f,a,...o})};S.add=ec;
  const ls=[...E.values()].filter(q=>q.e.t==='L'&&G.dist(...q.a.p)>T),cs=[...E.values()].filter(q=>q.e.t!=='L');
  const dir=q=>G.uni(G.sub(q.a.p[1],q.a.p[0])),hv=q=>{const u=dir(q);return Math.abs(u[1])<1e-5?1:Math.abs(u[0])<1e-5?0:-1},L=q=>[...q.n[0].x,...q.n[1].x];
  for(const q of ls)if(!q.ref){const i=hv(q);if(i>=0)ec(1,a=>a[0]-a[1],[q.n[0].x[i],q.n[1].x[i]])}
  for(const q of cs)if(!q.ref&&q.e.t==='A')for(const n of q.n.slice(1))ec(1,a=>Math.hypot(a[0]-a[2],a[1]-a[3])-a[4],[...n.x,...q.n[0].x,q.r]);
  const enL=a=>{const u=[a[4]-a[2],a[5]-a[3]];return(u[0]*(a[1]-a[3])-u[1]*(a[0]-a[2]))/(Math.hypot(...u)||1)};
  for(const n of nod)if(!n.f){
    for(const q of ls){if(q.n.includes(n))continue;const[a,b]=q.a.p,u=dir(q),w=G.sub(n.p,a),t=w[0]*u[0]+w[1]*u[1],l=G.dist(a,b);if(Math.abs(w[0]*u[1]-w[1]*u[0])>T||(!q.e.ax&&(t<-T||t>l+T)))continue;ec(1,enL,[...n.x,...L(q)]);if(Math.abs(t-l/2)<T&&!q.e.ax)for(const i of[0,1])ec(4,a=>a[0]-(a[1]+a[2])/2,[n.x[i],q.n[0].x[i],q.n[1].x[i]])}
    for(const q of cs){if(q.n.includes(n)||Math.abs(G.dist(n.p,q.a.c)-q.a.r)>T||(q.e.t==='A'&&!G.inArc(q.a,G.ang(q.a.c,n.p))))continue;ec(1,a=>Math.hypot(a[0]-a[2],a[1]-a[3])-a[4],[...n.x,...q.n[0].x,q.r])}}
  /* tangencias */
  for(const c of cs)for(const q of ls){if(c.ref&&q.ref)continue;const u=dir(q),w=G.sub(c.a.c,q.a.p[0]),d=u[0]*w[1]-u[1]*w[0],t=u[0]*w[0]+u[1]*w[1],l=G.dist(...q.a.p);if(Math.abs(Math.abs(d)-c.a.r)>T||(!q.e.ax&&(t<-T||t>l+T)))continue;if(c.e.t==='A'){const n=c.n.slice(1).find(n=>G.dist(n.p,G.add(q.a.p[0],u,t))<5*T);if(n)ec(3,a=>{const v=G.uni([a[2]-a[0],a[3]-a[1]]);return v[0]*(a[4]-a[6])+v[1]*(a[5]-a[7])},[...L(q),...n.x,...c.n[0].x]);continue}const s=Math.sign(d);ec(3,a=>enL(a)-s*a[6],[...c.n[0].x,...L(q),c.r])}
  for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){const a=cs[i],b=cs[j];if(a.ref&&b.ref||a.n[0]===b.n[0])continue;const d=G.dist(a.a.c,b.a.c),s=Math.abs(d-a.a.r-b.a.r)<T?1:Math.abs(d-Math.abs(a.a.r-b.a.r))<T?-1:0;if(!s||d<T)continue;if(a.e.t==='A'||b.e.t==='A'){const n=a.n.slice(1).find(n=>b.n.slice(1).includes(n));if(n)ec(3,v=>((v[0]-v[2])*(v[1]-v[5])-(v[1]-v[3])*(v[0]-v[4]))/Math.max(1,a.a.r),[...n.x,...a.n[0].x,...b.n[0].x]);continue}const g=s<0&&a.a.r<b.a.r?-1:1;ec(3,v=>Math.hypot(v[0]-v[2],v[1]-v[3])-(s>0?v[4]+v[5]:g*(v[4]-v[5])),[...a.n[0].x,...b.n[0].x,a.r,b.r])}
  /* inclinadas: perpendiculares y paralelas */
  const ob=ls.filter(q=>hv(q)<0),cz=(a,b)=>a[0]*b[1]-a[1]*b[0],pt=(a,b)=>a[0]*b[0]+a[1]*b[1],un=(a,i)=>G.uni([a[i+2]-a[i],a[i+3]-a[i+1]]);
  for(let i=0;i<ob.length;i++){let p=0,q=0;for(let j=0;j<i;j++){if(ob[i].ref&&ob[j].ref)continue;const u=dir(ob[i]),v=dir(ob[j]);if(!p&&Math.abs(cz(u,v))<1e-5){p=1;ec(3,a=>10*cz(un(a,0),un(a,4)),[...L(ob[i]),...L(ob[j])])}else if(!q&&Math.abs(pt(u,v))<1e-5){q=1;ec(3,a=>10*pt(un(a,0),un(a,4)),[...L(ob[i]),...L(ob[j])])}}}
  /* simetría respecto a los ejes, y centros y líneas que van a la par */
  const ejs=ls.filter(q=>(q.e.ax||q.e.la==='eje')&&hv(q)>=0),li=nod.filter(n=>!n.f);
  for(const q of ejs){const i=1-hv(q),hecho=new Set();const k=hv(q)===1?1:0;for(const a of li){const d=a.p[k]-q.a.p[0][k];if(d<T||hecho.has(a))continue;const b=li.find(b=>Math.abs(b.p[k]-2*q.a.p[0][k]+a.p[k])<T&&Math.abs(b.p[1-k]-a.p[1-k])<T);if(!b)continue;hecho.add(a);ec(4,v=>(v[0]+v[1])/2-v[2],[a.x[k],b.x[k],q.n[0].x[k]]);ec(4,v=>v[0]-v[1],[a.x[1-k],b.x[1-k]])}}
  for(const i of[0,1]){const c=[...new Set(cs.map(q=>q.n[0]))].sort((a,b)=>a.p[i]-b.p[i]);for(let j=1;j<c.length;j++)if(c[j].p[i]-c[j-1].p[i]<T)ec(4,v=>v[0]-v[1],[c[j].x[i],c[j-1].x[i]]);
    const l=ls.filter(q=>hv(q)===i&&!q.e.ax).sort((a,b)=>a.a.p[0][i]-b.a.p[0][i]);for(let j=1;j<l.length;j++)if(l[j].a.p[0][i]-l[j-1].a.p[0][i]<T&&l[j].n[0]!==l[j-1].n[0])ec(4,v=>v[0]-v[1],[l[j].n[0].x[i],l[j-1].n[0].x[i]])}
  /* cotas */
  const punto=p=>{const n=nod.find(n=>G.dist(n.p,p)<T);if(n)return{x:n.x};for(const q of cs){const d=G.dist(p,q.a.c);if(Math.abs(d-q.a.r)<T){const u=G.uni(G.sub(p,q.a.c));return{x:[0,1].map(i=>mas(q.n[0].x[i],q.r,u[i]))}}}
    for(const q of ls){const u=dir(q),w=G.sub(p,q.a.p[0]),t=(w[0]*u[0]+w[1]*u[1])/G.dist(...q.a.p);if(Math.abs(w[0]*u[1]-w[1]*u[0])<T&&(q.e.ax||(t>-.001&&t<1.001)))return{x:[0,1].map(i=>mez(q.n[0].x[i],q.n[1].x[i],t)),l:q}}return{x:p.map(cte),suelto:true}};
  S.cotas=[];
  for(const d of ents){if(d.t!=='D')continue;const c={d,v:Restr.valor(d)};
    if(d.k==='dia'||d.k==='rad'){c.q=cs.find(q=>G.dist(q.a.c,d.p[0])<T&&Math.abs(q.a.r-G.dist(d.p[0],d.p[1]))<T);if(!c.q||c.q.ref)continue;c.f=a=>a[0]*(d.k==='dia'?2:1);c.a=[c.q.r];c.an=c.q.n[0].x}
    else if(d.k==='ang'){const l=[1,2].map(i=>ls.find(q=>{const u=dir(q),f=p=>{const w=G.sub(p,q.a.p[0]);return Math.abs(w[0]*u[1]-w[1]*u[0])<5*T};return f(d.p[0])&&f(d.p[i])}));if(!l[0]||!l[1]||l[0]===l[1])continue;const g=l.map((q,i)=>Math.sign(pt(dir(q),G.sub(d.p[i+1],d.p[0])))||1),s0=Math.sign(cz(G.sub(d.p[1],d.p[0]),G.sub(d.p[2],d.p[0])))||1;c.f=a=>{const u=un(a,0).map(v=>v*g[0]),v=un(a,4).map(v=>v*g[1]);let z=Math.atan2(cz(u,v)*s0,pt(u,v))*180/Math.PI;const conv=G.angCota(d).sp>Math.PI;if(z<0)z+=360;return conv?360-z:z};c.a=[...L(l[0]),...L(l[1])];c.l=l;c.g=g;c.an=l[0].n[0].x}
    else{const a=punto(d.p[0]),b=punto(d.p[1]);c.pq=[a,b];const i=d.k==='h'?0:d.k==='v'?1:-1;if(i>=0){const s=Math.sign(d.p[1][i]-d.p[0][i])||1;c.f=v=>s*(v[1]-v[0]);c.a=[a.x[i],b.x[i]];c.an=(s>0?a:b).x}
      else{const u=G.uni(G.sub(d.p[1],d.p[0])),pe=[[a,b],[b,a]].find(([p,q])=>q.l&&!(p.l===q.l)&&Math.abs(pt(u,dir(q.l)))<1e-4);if(pe){const s=Math.sign(enL([...(pe[0]===a?d.p[0]:d.p[1]),...pe[1].l.a.p.flat()]))||1;c.f=v=>s*enL(v);c.a=[...pe[0].x,...L(pe[1].l)];c.pe=pe}else{c.f=v=>Math.hypot(v[0]-v[2],v[1]-v[3]);c.a=[...a.x,...b.x]}c.an=c.pe?L(c.pe[1].l):a.x}}
    if(!c.a.some(q=>q.c.length))continue;S.cotas.push(c);c.ec={pr:2,f:a=>c.f(a)-c.v,a:c.a,cota:c};S.ec.push(c.ec)}
  return S}
Restr.valor=e=>e.k==='h'?Math.abs(e.p[1][0]-e.p[0][0]):e.k==='v'?Math.abs(e.p[1][1]-e.p[0][1]):e.k==='ang'?G.angCota(e).sp*180/Math.PI:G.dist(e.p[0],e.p[1])*(e.k==='dia'?2:1);
/* filas ortogonales: gradiente de cada ecuación quitando lo que ya dicen las anteriores */
function filas(S,x,w,o){const n=x.length,Q=[],Y=[],paso=new Float64Array(n);const mal=[];
  for(const q of S.ec){if(q.fuera)continue;const v=q.a.map(e=>val(e,x)),b=-q.f(v),g=new Float64Array(n);q.a.forEach((e,i)=>{if(!e.c.length)return;const h=1e-5*(1+Math.abs(v[i])*.01),u=[...v];u[i]=v[i]+h;const p=q.f(u);u[i]=v[i]-h;const d=(p-q.f(u))/(2*h);for(const[j,k]of e.c)g[j]+=d*k/w[j]});
    let n0=0;for(let i=0;i<n;i++)n0+=g[i]*g[i];n0=Math.sqrt(n0);let r=b;if(n0<1e-9){if(o.mira&&Math.abs(b)>o.mira)mal.push(q);continue}
    for(let z=0;z<2;z++)for(let j=0;j<Q.length;j++){let d=0;const a=Q[j];for(let i=0;i<n;i++)d+=a[i]*g[i];if(!d)continue;for(let i=0;i<n;i++)g[i]-=d*a[i];r-=d*Y[j]}
    let m=0;for(let i=0;i<n;i++)m+=g[i]*g[i];m=Math.sqrt(m);if(m<1e-5*n0){if(o.mira&&Math.abs(r)>o.mira){mal.push(q);q.fuera=true}continue}
    for(let i=0;i<n;i++)g[i]/=m;Q.push(g);Y.push(r/m)}
  Q.forEach((g,j)=>{for(let i=0;i<n;i++)paso[i]+=g[i]*Y[j]});for(let i=0;i<n;i++)paso[i]/=w[i];return{Q,paso,mal}}
function resuelve(S,w,mira){let x=[...S.x];for(let it=0;it<30;it++){const f=filas(S,x,w,{mira:it?0:mira});let m=0;for(let i=0;i<x.length;i++){x[i]+=f.paso[i];m=Math.max(m,Math.abs(f.paso[i]))}if(!x.every(isFinite)||S.ec.some(q=>q.fuera&&q.pr===1))return null;if(m<1e-10)break}
  /* lo blando que no haya cuadrado se suelta; lo duro es un fallo */
  const re=q=>Math.abs(q.f(q.a.map(e=>val(e,x)))),malas=S.ec.filter(q=>!q.fuera&&re(q)>1e-5);if(!malas.length){S.x=x;return x}
  const p=Math.max(...malas.map(q=>q.pr));if(p<2||(p===2&&malas.every(q=>q.fija)))return null;const q=malas.filter(q=>q.pr===p&&!q.fija).sort((a,b)=>re(b)-re(a))[0];if(!q)return null;q.fuera=true;return resuelve(S,w,mira)}
/* pasa la solución a las entidades */
const rd=v=>+v.toFixed(9);
function escribe(S,ents){const x=S.x,P=n=>n.x.map(e=>rd(val(e,x))),out=new Map();
  for(const[id,q]of S.E){const e=G.clone(q.e);if(q.ref){out.set(id,e);continue}if(e.t==='L'){e.p=q.n.map(P);if(G.dist(...q.e.p)>T){const u=G.sub(q.e.p[1],q.e.p[0]),v=G.sub(e.p[1],e.p[0]);if(u[0]*v[0]+u[1]*v[1]<=1e-6)return null}}else{e.c=P(q.n[0]);e.r=rd(val(q.r,x));if(!(e.r>1e-3))return null;if(e.t==='A'){e.a0=G.nz(G.ang(e.c,P(q.n[1])));e.a1=G.nz(G.ang(e.c,P(q.n[2])));if(Math.abs(G.span(e)-G.span(q.e))>Math.PI*1.2)return null}}out.set(id,e)}
  for(const c of S.cotas){const d=G.clone(c.d),n=c.d.p.length-1;if(c.q){const e=out.get(c.q.e.id),u=G.uni(G.sub(c.d.p[1],c.d.p[0])),l=G.dist(c.d.p[2],c.d.p[0])-G.dist(c.d.p[1],c.d.p[0]),uu=G.uni(G.sub(c.d.p[2],c.d.p[0]));d.p=[[...e.c],G.add(e.c,u,e.r),G.add(e.c,uu,Math.max(e.r+l,e.r*.05))]}
    else if(c.l){const q=c.l.map(z=>out.get(z.e.id)),X=G.inter(q[0],q[1],true,true)[0];if(X){const m=[1,2].map(i=>G.dist(c.d.p[i],c.d.p[0]));d.p=[X,...q.map((z,i)=>G.add(X,G.uni(G.sub(z.p[1],z.p[0])),c.g[i]*m[i])),G.add(X,G.sub(c.d.p[3],c.d.p[0]))]}}
    else{const a=c.pq.map(q=>q.x.map(e=>rd(val(e,x))));if(c.pe){const k=c.pe[1]===c.pq[0]?0:1,z=out.get(c.pe[1].l.e.id),u=G.uni(G.sub(z.p[1],z.p[0])),w=G.sub(a[1-k],z.p[0]);a[k]=G.add(z.p[0],u,w[0]*u[0]+w[1]*u[1])}const m=[0,1].map(i=>(a[0][i]+a[1][i]-c.d.p[0][i]-c.d.p[1][i])/2);d.p=[...a,G.add(c.d.p[n],m)]}out.set(d.id,d)}
  return ents.map(e=>out.get(e.id)||e)}
const pesos=(S,an)=>{for(const q of new Set([...S.E.values()].filter(q=>q.r&&!q.ref).map(q=>q.r))){const k=val(q,S.x);S.ec.push({pr:4.5,f:a=>a[0]-k,a:[q]})}for(const e of an||[])if(e.c.length){const k=val(e,S.x);S.ec.push({pr:5,f:a=>a[0]-k,a:[e]})}ordena(S);return new Float64Array(S.x.length).fill(1)}; // an: lo que se queda en su sitio si puede
const ordena=S=>S.ec.sort((a,b)=>a.pr-b.pr||(a.cota&&b.cota?b.cota.v-a.cota.v:0));
/* cambia la cota id del dibujo abierto */
Restr.cambia=(doc0,id,v1)=>{const doc=JSON.parse(JSON.stringify(doc0)),d=doc.ents.find(e=>e.id===id&&e.t==='D');if(!d)return{error:'Eso no es una cota.'};const v0=Restr.valor(d);if(Math.abs(v0-v1)<1e-9)return{doc,otras:[]};if(d.k==='ang'?!(v1>0&&v1<360):!(v1>=0)||(v1===0&&d.k!=='h'&&d.k!=='v'))return{error:'Esa medida no es posible.'};
  const S=monta(doc.ents),c=S.cotas.find(c=>c.d.id===id);if(!c)return{error:'Esa cota no toca nada que se pueda mover: sus dos puntos son referencias fijas o están sueltos.'};
  const an=new Map(doc.ents.filter(e=>e.t==='D').map(e=>[e.id,G.textoCota(e)]));c.ec.pr=0;c.ec.fija=true;ordena(S);const w=pesos(S,c.an),n=Math.min(24,Math.max(4,Math.ceil(Math.abs(v1-v0)/Math.max(1,v0)*8)));
  for(let i=1;i<=n;i++){const a=c.v;c.v=v0+(v1-v0)*i/n;if(c.ec.fuera||!resuelve(S,w,Math.abs(c.v-a)*.05)||c.ec.fuera)return{error:`Con ${G.num(v1)} el esbozo no cuadra con las referencias o con lo demás. Prueba otra medida.`}}
  const e=escribe(S,doc.ents);if(!e)return{error:`Con ${G.num(v1)} el dibujo se cruza consigo mismo. Prueba otra medida.`};doc.ents=e;
  const otras=e.filter(x=>x.t==='D'&&x.id!==id&&an.get(x.id)!==G.textoCota(x)).map(x=>`${an.get(x.id)} → ${G.textoCota(x)}`);return{doc,otras:[...new Set(otras)]}};
/* las referencias han cambiado de sitio: el esbozo las sigue con sus cotas. ents lleva ya las nuevas; ant, las de antes */
Restr.sigue=(ents,ant)=>{const nu=new Map(ents.filter(e=>e.la==='ref').map(e=>[e.id,e]));let cur=ents.map(e=>G.clone(ant.find(a=>a.id===e.id)||e));const N=6;
  const med=(a,b,t)=>{if(a.t!==b.t)return b;const m=(p,q)=>[0,1].map(i=>p[i]+(q[i]-p[i])*t);if(a.t==='L')return{...b,p:[m(a.p[0],b.p[0]),m(a.p[1],b.p[1])]};return{...b,c:m(a.c,b.c),r:a.r+(b.r-a.r)*t}};
  for(let i=1;i<=N;i++){const v=cur.filter(e=>e.la==='ref'),sig=cur.map(e=>{const a=ant.find(x=>x.id===e.id);return e.la==='ref'&&a&&nu.has(e.id)?i===N?G.clone(nu.get(e.id)):med(a,nu.get(e.id),i/N):e}),S=monta(sig,v);ordena(S);const mv=Math.max(1e-6,...v.map(a=>{const b=sig.find(e=>e.id===a.id);return a.t==='L'&&b.t==='L'?Math.max(G.dist(a.p[0],b.p[0]),G.dist(a.p[1],b.p[1])):a.c&&b.c?G.dist(a.c,b.c)+Math.abs(a.r-b.r):0}));
    if(!resuelve(S,pesos(S),mv*.05))return null;cur=escribe(S,sig);if(!cur)return null}
  return cur};
/* arrastrar un punto de control respetando lo demás */
Restr.arrastra=(ents,id,i,p)=>{const S=monta(ents),q=S.E.get(id);if(!q||q.ref)return null;const e=q.e,fx=(n,p)=>[0,1].forEach(k=>S.ec.push({pr:2.5,f:a=>a[0]-p[k],a:[n.x[k]]}));
  if(e.t==='L'){if(i<2)fx(q.n[i],p);else{const m=G.punto(e,.5);q.n.forEach((n,k)=>fx(n,G.add(e.p[k],G.sub(p,m))))}}else if(e.t==='C'){if(!i)fx(q.n[0],p);else S.ec.push({pr:2.5,f:a=>a[0]-Math.max(.01,G.dist(p,e.c)),a:[q.r]})}else fx(q.n[i===2?0:i+1],p);
  ordena(S);if(!resuelve(S,pesos(S,i&&e.t==='C'?q.n[0].x:null),1e-4))return null;return escribe(S,ents)};
/* cuántas medidas faltan y qué objetos se pueden mover todavía */
Restr.estado=ents=>{const S=monta(ents.filter(e=>e.la!=='aux'));ordena(S);const n=S.x.length,w=new Float64Array(n).fill(1),{Q}=filas(S,S.x,w,{}),fij=i=>{let s=0;for(const g of Q)s+=g[i]*g[i];return s>1-1e-6},su=new Set();for(const[id,q]of S.E)if(!q.ref&&[...q.n.flatMap(k=>k.x),...(q.r?[q.r]:[])].some(e=>e.c.some(([i])=>!fij(i))))su.add(id);return{faltan:n-Q.length,sueltos:su}};
}
