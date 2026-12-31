
// ---------- cuenta: guarda el progreso en el servidor (functions/api) y lo junta entre equipos ----------
// Sin cuenta, la app sigue igual: todo queda en este navegador. Con cuenta, cada equipo sigue usando su
// localStorage y aquí se sincroniza: se compara lo local y lo del servidor con la última copia común ("base").
(function(){
const API=/(^|\.)jaqueymate\.pages\.dev$/.test(location.hostname)||(location.hostname==='localhost'&&location.port==='8788')?'/api/':'https://jaqueymate.pages.dev/api/';
if(!(window.crypto&&crypto.subtle&&window.CompressionStream&&window.indexedDB))return; // navegador viejo o página sin https
const ls=localStorage,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jp=(t,d)=>{try{const v=JSON.parse(t);return v===undefined?d:v}catch(e){return d}};
// lo que NO sube: cachés que se rehacen solas, la partida a medias, el token de Lichess (es una clave) y lo propio de cada pantalla
const LOCAL=/^(an2:.*|cuenta.*|liToken|exGuardado|partidaViva|listaPartidas|autoListas|ultimaPGN|pzLimpio\d*|histLimpio|sndMios|tablero|pinL|pinR|panelV2|coachBig|modo|mute|vol|voz|vibrar|fotoInicio|saludoUlt|entrenoHoy)$/;
let C=jp(ls.getItem('cuenta'),null); // {u: nombre, t: token}
let DUENO=false,estado='',ultima=+ls.getItem('cuentaFecha')||0,BASE=null;

// --- última copia común con el servidor (IndexedDB, para no gastar el espacio de localStorage)
const idb=(modo,f)=>new Promise((ok,ko)=>{const r=indexedDB.open('jaqueymate-cuenta',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>ko(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction('k',modo),q=f(tx.objectStore('k'));tx.oncomplete=()=>{db.close();ok(q.result)};tx.onabort=tx.onerror=()=>{db.close();ko(tx.error)}}});
async function leerBase(){if(BASE&&BASE.t===C.t)return BASE;let b=null;try{b=await idb('readonly',s=>s.get('base'))}catch(e){}
  return BASE=b&&b.t===C.t?b:{t:C.t,rev:0,doc:{}}}
// pend: lo que se está subiendo. Si la página se cierra antes de recibir la respuesta, sirve para saber que sí llegó
async function ponerBase(rev,doc,pend){BASE={t:C.t,rev,doc,pend};try{await idb('readwrite',s=>s.put(BASE,'base'))}catch(e){}}

// --- juntar dos equipos: b = última copia común, l = este equipo, r = servidor
const S=v=>JSON.stringify(v),obj=v=>v&&typeof v==='object'&&!Array.isArray(v),num=v=>typeof v==='number';
const idDe=x=>obj(x)?x.id!=null?'i'+x.id:Array.isArray(x.line)?'l'+x.line.join():S(x):S(x);
function junta(b,l,r,suma){
  if(l===undefined&&b===undefined)return r;if(r===undefined&&b===undefined)return l;
  const sl=S(l),sr=S(r),sb=S(b);if(sr===sb||sl===sr&&!(suma&&sb&&(num(l)||obj(l))))return l;if(sl===sb)return r; // contadores: +1 en cada equipo son +2
  if(l===undefined)return r;if(r===undefined)return l; // uno lo borró y el otro lo cambió: se conserva
  if(num(l)&&num(r))return suma?(num(b)?Math.max(0,l+r-b):Math.max(l,r)):Math.max(l,r);
  if(Array.isArray(l)&&Array.isArray(r)){
    if([...l,...r].every(num))return l;
    const B=new Set((Array.isArray(b)?b:[]).map(idDe)),L=new Map(l.map(x=>[idDe(x),x])),R=new Map(r.map(x=>[idDe(x),x])),o=[];
    for(const [k,x] of R)if(L.has(k)||!B.has(k))o.push(x);
    for(const [k,x] of L)if(!R.has(k)&&!B.has(k))o.push(x);
    return o}
  if(obj(l)&&obj(r)){const o={},B=obj(b)?b:{};for(const k of new Set([...Object.keys(r),...Object.keys(l)])){const v=junta(B[k],l[k],r[k],suma);if(v!==undefined)o[k]=v}return o}
  return l}
const masNuevo=(k,campos)=>(b,l,r)=>{const x=l[k]||'',y=r[k]||'';if(x!==y)return {...(x>y?r:l),...(x>y?l:r),...tope(l,r,['best'])};return {...r,...l,...tope(l,r,campos)}};
const tope=(l,r,ks)=>Object.fromEntries(ks.filter(k=>num(l[k])||num(r[k])).map(k=>[k,Math.max(l[k]||0,r[k]||0)]));
const ESPECIAL={
  racha:masNuevo('last',['n','best']),diario:masNuevo('d',['puz','game']),
  logros:(b,l,r)=>{const o={...r};for(const k in l)if(!o[k]||l[k]<o[k])o[k]=l[k];return o}, // gana la fecha en que se consiguió primero
  perfiles:(b,l,r)=>b?junta(b,l,r):{...l,...r}, // Chess.com y Lichess: al entrar mandan los de la cuenta
  duelo:(b,l,r)=>junta(b,l,r,true),habilidades:(b,l,r)=>junta(b,l,r,true),
  rushBest:(b,l,r)=>Math.max(l||0,r||0),lpdone:(b,l,r)=>junta(b,l,r).slice(-1500),
  partidasBot:(b,l,r)=>junta(b,l,r).sort((x,y)=>(y.t||0)-(x.t||0)).slice(0,60)};
const SUMA=/^(duelo|habilidades)$/;
const PROG=/^(historial|puzzles|partidasBot|repertorio|finales|todas|variantes|notas|brillantes|racha|diario|pdia|camino|duelo|bots|tacticas|mates|ejercicios|entrenos|habilidades|logros|logrosVistos|lpdone|apFav|apNo|maestros|perfiles|torneosVistos|estadoP|rebobinados|gfav|lprH|ratingReal)$/;
// cada clave de localStorage llega como texto; devuelve el texto que debe quedar
function juntaClave(k,b,l,r){
  if(l===r&&(b===undefined||!SUMA.test(k))||r===b&&l!==undefined)return l;
  if(l===undefined)return k==='miPerfil'&&b!==undefined&&r===b?undefined:r;
  if(r===undefined)return l;if(l===b)return r;
  const J=[b,l,r].map(t=>t===undefined?undefined:jp(t,null)),[jb,jl,jr]=J;
  if(ESPECIAL[k]||PROG.test(k)){if(jl==null)return r;if(jr==null)return l;
    try{return S(ESPECIAL[k]?ESPECIAL[k](jb??undefined,jl,jr):junta(jb??undefined,jl,jr))}catch(e){return l}}
  return b===undefined?r:l} // ajustes: al entrar mandan los de la cuenta; después, el último cambio de este equipo

function foto(){const d={};for(let i=0;i<ls.length;i++){const k=ls.key(i);if(!LOCAL.test(k))d[k]=ls.getItem(k)}return d}
const mismo=(a,b)=>{const x=Object.keys(a);return x.length===Object.keys(b).length&&x.every(k=>a[k]===b[k])};
function escribir(k,v){try{ls.setItem(k,v);return true}catch(e){}
  // sin espacio: se tiran los análisis guardados (se pueden rehacer) y se intenta de nuevo
  for(const x of Object.keys(ls))if(x.startsWith('an2:')||x==='exGuardado')ls.removeItem(x);
  try{ls.setItem(k,v);return true}catch(e){return false}}

// --- comprimir (gzip + base64)
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
async function pasar(u,T){return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer())}
const zip=async o=>b64(await pasar(new TextEncoder().encode(S(o)),new CompressionStream('gzip')));
const unzip=async t=>JSON.parse(new TextDecoder().decode(await pasar(Uint8Array.from(atob(t),c=>c.charCodeAt(0)),new DecompressionStream('gzip'))));

// --- servidor
const MSG={'sin-configurar':'Las cuentas todavía no están activadas. Prueba más tarde.','usuario-invalido':'El usuario lleva de 3 a 20 letras o números, sin espacios.','usuario-ocupado':'Ese usuario ya existe. Elige otro o entra con tu contraseña.',
  'clave-incorrecta':'El usuario o la contraseña no coinciden.','codigo-incorrecto':'El usuario o el código no coinciden.','muchos-intentos':'Demasiados intentos. Espera 15 minutos y prueba otra vez.',
  'eres-tu':'Ese usuario eres tú.','lista-llena':'La lista de amigos está llena.','sin-solicitud':'Esa solicitud ya no está. Puede que la haya cancelado.','sin-sesion':'Tu sesión se cerró. Entra otra vez.','usuario-no-existe':'No hay ninguna cuenta con ese usuario. Revisa cómo se escribe.','no-eres-dueno':'Solo el dueño de la página puede hacer esto.',
  'cupo-lleno':'Ya no hay cupo para cuentas nuevas.','red':'No pude conectar. Revisa tu internet y prueba otra vez.','muy-grande':'Tu progreso no cabe en la cuenta. Aquí sigue completo; descarga una copia con Exportar datos.'};
const msg=e=>MSG[e&&e.message]||'Algo falló en el servidor. Prueba otra vez en un rato.';
async function api(ruta,cuerpo,tok){let r;
  const h={'Content-Type':typeof cuerpo==='string'?'text/plain':'application/json'};if(tok)h.Authorization='Bearer '+tok;
  try{r=await fetch(API+ruta,{method:'POST',headers:h,body:typeof cuerpo==='string'?cuerpo:S(cuerpo||{}),cache:'no-store'})}catch(e){throw Error('red')}
  let o=null;try{o=await r.json()}catch(e){}
  if(!r.ok||!o)throw Error(o&&o.error||'servidor');return o}
// la contraseña no sale del equipo: se manda esta clave derivada
async function derivar(usuario,secreto){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(secreto.normalize('NFC')),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('jaqueymate:'+usuario.normalize('NFC').trim().toLowerCase()),iterations:300000},k,256);
  return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const LETRAS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 signos, sin los que se confunden (I, O, 0, 1)
const codigoNuevo=()=>[...crypto.getRandomValues(new Uint8Array(16))].map((x,i)=>(i&&i%4===0?'-':'')+LETRAS[x%32]).join('');
const limpiaCod=t=>t.toUpperCase().replace(/[^A-Z0-9]/g,'');

// --- sincronizar
let andando=null;
function sync(){return andando||(andando=(navigator.locks?navigator.locks.request('cuenta-sync',vuelta):vuelta()).finally(()=>{andando=null}))}
async function vuelta(){
  if(ls.getItem('cuentaPrueba')==='libre'){pinta('prueba');return {cambios:0}} // modo de prueba: nada sube ni baja
  // otra pestaña pudo entrar o salir de la cuenta
  C=jp(ls.getItem('cuenta'),null);if(!C)return {cambios:0};
  const yo=C.t,sigue=()=>{const c=jp(ls.getItem('cuenta'),null);return !!c&&c.t===yo};let cambios=0;pinta('sync');
  try{for(let n=0;;n++){
    BASE=null;const B=await leerBase();
    const o=await api('leer?rev='+B.rev,{},yo);DUENO=!!o.dueno;const R=o.datos?await unzip(o.datos):o.rev?B.doc:{};
    if(o.datos){if(B.pend&&B.pend.n===R._n)B.doc=B.pend.doc;delete R._n}
    if(!sigue())return {cambios};
    // desde aquí hasta escribir no hay esperas: nadie cambia localStorage en medio
    const L=foto(),D={},base={...R};
    for(const k of new Set([...Object.keys(R),...Object.keys(L)])){if(LOCAL.test(k))continue;
      const v=juntaClave(k,B.doc[k],L[k],R[k]);
      if(v===undefined){if(L[k]!==undefined)ls.removeItem(k);continue}
      D[k]=v;if(v!==L[k]){if(escribir(k,v))cambios++;else delete base[k]}} // si no cupo aquí, no cuenta como borrado
    if(o.rev&&mismo(D,R)){await ponerBase(o.rev,base);break}
    const _n=codigoNuevo();await ponerBase(o.rev,base,{n:_n,doc:D});
    let z=await zip({...D,_n});if(z.length>1.9e6){const E={...D,_n};delete E.todas;z=await zip(E)} // "todas" se puede volver a importar
    let g;try{g=await api('guardar?rev='+o.rev,z,yo)}catch(e){if(e.message==='hay-cambios'&&n<4)continue;throw e}
    if(!sigue())return {cambios};
    for(const k in D)if(!(k in base)&&k in R&&ls.getItem(k)!==D[k])delete D[k];
    await ponerBase(g.rev,D);break}
    ultima=Date.now();try{ls.setItem('cuentaFecha',ultima)}catch(e){}pinta('ok');
    if(cambios)try{window.uxRefreshHome&&window.uxRefreshHome()}catch(e){}
    return {cambios}}
  catch(e){if(e.message==='sin-sesion'&&sigue()){ls.removeItem('cuenta');C=null;pinta('');}else pinta(e.message==='red'?'red':'mal',e);throw e}}
const callado=()=>{sync().catch(()=>{})};
async function siCambio(){if(!C||andando)return;const B=await leerBase();if(!mismo(foto(),B.doc))callado()}
setInterval(()=>{if(document.visibilityState==='visible'&&navigator.onLine!==false)siCambio()},20000);
document.addEventListener('visibilitychange',()=>{if(!C)return;if(document.visibilityState==='hidden')siCambio();else if(Date.now()-ultima>60000)callado()});
addEventListener('online',()=>{if(C)callado()});
addEventListener('storage',e=>{if(e.key==='cuenta'){C=jp(e.newValue,null);BASE=null;pinta(C?'ok':'');window.amigosPide&&window.amigosPide()}});

// --- cuadro en el inicio
const NUBE='<svg class="ci" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 18.5z"/><path d="M12 16v-5M9.8 13l2.2-2.2 2.2 2.2"/></svg>';
let detalle='';
function cuando(){if(!ultima)return 'Todavía sin guardar';const d=new Date(ultima),hoy=d.toDateString()===new Date().toDateString();
  return 'Guardado '+(hoy?'hoy':'el '+d.toLocaleDateString('es',{day:'numeric',month:'long'}))+' a las '+d.toLocaleTimeString('es',{hour:'numeric',minute:'2-digit'})}
const linea=()=>ls.getItem('cuentaPrueba')==='libre'?'Modo de prueba: nada se guarda.':estado==='sync'?'Guardando…':estado==='red'?'Sin conexión. Se guardará cuando vuelva internet.':estado==='mal'?detalle:cuando();
function caja(){return C?`<div class="cta">${NUBE}<div class="ct"><b>Cuenta de ${esc(C.u)}</b><small class="cest">${esc(linea())}</small></div><div class="cb"><button type="button" data-cta="menu">Mi cuenta</button></div></div>`
  :`<div class="cta">${NUBE}<div class="ct"><b>No pierdas tu progreso</b><small>Con una cuenta sigues donde quedaste en cualquier equipo.</small></div><div class="cb"><button type="button" class="pri" data-cta="crear">Crear cuenta</button><button type="button" data-cta="entrar">Entrar</button></div></div>`}
function pinta(e,err){estado=e;detalle=err?msg(err):'';document.querySelectorAll('.cest').forEach(x=>{x.textContent=linea()})}
window.cuentaBox=caja;

// --- ventanas
let W=null,antes=null;
function cerrar(){if(!W||W.dataset.fijo)return;W.remove();W=null;if(antes&&antes.isConnected)antes.focus()}
function ventana(html,fijo){if(!W){antes=document.activeElement;W=document.createElement('div');W.id='cuentam';document.body.append(W);
    W.addEventListener('pointerdown',e=>{if(e.target===W)cerrar()});W.addEventListener('keydown',tecla)}
  if(fijo)W.dataset.fijo='1';else delete W.dataset.fijo;
  W.innerHTML=`<div class="cm" role="dialog" aria-modal="true" aria-labelledby="ctat">${fijo?'':'<button type="button" class="cx" data-cta="x" aria-label="Cerrar">✕</button>'}${html}</div>`;
  const f=W.querySelector('input,.pri');if(f)f.focus();return W}
function tecla(e){e.stopPropagation();if(e.key==='Escape')cerrar(); // las flechas no deben mover la partida de atrás
  if(e.key==='Tab'){const F=[...W.querySelectorAll('button,input')].filter(x=>!x.disabled&&x.offsetParent);const a=F[0],z=F[F.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}}
const campo=(n,t,at,ay)=>`<label>${t}<input name="${n}" required ${at}>${ay?`<small>${ay}</small>`:''}</label>`;
const US='autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20"',NUEVA='type="password" autocomplete="new-password" minlength="8" maxlength="100"';
function formulario(html,hacer){const w=ventana(html),f=w.querySelector('form'),er=f.querySelector('.err'),b=f.querySelector('.pri'),t=b.textContent;
  f.onsubmit=async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true;b.textContent='Un momento…';er.textContent='';
    try{await hacer(Object.fromEntries(new FormData(f)))}catch(x){er.textContent=x.aviso||msg(x);b.disabled=false;b.textContent=t}}}
const iguales=o=>{if(o.clave!==o.clave2)throw Object.assign(Error('x'),{aviso:'Las dos contraseñas no son iguales.'})};
const usuarioOk=u=>{if(!/^[\p{L}\p{N}_.-]{3,20}$/u.test(u.normalize('NFC').trim()))throw Error('usuario-invalido')};
function vCrear(){formulario(`<h3 id="ctat">Crea tu cuenta</h3><p class="sub">Guarda tus partidas, puzzles, racha, logros y ajustes. No pedimos tu correo.</p>
  <form>${campo('usuario','Usuario',US)}${campo('clave','Contraseña',NUEVA,'Mínimo 8 caracteres. No uses la de otra página.')}${campo('clave2','Repite la contraseña',NUEVA)}
  <p class="err" role="alert"></p><div class="bs"><button class="pri">Crear cuenta</button><button type="button" class="lk" data-cta="entrar">Ya tengo cuenta</button></div></form>`,async o=>{
    usuarioOk(o.usuario);iguales(o);const cod=codigoNuevo();
    const r=await api('crear',{usuario:o.usuario,clave:await derivar(o.usuario,o.clave),recup:await derivar(o.usuario,limpiaCod(cod))});
    vCodigo(r,cod,'Tu cuenta está lista')})}
function vEntrar(){formulario(`<h3 id="ctat">Entra a tu cuenta</h3>
  <form>${campo('usuario','Usuario',US)}${campo('clave','Contraseña','type="password" autocomplete="current-password" maxlength="100"')}
  <p class="err" role="alert"></p><div class="bs"><button class="pri">Entrar</button><button type="button" data-cta="crear">Crear una cuenta nueva</button><button type="button" class="lk" data-cta="olvido">Olvidé mi contraseña</button></div></form>`,async o=>{
    usuarioOk(o.usuario);dentro(await api('entrar',{usuario:o.usuario,clave:await derivar(o.usuario,o.clave)}))})}
function vOlvido(){formulario(`<h3 id="ctat">Pon una contraseña nueva</h3><p class="sub">Necesitas el código de recuperación que te dimos al crear la cuenta. Si no lo tienes, pídele uno nuevo a quien te compartió esta página.</p>
  <form>${campo('usuario','Usuario',US)}${campo('cod','Código de recuperación','autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"')}${campo('clave','Contraseña nueva',NUEVA,'Mínimo 8 caracteres.')}${campo('clave2','Repite la contraseña',NUEVA)}
  <p class="err" role="alert"></p><div class="bs"><button class="pri">Cambiar contraseña</button><button type="button" class="lk" data-cta="entrar">Volver</button></div></form>`,async o=>{
    usuarioOk(o.usuario);iguales(o);const cod=codigoNuevo();
    const [clave,recup,recupNuevo]=await Promise.all([o.clave,limpiaCod(o.cod),limpiaCod(cod)].map(x=>derivar(o.usuario,x)));
    vCodigo(await api('recuperar',{usuario:o.usuario,clave,recup,recupNuevo}),cod,'Contraseña cambiada')})}
function vCodigo(r,cod,titulo){const w=ventana(`<h3 id="ctat">${titulo}</h3><p>Guarda este código. Es la <b>única</b> forma de volver a entrar si olvidas tu contraseña, y no lo vas a ver otra vez.</p>
  <div class="cod">${cod}</div><div class="bs"><button type="button" class="cop">Copiar código</button><button type="button" class="pri sig">Ya lo guardé</button></div>`,true);
  w.querySelector('.cop').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(`Jaque y Mate, cuenta ${r.nombre}. Código de recuperación: ${cod}`);b.textContent='✓ Copiado'}catch(x){getSelection().selectAllChildren(w.querySelector('.cod'));b.textContent='Selecciónalo y cópialo a mano'}};
  w.querySelector('.sig').onclick=()=>dentro(r)}
