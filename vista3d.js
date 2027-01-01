/* Visor 3D: gira alrededor del punto bajo el ratón, zoom al cursor, corte con tapa */
const V3=window.V3={};
{
const T=window.THREE,c3=$('c3');let ren,esc3,cam,grupo,guia,luz,M=null,rad=100,cen=null,t=0,ult=null,rmin=null,rmax=null;
const redraw=()=>{if(ren&&!V3.p)V3.p=requestAnimationFrame(()=>{V3.p=0;const d=new T.Vector3();cam.getWorldDirection(d);luz.position.copy(cam.position).addScaledVector(cam.up,rad*.8).addScaledVector(new T.Vector3().crossVectors(d,cam.up),-rad*.6);luz.target.position.copy(cen||new T.Vector3());luz.target.updateMatrixWorld();ren.render(esc3,cam);triada()})};
V3.redraw=redraw;
/* ejes X, Y y Z en la esquina: giran con la vista; la letra está en el sentido positivo. Se pinta delante el que viene hacia quien mira */
const tri3=document.createElementNS('http://www.w3.org/2000/svg','svg');tri3.id='tri3';tri3.setAttribute('viewBox','-50 -50 100 100');tri3.setAttribute('role','img');tri3.setAttribute('aria-label','Ejes X, Y y Z');$('w3').append(tri3);
function triada(){const q=cam.quaternion.clone().invert();tri3.innerHTML=['X','Y','Z'].map((l,i)=>({l,v:new T.Vector3(+(i===0),+(i===1),+(i===2)).applyQuaternion(q)})).sort((a,b)=>a.v.z-b.v.z).map(({l,v})=>{const x=(v.x*36).toFixed(1),y=(-v.y*36).toFixed(1);return`<g class="e${l}"><line x1="0" y1="0" x2="${x}" y2="${y}"/><circle cx="${x}" cy="${y}" r="10"/><text x="${x}" y="${y}">${l}</text></g>`}).join('')}
V3.inicia=async()=>{
  try{if(!T)throw 0;ren=new T.WebGLRenderer({canvas:c3,antialias:true,alpha:true,preserveDrawingBuffer:true})}catch{ren=null;$('m3').textContent='Este navegador no puede mostrar gráficos 3D. El plano y la masa siguen funcionando.'}
  if(ren){esc3=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,.1,1e5);cam.up.set(0,0,1);grupo=new T.Group();guia=new T.Group();V3.capaF=new T.Group();for(const n of['cond','res'])V3.capaF.add(V3.capaF[n]=new T.Group());esc3.add(grupo,guia,V3.capaF,new T.HemisphereLight(0xffffff,0x8894c0,.75));luz=new T.DirectionalLight(0xffffff,.55);esc3.add(luz,luz.target)}
  try{M=await crearManifold()}catch(e){console.error(e);$('m3').textContent='No se pudo cargar el núcleo de sólidos en este navegador.';return}
  V3.pide(true)};
V3.tam=()=>{if(!ren)return;const w=$('w3').clientWidth,q=$('w3').clientHeight;if(!w||!q)return;ren.setPixelRatio(Math.min(2,devicePixelRatio||1));ren.setSize(w,q,false);const a=w/q,s=cam.alto||rad*1.3;cam.left=-s*a;cam.right=s*a;cam.top=s;cam.bottom=-s;cam.updateProjectionMatrix();redraw()};
V3.pide=ya=>{clearTimeout(t);t=setTimeout(()=>V3.haz(),ya?0:120)};
V3.ops=(d=App.doc,reg=regs())=>{if(d.edit)return{lista:[],avisos:[]}; // se está dibujando un esbozo: no hay vistas que leer
  const dx=S.abre(d);let ops=[],res={avisos:[]};
  if(d.modo==='vistas'){res=Acu.vistas(dx,reg);if(res.error){if(!d.ops.length)return res;res.avisos=[res.error]}else ops=res.ops.map(o=>({...o,...(d.ovr[o.id]||{}),auto:true}))}
  for(const o of d.ops){const q=o.sem.map(s=>G.caraEn(reg,s)),caras=[...new Set(q.filter(Boolean))];let f=null;if(res.M&&caras.length)for(const k of['planta','alzado','perfil']){const g=res.M[k];if(g&&caras.every(c=>c.bb[0]>=g.b[0]-.05&&c.bb[1]>=g.b[1]-.05&&c.bb[2]<=g.b[2]+.05&&c.bb[3]<=g.b[3]+.05))f=g}
    ops.push({...o,caras,f,perdida:!caras.length})}
  const tl=Taladro.aplica(dx,ops);ops=tl.ops;if(tl.avisos.length)res.avisos=[...(res.avisos||[]),...tl.avisos];
  const q=Rosca.ops(dx,ops,res.M,tl.mapa);if(q.ops.length||q.avisos.length){ops=[...ops,...q.ops.map(o=>({...o,...(d.ovr[o.id]||{})}))];res.avisos=[...(res.avisos||[]),...q.avisos]}
  res.lista=ops;return res};
