/* Visor 3D: gira alrededor del punto bajo el ratón, zoom al cursor, corte con tapa */
const V3=window.V3={};
{
const T=window.THREE,c3=$('c3');let ren,esc3,cam,grupo,luz,M=null,rad=100,cen=null,t=0,ult=null,rmin=null,rmax=null;
const redraw=()=>{if(ren&&!V3.p)V3.p=requestAnimationFrame(()=>{V3.p=0;const d=new T.Vector3();cam.getWorldDirection(d);luz.position.copy(cam.position).addScaledVector(cam.up,rad*.8).addScaledVector(new T.Vector3().crossVectors(d,cam.up),-rad*.6);luz.target.position.copy(cen||new T.Vector3());luz.target.updateMatrixWorld();ren.render(esc3,cam)})};
V3.redraw=redraw;
V3.inicia=async()=>{
  try{if(!T)throw 0;ren=new T.WebGLRenderer({canvas:c3,antialias:true,alpha:true,preserveDrawingBuffer:true})}catch{ren=null;$('m3').textContent='Este navegador no puede mostrar gráficos 3D. El plano y la masa siguen funcionando.'}
  if(ren){esc3=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,.1,1e5);cam.up.set(0,0,1);grupo=new T.Group();esc3.add(grupo,new T.HemisphereLight(0xffffff,0x8894c0,.75));luz=new T.DirectionalLight(0xffffff,.55);esc3.add(luz,luz.target)}
  try{M=await crearManifold()}catch(e){console.error(e);$('m3').textContent='No se pudo cargar el núcleo de sólidos en este navegador.';return}
  V3.pide(true)};
V3.tam=()=>{if(!ren)return;const w=$('w3').clientWidth,q=$('w3').clientHeight;if(!w||!q)return;ren.setPixelRatio(Math.min(2,devicePixelRatio||1));ren.setSize(w,q,false);const a=w/q,s=cam.alto||rad*1.3;cam.left=-s*a;cam.right=s*a;cam.top=s;cam.bottom=-s;cam.updateProjectionMatrix();redraw()};
V3.pide=ya=>{clearTimeout(t);t=setTimeout(()=>V3.haz(),ya?0:120)};
V3.ops=()=>{const d=App.doc,dx=S.abre(d),reg=regs();let ops=[],res={avisos:[]};
  if(d.modo==='vistas'){res=S.vistas(dx,reg);if(res.error){if(!d.ops.length)return res;res.avisos=[res.error]}else ops=res.ops.map(o=>({...o,...(d.ovr[o.id]||{}),auto:true}))}
  for(const o of d.ops){const q=o.sem.map(s=>G.caraEn(reg,s)),caras=[...new Set(q.filter(Boolean))];let f=null;if(res.M&&caras.length)for(const k of['planta','alzado','perfil']){const g=res.M[k];if(g&&caras.every(c=>c.bb[0]>=g.b[0]-.05&&c.bb[1]>=g.b[1]-.05&&c.bb[2]<=g.b[2]+.05&&c.bb[3]<=g.b[3]+.05))f=g}
    ops.push({...o,caras,f,perdida:!caras.length})}
  const tl=Taladro.aplica(dx,ops);ops=tl.ops;if(tl.avisos.length)res.avisos=[...(res.avisos||[]),...tl.avisos];
  const q=Rosca.ops(dx,ops,res.M,tl.mapa);if(q.ops.length||q.avisos.length){ops=[...ops,...q.ops.map(o=>({...o,...(d.ovr[o.id]||{})}))];res.avisos=[...(res.avisos||[]),...q.avisos]}
  res.lista=ops;return res};
