/* Vistas en corte o redibujadas desde el sólido: sección rayada, aristas vistas, marca del plano y control de ocultas.
   doc.cortes[vista]={tipo:'gen'|'total'|'medio', v, p, lado:'der'|'izq'|'arr'|'aba', oc}. p es un punto del plano en la vista v, así sigue a las cotas. */
const Corte={};
{
const ix=v=>v.findIndex(x=>x),aM=(f,p)=>[0,1,2].map(i=>f.O[i]+(p[0]-f.b[0])*f.U[i]+(p[1]-f.b[1])*f.V[i]);
Corte.TIPOS=[['no','Como está dibujada'],['gen','Redibujada desde el 3D'],['total','Corte total'],['medio','Medio corte'],['queb','Corte quebrado (por una línea)']];
Corte.marcos=()=>{const r=App.res3;if(r&&r.M)return r.M;const v=S.detectar(App.doc,regs());return v&&S.marcos(v)};
Corte.vistaDe=(M,p)=>{let m=null;for(const k of S.ROL){if(!M[k])continue;const b=M[k].b,d=Math.hypot(Math.max(b[0]-p[0],0,p[0]-b[2]),Math.max(b[1]-p[1],0,p[1]-b[3]));if(!m||d<m.d)m={k,d}}return m&&m.k};
Corte.sirve=(M,k,v)=>v!==k&&M[v]&&[ix(M[v].U),ix(M[v].V)].includes(ix(M[k].W));
/* plano en coordenadas de la vista: w0 = altura del plano hacia el que mira, us = eje de simetría del medio corte */
function plano(M,k,c){const f=M[k],iw=ix(f.W),iu=ix(f.U);let P=M.dim.map(x=>x/2);if(c.p&&M[c.v]&&Corte.sirve(M,k,c.v)){const g=M[c.v],q=aM(g,c.p);P=P.map((x,i)=>[ix(g.U),ix(g.V)].includes(i)?q[i]:x)}
  // lo que el punto no fija se toma del eje de un círculo que pase por ahí; si no lo hay, la mitad
  const iv=ix(f.V),sabe=new Set(c.p&&M[c.v]&&Corte.sirve(M,k,c.v)?[ix(M[c.v].U),ix(M[c.v].V)]:[]);
  for(const n of[0,1,2])if(!sabe.has(n)){let m=null;for(const e of App.doc.ents){if(e.t!=='C'||!App.doc.capas[e.la].con)continue;const o=Corte.vistaDe(M,e.c),g=M[o],b=G.bbox(e);if(b[0]<g.b[0]-.1||b[1]<g.b[1]-.1||b[2]>g.b[2]+.1||b[3]>g.b[3]+.1)continue;const ej=[ix(g.U),ix(g.V)];if(!ej.includes(n))continue;const q=aM(g,e.c),ot=ej.find(x=>x!==n);if(Math.abs(q[ot]-P[ot])<.05&&(!m||e.r>m.r))m={r:e.r,x:q[n]}}if(m)P[n]=m.x}
  return{pos:P[iw],w0:(P[iw]-f.O[iw])*f.W[iw],us:(P[iu]-f.O[iu])*f.U[iu],vs:(P[iv]-f.O[iv])*f.V[iv],P}}
/* esquina (en la vista) de la mitad que se corta, y recta que separa las dos mitades */
const mitad=(c,us,vs,R)=>({der:[us,-R],izq:[us-2*R,-R],arr:[-R,vs],aba:[-R,vs-2*R]})[c.lado||'der'];
const aVista=(m,f,g)=>{const O=f.O,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];return g(m.transform([f.U[0],f.V[0],f.W[0],0,f.U[1],f.V[1],f.W[1],0,f.U[2],f.V[2],f.W[2],0,-dot(f.U,O),-dot(f.V,O),-dot(f.W,O),1]))};
/* quita del sólido el cuarto del primer medio corte del plano, para verlo en 3D; sin medio corte, el cuarto delantero izquierdo */
Corte.cuarto=(MF,s,doc,M,manual)=>{const b=s.boundingBox(),cs=doc.cortes||{},ba=[],g=x=>(ba.push(x),x);try{
  const R=2*Math.hypot(...[0,1,2].map(i=>b.max[i]-b.min[i]))+10;let k=M&&S.ROL.find(r=>M[r]&&cs[r]&&cs[r].tipo==='medio');const off=manual&&M&&M.planta?[M.planta.b[0],M.planta.b[1],0]:[0,0,0];
  if(!k&&(!M||(manual&&!M.planta)))return s.subtract(g(g(MF.Manifold.cube([R,R,2*R])).translate([(b.min[0]+b.max[0])/2-R,(b.min[1]+b.max[1])/2-R,-R])));
  const c=k?cs[k]:{tipo:'medio',lado:'izq'};k=k||'alzado';const f=M[k],{w0,us,vs}=plano(M,k,c),e=mitad(c,us,vs,R),O=f.O;
  return s.subtract(g(g(g(MF.Manifold.cube([2*R,2*R,R])).translate([e[0],e[1],w0])).transform([...f.U,0,...f.V,0,...f.W,0,O[0]+off[0],O[1]+off[1],O[2]+off[2],1])))}finally{for(const x of ba)try{x.delete()}catch{}}};
