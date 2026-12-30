/* Sólido exacto y exportación STEP: rehace las mismas operaciones con caras exactas (planos, cilindros, conos y toros) en OpenCASCADE */
const Paso={};
{
let oc=null,carga=null;
const nucleo=()=>oc?Promise.resolve(oc):carga||(carga=new Promise((ok,mal)=>{const s=document.createElement('script');s.src='occ.js';s.onload=()=>ok();s.onerror=()=>mal({aviso:'no se pudo cargar el núcleo STEP; comprueba la conexión'});document.head.append(s)}).then(()=>crearOCC()).then(m=>oc=m).catch(e=>{carga=null;throw e}));
const vec=(f,x,y,w)=>[0,1,2].map(i=>f.O[i]+(x-f.b[0])*f.U[i]+(y-f.b[1])*f.V[i]+w*f.W[i]);
Paso.nucleo=nucleo;
Paso.solido=async ops=>{
  const o=await nucleo(),P=p=>new o.gp_Pnt(...p),D=d=>new o.gp_Dir(...d),PR=()=>new o.Message_ProgressRange();
  const dirDe=(f,x,y)=>[0,1,2].map(i=>x*f.U[i]+y*f.V[i]);
  const alambre=(l,f,w,rev)=>{
    let cv=l.cv||l.map((a,i)=>({a,b:l[(i+1)%l.length]}));if(rev)cv=[...cv].reverse().map(c=>({...c,a:c.b,b:c.a}));
    const mk=new o.BRepBuilderAPI_MakeWire(),c0=cv[0],q=(p)=>P(vec(f,p[0],p[1],w));
    if(c0.c&&cv.every(c=>c.c&&G.dist(c.c,c0.c)<1e-4&&Math.abs(c.r-c0.r)<1e-4)){ // círculo completo
      mk.Add(new o.BRepBuilderAPI_MakeEdge(new o.gp_Circ(new o.gp_Ax2(q(c0.c),D(rev?f.W.map(v=>-v):f.W),D(f.U)),c0.r)).Edge())}
    else for(const c of cv)mk.Add((c.c?new o.BRepBuilderAPI_MakeEdge(new o.GC_MakeArcOfCircle(q(c.a),q(c.m),q(c.b)).Value()):new o.BRepBuilderAPI_MakeEdge(q(c.a),q(c.b))).Edge());
    if(!mk.IsDone())throw{aviso:'hay un contorno que no cierra bien'};return mk.Wire()};
  const cara=(c,f,w)=>{const pl=new o.gp_Pln(P(vec(f,0,0,w)),D(f.W));let m=new o.BRepBuilderAPI_MakeFace(pl,alambre(c.outer,f,w,false),true);for(const h of c.holes)m=new o.BRepBuilderAPI_MakeFace(m.Face(),alambre(h,f,w,true));return m.Face()};
  const opera=(k,a,b)=>{const x=new o['BRepAlgoAPI_'+k](a,b,PR());if(!x.IsDone())throw{aviso:'ha fallado una operación entre sólidos'};return x.Shape()};
  const limpia=s=>{const u=new o.ShapeUpgrade_UnifySameDomain(s,true,true,false);u.Build();return u.Shape()};
  let r=null;
  for(const e of ops){
    if(e.off||e.nulo||!e.caras.length)continue;const f=e.f||S.MARCO;let m=null;const une=s=>m=m?opera('Fuse',m,s):s;
    if(e.eje){
      const[p,q]=e.eje,t=G.uni(G.sub(q,p));let n=[-t[1],t[0]],lado=0;for(const c of e.caras)lado+=Math.abs(G.area(c.outer))*c.outer.reduce((s,v)=>s+(v[0]-p[0])*n[0]+(v[1]-p[1])*n[1],0)/c.outer.length;if(lado<-1e-6)n=[-n[0],-n[1]];
      const R=1+Math.max(...e.caras.flatMap(c=>c.outer.map(v=>G.dist(v,p)))),a=G.add(p,t,-R),b=G.add(p,t,R);let medio=[a,b,G.add(b,n,R),G.add(a,n,R)];if(G.area(medio)<0)medio.reverse();
      const eje=new o.gp_Ax1(P(vec(f,p[0],p[1],0)),D(dirDe(f,t[0],t[1]))),g=Math.min(360,e.grados||360);
      for(const c of e.caras){let k=cara(c,f,0);const d=c.outer.map(v=>(v[0]-p[0])*n[0]+(v[1]-p[1])*n[1]);if(Math.max(...d)<1e-6)continue;if(Math.min(...d)<-1e-6)k=opera('Common',k,cara({outer:medio,holes:[]},f,0));
        une((g>359.999?new o.BRepPrimAPI_MakeRevol(k,eje,false):new o.BRepPrimAPI_MakeRevol(k,eje,g*Math.PI/180,false)).Shape())}
    }else{const[a,b]=S.alturas(e,f);if(b-a<1e-6)continue;for(const c of e.caras)une(new o.BRepPrimAPI_MakePrism(cara(c,f,a),new o.gp_Vec(...f.W.map(v=>v*(b-a))),false,true).Shape())}
    if(!m)continue;
    r=!r?(e.modo==='resta'?null:m):opera(e.modo==='resta'?'Cut':e.modo==='comun'?'Common':'Fuse',r,m);
    if(e.modo==='comun')r=limpia(r); // sin aristas sobrantes, las uniones tangentes salen bien
  }
  if(!r)throw{aviso:'no hay ningún sólido'};
  return limpia(r)};
/* aristas de verdad (sin costuras ni degeneradas), una vez cada una */
const aristas=s=>{const o=[],vis=new Map(),x=new oc.TopExp_Explorer(s,oc.TopAbs_ShapeEnum.TopAbs_EDGE,oc.TopAbs_ShapeEnum.TopAbs_SHAPE);for(;x.More();x.Next()){const e=oc.TopoDS.Edge?oc.TopoDS.Edge(x.Current()):x.Current();let c;try{if(oc.BRep_Tool.Degenerated(e))continue;c=new oc.BRepAdaptor_Curve(e)}catch{continue}
    const a=c.FirstParameter(),b=c.LastParameter(),n=48,p=[];for(let i=0;i<=n;i++){const q=c.Value(a+(b-a)*i/n);p.push([q.X(),q.Y(),q.Z()])}const cl=[p[0],p[n]].map(q=>q.map(v=>v.toFixed(2)).join()).sort().join('|')+'|'+p[n/2].map(v=>v.toFixed(2)).join();if(vis.has(cl)){vis.get(cl).veces++;continue}const z={e,p,veces:1};vis.set(cl,z);o.push(z)}return o};
const lejos=(p,l)=>{let m=1/0;for(let i=1;i<l.length;i++){const a=l[i-1],u=[0,1,2].map(k=>l[i][k]-a[k]),w=[0,1,2].map(k=>p[k]-a[k]),t=Math.max(0,Math.min(1,(u[0]*w[0]+u[1]*w[1]+u[2]*w[2])/(u[0]**2+u[1]**2+u[2]**2||1)));m=Math.min(m,Math.hypot(...[0,1,2].map(k=>w[k]-u[k]*t)))}return m};
/* acuerdos y chaflanes, de uno en uno: el que no cabe se salta y se dice */
Paso.acuerda=async(s,acu)=>{const o=await nucleo(),mal=new Map();let n=0,tam=0;for(const z of aristas(s))for(const p of z.p)tam=Math.max(tam,...p.map(Math.abs));
  for(const a of acu){const l=aristas(s),el=[];let perd=0;for(const p of a.en){let mj=1/0,b=null;for(const z of l){const d=lejos(p,z.p);if(d<mj-1e-6){mj=d;b=z}}if(!b||mj>Math.max(1.5,tam*.03)){perd++;continue}if(!el.includes(b))el.push(b)}
    if(!el.length){mal.set(a.id,'Ya no encuentra su arista. Quítalo y vuelve a pincharla.');continue}
    let r=null;try{const m=a.tipo==='cha'?new o.BRepFilletAPI_MakeChamfer(s):new o.BRepFilletAPI_MakeFillet(s,o.ChFi3d_FilletShape.ChFi3d_Rational);for(const z of el)m.Add(a.r,z.e);m.Build(new o.Message_ProgressRange());if(m.IsDone())r=m.Shape()}catch{r=null}
    if(r)try{const v=Paso.volumen(r),v0=Paso.volumen(s);if(!(v>0)||Math.abs(v/v0-1)>.5||!new o.BRepCheck_Analyzer(r,true,false,false).IsValid())r=null}catch{r=null}
    if(!r){mal.set(a.id,a.tipo==='cha'?'No cabe un chaflán tan grande en esa arista.':'No cabe un acuerdo de ese radio. Prueba con uno menor.');continue}
    s=r;n++;if(perd)mal.set(a.id,`${perd===1?'Una arista ya no aparece':perd+' aristas ya no aparecen'} en la pieza.`)}
  return{s,mal,n}};
/* malla cerrada del sólido exacto, con el mismo detalle que el resto (96 lados por vuelta) */
Paso.malla=async s=>{const o=await nucleo();new o.BRepMesh_IncrementalMesh(s,.05,false,Math.PI/48,false);const v=[],t=[],h=new Map(),K=1e-3,nodo=p=>{const c=p.map(x=>Math.floor(x/K));for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++)for(const n of h.get(`${c[0]+i},${c[1]+j},${c[2]+k}`)||[])if(Math.hypot(v[3*n]-p[0],v[3*n+1]-p[1],v[3*n+2]-p[2])<1e-4)return n;const n=v.length/3;v.push(...p);const q=c.join();h.has(q)?h.get(q).push(n):h.set(q,[n]);return n};
  const x=new o.TopExp_Explorer(s,o.TopAbs_ShapeEnum.TopAbs_FACE,o.TopAbs_ShapeEnum.TopAbs_SHAPE);for(;x.More();x.Next()){const f=o.TopoDS.Face?o.TopoDS.Face(x.Current()):x.Current(),L=new o.TopLoc_Location(),T=o.BRep_Tool.Triangulation(f,L,0);if(!T||T.IsNull&&T.IsNull())continue;const P=T.get?T.get():T,tr=L.Transformation(),rev=f.Orientation()===o.TopAbs_Orientation.TopAbs_REVERSED,id=[0];
    for(let i=1;i<=P.NbNodes();i++){const q=P.Node(i).Transformed(tr);id.push(nodo([q.X(),q.Y(),q.Z()]));q.delete&&q.delete()}for(let i=1;i<=P.NbTriangles();i++){const q=P.Triangle(i),a=id[q.Value(1)],b=id[q.Value(2)],c=id[q.Value(3)];if(a!==b&&b!==c&&a!==c)rev?t.push(a,c,b):t.push(a,b,c)}}
  return{v:new Float32Array(v),t:new Uint32Array(t)}};
