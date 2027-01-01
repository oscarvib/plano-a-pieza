/* Estado, lienzo 2D, referencias, selección y paneles */
const $=i=>document.getElementById(i);
const h=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,b]of Object.entries(p)){if(a.startsWith('on'))e.addEventListener(a.slice(2),b);else if(a in e&&a!=='list')e[a]=b;else e.setAttribute(a,b)}e.append(...k.filter(x=>x!=null));return e};
const App={doc:null,sel:new Set(),rev:0,v:{x:0,y:0,z:2},ref:true,orto:false,rej:false,igu:true,igual:null,edita:false,capa:'cont',raton:null,snap:null,guias:[],pista:[],resal:[]};
const FMT={A4:[210,297],A4H:[297,210],A3:[420,297],A2:[594,420],A1:[841,594]};
const LT={cont:[],oculta:[3,1.5],eje:[8,1.5,1,1.5]};
const capasBase=()=>({cont:{n:'Contorno',col:'tinta',lt:'cont',g:.5,con:true},oculta:{n:'Oculta',col:'#1c62c9',lt:'oculta',g:.25},eje:{n:'Ejes',col:'#d2232a',lt:'eje',g:.18},cota:{n:'Cotas',col:'#0a7d55',lt:'cont',g:.18},rosca:{n:'Roscas',col:'tinta',lt:'cont',g:.18},ray:{n:'Rayado',col:'#7a6a4f',lt:'cont',g:.13},texto:{n:'Texto',col:'tinta',lt:'cont',g:.25},aux:{n:'Auxiliar',col:'#a13fc0',lt:'cont',g:.13}});
const docNuevo=()=>({v:1,ents:[],capas:capasBase(),hoja:{fmt:'A3',esc:1,x:-40,y:-40,ver:true,caj:{titulo:'Sin título',num:'',material:'',autor:'',fecha:'',tol:'ISO 2768-m'}},ops:[],ovr:{},bloques:{},modo:'vistas',indep:true,pieza:{esb:[],ops:[],org:{}},diedro:1,ro:7850,cotaH:3.5});
const nuevoId=(()=>{let n=Date.now()%1e7;return()=>'e'+(n++).toString(36)})();
const esc=()=>App.doc.edit?3.7/App.v.z:1/(App.doc.hoja.esc||1); // en un esbozo, las cotas se ven siempre al mismo tamaño

/* ---- historial ---- */
const Hist={p:[],f:[],ult:''};
function guardarHist(){try{Vinc.repasa()}catch(e){console.error(e)}try{Esb.repasa()}catch(e){console.error(e)}if(App.doc.modo==='vistas'&&!App.doc.edit){try{App.reg=null;S.fija(App.doc,regs())}catch(e){console.error(e)}}const s=JSON.stringify(App.doc);if(s===Hist.ult)return;if(Hist.ult)Hist.p.push(Hist.ult);if(Hist.p.length>100)Hist.p.shift();Hist.f=[];Hist.ult=s;cambio()}
function cambio(){App.rev++;App.reg=null;try{localStorage.setItem('plano-a-pieza',Hist.ult)}catch{}pinta();paneles();if(window.V3)V3.pide()}
function pon(s){App.doc=JSON.parse(s);Hist.ult=s;App.sel.clear();cambio()}
const deshacer=()=>{if(Cmd.g)return Cmd.cancela();if(Hist.p.length){Hist.f.push(Hist.ult);pon(Hist.p.pop())}};
const rehacer=()=>{if(Hist.f.length){Hist.p.push(Hist.ult);pon(Hist.f.pop())}};
function cargar(d,limpio){const b=docNuevo();if(d.indep===undefined)b.indep=false; // los dibujos de antes siguen unidos al plano
  d={...b,...d,hoja:{...b.hoja,...(d.hoja||{}),caj:{...b.hoja.caj,...((d.hoja||{}).caj||{})}},capas:{...b.capas,...(d.capas||{})}};d.ents=(d.ents||[]).map(e=>({...e,id:e.id||nuevoId(),la:d.capas[e.la]?e.la:'cont'}));if(limpio){Hist.p=[];Hist.f=[];Hist.ult=''}App.doc=d;App.sel.clear();guardarHist();encuadra()}
const mete=(...es)=>{for(const e of es){e.id=nuevoId();if(!e.la)e.la=App.capa;if(e.t==='D'||e.t==='S'&&e.k==='sim')e.h??=App.doc.cotaH;App.doc.ents.push(e)}};
const cambia=(e,n)=>{const i=App.doc.ents.findIndex(x=>x.id===e.id);if(i>=0)App.doc.ents.splice(i,1,...[].concat(n).map((x,k)=>({...x,id:k?nuevoId():e.id})))};
const visibles=()=>App.doc.ents.filter(e=>!App.doc.capas[e.la].off);
let dv={};
G.defs=()=>App.doc?App.doc.bloques:{};
/* visibles con los bloques abiertos: para enganchar, recortar y pintar */
const abiertas=e=>e.t==='B'?G.abre(e).filter(x=>App.doc.capas[x.la]&&!App.doc.capas[x.la].off):[e];
const sueltas=()=>visibles().flatMap(abiertas);
const derivadas=()=>{const l=App.res3&&App.res3.lista;if(dv.rev!==App.rev||dv.l!==l||dv.p!==App.proy){let v=[],c=null;let z={M:null,vis:{},sinOc:{}};const dx=S.abre(App.doc);try{z=Corte.activas();c=Rosca.cortes(dx,regs(),l);c.secc=new Set();for(const k in z.vis){const t=App.doc.cortes[k].tipo;if(t==='total'||t==='queb')c.secc.add(k);if(t==='total'||t==='medio')for(const i of Rosca.enPlano(dx,z.M,k,Corte.plano(z.M,k,App.doc.cortes[k]).pos))c.cortes.add(i+'|'+k);else if(t==='queb')for(const i of Rosca.enLinea(dx,z.M,k,App.doc.cortes[k]))c.cortes.add(i+'|'+k)}v=Rosca.enVistas(dx,regs(),l,c);v=v.concat(c.lineas.filter(a=>!v.some(b=>b.aris&&G.dist(a.p[0],b.p[0])<.01&&G.dist(a.p[1],b.p[1])<.01)),Rosca.ocultas(dx,regs(),l,c));const dc=Corte.dibuja(z);v=v.filter(e=>!Corte.oculta(e,z)).concat(dc)}catch(e){console.error(e)}dv={rev:App.rev,l,v,c,z,p:App.proy}}return[...sueltas().flatMap(e=>e.ros&&!(e.t==='L'&&tapada(e))?Rosca.simbolo(e,App.doc):[]),...dv.v.filter(e=>!App.doc.capas[e.la].off)]};
/* lo que se pinta y exporta: rayados con sus huecos y aristas cortadas en línea llena */
const tapada=e=>!!dv.z&&e.t!=='B'&&!e.suelto&&Corte.oculta(e,dv.z); // líneas que una vista en corte sustituye
const pintables=(l=visibles())=>{const d=derivadas(),c=dv.c;l=l.flatMap(abiertas).filter(e=>!tapada(e));return[...(c?l.map(e=>e.t==='H'&&c.quita.has(e.id)?{...e,quita:c.quita.get(e.id)}:c.llenas.has(e.id)?{...e,la:'cont'}:e):l),...d]};
const libres=()=>visibles().filter(e=>!App.doc.capas[e.la].blq);
const regs=()=>App.reg||(App.reg=G.regiones(S.contorno(App.doc)));
/* las cotas siguen a la geometría que acotan */
function asocia(pares,fuera){for(const d of App.doc.ents){if(d.t!=='D'||fuera.has(d.id))continue;for(const[a,b]of pares){
  if((d.k==='dia'||d.k==='rad')){if(a.c&&b.c&&G.dist(d.p[0],a.c)<1e-3&&Math.abs(G.dist(d.p[0],d.p[1])-a.r)<1e-3){const u=G.uni(G.sub(d.p[1],d.p[0])),m=G.sub(b.c,a.c);d.p=[[...b.c],G.add(b.c,u,b.r),G.add(d.p[2],m)];break}continue}
  const A=claves(a),B=claves(b);const n=d.k==='ang'?3:2;let mov=0,dl=[0,0];for(let i=0;i<n;i++){const j=A.findIndex(q=>G.dist(q,d.p[i])<1e-3);if(j>=0&&!(d._m||[])[i]){dl=G.sub(B[j],A[j]);d.p[i]=[...B[j]];(d._m??=[])[i]=1;mov++}}
  if(mov===n)d.p[n]=G.add(d.p[n],dl)}}
  for(const d of App.doc.ents)delete d._m}
