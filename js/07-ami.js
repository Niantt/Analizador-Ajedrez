
// ---------- amigos: solicitudes, tabla con Elo y logros, y quién está en línea (functions/api, rutas amigo*) ----------
(function(){
if(!window.cuentaApi)return; // navegador sin cuentas
const ls=localStorage,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RXU=/^[\p{L}\p{N}_.-]{3,20}$/u,yo=()=>window.cuentaUsuario(),ti=k=>(window.TI||{})[k]||'',id=n=>n.toLowerCase();
let D=null,deQuien=null,falla='',mandada='',andando=null,W=null,antes=null,abierto='',ultima=0,conocidas=null;
// lo que ven tus amigos: solo esto
function ficha(){let elo=null,logros=[];try{const N=window.eloEstimado();if(!N.need&&N.est)elo=Math.round(N.est)}catch(e){}
  try{logros=Object.keys(JSON.parse(ls.getItem('logros'))||{}).sort()}catch(e){}return {elo,logros}}
const nadie=()=>!D||!(D.amigos.length+D.recibidas.length+D.enviadas.length);
function pide(){return andando||(andando=traer().finally(()=>{andando=null}))}
async function traer(){const u=yo();if(u!==deQuien){D=null;if(window.torneosDatos)window.torneosDatos(null);mandada='';conocidas=null;deQuien=u}
  if(!u){falla='';pinta();return}
  ultima=Date.now();
  try{let f=ficha(),s=JSON.stringify(f),manda=!nadie()&&s!==mandada;
    let r=await window.cuentaApi('amigos',manda?{ficha:f}:{});if(yo()!==u)return;D=r;torneos(r);
    // la ficha solo se sube si hay alguien que pueda llegar a verla
    if(!manda&&s!==mandada&&!nadie()){r=await window.cuentaApi('amigos',{ficha:f});if(yo()!==u)return;D=r;torneos(r);manda=true}
    if(manda)mandada=s;falla='';avisa()}
  catch(e){falla=window.cuentaMsg(e)}
  pinta()}
const torneos=r=>{if(window.torneosDatos)window.torneosDatos(r.torneos||[])}; // vienen en la misma respuesta
function avisa(){const n=D.recibidas.filter(x=>conocidas&&!conocidas.includes(x));conocidas=D.recibidas;
  if(n.length&&!W&&window.toast){window.toast(`<button type="button" class="achn" data-am="abre">${ti('amigos')}<span><b>${esc(n[0])}</b> quiere ser tu amigo. Pulsa para responder.</span></button>`,n[0]+' quiere ser tu amigo');
    const t=document.getElementById('toast');if(t){t.style.pointerEvents='auto';setTimeout(()=>{t.style.pointerEvents=''},3200)}}}
const visto=a=>{if(a.jugando)return 'Jugando';if(a.enLinea)return 'En línea';if(!a.visto)return 'Sin entrar aún';const m=Math.max(1,Math.round((Date.now()-a.visto)/6e4));
  return m<60?`Hace ${m} min`:m<1440?`Hace ${Math.round(m/60)} h`:m<2880?'Ayer':m<43200?`Hace ${Math.round(m/1440)} días`:'Hace más de un mes'};
const punto=on=>`<span class="ampt${on?' si':''}" aria-hidden="true"></span>`;
// partidas en línea: retarAmigo abre el reto (o la partida que ya hay) y partidaCon dice si hay una en juego
const jugar=n=>{if(!window.retarAmigo)return '';const p=window.partidaCon&&window.partidaCon(n);return `<button type="button" class="pri jg" data-am="jugar" data-n="${esc(n)}">${p?'Seguir':'Jugar'}</button>`};
// marcador entre los dos (vs viene contado desde mi lado) y, si está jugando con otra persona, el botón para mirar (lo define la parte en línea)
const entre=a=>{const v=a.vs,m=a.jugando&&window.mirarAmigo;if(!v&&!m)return '';
  return `<div class="amv2">${v?`<span title="Partidas en línea entre ustedes">Ganaste <b class="g">${v.g}</b> · Perdiste <b class="p">${v.p}</b> · Tablas <b>${v.t}</b></span>`:'<span></span>'}${m?`<button type="button" data-am="mirar" data-n="${esc(a.nombre)}">Mirar</button>`:''}</div>`};
// --- cuadro del inicio
function caja(){const u=yo(),A=D?[...D.amigos].sort((a,b)=>b.enLinea-a.enLinea||(b.visto||0)-(a.visto||0)):[],on=A.filter(a=>a.enLinea).length,R=D?D.recibidas:[];
  const sub=!u?'Mira quién está en línea, su Elo y sus logros.':!D?(falla||'Buscando a tus amigos…'):!A.length?'Agrega a alguien con su usuario o mándale tu link.':on?`${on} en línea ahora`:'Ninguno en línea ahora';
  const it=R.map(n=>`<div class="it"><span class="w"><b>${esc(n)}</b><small>Quiere ser tu amigo</small></span><button type="button" class="pri" data-am="aceptar" data-n="${esc(n)}">Aceptar</button></div>`)
    .concat(A.map(a=>`<div class="it">${punto(a.enLinea)}<span class="w"><b>${esc(a.nombre)}</b><small>${visto(a)}${a.elo?` · Elo ${a.elo}`:''}</small></span>${jugar(a.nombre)}</div>`)).slice(0,4),to=u&&window.torneosCaja?window.torneosCaja():[];it.unshift(...to);
  return `<div class="amib"><div class="ami-t">${ti('amigos')}<div><b>Amigos</b><small>${esc(sub)}</small></div></div>
    <div class="bs">${A.length?'<button type="button" data-am="abre">Ver la tabla</button>':''}<button type="button"${A.length?'':' class="pri"'} data-am="agregar">Agregar amigo</button>${u?'<button type="button" data-to="lista">Torneos</button>':''}</div>${it.length?`<div class="ls">${it.join('')}</div>`:''}</div>`}
window.amigosBox=caja;
// --- ventana
const fila=(a,i)=>{const L=a.logros.map(x=>window.achDe&&window.achDe(x)).filter(Boolean),ab=!a.yo&&abierto===id(a.nombre)||a.yo&&abierto==='*';
  return `<div class="amf${a.yo?' yo':''}"><div class="amr"><span class="n">${i+1}</span><div class="q"><b>${esc(a.nombre)}</b><small>${a.yo?'Tú':punto(a.enLinea)+visto(a)}</small></div>
    <span class="e"><b>${a.elo||'?'}</b></span><span class="e"><button type="button" class="lgb" data-am="ver" data-n="${a.yo?'*':esc(id(a.nombre))}" aria-expanded="${ab}" aria-label="${L.length} logros de ${esc(a.nombre)}">${L.length}</button></span><span class="e">${a.yo?'':jugar(a.nombre)}</span></div>${a.yo?'':entre(a)}
    ${ab?`<div class="amd">${L.length?`<ul>${L.map(x=>`<li title="${esc(x[3])}">${ti(x[1])}${esc(x[2])}</li>`).join('')}</ul>`:`<p class="sub">Todavía no ${a.yo?'tienes':'tiene'} logros.</p>`}${a.yo?'':`<button type="button" data-am="quitar" data-n="${esc(a.nombre)}">Quitar de mis amigos</button>`}</div>`:''}</div>`};
function lista(){
  if(!D)return `<p class="sub">${esc(falla||'Buscando a tus amigos…')}</p>`;
  const T=[...D.amigos,{nombre:yo(),yo:true,...ficha()}].sort((a,b)=>(b.elo||0)-(a.elo||0)||b.logros.length-a.logros.length);
  return `${falla?`<p class="sub">${esc(falla)}</p>`:''}${D.recibidas.length?`<h3>Quieren ser tus amigos</h3>${D.recibidas.map(n=>`<div class="ams"><b>${esc(n)}</b><button type="button" class="pri" data-am="aceptar" data-n="${esc(n)}">Aceptar</button><button type="button" data-am="rechazar" data-n="${esc(n)}">Rechazar</button></div>`).join('')}`:''}
    ${D.amigos.length?`<h3>Tabla de amigos</h3><div class="amr amcab"><span></span><span class="q">Jugador</span><span>Elo</span><span class="g">Logros</span><span></span></div>${T.map(fila).join('')}<p class="sub">El Elo es el estimado de la app. Tus amigos solo ven tu usuario, tu Elo, tus logros y si estás en línea o jugando.</p>`
      :D.recibidas.length?'':'<p class="sub">Todavía no tienes amigos aquí. Cuando alguien acepte, verás su Elo, sus logros y si está en línea.</p>'}
    ${D.enviadas.length?`<h3>Esperando respuesta</h3>${D.enviadas.map(n=>`<div class="ams"><b>${esc(n)}</b><button type="button" data-am="cancelar" data-n="${esc(n)}">Cancelar</button></div>`).join('')}`:''}`}
const invitado=()=>{const n=ls.getItem('cuentaAmigo');return n&&RXU.test(n)?n:null};
function armar(){const u=yo(),inv=invitado();
  if(!u)tab='amigos';W.dataset.tab=tab;if(window.tituloYa)window.tituloYa();const pt=(k,t,h)=>`<button type="button" role="tab" aria-selected="${tab===k}" ${h}>${t}</button>`;
  W.innerHTML=`<div class="sbox"><div class="lgh"><h2 id="amt">Amigos</h2><button type="button" data-am="cierra">Cerrar</button></div>
   ${u?`<div class="amt" role="tablist">${pt('amigos','Amigos','data-am="tab"')}${pt('torneos','Torneos<i hidden></i>','data-to="lista"')}</div>`:''}
   ${tab==='torneos'?`<p class="av to-av" role="status"></p><div class="aml">${pone()}</div>`:u?`${inv&&id(inv)!==id(u)?`<div class="ams amv"><b>${esc(inv)} te invitó a ser amigos</b><button type="button" class="pri" data-am="invsi">Agregar</button><button type="button" data-am="invno">No, gracias</button></div>`:''}
    <form><input name="u" aria-label="Usuario de tu amigo" placeholder="Usuario de tu amigo" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="20" required><button class="pri">Agregar</button></form>
    <div class="avl"><button type="button" data-am="link">Invitar con un link</button><p class="av" role="status"></p></div><div class="aml">${lista()}</div>`
   :`<p>${inv?`<b>${esc(inv)}</b> te invitó a ser amigos. `:''}Con una cuenta puedes agregar amigos, ver quién está en línea y comparar su Elo y sus logros. No pedimos correo.</p><div class="ams" style="border:0;padding:0"><button type="button" class="pri" data-cta="crear">Crear cuenta</button><button type="button" data-cta="entrar">Ya tengo cuenta</button></div>`}</div>`;
  numT();const f=W.querySelector('form');if(f)f.onsubmit=e=>{e.preventDefault();pedir(f.u.value,f.u)}}
// segunda pestaña: la llena tor-js
let tab='amigos';const pone=()=>tab==='torneos'?window.torneosVista():lista();
function numT(){const i=W&&W.querySelector('.amt i'),n=window.torneosPend?window.torneosPend():0;if(i){i.textContent=n;i.hidden=!n}}
function abrir(foco,cual){tab=cual||(!foco&&D&&!D.recibidas.length&&window.torneosPend&&window.torneosPend()?'torneos':'amigos');if(!W){antes=document.activeElement;W=document.createElement('div');W.id='amigos';W.tabIndex=-1;W.setAttribute('role','dialog');W.setAttribute('aria-labelledby','amt');document.body.append(W);
    const d=document.getElementById('drawer');if(d&&!d.classList.contains('pinned'))d.classList.remove('open')}
  const rb=document.querySelector('#rail [data-rail="amigos"]'),y=rb?rb.getBoundingClientRect().top:0;
  W.style.setProperty('--amy',Math.max(8,Math.min(y-6,innerHeight-(tab==='torneos'?740:560)))+'px'); // a la altura de su botón, si cabe
  armar();(foco&&W.querySelector('form input')||W).focus({preventScroll:true});if(yo())pide()}
function cerrar(){if(!W)return;W.remove();W=null;abierto='';if(antes&&antes.isConnected)antes.focus({preventScroll:true})}
function aviso(t,mal){const p=W&&W.querySelector('.av');if(p){p.textContent=t;p.className='av '+(mal?'mal':'ok')}}
function pinta(){
  if(W){const l=W.querySelector('.aml');if(!!l!==!!yo())armar();else if(l){const a=document.activeElement,k=l.contains(a)&&(a.dataset.am||a.dataset.to||a.name),n=k&&a.dataset.n,h=pone();numT();
    if(l._h!==h){l.innerHTML=l._h=h;if(k){const b=[...l.querySelectorAll('button,input')].find(x=>(x.dataset.am||x.dataset.to||x.name)===k&&x.dataset.n===n),c=a.selectionStart;if(b){b.focus({preventScroll:true});if(b.type==='text')b.setSelectionRange(c,c)}}}}}
  document.querySelectorAll('#home .amib').forEach(x=>{const d=document.createElement('div');d.innerHTML=caja();x.replaceWith(d.firstChild)});
  const R=(D?D.recibidas.length:0)+(yo()&&window.torneosPend?window.torneosPend():0),on=D?D.amigos.filter(a=>a.enLinea).length:0,t=String(R||on||''),w=R?'Invitaciones sin responder':on?'En línea ahora':'';
  document.querySelectorAll('#rail [data-rail="amigos"] i,#mkami i').forEach(i=>{if(i.textContent!==t)i.textContent=t;i.title=w;i.classList.toggle('li',!R&&on>0)})}
async function pedir(n,campo){n=n.normalize('NFC').trim();if(!RXU.test(n))return aviso(window.cuentaMsg(Error('usuario-invalido')),true);
  aviso('Un momento…');
  try{const r=await window.cuentaApi('amigo-pedir',{usuario:n});
    aviso(r.ya?`${r.nombre} ya es tu amigo.`:r.aceptada?`¡Listo! ${r.nombre} y tú ya son amigos.`:`Solicitud enviada a ${r.nombre}. Cuando acepte, aparecerá en tu tabla.`);if(campo&&campo.isConnected)campo.value='';await despues();return true}
  catch(e){aviso(window.cuentaMsg(e),true)}}
// si justo había una consulta en camino, sus datos son de antes del cambio: se espera y se pide otra vez
async function despues(){if(andando)await andando;await pide()}
async function hacer(ruta,n,ok,b){if(b)b.disabled=true;try{const r=await window.cuentaApi(ruta,{usuario:n});if(ok)aviso(ok(r.nombre))}catch(e){aviso(window.cuentaMsg(e),true);falla=W?'':window.cuentaMsg(e)}
  await despues();if(b&&b.isConnected)b.disabled=false}
async function link(b){const url='https://jaqueymate.pages.dev/#amigo='+encodeURIComponent(yo()),texto=`Agrégame en Jaque y Mate, soy ${yo()}:`;
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:texto,url});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(`${texto} ${url}`);aviso('Link copiado. Mándaselo a tu amigo por donde quieras.')}catch(e){aviso(url)}}
const H={abre:(n,b)=>b.id==='mkami'&&W?cerrar():abrir(),tab:()=>abrir(false,'amigos'),agregar:()=>abrir(true),cierra:cerrar,
  jugar:n=>{cerrar();window.retarAmigo(n)},mirar:n=>{cerrar();window.mirarAmigo(n)},ver:n=>{abierto=abierto===n?'':n;pinta()},
  aceptar:(n,b)=>hacer('amigo-aceptar',n,x=>`¡Listo! ${x} y tú ya son amigos.`,b),rechazar:(n,b)=>hacer('amigo-quitar',n,()=>'Solicitud rechazada.',b),cancelar:(n,b)=>hacer('amigo-quitar',n,()=>'Solicitud cancelada.',b),
  quitar:(n,b)=>{if(!b.dataset.si){b.dataset.si=1;b.textContent=`¿Seguro? Pulsa otra vez para quitar a ${n}`;return}abierto='';hacer('amigo-quitar',n,x=>`${x} ya no está en tus amigos.`,b)},
  link:(n,b)=>link(b),invsi:async()=>{if(await pedir(invitado())){ls.removeItem('cuentaAmigo');const x=W&&W.querySelector('.amv');if(x)x.remove()}},invno:()=>{ls.removeItem('cuentaAmigo');armar()}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-am]');if(!b)return;e.stopPropagation();H[b.dataset.am](b.dataset.n,b)},true);
