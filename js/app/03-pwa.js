
// app instalable: solo cuando la página viene de servidor.py (no al abrir el archivo directamente)
if(location.port==='8777'||document.documentElement.dataset.app==='1'){for(const [r,h] of [['manifest','manifest.json'],['apple-touch-icon','icono-192.png']]){const l=document.createElement('link');l.rel=r;l.href=h;document.head.append(l)}
  if('serviceWorker' in navigator&&window.isSecureContext){const SW=navigator.serviceWorker,tenia=!!SW.controller;
    addEventListener('load',()=>SW.register('sw.js').catch(()=>{}));
    // la página abre al instante con la copia guardada; si mientras tanto llegó una versión nueva, en Inicio se pone sola
    // cuando llevas 3 s sin tocar nada; si estás en otra cosa, sale el botón y tú decides cuándo recargar
    const boton=()=>{if(document.getElementById('nuevaver'))return;const n=document.createElement('div');n.id='nuevaver';n.setAttribute('role','status');
      n.innerHTML='<span>✨ Hay una versión nueva.</span><button type="button" class="small pri">Actualizar</button><button type="button" class="small" title="Cerrar" aria-label="Cerrar">✕</button>';
      const [a,x]=n.querySelectorAll('button');a.onclick=()=>location.reload();x.onclick=()=>n.style.display='none';document.body.append(n);if(window.tiAviso)window.tiAviso('Hay una versión nueva','version')};
    const AV='autoVer',ses=()=>{try{return JSON.parse(sessionStorage.getItem(AV))||{}}catch(e){return {}}};
    let espera=false;
    const avisa=()=>{if(espera)return;espera=true;const t0=Date.now();let toque=t0,reg=null,busca=true;
      for(const e of ['pointerdown','pointermove','touchstart','wheel','keydown','scroll'])addEventListener(e,()=>{toque=Date.now()},{capture:true,passive:true});
      // que termine de bajar todo (datos, sonidos) antes de recargar, para no mezclar versiones
      SW.getRegistration().then(r=>{reg=r;return r&&r.update()}).catch(()=>{}).then(()=>{busca=false});
      const reloj=setInterval(()=>{
        // máximo una recarga sola cada 10 minutos: si algo sale mal, no queda recargando sin parar
        if(Date.now()-(ses().t||0)<6e5||!window.inicioLibre||!window.inicioLibre()){boton();return}
        if(Date.now()-toque<3000||Date.now()-t0<6e4&&(busca||reg&&(reg.installing||reg.waiting)))return;
        try{sessionStorage.setItem(AV,JSON.stringify({t:Date.now(),y:document.getElementById('home').scrollTop}))}catch(e){boton();return}
        clearInterval(reloj);if(location.hash)history.replaceState(null,'',location.pathname+location.search);location.reload()},500)};
    addEventListener('load',()=>{const a=ses();if(a.y&&Date.now()-a.t<2e4)document.getElementById('home').scrollTop=a.y}); // te deja donde estabas
    SW.addEventListener('message',e=>{if(e.data&&e.data.nueva)avisa()});
    const ver=t=>(/const APPVER='([^']+)'/.exec(t)||[])[1],mia=document.getElementById('ver');
    if(tenia)SW.addEventListener('controllerchange',()=>caches.match('./').then(r=>r&&r.text()).then(t=>{const v=t&&ver(t);if(v&&mia&&mia.textContent!=='v'+v)avisa()}).catch(()=>{}))}}
// pide al navegador que no borre tus puzzles y estadísticas aunque el teléfono se quede sin espacio
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>p||navigator.storage.persist())}catch(e){}
// contador de visitas (GoatCounter, sin cookies): solo en la página publicada (github.io o pages.dev),
// nunca en el APK ni en el PC; sin internet simplemente no carga y la app sigue igual
const GOATCOUNTER='analizador-niantt';
if(GOATCOUNTER&&/\.(github\.io|pages\.dev)$/.test(location.hostname)&&navigator.onLine!==false)try{
  window.goatcounter={title:'Jaque y Mate'}; // el título de la pestaña lleva nombres de jugadores: que no salga de aquí
  const s=document.createElement('script');s.async=true;s.src='https://gc.zgo.at/count.v5.js';
  // versión fija con su huella: si alguien cambiara ese archivo, el navegador no lo ejecuta
  s.crossOrigin='anonymous';s.integrity='sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';
  s.dataset.goatcounter=`https://${GOATCOUNTER}.goatcounter.com/count`;s.onerror=()=>s.remove();document.head.append(s)}catch(e){}
