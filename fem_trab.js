/* Cálculo por elementos finitos: malla la pieza y resuelve. Corre en un Worker; si no se puede, en la propia página.
   Unidades: mm, N, MPa y toneladas. */
if(typeof importScripts==='function'&&!self.crearTetWild)importScripts('fem_malla.js','fem_nucleo.js');
self.FemTrab=(()=>{
const abre=async b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())};
let wT=null,wF=null,mal=null; // wasm ya abiertos y última malla
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],pun=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/* punto de un triángulo más cercano a p; si no se pide q, solo la distancia² */
const dTri=(p,a,b,c,sal)=>{const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=pun(ab,ap),d2=pun(ac,ap),q=(u,v)=>{if(sal)for(let k=0;k<3;k++)sal[k]=a[k]+ab[k]*u+ac[k]*v;const x=[ap[0]-ab[0]*u-ac[0]*v,ap[1]-ab[1]*u-ac[1]*v,ap[2]-ab[2]*u-ac[2]*v];return pun(x,x)};if(d1<=0&&d2<=0)return q(0,0);const bp=sub(p,b),d3=pun(ab,bp),d4=pun(ac,bp);if(d3>=0&&d4<=d3)return q(1,0);const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return q(d1/(d1-d3),0);
  const cp=sub(p,c),d5=pun(ab,cp),d6=pun(ac,cp);if(d6>=0&&d5<=d6)return q(0,1);const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return q(0,d2/(d2-d6));const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/(d4-d3+d5-d6);return q(1-w,w)}const n=1/(va+vb+vc);return q(vb*n,vc*n)};
async function mallar(d,av){
  const cl=d.clave+'|'+d.fino;if(mal&&mal.cl===cl)return mal;mal=null;av('Mallando la pieza',0);wT=wT||await abre(self.TETWILD_WASM);
  const M=await self.crearTetWild({instantiateWasm:(i,ok)=>{WebAssembly.instantiate(wT,i).then(r=>ok(r.instance))},print(){},printErr(){}}),pone=(a,h)=>{const p=M.allocBuffer(a.byteLength);M[h].set(a,p/a.BYTES_PER_ELEMENT);return p},v=new Float64Array(d.v),t=new Int32Array(d.t),pv=pone(v,'HEAPF64'),pt=pone(t,'HEAP32');
  const r=M.tetrahedralize(pv,v.length,pt,t.length,{epsRel:d.fino>.06?2e-3:1e-3,idealEdgeLengthRel:d.fino,stopEnergy:d.fino>.06?20:10,maxIts:80,disableFiltering:false,coarsen:false,manifoldSurface:false,numThreads:0});
  if(r.status!==0)throw{aviso:'No he podido mallar esta pieza.'};const V=r.verticesView().slice(),K=new Int32Array(r.tetsView().slice());r.delete();if(!K.length)throw{aviso:'La malla ha salido vacía. ¿Tiene grosor toda la pieza?'};
  // quita nodos sueltos
  const nu=new Int32Array(V.length/3).fill(-1);let n=0;for(let i=0;i<K.length;i++){if(nu[K[i]]<0)nu[K[i]]=n++;K[i]=nu[K[i]]}const x=new Float64Array(3*n);for(let i=0;i<nu.length;i++)if(nu[i]>=0)for(let c=0;c<3;c++)x[3*nu[i]+c]=V[3*i+c];
  const m={cl,x,t:K};av('Ajustando la malla a la pieza',0);exterior(m,d);return mal=m}
