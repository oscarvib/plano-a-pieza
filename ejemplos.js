/* Piezas de ejemplo, dibujadas con las mismas entidades que usa el editor */
const EJ={};
{
const {L,C}=G;
const rect=(x,y,w,h,la)=>[L([x,y],[x+w,y],la),L([x+w,y],[x+w,y+h],la),L([x+w,y+h],[x,y+h],la),L([x,y+h],[x,y],la)];
const poli=(p,la)=>p.map((a,i)=>L(a,p[(i+1)%p.length],la));
const cota=(k,...p)=>({t:'D',k,p,la:'cota'});
const K='cont',O='oculta',X='eje';
EJ.soporte=()=>{ // placa 120x80x12, cubo Ø50 hasta 45, taladro Ø30, 4xØ10; alzado arriba, planta debajo, perfil a la derecha
  const y0=110,xp=170,e=[];
  e.push(...rect(0,0,120,80,K),C([60,40],25,K),C([60,40],15,K));
  for(const x of[15,105])for(const y of[15,65]){e.push(C([x,y],5,K),L([x-8,y],[x+8,y],X),L([x,y-8],[x,y+8],X))}
  e.push(L([28,40],[92,40],X),L([60,8],[60,72],X));
  e.push(...poli([[0,y0],[120,y0],[120,y0+12],[85,y0+12],[85,y0+45],[35,y0+45],[35,y0+12],[0,y0+12]],K));
  for(const x of[45,75])e.push(L([x,y0],[x,y0+45],O));
  for(const x of[10,20,100,110])e.push(L([x,y0],[x,y0+12],O));
  e.push(L([60,y0-4],[60,y0+50],X),L([15,y0-4],[15,y0+16],X),L([105,y0-4],[105,y0+16],X));
  e.push(...poli([[xp,y0],[xp+80,y0],[xp+80,y0+12],[xp+65,y0+12],[xp+65,y0+45],[xp+15,y0+45],[xp+15,y0+12],[xp,y0+12]],K));
  for(const x of[25,55])e.push(L([xp+x,y0],[xp+x,y0+45],O));
  for(const x of[10,20,60,70])e.push(L([xp+x,y0],[xp+x,y0+12],O));
  e.push(L([xp+40,y0-4],[xp+40,y0+50],X),L([xp+15,y0-4],[xp+15,y0+16],X),L([xp+65,y0-4],[xp+65,y0+16],X));
  e.push(cota('h',[0,0],[120,0],[60,-22]),cota('h',[15,15],[105,15],[60,-12]),cota('v',[0,0],[0,80],[-22,40]),cota('v',[15,15],[15,65],[-12,40]),
    cota('v',[0,y0],[0,y0+12],[-12,y0+18]),cota('v',[xp+80,y0],[xp+65,y0+45],[xp+94,y0+22]),cota('h',[35,y0+45],[85,y0+45],[60,y0+58]),
    cota('dia',[60,40],[75,40],[60+48,40+52]),{...cota('dia',[105,15],[110,15],[132,-6]),s:'4x <>'});
  e[e.length-3].s='Ø<>';
  return{ents:e,hoja:{fmt:'A3',esc:1,x:-55,y:-85,ver:true,caj:{titulo:'Soporte con cubo',material:'S275JR',num:'001',autor:'',fecha:'',tol:'ISO 2768-m'}},ops:[],modo:'vistas'};
};
EJ.eje=()=>{ // Ø30x40, Ø45x60, Ø30x50, Ø20x30 ; chavetero y taladro
  const y=0,e=[],t=[[0,15],[40,15],[40,22.5],[100,22.5],[100,15],[150,15],[150,10],[180,10]];
  e.push(...poli([...t.map(p=>[p[0],y+p[1]]),...[...t].reverse().map(p=>[p[0],y-p[1]])],K));
  for(const[x,r]of[[40,15],[100,15],[150,10]])e.push(L([x,y-r],[x,y+r],K));
  e.push(L([-8,y],[188,y],X));
  e.push(L([110,y+4],[138,y+4],K),L([110,y-4],[138,y-4],K),G.A([110,y],4,Math.PI/2,Math.PI*1.5,K),G.A([138,y],4,-Math.PI/2,Math.PI/2,K));
  e.push(cota('h',[0,-15],[40,-22.5],[20,-36]),cota('h',[40,-22.5],[100,-22.5],[70,-36]),cota('h',[100,-22.5],[150,-15],[125,-36]),cota('h',[150,-15],[180,-10],[165,-36]),cota('h',[0,-15],[180,-10],[90,-48]));
  for(const[x,r,q]of[[0,15,-14],[180,10,194]])e.push({...cota('v',[x,-r],[x,r],[q,0]),s:'Ø<>'});
  e.push({...cota('v',[70,-22.5],[70,22.5],[70,0]),s:'Ø<>'},cota('h',[106,0],[142,0],[124,32]));
  return{ents:e,hoja:{fmt:'A4H',esc:1,x:-58,y:-105,ver:true,caj:{titulo:'Eje escalonado',material:'C45',num:'002',autor:'',fecha:'',tol:'ISO 2768-m'}},modo:'manual',
    ops:[{id:'o1',nom:'Revolución 360°',modo:'union',eje:[[-8,0],[188,0]],sem:[[20,0],[70,0],[105,0],[165,0],[124,0]],grados:360},{id:'o2',nom:'Chavetero',modo:'resta',sem:[[124,0]],w0:11,w1:20}]};
};
EJ.tornillo=()=>{ // tornillo M16 con cabeza hexagonal 24 y placa con rosca M16 y cuatro M6
  const e=[];for(let i=0;i<6;i++)e.push(L(G.pol([0,0],24/Math.sqrt(3),i*Math.PI/3),G.pol([0,0],24/Math.sqrt(3),(i+1)*Math.PI/3),K));
  e.push({...C([0,0],8,K),ros:{k:'ext',p:2}},L([-17,0],[17,0],X),L([0,-17],[0,17],X));
  e.push(...rect(45,-30,60,60,K),{...C([75,0],7,K),ros:{k:'int',d:16,p:2}},L([64,0],[86,0],X),L([75,-11],[75,11],X));
  for(const x of[55,95])for(const y of[-20,20])e.push({...C([x,y],2.5,K),ros:{k:'int',d:6,p:1}},L([x-6,y],[x+6,y],X),L([x,y-6],[x,y+6],X));
  e.push({...cota('dia',[0,0],[8,0],[20,26]),s:'M16'},{...cota('dia',[75,0],[83,0],[112,12]),s:'M16'},{...cota('dia',[95,20],[98,20],[112,38]),s:'4x M6'},cota('h',[45,-30],[105,-30],[75,-52]),cota('h',[55,-20],[95,-20],[75,-42]),cota('v',[45,-30],[45,30],[32,0]));
  return{ents:e,hoja:{fmt:'A4H',esc:1,x:-85,y:-110,ver:true,caj:{titulo:'Tornillo y placa roscada',material:'8.8',num:'004',autor:'',fecha:'',tol:'ISO 2768-m'}},modo:'manual',
    ops:[{id:'o1',nom:'Cabeza',modo:'union',sem:[[10,1],[1,1]],w0:0,w1:10},{id:'o2',nom:'Caña',modo:'union',sem:[[1,1]],w0:10,w1:50},{id:'o3',nom:'Placa',modo:'union',sem:[[60,1]],w0:0,w1:15}]};
};
EJ.brida=()=>{ // chapa Ø160, Ø60 central, 6xØ14 en Ø120, e=20
  const e=[C([0,0],80,K),C([0,0],30,K),C([0,0],60,X),L([-88,0],[88,0],X),L([0,-88],[0,88],X)];
  for(let i=0;i<6;i++)e.push(C(G.pol([0,0],60,i*Math.PI/3+Math.PI/6),7,K));
  e.push(cota('dia',[0,0],[80,0],[82,72]),cota('dia',[0,0],[30,0],[-14,10]),{...cota('dia',G.pol([0,0],60,Math.PI/6),G.add(G.pol([0,0],60,Math.PI/6),[7,0]),[98,40]),s:'6x <>'},cota('dia',[0,0],[60,0],[-66,-72]));
  return{ents:e,hoja:{fmt:'A3',esc:1,x:-150,y:-165,ver:true,caj:{titulo:'Brida de 6 taladros',material:'S275JR',num:'003',autor:'',fecha:'',tol:'ISO 2768-m'}},modo:'manual',ops:[{id:'o1',nom:'Extrusión 20',modo:'union',sem:[[45,0]],w0:0,w1:20}]};
};
}
if(typeof module!=='undefined')module.exports=EJ;
