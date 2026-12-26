// Big in Japan: app shell e dati disponibili anche senza rete; foto e mappe salvate man mano che si vedono.
const V='bij-v43',SHELL=['./','index.html','app.js','spese.js','scontrini.js','cifra.js','scene.js','manifest.json','icon.svg','vendor/maplibre/maplibre-gl.js','vendor/maplibre/maplibre-gl.css','data/viaggio.json','data/stazioni.json','data/idee.json','data/documenti.bin','data/ingresso.bin','data/risposte.json'],// librerie grandi: non cambiano con le versioni del sito, si scaricano una volta sola
 VEND='bij-vendor-1',PESANTI=['pdfjs/pdf.min.mjs','pdfjs/pdf.worker.min.mjs','ocr/tesseract.min.js','ocr/worker.min.js','ocr/tesseract-core-simd-lstm.wasm.js','ocr/eng.traineddata.gz','ocr/jpn.traineddata.gz'].map(x=>'vendor/'+x);
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>{const f=u=>new Request(u,{cache:'reload'});caches.open(VEND).then(async x=>{for(const u of PESANTI)if(!await x.match(u))await x.add(u).catch(()=>{})}).catch(()=>{});return c.addAll(SHELL.map(f))}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>!x.startsWith(V)&&x!=='bij-ext'&&x!==VEND).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(/firebaseio|firebasedatabase|googleapis\.com\/identitytoolkit|securetoken/.test(u.host+u.pathname))return;
 if(u.origin===location.origin&&/\/vendor\/(pdfjs|ocr)\//.test(u.pathname)){e.respondWith(caches.open(VEND).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(x=>{if(x.ok)c.put(e.request,x.clone());return x}))));return}
 if(u.origin===location.origin){ // la versione nuova dalla rete; con rete assente o lenta (metro, treno) dopo 3 secondi va bene la copia salvata, e anche se il sito risponde con un errore
  const rete=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(e.request,c)))}return r});
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(c=>c?Promise.race([rete.then(r=>r.ok?r:c,()=>c),new Promise(k=>setTimeout(()=>k(c),3000))]):rete));e.waitUntil(rete.catch(()=>{}));return}
 if(/openfreemap|arcgisonline|cyberjapandata|opentopomap|tile-cyclosm|tile\.openstreetmap|photon\.komoot|upload\.wikimedia|wikipedia\.org\/api|fonts\.(gstatic|googleapis)|gstatic\.com\/firebasejs/.test(u.host+u.pathname))
  e.respondWith(caches.open('bij-ext').then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(r2=>{if(r2.ok||r2.type==='opaque')c.put(e.request,r2.clone());return r2}))))});
// tocco su una notifica: torna alla scheda già aperta del sito, o la apre, alla pagina giusta
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope));if(c){c.navigate(url).catch(()=>{});return c.focus()}return self.clients.openWindow(url)}))});
