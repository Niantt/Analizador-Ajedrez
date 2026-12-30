async function avBucle(){if(AVON||!onYo())return;
  if(!avRato()){if(onVivo()||Date.now()-OCULTA>108e5||Date.now()-AVLENTO<58000||navigator.onLine===false)return;AVLENTO=Date.now();AVON=true;
    try{const v=AVGEN,o=await cuentaApi('partida-avisos',{firma:''});if(v===AVGEN&&!onVivo()&&o.firma!==AVF){AVF=o.firma;avAplica(o)}}catch(e){}finally{AVON=false}return}
  AVON=true;
  try{while(onYo()&&!onVivo()&&avRato()){
    try{const v=AVGEN,o=await Promise.race([cuentaApi('partida-avisos',{firma:AVF}),new Promise(k=>{AVDESP=k})]);AVERR=0;if(onVivo())break;if(v!==AVGEN)continue; // salió antes de mi último cambio: ya es vieja
      if(o.firma!==AVF){AVF=o.firma;avAplica(o)}}
    catch(e){if(e.message==='sin-sesion')break;AVERR++;await onEspera(Math.min(300,5*2**AVERR)*1000)}}}
  finally{AVON=false}}
function avAplica(o){const antes=AVI;AVI=o;
  for(const r of o.recibidos){const k=r.nombre+r.fecha;if(!AVSON.has(k)){AVSON.add(k);try{play('logro')}catch(e){}}}
  for(const r of o.revisar||[]){const k='v'+r.id+r.fecha;if(!AVSON.has(k)){AVSON.add(k);try{play('logro')}catch(e){}}}
  for(const r of antes.enviados)if(AVESP.has(r.nombre)&&!o.enviados.some(x=>x.nombre===r.nombre)){AVESP.delete(r.nombre);
    const p=o.partidas.find(x=>x.activa&&x.rival===r.nombre);if(p){onAbrir(p.id);return}
    toast(`<b>${esc(r.nombre)}</b> no puede jugar ahora.`)}
  // una partida cancelada antes de empezar no necesita aviso
  for(const p of o.partidas)if(!p.activa&&p.n<2)cuentaApi('partida-ver',{id:p.id,visto:true}).catch(()=>{});
  avPinta();document.dispatchEvent(new Event('partidas-cambio'))}
function avPinta(){let c=$('avisos');const L=[];
  if(onYo()&&!onVivo()){
    for(const r of AVI.recibidos){const k='r'+r.nombre+r.fecha;if(AVNO.has(k))continue;const mio=r.color==='r'?'color al azar':r.color==='w'?'juegas con negras':'juegas con blancas';
      L.push(`<div class="av-c nue" role="alert"><span><b>${esc(r.nombre)}</b> ${r.torneo?'te llama a jugar':'te invita a jugar'}<small>${r.torneo?esc(r.torneo)+' · ':''}${onTc(r)} · ${mio}</small></span><span class="av-b"><button type="button" class="pri" data-on="si" data-n="${esc(r.nombre)}">Jugar</button><button type="button" data-on="no" data-n="${esc(r.nombre)}">Ahora no</button></span></div>`)}
    for(const r of AVI.revisar||[]){if(AVNO.has('v'+r.id+r.fecha)||JU&&JU.id===r.id)continue;
      L.push(`<div class="av-c nue" role="alert"><span><b>${esc(r.nombre)}</b> te invita a revisar su partida<small>Los dos ven y mueven el mismo tablero</small></span><span class="av-b"><button type="button" class="pri" data-ju="unirme" data-id="${esc(r.id)}">Unirme</button><button type="button" data-ju="no" data-id="${esc(r.id)}" data-k="${esc('v'+r.id+r.fecha)}">Ahora no</button></span></div>`)}
    for(const r of AVI.enviados){if(!AVESP.has(r.nombre))continue;
      L.push(`<div class="av-c"><span><i class="av-g"></i>Esperando a <b>${esc(r.nombre)}</b><small>${onTc(r)}. Si no tiene la app abierta, la verá al entrar.</small></span><span class="av-b"><button type="button" data-on="cancela" data-n="${esc(r.nombre)}">Cancelar</button></span></div>`)}
    for(const p of AVI.partidas){const k=p.id+p.n+p.activa;if(AVNO.has(k)||!p.activa&&(AVI.revisar||[]).some(r=>r.id===p.id&&!AVNO.has('v'+r.id+r.fecha))||!p.activa&&(p.n<2||AVISTA.has(p.id))||p.activa&&!p.teToca&&!p.base&&p.n>=2)continue;
      L.push(`<div class="av-c"><span>${p.activa?`Tu partida con <b>${esc(p.rival)}</b><small>${p.teToca?'Te toca jugar':'Le toca a '+esc(p.rival)} · ${onTc(p)}</small>`:`Terminó tu partida con <b>${esc(p.rival)}</b><small>Mira cómo acabó y analízala</small>`}</span><span class="av-b"><button type="button" class="pri" data-on="abre" data-id="${p.id}">${p.activa?'Seguir':'Ver'}</button><button type="button" class="av-x" data-on="x" data-k="${esc(k)}" aria-label="Cerrar aviso">✕</button></span></div>`)}}
  if(onYo()&&!onVivo()&&window.torneosAvisos)L.push(...window.torneosAvisos());
  if(!L.length){if(c)c.remove();tiTarjetas();return}
  if(!c){c=document.createElement('div');c.id='avisos';document.body.append(c)}
  const h=L.join('');if(c.dataset.h!==h){c.dataset.h=h;c.innerHTML=h;tiTarjetas()}}