// si en este equipo quedó el progreso de otra cuenta, se pregunta antes de mezclarlo
function dentro(r){const de=ls.getItem('cuentaDe');
  if(de&&de!==r.nombre.toLowerCase()){const w=ventana(`<h3 id="ctat">Aquí hay progreso de otra cuenta</h3><p>En este equipo quedó guardado lo de <b>${esc(de)}</b>. ¿Qué hacemos?</p>
    <div class="bs"><button type="button" class="pri sin">Usar solo lo de ${esc(r.nombre)}</button><button type="button" class="con">Sumarlo a la cuenta de ${esc(r.nombre)}</button></div><p class="sub" style="margin:12px 0 0">Si eliges la primera, lo de ${esc(de)} se quita de este equipo. Lo que ya estaba en su cuenta no se pierde.</p>`,true);
    w.querySelector('.sin').onclick=()=>{limpiar();abrir(r)};w.querySelector('.con').onclick=()=>abrir(r);return}
  abrir(r)}
function limpiar(){window.uxSinFoto=true;for(const k of Object.keys(ls))if(!LOCAL.test(k)||/^(an2:.*|partidaViva|listaPartidas|autoListas|ultimaPGN|liToken|fotoInicio)$/.test(k))ls.removeItem(k)}
async function abrir(r){C={u:r.nombre,t:r.token};BASE=null;
  if(!escribir('cuenta',S(C))){C=null;ventana('<h3 id="ctat">No hay espacio en este navegador</h3><p>No pude guardar tu sesión. Libera espacio y entra de nuevo.</p>');return}
  escribir('cuentaDe',r.nombre.toLowerCase());ventana(`<h3 id="ctat">Hola, ${esc(r.nombre)}</h3><p>Estoy trayendo tu progreso…</p>`,true);
  try{await sync();location.reload()}catch(e){ventana(`<h3 id="ctat">Entraste, pero falta guardar</h3><p>${esc(msg(e))} Lo intento de nuevo solo; no tienes que hacer nada.</p><div class="bs"><button type="button" class="pri" data-cta="x">Entendido</button></div>`);refresca()}}