/* ¿sale algún sólido de lo dibujado en el plano? */
V3.delPlano=()=>{const r=App.res3;return App.doc.indep?!!(r&&!r.error&&(r.lista||[]).length):!!V3.malla};
V3.otra=()=>{hecho=null;V3.pide(true)};
let hecho=null,ladoC=[-1,-1,1];
V3.haz=()=>{
  const d=App.doc,ind=!!d.indep,rp=V3.ops();App.res3=rp;App.vis=rp.v||null;
  if(ind){ // el plano y la pieza van por separado: los cortes del plano salen de sus propias vistas
    App.proy=null;if(M&&!rp.error&&Object.values(d.cortes||{}).some(c=>c&&c.tipo!=='no')){let s=null;try{s=Acu.solido(M,rp.lista.filter(o=>!o.rosca),[...(rp.acu||[]),...(d.acu||[])]);if(s)App.proy=Corte.calcula(M,s,d,Corte.marcos(),!rp.M)}catch(e){console.error(e);App.proy={vistas:{},avisos:['No he podido sacar el corte de esta pieza.']}}finally{if(s)s.delete()}}
    const cl=M&&ren?JSON.stringify([d.pieza,d.edit&&[d.edit.esb,d.pieza.ops.some(o=>o.esb===d.edit.esb)],d.ros3,$('corte').value,$('corteV').value,tema.osc,$('corte').value==='l'?d.cortes:0]):null;if(cl&&cl===hecho){pan3();panMasa();panCorte();pinta();Fem.cambia();return}hecho=cl}else hecho=null;
  const r=ind?Pieza.res():rp;App.resS=r;r.acuT=[...(r.acu||[]),...((ind?!r.atras&&d.pieza.acu:d.acu)||[])].filter(a=>!a.off);if(!r.acuT.length)Acu.est=null;let s=null,liso=null; // liso: el sólido sin hélices, para dibujar solo las aristas de la pieza
  if(!r.error&&M){try{s=Acu.solido(M,r.lista.filter(o=>!o.rosca),r.acuT);V3.vol=s?s.volume():0;const ro=r.lista.filter(o=>o.rosca&&!o.off);if(s&&ro.length&&d.ros3!=='simple'){const x=Rosca.talla(M,s,ro);if(x!==s){liso=s;s=x}}}catch(e){console.error(e);r.error='No he podido construir el sólido con estas operaciones.'}}
  V3.malla=V3.base=null;V3.err=r.error;if(!ind)App.proy=null;
  if(s&&!ind&&d.cortes){try{App.proy=Corte.calcula(M,liso||s,d,Corte.marcos(),!r.M)}catch(e){console.error(e);App.proy={vistas:{},avisos:['No he podido sacar el corte de esta pieza.']}}}
  if(s){const m=S.malla(s);V3.malla=m;const b=s.boundingBox();rmin=b.min;rmax=b.max;let v=m,a=liso?S.malla(liso):null;V3.base=a||m;const e=$('corte').value;
    if(e==='l'){const MM=ind?r.M:Corte.marcos(),q=Corte.porLinea(M,s,d,MM,!r.M);if(q){v=S.malla(q);q.delete();if(liso){const k=Corte.porLinea(M,liso,d,MM,!r.M);a=S.malla(k);k.delete()}}}
    else if(e==='q'){const MM=ind?null:Corte.marcos(),q=Corte.cuarto(M,s,App.doc,MM,!r.M);v=S.malla(q);q.delete();if(liso){const k=Corte.cuarto(M,liso,App.doc,MM,!r.M);a=S.malla(k);k.delete()}}
    else if(e!==''){const i=+e,n=[0,0,0];n[i]=ladoC[i]>0?-1:1;const pos=rmin[i]+(rmax[i]-rmin[i])*$('corteV').value/100,q=s.trimByPlane(n,n[i]*pos);v=S.malla(q);q.delete();if(liso){const k=liso.trimByPlane(n,n[i]*pos);a=S.malla(k);k.delete()}}
    muestra3(v,a);s.delete();if(liso)liso.delete()}else if(ren){grupo.clear();V3.geo=null;V3.segs=null;ult=null;if(ind){cen=new T.Vector3();rad=70;V3.vista('iso')}redraw()}
  $('m3').textContent=s||!M?(M&&ren?'':$('m3').textContent):r.error||(ind?d.edit?'':'La pieza está vacía. Pulsa «Nuevo esbozo» y elige un plano.':App.doc.modo==='manual'?'Dibuja un contorno cerrado y usa Extruir o Revolucionar.':'Aún no hay sólido.');
  $('i3').textContent=s?`${[0,1,2].map(i=>G.num(rmax[i]-rmin[i])).join(' × ')} mm`:'';
  pan3();panMasa();panCorte();pinta();Esb.pinta3();Fem.cambia()};