Corte.plano=plano;
/* ---- corte quebrado: planos paralelos siguiendo una línea dibujada en otra vista ----
   c.pts son los puntos pinchados en la vista c.vq; entre dos que no están a la misma altura se pone un salto */
Corte.pasos=(pts,e)=>{const n=1-e,cs=App.doc.ents.filter(x=>x.t==='C'&&App.doc.capas[x.la]?.con),cen=p=>cs.some(c=>G.dist(c.c,p)<.05),en=(c,p)=>G.dist(c.c,p)<c.r-1e-6,l=pts.map(p=>[...p]),z=l.length-1;
  // los extremos que no están en un agujero se ponen a la altura del punto de al lado: la línea entra y sale recta
  if(!cen(l[0])&&(z>1||cen(l[1])))if(Math.abs(l[0][e]-l[1][e])>.01)l[0][n]=l[1][n];if(!cen(l[z])&&(z>1||cen(l[z-1])))if(Math.abs(l[z][e]-l[z-1][e])>.01)l[z][n]=l[z-1][n];
  // el salto va en el centro del hueco más ancho que no pise ningún agujero ni cilindro
  const salto=(a,b)=>{const[lo,hi]=[a[e],b[e]].sort((x,y)=>x-y),[p,q]=[a[n],b[n]].sort((x,y)=>x-y),ta=[];for(const c of cs){if(en(c,a)&&en(c,b))continue;const d=Math.max(p-c.c[n],c.c[n]-q,0);if(d<c.r-1e-6){const m=Math.sqrt(c.r*c.r-d*d);ta.push([c.c[e]-m,c.c[e]+m])}}ta.sort((x,y)=>x[0]-y[0]);let x=lo,m=null;for(const[u,v]of[...ta,[hi,hi]]){const f=Math.min(u,hi);if(f-x>.2&&(!m||f-x>m[1]-m[0]+1e-6))m=[x,f];x=Math.max(x,v)}return m?(m[0]+m[1])/2:(lo+hi)/2};
  const o=[l[0]];for(let i=1;i<l.length;i++){const a=o[o.length-1],b=l[i];if(Math.abs(a[e]-b[e])>.01&&Math.abs(a[n]-b[n])>.01){const m=salto(a,b),p=[0,0],q=[0,0];p[e]=q[e]=m;p[n]=a[n];q[n]=b[n];o.push(p,q)}o.push(b)}return o};