/* caras exteriores: a qué cara de la pieza pertenece cada una, y ajuste de sus nodos a la superficie y las aristas exactas */
const CF=[[1,2,3,5,9,8],[0,3,2,7,9,6],[0,1,3,4,8,7],[0,2,1,6,5,4]];
function exterior(m,d){const x=m.x,t=m.t,mp=new Map(),nt=t.length/4,S=8388608;
  for(let e=0;e<nt;e++)for(let k=0;k<4;k++){const a=[t[4*e+CF[k][0]],t[4*e+CF[k][1]],t[4*e+CF[k][2]]].sort((p,q)=>p-q),cl=a[0]*S+a[1]+'|'+a[2];mp.has(cl)?mp.delete(cl):mp.set(cl,4*e+k)}
  m.ek=Int32Array.from(mp.values());const nf=m.ek.length,P=j=>[x[3*j],x[3*j+1],x[3*j+2]],nq=d.t.length/3,Q=j=>[d.v[3*j],d.v[3*j+1],d.v[3*j+2]],tr=[],pp=new Map();
  for(let j=0;j<nq;j++){const[a,b,c]=[0,1,2].map(k=>Q(d.t[3*j+k])),z={j,a,b,c,n:[d.n[3*j],d.n[3*j+1],d.n[3*j+2]],lo:[0,1,2].map(k=>Math.min(a[k],b[k],c[k])),hi:[0,1,2].map(k=>Math.max(a[k],b[k],c[k])),p:d.pat[j]};tr.push(z);pp.has(z.p)?pp.get(z.p).push(z):pp.set(z.p,[z])}
  const fuera=(z,g,mj)=>{let s=0;for(let k=0;k<3;k++){const y=g[k]<z.lo[k]?z.lo[k]-g[k]:g[k]>z.hi[k]?g[k]-z.hi[k]:0;s+=y*y}return s>=mj};
  let D=0;for(let k=0;k<3;k++){let l=1/0,h=-1/0;for(let j=k;j<d.v.length;j+=3){l=Math.min(l,d.v[j]);h=Math.max(h,d.v[j])}D+=(h-l)**2}const pen=D*4e-4;
  m.cara=new Int32Array(nf);m.cn=new Float64Array(3*nf);const de=new Map();
  for(let q=0;q<nf;q++){const e=m.ek[q]>>2,I=CF[m.ek[q]&3].slice(0,3).map(k=>t[4*e+k]),[a,b,c]=I.map(P),w=cruz(sub(b,a),sub(c,a)),l=Math.hypot(...w)||1e-30,u=w.map(v=>v/l),g=[0,1,2].map(k=>(a[k]+b[k]+c[k])/3);let mj=1/0,z0=null;
    for(const z of tr){if(fuera(z,g,mj))continue;const y=dTri(g,z.a,z.b,z.c)+pen*(1-pun(u,z.n))**2;if(y<mj){mj=y;z0=z}}m.cara[q]=z0.p;m.cn.set(z0.n,3*q);for(const i of I)de.has(i)?de.get(i).add(z0.p):de.set(i,new Set([z0.p]))}
  // proyecciones alternas sobre las caras que se juntan en cada nodo
  const nu=new Map(),tope=D*2.5e-5,o=[0,0,0];for(const[i,s]of de){const p=P(i),p0=[...p];for(let it=0;it<(s.size>1?40:1);it++){let mv=0;for(const k of s){let mj=1/0,b=null;for(const z of pp.get(k)){if(fuera(z,p,mj))continue;const y=dTri(p,z.a,z.b,z.c,o);if(y<mj){mj=y;b=[...o]}}if(b){mv=Math.max(mv,mj);for(let c=0;c<3;c++)p[c]=b[c]}}if(mv<D*1e-16)break}const u=sub(p,p0);if(pun(u,u)<tope)nu.set(i,[p0,p])}
  const vol=e=>{const[a,b,c,q]=[0,1,2,3].map(k=>P(t[4*e+k]));return pun(sub(b,a),cruz(sub(c,a),sub(q,a)))},v0=Float64Array.from({length:nt},(_,e)=>vol(e));for(const[i,[,p]]of nu)x.set(p,3*i);
  for(let it=0;it<6;it++){let mal=0;for(let e=0;e<nt;e++)if(vol(e)<.25*v0[e]){mal++;for(let k=0;k<4;k++){const i=t[4*e+k],z=nu.get(i);if(z){x.set(z[0],3*i);nu.delete(i)}}}if(!mal)break}}
