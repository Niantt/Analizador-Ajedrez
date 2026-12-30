// guarda la app en el teléfono para que funcione sin internet (versión 38feebfca0)
const C='ajedrez-38feebfca0',FILES=["./", "manifest.json", "chess.min.js", "three.min.js", "icono-192.png", "icono-512.png", "sf/stockfish-19-lite-single.js", "sf/stockfish-19-lite-single.wasm", "css/01-base.css", "css/02-ux.css", "css/03-media.css", "css/04-mat.css", "css/05-kit.css", "css/06-b3d.css", "css/07-b3gl.css", "css/08-share.css", "css/09-cta.css", "css/10-ami.css", "js/01-datos-aperturas.js", "js/app/01-datos.js", "js/app/02-tablero.js", "js/app/03-stockfish.js", "js/app/04-aperturas-y-jugar.js", "js/app/05-entrenador.js", "js/app/06-temas-sonidos-historial.js", "js/app/07-entrenamiento.js", "js/app/08-compartir.js", "js/app/09-ejercicios.js", "js/app/10-en-linea.js", "js/app/11-inicio.js", "js/03-pwa.js", "js/04-interfaz.js", "js/05-b3gl.js", "js/06-cta.js", "js/07-ami.js", "js/08-tor.js"],
  // aparte: si falta uno de estos, el resto de la app se guarda igual
  EXTRAS=["datos/aperturas.json", "datos/piezas.js", "datos/sonidos.json", "sounds/captura.mp3", "sounds/enroque.mp3", "sounds/jaque.mp3", "sounds/juegoempieza.mp3", "sounds/juegotermina.mp3", "sounds/movilegal.mp3", "sounds/movmismo.mp3", "sounds/movoponente.mp3", "sounds/notificacion.mp3", "sounds/pocotiempo.mp3", "sounds/premove.mp3", "sounds/promote.mp3"];
// las fotos de los tableros se guardan al usarlas y quedan entre versiones (si cambia una foto, cambiarle el nombre)
const CT='tableros-1';
// siempre se le pregunta al servidor si el archivo cambió (sin esto el navegador puede dar una copia vieja)
const fresco=f=>new Request(f,{cache:'no-cache'});
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(fresco)).then(()=>Promise.all(EXTRAS.map(f=>c.add(fresco(f)).catch(()=>{}))))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!==CT).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(c=>c.length?c[0].focus():clients.openWindow('./')))});
// baja la página publicada; si es distinta de la guardada, la guarda y avisa a la que está abierta
async function nuevaPagina(){const n=await fetch(fresco('./'));if(!n.ok||n.redirected)return n;
  const c=await caches.open(C),v=await c.match('./'),t=await n.clone().text();if(!t.includes('const APPVER='))return n;
  if(!v||await v.text()!==t){await c.put('./',n.clone());if(v)for(const k of await clients.matchAll({type:'window',includeUncontrolled:true}))k.postMessage({nueva:1})}
  return n}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const raiz=new URL('./',self.registration.scope).pathname;
  // la página sale al instante de la copia guardada y se actualiza por detrás para la próxima vez
  if(u.pathname===raiz||u.pathname===raiz+'index.html'){const red=nuevaPagina();e.waitUntil(red.catch(()=>{}));
    e.respondWith(caches.open(C).then(c=>c.match('./')).then(r=>r||red.then(n=>n.clone())))}
  else if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('./')));
  else if(u.pathname.includes('/tableros/'))e.respondWith(caches.open(CT).then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok)c.put(e.request,n.clone());return n}))));
  else e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));});
