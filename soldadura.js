/* Soldadura según UNE-EN ISO 2553, sistema A. Dos objetos de tipo 'S':
   k:'sim' símbolo: p=[punta, codo, …más puntas], lado 'f' flecha | 'o' otro | 'a' los dos, x e y (datos de cada lado), al (todo alrededor), ob (en obra), pr (proceso)
     datos de un lado: s tipo, m 'a'|'z'|'s', v medida, ac acabado, n×l(e) tramos
   k:'cor' cordón en sección: p=[esquina, un pie, otro pie] */
const Sold={};
{
/* tipo: nombre, ancho y trazos en unidades de altura de texto, apoyado en y=0 y hacia arriba */
const TIP={ang:['En ángulo',1.05],i:['A tope, bordes rectos',.45],v:['A tope en V',1.15],mv:['A tope en media V',.75],y:['A tope en Y',1.15],my:['A tope en media Y',.75],u:['A tope en U',1],j:['A tope en J',.7],tap:['De tapón o en ranura',1.1],pun:['Por puntos',1],cos:['De costura',1.3],rec:['Recargue',1.4],res:['Cordón de respaldo',1]};
const FORMA={ang:[[[0,1],[0,0],[1.05,0],[0,1]]],i:[[[0,0],[0,1]],[[.45,0],[.45,1]]],v:[[[0,1],[.575,0],[1.15,1]]],mv:[[[0,1],[0,0]],[[0,0],[.75,1]]],y:[[[0,1],[.575,.45],[1.15,1]],[[.575,.45],[.575,0]]],my:[[[0,1],[0,0]],[[0,.45],[.75,1]]],
  u:[[[.5,0],[.5,.4]],{c:[.5,.9],r:.5,a0:Math.PI,a1:2*Math.PI}],j:[[[0,0],[0,1]],{c:[0,.95],r:.6,a0:1.5*Math.PI,a1:2*Math.PI}],tap:[[[0,0],[0,.8],[1.1,.8],[1.1,0]]],pun:[{c:[.5,.5],r:.5,a0:0,a1:2*Math.PI}],cos:[{c:[.65,.5],r:.5,a0:0,a1:2*Math.PI},[[0,.62],[1.3,.62]],[[0,.38],[1.3,.38]]],rec:[{c:[.35,0],r:.35,a0:0,a1:Math.PI},{c:[1.05,0],r:.35,a0:0,a1:Math.PI}],res:[{c:[.5,0],r:.5,a0:0,a1:Math.PI}]};
const ACA={'':'Sin indicar',pla:'Plano',con:'Convexo',cav:'Cóncavo'},PRO=[['','Sin indicar'],['111','111 · Electrodo revestido'],['135','135 · MAG, hilo macizo'],['136','136 · MAG, hilo tubular'],['138','138 · MAG, tubular metálico'],['131','131 · MIG'],['141','141 · TIG'],['121','121 · Arco sumergido'],['21','21 · Puntos por resistencia'],['311','311 · Oxiacetilénica']];
const N=v=>G.num(v),med=x=>x.v>0?(x.s==='ang'?x.m||'a':['pun','tap','cos'].includes(x.s)?'':'s')+N(x.v):'',lar=x=>x.l>0?(x.n>1?x.n+'×':'')+N(x.l)+(x.n>1&&x.e>0?` (${N(x.e)})`:''):x.n>1?x.n+(x.e>0?` (${N(x.e)})`:''):'';
const otro=e=>e.lado==='a'?e.y||e.x:e.x,igual=e=>e.lado==='a'&&!e.y;
Sold.prims=(e,esc=1)=>{const h=(e.h||3.5)*esc,o=[];
  if(e.k==='cor'){const[a,b,c]=e.p;return[{k:'f',pts:[a,b,c]},{k:'l',pts:[a,b,c,a]}]}
  const E=e.p[1],tips=[e.p[0],...e.p.slice(2)],g=E[0]>=e.p[0][0]?1:-1,lin=(...p)=>o.push({k:'l',pts:p}),txt=(x,y,s,al='l')=>o.push({k:'t',p:[x,y],s,h,rot:0,al}),an=s=>[...s].reduce((w,c)=>w+(' ,./il'.includes(c)?.28:'()-'.includes(c)?.34:/[A-Z]/.test(c)?.7:.57),0)*h*1.35;
  for(const t of tips){if(G.dist(t,E)<1e-6)continue;const u=G.uni(G.sub(t,E)),n=[-u[1],u[0]],f=2.6*esc,q=G.add(t,u,-f);lin(E,G.add(t,u,-f*.8));o.push({k:'f',pts:[t,G.add(q,n,f*.17),G.add(q,n,-f*.17)]})}
  const arr=e.lado!=='o'?e.x:null,aba=e.lado!=='f'?otro(e):null,l=[arr,aba].filter(Boolean),wi=Math.max(...l.map(x=>an(med(x)))),ws=Math.max(...l.map(x=>TIP[x.s][1]*h*1.15)),wd=Math.max(...l.map(x=>an(lar(x))));
  const pad=h*(e.al||e.ob?1:.7),L=pad+(wi?wi+h*.3:0)+ws+(wd?wd+h*.5:0)+h*.7,x0=g>0?E[0]:E[0]-L,y=E[1],xi=x0+(g>0?pad:h*.7);lin([x0,y],[x0+L,y]);
  const disc=!igual(e),d=h*.42;if(disc){const t=1.6*esc,s=1*esc;for(let x=x0;x<x0+L-1e-9;x+=t+s)lin([x,y-d],[Math.min(x+t,x0+L),y-d])}
  const pone=(x,b,sg)=>{const K=h*1.15,xs=xi+(wi?wi+h*.3:0)+(ws-TIP[x.s][1]*K)/2,P=q=>[xs+q[0]*K,b+sg*q[1]*K],arc=q=>o.push({k:'a',c:P(q.c),r:q.r*K,a0:sg>0?q.a0:2*Math.PI-q.a1,a1:sg>0?q.a1:2*Math.PI-q.a0});for(const q of FORMA[x.s])Array.isArray(q)?lin(...q.map(P)):arc(q);
    const w=TIP[x.s][1];if(x.ac){if(x.s==='ang'){const c=[.525,.5],u=G.uni([1.05,-1]),n=[-u[1],u[0]].map(v=>v),q=(a,z)=>[c[0]+u[0]*a+n[0]*z,c[1]+u[1]*a+n[1]*z];if(x.ac==='pla')lin(P(q(-.38,.2)),P(q(.38,.2)));else{const cv=x.ac==='con',p=[];for(let i=0;i<=8;i++){const t=-1+i/4;p.push(P(q(.38*t,cv?.36-.2*t*t:.16+.2*t*t)))}lin(...p)}}
      else{const p=[];for(let i=0;i<=8;i++){const t=-1+i/4;p.push(P([w/2+.42*t,x.ac==='pla'?1.18:x.ac==='con'?1.38-.2*t*t:1.14+.2*t*t]))}x.ac==='pla'?lin(p[0],p[8]):lin(...p)}}
    const yt=sg>0?b+h*.38:b-h*1.36,m=med(x),t=lar(x);if(m)txt(xi+wi-an(m),yt,m);if(t)txt(xi+(wi?wi+h*.3:0)+ws+h*.35,yt,t)};
  if(arr)pone(arr,y,1);if(aba)pone(aba,disc?y-d:y,-1);
  if(e.al)o.push({k:'a',c:E,r:h*.38,a0:0,a1:2*Math.PI});
  if(e.ob){const t=[E[0],y+h*2.1];lin(E,t);o.push({k:'f',pts:[t,[E[0]+g*h*.95,y+h*1.75],[E[0],y+h*1.4]]})}
  if(e.pr){const x=g>0?x0+L:x0,q=h*.75;lin([x+g*q,y+q],[x,y],[x+g*q,y-q]);txt(g>0?x+q*1.15:x-q*1.15-an(e.pr),y-h*.35,e.pr)}
  return o};
/* lo mismo, en palabras: para comprobar que el símbolo dice lo que se quiere */
const frase=x=>{let s=TIP[x.s][0].toLowerCase();if(x.v>0)s+=x.s==='ang'?(x.m==='z'?`, lado ${N(x.v)} mm`:`, garganta ${N(x.v)} mm`):`, ${x.s==='pun'||x.s==='tap'||x.s==='cos'?'medida':'penetración'} ${N(x.v)} mm`;s+=x.l>0?x.n>1?`, ${x.n} tramos de ${N(x.l)} mm${x.e>0?` con ${N(x.e)} mm entre ellos`:''}`:`, ${N(x.l)} mm de largo`:x.n>1?`, ${x.n} puntos o tramos${x.e>0?` cada ${N(x.e)} mm`:''}`:x.s==='pun'||x.s==='tap'?'':', en toda la unión';if(x.ac)s+=`, acabado ${ACA[x.ac].toLowerCase()}`;return s};
Sold.frase=e=>(e.lado==='f'?'En el lado de la flecha: '+frase(e.x):e.lado==='o'?'En el lado contrario a la flecha: '+frase(e.x):e.y?`En el lado de la flecha: ${frase(e.x)}. En el otro: ${frase(e.y)}`:'En los dos lados: '+frase(e.x))+(e.al?'. Todo alrededor':'')+(e.ob?'. Se hace en obra':'')+'.';
/* ---- órdenes ---- */
const nuevo=()=>JSON.parse(JSON.stringify(mem.sol||{lado:'f',x:{s:'ang',m:'a',v:5}}));
const LET={A:'ang',V:'v',M:'mv',I:'i'};
ORD.soldadura={n:'Símbolo de soldadura',a:'sol',i:'M3 20L8 12H21M12 12V6L18 12M3 20L4 16M3 20L7 18.5',*f(){const c=nuevo(),d0=Object.keys(LET).find(k=>LET[k]===c.x.s)||'O';
  const v=yield{q:'Tipo de soldadura',ops:{A:'En ángulo',V:'En V',M:'Media V',I:'Bordes rectos',...(d0==='O'?{O:TIP[c.x.s][0]}:{})},def:d0};const s=LET[v.o]||c.x.s;if(s!==c.x.s){delete c.x.v;delete c.x.ac;delete c.y;c.x.s=s}
  const z=(yield{q:s==='ang'?(c.x.m==='z'?'Lado del cordón (z)':'Garganta del cordón (a)'):'Penetración',num:true,def:c.x.v||(s==='ang'?5:'completa')}).n;if(z>0)c.x.v=z;else delete c.x.v;
  const p=(yield{q:'Punta de la flecha: pincha la unión',pt:true}).p;if(!p)return;const ob=q=>({t:'S',k:'sim',p:[p,q],la:cotaCap(),...c}),q=(yield{q:'Dónde va el símbolo',pt:true,base:p,prev:q=>[ob(q)]}).p;if(!q)return;const e=ob(q);mete(e);guardaMem(e);App.elegir=[e.id];if(innerWidth>1000)$('panel').hidden=false}};
/* lo que sale de marcar un cateto: lleva los clics a la chapa y busca el rincón y el lado sin material */
const chapas=()=>sueltas().filter(e=>e.t==='L'&&(App.doc.capas[e.la]||{}).con&&G.dist(...e.p)>1e-3),cruz=(u,v)=>Math.abs(u[0]*v[1]-u[1]*v[0]),dirL=l=>G.uni(G.sub(l.p[1],l.p[0]));
const recto=(a,b,escrito)=>{const d=G.dist(a,b);if(d<1e-6)return[a,b];const u=G.uni(G.sub(b,a)),t=8/App.v.z;let m=null;for(const l of chapas()){if(cruz(dirL(l),u)>.26)continue;const p=G.cerca(l,a),q=G.cerca(l,b),x=G.dist(p,a),y=G.dist(q,b);
    if(escrito){if(x<1e-3){const w=dirL(l),s=w[0]*u[0]+w[1]*u[1]<0?-d:d;return[a,G.add(a,w,s)]}continue}
    if(x<t&&y<t&&G.dist(p,q)>1e-3&&(!m||x+y<m.s))m={s:x+y,r:[p,q]}}
  return m?m.r:[a,b]};
const salidas=(a,b)=>{const u=G.uni(G.sub(b,a)),z=G.dist(a,b),o=[];for(const[p,q]of[[a,b],[b,a]])for(const l of chapas()){const w=dirL(l);if(cruz(w,u)<.17||G.dist(G.cerca(l,p),p)>.02)continue;for(const[k,s]of[[0,-1],[1,1]])if(G.dist(l.p[k],p)>Math.min(z,1)*.5){const r=G.add(p,w,s*z);if(!o.some(x=>G.dist(x[0],p)<.02&&G.dist(x[2],r)<.02))o.push([p,q,r])}}
  const R=regs(),f=o.filter(t=>!G.caraEn(R,[0,1].map(i=>(t[0][i]+t[1][i]+t[2][i])/3)));if(f.length)return f;if(o.length)return o;
  const n=[-u[1],u[0]];return[[a,b,G.add(a,n,z)],[a,b,G.add(a,n,-z)],[b,a,G.add(b,n,z)],[b,a,G.add(b,n,-z)]]};
const garg=p=>G.dist(p[0],[(p[1][0]+p[2][0])/2,(p[1][1]+p[2][1])/2]);
const cordon=p=>({t:'S',k:'cor',a:garg(p),p:p.map(q=>[...q]),la:App.doc.capas.cont?'cont':App.capa});
ORD.cordon={n:'Cordón en sección',a:'cds',i:'M4 3V20H21M4 20H13L4 11ZM6 15V18M8 17V18',*f(){
  for(;;){const a=(yield{q:'Primer punto del cateto (el rincón o la punta)',pt:true,fin:'Terminar'}).p;if(!a)return;
    const ve=q=>{const c=recto(a,q);if(G.dist(...c)<1e-3)return[];const s=salidas(...c);return s.length===1?[cordon(s[0])]:[G.L(c[0],c[1])]};
    const v=yield{q:'Segundo punto del cateto, o su medida',pt:true,base:a,prev:ve};if(!v.p)return;const c=recto(a,v.p,!('ig'in v));if(G.dist(...c)<1e-3){aviso('Los dos puntos son el mismo.');continue}
    const s=salidas(...c);let t=s[0];if(s.length>1){const el=q=>s.map(x=>[G.dist([0,1].map(i=>(x[0][i]+x[1][i]+x[2][i])/3),q),x]).sort((x,y)=>x[0]-y[0])[0][1],w=(yield{q:'¿Hacia qué lado va el cordón?',pt:true,prev:q=>[cordon(el(q))]}).p;if(!w)return;t=el(w)}
    const e=cordon(t);mete(e);if(!mem.sol)mem.sol=nuevo();if(mem.sol.x.s==='ang')mem.sol.x.v=+(mem.sol.x.m==='z'?G.dist(t[0],t[1]):e.a).toFixed(1);guardarHist()}}};
INT.solflecha={n:'Soldadura',*f(){const e=App.doc.ents.find(x=>x.id===mem.solid);if(!e)return;const p=(yield{q:'Punta de la otra flecha',pt:true,base:e.p[1],prev:q=>[{...e,p:[...e.p,q]}]}).p;if(p)e.p.push(p);App.elegir=[e.id]}};
{const v=Object.entries(ORD),s=['soldadura','cordon'];for(const[k]of v)delete ORD[k];for(const[k,o]of v){if(s.includes(k))continue;ORD[k]=o;if(k==='valor')for(const x of s)ORD[x]=v.find(q=>q[0]===x)[1]}} // en la barra, junto a las cotas
for(const k of['soldadura','cordon']){ALIAS[k]=k;ALIAS[ORD[k].a]=k}ALIAS['cordón']='cordon';
const guardaMem=e=>{const{lado,x,y,al,ob,pr}=e;mem.sol=JSON.parse(JSON.stringify({lado,x,y,al,ob,pr}))};
/* ---- panel ---- */
Sold.panel=e=>{const k=[];if(e.k==='cor'){const z=G.dist(e.p[0],e.p[1]),f=k=>{e.a*=k;for(const i of[1,2])e.p[i]=G.add(e.p[0],G.sub(e.p[i],e.p[0]),k)};k.push(campo('Cateto (z)',z,v=>{if(v>0)f(v/z)}),campo('Garganta (a)',e.a,v=>{if(v>0)f(v/e.a)}));return k}
  const ya=f=>v=>{f(v);guardaMem(e)},chk=(l,o,q)=>h('label',{},l,h('input',{type:'checkbox',checked:!!o[q],onchange:x=>{if(x.target.checked)o[q]=true;else delete o[q];guardaMem(e);guardarHist()}})),opc=(l,o,q,ph)=>campo(l,o[q]>0?N(o[q]):'',ya(v=>{const n=typeof v==='number'?v:valor(v);if(n>0)o[q]=q==='n'?Math.round(n):n;else delete o[q]}),{placeholder:ph});
  const datos=x=>{const a=[elige('Tipo',x.s,Object.entries(TIP).map(([i,t])=>[i,t[0]]),ya(v=>{x.s=v;if(v!=='ang'&&x.m)delete x.m;if(v==='ang')x.m=x.m||'a'}))];if(x.s==='ang')a.push(elige('Se mide por',x.m||'a',[['a','Garganta (a)'],['z','Lado (z)']],ya(v=>{if(x.v>0&&v!==(x.m||'a'))x.v=+(v==='z'?x.v*Math.SQRT2:x.v/Math.SQRT2).toFixed(1);x.m=v})));
    a.push(opc(x.s==='ang'?(x.m==='z'?'Lado (mm)':'Garganta (mm)'):'Medida (mm)',x,'v',x.s==='ang'?'sin indicar':'completa'),elige('Acabado',x.ac||'',Object.entries(ACA),ya(v=>{if(v)x.ac=v;else delete x.ac})),opc('Nº de tramos',x,'n','uno'),opc('Largo (mm)',x,'l','toda la unión'),...(x.n>1?[opc('Separación (mm)',x,'e','sin indicar')]:[]));return a};
  k.push(h('p',{className:'nota'},Sold.frase(e)),elige('Lado',e.lado,[['f','El de la flecha'],['o','El contrario'],['a','Los dos']],ya(v=>{e.lado=v;if(v!=='a')delete e.y})),...datos(e.x));
  if(e.lado==='a'){k.push(h('label',{},'Iguales',h('input',{type:'checkbox',checked:!e.y,onchange:x=>{if(x.target.checked)delete e.y;else e.y=JSON.parse(JSON.stringify(e.x));guardaMem(e);guardarHist()}})));if(e.y)k.push(h('strong',{style:'font-weight:600'},'Lado contrario'),...datos(e.y))}
  k.push(chk('Todo alrededor',e,'al'),chk('En obra',e,'ob'),elige('Proceso',PRO.some(p=>p[0]===(e.pr||''))?e.pr||'':'*',[...PRO,...(PRO.some(p=>p[0]===(e.pr||''))?[]:[['*','Otro']])],ya(v=>{if(v==='*')return;if(v)e.pr=v;else delete e.pr})),campo('Texto de la cola',e.pr||'',ya(v=>{const s=String(v).trim();if(s)e.pr=s;else delete e.pr}),{placeholder:'135 / ISO 5817-C'}),campo('Altura (papel)',e.h||3.5,v=>e.h=Math.max(.5,v)),
    h('div',{className:'fila'},h('button',{className:'bt',onclick:()=>{mem.solid=e.id;Cmd.lanza('solflecha')}},'Añadir flecha'),...(e.p.length>2?[h('button',{className:'bt',onclick:()=>{e.p.pop();guardarHist()}},'Quitar flecha')]:[])));
  return k};
}