V3.haz=()=>{
  const r=V3.ops();App.res3=r;App.vis=r.v||null;let s=null,liso=null; // liso: el sólido sin hélices, para dibujar solo las aristas de la pieza
  if(!r.error&&M){try{s=S.solido(M,r.lista.filter(o=>!o.rosca));V3.vol=s?s.volume():0;const ro=r.lista.filter(o=>o.rosca&&!o.off);if(s&&ro.length&&App.doc.ros3!=='simple'){const x=Rosca.talla(M,s,ro);if(x!==s){liso=s;s=x}}}catch(e){console.error(e);r.error='No he podido construir el sólido con estas operaciones.'}}
  V3.malla=null;V3.err=r.error;App.proy=null;
  if(s&&App.doc.cortes){try{App.proy=Corte.calcula(M,liso||s,App.doc,Corte.marcos(),!r.M)}catch(e){console.error(e);App.proy={vistas:{},avisos:['No he podido sacar el corte de esta pieza.']}}}
  if(s){const m=S.malla(s);V3.malla=m;const b=s.boundingBox();rmin=b.min;rmax=b.max;let v=m,a=liso?S.malla(liso):null;const e=$('corte').value;
    if(e==='q'){const MM=Corte.marcos(),q=Corte.cuarto(M,s,App.doc,MM,!r.M);v=S.malla(q);q.delete();if(liso){const k=Corte.cuarto(M,liso,App.doc,MM,!r.M);a=S.malla(k);k.delete()}}
    else if(e!==''){const i=+e,n=[0,0,0];n[i]=i===1?1:-1;const pos=rmin[i]+(rmax[i]-rmin[i])*$('corteV').value/100,q=s.trimByPlane(n,n[i]*pos);v=S.malla(q);q.delete();if(liso){const k=liso.trimByPlane(n,n[i]*pos);a=S.malla(k);k.delete()}}
    muestra3(v,a);s.delete();if(liso)liso.delete()}else if(ren){grupo.clear();redraw()}
  $('m3').textContent=s||!M?(M&&ren?'':$('m3').textContent):r.error||(App.doc.modo==='manual'?'Dibuja un contorno cerrado y usa Extruir o Revolucionar.':'Aún no hay sólido.');
  $('i3').textContent=s?`${[0,1,2].map(i=>G.num(rmax[i]-rmin[i])).join(' × ')} mm`:'';
  pan3();panMasa();panCorte();pinta()};
function muestra3(m,ar){if(!ren)return;
  const n=m.t.length,pos=new Float32Array(n*3),nor=new Float32Array(n*3),fn=[],mapa=new Map(),clave=i=>`${Math.round(m.v[i*3]*1e3)},${Math.round(m.v[i*3+1]*1e3)},${Math.round(m.v[i*3+2]*1e3)}`;
  for(let i=0;i<n;i+=3){const p=[0,1,2].map(k=>new T.Vector3().fromArray(m.v,m.t[i+k]*3)),v=new T.Vector3().crossVectors(p[1].clone().sub(p[0]),p[2].clone().sub(p[0]));fn.push(v);for(let k=0;k<3;k++){p[k].toArray(pos,(i+k)*3);const c=clave(m.t[i+k]);mapa.has(c)?mapa.get(c).push(i/3):mapa.set(c,[i/3])}}
  const cn=S.caras3D(m).N,u=cn.map(v=>new T.Vector3(...v)),a=new T.Vector3();
  for(let i=0;i<n;i++){a.set(0,0,0);const f=i/3|0;for(const g of mapa.get(clave(m.t[i])))if(u[g].dot(u[f])>.8)a.add(fn[g]);a.normalize().toArray(nor,i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));
  const gl=new T.BufferGeometry(),ml=ar||m,ce=S.caras3D(ml),li=[];for(const e of ce.aristas){const[a,b]=e.c.map(i=>ce.N[i]);if(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]<.9)for(const i of[e.a,e.b])li.push(ml.v[i*3],ml.v[i*3+1],ml.v[i*3+2])}
  gl.setAttribute('position',new T.BufferAttribute(new Float32Array(li),3));V3.lineas=()=>li.length/6;
  for(const o of[...grupo.children]){o.geometry.dispose();o.material.dispose()}grupo.clear();
  grupo.add(new T.Mesh(g,new T.MeshStandardMaterial({color:tema.osc?0x8fa3e8:0xb9c4e6,roughness:.62,metalness:.12,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})),new T.LineSegments(gl,new T.LineBasicMaterial({color:tema.osc?0xe9ecf8:0x0b0d14})));
  const c=new T.Vector3((rmin[0]+rmax[0])/2,(rmin[1]+rmax[1])/2,(rmin[2]+rmax[2])/2),r=Math.max(1,Math.hypot(...[0,1,2].map(i=>rmax[i]-rmin[i]))/2),firma=[...rmin,...rmax].map(x=>x.toFixed(1)).join();
  rad=r;cen=c;if(firma!==ult){ult=firma;V3.vista(V3.dir||'iso')}else redraw()}
