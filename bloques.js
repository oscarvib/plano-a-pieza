/* Bloques: un dibujo guardado en doc.bloques[id]={n,ents} con el punto de inserción en 0,0, y colocado con una entidad
   {t:'B',b:id,p:[[x,y]],k:escala,rot,esp,con}. con:true hace que sus líneas de contorno cuenten para vistas, 3D y rayado. */
const Bloq={};
{
const limpia=n=>String(n||'').trim().slice(0,60)||'Bloque';
Bloq.caja=es=>{const c=es.map(e=>G.bbox(e)).filter(b=>b.every(isFinite));return c.length?G.caja(c.flatMap(b=>[[b[0],b[1]],[b[2],b[3]]])):[0,0,0,0]};
Bloq.usa=(d,id,en)=>{const v=new Set(),mira=es=>es.some(e=>e.t==='B'&&(e.b===id||(!v.has(e.b)&&v.add(e.b)&&d.bloques[e.b]&&mira(d.bloques[e.b].ents))));return mira(en||d.ents)};
Bloq.nombre=(d,n)=>{n=limpia(n);const ya=new Set(Object.values(d.bloques).map(b=>b.n));if(!ya.has(n))return n;let i=2;while(ya.has(`${n} (${i})`))i++;return`${n} (${i})`};
Bloq.crea=(d,n,ents,base)=>{const id='b'+nuevoId();d.bloques[id]={n:Bloq.nombre(d,n),ents:ents.map(e=>{const x=G.mover(e,[-base[0],-base[1]]);x.id=e.id||nuevoId();delete x.lg;return x})};return id};
/* cambia el punto de inserción (en coordenadas del bloque) sin que se mueva nada de lo ya colocado */
Bloq.base=(d,id,q)=>{if(Math.hypot(...q)<1e-9)return;d.bloques[id].ents=d.bloques[id].ents.map(e=>G.mover(e,[-q[0],-q[1]]));
  const pon=es=>es.map(e=>{if(e.t!=='B'||e.b!==id)return e;const n=G.clone(e);n.p=[G.deBloque(e,q)];return n});d.ents=pon(d.ents);for(const[k,b]of Object.entries(d.bloques))if(k!==id)b.ents=pon(b.ents)};
Bloq.descompone=e=>G.abre(e,App.doc.bloques,true).map(x=>{delete x.de;delete x.suelto;delete x.id;return x});
/* mete en el dibujo actual el contenido de otro (proyecto o DXF) como un bloque; junta las capas por su nombre */
Bloq.importa=(o,n)=>{const d=App.doc,cap={},mb={},nn=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  const la=k=>{if(cap[k])return cap[k];const c=(o.capas||{})[k];if(!c)return cap[k]='cont';if(d.capas[k]&&d.capas[k].lt===c.lt&&nn(d.capas[k].n)===nn(c.n))return cap[k]=k;const y=Object.entries(d.capas).find(([,x])=>nn(x.n)===nn(c.n)&&x.lt===c.lt);if(y)return cap[k]=y[0];const id='x'+nuevoId();d.capas[id]={...c,off:false,blq:false};return cap[k]=id};
  const pasa=es=>es.map(e=>{const x=G.clone(e);x.id=nuevoId();x.la=la(e.la);delete x.ab;delete x.lg;if(x.t==='B')x.b=mb[x.b];return x}).filter(x=>x.t!=='B'||x.b);
  const defs=o.bloques||{},pend=Object.keys(defs);for(let g=0;pend.length&&g<50;g++)for(const k of[...pend]){if(defs[k].ents.some(e=>e.t==='B'&&defs[e.b]&&!mb[e.b]&&pend.includes(e.b)&&e.b!==k))continue;const id='b'+nuevoId();d.bloques[id]={n:Bloq.nombre(d,defs[k].n),ents:pasa(defs[k].ents)};mb[k]=id;pend.splice(pend.indexOf(k),1)}
  const es=pasa((o.ents||[]).filter(e=>!e.ab));if(!es.length)return null;
  if(o.bloque&&es.length===1&&es[0].t==='B'){d.bloques[es[0].b].n=Bloq.nombre({bloques:Object.fromEntries(Object.entries(d.bloques).filter(([k])=>k!==es[0].b))},o.bloque);return es[0].b}
  const c=(()=>{const b=Bloq.caja(es);return[(b[0]+b[2])/2,(b[1]+b[3])/2]})();return Bloq.crea(d,n,es,c)};
Bloq.fichero=id=>{const d=App.doc,v=new Set(),coge=k=>{if(v.has(k))return;v.add(k);for(const e of d.bloques[k].ents)if(e.t==='B'&&d.bloques[e.b])coge(e.b)};coge(id);const us=new Set(['cont']);for(const k of v)for(const e of d.bloques[k].ents)us.add(e.la);
  return JSON.stringify({v:1,bloque:d.bloques[id].n,capas:Object.fromEntries(Object.entries(d.capas).filter(([k])=>us.has(k))),bloques:Object.fromEntries([...v].map(k=>[k,d.bloques[k]])),ents:[{t:'B',b:id,p:[[0,0]],k:1,rot:0,la:'cont',id:'e0'}],hoja:{ver:false},modo:'manual'})};
Bloq.carga=async fs=>{let ul=null,n=0;for(const f of fs){try{const t=await f.text();let o;if(/^\s*\{/.test(t))o=JSON.parse(t);else o=Fich.leeDxf(t);if(!Array.isArray(o.ents))throw 0;const id=Bloq.importa(o,o.bloque||f.name.replace(/(\.(dxf|txt|json))+$/i,''));if(!id)throw 0;ul=id;n++}catch(e){console.error(e);aviso(`No puedo leer «${f.name}» como bloque. Valen DXF de texto y ficheros .json de este programa.`,8000)}}
  if(!n)return;guardarHist();if(n===1){mem.blo=ul;Cmd.lanza('insertar')}else aviso(`${n} bloques cargados. Pulsa «Insertar» en el que quieras.`)};
/* puntos de agarre que se ofrecen al insertar */
Bloq.agarres=(d,id)=>{const b=Bloq.caja(d.bloques[id].ents);return[['centro',[(b[0]+b[2])/2,(b[1]+b[3])/2]],['esquina inferior izquierda',[b[0],b[1]]],['esquina inferior derecha',[b[2],b[1]]],['esquina superior derecha',[b[2],b[3]]],['esquina superior izquierda',[b[0],b[3]]]]};
}
function panBloques(){const d=App.doc,k=[],l=Object.entries(d.bloques);
  k.push(h('div',{className:'fila'},h('button',{className:'bt pr',onclick:()=>$('fichB').click()},'Cargar bloque…'),h('button',{className:'bt',title:'Convierte lo seleccionado en un bloque',onclick:()=>Cmd.lanza('bloque')},'Crear con el dibujo')));
  if(!l.length)k.push(h('p',{className:'nota'},'Carga un DXF o un proyecto guardado y se colocará como un solo objeto.'));
  for(const[id,b]of l){const n=d.ents.filter(e=>e.t==='B'&&e.b===id).length,c=Bloq.caja(b.ents),us=Bloq.usa(d,id)||l.some(([o,x])=>o!==id&&x.ents.some(e=>e.t==='B'&&e.b===id));
    k.push(h('div',{className:'op'},h('div',{className:'cab'},h('span',{},b.n+' ',h('small',{},`${G.num(c[2]-c[0])} × ${G.num(c[3]-c[1])}${n?` · ${n} puesto${n>1?'s':''}`:''}`))),h('div',{className:'fila'},h('button',{className:'bt',onclick:()=>{mem.blo=id;Cmd.lanza('insertar')}},'Insertar'),h('button',{className:'bt',title:'Guardar este bloque en un fichero para usarlo en otros planos',onclick:()=>Fich.guarda('json',Bloq.fichero(id),b.n)},'Guardar'),us?null:h('button',{className:'bt',title:'Quitar el bloque de la lista',onclick:()=>{delete d.bloques[id];guardarHist()}},'Quitar'))))}
  $('pBloq').replaceChildren(...k)}