V3.caja=()=>V3.malla&&rmin?[[...rmin],[...rmax]]:null;
function muestra3(m,ar){if(!ren)return;V3.geo={m};
  const n=m.t.length,pos=new Float32Array(n*3),nor=new Float32Array(n*3),fn=[],mapa=new Map(),clave=i=>`${Math.round(m.v[i*3]*1e3)},${Math.round(m.v[i*3+1]*1e3)},${Math.round(m.v[i*3+2]*1e3)}`;
  for(let i=0;i<n;i+=3){const p=[0,1,2].map(k=>new T.Vector3().fromArray(m.v,m.t[i+k]*3)),v=new T.Vector3().crossVectors(p[1].clone().sub(p[0]),p[2].clone().sub(p[0]));fn.push(v);for(let k=0;k<3;k++){p[k].toArray(pos,(i+k)*3);const c=clave(m.t[i+k]);mapa.has(c)?mapa.get(c).push(i/3):mapa.set(c,[i/3])}}
  const cc=S.caras3D(m),cn=cc.N,u=cn.map(v=>new T.Vector3(...v)),a=new T.Vector3();
  for(let i=0;i<n;i++){a.set(0,0,0);const f=i/3|0;for(const g of mapa.get(clave(m.t[i])))if(u[g].dot(u[f])>.8)a.add(fn[g]);a.normalize().toArray(nor,i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));
  const gl=new T.BufferGeometry(),ml=ar||m,ce=ar?S.caras3D(ml):cc,li=[];for(const e of ce.aristas){const[a,b]=e.c.map(i=>ce.N[i]);if(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]<.9)for(const i of[e.a,e.b])li.push(ml.v[i*3],ml.v[i*3+1],ml.v[i*3+2])}
  gl.setAttribute('position',new T.BufferAttribute(new Float32Array(li),3));V3.lineas=()=>li.length/6;V3.segs=li;
  for(const o of[...grupo.children]){o.geometry.dispose();o.material.dispose()}grupo.clear();
  grupo.add(new T.Mesh(g,new T.MeshStandardMaterial({color:tema.osc?0x8fa3e8:0xb9c4e6,roughness:.62,metalness:.12,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})),new T.LineSegments(gl,new T.LineBasicMaterial({color:tema.osc?0xe9ecf8:0x0b0d14})));
  const c=new T.Vector3((rmin[0]+rmax[0])/2,(rmin[1]+rmax[1])/2,(rmin[2]+rmax[2])/2),r=Math.max(1,Math.hypot(...[0,1,2].map(i=>rmax[i]-rmin[i]))/2),firma=[...rmin,...rmax].map(x=>x.toFixed(1)).join();
  rad=r;cen=c;if(firma!==ult){ult=firma;V3.vista(V3.dir||'iso')}else redraw()}