function retoFuera(l,n){AVI={...AVI,[l]:AVI[l].filter(x=>x.nombre!==n)};avCambia();avPinta();document.dispatchEvent(new Event('partidas-cambio'))}
function retoCierra(){const m=$('retom');if(m){const a=m._antes;m.remove();if(a&&a.isConnected)a.focus()}}
async function retoManda(n,base,inc,color){return retoListo(await cuentaApi('reto-crear',{usuario:n,base,inc,color}),base,inc,color)}
async function retoListo(r,base,inc,color,torneo){retoCierra();
  if(r.partida){await onAbrir(r.partida);return}
  AVESP.add(r.nombre);AVI={...AVI,enviados:[...AVI.enviados.filter(x=>x.nombre!==r.nombre),{nombre:r.nombre,color,base,inc,fecha:Date.now(),torneo}]};avCambia();avPinta();avBucle()}
function retarAmigo(nombre){const p=partidaCon(nombre);if(p){onAbrir(p.id);return}
  const rec=AVI.recibidos.find(x=>igualN(x.nombre,nombre)),env=AVI.enviados.find(x=>igualN(x.nombre,nombre));
  let T=String(LS.get('amTiempo','10+0')),C=LS.get('amColor','r');if(!ONTC.some(x=>x.join('+')===T))T='10+0';
  retoCierra();const m=document.createElement('div');m.id='retom';m._antes=document.activeElement;
  const tc=ONTC.map(([a,i])=>`<button type="button" data-t="${a}+${i}">${a?tcTxt({b:a*60,i}):'Sin tiempo'}</button>`).join(''),
    co=[['w','Blancas',`<img src="${PIECES.wK}" alt="">`],['r','Al azar','<b>?</b>'],['b','Negras',`<img src="${PIECES.bK}" alt="">`]].map(([v,t,i])=>`<button type="button" data-col="${v}">${i}${t}</button>`).join('');
  m.innerHTML=`<div class="rm" role="dialog" aria-modal="true" aria-labelledby="rmt"><button type="button" class="av-x" data-on="cierra" aria-label="Cerrar">✕</button><h3 id="rmt">Jugar con ${esc(nombre)}</h3>
    ${rec?`<p class="rm-r"><b>${esc(rec.nombre)}</b> ya te invitó: ${onTc(rec).toLowerCase()}. <button type="button" class="pri" data-on="si" data-n="${esc(rec.nombre)}">Aceptar y jugar</button></p>`:''}
    <span class="rm-l">Tiempo para cada uno</span><div class="rm-o" data-g="t">${tc}</div><span class="rm-l">Juegas con</span><div class="rm-o c3" data-g="col">${co}</div>
    <p class="rm-e" role="alert"></p><button type="button" class="pri big rm-i">${env?'Cambiar la invitación':'Invitar a jugar'}</button>${env?`<button type="button" class="rm-c" data-on="cancela" data-n="${esc(env.nombre)}">Cancelar la invitación que le mandaste</button>`:''}</div>`;
  const pon=()=>{m.querySelectorAll('[data-t],[data-col]').forEach(b=>{const on=b.dataset.t?b.dataset.t===T:b.dataset.col===C;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})};pon();
  m.addEventListener('click',async e=>{const b=e.target.closest('button');if(e.target===m){retoCierra();return}if(!b)return;
    if(b.dataset.t){T=b.dataset.t;pon()}else if(b.dataset.col){C=b.dataset.col;pon()}
    else if(b.classList.contains('rm-i')){LS.set('amTiempo',T);LS.set('amColor',C);const [a,i]=T.split('+').map(Number),t=b.textContent;b.disabled=true;b.textContent='Un momento…';
      try{await retoManda(nombre,a*60,i,C)}catch(x){m.querySelector('.rm-e').textContent=ONMSG[x.message]||onMsg(x);b.disabled=false;b.textContent=t}}});
  m.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')retoCierra();
    if(e.key==='Tab'){const F=[...m.querySelectorAll('button')].filter(x=>!x.disabled),a=F[0],z=F[F.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
  document.body.append(m);m.querySelector(rec?'.rm-r .pri':'.rm-i').focus()}
function partidaCon(n){const p=AVI.partidas.find(x=>x.activa&&igualN(x.rival,n));return p?{id:p.id,teToca:p.teToca}:null}
async function onAbrir(id){if(onAbriendo===id)return;onAbriendo=id;
  try{const S=await cuentaApi('partida-ver',{id});if(!S.activa&&S.motivo==='cancelada'){onFuera(id);avPinta();toast('Esa partida se canceló.');return}onEmpieza(S)}catch(e){onErr(e)}finally{onAbriendo=''}}
function onEmpieza(S){if(game&&!game.over&&!game.lesson)saveLive();clearTimeout(reviewT);retoCierra();
  if(window.uxHideHome)window.uxHideHome();if(window.uxExit)window.uxExit();for(const i of ['stats','logros','themes']){const e=$(i);if(e)e.classList.add('hid')}
  for(const d of ['drawer','odrawer']){const e=$(d);if(e&&!e.classList.contains('pinned'))e.classList.remove('open')}{const n=$('livenote');if(n)n.remove()}
  olTok++;PRE=null;PREQ=[];PZN='';prac=null;gs=null;idea=null;exStack=[];LIVEREV=false;
  const fen=new Chess().fen(),tc=S.base?{b:S.base,i:S.inc}:null;
  game={t0:S.creada,opts:{fen,color:S.color,tc,online:1,rival:S.rival},style:'',fav:'',variant:'',fen0:fen,fen,color:S.color,level:8,elo:0,lesson:null,retry:null,sans:[],stack:[],ev:null,busy:false,hints:0,errs:0,
    cnt:{inac:0,mist:0,blun:0},clk:clkNew(tc),online:{id:S.id,rival:S.rival,mira:S.nombres||null,rev:0,us:[],S,pend:'',vi:performance.now()}};
  const G=game;flipped=S.color==='b';onRehace(G,S.jugadas?S.jugadas.split(' '):[]);
  if(S.activa&&!G.sans.length&&!S.nombres)play('start');if(S.activa&&G.sans.length<2&&!S.nombres)tiAviso('Empieza tu partida con '+S.rival,'partida');onAplica(G,S);avPinta();document.dispatchEvent(new Event('partidas-cambio'));if(S.activa)onBucle(G)}
function onVista(G,mv){G.pk=null;G.liveV=G.liveT=null;trySt=G.over?null:{fen:G.fen,best:'',sel:null,fails:0,game:true};view={fen:G.fen,hl:mv||null,trying:!G.over,marks:{},arrows:''}}
function onRehace(G,us){const g=new Chess(G.fen0);let mv=null;for(const u of us)mv=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})||mv;
  G.sans=g.history();G.fen=g.fen();G.online.us=us;PRE=null;PREQ=[];onVista(G,mv);draw()}
