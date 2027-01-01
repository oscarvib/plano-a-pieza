/* Con conexión, siempre la última versión; sin conexión, la copia guardada */
const C='plano-a-pieza-31',F=['./','index.html','three.min.js','manifold.js','geo.js','solido.js','taladro.js','rosca.js','ejemplos.js','medidas.js','corte.js','app.js','vinculos.js','ordenes.js','bloques.js','vista3d.js','pieza.js','restric.js','esbozo.js','fem.js','acuerdos.js','soldadura.js','ficheros.js','paso.js','inicio.js','manifest.webmanifest','icono-192.png','icono-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('plano-a-pieza-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