const claves=e=>e.t==='L'?[...e.p,G.punto(e,.5)]:e.t==='C'?[e.c,...[0,1,2,3].map(i=>G.pol(e.c,e.r,i*Math.PI/2))]:e.t==='A'?[...G.ends(e),e.c,G.punto(e,.5)]:e.t==='B'?[...e.p,...G.abre(e).filter(x=>'LCA'.includes(x.t)).flatMap(claves)]:e.p?[...e.p]:[];

/* ---- lienzo ---- */
const cv=$('c2'),cx=cv.getContext('2d');let W=1,H=1,dpr=1;
const aP=p=>[(p[0]-App.v.x)*App.v.z,H-(p[1]-App.v.y)*App.v.z];
const aM=(x,y)=>[x/App.v.z+App.v.x,(H-y)/App.v.z+App.v.y];
let tema={};
function leeTema(){const s=getComputedStyle(document.body);const q=v=>{const d=h('i');d.style.color=`var(${v})`;document.body.append(d);const c=getComputedStyle(d).color;d.remove();return c};tema={bg:s.backgroundColor,ink:q('--ink'),linea:q('--linea'),sua:q('--sua'),az:q('--azt'),zona:q('--zona')};const m=tema.bg.match(/[\d.]+/g).map(Number);tema.osc=m[0]+m[1]+m[2]<300}
function color(c){if(c.col==='tinta')return tema.ink;if(!tema.osc)return c.col;const n=parseInt(c.col.slice(1),16);return`rgb(${[n>>16,n>>8&255,n&255].map(v=>Math.round(v+(255-v)*.42)).join()})`}
let pend=0;const pinta=()=>{if(!pend)pend=requestAnimationFrame(()=>{pend=0;pintaYa()})};
function trazaPrims(c,ps,z,P){for(const q of ps){
  if(q.k==='l'){c.beginPath();q.pts.forEach((p,i)=>{const s=P(p);i?c.lineTo(...s):c.moveTo(...s)});c.stroke()}
  else if(q.k==='a'){const s=P(q.c);c.beginPath();c.arc(s[0],s[1],q.r*z,-q.a0,-q.a1,true);c.stroke()}
  else if(q.k==='f'){c.beginPath();q.pts.forEach((p,i)=>{const s=P(p);i?c.lineTo(...s):c.moveTo(...s)});c.closePath();c.fill()}
  else if(q.k==='t'&&q.h*z>2.5){const s=P(q.p);c.save();c.setLineDash([]);c.translate(...s);c.rotate(-q.rot);c.font=`${q.h*z*1.35}px Arial,Helvetica,sans-serif`;c.textAlign=q.al==='c'?'center':'left';c.fillText(q.s,0,0);c.restore()}}}
function estilo(c,ca,z){c.strokeStyle=c.fillStyle=color(ca);c.lineWidth=Math.max(ca.con?1.5:1,ca.g*esc()*z);const d=LT[ca.lt]||[],k=esc()*z;c.setLineDash(k*3<2?[]:d.map(x=>x*k));c.lineCap=d.length?'butt':'round'}
function hojaPrims(){const s=App.doc.hoja,[w,al]=FMT[s.fmt],k=esc(),o=[],P=(x,y)=>[s.x+x*k,s.y+y*k],r=(x,y,a,b,g)=>o.push({g,k:'l',pts:[P(x,y),P(x+a,y),P(x+a,y+b),P(x,y+b),P(x,y)]}),t=(x,y,m,z,al2)=>m&&o.push({g:.18,k:'t',p:P(x,y),s:m,h:z*k,rot:0,al:al2||'l'}),li=(x,y,a,b,g=.25)=>o.push({g,k:'l',pts:[P(x,y),P(a,b)]});
  const c=s.caj,x=w-190,y=10;r(20,10,w-30,al-20,.5);r(x,y,180,36,.5);li(x,y+12,x+180,y+12);li(x,y+24,x+180,y+24);
  const cel=(cx0,cy,lab,v,z=3)=>{t(x+cx0+1.5,y+cy+8.6,lab,1.8);t(x+cx0+1.5,y+cy+2.6,String(v||'').slice(0,60),z)};
  cel(0,24,'Título',c.titulo,4);li(x+110,y+24,x+110,y+36);cel(110,24,'Plano n.º',c.num);li(x+150,y+24,x+150,y+36);cel(150,24,'Escala',s.esc>=1?`${G.num(s.esc)}:1`:`1:${G.num(1/s.esc)}`);
  cel(0,12,'Material',c.material);li(x+60,y+12,x+60,y+24);cel(60,12,'Dibujado',c.autor);li(x+110,y+12,x+110,y+24);cel(110,12,'Fecha',c.fecha);li(x+150,y+12,x+150,y+24);cel(150,12,'Formato',s.fmt.replace('H',' horizontal'),s.fmt==='A4H'?2.4:3);
  cel(0,0,'Tolerancias generales',c.tol);li(x+90,y,x+90,y+12);cel(90,0,'Sistema',App.doc.diedro===3?'Tercer diedro':'Primer diedro');
  const iz=App.doc.diedro===3?1:0,xa=x+(iz?160:148),xb=x+(iz?149:163);o.push({g:.25,k:'l',pts:[P(xa,y+4),P(xa,y+8),P(xa+8,y+9.5),P(xa+8,y+2.5),P(xa,y+4)]});for(const q of[2,3.5])o.push({g:.25,k:'a',c:P(xb+3.5,y+6),r:q*k,a0:0,a1:G.TAU});
  return{prims:o,w,al,k}}