document.addEventListener('keydown',e=>{if(!W||document.getElementById('cuentam'))return;
  if(e.key==='Escape'){e.stopImmediatePropagation();cerrar()}else if(e.key.startsWith('Arrow')&&W.contains(e.target))e.stopImmediatePropagation()},true); // dentro del panel, las flechas no mueven la partida
// se cierra al tocar fuera, como Partidas y Aperturas
document.addEventListener('pointerdown',e=>{if(W&&!e.target.closest('#amigos,#cuentam,#toast,#avisos,#retom,#mkami,[data-rail="amigos"]'))cerrar()});
window.showAmigos=()=>W?cerrar():abrir();window.abrirAmigos=(cual,foco)=>abrir(foco,cual);window.cerrarAmigos=cerrar;window.amigosAviso=aviso;document.addEventListener('partidas-cambio',()=>pinta());window.amigosPinta=pinta;window.amigosPide=pide;window.amigosLista=()=>D?D.amigos:[];
// --- botón en el celular, siempre a la vista
const mh=document.getElementById('mkham');if(mh){const b=document.createElement('button');b.type='button';b.id='mkami';b.dataset.am='abre';b.innerHTML=ti('amigos')+'Amigos<i></i>';const w=document.createElement('div');w.id='mkbar';mh.before(w);w.append(b,mh)}
// --- link de invitación (#amigo=usuario): se recuerda mientras crea su cuenta
function deLink(){const m=/^#amigo=(.+)$/.exec(location.hash);if(!m)return;let n='';try{n=decodeURIComponent(m[1]).normalize('NFC')}catch(e){}
  history.replaceState(null,'',location.pathname+location.search);if(RXU.test(n)){ls.setItem('cuentaAmigo',n);abrir()}}
addEventListener('hashchange',deLink);deLink();
if(!W&&invitado()&&yo()&&id(invitado())!==id(yo()))abrir();
// con la ventana abierta se actualiza cada 45 s; si no, cada 2 min. Con la página oculta, cada 5 min hasta 3 horas (el título avisa)
let oculta=document.hidden?Date.now():0;document.addEventListener('visibilitychange',()=>{oculta=document.hidden?Date.now():0});
setInterval(()=>{if(navigator.onLine!==false&&yo()&&!(oculta&&Date.now()-oculta>108e5)&&Date.now()-ultima>(oculta?3e5:W?45e3:12e4)-2e3)pide()},5000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&yo()&&Date.now()-ultima>3e4)pide()});
window.uxRefreshHome&&window.uxRefreshHome();pide();
})();