Paso.volumen=s=>{const g=new oc.GProp_GProps();oc.BRepGProp.VolumeProperties(s,g,false,false,false);return g.Mass()};
Paso.step=async(ops,nombre,vol,acu)=>{
  let s;try{s=await Paso.solido(ops);if(acu&&acu.length)s=(await Paso.acuerda(s,acu)).s}catch(e){throw e&&e.aviso?e:{aviso:'esta pieza tiene una geometría que no sé convertir',causa:e}}
  const v=Paso.volumen(s);if(!new oc.BRepCheck_Analyzer(s,true,false,false).IsValid()||(vol&&Math.abs(v/vol-1)>.02))throw{aviso:'el sólido exacto no coincide con el de pantalla'};
  const w=new oc.STEPControl_Writer();oc.Interface_Static.SetCVal('write.step.unit','MM');oc.Interface_Static.SetCVal('write.step.product.name',nombre);
  w.Transfer(s,oc.STEPControl_StepModelType.STEPControl_AsIs,true,new oc.Message_ProgressRange());w.Write('/p.step');const t=oc.FS.readFile('/p.step',{encoding:'utf8'});try{oc.FS.unlink('/p.step')}catch{}
  if(!/END-ISO-10303-21/.test(t))throw{aviso:'el fichero ha salido incompleto'};return t};
}