function pintaYa(){
  if(!App.doc||!W)return;const z=App.v.z;cx.setTransform(dpr,0,0,dpr,0,0);cx.fillStyle=tema.bg;cx.fillRect(0,0,W,H);
  if(App.rej){let g=10**Math.ceil(Math.log10(9/z));if(g*z/2>=9)g/=2;App.paso=g;const a=aM(0,H),b=aM(W,0);cx.lineWidth=1;for(const m of[1,10]){cx.strokeStyle=tema.linea;cx.globalAlpha=m===1?.4:1;cx.beginPath();for(let x=Math.ceil(a[0]/g/m)*g*m;x<b[0];x+=g*m){const s=aP([x,0])[0];cx.moveTo(s,0);cx.lineTo(s,H)}for(let y=Math.ceil(a[1]/g/m)*g*m;y<b[1];y+=g*m){const s=aP([0,y])[1];cx.moveTo(0,s);cx.lineTo(W,s)}cx.stroke()}cx.globalAlpha=1}
  if(App.doc.hoja.ver){const q=hojaPrims(),s=App.doc.hoja;cx.setLineDash([]);cx.strokeStyle=tema.linea;cx.lineWidth=1;const p=aP([s.x,s.y+q.al*q.k]);cx.strokeRect(p[0],p[1],q.w*q.k*z,q.al*q.k*z);cx.strokeStyle=cx.fillStyle=tema.sua;for(const r of q.prims){cx.lineWidth=Math.max(1,r.g*q.k*z);trazaPrims(cx,[r],z,aP)}}
  if(App.resal.length){cx.fillStyle=tema.az;cx.globalAlpha=.25;for(const f of App.resal){cx.beginPath();for(const l of[f.outer,...f.holes]){l.forEach((p,i)=>{const s=aP(p);i?cx.lineTo(...s):cx.moveTo(...s)});cx.closePath()}cx.fill('evenodd')}cx.globalAlpha=1}
  const b0=aM(0,H),b1=aM(W,0);
  if(App.doc.edit)Esb.fondo(cx,aP);const libre=App.doc.edit&&Esb.sueltos();
  for(const e of pintables()){const b=G.bbox(e);if(e.t!=='D'&&e.t!=='S'&&(b[2]<b0[0]||b[0]>b1[0]||b[3]<b0[1]||b[1]>b1[1]))continue;const ca=App.doc.capas[e.la];estilo(cx,e.gr?{...ca,g:e.gr,con:true}:libre&&ca.con&&libre.has(e.id)?{...ca,col:'#1c62c9'}:ca,z);if(ca.blq)cx.globalAlpha=.5;const ps=G.prims(e,esc());
    if(App.sel.has(e.de||e.id)){cx.save();cx.setLineDash([]);cx.strokeStyle=cx.fillStyle=tema.az;cx.globalAlpha=.35;cx.lineWidth+=5;trazaPrims(cx,ps.filter(q=>q.k!=='t'),z,aP);cx.restore()}
    trazaPrims(cx,ps,z,aP);cx.globalAlpha=1}
  cx.setLineDash([]);
  if(App.vis&&App.doc.modo==='vistas'&&(!App.doc.indep||Object.values(App.doc.cortes||{}).some(c=>c&&c.tipo!=='no'))){cx.font='13px Inter,sans-serif';cx.textAlign='left';for(const k of['alzado','planta','perfil']){const b=App.vis[k];if(!b)continue;const p=aP([b[0],b[3]]),q=aP([b[2],b[1]]);cx.strokeStyle=cx.fillStyle=tema.az;cx.globalAlpha=.55;cx.lineWidth=1;cx.strokeRect(p[0]-6,p[1]-6,q[0]-p[0]+12,q[1]-p[1]+12);cx.globalAlpha=1;cx.fillText(S.NOM[k],p[0]-6,p[1]-11)}}
  for(const e of App.doc.ents)if(App.sel.has(e.id)&&!Cmd.g){cx.fillStyle=tema.az;for(const p of pinzas(e)){const s=aP(p);cx.fillRect(s[0]-4,s[1]-4,8,8)}}
  if(App.igual&&App.raton&&Cmd.quierePunto()){cx.setLineDash([]);cx.strokeStyle=tema.az;for(const e of Object.values(App.igual).filter(x=>x&&x.t)){cx.globalAlpha=.35;cx.lineWidth=7;trazaPrims(cx,G.prims(e,esc()),z,aP);cx.globalAlpha=1}
    const s=aP(App.pt),q=App.igual,t=Vinc.texto(q)+(q.r||q.l||q.ancho||q.alto?'  · clic para vincular':'');for(const g of[q.cota,q.fila,q.columna])if(g){const o=q.cota?(u=>G.add(g.p[2],u,(App.pt[0]-g.p[2][0])*u[0]+(App.pt[1]-g.p[2][1])*u[1]))(Cotas.dir(g)):g===q.fila?[App.pt[0],g.p[2][1]]:[g.p[2][0],App.pt[1]];cx.setLineDash([3,4]);cx.lineWidth=1;cx.beginPath();cx.moveTo(...aP(g.p[2]));cx.lineTo(...aP(o));cx.stroke();cx.setLineDash([])}cx.font='600 13px Inter,sans-serif';cx.textAlign='left';const w=cx.measureText(t).width;cx.fillStyle=tema.az;cx.fillRect(s[0]+10,s[1]+8,w+14,22);cx.fillStyle=tema.osc?'#0a0d18':'#fff';cx.fillText(t,s[0]+17,s[1]+23)}
  const pr=Cmd.previa();if(pr.length){cx.strokeStyle=cx.fillStyle=tema.az;cx.lineWidth=1.3;for(const e of pr)trazaPrims(cx,G.prims({...e,h:e.h||App.doc.cotaH},e.t==='T'?1:esc()),z,aP)}
  if(App.vent){const[a,b]=App.vent;cx.strokeStyle=cx.fillStyle=tema.az;cx.setLineDash(b[0]<a[0]?[5,4]:[]);cx.globalAlpha=.12;cx.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);cx.globalAlpha=1;cx.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);cx.setLineDash([])}
  if(App.raton&&Cmd.quierePunto()){
    cx.setLineDash([3,4]);cx.strokeStyle=tema.az;cx.lineWidth=1;const p=aP(App.pt);for(const g of App.guias){const fija=g===App.bloq;cx.lineWidth=fija?2:1;cx.beginPath();if(fija&&!g.via){const e=1-g.ax;const a=[...p],b=[...p];a[e]=0;b[e]=e?H:W;cx.moveTo(...a);cx.lineTo(...b)}else{cx.moveTo(...aP(g.q));if(g.via)cx.lineTo(...aP(g.via));cx.lineTo(...p)}cx.stroke();const q=aP(g.q);cx.beginPath();cx.arc(q[0],q[1],3,0,7);cx.stroke()}cx.setLineDash([]);
    if(App.guias.length){cx.fillStyle=tema.az;cx.font='13px Inter,sans-serif';cx.textAlign='left';cx.fillText(App.bloq?'Proyección fija: engancha otro punto':'Mayús: fijar proyección',p[0]+12,p[1]+(App.snap?38:22));if(App.bloq){cx.beginPath();cx.arc(p[0],p[1],4,0,7);cx.fill()}}
    if(App.snap){const s=aP(App.snap.p);cx.strokeStyle=cx.fillStyle=tema.osc?'#ffb02e':'#d14a00';cx.lineWidth=2;cx.beginPath();const k=App.snap.k;if(k==='Centro'||k==='Tangente')cx.arc(s[0],s[1],6,0,7);else if(k==='Medio'){cx.moveTo(s[0]-7,s[1]+5);cx.lineTo(s[0]+7,s[1]+5);cx.lineTo(s[0],s[1]-7);cx.closePath()}else if(k==='Intersección'){cx.moveTo(s[0]-6,s[1]-6);cx.lineTo(s[0]+6,s[1]+6);cx.moveTo(s[0]+6,s[1]-6);cx.lineTo(s[0]-6,s[1]+6)}else if(k==='Cuadrante'){cx.moveTo(s[0],s[1]-7);cx.lineTo(s[0]+7,s[1]);cx.lineTo(s[0],s[1]+7);cx.lineTo(s[0]-7,s[1]);cx.closePath()}else cx.rect(s[0]-6,s[1]-6,12,12);cx.stroke();cx.font='13px Inter,sans-serif';cx.textAlign='left';cx.fillText(k,s[0]+12,s[1]+20)}
    const r=Cmd.r;if(r&&r.base){const d=G.dist(r.base,App.pt),a=G.nz(G.ang(r.base,App.pt))*180/Math.PI,s=aP(App.pt);if(d>1e-6){cx.fillStyle=tema.az;cx.font='13px Inter,sans-serif';cx.textAlign='left';cx.fillText(`${G.num(d)}  ∠${G.num(a,1)}°`,s[0]+12,s[1]-12)}}
  }
}
function encuadra(){if(App.doc.edit)return Esb.encuadra();let b=null;for(const e of visibles()){const c=G.caja(G.prims(e,esc()).flatMap(q=>q.k==='a'?[[q.c[0]-q.r,q.c[1]-q.r],[q.c[0]+q.r,q.c[1]+q.r]]:q.pts||[q.p]));b=b?[Math.min(b[0],c[0]),Math.min(b[1],c[1]),Math.max(b[2],c[2]),Math.max(b[3],c[3])]:c}
  if(App.doc.hoja.ver){const s=App.doc.hoja,k=esc(),[w,al]=FMT[s.fmt],c=[s.x,s.y,s.x+w*k,s.y+al*k];b=b?[Math.min(b[0],c[0]),Math.min(b[1],c[1]),Math.max(b[2],c[2]),Math.max(b[3],c[3])]:c}
  if(!b||!isFinite(b[0]))b=[0,0,200,150];const w=Math.max(b[2]-b[0],1),q=Math.max(b[3]-b[1],1);App.v.z=Math.min(W/w,H/q)*.94;App.v.x=(b[0]+b[2])/2-W/2/App.v.z;App.v.y=(b[1]+b[3])/2-H/2/App.v.z;pinta()}