/* con los nodos ya numerados: caras de 6 nodos, normales y áreas */
function caras6(m,T,X){const nf=m.ek.length;m.f=new Int32Array(6*nf);m.nn=new Float64Array(3*nf);m.ar=new Float64Array(nf);for(let q=0;q<nf;q++){const e=m.ek[q]>>2,c=CF[m.ek[q]&3];for(let k=0;k<6;k++)m.f[6*q+k]=T[10*e+c[k]];const[a,b,g]=[0,1,2].map(k=>{const j=m.f[6*q+k];return[X[3*j],X[3*j+1],X[3*j+2]]}),w=cruz(sub(b,a),sub(g,a)),l=Math.hypot(...w)||1e-30;m.ar[q]=l/2;for(let k=0;k<3;k++)m.nn[3*q+k]=w[k]/l}}
/* piezas sueltas: componente de cada nodo */
function comps(T,N){const p=Int32Array.from({length:N},(_,i)=>i),r=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i};for(let e=0;e<T.length;e+=10)for(let k=1;k<10;k++)p[r(T[e+k])]=r(T[e]);const id=new Map(),c=new Int32Array(N);for(let i=0;i<N;i++){const q=r(i);if(!id.has(q))id.set(q,id.size);c[i]=id.get(q)}return{c,n:id.size}}
/* movimientos de sólido rígido que quedan libres en cada componente */
function libres(co,N,X,fijo,Ka,L){const A=[...Array(co.n)].map(()=>new Float64Array(36)),c0=[...Array(co.n)].map(()=>[0,0,0,0]);for(let i=0;i<N;i++){const c=c0[co.c[i]];for(let k=0;k<3;k++)c[k]+=X[3*i+k];c[3]++}
  const mete=(a,i,u,w)=>{const c=c0[co.c[i]],r=[0,1,2].map(k=>(X[3*i+k]-c[k]/c[3])/L),v=[...u,...cruz(r,u)];for(let p=0;p<6;p++)for(let q=0;q<6;q++)a[6*p+q]+=w*v[p]*v[q]};
  for(let i=0;i<N;i++){const a=A[co.c[i]];for(let k=0;k<3;k++)if(fijo[3*i+k])mete(a,i,[+(k===0),+(k===1),+(k===2)],1);const q=Ka.subarray(6*i,6*i+6);if(q[0]||q[1]||q[2]){const m=[[q[0],q[3],q[4]],[q[3],q[1],q[5]],[q[4],q[5],q[2]]],t=q[0]+q[1]+q[2];/* suma de columnas m·mᵀ/t: mismo espacio que m */for(let j=0;j<3;j++)mete(a,i,m[j],1/(t*t))}}
  return A.map(a=>{let r=0,mx=0;for(let k=0;k<6;k++)mx=Math.max(mx,a[7*k]);if(!mx)return 6;a=a.map(v=>v/mx);const u=new Set();for(let s=0;s<6;s++){let p=-1;for(let k=0;k<6;k++)if(!u.has(k)&&(p<0||a[7*k]>a[7*p]))p=k;if(a[7*p]<1e-7)break;u.add(p);r++;for(let i=0;i<6;i++)if(!u.has(i)){const f=a[6*i+p]/a[7*p];for(let j=0;j<6;j++)a[6*i+j]-=f*a[6*p+j]}}return 6-r})}
