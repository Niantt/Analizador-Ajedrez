// guarda la app en el teléfono para que funcione sin internet (versión f6fe7c544d)
const C='ajedrez-f6fe7c544d',FILES=["./", "index.html", "manifest.json", "chess.min.js", "three.min.js", "icono-192.png", "icono-512.png", "sf/stockfish-19-lite-single.js", "sf/stockfish-19-lite-single.wasm"],
  // aparte: si falta un audio, el resto de la app se guarda igual
  SONIDOS=["sounds/captura.mp3", "sounds/enroque.mp3", "sounds/jaque.mp3", "sounds/juegoempieza.mp3", "sounds/juegotermina.mp3", "sounds/movilegal.mp3", "sounds/movmismo.mp3", "sounds/movoponente.mp3", "sounds/notificacion.mp3", "sounds/pocotiempo.mp3", "sounds/premove.mp3", "sounds/promote.mp3"];
// las fotos de los tableros se guardan al usarlas y quedan entre versiones (si cambia una foto, cambiarle el nombre)
const CT='tableros-1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES).then(()=>Promise.all(SONIDOS.map(f=>c.add(f).catch(()=>{}))))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!==CT).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(c=>c.length?c[0].focus():clients.openWindow('./')))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const page=e.request.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html');
  if(page)e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put('./',k));return r}).catch(()=>caches.match('./')));
  else if(u.pathname.includes('/tableros/'))e.respondWith(caches.open(CT).then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok)c.put(e.request,n.clone());return n}))));
  else e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));});
