/* Montaje de la interfaz y arranque */
{
const svg=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',d);s.append(p);return s};
$('tools').append(...Object.entries(ORD).map(([k,o])=>o?h('button',{title:`${o.n} (${o.a.toUpperCase()})`,'aria-label':o.n,'data-o':k,onclick:()=>{Cmd.lanza(k);if(matchMedia('(pointer:fine)').matches)$('cmd').focus({preventScroll:true})}},svg(o.i)):h('i')));
const cierraMenus=()=>document.querySelectorAll('header details[open]').forEach(d=>d.open=false);
$('mArchivo').append(...[...Fich.menu,['Teclas y órdenes (F1)',()=>$('ayuda').showModal()]].map(([t,f])=>h('button',{onclick:()=>{cierraMenus();f()}},t)));
$('mEjemplos').append(...[['soporte','Soporte con cubo (tres vistas)'],['eje','Eje escalonado (revolución)'],['brida','Brida de 6 taladros (extrusión)'],['tornillo','Tornillo y placa con roscas']].map(([k,t])=>h('button',{onclick:()=>{cierraMenus();cargar(EJ[k]());V3.dir='iso'}},t)));
addEventListener('pointerdown',e=>{if(!e.target.closest('header details'))cierraMenus()},true);
$('fich').onchange=e=>{const f=e.target.files[0];if(f)Fich.abre(f);e.target.value=''};
$('fichB').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)Bloq.carga(f)};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)Fich.abre(f)});
$('bDes').onclick=deshacer;$('bReh').onclick=rehacer;$('bEnc').onclick=()=>{App.doc.edit?Esb.encuadra():encuadra();V3.vista(V3.dir||'iso')};$('bPanel').onclick=()=>{$('panel').hidden=!$('panel').hidden};
$('bCerrar').onclick=()=>$('ayuda').close();
$('tAyuda').append(...[['25','Distancia hacia donde apunta el cursor'],['40;15','Desplazamiento X;Y desde el punto anterior (también 40,15)'],['30<45','Distancia y ángulo'],['#40;15','Coordenada absoluta'],['Intro, espacio o botón derecho','Aceptar; sin orden, repite la última'],['Doble clic en una cota','Cambiar su medida y mover el dibujo'],['Mayús (pulsar y soltar)','Fijar la línea de proyección para enganchar otro punto; otra vez, soltarla'],['Esc','Cancelar'],['Supr','Borrar la selección'],['F3 / F8 / F9','Referencias / ortogonal / rejilla'],['F4','Pararse en medidas y cotas que ya existen'],['Rueda','Zoom al cursor; pulsada, encuadre'],['Ventana hacia la izquierda','Elige también lo que solo toca'],['X;Y;Z','Punto de la pieza, cuando una orden lo pide en el 3D'],['En el 3D','Arrastra para girar sobre el punto pinchado; Mayús o botón derecho desplaza'],...Object.values(ORD).filter(Boolean).map(o=>[o.a.toUpperCase(),o.n])].map(([a,b])=>h('tr',{},h('td',{},a),h('td',{},b))));
const est=[['ref','Referencias','F3'],['orto','Ortogonal','F8'],['rej','Rejilla','F9'],['igu','Igualar','F4']];
const conm=k=>{App[k]=!App[k];document.querySelector(`#est [data-k=${k}]`).setAttribute('aria-pressed',App[k]);pinta()};
$('est').append(h('span',{id:'xy'}),...est.map(([k,t,f])=>h('button',{'data-k':k,'aria-pressed':String(App[k]),title:f,onclick:()=>conm(k)},t)));
$('cmd').addEventListener('keydown',e=>{if(e.key==='Enter'||(e.key===' '&&!(Cmd.r&&Cmd.r.txt))){e.preventDefault();const t=e.target.value;e.target.value='';Cmd.intro(t)}});
let solo=false;addEventListener('keydown',e=>{solo=e.key==='Shift'&&!e.repeat?true:e.key==='Shift'?solo:false},true);addEventListener('pointerdown',()=>solo=false,true);
addEventListener('keyup',e=>{if(e.key==='Shift'&&solo&&!$('ayuda').open&&App.raton&&Cmd.quierePunto()){solo=false;fijaProy()}});
addEventListener('keydown',e=>{
  if($('ayuda').open)return;if(e.target.id==='edCota')return;const en=/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target!==$('cmd');
  if(e.key==='Escape'){Cmd.cancela();$('cmd').value='';cierraMenus();return}
  if(e.key==='F1'){e.preventDefault();$('ayuda').showModal();return}
  const f={F3:'ref',F8:'orto',F9:'rej',F4:'igu'}[e.key];if(f){e.preventDefault();return conm(f)}
  if(en)return;const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),vacio=!$('cmd').value;
  if(c&&k==='z'){e.preventDefault();return e.shiftKey?rehacer():deshacer()}if(c&&k==='y'){e.preventDefault();return rehacer()}
  if(c&&k==='s'){e.preventDefault();return Fich.menu.find(m=>m[0].startsWith('Guardar'))[1]()}if(c&&k==='a'&&vacio){e.preventDefault();libres().forEach(x=>App.sel.add(x.id));return selCambia()}
  if(e.key==='Delete'&&vacio&&!Cmd.g){e.preventDefault();return borraSel()}
  if(!c&&!e.altKey&&e.target!==$('cmd')&&e.key.length===1&&e.target.tagName!=='BUTTON')$('cmd').focus({preventScroll:true});
});
window.verModo=m=>{$('visores').className='v'+(m==='f'?'3':m);document.querySelector('main').className=m==='f'?'m3 mf':'m'+m;V3.marca&&V3.marca();document.querySelectorAll('#modos button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===m)));mide();Fem.modo()};
$('modos').onclick=e=>{if(e.target.dataset.v){verModo(e.target.dataset.v);if(e.target.dataset.v!=='2')V3.vista(V3.dir||'iso')}};
let primera=true;function mide(){const w=$('w2'),a=w.clientWidth,b=w.clientHeight;if(a&&b&&(a!==W||b!==H||primera)){const cen=primera||W<2?null:aM(W/2,H/2),z=Math.min(a/W,b/H);W=a;H=b;dpr=devicePixelRatio||1;cv.width=a*dpr;cv.height=b*dpr;if(cen){App.v.z*=z;App.v.x=cen[0]-W/2/App.v.z;App.v.y=cen[1]-H/2/App.v.z}else if(App.doc)encuadra();primera=false;pintaYa()}V3.tam()}
const ro=new ResizeObserver(mide);ro.observe($('w2'));ro.observe($('w3'));
const retema=()=>{leeTema();if(App.doc){paneles();pinta();V3.pide()}};const mo=new MutationObserver(retema);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',retema);
const arranca=d=>{leeTema();if(innerWidth<=1000)$('panel').hidden=true;verModo('23');let g=d&&d.doc;if(!g)try{g=JSON.parse(localStorage.getItem('plano-a-pieza'))}catch{}
  try{cargar(g&&Array.isArray(g.ents)&&(g.ents.length||g.edit||(g.pieza&&(g.pieza.ops||[]).length+(g.pieza.esb||[]).length))?g:EJ.soporte(),true)}catch(e){console.error(e);cargar(EJ.soporte(),true)}mide();encuadra();Cmd.di();V3.inicia()};
const hot=window.claude&&claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>({doc:App.doc}));hot&&hot.ready?hot.ready(arranca):arranca((hot&&hot.data)||{});
}