V3.vista=k=>{if(!ren||!cen)return;V3.dir=k;const d={iso:[-1,-1.35,.95],fr:[0,-1,0],pl:[0,0,1],pe:[-1,0,0]}[k];cam.up.set(0,k==='pl'?1:0,k==='pl'?0:1);cam.position.copy(cen).addScaledVector(new T.Vector3(...d).normalize(),rad*20);cam.near=rad*.1;cam.far=rad*60;cam.lookAt(cen);cam.alto=rad*1.12;const w=$('w3').clientWidth/$('w3').clientHeight;if(w<1)cam.alto/=w;V3.tam()};
/* líneas de ayuda en el 3D: el esbozo de la operación señalada en el panel */
V3.guia=p=>{if(!ren||!cen)return;for(const o of[...guia.children]){o.geometry.dispose();o.material.dispose()}guia.clear();if(p.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p.flat()),3));guia.add(new T.LineSegments(g,new T.LineBasicMaterial({color:tema.osc?0xffb02e:0xd14a00,depthTest:false,transparent:true})))}redraw()};
/* qué hay bajo el cursor: cara, normal y el punto notable más cercano */
const sub=(a,b)=>a.map((v,i)=>v-b[i]),pun=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],lar=a=>Math.hypot(...a);
const pant=V3._pant=p=>{const v=new T.Vector3(...p).project(cam);return[(v.x+1)/2*$('w3').clientWidth,(1-v.y)/2*$('w3').clientHeight]};
function caraDe(f){const g=V3.geo,{v,t}=g.m,c=g.c||(g.c=S.caras3D(g.m)),N=c.N;if(!g.ad){g.ad=N.map(()=>[]);for(const e of c.aristas){g.ad[e.c[0]].push([e.c[1],e.a,e.b]);g.ad[e.c[1]].push([e.c[0],e.a,e.b])}}
  const Q=i=>[v[i*3],v[i*3+1],v[i*3+2]],inunda=f=>{const n=N[f],o=pun(n,Q(t[f*3])),s=new Set([f]),pi=[f];while(pi.length)for(const[x]of g.ad[pi.pop()])if(!s.has(x)&&pun(N[x],n)>.99999&&Math.abs(pun(n,Q(t[x*3]))-o)<.02){s.add(x);pi.push(x)}return s};
  const area=s=>{let a=0;for(const i of s){const[p,q,r]=[0,1,2].map(k=>Q(t[i*3+k])),u=sub(q,p),w=sub(r,p);a+=lar([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]])/2}return a};
  const s=inunda(f),n=N[f],A=area(s),bor=new Map();let curva=false;for(const i of s)for(const[x,a,b]of g.ad[i])if(!s.has(x)){for(const[p,q]of[[a,b],[b,a]])bor.has(p)?bor.get(p).push(q):bor.set(p,[q]);if(!curva&&pun(N[x],n)>.985){const k=area(inunda(x))/A;if(k>.5&&k<2)curva=true}}
  const pts=[],vis=new Set();let U=null; // lazos del borde: esquinas, medios y centros
  for(const ini of bor.keys()){if(vis.has(ini))continue;const l=[];let c=ini,ant=-1;while(c!==undefined&&!vis.has(c)){vis.add(c);l.push(c);const nx=bor.get(c).find(x=>x!==ant&&!vis.has(x));ant=c;c=nx}const L=l.map(Q),m=L.length,esq=[];
    for(let i=0;i<m;i++){const a=sub(L[i],L[(i+m-1)%m]),b=sub(L[(i+1)%m],L[i]);if(pun(a,b)/((lar(a)*lar(b))||1)<.9)esq.push(i)}
    if(!esq.length&&m>20){const c=[0,1,2].map(k=>{const x=L.map(p=>p[k]);return(Math.min(...x)+Math.max(...x))/2}),r=L.map(p=>lar(sub(p,c)));const R=Math.max(...r);if(R-Math.min(...r)<R*.02)pts.push({k:'Centro Ø'+G.num(2*R),p:c,aro:L})}
    esq.forEach((i,j)=>{pts.push({k:'Esquina',p:L[i]});const o=esq[(j+1)%esq.length],a=L[i],b=L[o],med=a.map((x,k)=>(x+b[k])/2);let recta=true;for(let q=(i+1)%m;q!==o&&recta;q=(q+1)%m){const u=sub(L[q],a),w=sub(b,a),z=pun(u,w)/(pun(w,w)||1);if(lar(sub(u,w.map(x=>x*z)))>.02)recta=false}if(recta&&esq.length>1)pts.push({k:'Medio',p:med})})}
  if(!curva){const e=Pieza.ejes(n),x=[1/0,-1/0,1/0,-1/0];for(const i of bor.keys()){const p=Q(i),a=pun(p,e.U),b=pun(p,e.V);x[0]=Math.min(x[0],a);x[1]=Math.max(x[1],a);x[2]=Math.min(x[2],b);x[3]=Math.max(x[3],b)}const w=pun(Q(t[f*3]),n),a=(x[0]+x[1])/2,b=(x[2]+x[3])/2;pts.push({k:'Centro de la cara',p:[0,1,2].map(k=>a*e.U[k]+b*e.V[k]+w*n[k])})}
  return{n,plana:!curva,pts,s}}
V3.radio=()=>rad;V3.verPieza=v=>{if(grupo)grupo.visible=v};V3.rayo=(p,o)=>{cam.updateMatrixWorld();const rc=new T.Raycaster();rc.setFromCamera(ndc(p),cam);return rc.intersectObject(o)[0]};
let ulc=null;V3.punto=p=>{if(!V3.geo||!grupo.children[0])return null;cam.updateMatrixWorld();const rc=new T.Raycaster();rc.setFromCamera(ndc(p),cam);const h=rc.intersectObject(grupo.children[0])[0];if(!h)return null;
  if(!ulc||ulc.g!==V3.geo||!ulc.c.s.has(h.faceIndex))ulc={g:V3.geo,c:caraDe(h.faceIndex)};const c=ulc.c,r={p:h.point.toArray(),o:h.point.toArray(),n:c.n,plana:c.plana,k:c.plana?'Cara plana':'Cara curva'};let d=14;
  for(const q of c.pts){let x=G.dist(pant(q.p),p);if(q.aro)for(const a of q.aro)x=Math.min(x,G.dist(pant(a),p));if(x<d){d=x;r.p=q.p;r.k=q.k}}return r};