/* ¿la dirección de la línea coincide con la vertical de la vista cortada? */
Corte.vert=(M,k,c)=>c.tipo==='medio'?c.lado==='arr'||c.lado==='aba':c.tipo==='queb'&&!!M[c.vq]&&![ix(M[c.vq].U),ix(M[c.vq].V)].includes(ix(M[k].U));
/* tramos {a,b,w}: de a hasta b, en la dirección de la línea, el plano está a la altura w; null si la línea retrocede */
Corte.tramos=(M,k,c)=>{const f=M[k],G9=1e6;if(c.tipo==='total')return[{a:-G9,b:G9,w:plano(M,k,c).w0}];const g=M[c.vq];if(!g||!c.pts||c.pts.length<2||!Corte.sirve(M,k,c.vq))return null;
  const D=Corte.vert(M,k,c)?f.V:f.U,is=ix(D),iw=ix(f.W),e=ix(g.U)===is?0:1;let l=Corte.pasos(c.pts,e).map(p=>{const m=aM(g,p);return[(m[is]-f.O[is])*D[is],(m[iw]-f.O[iw])*f.W[iw]]});if(l[l.length-1][0]<l[0][0])l.reverse();
  const o=[];for(let i=1;i<l.length;i++){const[p,q]=[l[i-1],l[i]];if(q[0]<p[0]-.01)return null;if(q[0]-p[0]<=.01)continue;const u=o[o.length-1];if(u&&Math.abs(u.w-q[1])<.01)u.b=q[0];else{if(u)u.b=p[0];o.push({a:p[0],b:q[0],w:q[1]})}}
  if(!o.length)return null;o[0].a=-G9;o[o.length-1].b=G9;return o};
/* cajas que quitan lo que queda por delante de la línea, en coordenadas de la vista */
const delante=(MF,tr,vert,R,g)=>tr.map(t=>{const a=Math.max(-R,t.a),b=Math.min(R,t.b);return g(g(MF.Manifold.cube(vert?[2*R,b-a,2*R]:[b-a,2*R,2*R])).translate(vert?[-R,a,t.w]:[a,-R,t.w]))});
/* para verlo en 3D: la pieza sin lo que queda delante del primer corte total o quebrado; null si no hay ninguno */
Corte.porLinea=(MF,s,doc,M,manual)=>{const cs=doc.cortes||{},k=M&&S.ROL.find(r=>M[r]&&cs[r]&&(cs[r].tipo==='queb'||cs[r].tipo==='total')),tr=k&&Corte.tramos(M,k,cs[k]);if(!tr)return null;const ba=[],g=x=>(ba.push(x),x);try{const f=M[k],b=s.boundingBox(),R=2*Math.hypot(...[0,1,2].map(i=>b.max[i]-b.min[i]))+10,off=manual&&M.planta?[M.planta.b[0],M.planta.b[1],0]:[0,0,0];
  let q=s;for(const c of delante(MF,tr,Corte.vert(M,k,cs[k]),R,g))q=g(q.subtract(g(c.transform([...f.U,0,...f.V,0,...f.W,0,f.O[0]+off[0],f.O[1]+off[1],f.O[2]+off[2],1]))));ba.splice(ba.indexOf(q),1);return q}finally{for(const x of ba)try{x.delete()}catch{}}};
