
// ---------- torneos entre amigos: todos contra todos (functions/api/_torneos.js). Se ven en la segunda pestaña del panel de Amigos ----------
// Los datos llegan con la respuesta de "amigos" (window.torneosDatos), así no se hacen más peticiones de fondo.
(function(){
if(!window.cuentaApi||!window.abrirAmigos)return;
const ls=localStorage,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),ti=k=>(window.TI||{})[k]||'';
const TIEMPOS=[[180,2,'3 min + 2 s'],[300,0,'5 min'],[600,0,'10 min'],[900,10,'15 min + 10 s']],MAX=8;
const MSG={'no-hay-torneo':'Ese torneo ya no existe.','torneo-empezo':'Ese torneo ya empezó.','torneo-termino':'Ese torneo ya terminó.','torneo-jugada':'Esa partida ya se jugó.','torneo-pocos':'Hacen falta al menos 3 jugadores para empezar.',
  'torneo-jugadores':'Un torneo es de 3 a 8 jugadores, contándote a ti.','torneo-nombre':'Ponle un nombre de hasta 30 letras.','muchos-torneos':'Ya tienes 5 torneos abiertos. Termina alguno primero.','otra-partida':'Ya tienen otra partida empezada. Termínenla primero y luego jueguen la del torneo.',
  'no-son-amigos':'Solo puedes invitar a tus amigos.','muchos-intentos':'Hiciste muchos intentos seguidos. Espera un rato.'};
const msg=e=>MSG[e&&e.message]||window.cuentaMsg(e),plur=(n,a,b)=>`${n} ${n===1?a:b}`;
let L=null,sel='',nuevo=null,todas=false,seguro='';
const vistos=()=>{try{return JSON.parse(ls.getItem('torneosVistos'))||{}}catch(e){return {}}};
function ver(t){const v=vistos();if(!t||!t.dentro||v[t.id]===t.estado||!t.estado)return;v[t.id]=t.estado;
  // solo se recuerdan los que todavía salen en la lista
  for(const k in v)if(!L.some(x=>x.id===k))delete v[k];try{ls.setItem('torneosVistos',JSON.stringify(v))}catch(e){}}
const tc=t=>(TIEMPOS.find(x=>x[0]===t.base&&x[1]===t.inc)||[0,0,t.base/60+' min'])[2];
const media=n=>n%1?(n>=1?Math.floor(n):'')+'½':String(n);
function queda(t){const h=(t.vence-Date.now())/36e5;return h<=0?'último momento':h<1.5?'queda 1 hora':h<36?`quedan ${Math.round(h)} horas`:`quedan ${Math.round(h/24)} días`}

// --- posiciones: puntos; si empatan, lo que hicieron entre ellos; después, más ganadas. Si nada los separa, comparten el puesto
function tabla(t){const F=t.jugadores.map((j,i)=>({i,j,pts:0,pj:0,g:0,e:0,p:0}));
  const da=(b)=>b.res==='1-0'?[1,0]:b.res==='0-1'?[0,1]:[.5,.5];
  for(const x of t.juegos)if(x.res){const [a,b]=da(x);for(const [f,v] of [[F[x.b],a],[F[x.n],b]]){f.pts+=v;f.pj++;f[v===1?'g':v?'e':'p']++}}
  for(const f of F){const ig=F.filter(o=>o.pts===f.pts).map(o=>o.i);f.entre=0;
    for(const x of t.juegos)if(x.res&&ig.includes(x.b)&&ig.includes(x.n)){const [a,b]=da(x);if(x.b===f.i)f.entre+=a;if(x.n===f.i)f.entre+=b}}
  const cmp=(a,b)=>b.pts-a.pts||b.entre-a.entre||b.g-a.g;
  F.sort((a,b)=>cmp(a,b)||a.j.nombre.localeCompare(b.j.nombre));
  F.forEach((f,k)=>{f.pos=k&&!cmp(F[k-1],f)?F[k-1].pos:k+1});return F}
const ganan=t=>{const F=tabla(t);return F[0]&&F[0].pts?F.filter(f=>f.pos===1).map(f=>f.j.nombre):[]};
const junta=N=>N.length<2?N.join(''):N.slice(0,-1).join(', ')+' y '+N[N.length-1];
const mias=t=>t.juegos.filter(x=>x.b===t.yo||x.n===t.yo),faltan=t=>mias(t).filter(x=>!x.res).length;
function resumen(t){
  if(!t.dentro)return `${t.creador} te invita`;
  if(t.estado===0){const n=t.jugadores.filter(j=>j.estado===0).length;return n?`Falta que ${n===1?'responda 1 persona':`respondan ${n} personas`}`:'Faltan jugadores para empezar'}
  if(t.estado===2){const g=ganan(t);return g.length?(g.length>1?'Ganaron ':'Ganó ')+junta(g):'Terminó sin partidas'}
  const f=tabla(t).find(x=>x.i===t.yo),n=faltan(t);return `${f.pj?`Vas ${f.pos}.º · `:''}${n?`te ${n===1?'falta':'faltan'} ${plur(n,'partida','partidas')}`:'ya jugaste todas'}`}

// --- pantallas
const bot=(k,n,t,c='')=>`<button type="button"${c?` class="${c}"`:''} data-to="${k}" data-n="${esc(n)}">${t}</button>`;
const punto=on=>`<span class="ampt${on?' si':''}"${on?' title="En línea"':''}></span>`;
const invita=t=>`<div class="to-b">${bot('si',t.id,'Participar','pri')}${bot('no',t.id,'No, gracias')}</div>`;
function vista(){
  if(!L)return '<p class="sub">Buscando tus torneos…</p>';
  if(nuevo)return vNuevo();
  const t=sel&&L.find(x=>x.id===sel);if(t){ver(t);return vTorneo(t)}
  const A=L.filter(x=>x.estado<2),Z=L.filter(x=>x.estado===2);
  const it=t=>`<div class="ams"><b class="to-n">${esc(t.nombre)}<small>${esc(resumen(t))}</small></b>${bot('ver',t.id,'Ver',t.estado<2?'pri':'')}</div>`;
  return `${A.length?A.map(it).join(''):'<p>Juega con tus amigos todos contra todos: una partida contra cada uno, y gana quien sume más puntos.</p>'}
    <div class="to-b">${bot('nuevo','','Crear un torneo',A.length?'':'pri')}</div>${Z.length?`<h3>Terminados</h3>${Z.map(it).join('')}`:''}`}
function vNuevo(){const N=nuevo,am=window.amigosLista(),t=N.id&&L.find(x=>x.id===N.id);
  const hay=t?t.jugadores.filter(j=>j.estado<2):[],q=am.filter(a=>!hay.some(j=>j.nombre===a.nombre)),n=N.con.size+(t?hay.length:1);
  if(!t&&am.length<2)return `${bot('atras','','Volver','to-v')}<h3>Crear un torneo</h3><p>Hacen falta al menos 3 jugadores, y por ahora ${am.length?'solo tienes 1 amigo agregado':'no tienes amigos agregados'}. Agrega a alguien más y vuelve.</p><div class="to-b">${bot('amigos','','Agregar amigos','pri')}</div>`;
  return `${bot('atras','','Volver','to-v')}<h3>${t?'Invitar a más amigos':'Crear un torneo'}</h3>
   ${t?'':`<label class="to-l" for="to-nom">Nombre</label><input id="to-nom" name="to-nom" maxlength="30" autocomplete="off" value="${esc(N.nombre)}">
   <span class="to-l">Tiempo de cada jugador por partida</span><div class="to-t">${TIEMPOS.map((x,i)=>`<button type="button" data-to="tiempo" data-n="${i}" class="${i===N.t?'on':''}" aria-pressed="${i===N.t}">${x[2]}</button>`).join('')}</div>`}
   <span class="to-l">¿A quién invitas?</span><div class="to-q">${q.map(a=>`<label><input type="checkbox" name="to-c-${esc(a.nombre)}" data-toc="${esc(a.nombre)}"${N.con.has(a.nombre)?' checked':''}${!N.con.has(a.nombre)&&n>=MAX?' disabled':''}><span>${esc(a.nombre)}</span>${punto(a.enLinea)}</label>`).join('')||'<p class="sub">Todos tus amigos ya están en este torneo.</p>'}</div>
   <p class="sub">${n<3?'Elige por lo menos 2 amigos.':`Son ${n} jugadores: ${n*(n-1)/2} partidas en total, ${n-1} para cada uno.`}${n>=MAX?' Es el máximo.':''}</p>
   <div class="to-b"><button type="button" class="pri" data-to="crear"${(t?N.con.size:n>=3)&&!N.va?'':' disabled'}>${N.va?'Un momento…':t?'Invitar':'Crear e invitar'}</button></div>`}
function fJuego(t,x){const soyB=x.b===t.yo,r=t.jugadores[soyB?x.n:x.b],v=x.res==='1/2-1/2'?'Tablas':(x.res==='1-0')===soyB?'Ganaste':'Perdiste',re=window.retoCon?window.retoCon(r.nombre,t.nombre):'';
  const sub=x.res?`${v}${x.motivo==='salio'?': no se jugó porque alguien se salió':''}`:t.estado===2?'No se jugó':x.viva?'Partida en marcha':re==='rec'?'Te está llamando':re==='env'?'Esperando a que acepte':`${r.enLinea?'En línea':'No está en línea'} · juegas con ${soyB?'blancas':'negras'}`;
  return `<div class="ams to-j"><b class="to-n">${esc(r.nombre)}<small>${x.res||t.estado===2?'':punto(r.enLinea)}${sub}</small></b>${x.res||t.estado===2||re==='env'?'':`<button type="button" class="pri" data-to="jugar" data-n="${esc(t.id)}" data-r="${esc(r.nombre)}">${x.viva?'Seguir':'Jugar'}</button>`}</div>`}
function vTorneo(t){const F=t.estado?tabla(t):[],M=mias(t).sort((a,b)=>!!a.res-!!b.res||b.viva-a.viva),hechas=t.juegos.filter(x=>x.res).length,g=t.estado===2?ganan(t):[];
  const est=t.estado===0?'Esperando respuestas':t.estado===2?'Terminado':`${hechas} de ${t.juegos.length} partidas · ${queda(t)}`;
  const fila=f=>`<div class="amf${f.i===t.yo?' yo':''}"><div class="amr to-f"><span class="n">${f.pos}</span><div class="q"><b>${esc(f.j.nombre)}</b>${f.j.estado===3||f.i===t.yo?`<small>${f.j.estado===3?'Se salió':'Tú'}</small>`:''}</div><span class="e">${f.g}</span><span class="e">${f.e}</span><span class="e">${f.p}</span><span class="e"><b>${media(f.pts)}</b></span></div></div>`;
  const otras=t.juegos.filter(x=>x.b!==t.yo&&x.n!==t.yo).sort((a,b)=>b.viva-a.viva||!!b.res-!!a.res);
  const quitar=(k,txt,si)=>bot(k,t.id,seguro===k+t.id?si:txt,'to-s');
  return `${bot('atras','','Todos los torneos','to-v')}<h3 class="to-h">${esc(t.nombre)}</h3><p class="sub">${est} · ${tc(t)} por jugador</p>
   ${g.length?`<div class="to-g">${ti('corona')}<span>${t.yo>=0&&g.includes(t.jugadores[t.yo].nombre)?g.length>1?`Primer lugar compartido: ${esc(junta(g))}`:'¡Ganaste el torneo!':`${g.length>1?'Ganaron':'Ganó'} <b>${esc(junta(g))}</b>`}</span></div>`:''}
   ${!t.dentro?`<p><b>${esc(t.creador)}</b> te invita. Se juega una partida contra cada participante, cuando los dos puedan, durante 7 días. Los demás verán tu usuario y si estás en línea.</p>${invita(t)}`:''}
   ${t.estado===0?`<div class="to-q">${t.jugadores.map(j=>`<div><span>${esc(j.nombre)}</span><small>${j.estado===1?'Participa':j.estado===2?'No puede':'Sin responder'}</small></div>`).join('')}</div>
     ${t.mio?`<p class="sub">Empieza solo cuando respondan todos. También puedes empezar con quienes ya aceptaron, si son al menos 3.</p><div class="to-b">${t.jugadores.filter(j=>j.estado===1).length>2?bot('empezar',t.id,'Empezar ya','pri'):''}${bot('invitar',t.id,'Invitar a más')}</div>`:t.dentro?`<p class="sub">Empieza cuando respondan todos o cuando ${esc(t.creador)} lo decida.</p>`:''}`
   :`<div class="amr to-f amcab"><span></span><span class="q">Jugador</span><span title="Ganadas">G</span><span title="Empatadas">E</span><span title="Perdidas">P</span><span>Puntos</span></div>${F.map(fila).join('')}
     ${M.length?`<h3>Tus partidas</h3>${M.map(x=>fJuego(t,x)).join('')}`:''}
     ${otras.length?`<button type="button" class="to-v" data-to="todas" aria-expanded="${todas}">${todas?'Ocultar las demás partidas':'Ver las demás partidas'}</button>${todas?`<div class="to-q">${otras.map(x=>`<div><span>${esc(t.jugadores[x.b].nombre)} y ${esc(t.jugadores[x.n].nombre)}</span>${x.viva&&x.partida&&window.mirarPartida?bot('mirar',x.partida,'Mirar'):`<small>${x.res?x.res==='1/2-1/2'?'Tablas':'Ganó '+esc(t.jugadores[x.res==='1-0'?x.b:x.n].nombre):x.viva?'Jugando ahora':t.estado===2?'No se jugó':'Pendiente'}</small>`}</div>`).join('')}</div>`:''}`:''}
     <p class="sub">Ganar vale 1 punto y empatar, medio. Si hay empate en puntos, cuenta lo que hicieron entre ellos.</p>`}
   ${t.dentro&&t.estado<2?`<div class="to-b">${t.mio?quitar('cerrar',t.estado?'Terminar ahora':'Cancelar el torneo',t.estado?'¿Seguro? Lo que falta no contará':'¿Seguro? Se borra para todos'):''}${t.mio&&!t.estado?'':quitar('salir','Salirme',t.estado?'¿Seguro? Pierdes lo que te falta':'¿Seguro? Pulsa otra vez')}</div>`:''}`}
window.torneosVista=vista;

// --- inicio, número del botón Amigos y avisos flotantes
const inv=()=>(L||[]).filter(t=>!t.dentro);
window.torneosPend=()=>inv().length;
window.torneosCaja=()=>(L||[]).filter(t=>t.estado<2).map(t=>`<div class="it">${ti('logros')}<span class="w"><b>${esc(t.nombre)}</b><small>${esc(resumen(t))}</small></span>${bot('ver',t.id,'Ver','pri')}</div>`);
window.torneosAvisos=()=>{const v=vistos();return (L||[]).filter(t=>!t.dentro?v[t.id]!==0:t.estado&&(v[t.id]||0)<t.estado).map(t=>`<div class="av-c${t.dentro?'':' nue'}" role="alert"><span>${!t.dentro?`<b>${esc(t.creador)}</b> te invita a un torneo<small>${esc(t.nombre)} · ${tc(t)} por jugador</small>`
  :t.estado===1?`Empezó <b>${esc(t.nombre)}</b><small>Te ${faltan(t)===1?'toca':'tocan'} ${plur(faltan(t),'partida','partidas')}</small>`:`Terminó <b>${esc(t.nombre)}</b><small>${esc(resumen(t))}</small>`}</span><span class="av-b">${bot('ver',t.id,'Ver','pri')}<button type="button" class="av-x" data-to="x" data-n="${esc(t.id)}" aria-label="Cerrar aviso">✕</button></span></div>`)};
window.torneoDe=id=>{const t=(L||[]).find(t=>t.juegos.some(x=>x.partida===id));return t?t.id:''};

// --- datos
let firma='';
function pon(T){L=T;const f=JSON.stringify(T);if(f===firma)return;firma=f;pinta()}
function pinta(){window.amigosPinta();if(window.avisosPinta)window.avisosPinta()}
window.torneosDatos=T=>{L=T;firma=JSON.stringify(T||null);if(window.avisosPinta)window.avisosPinta()}; // quien llama ya va a pintar el panel
let pide=0;
function refresca(){clearTimeout(pide);pide=setTimeout(()=>{if(window.cuentaUsuario())window.cuentaApi('torneos').then(r=>pon(r.torneos)).catch(()=>{})},700)}
// al empezar o terminar una partida cambia la tabla
document.addEventListener('partidas-cambio',()=>{if((L||[]).some(t=>t.estado===1&&t.dentro))refresca()});
async function manda(ruta,o,b){if(b)b.disabled=true;
  try{const r=await window.cuentaApi(ruta,o);if(r.torneos)pon(r.torneos);window.amigosAviso('');return r}
  catch(e){window.amigosAviso(msg(e),true);if(/^(no-hay-)?torneo/.test(e.message))refresca();return null}
  finally{if(b&&b.isConnected)b.disabled=false}}
const abre=()=>window.abrirAmigos('torneos'),dos=(k,n)=>{if(seguro===k+n){seguro='';return true}seguro=k+n;pinta();return false};
const H={
  ver:n=>{sel=n;nuevo=null;todas=false;seguro='';abre();ver((L||[]).find(t=>t.id===n));pinta()},
  x:n=>{const t=L.find(t=>t.id===n);if(!t)return;if(t.dentro)ver(t);else{const v=vistos();v[n]=0;try{ls.setItem('torneosVistos',JSON.stringify(v))}catch(e){}}pinta()},
  lista:()=>{const A=(L||[]).filter(t=>t.estado<2);nuevo=null;seguro='';sel=A.length===1?A[0].id:'';abre()}, // con uno solo en marcha se entra directo
  atras:()=>{if(nuevo)nuevo=null;else sel='';seguro='';window.amigosAviso('');pinta()},
  nuevo:()=>{nuevo={id:'',nombre:('Torneo de '+window.cuentaUsuario()).slice(0,30),t:2,con:new Set()};window.amigosAviso('');pinta()},
  invitar:n=>{nuevo={id:n,nombre:'',t:2,con:new Set()};window.amigosAviso('');pinta()},
  amigos:()=>{nuevo=null;window.abrirAmigos('amigos',true)},
  tiempo:n=>{nuevo.t=+n;pinta()},
  crear:async()=>{const N=nuevo,x=TIEMPOS[N.t];if(N.va)return;N.va=true;pinta();
    const r=await manda(N.id?'torneo-invitar':'torneo-crear',{id:N.id||undefined,nombre:N.nombre,base:x[0],inc:x[1],amigos:[...N.con]});N.va=false;
    if(r&&nuevo===N){sel=N.id||r.id;nuevo=null;window.amigosAviso(N.id?'Invitaciones enviadas.':'Listo. Tus amigos ya tienen la invitación.')}pinta()},
  si:async(n,b)=>{if(await manda('torneo-responder',{id:n,si:true},b)){sel=n;pinta()}},
  no:async(n,b)=>{if(await manda('torneo-responder',{id:n},b)){sel='';pinta()}},
  empezar:(n,b)=>manda('torneo-accion',{id:n,que:'empezar'},b),
  cerrar:(n,b)=>{if(dos('cerrar',n))manda('torneo-accion',{id:n,que:'cerrar'},b)},
  salir:(n,b)=>{if(dos('salir',n))manda('torneo-accion',{id:n,que:'salir'},b)},
  todas:()=>{todas=!todas;pinta()},
  mirar:n=>{window.cerrarAmigos();window.mirarPartida(n)},
  jugar:async(n,b)=>{b.disabled=true;try{await window.torneoJugar(n,b.dataset.r);window.cerrarAmigos()}catch(e){window.amigosAviso(msg(e),true);refresca()}if(b.isConnected)b.disabled=false}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-to]');if(!b||b.disabled||!Object.prototype.hasOwnProperty.call(H,b.dataset.to))return;e.stopPropagation();H[b.dataset.to](b.dataset.n,b)},true);
document.addEventListener('input',e=>{if(!nuevo)return;const c=e.target;if(c.id==='to-nom')nuevo.nombre=c.value;
  else if(c.dataset&&c.dataset.toc){nuevo.con[c.checked?'add':'delete'](c.dataset.toc);pinta()}});
})();