function onJuega(G,u){const g=new Chess(G.fen),mv=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!mv)return null;
  lvDrop();G.fen=g.fen();G.sans.push(mv.san);G.online.us.push(u);onVista(G,mv);draw();animate(mv.from,mv.to,mv);return mv}
// lo que llega del servidor
function onAplica(G,S){const O=G.online;if(game!==G||G.over||S.rev<O.rev)return;const us=S.jugadas?S.jugadas.split(' '):[],cur=O.us;O.rev=S.rev;
  if(O.pend&&us.length<cur.length)return; // todavía no llega mi jugada
  let mia=true;
  if(us.length<cur.length||cur.some((u,i)=>u!==us[i]))onRehace(G,us);
  else for(const u of us.slice(cur.length)){const c=G.fen.split(' ')[1];if(!onJuega(G,u)){onRehace(G,us);break}if(c!==G.color)mia=false}
  if(document.hidden&&!O.mira&&S.activa&&S.tablas&&S.tablas!==G.color&&!(O.S&&O.S.tablas===S.tablas))tiAviso(O.rival+' te ofrece tablas','partida');
  O.pend='';O.S=S;O.fuera=S.rivalHace!=null&&S.rivalHace>130000;
  if(G.clk){const C=G.clk,L=S.relojes?S.relojes.split(' '):[],b=G.opts.tc.b*1000;C.sn=[[b,b]];L.forEach((x,i)=>{const y=C.sn[i].slice();y[i%2]=+x*100;C.sn.push(y)});onReloj(C,S.w,S.b)}
  onDicho(G,S);if(!S.activa){onFin(G,S);return}
  if(!mia&&!O.mira){O.vi=performance.now();if(document.hidden)tiAviso('Te toca contra '+O.rival,'partida');runPremove(G)}
  onDi(G);draw()}
function onReloj(C,w,b){C.w=C.w0=w;C.b=C.b0=b;C.at=performance.now()}
// solo dibuja: quien decide si se acabó el tiempo es el servidor
function onTic(G){const C=G.clk,s=onLado(G);if(s&&C.at){C[s]=Math.max(0,C[s+'0']-(performance.now()-C.at));if(s===G.color&&!G.online.mira&&!C.av[s]&&C[s]<=clkLow(G)){C.av[s]=1;play('lowtime')}}clkPaint()}
function onDi(G,extra){const O=G.online,S=O.S,r=`<b>${esc(O.rival)}</b>`,mio=G.fen.split(' ')[1]===G.color,n=G.sans.length,u=n?`<b>${esc(es(G.sans[n-1]))}</b>`:'';let t;
  if(O.mira){const N=c=>`<b>${esc(O.mira[c])}</b>`,q=G.fen.split(' ')[1];
    t=`Estás mirando a ${N(G.color)} contra ${N(G.color==='w'?'b':'w')}, ${G.clk?tcTxt(G.opts.tc):'sin tiempo'}.<span class="line">${n?`${N(q==='w'?'b':'w')} jugó ${u}. `:''}Le toca a ${N(q)}.</span>`}
  else if(!n)t=`Partida con ${r}, ${G.clk?tcTxt(G.opts.tc):'sin tiempo'}. Juegas con ${G.color==='w'?'blancas: empiezas tú':'negras: empieza '+r}.<span class="line">${G.clk?'El reloj arranca después de la primera jugada de cada uno. ':''}No hay pistas mientras juegan; al terminar la analizamos juntos.</span>`;
  else t=mio?`${r} jugó ${u}.${/\+/.test(G.sans[n-1])?' Te da jaque.':''} Te toca.`:`Jugaste ${u}. Le toca a ${r}.`;
  const of=S&&S.tablas&&S.tablas!==G.color;
  if(of)t+=`<span class="line">${r} te ofrece tablas.</span>`;else if(S&&S.tablas)t+='<span class="line">Ofreciste tablas.</span>';
  if(O.fuera&&!mio)t+=`<span class="line">${r} no está en línea ahora.${G.clk?'':' Puedes salir: te aviso cuando te toque.'}</span>`;
  if(S&&S.miran&&S.miran.length){const M=S.miran.slice(0,3).map(x=>`<b>${esc(x)}</b>`),k=S.miran.length-M.length;t+=`<span class="line">👁 Te ${S.miran.length>1?'miran':'mira'} ${k?M.join(', ')+` y ${k} más`:M.join(', ').replace(/, (?!.*, )/,' y ')}.</span>`}
  if(extra)t+=`<span class="line">${extra}</span>`;
  const b=gameBtns();if(G.say&&G.say[0]===t&&G.say[1]===b&&$('coach').querySelector('.tx.gm .gfoot'))return;gameSay(t,b)}