/* calcula el dibujo de cada vista a partir del sólido liso (sin hélices) */
Corte.calcula=(MF,s,doc,M,manual)=>{const sal={vistas:{},avisos:[]},cs=doc.cortes||{};if(!M||!Object.values(cs).some(c=>c&&c.tipo!=='no'))return sal;
  const ba=[],g=x=>(ba.push(x),x);try{
    let m=s;if(manual){if(!M.planta){sal.avisos.push('Para sacar cortes de una pieza hecha con operaciones hace falta tener la planta alineada con el alzado.');return sal}m=g(s.translate([-M.planta.b[0],-M.planta.b[1],0]))}
    const bx=m.boundingBox();if(M.dim.some((d,i)=>Math.abs(bx.min[i])>.2||Math.abs(bx.max[i]-d)>.2)){sal.avisos.push('El 3D no mide lo mismo que las vistas, así que no puedo sacar los cortes de él.');return sal}
    for(const k of S.ROL){const c=cs[k],f=M[k];if(!c||c.tipo==='no'||!f)continue;const{w0,us,vs}=plano(M,k,c),med=c.tipo==='medio',hor=c.lado==='arr'||c.lado==='aba';
      let q=aVista(m,f,g),loops=[],R=2*Math.hypot(...M.dim)+10;const e=med?mitad(c,us,vs,R):[-R,-R];
      let saltos=null;
      if(c.tipo==='queb'){const tr=Corte.tramos(M,k,c);if(!tr){sal.avisos.push(`${S.NOM[k]}: la línea de corte ya no cuadra con las vistas. Dibújala otra vez.`);continue}if(tr.every(t=>t.w<=.001||t.w>=f.wm-.001)){sal.avisos.push(`${S.NOM[k]}: la línea de corte queda fuera de la pieza.`);continue}
        const v=Corte.vert(M,k,c);let x=null;for(const t of tr){if(t.w<=.001||t.w>=f.wm-.001)continue;const a=Math.max(-R,t.a),b=Math.min(R,t.b),y=g(g(q.slice(t.w)).intersect(g(g(MF.CrossSection.square(v?[2*R,b-a]:[b-a,2*R])).translate(v?[-R,a]:[a,-R]))));x=x?g(x.add(y)):y}
        loops=x.toPolygons().map(l=>l.map(p=>[p[0]+f.b[0],p[1]+f.b[1]]));for(const z of delante(MF,tr,v,R,g))q=g(q.subtract(z));saltos=tr.slice(1).map((t,i)=>({i:v?1:0,x:t.a,z:Math.min(t.w,tr[i].w)}))}
      else if(c.tipo!=='gen'){if(w0<=.001||w0>=f.wm-.001){sal.avisos.push(`${S.NOM[k]}: el plano de corte queda fuera de la pieza.`);continue}
        let x=g(q.slice(w0));if(med)x=g(x.intersect(g(g(MF.CrossSection.square([2*R,2*R])).translate(e))));loops=x.toPolygons().map(l=>l.map(p=>[p[0]+f.b[0],p[1]+f.b[1]]));
        q=g(q.subtract(g(g(MF.Manifold.cube([2*R,2*R,R])).translate([e[0],e[1],w0]))))}
      // donde el rayado se acaba en un salto porque al otro lado no hay material, sí lleva línea
      const cie=[];if(saltos)for(const l of loops)l.forEach((p,j)=>{const r=l[(j+1)%l.length];for(const u of saltos){const x=u.x+f.b[u.i];if(Math.abs(p[u.i]-x)<1e-3&&Math.abs(r[u.i]-x)<1e-3&&G.dist(p,r)>.01)cie.push([p,r].map(v=>[v[0]-f.b[0],v[1]-f.b[1]]))}});
      sal.vistas[k]={loops,ps:aristas(S.malla(q),med?[{i:hor?1:0,x:hor?vs:us}]:saltos).concat(cie).map(l=>({k:'l',pts:l.map(p=>[p[0]+f.b[0],p[1]+f.b[1]])}))}}
    return sal}finally{for(const b of ba)try{b.delete()}catch{}}};