const esquinas=e=>{const b=Bloq.caja(((G.defs()||{})[e.b]||{ents:[]}).ents);return[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(q=>G.deBloque(e,q))};
const pinzas=e=>e.t==='B'?[e.p[0],...esquinas(e)]:e.t==='D'?e.p:e.t==='H'?[]:e.t==='L'?[...e.p,G.punto(e,.5)]:e.t==='C'?[e.c,...[0,1,2,3].map(i=>G.pol(e.c,e.r,i*Math.PI/2))]:e.t==='A'?[...G.ends(e),e.c]:e.p;
function conPinza(e,i,p){const n=G.clone(e);if(e.t==='B'){if(!i)n.p=[p];else{const a=G.dist(e.p[0],esquinas(e)[i-1]);if(a>1e-6)n.k=Math.max(1e-4,(e.k||1)*G.dist(e.p[0],p)/a)}}else if(e.t==='L'){if(i<2)n.p[i]=p;else return G.mover(e,G.sub(p,G.punto(e,.5)))}else if(e.t==='C'){if(!i)n.c=p;else n.r=Math.max(1e-3,G.dist(e.c,p))}else if(e.t==='A'){if(i===2)n.c=p;else n[i?'a1':'a0']=G.nz(G.ang(e.c,p))}else n.p[i]=p;return n}

/* ---- referencias a objetos ---- */
function apunta(sx,sy,base,sinRef){
  const m=aM(sx,sy),t=12/App.v.z;let best=null;App.guias=[];App.snap=null;
  if(App.ref&&!sinRef){
    const cer=sueltas().filter(e=>{if(!'LCA'.includes(e.t))return false;const b=G.bbox(e);return m[0]>b[0]-t&&m[0]<b[2]+t&&m[1]>b[1]-t&&m[1]<b[3]+t}),pr=(p,k,w=1)=>{const d=G.dist(p,m)*w;if(d<t*w&&(!best||d<best.d))best={p,k,d}};
    const junto=cer.filter(e=>G.dist(G.cerca(e,m),m)<t).slice(0,30);
    for(const e of visibles())if(e.t==='S'&&e.k==='cor')pr([(e.p[1][0]+e.p[2][0])/2,(e.p[1][1]+e.p[2][1])/2],'Cordón',.6);
    for(const e of junto){if(e.t==='L'){pr(e.p[0],'Extremo',.8);pr(e.p[1],'Extremo',.8);pr(G.punto(e,.5),'Medio')}else{if(e.t==='A')for(const p of G.ends(e))pr(p,'Extremo',.8);for(let i=0;i<4;i++)if(G.inArc(e,i*Math.PI/2))pr(G.pol(e.c,e.r,i*Math.PI/2),'Cuadrante',1.1)}
      if(base){if(e.t==='L'){const q=G.punto(e,G.par(e,base));pr(q,'Perpendicular',1.2)}else{const d=G.dist(base,e.c);if(d>e.r+1e-6){const a=G.ang(e.c,base),k=Math.acos(e.r/d);pr(G.pol(e.c,e.r,a+k),'Tangente',1.2);pr(G.pol(e.c,e.r,a-k),'Tangente',1.2)}}}}
    for(let i=0;i<junto.length;i++)for(let j=i+1;j<junto.length;j++)for(const p of G.inter(junto[i],junto[j]))pr(p,'Intersección',.9);
    for(const e of cer)if(e.c)pr(e.c,'Centro',.9);
    for(const e of visibles())if(e.t==='B')pr(e.p[0],'Inserción',.85);
    if(!best)for(const e of junto)if(e.c&&App.reqCentro)best={p:e.c,k:'Centro',d:0};
  }
  if(best&&!App.pista.some(p=>G.dist(p,best.p)<1e-6)){App.pista.push(best.p);if(App.pista.length>6)App.pista.shift()}
  const u=8/App.v.z,cruce=p=>{ // corte de la proyección con el dibujo, cerca del cursor
    const g=App.guias[0],o=1-g.ax,a=[...p],b=[...p];a[o]-=1;b[o]+=1;const l=G.L(a,b);let r=null;for(const e of sueltas()){if(!'LCA'.includes(e.t)||e.ab)continue;const c=G.bbox(e);if(c[g.ax]>g.v+t||c[g.ax+2]<g.v-t)continue;for(const q of G.inter(l,e,true,false)){const d=Math.abs(q[o]-p[o]);if(d<t&&(!r||d<r.d))r={d,q}}}if(!r)return false;p[o]=r.q[o];App.snap={p:[...p],k:'Intersección'};return true};
  const cand=proyecciones(base,!App.ref||sinRef);
  if(App.bloq){const g=App.bloq,o=1-g.ax,p=[...m];p[g.ax]=g.v;App.guias=[g];
    if(best){p[o]=best.p[o];App.snap={p:best.p,k:best.k};App.guias.push({ax:o,v:p[o],q:best.p})}
    else{let c=null;for(const q of cand)if(q.ax===o&&Math.abs(q.v-m[o])<u&&(!c||Math.abs(q.v-m[o])<Math.abs(c.v-m[o])))c=q;if(c){p[o]=c.v;App.guias.push(c)}else if(!cruce(p)&&App.rej){const s=App.paso||1;p[o]=Math.round(p[o]/s)*s}}
    return p}
  const p=[...m],ort=base&&App.orto;let libre=[true,true];
  if(ort){const a=Math.abs(m[0]-base[0])>=Math.abs(m[1]-base[1])?1:0;p[a]=base[a];libre[a]=false}
  const act=[null,null];for(const q of cand)if(libre[q.ax]&&Math.abs(q.v-p[q.ax])<u&&(!act[q.ax]||Math.abs(q.v-p[q.ax])<Math.abs(act[q.ax].v-p[q.ax])))act[q.ax]=q;
  if(best&&!(act[0]&&act[1]&&Math.hypot(act[0].v-m[0],act[1].v-m[1])<best.d*.6)){App.snap=best;return best.p}
  for(const a of[0,1])if(act[a]){p[a]=act[a].v;App.guias.push(act[a])}
  if(App.guias.length===1)cruce(p);
  if(App.rej&&!App.guias.length){const g=App.paso||1;return p.map((v,i)=>libre[i]?Math.round(v/g)*g:v)}
  return p;
}
/* líneas de proyección de los puntos por los que has pasado; las de abatimiento a 45° llevan el fondo de la planta al perfil */
function proyecciones(base,nada){if(nada)return[];const o=[],ab=visibles().filter(e=>e.ab);
  for(const q of[...App.pista,...(base?[base]:[])]){o.push({ax:0,v:q[0],q},{ax:1,v:q[1],q});
    for(const l of ab){const s=Math.sign((l.p[1][1]-l.p[0][1])*(l.p[1][0]-l.p[0][0]))||-1,k=l.p[0][1]-s*l.p[0][0];const x=(q[1]-k)/s,y=s*q[0]+k;o.push({ax:0,v:x,q,via:[x,q[1]]},{ax:1,v:y,q,via:[q[0],y]})}}
  return o}
function fijaProy(){if(App.bloq){App.bloq=null}else{const g=App.guias.slice().sort((a,b)=>App.pista.indexOf(b.q)-App.pista.indexOf(a.q))[0];if(!g)return aviso('Pasa primero por un punto y aléjate hasta que salga la línea discontinua; entonces pulsa Mayús.');App.bloq=g}if(App.raton)mueve(App.raton)}
function toca(sx,sy,tipos){const m=aM(sx,sy);let b=null;for(const e of libres()){if((tipos&&!tipos.includes(e.t))||tapada(e))continue;const d=G.dAEnt(e,m,esc())*App.v.z*(e.t==='H'?1.6:1)+(e.la==='ref'?2:0);if(d<11&&(!b||d<b.d-.01))b={e,d}}return b&&b.e}
function enVentana(a,b){const p=aM(...a),q=aM(...b),x0=Math.min(p[0],q[0]),x1=Math.max(p[0],q[0]),y0=Math.min(p[1],q[1]),y1=Math.max(p[1],q[1]),cruce=b[0]<a[0],R=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map((v,i,r)=>G.L(v,r[(i+1)%4]));
  return libres().filter(e=>{if(tapada(e))return false;const ps=e.t==='D'||e.t==='S'?G.caja(G.prims(e,esc()).flatMap(q=>q.pts||(q.p?[q.p]:[]))):G.bbox(e),d=ps[0]>=x0&&ps[2]<=x1&&ps[1]>=y0&&ps[3]<=y1;if(d||!cruce)return d;return G.prims(e,esc()).some(q=>{const f=q.k==='l'?G.L(q.pts[0],q.pts[1]):q.k==='a'?{t:'A',c:q.c,r:q.r,a0:G.nz(q.a0),a1:G.nz(q.a1)}:null;if(!f)return q.p&&q.p[0]>x0&&q.p[0]<x1&&q.p[1]>y0&&q.p[1]<y1;const m=G.punto(f,.5);return(m[0]>x0&&m[0]<x1&&m[1]>y0&&m[1]<y1)||R.some(r=>G.inter(r,f).length)})})}

/* ---- ratón y dedos ---- */
const dedos=new Map();let arr=null,pel=null;
const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
function mueve(s){App.raton=s;const r=Cmd.r;App.pt=apunta(s[0],s[1],arr&&arr.t==='pinza'?null:r&&r.base,r&&!r.pt&&!arr);App.igual=null;if(arr&&arr.t==='pinza'){const e=arr.e;if(e.t==='D'&&arr.i===e.p.length-1)App.pt=Cotas.para(e,App.pt,aM(s[0],s[1]),e.id)}else if(r&&r.cota)App.pt=Cotas.para(r.cota(App.pt),App.pt,aM(s[0],s[1]));else App.pt=Vinc.para(r,App.pt,aM(s[0],s[1]));$('xy').textContent=`${G.num(App.pt[0])} ; ${G.num(App.pt[1])}`;pinta()}
cv.addEventListener('pointerdown',e=>{
  const s=pos(e);dedos.set(e.pointerId,s);try{cv.setPointerCapture(e.pointerId)}catch{}if(document.activeElement!==$('cmd')&&e.pointerType==='mouse')$('cmd').focus({preventScroll:true});e.preventDefault();
  if(dedos.size===2){const[a,b]=[...dedos.values()];pel={d:G.dist(a,b),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};arr=null;App.vent=null;return}
  if(e.button===1){arr={t:'pan',s};return}if(e.button===2)return;
  mueve(s);const r=Cmd.r;
  if(!r){for(const en of App.doc.ents)if(App.sel.has(en.id)&&!App.doc.capas[en.la].blq){const i=pinzas(en).findIndex(p=>G.dist(aP(p),s)<8);if(i>=0){arr={t:'pinza',e:G.clone(en),i,s};return}}}
  if(!r||r.sel||r.region){const en=r&&r.region?null:toca(...s);if(en&&e.pointerType==='mouse'){if(!r&&en.t==='B'&&!e.shiftKey){if(!App.sel.has(en.id)){App.sel.clear();App.sel.add(en.id);selCambia()}arr={t:'lleva',s,m:aM(...s)};return}Cmd.alterna(en,e.shiftKey);arr={t:'nada'};return}arr={t:'vent',s,en,sh:e.shiftKey};return}
  arr={t:'punto',s,toque:e.pointerType!=='mouse'};if(!arr.toque){Cmd.clic(s);arr={t:'nada'}}
});
cv.addEventListener('pointermove',e=>{
  const s=pos(e);if(dedos.has(e.pointerId))dedos.set(e.pointerId,s);
  if(pel&&dedos.size>=2){const[a,b]=[...dedos.values()],d=G.dist(a,b),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];App.v.x-=(m[0]-pel.m[0])/App.v.z;App.v.y+=(m[1]-pel.m[1])/App.v.z;zoom(m,d/pel.d);pel={d,m};return}
  if(arr&&arr.t==='pan'){App.v.x-=(s[0]-arr.s[0])/App.v.z;App.v.y+=(s[1]-arr.s[1])/App.v.z;arr.s=s;pinta();return}
  if(arr&&arr.t==='vent'){if(G.dist(s,arr.s)>5)App.vent=[arr.s,s]}
  mueve(s);
  if(arr&&arr.t==='lleva'&&(arr.mv||G.dist(s,arr.s)>4)){arr.mv=1;App.doc=JSON.parse(Hist.ult);const d=G.sub(aM(...s),arr.m),es=App.doc.ents.filter(x=>App.sel.has(x.id)&&!App.doc.capas[x.la].blq),pa=es.map(x=>[x,G.mover(x,d)]);pa.forEach(([a,b])=>cambia(a,b));asocia(pa,App.sel);App.reg=null;pinta()}
  if(arr&&arr.t==='pinza'&&(arr.mv||G.dist(s,arr.s)>3)){arr.mv=1;App.doc=JSON.parse(Hist.ult);if(App.doc.edit&&'LCA'.includes(arr.e.t)){if(arr.e.la==='ref')return pinta();let r=null;try{r=Restr.arrastra(App.doc.ents,arr.e.id,arr.i,App.pt)}catch(x){console.error(x)}if(r)App.doc.ents=r;App.reg=null;pinta();return}const n=conPinza(arr.e,arr.i,App.pt);cambia(arr.e,n);asocia([[arr.e,n]],App.sel);App.reg=null;pinta()}
});
const suelta=e=>{
  dedos.delete(e.pointerId);if(pel){if(!dedos.size)pel=null;return}const a=arr;arr=null;if(!a)return;const s=pos(e);
  if(a.t==='punto')return Cmd.clic(s);
  if(a.t==='lleva'){if(a.mv)guardarHist();return}
  if(a.t==='pinza'){App.bloq=null;if(a.mv){App.edita=true;guardarHist()}return}
  if(a.t==='vent'){const v=App.vent;App.vent=null;const r=Cmd.r;if(r&&r.region){Cmd.regiones(v?v:[s,s],!!v)}else if(v){const l=enVentana(...v);if(!a.sh&&!r)App.sel.clear();for(const x of l)a.sh&&App.sel.has(x.id)?App.sel.delete(x.id):App.sel.add(x.id);selCambia()}else if(a.en)Cmd.alterna(a.en,a.sh);else if(!r){App.sel.clear();selCambia()}pinta()}
};
cv.addEventListener('pointerup',suelta);cv.addEventListener('pointercancel',e=>{dedos.delete(e.pointerId);arr=null;pel=null;App.vent=null});
cv.addEventListener('pointerleave',()=>{if(!arr){App.raton=null;pinta()}});
cv.addEventListener('contextmenu',e=>{e.preventDefault();Cmd.intro('')});
cv.addEventListener('dblclick',e=>{if(e.button||Cmd.g)return;const c=toca(...pos(e),'D');if(c){App.sel.clear();App.sel.add(c.id);selCambia();editaCota(c)}});
function zoom(s,k){const m=aM(...s);App.v.z=Math.min(5000,Math.max(.005,App.v.z*k));const n=aM(...s);App.v.x+=m[0]-n[0];App.v.y+=m[1]-n[1];pinta()}
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(pos(e),Math.exp(-Math.max(-120,Math.min(120,e.deltaY*(e.deltaMode?33:1)))*.0022))},{passive:false});
function selCambia(){panProp();pinta()}
function aviso(t,ms=4500){const a=$('aviso');a.textContent=t;a.hidden=false;clearTimeout(aviso.t);aviso.t=setTimeout(()=>a.hidden=true,ms)}