// en una partida de torneo no hay revancha: se vuelve al torneo
function onOtra(G,c,t){const T=window.torneoDe&&window.torneoDe(G.online.id);return T?`<button class="${c}" data-to="ver" data-n="${T}">Ver el torneo</button>`:`<button class="${c}" data-c="gagain">${GI.again} ${t}</button>`}
function onBtns(G,end){const O=G.online,S=O.S,sale=`<button class="gh" data-c="pback">${GI.exit} Salir</button>`;
  if(O.mira)return end?`<div class="gch">${G.sans.length>1?`<button class="pri big" data-c="gana">${GI.search} Analizar la partida</button>`:''}<span class="sp"></span>${sale}</div>`:`<div class="gfoot"><span></span>${sale}</div>`;
  if(O.charla)return `<div class="gdi">${Object.entries(ONDI).map(([k,x])=>`<button data-c="on-di" data-k="${k}">${x}</button>`).join('')}</div><div class="gfoot"><span></span><button class="gh" data-c="on-charla">Cerrar</button></div>`;
  if(end)return `<div class="gch">${G.sans.length>1?`<button class="pri big" data-c="gana">${GI.search} Analizar</button><button class="big" data-ju="fin" title="${esc(O.rival)} y tú ven el análisis en el mismo tablero">${GI.two} Revisar juntos</button>`:''}${onOtra(G,"big","Revancha")}${O.dijoFin?'':`<button data-c="on-di" data-k="partida">💬 ${ONDI.partida}</button>`}<span class="sp"></span><button class="gh" data-c="pback">${GI.exit} Salir</button></div>`;
  if(O.rinde)return `<div class="gch"><b>¿Seguro que te rindes?</b><button class="pri" data-c="on-rindesi">Sí, rendirme</button><button data-c="on-rindeno">Seguir jugando</button></div>`;
  if(S&&S.tablas&&S.tablas!==G.color)return `<div class="gtiles"><button data-c="on-tablas">${GI.crown}<span>Aceptar tablas</span></button><button data-c="on-notablas">${GI.play}<span>Seguir jugando</span></button></div>`;
  const pre=G.sans.length<2;
  return `<div class="gtiles">${pre?`<button data-c="on-cancela" title="Todavía no empieza: nadie pierde">${GI.exit}<span>Cancelar partida</span></button>`:`<button data-c="on-tablas"${S&&S.tablas===G.color?' disabled':''}><b class="gico">½</b><span>Ofrecer tablas</span></button><button class="warn" data-c="on-rinde">${GI.flag}<span>Rendirse</span></button>`}</div><div class="gfoot"><button class="gh" data-c="on-charla" title="Mándale un mensaje rápido">💬 Mensaje</button><button class="gh" data-c="pback" title="La partida sigue: puedes volver cuando quieras">${GI.exit} Salir</button></div>`}
// globito junto al nombre de quien habla; no ocupa lugar ni tapa el tablero
function onGlobo(quien,abajo,t){const q=$(abajo?'bot':'top').querySelector('span'),a=q.getBoundingClientRect(),P=q.parentNode.getBoundingClientRect();let g=$('globo');if(g)g.remove();clearTimeout(onDiT);
  g=document.createElement('div');g.id='globo';g.setAttribute('role','status');g.innerHTML=`<span class="gq">${esc(quien)}: </span>${esc(t)}`;document.body.append(g);
  const c=document.createRange();c.selectNodeContents(q);const x=Math.min(c.getBoundingClientRect().right+12,P.right-g.offsetWidth-4);g.style.left=x+scrollX+'px';g.style.top=P.top+scrollY+(P.height-g.offsetHeight)/2+'px';onDiT=setTimeout(()=>g.remove(),5000)}
function onDicho(G,S){const O=G.online,d=S.dicho,antes=O.dicho;O.dicho=d?d.id:0;if(!d||d.id===antes||antes===undefined&&d.hace>15000||!ONDI[d.que])return;
  if(game===G&&!document.body.classList.contains('home-on')){play('logro');onGlobo(O.rival,false,ONDI[d.que]);if(document.hidden)tiAviso(O.rival+': '+ONDI[d.que],'mensaje')}else toast(`<b>${esc(O.rival)}</b>: ${ONDI[d.que]}`)}
async function onDice(G,k){const O=G.online;O.charla=false;if(!ONDI[k]||Date.now()-(O.dije||0)<1600){if(!G.over)onDi(G);return}O.dije=Date.now();
  onGlobo('Tú',true,ONDI[k]);if(G.over){O.dijoFin=1;const b=$('coach').querySelector('[data-c="on-di"]');if(b)b.remove()}else onDi(G);
  try{await cuentaApi('partida-decir',{id:O.id,que:k})}catch(e){toast('No se pudo mandar el mensaje.')}}
// ya terminó, pero durante un minuto y medio todavía puede llegar un "¡Buena partida!"
async function onCola(G){const O=G.online,hasta=Date.now()+90000;if(O.mira||O.S.motivo==='cancelada')return;
  while(Date.now()<hasta&&!document.hidden&&!onVivo()){try{const S=await cuentaApi('partida-ver',{id:O.id,rev:O.rev,charla:true});O.rev=S.rev;if(!onVivo())onDicho(G,S)}catch(e){return}}}
async function onAccion(c,b){const G=game;if(!G||!G.online||G.online.mira)return;if(c==='on-di'){onDice(G,b.dataset.k);return}if(G.over)return;const O=G.online;
  if(c==='on-charla'){O.charla=!O.charla;onDi(G);return}
  if(c==='on-rinde'||c==='on-rindeno'){O.rinde=c==='on-rinde';onDi(G);return}O.rinde=false;
  const que={'on-rindesi':'rendirse','on-tablas':'tablas','on-notablas':'no-tablas','on-cancela':'cancelar'}[c];if(!que)return;
  try{onAplica(G,await cuentaApi('partida-accion',{id:O.id,que}))}catch(e){if(e.message!=='ya-empezo')onErr(e);if(game===G&&!G.over)onDi(G)}}