function vMenu(){if(!C)return vEntrar();ventana(`<h3 id="ctat">Cuenta de ${esc(C.u)}</h3><p class="sub cest">${esc(linea())}</p>
  <div class="bs"><button type="button" class="pri" data-cta="ya">Guardar ahora</button>${DUENO?'<button type="button" data-cta="amigo">Ayudar a alguien que olvidó su contraseña</button>':''}${DUENO||ls.getItem('cuentaPrueba')?'<button type="button" data-cta="debug">Modo debug</button>':''}<button type="button" data-cta="salir">Cerrar sesión</button><button type="button" class="lk" data-cta="borrar">Borrar mi cuenta</button></div>`)}
function vSalir(){const w=ventana(`<h3 id="ctat">Cerrar sesión</h3><p>¿Dejamos tu progreso en este equipo? Si es prestado o lo comparten, mejor quítalo. En tu cuenta queda guardado.</p><p class="err" role="alert"></p>
  <div class="bs"><button type="button" class="pri de">Cerrar y dejarlo aquí</button><button type="button" class="qu">Cerrar y quitarlo de este equipo</button></div>`);
  const fin=async quitar=>{const bs=[...w.querySelectorAll('button')];bs.forEach(b=>{b.disabled=true});
    // antes de quitar nada, tiene que estar todo guardado en la cuenta
    try{await sync();if(quitar&&!mismo(foto(),(await leerBase()).doc))await sync()}catch(e){if(quitar){w.querySelector('.err').textContent='No lo quité porque no pude guardarlo antes. '+msg(e);bs.forEach(b=>{b.disabled=false});return}}
    const t=C&&C.t;ls.removeItem('cuenta');ls.removeItem('cuentaFecha');C=null;if(quitar){limpiar();ls.removeItem('cuentaDe')}
    try{if(t)await api('salir',{},t)}catch(e){}
    try{await idb('readwrite',s=>s.delete('base'))}catch(e){}location.reload()};
  w.querySelector('.de').onclick=()=>fin(false);w.querySelector('.qu').onclick=()=>fin(true)}
