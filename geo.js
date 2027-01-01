/* Geometría 2D: entidades, intersecciones, regiones cerradas, primitivas de dibujo */
const G={};
{
const TAU=Math.PI*2, EPS=1e-6;
const hyp=Math.hypot, nz=a=>((a%TAU)+TAU)%TAU;
const dist=(a,b)=>hyp(a[0]-b[0],a[1]-b[1]);
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const uni=v=>{const l=hyp(v[0],v[1])||1;return[v[0]/l,v[1]/l]};
const ang=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const pol=(c,r,a)=>[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)];
const L=(a,b,la)=>({t:'L',p:[[...a],[...b]],la});
const C=(c,r,la)=>({t:'C',c:[...c],r,la});
const A=(c,r,a0,a1,la)=>({t:'A',c:[...c],r,a0:nz(a0),a1:nz(a1),la});
const span=e=>{if(e.t==='C')return TAU;const s=nz(e.a1-e.a0);return s<1e-9?TAU:s};
const ends=e=>e.t==='L'?e.p:e.t==='A'?[pol(e.c,e.r,e.a0),pol(e.c,e.r,e.a1)]:[];
const inArc=(e,a,tol=1e-6)=>{if(e.t==='C')return true;const d=nz(a-e.a0);return d<=span(e)+tol||d>=TAU-tol};
const clone=o=>JSON.parse(JSON.stringify(o));

/* Transformación afín: puntos f(p); k=escala; esp=refleja; rot=giro (rad) */
function xform(e,f,{k=1,esp=false,rot=0,eje=0}={}){
  e=clone(e);
  if(e.p)e.p=e.p.map(f);
  if(e.c)e.c=f(e.c);
  if(e.r)e.r*=Math.abs(k);
  if(e.t==='A'){let a=e.a0,b=e.a1;if(esp){e.a0=nz(2*eje-b);e.a1=nz(2*eje-a)}else{e.a0=nz(a+rot);e.a1=nz(b+rot)}}
  if(e.t==='B'){e.k=(e.k||1)*Math.abs(k);if(esp){e.esp=!e.esp;e.rot=nz(2*eje-(e.rot||0))}else e.rot=nz((e.rot||0)+rot)}
  if(e.t==='T'){e.h*=Math.abs(k);if(!esp)e.rot=(e.rot||0)+rot}
  if(e.t==='S'&&e.a)e.a*=Math.abs(k);
  if(e.t==='H')e.loops=e.loops.map(l=>l.map(f));
  if(e.t==='D'&&(e.k==='h'||e.k==='v')&&Math.abs(Math.sin(rot))>.999)e.k=e.k==='h'?'v':'h';
  return e;
}
const mover=(e,d)=>xform(e,p=>add(p,d));
const girar=(e,c,a)=>xform(e,p=>{const x=p[0]-c[0],y=p[1]-c[1],s=Math.sin(a),k=Math.cos(a);return[c[0]+x*k-y*s,c[1]+x*s+y*k]},{rot:a});
const escalar=(e,c,k)=>xform(e,p=>[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k],{k});
const simetria=(e,a,b)=>{const u=uni(sub(b,a));return xform(e,p=>{const v=sub(p,a),d=v[0]*u[0]+v[1]*u[1];return[2*(a[0]+d*u[0])-p[0],2*(a[1]+d*u[1])-p[1]]},{esp:true,eje:Math.atan2(u[1],u[0])})};