async function onMueve(G,from,to){const O=G.online;if(O.mira||G.over||O.pend||G.fen.split(' ')[1]!==G.color)return;
  const m=new Chess(G.fen).move({from,to,promotion:PROMO});if(!m){trySt.sel=null;view.marks={};draw();return}
  const u=m.from+m.to+(m.promotion||''),n=G.sans.length,uso=Math.round(performance.now()-O.vi);
  if(G.clk){onTic(G);const C=G.clk,c=G.color;onReloj(C,C.w+(c==='w'&&n>=2?C.i:0),C.b+(c==='b'&&n>=2?C.i:0));if(C[c]>clkLow(G)*1.5)C.av[c]=0}
  O.pend=u;O.rinde=false;onJuega(G,u);if(G.clk&&n>=1)G.clk.at=performance.now();onDi(G);
  // aunque salgas de la partida, la jugada se sigue mandando hasta que llegue
  for(let k=0;;k++){try{const S=await cuentaApi('partida-mover',{id:O.id,n,jugada:u,uso});O.pend='';onAplica(G,S);if(O.desp)O.desp();return}
    catch(e){if(e.message==='red'||e.message==='servidor'){if(game===G&&k)onDi(G,'Sin conexión. Vuelvo a mandar tu jugada…');await onEspera(Math.min(10000,1000*1.5**k));continue}
      O.pend='';O.rev=0;try{onAplica(G,await cuentaApi('partida-ver',{id:O.id}))}catch(x){onErr(x)}return}}}
async function onBucle(G){const O=G.online;let mal=0;
  while(game===G&&!G.over){
    if(document.hidden&&(!G.clk||O.mira)&&OCULTA&&Date.now()-OCULTA>(O.mira?20000:300000)){await onEspera(2000);continue} // sin tiempo y con la pestaña olvidada: no gastar
    // al llegar mi jugada (desp) se pide de nuevo al momento: así el servidor pasa a mirar seguido, porque le toca al rival
    try{const S=await Promise.race([cuentaApi(O.mira?'partida-mirar':'partida-ver',{id:O.id,rev:O.rev}),new Promise(k=>{O.desp=k})]);mal=0;if(S)onAplica(G,S)}
    catch(e){if(game!==G)break;if(e.message==='no-hay-partida'||e.message==='sin-sesion'){onErr(e);break}
      if(++mal>1&&!O.pend)onDi(G,'Sin conexión. Intento volver…');await onEspera(Math.min(15000,1000*2**mal))}}
  AVF='';avBucle();if(G.over)onCola(G)}
function onFinMira(G,S){const O=G.online,m=O.mira,t=S.res==='1/2-1/2',g=S.res==='1-0'?'w':'b',p=g==='w'?'b':'w';G.over=true;lvDrop();if(G.pk!=null){view=G.liveV||view;G.pk=null;G.liveV=G.liveT=null}
  trySt=null;view.trying=false;view.arrows='';
  if(S.motivo==='cancelada'){draw();gameSay('La partida se canceló antes de empezar.',onBtns(G,true));return}
  if(t)view.enddraw=1;else if(S.motivo!=='mate')view.endres={kind:S.motivo==='tiempo'?'time':'resign',lose:p};
  draw();setTimeout(()=>play('draw'),250);
  const por=t?onPor(S,'draw'):({mate:'Por jaque mate',tiempo:'Por tiempo',rendicion:m[p]+' se rindió'}[S.motivo]||'');
  gameSay(`<span class="gres"><span class="gres-h"><span class="gres-i ${t?'draw':'win'}">${t?'½':S.motivo==='mate'?GI.hash:GI.crown}</span><span><b class="gres-t">${t?'Tablas':'Ganó '+esc(m[g])}</b><span class="gres-s">${esc(`${por} · ${m.w} contra ${m.b} · ${plur(Math.ceil(G.sans.length/2),'jugada','jugadas')}`)}</span></span></span></span>`,onBtns(G,true))}
function onFin(G,S){const O=G.online;if(O.mira){onFinMira(G,S);return}O.charla=false;G.over=true;onFuera(O.id);AVISTA.add(O.id);cuentaApi('partida-ver',{id:O.id,visto:true}).catch(()=>{}); // así el servidor sabe que ya la vi
 PRE=null;PREQ=[];lvDrop();if(G.pk!=null){view=G.liveV||view;G.pk=null;G.liveV=G.liveT=null}
  trySt=null;view.trying=false;view.arrows='';AVF='';
  if(document.hidden)tiAviso(S.motivo==='cancelada'?'Se canceló la partida con '+O.rival:(S.res==='1/2-1/2'?'Tablas':(S.res==='1-0')===(G.color==='w')?'Ganaste':'Perdiste')+' contra '+O.rival,'partida');
  if(S.motivo==='cancelada'){draw();gameSay(`La partida con <b>${esc(O.rival)}</b> se canceló antes de empezar. No cuenta para nadie.`,`<div class="gch">${onOtra(G,"pri big","Invitar otra vez")}<span class="sp"></span><button class="gh" data-c="pback">${GI.exit} Salir</button></div>`);document.dispatchEvent(new Event('partidas-cambio'));return}
  const r=S.res==='1/2-1/2'?'draw':(S.res==='1-0')===(G.color==='w')?'win':'lose',pierde=r==='win'?(G.color==='w'?'b':'w'):G.color;
  if(r==='draw')view.enddraw=1;else if(S.motivo!=='mate')view.endres={kind:S.motivo==='tiempo'?'time':'resign',lose:pierde};
  draw();setTimeout(()=>play(r),250);O.fin=onPor(S,r);LASTG=G.opts;saveBotGame(G,r);if(G.sans.length>=10)dg('game');
  const n=Math.ceil(G.sans.length/2),ana=G.sans.length>=6;
  gameSay(`<span class="gres"><span class="gres-h"><span class="gres-i ${r}">${r==='win'?(S.motivo==='mate'?GI.hash:GI.crown):r==='draw'?'½':S.motivo==='tiempo'?GI.clock:GI.flag}</span><span><b class="gres-t">${r==='win'?'¡Ganaste!':r==='draw'?'Tablas':'Perdiste'}</b><span class="gres-s">${esc(`${O.fin} · contra ${O.rival} · ${plur(n,'jugada','jugadas')}`)}</span></span></span>${ana?'<span class="gres-x">En unos segundos la analizamos…</span>':''}</span>`,onBtns(G,true));
  document.dispatchEvent(new Event('partidas-cambio'));
  if(ana){clearTimeout(reviewT);reviewT=setTimeout(()=>{if(game===G)reviewGame()},4500)}}