/* arista viva más cercana al cursor, si no queda tapada; se ilumina entera */
V3.pica=p=>{if(Cmd.r.p3==='plano')return V3.picaPlano(p);if(Cmd.r.p3!=='arista'){return V3.punto(p)}const x=V3.punto(p),l=V3.segs;V3.guia([]);if(!l)return x;cam.updateMatrixWorld();const ojo=cam.getWorldDirection(new T.Vector3()).toArray(),pr=[];let d=12,b=-1,bp=null;for(let i=0;i<l.length;i+=6){const a=l.slice(i,i+3),c=l.slice(i+3,i+6),u=pant(a),w=pant(c),e=G.sub(w,u),t=Math.max(0,Math.min(1,((p[0]-u[0])*e[0]+(p[1]-u[1])*e[1])/(e[0]**2+e[1]**2||1))),q=Math.hypot(u[0]+e[0]*t-p[0],u[1]+e[1]*t-p[1]);if(q>14)continue;pr.push([q,i,a.map((v,k)=>v+(c[k]-v)*t)])}
  for(const[q,i,z]of pr.sort((a,b)=>a[0]-b[0])){if(q>=d)break;const s=pant(z),r=V3.rayo([s[0],s[1],p[2],p[3]],grupo.children[0]);if(r&&pun(sub(z,r.point.toArray()),ojo)>rad*.02)continue;b=i;bp=z;break}
  if(b<0)return x;const cl=v=>v.map(n=>Math.round(n*500)).join(),m=new Map();for(let i=0;i<l.length;i+=6)for(const k of[0,3]){const c=cl(l.slice(i+k,i+k+3));m.has(c)?m.get(c).push(i):m.set(c,[i])}const vis=new Set([b]),pi=[b],g=[],dir=i=>{const u=sub(l.slice(i+3,i+6),l.slice(i,i+3)),n=lar(u)||1;return u.map(v=>v/n)};while(pi.length){const i=pi.pop();g.push(l.slice(i,i+3),l.slice(i+3,i+6));for(const k of[0,3]){const n=(m.get(cl(l.slice(i+k,i+k+3)))||[]).filter(j=>!vis.has(j)&&Math.abs(pun(dir(i),dir(j)))>.94);if(n.length===1){vis.add(n[0]);pi.push(n[0])}}}
  V3.guia(g);return{...(x||{}),p:bp,k:'Arista',arista:bp,cad:sigue(g)}};
/* segmentos sueltos de una arista → puntos seguidos */
function sigue(g){const cl=v=>v.map(n=>Math.round(n*500)).join(),s=[];for(let i=0;i<g.length;i+=2)s.push([g[i],g[i+1]]);const l=[...s.shift()];for(let ok=true;ok&&s.length;){ok=false;for(let i=0;i<s.length;i++){const[a,b]=s[i],u=cl(l[l.length-1]),w=cl(l[0]);if(cl(a)===u)l.push(b);else if(cl(b)===u)l.push(a);else if(cl(a)===w)l.unshift(b);else if(cl(b)===w)l.unshift(a);else continue;s.splice(i,1);ok=true;break}}return l}
/* planos de referencia: recuadro con su nombre. Se pinchan por el borde, el nombre o donde no haya pieza delante */
let pls=[];V3.planos=(l,lin)=>{if(!ren)return;if(!V3.capaP){V3.capaP=new T.Group();esc3.add(V3.capaP)}const cp=V3.capaP,cl=JSON.stringify([l.map(x=>[x.f,x.nom]),lin.length,lin.slice(0,400),lin.slice(-60),rad,rmin,tema.osc,!!V3.malla]);if(cl===V3.capaP.cl)return;cp.cl=cl;for(const o of[...cp.children]){o.geometry&&o.geometry.dispose();o.material.map&&o.material.map.dispose();o.material.dispose()}cp.clear();pls=[];
  const r=V3.malla?rad*.92:rad*.62,C=V3.malla&&cen?cen.toArray():[0,0,0];for(const x of l){const{O,U,V,W}=x.f,c=pun(sub(C,O),U),e=pun(sub(C,O),V),q=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([a,b])=>O.map((o,i)=>o+(c+a*1.15)*U[i]+(e+b*1.15)*V[i])),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([0,1,2,0,2,3].flatMap(i=>q[i])),3));const col=tema.osc?0x8fb0ff:0x1340e0;const m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,transparent:true,opacity:x.nom?.09:.05,side:T.DoubleSide,depthWrite:false})),lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(new Float32Array([0,1,1,2,2,3,3,0].flatMap(i=>q[i])),3));cp.add(m,new T.LineSegments(lg,new T.LineBasicMaterial({color:col,transparent:true,opacity:.75})));
    if(x.nom){const k=document.createElement('canvas'),t=k.getContext('2d');t.font='600 34px Inter,sans-serif';const w=Math.ceil(t.measureText(x.nom).width)+12;k.width=w;k.height=46;t.font='600 34px Inter,sans-serif';t.fillStyle=tema.osc?'#a9c0ff':'#1340e0';t.textBaseline='middle';t.fillText(x.nom,6,24);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(k),depthTest:false,transparent:true})),z=rad*.1;s.scale.set(z*w/46,z,1);s.position.set(...q[3].map((v,i)=>v+U[i]*z*w/92+V[i]*z*.55));cp.add(s)}
    pls.push({...x,q,m})}
  if(lin.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(lin.flat()),3));cp.add(new T.LineSegments(g,new T.LineBasicMaterial({color:tema.osc?0xffb02e:0xd14a00,depthTest:false,transparent:true})))}redraw()};