/* ---- paneles ---- */
const valor=s=>{const v=parseFloat(String(s).trim().replace(',','.'));return isFinite(v)?v:null};
const campo=(l,v,f,o={})=>h('label',{},l,h('input',{value:typeof v==='number'?String(+v.toFixed(4)).replace('.',','):v??'',inputMode:typeof v==='number'?'decimal':'text',...o,onchange:e=>{let x=e.target.value;if(typeof v==='number'){x=valor(x);if(x===null){e.target.value=String(v).replace('.',',');return}}f(x);guardarHist()},onkeydown:e=>{if(e.key==='Enter')e.target.blur();e.stopPropagation()}}));
const elige=(l,v,ops,f)=>{const s=h('select',{onchange:e=>{f(e.target.value);guardarHist()}},...ops.map(([a,b])=>h('option',{value:a,selected:String(a)===String(v)},b)));return l?h('label',{},l,s):s};
function muestra(c){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 26 10');const l=document.createElementNS(s.namespaceURI,'path');l.setAttribute('d','M0 5H26');l.setAttribute('stroke',color(c));l.setAttribute('stroke-width',1+c.g*2.5);l.setAttribute('stroke-dasharray',{oculta:'5 3',eje:'9 2 2 2'}[c.lt]||'none');s.append(l);return s}
function panCapas(){const d=App.doc;$('pCapas').replaceChildren(...Object.entries(d.capas).map(([k,c])=>h('div',{className:'capa'+(k===App.capa?' on':'')},muestra(c),h('button',{title:'Dibujar en esta capa'+(App.sel.size?' y pasar a ella la selección':''),onclick:()=>{App.capa=k;if(App.sel.size){for(const e of d.ents)if(App.sel.has(e.id))e.la=k;guardarHist()}panCapas()}},c.n),
    h('button',{className:'ic',title:c.off?'Mostrar la capa':'Ocultar la capa','aria-label':(c.off?'Mostrar ':'Ocultar ')+c.n,onclick:()=>{c.off=!c.off;guardarHist()}},c.off?'○':'●'),h('button',{className:'ic',title:c.blq?'Desbloquear la capa':'Bloquear la capa','aria-label':(c.blq?'Desbloquear ':'Bloquear ')+c.n,onclick:()=>{c.blq=!c.blq;guardarHist()}},c.blq?'■':'□'))),
  h('details',{style:'padding:4px 6px'},h('summary',{style:'cursor:pointer;color:var(--sua)'},'Editar «'+d.capas[App.capa].n+'» o crear otra'),h('div',{className:'cu',style:'padding:6px 0'},campo('Nombre',d.capas[App.capa].n,v=>d.capas[App.capa].n=v||'Capa'),
    h('label',{},'Color',h('input',{type:'color',value:d.capas[App.capa].col==='tinta'?'#000000':d.capas[App.capa].col,onchange:e=>{d.capas[App.capa].col=e.target.value==='#000000'?'tinta':e.target.value;guardarHist()}})),
    elige('Línea',d.capas[App.capa].lt,[['cont','Continua'],['oculta','Oculta'],['eje','Eje']],v=>d.capas[App.capa].lt=v),campo('Grosor (mm)',d.capas[App.capa].g,v=>d.capas[App.capa].g=Math.max(.05,v)),
    h('label',{},'Da contorno',h('input',{type:'checkbox',checked:!!d.capas[App.capa].con,title:'Sus líneas cierran regiones para el 3D y el rayado',onchange:e=>{d.capas[App.capa].con=e.target.checked;guardarHist()}})),
    h('button',{className:'bt',onclick:()=>{const k='c'+nuevoId();d.capas[k]={n:'Capa nueva',col:'#1c62c9',lt:'cont',g:.25};App.capa=k;guardarHist()}},'Crear capa'))))}
function panProp(){const es=App.doc.ents.filter(e=>App.sel.has(e.id)),d=$('pProp');$('sProp').hidden=!es.length;if(!es.length)return;
  const pone=(e,f)=>v=>{const a=G.clone(e);App.edita=true;f(v);asocia([[a,e]],new Set())},k=[];
  const NT={L:'Línea',C:'Círculo',A:'Arco',T:'Texto',D:'Cota',H:'Rayado',B:'Bloque',S:'Soldadura'};
  k.push(h('p',{className:'nota'},es.length===1?NT[es[0].t]:`${es.length} objetos`),elige('Capa',es.every(e=>e.la===es[0].la)?es[0].la:'',[...(es.every(e=>e.la===es[0].la)?[]:[['','Varias']]),...Object.entries(App.doc.capas).map(([a,c])=>[a,c.n])],v=>{if(v)es.forEach(e=>e.la=v)}));
  if(es.length===1){const e=es[0];
    if(e.t==='L'){const l=G.dist(...e.p),a=G.nz(G.ang(...e.p))*180/Math.PI;k.push(Vinc.campo('Longitud',e,1),...Vinc.panel(e),campo('Ángulo (°)',a,pone(e,v=>e.p[1]=G.pol(e.p[0],l,v*Math.PI/180))));e.p.forEach((p,i)=>['X','Y'].forEach((n,j)=>k.push(campo(n+(i?' final':' inicial'),p[j],pone(e,v=>p[j]=v)))))}
    if(e.c){if(e.ros&&e.ros.k==='int')k.push(campo('Ø del agujero',e.r*2,pone(e,v=>{if(!(v>0&&v<e.ros.d))return aviso(`Tiene que ser menor que la rosca: menos de ${G.num(e.ros.d)}.`);const r0=e.r;Rosca.agujero(e,v);Rosca.ajusta(App.doc,regs(),[{e,r0}])})));else k.push(Vinc.campo('Diámetro',e,2),Vinc.campo('Radio',e,1),...Vinc.panel(e));['X','Y'].forEach((n,j)=>k.push(campo('Centro '+n,e.c[j],pone(e,v=>e.c[j]=v))))}
    if(e.t==='A'){k.push(campo('Ángulo inicial',e.a0*180/Math.PI,v=>e.a0=G.nz(v*Math.PI/180)),campo('Ángulo final',e.a1*180/Math.PI,v=>e.a1=G.nz(v*Math.PI/180)))}
    if(e.t==='C'&&App.doc.capas[e.la].con&&!(e.ros&&e.ros.k==='ext')){const pr=(l,o,k,re)=>campo(l,o[k]>0?G.num(o[k],3):'',v=>{const n=valor(v);if(n>0)o[k]=n;else delete o[k];if(re)Rosca.ajusta(App.doc,regs(),[{e,r0:e.r}])},{placeholder:k==='prof'&&o===e?'pasante':'toda'});
      k.push(pr('Prof. taladro',e,'prof',true));if(e.ros)k.push(pr('Prof. rosca',e.ros,'prof'));if(e.prof||e.ros)k.push(h('label',{},'Desde abajo',h('input',{type:'checkbox',checked:!!e.abajo,onchange:x=>{e.abajo=x.target.checked;guardarHist()}})))}
    if(e.ros){const r=e.ros,q=Rosca.datos(e,App.doc);k.push(h('p',{className:'nota'},q?'Rosca '+Rosca.nombre(q.d,q.p,q.izq)+(r.k==='int'?` · broca Ø${G.num(Rosca.broca(r.d,r.p))}${r.libre?`, agujero Ø${G.num(e.r*2)}`:''}`:''):'Rosca sin línea de eje'));
      if(r.k==='int')k.push(campo('Métrica M',r.d,pone(e,v=>{if(v>=1&&v<=300){const r0=e.r,x=Rosca.metrica(e,v,Rosca.paso(v));if(x)return aviso(x);Rosca.ajusta(App.doc,regs(),[{e,r0}])}})));
      k.push(campo('Paso',r.p,pone(e,v=>{const d=q?q.d:r.d;if(!Rosca.valida(d,v))return aviso('Ese paso no vale para ese diámetro.');if(r.k!=='int')r.p=v;else{const r0=e.r;Rosca.metrica(e,d,v);Rosca.ajusta(App.doc,regs(),[{e,r0}])}})));
      if(e.t==='L')k.push(campo('Largo de rosca',q?q.len:r.len||0,v=>r.len=Math.max(.1,v)));
      k.push(h('label',{},'A izquierdas',h('input',{type:'checkbox',checked:!!r.izq,onchange:x=>{r.izq=x.target.checked;guardarHist()}})),h('button',{className:'bt',onclick:()=>{delete e.ros;guardarHist()}},'Quitar la rosca'))}
    if(e.t==='T'){k.push(campo('Texto',e.s,v=>e.s=v),campo('Altura',e.h,v=>e.h=Math.max(.1,v)),campo('Giro (°)',(e.rot||0)*180/Math.PI,v=>e.rot=v*Math.PI/180))}
    if(e.t==='S')k.push(...Sold.panel(e));
    if(e.t==='D'){const mv=Medidas.valor(e);if(mv===null)k.push(h('p',{className:'nota'},'Medida: '+G.textoCota({...e,s:''})));else{const c=campo('Medida',mv,()=>{}),i=c.lastChild,n=i.cloneNode();n.value=i.value;n.addEventListener('change',()=>cambiaCota(e.id,n.value));n.addEventListener('keydown',x=>{x.stopPropagation();if(x.key==='Enter')n.blur()});c.replaceChild(n,i);k.push(c)}
      k.push(campo('Texto',e.s||'',v=>e.s=v,{placeholder:'4x <>  H7…',title:'<> se sustituye por la medida'}),campo('Altura (papel)',e.h||3.5,v=>e.h=Math.max(.5,v)))}
    if(e.t==='H'){k.push(campo('Separación',e.g||3,v=>e.g=Math.max(.2,v)),campo('Ángulo (°)',e.an??45,v=>e.an=v));derivadas();const hs=new Map((dv.c&&dv.c.de.get(e.id)||[]).map(x=>[x.id,x]));
      if(hs.size){k.push(h('p',{className:'nota'},'Huecos por los que pasa el corte'));for(const x of hs.values()){const c=App.doc.ents.find(y=>y.id===x.id);k.push(h('label',{style:'grid-template-columns:minmax(0,1fr) 22px'},x.nom+(c&&c.c?` (${G.num(c.c[0])} ; ${G.num(c.c[1])})`:''),h('input',{type:'checkbox',checked:dv.c.si.get(e.id).has(x.id),onchange:z=>{const si=dv.c.si.get(e.id);e.sin=[...hs.keys()].filter(i=>i===x.id?!z.target.checked:!si.has(i));guardarHist()}})))}}}}
  if(es.length===1&&es[0].t==='B'){const e=es[0],b=App.doc.bloques[e.b]||{n:'?'};k.push(campo('Nombre',b.n,v=>{b.n=v||b.n}),campo('Escala',e.k||1,pone(e,v=>{if(v>0)e.k=v})),campo('Giro (°)',(e.rot||0)*180/Math.PI,pone(e,v=>e.rot=G.nz(v*Math.PI/180))));
    ['X','Y'].forEach((n,j)=>k.push(campo('Inserción '+n,e.p[0][j],pone(e,v=>e.p[0][j]=v))));
    k.push(h('label',{},'Da contorno',h('input',{type:'checkbox',checked:!!e.con,title:'Sus líneas cuentan para las vistas, el 3D y el rayado',onchange:x=>{e.con=x.target.checked;guardarHist()}})),
      h('div',{className:'fila'},h('button',{className:'bt',onclick:()=>Cmd.lanza('mover')},'Mover'),h('button',{className:'bt',title:'Pincha el punto por el que quieres sujetar el bloque',onclick:()=>Cmd.lanza('puntobloque')},'Cambiar punto de inserción'),h('button',{className:'bt',title:'Deshace el bloque en líneas sueltas',onclick:()=>Cmd.lanza('descomponer')},'Descomponer')))}
  k.push(h('button',{className:'bt',onclick:borraSel},'Borrar'));d.replaceChildren(...k)}
/* cambia el valor de una cota y mueve la geometría */
function cambiaCota(id,t){const v=valor(String(t).replace(/^[ØøRr]\s*/,''));if(v===null)return aviso('Escribe un número.');let r;try{r=Medidas.cambia(App.doc,id,v)}catch(e){console.error(e);r={error:'No he podido recolocar el dibujo con esa medida.'}}
  if(r.error)return aviso(r.error,8000);App.doc=r.doc;App.reg=null;App.edita=true;guardarHist();if(r.otras.length)aviso('También han cambiado: '+r.otras.slice(0,6).join(' · ')+(r.otras.length>6?'…':''),9000)}
function editaCota(e){const v=Medidas.valor(e);if(v===null)return aviso('En el plano las cotas de ángulo no mueven el dibujo; en un esbozo de la pieza, sí.');document.getElementById('edCota')?.remove();const q=G.prims(e,esc()).find(x=>x.k==='t');if(!q)return;const s=aP(q.p);let ya=false;
  const c=h('input',{id:'edCota',value:String(+v.toFixed(4)).replace('.',','),inputMode:'decimal',style:`position:absolute;z-index:5;width:104px;min-height:36px;padding:4px 8px;font-size:16px;text-align:center;border:2px solid var(--az);border-radius:4px;background:var(--bg);color:var(--ink);left:${Math.max(4,Math.min(W-108,s[0]-52))}px;top:${Math.max(4,Math.min(H-40,s[1]-26))}px`,onkeydown:x=>{x.stopPropagation();if(x.key==='Enter'){ya=true;const t=c.value;c.remove();cambiaCota(e.id,t)}else if(x.key==='Escape'){ya=true;c.remove()}},onblur:()=>{if(!ya)c.remove()}});c.setAttribute('aria-label','Medida nueva');$('w2').append(c);c.focus();c.select()}
function borraSel(){if(!App.sel.size)return;App.doc.ents=App.doc.ents.filter(e=>!App.sel.has(e.id));App.sel.clear();guardarHist()}
function panHoja(){const s=App.doc.hoja,c=s.caj;$('pHoja').replaceChildren(h('label',{},'Ver hoja',h('input',{type:'checkbox',checked:s.ver,onchange:e=>{s.ver=e.target.checked;guardarHist()}})),elige('Formato',s.fmt,Object.keys(FMT).map(k=>[k,k==='A4'?'A4 vertical':k==='A4H'?'A4 horizontal':k]),v=>s.fmt=v),
  elige('Escala',s.esc,[...new Set([10,5,2,1,.5,.2,.1,.05,.02,.01,s.esc])].map(v=>[v,v>=1?v+':1':'1:'+G.num(1/v)]),v=>{const k0=1/s.esc,k1=1/+v,[w,al]=FMT[s.fmt];s.x+=w*(k0-k1)/2;s.y+=al*(k0-k1)/2;s.esc=+v}),
  campo('Título',c.titulo,v=>c.titulo=v),campo('Plano n.º',c.num,v=>c.num=v),campo('Material',c.material,v=>c.material=v),campo('Dibujado',c.autor,v=>c.autor=v),campo('Fecha',c.fecha,v=>c.fecha=v),campo('Tolerancias',c.tol,v=>c.tol=v),campo('Altura cotas',App.doc.cotaH,v=>{App.doc.cotaH=Math.max(.5,v);App.doc.ents.forEach(e=>{if(e.t==='D')e.h=App.doc.cotaH})}),
  h('div',{className:'fila'},h('button',{className:'bt',onclick:()=>{const b=G.caja(App.doc.ents.flatMap(e=>{const q=G.bbox(e);return[[q[0],q[1]],[q[2],q[3]]]}));if(!isFinite(b[0]))return;const[w,al]=FMT[s.fmt],k=esc();s.x=(b[0]+b[2])/2-(w+10)*k/2;s.y=(b[1]+b[3])/2-(al+36)*k/2;s.ver=true;guardarHist();encuadra()}},'Centrar la hoja en el dibujo')))}
function panCorte(){const d=App.doc,M=Corte.marcos(),k=[];if(!M){$('pCorte').replaceChildren(h('p',{className:'nota'},'Hacen falta al menos dos vistas alineadas.'));return}
  for(const v of S.ROL){if(!M[v])continue;const c=(d.cortes||{})[v]||{tipo:'no'},pon=x=>{d.cortes={...(d.cortes||{}),[v]:{...c,...x}};guardarHist()},cor=c.tipo==='total'||c.tipo==='medio',oc=c.oc===undefined?c.tipo==='no':c.oc;
    k.push(h('div',{className:'op'},h('div',{className:'cab'},h('span',{},h('strong',{style:'font-weight:600'},S.NOM[v])),h('label',{style:'display:flex;gap:6px;color:var(--sua)'},'Ocultas',h('input',{type:'checkbox',checked:oc,onchange:e=>pon({oc:e.target.checked})}))),
      elige('',c.tipo,Corte.TIPOS,x=>{if(x==='queb'&&!c.pts){setTimeout(()=>{panCorte();mem.cor=v;Cmd.lanza('quebrado')});return}d.cortes={...(d.cortes||{}),[v]:{...c,tipo:x,oc:undefined}}}),
      c.tipo==='queb'?h('div',{className:'cu',style:'padding:0'},h('p',{className:'nota'},(n=>n?`${n.length===1?'Un plano':n.length+' planos'}, con la línea marcada en ${{planta:'la planta',alzado:'el alzado',perfil:'el perfil'}[c.vq]}.`:'La línea ya no cuadra con las vistas.')(Corte.tramos(M,v,c))),h('button',{className:'bt',onclick:()=>{mem.cor=v;Cmd.lanza('quebrado')}},'Dibujar otra línea')):null,
      cor?(()=>{const p=Corte.plano(M,v,c),i=M[v].W.findIndex(x=>x),o=S.ROL.find(r=>Corte.sirve(M,v,r)&&r===c.v)||S.ROL.find(r=>Corte.sirve(M,v,r));
        return h('div',{className:'cu',style:'padding:0'},campo({alzado:'Fondo del plano',planta:'Altura del plano',perfil:'Posición en X'}[v],p.pos,x=>{if(!o)return;const g=M[o],P=[...p.P];P[i]=Math.max(0,Math.min(M.dim[i],x));const a=g.U.findIndex(y=>y),b=g.V.findIndex(y=>y);d.cortes={...d.cortes,[v]:{...c,v:o,p:[g.b[0]+(P[a]-g.O[a])*g.U[a],g.b[1]+(P[b]-g.O[b])*g.V[b]]}}}),
          c.tipo==='medio'?elige('Mitad rayada',c.lado||'der',[['der','Derecha'],['izq','Izquierda'],['arr','Arriba'],['aba','Abajo']],x=>{d.cortes={...d.cortes,[v]:{...c,lado:x}}}):null,h('button',{className:'bt',onclick:()=>{mem.cor=v;Cmd.lanza('corte')}},'Señalar en el plano'))})():null))}
  for(const a of App.proy&&App.proy.avisos||[])k.push(h('p',{className:'nota err'},a));$('pCorte').replaceChildren(...k)}
function paneles(){if(!App.doc.capas[App.capa])App.capa='cont';panCapas();panProp();panHoja();panCorte();panBloques();Esb.barra();Esb.pinta3()}