V3.vista=k=>{if(!ren||!cen)return;V3.dir=k;const d={iso:[-1,-1.35,.95],fr:[0,-1,0],pl:[0,0,1],pe:[-1,0,0]}[k];cam.up.set(0,k==='pl'?1:0,k==='pl'?0:1);cam.position.copy(cen).addScaledVector(new T.Vector3(...d).normalize(),rad*20);cam.near=rad*.1;cam.far=rad*60;cam.lookAt(cen);cam.alto=rad*1.12;const w=$('w3').clientWidth/$('w3').clientHeight;if(w<1)cam.alto/=w;V3.tam()};
/* giro libre alrededor del punto pinchado */
const act=new Map();let g3=null,pz=null;const ps=e=>{const r=c3.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top,r.width,r.height]},ndc=p=>new T.Vector2(p[0]/p[2]*2-1,1-p[1]/p[3]*2);
const mm=()=>2*cam.top/$('w3').clientHeight,der=()=>new T.Vector3().setFromMatrixColumn(cam.matrix,0),arrb=()=>new T.Vector3().setFromMatrixColumn(cam.matrix,1);
const desplaza=(dx,dy)=>{cam.position.addScaledVector(der(),-dx*mm()).addScaledVector(arrb(),dy*mm())};
const acerca=(p,k)=>{const q=ndc(p),a=cam.right*q.x,b=cam.top*q.y;cam.alto=Math.max(rad*.005,Math.min(rad*20,cam.top/k));const f=cam.alto/cam.top;cam.position.addScaledVector(der(),a*(1-f)).addScaledVector(arrb(),b*(1-f));V3.tam()};
c3.addEventListener('pointerdown',e=>{if(!ren||!cen)return;e.preventDefault();try{c3.setPointerCapture(e.pointerId)}catch{}const p=ps(e);act.set(e.pointerId,p);if(act.size===2){const[a,b]=[...act.values()];pz={d:G.dist(a,b),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};g3=null;return}
  const pan=e.button===1||e.button===2||e.shiftKey;let c=cen.clone();if(!pan){cam.updateMatrixWorld();const rc=new T.Raycaster();rc.setFromCamera(ndc(p),cam);const i=rc.intersectObject(grupo.children[0]||new T.Group())[0];if(i)c=i.point}g3={p,pan,c}});
c3.addEventListener('pointermove',e=>{if(!act.has(e.pointerId))return;const p=ps(e);act.set(e.pointerId,p);if(pz&&act.size>1){const[a,b]=[...act.values()],d=G.dist(a,b),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];desplaza(m[0]-pz.m[0],m[1]-pz.m[1]);acerca([m[0],m[1],p[2],p[3]],d/pz.d);pz={d,m};return}
  if(!g3)return;const dx=p[0]-g3.p[0],dy=p[1]-g3.p[1];g3.p=p;if(g3.pan)desplaza(dx,dy);else{const q=new T.Quaternion().setFromAxisAngle(arrb(),-dx*.008).multiply(new T.Quaternion().setFromAxisAngle(der(),-dy*.008));cam.position.sub(g3.c).applyQuaternion(q).add(g3.c);cam.quaternion.premultiply(q);cam.up.applyQuaternion(q)}cam.updateMatrix();redraw()});