V3.picaPlano=p=>{V3.guia([]);const x=V3.punto(p);let m=null;const seg=(a,b)=>{const e=G.sub(b,a),t=Math.max(0,Math.min(1,((p[0]-a[0])*e[0]+(p[1]-a[1])*e[1])/(e[0]**2+e[1]**2||1)));return Math.hypot(a[0]+e[0]*t-p[0],a[1]+e[1]*t-p[1])};
  const etq=(l,s)=>Math.abs(p[0]-s[3][0]-18)<34&&Math.abs(p[1]-s[3][1]+10)<14;
  for(const l of pls){if(!l.nom)continue;const s=l.q.map(pant),d=Math.min(...s.map((a,i)=>seg(a,s[(i+1)%4])),G.dist(p,[s[3][0]+(s[2][0]-s[3][0])*.12,s[3][1]-10])-14);if(d<9&&(!x||etq(l,s))&&(!m||d<m.d))m={l,d}}
  if(!m&&!x)for(const l of pls){if(!l.nom)continue;const i=V3.rayo(p,l.m);if(i&&(!m||i.distance<m.d))m={l,d:i.distance}}
  if(!m){if(x&&x.plana){const g=[];for(const c of Esb.bordes({n:x.n,d:pun(x.n,x.o)}))for(let i=0;i+1<c.length;i++)g.push(c[i],c[i+1]);V3.guia(g)}return x}
  const q=m.l.q;V3.guia([q[0],q[1],q[1],q[2],q[2],q[3],q[3],q[0]]);const i=V3.rayo(p,m.l.m);return{R:m.l.R,k:m.l.nom,p:i?i.point.toArray():q[3]}};
const mk=h('div',{id:'mk',hidden:true},h('i'),h('span'));$('w3').append(mk);
V3.marca=x=>{if(!x&&guia&&!(Cmd.r&&Cmd.r.p3))V3.guia([]);mk.hidden=!x;if(!x)return;const s=pant(x.p);mk.style.left=s[0]+'px';mk.style.top=s[1]+'px';mk.lastChild.textContent=x.k};
/* giro libre alrededor del punto pinchado */
const act=new Map();let g3=null,pz=null,toq=null;const ps=e=>{const r=c3.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top,r.width,r.height]},ndc=p=>new T.Vector2(p[0]/p[2]*2-1,1-p[1]/p[3]*2);
const mm=()=>2*cam.top/$('w3').clientHeight,der=()=>new T.Vector3().setFromMatrixColumn(cam.matrix,0),arrb=()=>new T.Vector3().setFromMatrixColumn(cam.matrix,1);
const desplaza=(dx,dy)=>{cam.position.addScaledVector(der(),-dx*mm()).addScaledVector(arrb(),dy*mm())};
const acerca=(p,k)=>{const q=ndc(p),a=cam.right*q.x,b=cam.top*q.y;cam.alto=Math.max(rad*.005,Math.min(rad*20,cam.top/k));const f=cam.alto/cam.top;cam.position.addScaledVector(der(),a*(1-f)).addScaledVector(arrb(),b*(1-f));V3.tam()};
c3.addEventListener('pointerdown',e=>{if(!ren||!cen)return;toq=e.button===0?ps(e):null;e.preventDefault();try{c3.setPointerCapture(e.pointerId)}catch{}const p=ps(e);act.set(e.pointerId,p);if(act.size===2){const[a,b]=[...act.values()];pz={d:G.dist(a,b),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};g3=null;return}
  const pan=e.button===1||e.button===2||e.shiftKey;let c=cen.clone();if(!pan){cam.updateMatrixWorld();const rc=new T.Raycaster();rc.setFromCamera(ndc(p),cam);const i=rc.intersectObject(grupo.children[0]||new T.Group())[0];if(i)c=i.point}g3={p,pan,c}});