// solo le aparece al dueño (lo decide el servidor, que además lo vuelve a comprobar)
function vAmigo(){const u=C.u;formulario(`<h3 id="ctat">Código nuevo para alguien</h3><p class="sub">Con ese código pone una contraseña nueva. Su código anterior deja de servir. Dáselo solo si estás seguro de que es esa persona.</p>
  <form>${campo('amigo','Usuario de esa persona','autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="20"')}${campo('clave','Tu contraseña','type="password" autocomplete="current-password" maxlength="100"','Para confirmar que eres tú.')}
  <p class="err" role="alert"></p><div class="bs"><button class="pri">Generar código</button><button type="button" class="lk" data-cta="menu">Volver</button></div></form>`,async o=>{
    usuarioOk(o.amigo);const cod=codigoNuevo(),[clave,recup]=await Promise.all([derivar(u,o.clave),derivar(o.amigo,limpiaCod(cod))]);
    const r=await api('codigo',{usuario:u,clave,amigo:o.amigo,recup},C&&C.t);
    const w=ventana(`<h3 id="ctat">Código para ${esc(r.nombre)}</h3><p>Mándaselo solo a esa persona. No lo vas a ver otra vez, pero puedes generar otro.</p><div class="cod">${cod}</div>
      <div class="bs"><button type="button" class="pri cop">Copiar mensaje con el código</button><button type="button" data-cta="x">Cerrar</button></div>`);
    w.querySelector('.cop').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(`Para entrar otra vez a Jaque y Mate, abre https://jaqueymate.pages.dev, pulsa Entrar y luego "Olvidé mi contraseña". Usuario: ${r.nombre}. Código: ${cod}`);b.textContent='✓ Copiado'}catch(x){getSelection().selectAllChildren(w.querySelector('.cod'));b.textContent='Selecciónalo y cópialo a mano'}}})}
