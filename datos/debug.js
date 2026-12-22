// Modo debug: lo carga index.html (script #cta-js) solo en la cuenta del dueño.
// El código es público como el resto de la página; lo que protege los datos es el servidor, que vuelve a comprobar quién lo abre.
(function(){
const ls=localStorage,P=window.debugPrueba,G=()=>window.debugPagina();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const REPO='niantt/analizador-ajedrez';
const POS=[
  ['Das mate en 1','6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'],
  ['Te dan mate','3r2k1/5ppp/8/8/8/8/P4PPP/6K1 w - - 0 1'],
  ['Tablas por ahogado (Dg6)','7k/8/5K2/8/8/8/8/6Q1 w - - 0 1'],
  ['Coronar un peón','8/P5k1/8/8/8/8/6K1/8 w - - 0 1'],
  ['Enrocar a los dos lados','r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1'],
  ['Capturar al paso','rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3']];

const st=document.createElement('style');st.textContent=`
#dbgb{position:fixed;right:52px;bottom:1px;z-index:124;min-height:0;height:20px;padding:0 9px;font-size:12px;line-height:1;border-radius:7px}
#dbgb.pru{background:var(--acc);color:var(--accfg);font-weight:700}
#dbg{position:fixed;right:8px;top:8px;bottom:28px;width:min(370px,calc(100vw - 16px));z-index:125;display:flex;flex-direction:column;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.55);font-size:14px}
#dbg .dh{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid var(--line)}
#dbg h3{margin:0;font:700 19px/1.2 var(--hfont)}
#dbg .db{overflow:auto;padding:0 14px 14px;overscroll-behavior:contain}
#dbg h4{margin:16px 0 6px;font:700 15px/1.3 var(--hfont)}
#dbg p{margin:0 0 8px;line-height:1.4;color:var(--mute)}
#dbg .f{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#dbg button,#dbg a.bt{min-height:34px;font-size:14px}
#dbg input,#dbg select{min-height:36px;font-size:14px;box-sizing:border-box;min-width:0}
#dbg .ver{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)}#dbg .ver:first-child{border-top:0}
#dbg .ver span{flex:1;min-width:0}#dbg .ver small{display:block;color:var(--mute)}#dbg .ver a{color:var(--ink);font-weight:700;text-underline-offset:3px;padding:8px 2px;white-space:nowrap}
#dbg table{width:100%;border-collapse:collapse}#dbg td{padding:4px 0;vertical-align:top;border:0}#dbg td:last-child{text-align:right;font-weight:600;overflow-wrap:anywhere}
#dbg pre{margin:0 0 8px;padding:8px;max-height:150px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.4 ui-monospace,Consolas,monospace;border:1px solid var(--line);border-radius:8px}
#dbg .av{min-height:1.4em;margin:8px 0 0;color:var(--ink);font-weight:600}#dbg .av:empty{display:none}`;document.head.append(st);

const B=document.createElement('button');B.type='button';B.id='dbgb';document.body.append(B);
let D=null,info=null;
const boton=()=>{const m=P.modo();B.textContent=m?'Modo de prueba':'Debug';B.classList.toggle('pru',!!m);B.title=m?'Nada de lo que hagas se guarda. Ábrelo para salir':'Abrir el modo debug'};
const cerrar=()=>{if(D){D.remove();D=null;B.focus({preventScroll:true})}};
const di=t=>{const a=D&&D.querySelector('.av');if(a)a.textContent=t};
const enLinea=()=>{const g=G().game;return !!(g&&g.online&&!g.over)};

function pinta(){const m=P.modo(),g=G();
  D.innerHTML=`<div class="dh"><h3>Modo debug</h3><button type="button" data-d="x" aria-label="Cerrar">✕</button></div><div class="db">
  <p class="av" role="status"></p>
  <h4>Modo de prueba</h4>${m?`<p>${m==='nuevo'?'Estás viendo la página como alguien que entra por primera vez.':'Juega, rompe y cambia lo que quieras.'} Al salir, todo vuelve a como estaba antes de empezar.</p><div class="f"><button type="button" class="pri" data-d="salir">Salir y recuperar lo mío</button>${m==='libre'?'<button type="button" data-d="logros">Desbloquear todos los logros</button>':''}</div>`
    :'<p>Prueba cosas sin tocar tu progreso. Vale para todas las pestañas de este navegador. Lo que hagas con amigos sí es real.</p><div class="f"><button type="button" class="pri" data-d="libre">Probar sin guardar</button><button type="button" data-d="nuevo">Ver como usuario nuevo</button></div>'}
  <h4>Versiones sin publicar</h4><p>Cada una se abre en otra dirección, así que ahí empiezas sin tus datos.</p><div class="vs"><p>Buscando…</p></div>
  <h4>Abrir una posición</h4><p>Empieza una partida desde ahí. Activa solo el modo de prueba, para que no cuente en tu Elo.</p>
  <div class="f">${POS.map((p,i)=>`<button type="button" data-d="pos" data-i="${i}">${p[0]}</button>`).join('')}</div>
  <form class="f" style="margin-top:8px"><input name="fen" placeholder="O pega un FEN" aria-label="FEN" autocomplete="off" spellcheck="false" style="flex:1 1 100%"><select name="color" aria-label="Juegas con"><option value="w">Con blancas</option><option value="b">Con negras</option></select><button>Abrir</button></form>
  <h4>Avisos y sonidos</h4><div class="f"><select class="sn" aria-label="Sonido">${g.SEV.map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join('')}</select><button type="button" data-d="son">Oír</button><button type="button" data-d="aviso">Ver aviso de logro</button></div>
  <h4>Estado</h4><table>${filas().map(([a,b])=>`<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('')}</table>
  <h4>Errores de esta visita</h4>${window.fallas.length?`<pre>${esc(window.fallas.join('\n'))}</pre>`:'<p>Ninguno.</p>'}
  <div class="f"><button type="button" data-d="copiar">Copiar informe</button><button type="button" data-d="limpia">Bajar la página de nuevo</button></div>
  <h4>Botón Debug</h4><p>Si lo ocultas, vuelve desde Cuenta, Modo debug.</p><div class="f"><button type="button" data-d="ocultar"${m?' disabled':''}>Ocultar el botón</button></div></div>`;
  D.querySelector('form').onsubmit=e=>{e.preventDefault();const f=e.target;abrirPos(f.fen.value.trim(),f.color.value)}}

const peso=()=>{let n=0;for(const k of Object.keys(ls))n+=k.length+(ls.getItem(k)||'').length;return (n/1e6).toFixed(1).replace('.',',')+' MB'};
function filas(){return [['Versión',G().v],...(info?[['Servidor',`responde en ${info.ms} ms`],['Cuentas',`${info.cuentas} de ${info.cupo}`],['Cuentas nuevas esta semana',info.nuevas],['Personas en línea',info.enLinea],['Partidas entre amigos ahora',info.jugando]]:[]),
  ['Pantalla',`${innerWidth} x ${innerHeight}`],['Guardado en este navegador',peso()]]}
const informe=()=>['Informe de Jaque y Mate',...filas().map(f=>f.join(': ')),'Modo de prueba: '+(P.modo()||'no'),navigator.userAgent,'','Errores:',...(window.fallas.length?window.fallas:['ninguno']),'',G().raTexto()].join('\n');

// cada rama con un PR abierto ya tiene su copia en Cloudflare Pages: <rama>.jaqueymate.pages.dev (hasta 28 letras)
const copiaDe=r=>`https://${r.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,28).replace(/^-|-$/g,'')}.jaqueymate.pages.dev/`;
let prs=null;
async function versiones(){let h;
  try{if(!prs){const r=await fetch(`https://api.github.com/repos/${REPO}/pulls?state=open&per_page=30`);if(!r.ok)throw 0;
      prs=(await r.json()).filter(p=>p.head.repo&&p.head.repo.full_name.toLowerCase()===REPO)}
    h=prs.map(p=>`<div class="ver"><span>${esc(p.title)}<small>PR ${+p.number}, ${new Date(p.updated_at).toLocaleDateString('es',{day:'numeric',month:'long'})}</small></span><a href="${esc(copiaDe(p.head.ref))}" target="_blank" rel="noopener">Probar</a></div>`).join('')||'<p>No hay ninguna: todo está publicado.</p>'}
  catch(e){h='<p>No pude pedir la lista a GitHub. Prueba en un rato.</p>'}
  const v=D&&D.querySelector('.vs');if(v)v.innerHTML=h}

async function probar(m){if(P.modo())return true;
  if(enLinea()){di('Termina primero tu partida con un amigo.');return false}
  await P.entrar(m);boton();return true}
async function abrirPos(fen,color){const {Chess,startGame}=G();let ok=false;
  try{const c=new Chess();ok=c.validate_fen(fen).valid&&/^[^kK]*k[^k]*$/.test(fen.split(' ')[0])&&/^[^K]*K[^K]*$/.test(fen.split(' ')[0])&&c.load(fen)&&!c.game_over()}catch(e){}
  if(!ok){di('Ese FEN no sirve, o la partida ya terminó en esa posición.');return}
  if(enLinea()){di('Termina primero tu partida con un amigo.');return}
  if(!await probar('libre'))return;
  cerrar();window.uxHideHome();window.uxExit();startGame({fen,color,elo:3200,level:8,style:'',fav:'',variant:'',tc:null})}

const A={
  x:cerrar,
  async libre(){if(await probar('libre')){pinta();versiones();di('Listo. Desde ahora nada se guarda.')}},
  async nuevo(){await probar('nuevo')},
  salir:()=>P.salir(),
  pos:b=>abrirPos(POS[b.dataset.i][1],'w'),
  son:()=>G().play(D.querySelector('.sn').value,true),
  aviso(){const g=G(),a=g.ACH[0];g.toast(`<button type="button" class="achn">${g.achIco(a[1])}<span><b>¡Logro desbloqueado!</b> ${esc(a[2])}</span></button>`)},
  logros(){const g=G();if(P.modo()!=='libre')return;ls.setItem('logros',JSON.stringify(Object.fromEntries(g.ACH.map(a=>[a[0],g.today()]))));cerrar();window.uxRefreshHome();window.showLogros()},
  async copiar(){try{await navigator.clipboard.writeText(informe());di('Informe copiado. Pégalo en el chat del proyecto.')}catch(e){di('El navegador no me dejó copiar.')}},
  // borra solo la copia de la página, no el progreso ni las fotos de los tableros
  async limpia(){if(navigator.onLine===false){di('Sin internet no puedo bajarla de nuevo.');return}
    for(const k of await caches.keys())if(k.startsWith('ajedrez-'))await caches.delete(k);
    const r=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(r)await r.unregister();location.reload()},
  ocultar(){ls.removeItem('cuentaDebug');cerrar();B.hidden=true}};

async function abrir(){if(D){cerrar();return}
  B.disabled=true;
  try{info=null;const t=performance.now();
    // en el modo de prueba ya se comprobó al entrar, y como usuario nuevo no hay sesión
    try{info=await window.cuentaApi('debug');info.ms=Math.round(performance.now()-t)}catch(e){if(!P.modo())throw e}
    if(!P.modo())ls.setItem('cuentaDebug','1');
    B.hidden=false;boton();D=document.createElement('div');D.id='dbg';D.setAttribute('role','dialog');D.setAttribute('aria-label','Modo debug');document.body.append(D);
    D.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')cerrar()}); // las flechas no mueven la partida de atrás
    D.addEventListener('click',async e=>{const b=e.target.closest('[data-d]');if(!b)return;
      try{await A[b.dataset.d](b)}catch(x){di(x.message==='sin-espacio'?'No hay espacio en este navegador para hacer eso.':'No se pudo: '+x.message)}});
    pinta();D.querySelector('[data-d="x"]').focus({preventScroll:true});versiones()}
  catch(e){if(e.message==='no-eres-dueno'||e.message==='sin-sesion'){ls.removeItem('cuentaDebug');B.hidden=true}
    else G().toast(esc(window.cuentaMsg(e)))}
  finally{B.disabled=false}}
B.onclick=abrir;window.debugAbrir=()=>{if(!D)abrir()};
B.hidden=!P.modo()&&!ls.getItem('cuentaDebug');boton();
})();