c3.addEventListener('pointermove',e=>{if(!act.has(e.pointerId)){if(Cmd.r&&Cmd.r.p3)V3.marca(V3.pica(ps(e)));else Fem.sobre(ps(e));return}if(toq&&G.dist(toq,ps(e))>5){toq=null;V3.marca()}if(toq&&Cmd.r&&Cmd.r.p3)return;const p=ps(e);act.set(e.pointerId,p);if(pz&&act.size>1){const[a,b]=[...act.values()],d=G.dist(a,b),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];desplaza(m[0]-pz.m[0],m[1]-pz.m[1]);acerca([m[0],m[1],p[2],p[3]],d/pz.d);pz={d,m};return}
  if(!g3)return;const dx=p[0]-g3.p[0],dy=p[1]-g3.p[1];g3.p=p;if(g3.pan)desplaza(dx,dy);else{const q=new T.Quaternion().setFromAxisAngle(arrb(),-dx*.008).multiply(new T.Quaternion().setFromAxisAngle(der(),-dy*.008));cam.position.sub(g3.c).applyQuaternion(q).add(g3.c);cam.quaternion.premultiply(q);cam.up.applyQuaternion(q)}cam.updateMatrix();redraw()});
c3.addEventListener('pointerup',e=>{const p=toq;toq=null;if(!p||act.size>1||!Cmd.r||!Cmd.r.p3)return;const x=V3.pica(p);if(!x)return aviso(Cmd.r.p3==='plano'?'Ahí no hay ningún plano ni cara.':'Ahí no hay pieza. Pincha sobre ella.');Cmd.sigue({h:x})});c3.addEventListener('pointerleave',()=>V3.marca());
for(const n of['pointerup','pointercancel'])c3.addEventListener(n,e=>{act.delete(e.pointerId);if(!act.size)pz=null;g3=null});
c3.addEventListener('contextmenu',e=>e.preventDefault());
c3.addEventListener('wheel',e=>{e.preventDefault();if(ren&&cen)acerca(ps(e),Math.exp(-Math.max(-120,Math.min(120,e.deltaY*(e.deltaMode?33:1)))*.0022))},{passive:false});
$('b3').addEventListener('click',e=>{const k=e.target.dataset.c;if(k)V3.vista(k)});
/* hacia dónde está quien mira, para quitar siempre la mitad de delante */
V3.ojo=()=>{if(!cam)return[-1,-1,1];cam.updateMatrixWorld();return cam.getWorldDirection(new T.Vector3()).toArray().map(v=>v>0?-1:1)};
$('corte').addEventListener('change',e=>{ladoC=V3.ojo();$('corteV').hidden=['','q','l'].includes(e.target.value);V3.haz()});$('corteV').addEventListener('input',()=>V3.pide());
}
function pan3(){const d=App.doc,r=App.resS||{lista:[]},k=[];
  k.push(elige('Pieza',d.indep?'indep':d.modo,[['indep','Independiente'],['vistas','Unida a las vistas'],['manual','Unida a mis contornos']],Pieza.modo));
  k.push(h('div',{className:'fila'},h('button',{className:'bt',onclick:()=>Cmd.lanza('acuerdo')},'Acuerdo o chaflán')),...Acu.tarjetas(r.acu));
  if(d.indep){$('p3').replaceChildren(...k,...Pieza.panel(r));return}
  if(d.modo==='vistas')k.push(elige('Sistema',(r.v&&r.v.diedro)||d.diedro,[[1,'Primer diedro (europeo)'],[3,'Tercer diedro']],v=>d.diedro=+v));
  if(d.modo==='vistas'){const vs=d.vs||{},u=r.v&&r.v.sil||{};k.push(h('div',{className:'op'},...S.ROL.map(q=>{const s=u[q],b=s&&s.bb,no=vs[q]&&vs[q].no;return h('div',{className:'cab'},h('span',{},h('strong',{style:'font-weight:600'},S.NOM[q]+' '),h('small',{},b?`${G.num(b[2]-b[0])} × ${G.num(b[3]-b[1])}`:no?'no se usa':vs[q]?'no encaja':'sin elegir')),
      h('button',{style:'min-height:32px;padding:0 8px;border:1px solid var(--linea)',title:'Pincha dentro de su contorno en el plano',onclick:()=>{mem.rol=q;Cmd.lanza('vista')}},b?'Cambiar':'Elegir'),(b||vs[q])&&!no&&q!=='alzado'?h('button',{title:'No usar esta vista','aria-label':'No usar '+S.NOM[q],style:'min-width:32px;min-height:32px',onclick:()=>{d.vs={...vs,[q]:{no:true}};guardarHist()}},'✕'):null)}),
      h('button',{style:'min-height:32px;justify-self:start;color:var(--azt);padding:0',onclick:()=>{delete d.vs;Hist.ult&&guardarHist()}},'Volver a reconocerlas')))}
  k.push(h('div',{className:'fila'},h('button',{className:'bt pr',onclick:()=>Cmd.lanza('extruir')},'Extruir'),h('button',{className:'bt pr',onclick:()=>Cmd.lanza('revolucionar')},'Revolucionar')));
  if((r.lista||[]).some(o=>o.rosca))k.push(elige('Roscas',d.ros3||'real',[['real','Hélice real'],['simple','Lisas, solo en el plano']],v=>d.ros3=v));
  if(r.error)k.push(h('p',{className:'nota err'},r.error));for(const a of r.avisos||[])k.push(h('p',{className:'nota'},a));
  $('p3').replaceChildren(...k,...tarjetas(r,d))}