/* aristas vivas y contornos aparentes que se ven mirando desde +z */
function aristas({v,t},us){const n=t.length/3,P=i=>[v[i*3],v[i*3+1],v[i*3+2]],{N,aristas:ar}=S.caras3D({v,t});
  let b=[1/0,1/0,-1/0,-1/0];for(let i=0;i<v.length;i+=3){b[0]=Math.min(b[0],v[i]);b[1]=Math.min(b[1],v[i+1]);b[2]=Math.max(b[2],v[i]);b[3]=Math.max(b[3],v[i+1])}
  const G0=48,dx=(b[2]-b[0])/G0||1,dy=(b[3]-b[1])/G0||1,cel=Array.from({length:G0*G0},()=>[]),cl=x=>Math.max(0,Math.min(G0-1,x|0));
  for(let i=0;i<n;i++)if(N[i][2]>1e-5){const q=[0,1,2].map(k=>P(t[i*3+k])),xs=q.map(p=>p[0]),ys=q.map(p=>p[1]);for(let x=cl((Math.min(...xs)-b[0])/dx-.01);x<=cl((Math.max(...xs)-b[0])/dx+.01);x++)for(let y=cl((Math.min(...ys)-b[1])/dy-.01);y<=cl((Math.max(...ys)-b[1])/dy+.01);y++)cel[y*G0+x].push(q)}
  const tapa=(x,y,z)=>{if(x<b[0]||x>b[2]||y<b[1]||y>b[3])return false;for(const[a,q,c]of cel[cl((y-b[1])/dy)*G0+cl((x-b[0])/dx)]){const d=(q[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(q[1]-a[1]);if(d<1e-12)continue;const s=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d,r=((q[0]-a[0])*(y-a[1])-(x-a[0])*(q[1]-a[1]))/d;if(s<0||r<0||s+r>1)continue;if(a[2]+s*(q[2]-a[2])+r*(c[2]-a[2])>z+.08)return true}return false};
  const rec=new Map(),L=.002,larga=Math.max(b[2]-b[0],b[3]-b[1])/60;
  for(const y of ar){const[A,B]=y.c.map(i=>N[i]),viva=A[0]*B[0]+A[1]*B[1]+A[2]*B[2]<.9,apa=(A[2]>1e-4)!==(B[2]>1e-4);if(!viva&&!apa)continue;if(A[2]<-1e-4&&B[2]<-1e-4)continue;
    const p=P(y.a),q=P(y.b),d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<1e-4)continue;if(us&&us.some(u=>Math.abs(p[u.i]-u.x)<1e-3&&Math.abs(q[u.i]-u.x)<1e-3&&!(Math.max(p[2],q[2])<u.z-1e-3)))continue; // la separación entre mitades es un eje, no una arista
    const u=[(q[0]-p[0])/d,(q[1]-p[1])/d],k=Math.max(1,Math.ceil(d/larga));
    for(let i=0;i<k;i++){const m=(i+.5)/k,x=p[0]+(q[0]-p[0])*m,yy=p[1]+(q[1]-p[1])*m,z=p[2]+(q[2]-p[2])*m;if(tapa(x-u[1]*L,yy+u[0]*L,z)&&tapa(x+u[1]*L,yy-u[0]*L,z))continue;
      let e=[u[0],u[1]];if(e[0]<-1e-9||(Math.abs(e[0])<1e-9&&e[1]<0))e=[-e[0],-e[1]];const o=-e[1]*p[0]+e[0]*p[1],key=Math.round(Math.atan2(e[1],e[0])*2e3)+'|'+Math.round(o*100),w=i=>p[0]+(q[0]-p[0])*i/k,h=i=>p[1]+(q[1]-p[1])*i/k,s=[w(i)*e[0]+h(i)*e[1],w(i+1)*e[0]+h(i+1)*e[1]].sort((a,b)=>a-b);
      rec.has(key)?rec.get(key).s.push(s):rec.set(key,{e,o,s:[s]})}}
  const seg=[];for(const{e,o,s}of rec.values()){s.sort((a,b)=>a[0]-b[0]);let c=null;const mete=()=>c&&seg.push(c.map(x=>[x*e[0]-o*e[1],x*e[1]+o*e[0]]));for(const i of s){if(c&&i[0]<=c[1]+2e-3)c[1]=Math.max(c[1],i[1]);else{mete();c=[...i]}}mete()}
  /* une los tramos seguidos en polilíneas */
  const cla=p=>Math.round(p[0]*50)+','+Math.round(p[1]*50),nod=new Map();seg.forEach((s,i)=>s.forEach(p=>{const k=cla(p);nod.has(k)?nod.get(k).push(i):nod.set(k,[i])}));const uso=new Set(),sal=[];
  seg.forEach((s,i)=>{if(uso.has(i))return;uso.add(i);const l=[...s];for(const fin of[true,false])for(;;){const p=fin?l[l.length-1]:l[0],r=nod.get(cla(p));if(r.length!==2)break;const j=r.find(x=>!uso.has(x));if(j===undefined)break;uso.add(j);const[a,b]=seg[j],o=cla(a)===cla(p)?b:a;fin?l.push(o):l.unshift(o)}sal.push(l)});return sal}
Corte.aristas=aristas;

/* qué se deja de pintar y qué se añade */
const en=(b,c,t=.06)=>c[0]>=b[0]-t&&c[1]>=b[1]-t&&c[2]<=b[2]+t&&c[3]<=b[3]+t;
Corte.activas=()=>{const d=App.doc,M=Corte.marcos(),r={M,vis:{},sinOc:{}};if(!M)return r;for(const k of S.ROL){const c=(d.cortes||{})[k];if(!M[k]||!c)continue;const v=App.proy&&App.proy.vistas[k];if(c.tipo!=='no'&&v)r.vis[k]=v;if(c.oc===false||(c.oc===undefined&&c.tipo!=='no'&&v))r.sinOc[k]=true}return r};
Corte.oculta=(e,a)=>{const c=App.doc.capas[e.la];if(!a.M||!c||e.t==='D'||e.t==='T'||e.t==='S')return false;const con=c.con,oc=c.lt==='oculta';if(c.lt==='eje'&&e.t==='L')return(a.ejes||[]).some(l=>e.p.every(p=>Math.abs(p[l.i]-l.c)<.05&&p[1-l.i]>=l.s[0]-.01&&p[1-l.i]<=l.s[1]+.01));if(!con&&!oc&&e.t!=='H')return false;const b=G.bbox(e);
  for(const k of S.ROL){if(!a.M[k]||!en(a.M[k].b,b))continue;if(oc)return!!a.sinOc[k];if(a.vis[k])return true}return false};
Corte.dibuja=a=>{const o=[],d=App.doc,k1=esc();if(!a.M)return o;let n=0;const rot=[];a.ejes=[];
  for(const k of S.ROL){const v=a.vis[k];if(!v)continue;const c=d.cortes[k],f=a.M[k];o.push({t:'P',ps:v.ps,la:'cont'});if(c.tipo==='gen')continue;if(c.tipo==='medio'){const{us,vs}=plano(a.M,k,c),hz=c.lado==='arr'||c.lado==='aba',b=f.b,x=b[0]+us,y=b[1]+vs,[p,q]=hz?[[b[0]-4*k1,y],[b[2]+4*k1,y]]:[[x,b[1]-4*k1],[x,b[3]+4*k1]];o.push(G.L(p,q,d.capas.eje?'eje':'cont'))}if(v.loops.length)o.push({t:'H',loops:v.loops,g:3*k1,an:45,la:d.capas.ray?'ray':'cont'});
    const X='ABC'[n++],la=d.capas.eje?'eje':'cont',{P,us}=plano(a.M,k,c),tx=(p,s)=>o.push({t:'T',p:[p],s,h:5*k1,rot:0,al:'c',la:d.capas.texto?'texto':'cont'});rot.push([f.b,X+'-'+X]);
    const hor=Corte.vert(a.M,k,c),cv=c.tipo==='queb'?c.vq:c.v,ejm=hor?f.V:f.U,vale=r=>Corte.sirve(a.M,k,r)&&[ix(a.M[r].U),ix(a.M[r].V)].includes(ix(ejm)),h=cv&&vale(cv)?cv:S.ROL.find(vale)||S.ROL.filter(r=>r!=='perfil'||!a.M.planta).find(r=>Corte.sirve(a.M,k,r))||S.ROL.find(r=>Corte.sirve(a.M,k,r));if(!h)continue;
    const g=a.M[h],iw=ix(f.W),iu=ix(hor?f.V:f.U),su=(hor?f.V:f.U)[iu],xy=m=>{const eu=ix(g.U),ev=ix(g.V);return[g.b[0]+(m[eu]-g.O[eu])*g.U[eu],g.b[1]+(m[ev]-g.O[ev])*g.V[ev]]},pt=(x,w)=>{const m=[0,0,0];m[iu]=x;m[iw]=w;return xy(m)};
    if(![ix(g.U),ix(g.V)].includes(iu)){continue}
    const s0=pt(0,P[iw]),s1=pt(a.M.dim[iu],P[iw]),u=G.uni(G.sub(s1,s0)),A=G.add(s0,u,-9*k1),B=G.add(s1,u,9*k1),mira=G.uni(G.sub(pt(0,0),pt(0,f.W[iw]))),ce=pt(P[iu],P[iw]);
    const flecha=q=>{const b=G.add(q,mira,-9*k1),e=G.add(q,mira,-.6*k1),nn=[-mira[1],mira[0]],m=G.add(e,mira,-3.5*k1);o.push({t:'P',la:'cont',gr:.35,ps:[{k:'l',pts:[b,m]},{k:'f',pts:[e,G.add(m,nn,1.1*k1),G.add(m,nn,-1.1*k1)]}]});tx(G.add(G.add(b,mira,-3.5*k1),[0,-2.5*k1]),X)},gr=(p,q)=>o.push({...G.L(p,q,'cont'),gr:.7});
    if(c.tipo==='queb'){const tr=Corte.tramos(a.M,k,c);if(!tr)continue;const D=hor?f.V:f.U,al=t=>f.O[iu]+t*D[iu],de=w=>f.O[iw]+w*f.W[iw],L=a.M.dim[iu],l=[];tr.forEach((t,i)=>l.push(pt(i?al(t.a):al(0),de(t.w)),pt(i<tr.length-1?al(t.b):al(L),de(t.w))));
      const n=l.length-1,u0=G.uni(G.sub(l[1],l[0]));l[0]=G.add(l[0],u0,-9*k1);l[n]=G.add(l[n],u0,9*k1);
      for(let i=0;i<n;i++){o.push({...G.L(l[i],l[i+1],la),fijo:true});const d=G.dist(l[i],l[i+1]),v=G.uni(G.sub(l[i+1],l[i])),q=x=>Math.min(x,d*.4);gr(l[i],G.add(l[i],v,q(i?3*k1:6*k1)));gr(l[i+1],G.add(l[i+1],v,-q(i<n-1?3*k1:6*k1)))}
      flecha(l[0]);flecha(l[n]);continue}
    if(c.tipo==='total'){o.push(G.L(A,B,la));gr(A,G.add(A,u,6*k1));gr(B,G.add(B,u,-6*k1));flecha(A);flecha(B)}
    else{const der=(c.lado!=='izq'&&c.lado!=='aba')===(su>0),E=der?B:A,s=der?-1:1;o.push(G.L(ce,E,la));gr(E,G.add(E,u,s*6*k1));flecha(E)}}
  /* ejes que caen uno sobre otro (separación, línea de corte y los del usuario): se dibujan una sola vez, enteros */
  if(d.capas.eje){const gen=o.filter(e=>e.t==='L'&&e.la==='eje'),fij=e=>Math.abs(e.p[0][1]-e.p[1][1])<.05?1:Math.abs(e.p[0][0]-e.p[1][0])<.05?0:-1,lin=[];for(const e of gen)o.splice(o.indexOf(e),1);
    const mete=(e,solo)=>{const i=fij(e);if(i<0)return false;const c=e.p[0][i],s=[e.p[0][1-i],e.p[1][1-i]].sort((x,y)=>x-y);let l=lin.find(q=>q.i===i&&Math.abs(q.c-c)<.05&&s[0]<=q.s[1]+.5&&s[1]>=q.s[0]-.5);if(!l){if(solo)return false;lin.push({i,c,s});return true}l.s=[Math.min(l.s[0],s[0]),Math.max(l.s[1],s[1])];return true};
    gen.sort((x,y)=>G.dist(...y.p)-G.dist(...x.p)).forEach(e=>mete(e));for(const e of visibles())if(e.t==='L'&&d.capas[e.la].lt==='eje')mete(e,true);
    for(const l of lin)o.push(l.i?G.L([l.s[0],l.c],[l.s[1],l.c],'eje'):G.L([l.c,l.s[0]],[l.c,l.s[1]],'eje'));a.ejes=lin}
  /* rótulos A-A debajo de su vista, apartados de las flechas de otros cortes */
  for(const[b,s]of rot){const y=b[1]-11*k1,w=b[2]-b[0],m=(b[0]+b[2])/2,x=[0,-.25,.25,-.4,.4].map(q=>m+q*w).find(x=>!o.some(e=>{if(e.t==='H'||(e.t==='L'&&e.la==='eje'))return false;const c=G.bbox(e);return c[0]<x+10*k1&&c[2]>x-10*k1&&c[1]<y+6*k1&&c[3]>y-2*k1}))??m;o.push({t:'T',p:[[x,y]],s,h:5*k1,rot:0,al:'c',la:d.capas.texto?'texto':'cont'})}
  return o};
}