// revancha: mismo tiempo y colores cambiados, con un solo clic
function onRevancha(o){retoManda(o.rival,o.tc?o.tc.b:0,o.tc?o.tc.i:0,o.color==='w'?'b':'w').catch(onErr)}
function juPon(id,rival){JUP=/^[0-9a-f]{16}$/.test(id)?{id,rival:String(rival),pgn:CURPGN}:null}
function juPuede(){return !!(JUP&&JUP.pgn===CURPGN&&!game&&hist.length&&window.cuentaUsuario&&window.cuentaUsuario())}
// ¿sigo en el tablero de esa partida? Un puzzle, una práctica, otra partida o el Inicio me sacan de la revisión
function juAqui(){const t=trySt;return !!(JU&&JU.pgn===CURPGN&&hist.length&&!game&&!prac&&!gs&&!ED&&!inSetup()&&!$('coach').querySelector('.bh-l')&&!document.body.classList.contains('home-on')&&!(t&&(t.puzzle||t.lp||t.thr||t.vis||t.guess||t.ej||t.nv)))}
function juBarra(){const B=(k,t,tt,c)=>`<button type="button" class="backg ju${c||''}" data-ju="${k}" title="${tt}">${t}</button>`;
  if(!JU){const v=!!view;return '<span class="backw">'+(v?B('volver',GI.back+' Volver','Volver a la partida'):'')+B('entra',GI.two+' Revisar juntos',esc(JUP.rival)+' y tú ven y mueven el mismo tablero')
    +(!v&&LIVEREV&&liveSaved()?'<button type="button" class="backg" data-live="1" title="Vuelve a tu partida contra el rival, tal como la dejaste">⏯ Seguir tu partida</button>':!v&&LASTG?'<button type="button" class="backg again" title="Otra partida contra el mismo rival, con los mismos ajustes">'+GI.again+' Revancha</button>':'')+'</span>'}
  return `<span class="backw"><span class="ju-e" role="status">${JU.otro?'<i class="ju-p"></i>Juntos':'<i class="av-g"></i>Esperando…'}</span>`
    +(view?B('volver',GI.back+' Volver','Volver a la partida'):'')+B('marca','✏ Marcar','Dibuja flechas: arrastra de una casilla a otra, o toca una para marcarla',JU.marca?' on" aria-pressed="true':'" aria-pressed="false')+B('sale','Salir','Dejar de revisar juntos')+'</span>'}
// lo que estoy viendo, o null si es algo solo mío (la idea paso a paso, "Intentarlo"…)
function juPos(){if(!view)return {i:idx,v:[]};const t=trySt;if(!t||!t.explore||exBase.gi==null||exBase.fen!==fens[exBase.gi]||exLine.length>60)return null;
  const g=new Chess(exBase.fen),v=[];for(const x of exLine){const m=g.move(x,{sloppy:true});if(!m)return null;v.push(m.from+m.to+(m.promotion||''))}
  return g.fen()===t.fen?{i:exBase.gi,v}:null}
// se llama en cada redibujado; mira un instante después, cuando la variante ya quedó anotada
function juMira(){if(!JU||JU.aplica||JU.tm)return;const J=JU;J.tm=setTimeout(()=>{J.tm=0;if(JU!==J)return;if(!juAqui()){juSale();return}
  const p=juPos();if(!p)return;const k=p.i+'|'+p.v.join(' ');if(k!==J.k){J.k=k;J.suyas='';drawUser();J.sucia='pos';juEnvia()}},0)}
function juMarcas(){if(!JU||!juPos())return;JU.sucia=JU.sucia||'m';juEnvia()}
function juMias(){const c=x=>Object.keys(JUC).find(k=>JUC[k]===x)||'o';return [...Object.entries(UA.a),...Object.entries(UA.s)].slice(0,40).map(([u,x])=>u+c(x)).join(' ')}
// las del amigo se ven moradas, para saber quién marcó qué (si eligió otro color, se respeta)
function juSuyas(){const p=JU&&JU.suyas&&juPos();if(!p||p.i+'|'+p.v.join(' ')!==JU.k)return '';
  return JU.suyas.split(' ').map(x=>{const m=/^([a-h][1-8])([a-h][1-8])?([ogrb])$/.exec(x);if(!m)return '';const c=m[3]==='o'?'#a05cd6':JUC[m[3]];return m[2]?arrow(m[1]+m[2],c):ring(m[1],c,.42)}).join('')}
// manda siempre lo último: si avanzas varias jugadas seguidas, no manda cada una
function juEnvia(){const J=JU;if(J.env)return;J.env=(async()=>{let R=null,mal=0;
  while(JU===J&&J.sucia){const que=J.sucia,[i,v]=J.k.split('|');J.sucia='';
    try{R=await cuentaApi('revisar-mover',{id:J.id,i:+i,v,m:juMias(),pos:que==='pos'});mal=0}
    catch(e){R=null;if(e.message!=='red'&&e.message!=='servidor')break;J.sucia=que==='pos'?que:J.sucia||que;await onEspera(Math.min(8000,800*2**mal++))}}
  J.env=null;if(R)juRecibe(J,R)})()}
function juRecibe(J,R){if(JU!==J||J.env||J.sucia||R.rev<J.rev)return; // con algo mío por mandar, esto ya es viejo: después se pide otra vez
  J.rev=R.rev;const llego=R.otro!==J.otro;
  if(llego){J.otro=R.otro;toast(R.otro?`<b>${esc(J.rival)}</b> ya está aquí. Lo que mueva uno, lo ven los dos.`:`<b>${esc(J.rival)}</b> salió de la revisión.`)}
  else if(R.no&&!R.otro&&!J.no)toast(`<b>${esc(J.rival)}</b> no puede ahora.`);
  J.no=R.no;J.suyas=R.suyas;const k=R.i+'|'+R.v;
  if(k!==J.k){J.k=k;juPone(R.i,R.v?R.v.split(' '):[])}else if(llego)draw();else drawUser()}