async function calcula(d,av){const t0=Date.now(),m=await mallar(d,av);av('Preparando el cálculo',0);wF=wF||await WebAssembly.compile(await abre(self.FEM_WASM));
  const nada=()=>0,{exports:F}=await WebAssembly.instantiate(wF,{wasi_snapshot_preview1:{fd_close:nada,fd_seek:nada,fd_write:nada},env:{prog:(e,f)=>av(e===1?'Resolviendo':d.tipo==='modal'?'Buscando los modos':'Resolviendo',e===1?f*(d.tipo==='modal'?.6:.95):d.tipo==='modal'?.6+f*.4:1)}});F._initialize();
  const f64=(p,n)=>new Float64Array(F.memory.buffer,p,n),i32=(p,n)=>new Int32Array(F.memory.buffer,p,n),px=F.reserva(m.x.length*8);f64(px,m.x.length).set(m.x);const pt=F.reserva(m.t.length*4);i32(pt,m.t.length).set(m.t);
  const N=F.malla(m.x.length/3,px,m.t.length/4,pt);F.libera(px);F.libera(pt);const nt=m.t.length/4,X=f64(F.ptr(0),3*N).slice(),T=i32(F.ptr(1),10*nt).slice();caras6(m,T,X);
  const mt=d.mat;F.material(mt.E,mt.nu,mt.ro);const mem=F.tam();if(mem>2.6e9)throw{aviso:`Esa malla necesita ${(mem/1e9).toFixed(1)} GB y no cabe en el navegador. Elige una más gruesa.`};
  const fijo=new Uint8Array(3*N),Ka=new Float64Array(6*N),Ma=new Float64Array(N),Fe=new Float64Array(3*N),nf=m.cara.length;let L=0;for(let k=0;k<3;k++){let l=1/0,h=-1/0;for(let j=k;j<X.length;j+=3){l=Math.min(l,X[j]);h=Math.max(h,X[j])}L=Math.max(L,h-l)}
  const cond=[];for(const c of d.cond){const s=new Set(c.caras),fs=[];for(let q=0;q<nf;q++)if(s.has(m.cara[q]))fs.push(q);if(!fs.length)throw{aviso:`No encuentro en la malla la cara de «${c.nom}». Quita la condición y vuelve a pinchar la cara.`};let A=0;const cg=[0,0,0];for(const q of fs){A+=m.ar[q];for(let k=0;k<3;k++)cg[k]+=m.ar[q]*(X[3*m.f[6*q]+k]+X[3*m.f[6*q+1]+k]+X[3*m.f[6*q+2]+k])/3}
    const w=new Map(),w2=new Map(),su=(M,i,v)=>M.set(i,(M.get(i)||0)+v);for(const q of fs)for(let k=0;k<6;k++){if(k>2)su(w,m.f[6*q+k],m.ar[q]/3);su(w2,m.f[6*q+k],m.ar[q]/(k>2?4:12))}cond.push({...c,fs,A,cg:cg.map(v=>v/A),w,w2})}
  for(const c of cond){
    if(c.tipo==='fijo')for(const q of c.fs)for(let k=0;k<6;k++)for(let j=0;j<3;j++)fijo[3*m.f[6*q+k]+j]=1;
    if(c.tipo==='desliza'){const h=Math.sqrt(c.A/c.fs.length),kn=300*mt.E/h;for(const q of c.fs){const n=m.cn.subarray(3*q,3*q+3);if(pun(n,m.nn.subarray(3*q,3*q+3))<.9)continue;for(let k=0;k<6;k++){const i=6*m.f[6*q+k],w=kn*m.ar[q]/(k>2?4:12);Ka[i]+=w*n[0]*n[0];Ka[i+1]+=w*n[1]*n[1];Ka[i+2]+=w*n[2]*n[2];Ka[i+3]+=w*n[0]*n[1];Ka[i+4]+=w*n[0]*n[2];Ka[i+5]+=w*n[1]*n[2]}}}
    if(c.tipo==='muelle')for(const[i,w]of c.w2)for(let k=0;k<3;k++)Ka[6*i+k]+=c.val[k]*w/c.A;
    if(c.tipo==='masa')for(const[i,w]of c.w2)Ma[i]+=c.val[0]*1e-3*w/c.A}
  const co=comps(T,N),li=libres(co,N,X,fijo,Ka,L),lib=li.reduce((a,b)=>a+b,0);
  const pon=()=>{new Uint8Array(F.memory.buffer,F.ptr(2),3*N).set(fijo);f64(F.ptr(3),6*N).set(Ka);f64(F.ptr(4),N).set(Ma);f64(F.ptr(5),3*N).set(Fe)};
  // lo que hace falta para dibujar: nodos de la superficie y sus triángulos
  const de=new Int32Array(N).fill(-1),nod=[];for(const i of m.f)if(de[i]<0){de[i]=nod.length;nod.push(i)}const tri=new Int32Array(nf*12);for(let q=0;q<nf;q++)[0,3,5,3,1,4,5,4,2,3,4,5].forEach((k,j)=>tri[12*q+j]=de[m.f[6*q+k]]);const saca=(A,n,o=0)=>{const r=new Float32Array(nod.length*n);nod.forEach((i,j)=>{for(let k=0;k<n;k++)r[n*j+k]=A[o+n*i+k]});return r};
  let V=0,mas=0;for(let q=0;q<nf;q++){const a=3*m.f[6*q];V+=m.ar[q]*(X[a]*m.nn[3*q]+X[a+1]*m.nn[3*q+1]+X[a+2]*m.nn[3*q+2])/3}for(const v of Ma)mas+=v;
  const R={tipo:d.tipo,nodos:N,tets:nt,V,masa:(V*mt.ro+mas)*1e3,pos:saca(X,3),tri,caras:m.cara};
  if(d.malla){R.X=X;R.T=T}
  if(d.tipo==='est'){
    if(lib)throw{aviso:co.n>1&&li.some(v=>v)?'La pieza tiene partes sueltas y alguna no está sujeta del todo.':`A la pieza le faltan apoyos: todavía puede moverse o girar (${lib} ${lib===1?'movimiento libre':'movimientos libres'}).`};
    for(const c of cond){if(c.tipo==='fuerza')for(const[i,w]of c.w)for(let k=0;k<3;k++)Fe[3*i+k]+=c.val[k]*w/c.A;
      if(c.tipo==='presion')for(const q of c.fs)for(let k=3;k<6;k++)for(let j=0;j<3;j++)Fe[3*m.f[6*q+k]+j]-=c.val[0]*m.nn[3*q+j]*m.ar[q]/3;
      if(c.tipo==='momento'){// reparto lineal α×r que da el momento pedido (N·m) sin fuerza neta
        const J=[[0,0,0],[0,0,0],[0,0,0]],g=[0,0,0];let W=0;for(const[i,w]of c.w){W+=w;for(let k=0;k<3;k++)g[k]+=w*X[3*i+k]}for(let k=0;k<3;k++)g[k]/=W;for(const[i,w]of c.w){const r=[0,1,2].map(k=>X[3*i+k]-g[k]),s=pun(r,r);for(let a=0;a<3;a++)for(let b=0;b<3;b++)J[a][b]+=w*((a===b?s:0)-r[a]*r[b])}
        const det=pun(J[0],cruz(J[1],J[2])),M=c.val.map(v=>v*1e3),al=[cruz(J[1],J[2]),cruz(J[2],J[0]),cruz(J[0],J[1])].reduce((o,u,k)=>o.map((v,a)=>v+u[a]*M[k]/det),[0,0,0]);for(const[i,w]of c.w){const r=[0,1,2].map(k=>X[3*i+k]-g[k]),f=cruz(al,r);for(let k=0;k<3;k++)Fe[3*i+k]+=w*f[k]}}}
    pon();if(d.grav.some(v=>v))F.peso(...d.grav);const Ft=f64(F.ptr(5),3*N).slice(),tot=[0,0,0];for(let i=0;i<3*N;i++)tot[i%3]+=Ft[i];if(!Ft.some(v=>v))throw{aviso:'No hay ninguna carga. Añade una fuerza, una presión o el peso propio.'};
    if(F.estatico())throw{aviso:'El cálculo no ha salido. Suele ser porque faltan apoyos.'};F.tensiones();const U=f64(F.ptr(6),3*N).slice(),Sg=f64(F.ptr(7),6*N).slice(),vm=new Float64Array(N),s1=new Float64Array(N);let mu=0,iu=0,mv=0,iv=0;
    for(let i=0;i<N;i++){const[a,b,c,p,q,r]=Sg.subarray(6*i,6*i+6);vm[i]=Math.sqrt(((a-b)**2+(b-c)**2+(c-a)**2)/2+3*(p*p+q*q+r*r));const h=(a+b+c)/3,j2=((a-h)**2+(b-h)**2+(c-h)**2)/2+p*p+q*q+r*r,j3=(a-h)*((b-h)*(c-h)-q*q)-p*(p*(c-h)-q*r)+r*(p*q-(b-h)*r),z=Math.sqrt(j2/3);s1[i]=h+(z>1e-30?2*z*Math.cos(Math.acos(Math.max(-1,Math.min(1,j3/2/z**3)))/3):0);if(vm[i]>mv){mv=vm[i];iv=i}const u=Math.hypot(U[3*i],U[3*i+1],U[3*i+2]);if(u>mu){mu=u;iu=i}}
    F.interna();const Fi=f64(F.ptr(5),3*N),rea=[0,0,0];for(const c of cond)if(['fijo','desliza','muelle'].includes(c.tipo)){const r=[0,0,0];for(const i of c.w2.keys())for(let k=0;k<3;k++)r[k]+=Fi[3*i+k]-Ft[3*i+k];(R.reac=R.reac||[]).push([c.nom,r]);for(let k=0;k<3;k++)rea[k]+=r[k]}
    Object.assign(R,{U:saca(U,3),vm:saca(vm,1),s1:saca(s1,1),mu,pu:[...X.subarray(3*iu,3*iu+3)],mv,pv:[...X.subarray(3*iv,3*iv+3)],carga:tot,rea})}
  else{pon();const sg=1.5e-5*mt.E/(mt.ro*L*L),n=d.nm+lib,ok=F.modos(n,sg);if(ok<0)throw{aviso:'El cálculo de modos no ha salido.'};const w2=f64(F.ptr(8),n).slice(),Ph=f64(F.ptr(9),3*N*n).slice();R.lib=lib;R.ok=ok===n;R.modos=[];
    const Mr=[0,1,2].map(k=>{f64(F.ptr(5),3*N).fill(0);F.peso(+(k===0),+(k===1),+(k===2));return f64(F.ptr(5),3*N).slice()}),mt3=Mr.map((v,k)=>{let s=0;for(let i=k;i<3*N;i+=3)s+=v[i];return s});
    for(let q=0;q<n;q++){const f=w2[q]>0?Math.sqrt(w2[q])/2/Math.PI:0;let mx=0;const o=3*N*q;for(let i=0;i<N;i++)mx=Math.max(mx,Math.hypot(Ph[o+3*i],Ph[o+3*i+1],Ph[o+3*i+2]));const pa=Mr.map((v,k)=>{let s=0;for(let i=0;i<3*N;i++)s+=v[i]*Ph[o+i];return s*s/mt3[k]});R.modos.push({f,rig:q<lib,pa,U:saca(Ph,3,o).map(v=>v/mx)})}}
  R.seg=(Date.now()-t0)/1e3;return R}
return{calcula}})();
if(typeof importScripts==='function')onmessage=async e=>{try{const r=await FemTrab.calcula(e.data,(t,f)=>postMessage({av:t,f}));postMessage({r})}catch(x){postMessage({mal:x&&x.aviso||(/memory|unreachable/i.test(String(x))?'No ha cabido en la memoria del navegador. Elige una malla más gruesa.':'El cálculo ha fallado: '+x)})}};