for(const n of['pointerup','pointercancel'])c3.addEventListener(n,e=>{act.delete(e.pointerId);if(!act.size)pz=null;g3=null});
c3.addEventListener('contextmenu',e=>e.preventDefault());
c3.addEventListener('wheel',e=>{e.preventDefault();if(ren&&cen)acerca(ps(e),Math.exp(-Math.max(-120,Math.min(120,e.deltaY*(e.deltaMode?33:1)))*.0022))},{passive:false});
$('b3').addEventListener('click',e=>{const k=e.target.dataset.c;if(k)V3.vista(k)});
$('corte').addEventListener('change',e=>{$('corteV').hidden=e.target.value===''||e.target.value==='q';V3.haz()});$('corteV').addEventListener('input',()=>V3.pide());
}
function pan3(){const d=App.doc,r=App.res3||{lista:[]},k=[];
  k.push(elige('Cómo',d.modo,[['vistas','Desde las vistas'],['manual','Con operaciones mías']],v=>d.modo=v));
  if(d.modo==='vistas')k.push(elige('Sistema',(r.v&&r.v.diedro)||d.diedro,[[1,'Primer diedro (europeo)'],[3,'Tercer diedro']],v=>d.diedro=+v));
  if(d.modo==='vistas'){const vs=d.vs||{},u=r.v&&r.v.sil||{};k.push(h('div',{className:'op'},...S.ROL.map(q=>{const s=u[q],b=s&&s.bb,no=vs[q]&&vs[q].no;return h('div',{className:'cab'},h('span',{},h('strong',{style:'font-weight:600'},S.NOM[q]+' '),h('small',{},b?`${G.num(b[2]-b[0])} × ${G.num(b[3]-b[1])}`:no?'no se usa':vs[q]?'no encaja':'sin elegir')),
      h('button',{style:'min-height:32px;padding:0 8px;border:1px solid var(--linea)',title:'Pincha dentro de su contorno en el plano',onclick:()=>{mem.rol=q;Cmd.lanza('vista')}},b?'Cambiar':'Elegir'),(b||vs[q])&&!no&&q!=='alzado'?h('button',{title:'No usar esta vista','aria-label':'No usar '+S.NOM[q],style:'min-width:32px;min-height:32px',onclick:()=>{d.vs={...vs,[q]:{no:true}};guardarHist()}},'✕'):null)}),
      h('button',{style:'min-height:32px;justify-self:start;color:var(--azt);padding:0',onclick:()=>{delete d.vs;Hist.ult&&guardarHist()}},'Volver a reconocerlas')))}
  k.push(h('div',{className:'fila'},h('button',{className:'bt pr',onclick:()=>Cmd.lanza('extruir')},'Extruir'),h('button',{className:'bt pr',onclick:()=>Cmd.lanza('revolucionar')},'Revolucionar')));
  if((r.lista||[]).some(o=>o.rosca))k.push(elige('Roscas',d.ros3||'real',[['real','Hélice real'],['simple','Lisas, solo en el plano']],v=>d.ros3=v));
  if(r.error)k.push(h('p',{className:'nota err'},r.error));for(const a of r.avisos||[])k.push(h('p',{className:'nota'},a));
  for(const o of r.lista||[]){const set=c=>{if(o.auto)d.ovr[o.id]={...(d.ovr[o.id]||{}),...c};else Object.assign(d.ops.find(x=>x.id===o.id),c)};
    const n=(l,q)=>h('label',{},h('small',{},l),campo('',o[q],v=>set({[q]:v})).lastChild);
    k.push(h('div',{className:'op'+(o.off?' off':'')},h('div',{className:'cab'},h('input',{type:'checkbox',checked:!o.off,'aria-label':'Usar '+o.nom,onchange:e=>{set({off:!e.target.checked});guardarHist()}}),h('span',{},o.nom+(o.vista&&!o.base?` · ${S.NOM[o.vista].toLowerCase()}`:'')),
      o.auto?(d.ovr[o.id]?h('button',{className:'ic',title:'Volver a lo que dice el plano',onclick:()=>{delete d.ovr[o.id];guardarHist()}},'Restaurar'):null):h('button',{title:'Eliminar la operación','aria-label':'Eliminar '+o.nom,onclick:()=>{d.ops=d.ops.filter(x=>x.id!==o.id);guardarHist()}},'✕')),
      o.perdida?h('small',{className:'err'},'Su contorno ya no está cerrado en el plano.'):null,
      o.ciego||(o.rosca&&o.rosca.k==='int'&&o.rosca.c)?h('div',{className:'val',style:'grid-template-columns:1.6fr 1fr'},h('small',{},o.ciego?'Profundidad del taladro':'Profundidad de la rosca'),campo('',Math.abs(o.w1-o.w0),v=>{const e=d.ents.find(x=>x.id===o.ent);if(!e||!(v>0))return;delete d.ovr[o.id];if(o.ciego)e.prof=v;else e.ros.prof=v}).lastChild):
      o.base?null:h('div',{className:'val'},o.rosca?h('small',{},'Tramo roscado'):h('label',{},h('small',{},'Tipo'),elige('',o.modo,[['union','Añadir'],['resta','Quitar'],['comun','Común']],v=>set({modo:v}))),...(o.eje?[n('Grados','grados')]:[n('Desde','w0'),n('Hasta','w1')]))))}
  $('p3').replaceChildren(...k)}