// pone en mi tablero lo que se ve en el del amigo
function juPone(i,us){if(!fens[i])return;const J=JU,antes=curFen();J.aplica=true;
  try{autoStop();idea=null;const ec=$('ecard');if(ec)ec.classList.add('hid');
    if(!us.length){trySt=null;go(i);return}
    const g=new Chess(fens[i]),S=[];let prev='',m=null;for(const u of us){const f=g.fen(),x=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!x)break;prev=f;m=x;S.push(x.san)}
    idx=i;exBase={gi:i,key:gameKey(),fen:fens[i]};exGoto(fens[i],S);if(m&&prev===antes)animate(m.from,m.to,m)}
  finally{J.aplica=false}}
// tocar una pieza de quien le toca mover empieza a probar jugadas ahí mismo, sin pasar por "Explorar"
function juToca(s){if(!JU||view||!juAqui())return;const g=new Chess(fens[idx]),p=g.get(s);if(p&&p.color===g.turn()&&!g.game_over()){trySt=null;startExplore()}}
async function juBucle(J){let mal=0;while(JU===J){
  if(document.hidden&&OCULTA&&Date.now()-OCULTA>180000){await onEspera(2000);continue} // pestaña olvidada: a los 45 s el amigo ve que no estás
  if(J.env){await J.env;continue}
  try{const R=await cuentaApi('revisar-ver',{id:J.id,rev:J.rev,otro:J.otro});mal=0;juRecibe(J,R)}
  catch(e){if(JU!==J)break;if(e.message==='no-hay-partida'||e.message==='sin-sesion'){JU=null;onErr(e);draw();break}await onEspera(Math.min(15000,1000*2**mal++))}}}
function juSale(){const J=JU;if(!J)return;JU=null;document.body.classList.remove('jumarca');cuentaApi('revisar-salir',{id:J.id}).catch(()=>{});setTimeout(()=>{draw();avPinta()},0)}
async function juEntra(id){if(juYendo||JU&&JU.id===id)return;juYendo=true;
  try{if(!(juPuede()&&JUP.id===id)){const S=await cuentaApi('partida-ver',{id});if(S.activa)throw Error('sigue-en-juego');juAbre(S)}
    const R=await cuentaApi('revisar-entrar',{id});if(!(juPuede()&&JUP.id===id)){cuentaApi('revisar-salir',{id}).catch(()=>{});return} // se fue a otra cosa mientras tanto
    let p=juPos();if(!p){trySt=null;view=null;idea=null;p={i:idx,v:[]}}
    const J=JU={id,rival:JUP.rival,pgn:CURPGN,rev:R.rev,k:p.i+'|'+p.v.join(' '),otro:R.otro,no:false,suyas:'',sucia:'',env:null,marca:false,aplica:false,tm:0};
    AVI={...AVI,revisar:(AVI.revisar||[]).filter(x=>x.id!==id)};avCambia();avPinta();
    if(R.otro){J.k='';juRecibe(J,R);if(Object.keys(UA.a).length+Object.keys(UA.s).length)juMarcas()}else{J.sucia='pos';juEnvia()}
    draw();toast(R.otro?`Estás revisando con <b>${esc(J.rival)}</b>. Lo que mueva uno, lo ven los dos.`:`Le avisé a <b>${esc(J.rival)}</b>. Mientras llega, puedes ir mirando.`);juBucle(J)}
  catch(e){onErr(e)}finally{juYendo=false}}
// llegó por la invitación con otra cosa en pantalla: abre esa partida y la analiza
function juAbre(S){if(game&&!game.over&&!game.lesson)saveLive();retoCierra();if(window.uxHideHome)window.uxHideHome();if(window.uxExit)window.uxExit();
  for(const i of ['stats','logros','themes','aper','ejer']){const e=$(i);if(e)e.classList.add('hid')}
  const g=new Chess();for(const u of S.jugadas?S.jugadas.split(' '):[])g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
  const fen0=new Chess().fen(),tc=S.base?{b:S.base,i:S.inc}:null,r=S.res==='1/2-1/2'?'draw':(S.res==='1-0')===(S.color==='w')?'win':'lose';
  olTok++;PRE=null;PREQ=[];prac=null;gs=null;idea=null;ED=null;exStack=[];
  // si terminó mientras no estaba, todavía no está en su historial: se guarda ahora, como en saveBotGame
  let R=botGames().find(x=>x.on===S.id||x.id===S.creada);
  if(R)R={...R,on:S.id};else{R={id:S.creada,t:S.creada,o:{fen:fen0,color:S.color,tc,online:1,rival:S.rival},fen0,sans:g.history(),color:S.color,elo:0,level:8,res:r,fin:onPor(S,r),cnt:{inac:0,mist:0,blun:0},hints:0,dur:0,tried:[],am:S.rival,on:S.id};
    if(tc&&S.relojes)R.ck=S.relojes.split(' ').map(x=>+x/10);if(R.sans.length>1)LS.set('partidasBot',[R,...botGames()].sort((a,b)=>b.t-a.t).slice(0,BOTH_MAX))}
  openBotGame(0,R);
  juPon(S.id,S.rival);
  // ya la está viendo: sobra el aviso de "Terminó tu partida"
  onFuera(S.id);AVISTA.add(S.id);cuentaApi('partida-ver',{id:S.id,visto:true}).catch(()=>{})}