/* Intersecciones. inf: ignora los límites de a y/o b */
function lineLine(a,b,c,d){const r=sub(b,a),s=sub(d,c),k=r[0]*s[1]-r[1]*s[0];if(Math.abs(k)<1e-12*(hyp(...r)*hyp(...s)||1))return null;const q=sub(c,a);return{t:(q[0]*s[1]-q[1]*s[0])/k,u:(q[0]*r[1]-q[1]*r[0])/k}}
const onSeg=(e,p,tol=1e-5)=>{const[a,b]=e.p,d=sub(b,a),l=hyp(...d)||1,t=((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/l;return t>-tol&&t<l+tol};
const vale=(e,p,inf)=>inf||(e.t==='L'?onSeg(e,p):inArc(e,ang(e.c,p),1e-5/e.r));
function inter(a,b,infA=false,infB=false){
  let r=[];
  if(a.t==='L'&&b.t==='L'){const k=lineLine(...a.p,...b.p);if(k)r=[add(a.p[0],sub(a.p[1],a.p[0]),k.t)]}
  else if(a.t==='L'||b.t==='L'){
    const l=a.t==='L'?a:b,c=a.t==='L'?b:a,u=uni(sub(l.p[1],l.p[0])),v=sub(c.c,l.p[0]),t=v[0]*u[0]+v[1]*u[1],h=add(l.p[0],u,t),d=dist(h,c.c);
    if(d<c.r-1e-7){const q=Math.sqrt(c.r*c.r-d*d);r=[add(h,u,-q),add(h,u,q)]}else if(d<c.r+1e-5)r=[h];
  }else{
    const d=dist(a.c,b.c);if(d<1e-9)return[];
    if(d>a.r+b.r+1e-5||d<Math.abs(a.r-b.r)-1e-5)return[];
    const x=(a.r*a.r-b.r*b.r+d*d)/(2*d),h2=a.r*a.r-x*x,u=uni(sub(b.c,a.c)),m=add(a.c,u,x);
    if(h2<1e-6)r=[m];else{const h=Math.sqrt(h2);r=[[m[0]-u[1]*h,m[1]+u[0]*h],[m[0]+u[1]*h,m[1]-u[0]*h]]}
  }
  return r.filter(p=>vale(a,p,infA)&&vale(b,p,infB));
}
/* parámetro 0..1 a lo largo de la entidad */
const par=(e,p)=>{if(e.t==='L'){const d=sub(e.p[1],e.p[0]);return((p[0]-e.p[0][0])*d[0]+(p[1]-e.p[0][1])*d[1])/(d[0]*d[0]+d[1]*d[1]||1)}
  const a0=e.t==='C'?0:e.a0;let d=nz(ang(e.c,p)-a0);if(e.t==='A'&&d>span(e)+(TAU-span(e))/2)d-=TAU;return d/span(e)};
const punto=(e,t)=>e.t==='L'?add(e.p[0],sub(e.p[1],e.p[0]),t):pol(e.c,e.r,(e.t==='C'?0:e.a0)+t*span(e));
const trozo=(e,t0,t1)=>{const o={...clone(e)};delete o.id;delete o.ros;delete o.prof;delete o.lg;if(e.t==='L'){o.p=[punto(e,t0),punto(e,t1)];return o}
  const a=e.t==='C'?0:e.a0,s=span(e);o.t='A';o.a0=nz(a+t0*s);o.a1=nz(a+t1*s);return o};
function cerca(e,p){ // punto más cercano
  if(e.t==='L'){return punto(e,Math.max(0,Math.min(1,par(e,p))))}
  if(e.t==='C')return pol(e.c,e.r,ang(e.c,p));
  if(e.t==='A'){const a=ang(e.c,p);if(inArc(e,a))return pol(e.c,e.r,a);const[q,w]=ends(e);return dist(q,p)<dist(w,p)?q:w}
  return null;
}
const pip=(l,p)=>{let c=false;for(let i=0,j=l.length-1;i<l.length;j=i++){const a=l[i],b=l[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const area=l=>{let s=0;for(let i=0,j=l.length-1;i<l.length;j=i++)s+=l[j][0]*l[i][1]-l[i][0]*l[j][1];return s/2};
const caja=pts=>{let a=[1/0,1/0,-1/0,-1/0];for(const p of pts){a[0]=Math.min(a[0],p[0]);a[1]=Math.min(a[1],p[1]);a[2]=Math.max(a[2],p[0]);a[3]=Math.max(a[3],p[1])}return a};
/* bloques: de coordenadas del bloque a las del dibujo, y entidades sueltas que lo forman */
const deBloque=(e,q)=>{const k=e.k||1,x=q[0]*k,y=(e.esp?-q[1]:q[1])*k,c=Math.cos(e.rot||0),s=Math.sin(e.rot||0);return[e.p[0][0]+x*c-y*s,e.p[0][1]+x*s+y*c]};
const aBloque=(e,p)=>{const k=e.k||1,c=Math.cos(e.rot||0),s=Math.sin(e.rot||0),x=p[0]-e.p[0][0],y=p[1]-e.p[0][1],u=(x*c+y*s)/k,v=(-x*s+y*c)/k;return[u,e.esp?-v:v]};
function abre(e,defs,uno,n=0){const d=(defs||(G.defs&&G.defs())||{})[e.b];if(!d||n>8)return[];const o=[],k=e.k||1;
  d.ents.forEach((x,i)=>{let y=x;if(e.esp)y=xform(y,p=>[p[0],-p[1]],{esp:true,eje:0});if(k!==1)y=xform(y,p=>[p[0]*k,p[1]*k],{k});if(e.rot)y=girar(y,[0,0],e.rot);y=mover(y,e.p[0]);
    if(k!==1){if(y.g)y.g*=k;if(y.ros){y.ros={...y.ros,p:y.ros.p*k};for(const z of['d','len','prof'])if(y.ros[z])y.ros[z]*=k}if(y.prof)y.prof*=k}
    y.id=e.id+'#'+i;y.de=e.de||e.id;if(!e.con)y.suelto=true;if(y.t==='B'){y.con=e.con;if(!uno){o.push(...abre(y,defs,false,n+1));return}}o.push(y)});return o}
function bbox(e){
  if(e.t==='B'){const c=abre(e).map(bbox).filter(b=>b.every(isFinite));return c.length?caja(c.flatMap(b=>[[b[0],b[1]],[b[2],b[3]]])):caja(e.p)}
  if(e.t==='C')return[e.c[0]-e.r,e.c[1]-e.r,e.c[0]+e.r,e.c[1]+e.r];
  if(e.t==='A'){const q=[...ends(e)];for(let i=0;i<4;i++)if(inArc(e,i*Math.PI/2))q.push(pol(e.c,e.r,i*Math.PI/2));return caja(q)}
  if(e.t==='H')return caja(e.loops.flat());
  if(e.t==='P')return caja(e.ps.flatMap(q=>q.pts));
  if(e.t==='T'){const w=e.h*.62*e.s.length,q=[[0,0],[w,0],[w,e.h],[0,e.h]].map(v=>{const a=(e.rot||0),x=v[0]-(e.al==='c'?w/2:0);return[e.p[0][0]+x*Math.cos(a)-v[1]*Math.sin(a),e.p[0][1]+x*Math.sin(a)+v[1]*Math.cos(a)]});return caja(q)}
  return caja(e.p);
}

/* ---- Regiones cerradas ---- */
function regiones(ents){
  const cur=ents.filter(e=>(e.t==='L'&&dist(...e.p)>1e-4)||((e.t==='C'||e.t==='A')&&e.r>1e-4));
  const corte=cur.map(e=>e.t==='L'?[0,1]:e.t==='C'?[0,.5,1]:[0,1,...[0,1,2,3].map(i=>nz(i*Math.PI/2-e.a0)/span(e)).filter(t=>t>.02&&t<.98)]); // los arcos se parten en sus extremos horizontal y vertical, para que las medidas salgan exactas
  const bb=cur.map(bbox);
  for(let i=0;i<cur.length;i++)for(let j=i+1;j<cur.length;j++){
    const a=bb[i],b=bb[j];if(a[0]>b[2]+1e-3||b[0]>a[2]+1e-3||a[1]>b[3]+1e-3||b[1]>a[3]+1e-3)continue;
    const ps=[...inter(cur[i],cur[j])];
    for(const p of ends(cur[i])){const q=cerca(cur[j],p);if(dist(p,q)<1e-3)ps.push(p)}
    for(const p of ends(cur[j])){const q=cerca(cur[i],p);if(dist(p,q)<1e-3)ps.push(p)}
    for(const p of ps){corte[i].push(par(cur[i],p));corte[j].push(par(cur[j],p))}
  }
  const nodos=[],hash=new Map(),K=1e-2;
  const nodo=p=>{const x=Math.floor(p[0]/K),y=Math.floor(p[1]/K);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const n of hash.get((x+i)+','+(y+j))||[])if(dist(nodos[n],p)<2e-3)return n;const n=nodos.push(p)-1,k=x+','+y;hash.has(k)?hash.get(k).push(n):hash.set(k,[n]);return n};
  let ar=[];const visto=new Map();
  cur.forEach((e,i)=>{
    const len=e.t==='L'?dist(...e.p):e.r*span(e),ts=corte[i].map(t=>Math.max(0,Math.min(1,t))).sort((a,b)=>a-b).filter((t,k,v)=>!k||(t-v[k-1])*len>1e-3);
    if((1-ts[ts.length-1])*len>1e-3)ts.push(1);
    for(let k=0;k+1<ts.length;k++){
      const n=e.t==='L'?1:Math.max(2,Math.ceil(span(e)*(ts[k+1]-ts[k])/(TAU/96)-1e-6)),pts=[];
      for(let q=0;q<=n;q++)pts.push(punto(e,ts[k]+(ts[k+1]-ts[k])*q/n));
      const a=nodo(pts[0]),b=nodo(pts[n]);if(a===b)continue;pts[0]=nodos[a];pts[n]=nodos[b];
      const m=punto(e,(ts[k]+ts[k+1])/2),key=Math.min(a,b)+'-'+Math.max(a,b),v=visto.get(key)||[];
      if(v.some(o=>dist(o,m)<5e-3))continue;v.push(m);visto.set(key,v);ar.push({a,b,pts,cv:e.t==='L'?{a:pts[0],b:pts[n]}:{a:pts[0],b:pts[n],m:pts[n>>1],c:e.c,r:e.r}});
    }
  });
  for(let ok=false;!ok;){ok=true;const g=new Map();for(const e of ar){g.set(e.a,(g.get(e.a)||0)+1);g.set(e.b,(g.get(e.b)||0)+1)}const n=ar.filter(e=>g.get(e.a)>1&&g.get(e.b)>1);if(n.length<ar.length)ok=false;ar=n}
  const he=[],sal=new Map();
  ar.forEach(e=>{const i=he.length;he.push({de:e.a,a:e.b,pts:e.pts,tw:i+1,cv:e.cv},{de:e.b,a:e.a,pts:[...e.pts].reverse(),tw:i,cv:vuelta(e.cv)});for(const k of[i,i+1]){const h=he[k];h.an=ang(h.pts[0],h.pts[1]);sal.has(h.de)?sal.get(h.de).push(k):sal.set(h.de,[k])}});
  for(const v of sal.values()){v.sort((x,y)=>he[x].an-he[y].an);v.forEach((k,i)=>he[k].i=i)}
  const pos=[],neg=[];
  he.forEach((h,k)=>{if(h.u)return;const l=[],cv=[];let c=k;while(!he[c].u){const o=he[c];o.u=1;cv.push(o.cv);l.push(...o.pts.slice(0,-1));const v=sal.get(o.a);c=v[(he[o.tw].i-1+v.length)%v.length]}
    const s=area(l);l.cv=s>0?cv:cv.reverse().map(vuelta); // curvas exactas del contorno, para STEP
    if(s>1e-4)pos.push({outer:l,holes:[],area:s,nd:h.de});else if(s<-1e-4)neg.push({outer:l.reverse(),area:-s,nd:h.de,padre:null})});
  // componentes conexas
  const uf=nodos.map((_,i)=>i),f=x=>{while(uf[x]!==x)x=uf[x]=uf[uf[x]];return x};ar.forEach(e=>uf[f(e.a)]=f(e.b));
  pos.forEach(p=>{p.comp=f(p.nd);p.bb=caja(p.outer)});neg.forEach(n=>{n.comp=f(n.nd);n.bb=caja(n.outer)});
  for(const n of neg){let m=null;const q=n.outer[0];for(const p of pos)if(p.comp!==n.comp&&p.area>n.area&&pip(p.outer,q)&&(!m||p.area<m.area))m=p;n.padre=m;if(m)m.holes.push(n.outer)}
  for(const p of pos){p.sil=neg.find(n=>n.comp===p.comp&&pip2(n,p));p.padre=p.sil?p.sil.padre:null}
  return{caras:pos,siluetas:neg};
}
const vuelta=c=>({...c,a:c.b,b:c.a});
const pip2=(n,p)=>n.bb[0]<=p.bb[0]+.01&&n.bb[2]>=p.bb[2]-.01&&n.bb[1]<=p.bb[1]+.01&&n.bb[3]>=p.bb[3]-.01;
const enCara=(f,p)=>pip(f.outer,p)&&!f.holes.some(h=>pip(h,p));
const caraEn=(r,p)=>{let m=null;for(const f of r.caras)if((!m||f.area<m.area)&&enCara(f,p))m=f;return m};
function semilla(f){ // un punto interior
  const b=caja(f.outer),l=[f.outer,...f.holes];let mejor=null;
  for(const k of[.5,.37,.61,.21,.83,.07,.93]){const y=b[1]+(b[3]-b[1])*k+1e-5,xs=[];for(const q of l)for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!==(c[1]>y))xs.push(a[0]+(c[0]-a[0])*(y-a[1])/(c[1]-a[1]))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)if(!mejor||xs[i+1]-xs[i]>mejor.w)mejor={w:xs[i+1]-xs[i],p:[(xs[i]+xs[i+1])/2,y]};if(mejor&&mejor.w>1)break}
  return mejor?mejor.p:f.outer[0];
}

/* ---- Primitivas para pintar/exportar ----  l: polilínea · a: arco · t: texto · f: relleno */
const num=(v,d=2)=>{const s=(Math.round(v*10**d)/10**d).toFixed(d).replace(/\.?0+$/,'');return(s==='-0'?'0':s||'0').replace('.',',')};
function textoCota(e){
  const p=e.p,v=e.k==='h'?Math.abs(p[1][0]-p[0][0]):e.k==='v'?Math.abs(p[1][1]-p[0][1]):e.k==='ang'?0:dist(p[0],p[1]);
  let s;if(e.k==='ang'){s=num(angCota(e).sp*180/Math.PI)+'°'}else s=(e.k==='dia'?'Ø':e.k==='rad'?'R':'')+num(e.k==='dia'?v*2:v);
  return e.s?e.s.replace(/<>/g,s):s;
}
function angCota(e){const[v,a,b,q]=e.p,x=ang(v,a),y=ang(v,b),z=ang(v,q);let a0=x,sp=nz(y-x);if(nz(z-x)>sp){a0=y;sp=TAU-sp}return{a0,sp,r:Math.max(dist(v,q),1e-3)}}
function rayado(e){
  const o=[],a=(e.an??45)*Math.PI/180,g=e.g||3,u=[Math.cos(a),Math.sin(a)],n=[-u[1],u[0]],pr=e.loops.flat().map(p=>p[0]*n[0]+p[1]*n[1]);
  const m0=Math.min(...pr),m1=Math.max(...pr);if((m1-m0)/g>4000)return o;
  for(let k=Math.ceil(m0/g);k*g<m1;k++){const d=k*g+1e-6,xs=[];for(const l of e.loops)for(let i=0,j=l.length-1;i<l.length;j=i++){const p=l[i],q=l[j],s=p[0]*n[0]+p[1]*n[1]-d,t=q[0]*n[0]+q[1]*n[1]-d;if((s>0)!==(t>0)){const w=s/(s-t),x=p[0]+(q[0]-p[0])*w,y=p[1]+(q[1]-p[1])*w;xs.push(x*u[0]+y*u[1])}}
    xs.sort((x,y)=>x-y);let tr=[];for(let i=0;i+1<xs.length;i+=2)tr.push([xs[i],xs[i+1]]);
    for(const l of e.quita||[]){const c=[];for(let i=0,j=l.length-1;i<l.length;j=i++){const s=l[i][0]*n[0]+l[i][1]*n[1]-d,t=l[j][0]*n[0]+l[j][1]*n[1]-d;if((s>0)!==(t>0)){const w=s/(s-t);c.push((l[i][0]+(l[j][0]-l[i][0])*w)*u[0]+(l[i][1]+(l[j][1]-l[i][1])*w)*u[1])}}if(c.length<2)continue;const a=Math.min(...c),b=Math.max(...c);tr=tr.flatMap(([p,q])=>b<=p||a>=q?[[p,q]]:[[p,a],[b,q]].filter(z=>z[1]-z[0]>1e-6))}
    xs.length=0;for(const t of tr)xs.push(...t);for(let i=0;i+1<xs.length;i+=2)o.push({k:'l',pts:[[xs[i]*u[0]+d*n[0],xs[i]*u[1]+d*n[1]],[xs[i+1]*u[0]+d*n[0],xs[i+1]*u[1]+d*n[1]]]})}
  return o;
}
function prims(e,esc=1){ // esc = mm de modelo por mm de papel
  if(e.t==='B')return abre(e).flatMap(x=>prims(x,esc));
  if(e.t==='L')return[{k:'l',pts:e.p}];
  if(e.t==='C')return[{k:'a',c:e.c,r:e.r,a0:0,a1:TAU}];
  if(e.t==='A')return[{k:'a',c:e.c,r:e.r,a0:e.a0,a1:e.a0+span(e)}];
  if(e.t==='T')return[{k:'t',p:e.p[0],s:e.s,h:e.h,rot:e.rot||0,al:e.al||'l'}];
  if(e.t==='H')return rayado(e);
  if(e.t==='P')return e.ps;
  if(e.t==='S')return Sold.prims(e,esc);
  if(e.t!=='D')return[];
  const h=(e.h||3)*esc,f=2.6*esc,o=[],s=textoCota(e),lin=(a,b)=>o.push({k:'l',pts:[a,b]});
  const fl=(p,u)=>{const n=[-u[1],u[0]],q=add(p,u,-f);o.push({k:'f',pts:[p,add(q,n,f*.17),add(q,n,-f*.17)]})};
  const tx=(p,a)=>{let r=nz(a);if(r>Math.PI/2+.02&&r<=Math.PI*1.5+.02)r-=Math.PI;const n=[-Math.sin(r),Math.cos(r)];o.push({k:'t',p:add(p,n,h*.35),s,h,rot:r,al:'c'})};
  const tw=s.length*h*.6;
  if(e.k==='h'||e.k==='v'||e.k==='ali'){
    const[a,b,q]=e.p,u=e.k==='h'?[1,0]:e.k==='v'?[0,1]:uni(sub(b,a)),n=[-u[1],u[0]],pr=p=>{const v=sub(q,p);return add(p,n,v[0]*n[0]+v[1]*n[1])};
    let c=pr(a),d=pr(b),A1=a,B1=b;if((d[0]-c[0])*u[0]+(d[1]-c[1])*u[1]<0){[c,d]=[d,c];[A1,B1]=[b,a]}
    for(const[x,y]of[[A1,c],[B1,d]]){const w=uni(sub(y,x));if(dist(x,y)>1.2*esc)lin(add(x,w,esc),add(y,w,1.5*esc))}
    const l=dist(c,d),t=(q[0]-c[0])*u[0]+(q[1]-c[1])*u[1];
    if(l>2.6*f){lin(c,d);fl(c,[-u[0],-u[1]]);fl(d,u)}else{lin(add(c,u,-2*f),add(d,u,2*f));fl(c,u);fl(d,[-u[0],-u[1]])}
    let m=l/2;if(tw>l*.95){if(t<0||t>l)m=t<l/2?-2*f-tw/2:l+2*f+tw/2,lin(m<0?c:d,add(c,u,m<0?m-tw/2:m+tw/2))}
    tx(add(c,u,m),Math.atan2(u[1],u[0]));
  }else if(e.k==='dia'||e.k==='rad'){
    const[c,p,q]=e.p,r=dist(c,p),u=uni(sub(q,c)),dq=dist(c,q),x=add(c,u,r),y=add(c,u,-r);
    const tl=tw+1.5*esc;
    if(dq<r){if(e.k==='dia'){lin(x,y);fl(y,[-u[0],-u[1]])}else lin(c,x);fl(x,u);tx(add(c,u,e.k==='dia'?0:r/2),Math.atan2(u[1],u[0]))}
    else{fl(x,[-u[0],-u[1]]);lin(x,q);const g=u[0]<0?-1:1,z=[q[0]+g*tl,q[1]];lin(q,z);tx([(q[0]+z[0])/2,q[1]],0)}
  }else if(e.k==='ang'){
    const v=e.p[0],{a0,sp,r}=angCota(e),a1=a0+sp;o.push({k:'a',c:v,r,a0,a1});
    [[a0,1],[a1,2]].forEach(([a,i])=>{const d=dist(v,e.p[i]);if(d<r)lin(pol(v,d+esc,a),pol(v,r+1.5*esc,a))});
    fl(pol(v,r,a0),[Math.sin(a0),-Math.cos(a0)]);fl(pol(v,r,a1),[-Math.sin(a1),Math.cos(a1)]);
    const m=a0+sp/2;tx(pol(v,r,m),m-Math.PI/2);
  }
  return o;
}
function dAEnt(e,p,esc){ // distancia de un punto a la entidad pintada
  if(e.t==='B')return Math.min(1/0,...abre(e).map(x=>dAEnt(x,p,esc)));
  if(e.t==='L'||e.t==='C'||e.t==='A')return dist(cerca(e,p),p);
  if(e.t==='T'){const b=bbox(e);return p[0]>b[0]&&p[0]<b[2]&&p[1]>b[1]&&p[1]<b[3]?0:1/0}
  if(e.t==='H'){let m=1/0;for(const l of e.loops)for(let i=0,j=l.length-1;i<l.length;j=i++)m=Math.min(m,dist(cerca({t:'L',p:[l[j],l[i]]},p),p));for(const q of prims(e))m=Math.min(m,dist(cerca({t:'L',p:q.pts},p),p));return m}
  let m=1/0;for(const q of prims(e,esc)){if(q.k==='l')m=Math.min(m,dist(cerca({t:'L',p:q.pts},p),p));if(q.k==='a')m=Math.min(m,dist(cerca({t:'A',c:q.c,r:q.r,a0:nz(q.a0),a1:nz(q.a1)},p),p));if(q.k==='t'){const v=sub(p,q.p),x=v[0]*Math.cos(q.rot)+v[1]*Math.sin(q.rot),y=-v[0]*Math.sin(q.rot)+v[1]*Math.cos(q.rot),w=q.s.length*q.h*.3;if(Math.abs(x)<w&&y>-q.h*.2&&y<q.h)m=0}}return m;
}
function empalme(a,b,pa,pb,r){ // dos líneas; devuelve {a,b,arco}
  const X=inter(a,b,true,true)[0];if(!X)return null;
  const lado=(l,p)=>{const u=uni(sub(l.p[1],l.p[0])),s=(p[0]-X[0])*u[0]+(p[1]-X[1])*u[1]>=0?1:-1;return[u[0]*s,u[1]*s]};
  const u=lado(a,pa),v=lado(b,pb),nue=(l,d,q)=>{const lejos=(l.p[0][0]-X[0])*d[0]+(l.p[0][1]-X[1])*d[1]>(l.p[1][0]-X[0])*d[0]+(l.p[1][1]-X[1])*d[1]?0:1;const n=clone(l);n.p=lejos===0?[l.p[0],q]:[q,l.p[1]];return n};
  if(r<EPS)return{a:nue(a,u,X),b:nue(b,v,X)};
  const th=Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1])));if(th<1e-4||th>Math.PI-1e-4)return null;
  const d=r/Math.tan(th/2),p=add(X,u,d),q=add(X,v,d),c=add(X,uni([u[0]+v[0],u[1]+v[1]]),r/Math.sin(th/2));
  let a0=ang(c,p),a1=ang(c,q);if(nz(a1-a0)>Math.PI)[a0,a1]=[a1,a0];
  return{a:nue(a,u,p),b:nue(b,v,q),arco:A(c,r,a0,a1,a.la)};
}
function chaflan(a,b,pa,pb,d1,d2){const k=empalme(a,b,pa,pb,0);if(!k)return null;const X=inter(a,b,true,true)[0],m=(l,d)=>{const i=dist(l.p[0],X)<dist(l.p[1],X)?0:1,u=uni(sub(l.p[1-i],X)),q=add(X,u,d);const n=clone(l);n.p[i]=q;return[n,q]};const[x,p]=m(k.a,d1),[y,q]=m(k.b,d2);return{a:x,b:y,arco:L(p,q,a.la)}}
function recortar(e,p,otros){
  let ts=[];for(const o of otros)if('LCA'.includes(o.t))for(const q of inter(e,o))ts.push(par(e,q));
  const t=par(e,p);
  if(e.t==='C'){ts=ts.map(x=>((x%1)+1)%1).sort((a,b)=>a-b);if(ts.length<2)return null;let i=ts.findIndex(x=>x>t);const hi=i<0?ts[0]:ts[i],lo=i<=0?ts[ts.length-1]:ts[i-1];const o=clone(e);delete o.id;delete o.ros;delete o.prof;delete o.lg;o.t='A';o.a0=nz(hi*TAU);o.a1=nz(lo*TAU);return[o]}
  ts=ts.filter(x=>x>1e-6&&x<1-1e-6).sort((a,b)=>a-b);if(!ts.length)return null;
  const lo=ts.filter(x=>x<t).pop(),hi=ts.find(x=>x>t),r=[];if(lo!==undefined)r.push(trozo(e,0,lo));if(hi!==undefined)r.push(trozo(e,hi,1));return r;
}
function alargar(e,p,otros){
  if(e.t==='C')return null;const fin=par(e,p)>.5;let m=null;
  for(const o of otros)if('LCA'.includes(o.t))for(const q of inter(e,o,true,false)){
    let t=par(e,q);if(e.t==='A'){const a=nz(ang(e.c,q)-(fin?e.a1:e.a0)),d=fin?a:TAU-a;if(d>1e-5&&d<TAU-span(e)&&(m===null||d<m.d))m={d,q}}
    else{const d=fin?t-1:-t;if(d>1e-6&&(m===null||d<m.d))m={d,q}}}
  if(!m)return null;const n=clone(e);if(e.t==='L')n.p[fin?1:0]=m.q;else n[fin?'a1':'a0']=nz(ang(e.c,m.q));return n;
}
function desfase(e,d,p){const n=clone(e);delete n.id;delete n.ros;delete n.prof;delete n.lg;if(e.t==='L'){const u=uni(sub(e.p[1],e.p[0])),k=[-u[1],u[0]],s=(p[0]-e.p[0][0])*k[0]+(p[1]-e.p[0][1])*k[1]>=0?d:-d;n.p=e.p.map(q=>add(q,k,s));return n}if(e.t==='C'||e.t==='A'){n.r=e.r+(dist(p,e.c)>e.r?d:-d);return n.r>1e-6?n:null}return null}
function arco3(a,b,c,la){const d=2*(a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]));if(Math.abs(d)<1e-9)return null;const q=p=>p[0]*p[0]+p[1]*p[1],o=[(q(a)*(b[1]-c[1])+q(b)*(c[1]-a[1])+q(c)*(a[1]-b[1]))/d,(q(a)*(c[0]-b[0])+q(b)*(a[0]-c[0])+q(c)*(b[0]-a[0]))/d];let x=ang(o,a),y=ang(o,b),z=ang(o,c);if(nz(y-x)>nz(z-x))[x,z]=[z,x];return A(o,dist(o,a),x,z,la)}
Object.assign(G,{abre,deBloque,aBloque,TAU,nz,dist,add,sub,uni,ang,pol,L,C,A,span,ends,inArc,clone,xform,mover,girar,escalar,simetria,inter,par,punto,trozo,cerca,pip,area,caja,bbox,regiones,enCara,caraEn,semilla,num,textoCota,angCota,prims,dAEnt,empalme,chaflan,recortar,alargar,desfase,arco3});
}
if(typeof module!=='undefined')module.exports=G;