/* operaciones que salen del dibujo d */
function tarjetas(r,d){const k=[];
  for(const o of r.lista||[]){const set=c=>{if(o.auto)d.ovr[o.id]={...(d.ovr[o.id]||{}),...c};else Object.assign(d.ops.find(x=>x.id===o.id),c)};
    const n=(l,q)=>h('label',{},h('small',{},l),campo('',o[q],v=>set({[q]:v})).lastChild);
    k.push(h('div',{className:'op'+(o.off?' off':'')},h('div',{className:'cab'},h('input',{type:'checkbox',checked:!o.off,'aria-label':'Usar '+o.nom,onchange:e=>{set({off:!e.target.checked});guardarHist()}}),h('span',{},o.nom+(o.vista&&!o.base?` · ${S.NOM[o.vista].toLowerCase()}`:'')),
      o.auto?(d.ovr[o.id]?h('button',{className:'ic',title:'Volver a lo que dice el plano',onclick:()=>{delete d.ovr[o.id];guardarHist()}},'Restaurar'):null):h('button',{title:'Eliminar la operación','aria-label':'Eliminar '+o.nom,onclick:()=>{d.ops=d.ops.filter(x=>x.id!==o.id);guardarHist()}},'✕')),
      o.perdida?h('small',{className:'err'},'Su contorno ya no está cerrado en el plano.'):null,
      o.ciego||(o.rosca&&o.rosca.k==='int'&&o.rosca.c)?h('div',{className:'val',style:'grid-template-columns:1.6fr 1fr'},h('small',{},o.ciego?'Profundidad del taladro':'Profundidad de la rosca'),campo('',Math.abs(o.w1-o.w0),v=>{const e=d.ents.find(x=>x.id===o.ent);if(!e||!(v>0))return;delete d.ovr[o.id];if(o.ciego)e.prof=v;else e.ros.prof=v}).lastChild):
      o.base||o.esc?null:h('div',{className:'val'},o.rosca?h('small',{},'Tramo roscado'):h('label',{},h('small',{},'Tipo'),elige('',o.modo,[['union','Añadir'],['resta','Quitar'],['comun','Común']],v=>set({modo:v}))),...(o.eje?[n('Grados','grados')]:[n('Desde','w0'),n('Hasta','w1')]))))}
  return k}
const MAT=[['7850','Acero'],['8000','Acero inoxidable'],['7200','Fundición gris'],['2700','Aluminio'],['8800','Bronce'],['8500','Latón'],['4430','Titanio'],['1140','Nailon'],['1410','POM']];
function panMasa(){const d=App.doc,m=V3.malla&&S.masas(V3.malla,d.ro),e=x=>x===0?'0':Math.abs(x)<1e-9?'0':x.toPrecision(4).replace('.',',').replace(/e(.+)/,'·10^$1'),k=[elige('Material',MAT.some(x=>+x[0]===d.ro)?d.ro:'',[...(MAT.some(x=>+x[0]===d.ro)?[]:[['','Otro']]),...MAT],v=>{if(v)d.ro=+v}),campo('Densidad (kg/m³)',d.ro,v=>d.ro=Math.max(1,v))];
  if(m){const L=[['Masa',`${e(m.m)} kg`],['Volumen',`${G.num(m.V/1000,3)} cm³`],['Superficie',`${G.num(m.S/100,2)} cm²`],['Centro de gravedad',m.c.map(x=>G.num(x,2)).join(' ; ')+' mm'],['Ixx',e(m.I[0])+' kg·m²'],['Iyy',e(m.I[1])+' kg·m²'],['Izz',e(m.I[2])+' kg·m²'],['Pxy',e(m.P[0])+' kg·m²'],['Pyz',e(m.P[1])+' kg·m²'],['Pxz',e(m.P[2])+' kg·m²']];k.push(h('dl',{},...L.flatMap(([a,b])=>[h('dt',{},a),h('dd',{},b)])),h('p',{className:'nota'},'Inercias respecto al centro de gravedad.'),h('button',{className:'bt',onclick:()=>navigator.clipboard.writeText(L.map(x=>x.join('\t')).join('\n')).then(()=>aviso('Datos copiados.'),()=>aviso('El navegador no ha dejado copiar.'))},'Copiar datos'))}
  $('pMasa').replaceChildren(...k)}
