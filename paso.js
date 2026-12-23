/* Exportación STEP: rehace las mismas operaciones con caras exactas (planos, cilindros, conos y toros) en OpenCASCADE */
const Paso={};
{
let oc=null,carga=null;
const nucleo=()=>oc?Promise.resolve(oc):carga||(carga=new Promise((ok,mal)=>{const s=document.createElement('script');s.src='occ.js';s.onload=()=>ok();s.onerror=()=>mal({aviso:'no se pudo cargar el núcleo STEP; comprueba la conexión'});document.head.append(s)}).then(()=>crearOCC()).then(m=>oc=m).catch(e=>{carga=null;throw e}));
const vec=(f,x,y,w)=>[0,1,2].map(i=>f.O[i]+(x-f.b[0])*f.U[i]+(y-f.b[1])*f.V[i]+w*f.W[i]);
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
Paso.volumen=s=>{const g=new oc.GProp_GProps();oc.BRepGProp.VolumeProperties(s,g,false,false,false);return g.Mass()};
Paso.step=async(ops,nombre,vol)=>{
  let s;try{s=await Paso.solido(ops)}catch(e){throw e&&e.aviso?e:{aviso:'esta pieza tiene una geometría que no sé convertir',causa:e}}
  const v=Paso.volumen(s);if(!new oc.BRepCheck_Analyzer(s,true,false,false).IsValid()||(vol&&Math.abs(v/vol-1)>.02))throw{aviso:'el sólido exacto no coincide con el de pantalla'};
  const w=new oc.STEPControl_Writer();oc.Interface_Static.SetCVal('write.step.unit','MM');oc.Interface_Static.SetCVal('write.step.product.name',nombre);
  w.Transfer(s,oc.STEPControl_StepModelType.STEPControl_AsIs,true,new oc.Message_ProgressRange());w.Write('/p.step');const t=oc.FS.readFile('/p.step',{encoding:'utf8'});try{oc.FS.unlink('/p.step')}catch{}
  if(!/END-ISO-10303-21/.test(t))throw{aviso:'el fichero ha salido incompleto'};return t};
}