function vBorrar(){const u=C.u;formulario(`<h3 id="ctat">Borrar mi cuenta</h3><p>Se borra del servidor la cuenta <b>${esc(u)}</b> con todo su progreso, y no se puede deshacer. Lo que hay en este equipo se queda.</p>
  <form><input type="hidden" name="usuario" value="${esc(u)}" autocomplete="username">${campo('clave','Escribe tu contraseña','type="password" autocomplete="current-password"')}<p class="err" role="alert"></p>
  <div class="bs"><button class="pri">Borrar para siempre</button><button type="button" data-cta="menu">Mejor no</button></div></form>`,async o=>{
    await api('borrar',{usuario:u,clave:await derivar(u,o.clave)},C.t);['cuenta','cuentaFecha','cuentaDe'].forEach(k=>ls.removeItem(k));C=null;
    try{await idb('readwrite',s=>s.delete('base'))}catch(e){}location.reload()})}
// --- modo debug: solo para el dueño (la acción "debug" del servidor lo comprueba cada vez que se abre). El panel está en datos/debug.js
// Modo de prueba (LS 'cuentaPrueba'): 'libre' = con tus datos y sin sincronizar; 'nuevo' = como quien entra por primera vez.
// Al empezar se copia todo a IndexedDB y al salir vuelve a quedar como estaba.
let cargaDbg=null;
function debugCarga(){return cargaDbg||(cargaDbg=new Promise((ok,ko)=>{const s=document.createElement('script');s.src='datos/debug.js?v='+document.getElementById('ver').textContent;s.onload=ok;s.onerror=()=>{s.remove();cargaDbg=null;ko(Error('red'))};document.body.append(s)}))}
async function vDebug(){try{await debugCarga();cerrar();window.debugAbrir()}catch(e){const p=W&&W.querySelector('.cest');if(p)p.textContent=msg(e)}}
const conLlave=f=>navigator.locks?navigator.locks.request('cuenta-sync',f):f();
const QUEDA=/^(an2:.*|cuentaPrueba|cuentaDebug)$/; // no se copian ni se borran: análisis guardados y las marcas del propio modo
const vaciar=()=>{for(const k of Object.keys(ls))if(!QUEDA.test(k))ls.removeItem(k)};
// después de cambiar todo, que nada de la página vieja escriba encima mientras se recarga
const recarga=()=>{window.uxSinFoto=true;Storage.prototype.setItem=()=>{};location.reload()};
window.debugPrueba={
  modo:()=>ls.getItem('cuentaPrueba')||'',
  async entrar(m){if(ls.getItem('cuentaPrueba'))return;
    if(C)await sync().catch(()=>{});
    await conLlave(async()=>{const d={};for(const k of Object.keys(ls))if(!QUEDA.test(k)&&k!=='fotoInicio')d[k]=ls.getItem(k);
      await idb('readwrite',s=>s.put({t:Date.now(),d},'prueba')); // si esto falla, no se toca nada
      if(!escribir('cuentaPrueba',m))throw Error('sin-espacio');
      if(m==='nuevo'){vaciar();ls.setItem('modo','simple');ls.setItem('guia','0')}});
    if(m==='nuevo')recarga();else pinta('prueba')},
  async salir(){await conLlave(async()=>{const m=ls.getItem('cuentaPrueba');if(!m)return;
      const s=await idb('readonly',s=>s.get('prueba'));
      // sin la copia (el navegador la borró): se queda la sesión y el progreso baja otra vez de la cuenta
      const d=s?s.d:m==='libre'&&C?{cuenta:S(C)}:{};
      if(!s)await idb('readwrite',s=>s.delete('base'));
      vaciar();for(const k in d)if(!escribir(k,d[k]))throw Error('sin-espacio');
      ls.removeItem('cuentaPrueba');await idb('readwrite',s=>s.delete('prueba')).catch(()=>{})});
    recarga()}};
function refresca(){try{window.uxRefreshHome&&window.uxRefreshHome()}catch(e){}}
const V={crear:vCrear,entrar:vEntrar,olvido:vOlvido,menu:vMenu,salir:vSalir,amigo:vAmigo,borrar:vBorrar,debug:vDebug,x:cerrar,ya:callado};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cta]');if(b){e.stopPropagation();V[b.dataset.cta]()}},true);
window.cuentaMenu=()=>C?vMenu():vCrear();
// para amigos y partidas en línea
window.cuentaUsuario=()=>C?C.u:null;
window.cuentaApi=(ruta,cuerpo)=>C?api(ruta,cuerpo||{},C.t):Promise.reject(Error('sin-sesion'));
window.cuentaMsg=msg;
refresca();if(C)callado();
if(ls.getItem('cuentaPrueba')||C&&ls.getItem('cuentaDebug'))debugCarga().catch(()=>{});
})();