const MAT=[['7850','Acero'],['8000','Acero inoxidable'],['7200','Fundición gris'],['2700','Aluminio'],['8800','Bronce'],['8500','Latón'],['4430','Titanio'],['1140','Nailon'],['1410','POM']];
function panMasa(){const d=App.doc,m=V3.malla&&S.masas(V3.malla,d.ro),e=x=>x===0?'0':Math.abs(x)<1e-9?'0':x.toPrecision(4).replace('.',',').replace(/e(.+)/,'·10^$1'),k=[elige('Material',MAT.some(x=>+x[0]===d.ro)?d.ro:'',[...(MAT.some(x=>+x[0]===d.ro)?[]:[['','Otro']]),...MAT],v=>{if(v)d.ro=+v}),campo('Densidad (kg/m³)',d.ro,v=>d.ro=Math.max(1,v))];
  if(m){const L=[['Masa',`${e(m.m)} kg`],['Volumen',`${G.num(m.V/1000,3)} cm³`],['Superficie',`${G.num(m.S/100,2)} cm²`],['Centro de gravedad',m.c.map(x=>G.num(x,2)).join(' ; ')+' mm'],['Ixx',e(m.I[0])+' kg·m²'],['Iyy',e(m.I[1])+' kg·m²'],['Izz',e(m.I[2])+' kg·m²'],['Pxy',e(m.P[0])+' kg·m²'],['Pyz',e(m.P[1])+' kg·m²'],['Pxz',e(m.P[2])+' kg·m²']];k.push(h('dl',{},...L.flatMap(([a,b])=>[h('dt',{},a),h('dd',{},b)])),h('p',{className:'nota'},'Inercias respecto al centro de gravedad.'),h('button',{className:'bt',onclick:()=>navigator.clipboard.writeText(L.map(x=>x.join('\t')).join('\n')).then(()=>aviso('Datos copiados.'),()=>aviso('El navegador no ha dejado copiar.'))},'Copiar datos'))}
  $('pMasa').replaceChildren(...k)}