// "Queen's Pawn Game: Colle System" -> "Sistema Colle"; "Sicilian Defense: Najdorf Variation" -> "Defensa Siciliana, Variante Najdorf"
function tiAp(n){const [f,...r]=String(n).split(':'),fam=esName(f.trim()),v=r.join(':').split(',')[0].trim();if(!v)return fam;
  const m=v.match(/^([^\s']+) (System|Attack|Gambit|Variation|Defense)$/);
  const t=FAM[v]||(m?{System:'Sistema',Attack:'Ataque',Gambit:'Gambito',Variation:'Variante',Defense:'Defensa'}[m[2]]+' '+(m[2]==='Variation'&&TIADJ[m[1]]||varQ(v).replace(/^\S+ /,'')):varQ(v));
  return /^(Queen's Pawn Game|King's Pawn Game|Indian Defense)$/.test(f.trim())?t:fam+', '+t}
function seccion(){const B=document.body,co=$('coach'),en=q=>co.querySelector(q),ab=id=>{const d=$(id);return d.classList.contains('open')&&!d.classList.contains('pinned')};
  if($('amigos'))return $('amigos').dataset.tab==='torneos'?'Torneos':'Mis amigos';
  if(!$('logros').classList.contains('hid'))return 'Mis logros';
  if(!$('aper').classList.contains('hid'))return 'Aperturas';
  if(!$('ejer').classList.contains('hid'))return 'Ejercicios';
  if(!$('stats').classList.contains('hid'))return 'Mis estadísticas';
  if(B.classList.contains('home-on'))return 'Inicio';
  const t=trySt;if(JU)return 'Revisando con '+JU.rival;
  if(ENT&&en('.enth'))return ENT.rep?'Repasando lo que costó':'Entrenamiento de 10 minutos';
  if(prac)return `${tiAp(prac.name)} (${prac.learn?'aprendiendo':'a prueba'})`;
  if(game&&game.online)return game.online.mira?`Mirando a ${game.online.mira.w} contra ${game.online.mira.b}`:(game.over?'Partida con ':'Jugando con ')+(game.online.rival||'un amigo');
  if(game){if(game.lesson)return 'Final: '+game.lesson.name;if(game.retry)return 'Rejugando mi error';
    return (game.over?'Partida contra la IA':'Jugando contra la IA')+(game.elo?game.elo>=3200?' (máximo)':` (Elo ${game.elo})`:'')}
  if(en('#glevel'))return 'Nueva partida contra la IA';
  if(en('[data-bh],[data-c="bhnew"]'))return 'Mis partidas';
  if(en('[data-c="edp"]'))return 'Editor de posición';
  if(gs)return 'Adivina la jugada ('+gs.G[0]+')';
  if(en('[data-c="mgame"]'))return 'Partidas de maestros';
  if(en('[data-c="lesson"]'))return 'Finales';
  if(en('[data-c="zgrp"]'))return 'Mis errores por tema';
  if(en('[data-c="tlp"]'))return 'Puzzles por tema';
  if(en('[data-c="tplay"]'))return 'Entrenamiento';
  if(en('[data-c="duelgo"]'))return 'Duelo de puzzles';
  if(en('[data-c="mtlec"]')||(t&&t.lp&&t.lp.mode==='mate')||en('[data-c^="mt"]'))return 'Prepara el mate';
  if(en('[data-c="tlgo"],[data-c="tles"]'))return 'Lecciones de táctica';
  if(en('[data-c="pdgo"],[data-c="pdshare"]'))return 'Puzzle del día';
  if(en('[data-c="pthgo"]'))return 'Camino de puzzles';
  if(t&&t.lp){const m=t.lp.mode;return {rush:'Puzzle Rush',dia:'Puzzle del día',path:'Camino de puzzles',duel:'Duelo de puzzles',tles:'Lección de táctica'}[m]||
    'Puzzles'+(LPG&&GRUPOS[LPG]?' de '+GRUPOS[LPG].n.toLowerCase():LPT[lpTema]?' de '+LPT[lpTema][0].toLowerCase():'')}
  if(NV&&(t&&t.nv||en('[data-c^="nv"]')))return NVX[NV.k].n;
  if((t&&t.ej||en('[data-c^="ej"]'))&&EJ)return 'Ejercicio: '+EJT[EJ.k].n;
  if(t&&t.puzzle)return 'Repasando mis errores';
  if(t&&t.thr)return '¿Qué amenaza?';
  if(t&&t.vis)return vis&&vis.mode==='blind'?'A ciegas':'Encuentra la casilla';
  if(hist.length&&!(view&&en('.say.pz')&&!t)){const w=meta.White,b=meta.Black;return 'Analizando'+(w&&b&&w!=='?'&&b!=='?'?` ${w} vs ${b}`:' una partida')}
  if(t&&t.explore)return 'Explorando jugadas';
  if(en('.say.pz')&&tiUlt)return tiUlt; // entre un puzzle y el siguiente se queda el de antes
  if(ab('odrawer'))return 'Aperturas';
  if(ab('drawer'))return 'Mis partidas';
  return 'Tablero'}
function tiAviso(t,k){k=k||t;const a={k,t};TIAV=TIAV.filter(x=>x.k!==k);TIAV.push(a);
  if(!document.hidden)setTimeout(()=>{if(TIAV.includes(a)){TIAV=TIAV.filter(x=>x!==a);titulo()}},8000);
  tituloPon()}
function tiTarjetas(){const L=[...document.querySelectorAll('#avisos .av-c')].filter(c=>!c.querySelector('.av-g')).map(tiTxt),antes=TITAR;TITAR=new Set(L);
  TIAV=TIAV.filter(x=>!antes.has(x.k)||TITAR.has(x.k)); // si la tarjeta se fue (canceló la invitación), su aviso también
  for(const t of L)if(!antes.has(t))tiAviso(t);titulo()}
function tituloPon(){try{const s=seccion(),n=TIAV.length;if(s!=='Inicio')tiUlt=s;
  // una invitación sin responder se queda en el título mientras su tarjeta siga a la vista
  const c=n?null:document.querySelector('#avisos .av-c.nue'),a=n?TIAV[n-1].t:c?tiTxt(c):'',t=a?`${n>1?`(${n})`:'●'} ${a} · Jaque y Mate`:'Jaque y Mate: '+s;if(document.title!==t)document.title=t}catch(e){console.error(e)}}
function titulo(){if(tiPend)return;tiPend=true;setTimeout(()=>{tiPend=false;tituloPon()},0)}
