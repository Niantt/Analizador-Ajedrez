const $=id=>document.getElementById(id);
// la explicación detallada vive dentro del globo del entrenador, debajo de su mensaje
// número de versión (lo pone tools/build_web.py en cada actualización)
const APPVER='1.2.21';
document.body.insertAdjacentHTML('beforeend',`<div id="ver" title="Versión de la app">v${APPVER}</div>`);
const CUR=document.createElement('div');CUR.id='cur';
CUR.addEventListener('click',e=>{if(!e.target.closest('.jtog'))return;e.stopPropagation();JERGA=!JERGA;try{localStorage.setItem('jerga',JERGA?'1':'0')}catch(x){}drawAnalysis();if(!view&&an&&idx>0&&!(an.ia&&an.ia[idx-1]))coach()});
CUR.addEventListener('toggle',e=>{if(e.target.classList.contains('det'))detOpen=e.target.open},true);
let view=null,fens=[],hist=[],idx=0,flipped=false,meta={},an=null;
// notación en español: R rey, D dama, T torre, A alfil, C caballo
const es=san=>String(san||'').replace(/[KQRBN]/g,m=>({K:'R',Q:'D',R:'T',B:'A',N:'C'})[m]);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// insignias de fin de partida (diseño propio): jaque mate, rendición, ganador y tablas
const EBc=(bg,inner)=>`<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9.3" fill="${bg}" stroke="#fff" stroke-width="1.4"/>${inner}</svg>`;
const EB={mate:EBc('#c8352b','<text x="10" y="14.6" font-size="12.5" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif">#</text>'),
  flag:EBc('#c8352b','<path d="M7 15V5M7 5.5h6.5l-1.6 2.2 1.6 2.2H7" stroke="#fff" stroke-width="1.5" fill="#fff" stroke-linejoin="round"/>'),
  time:EBc('#c8352b','<circle cx="10" cy="10.6" r="4.8" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M10 8v2.7l1.7 1.1M8.6 3.9h2.8" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>'),
  win:EBc('#e0a526','<path d="M5 13.5h10l1-7-3.2 2.6L10 5 7.2 9.1 4 6.5z" fill="#fff"/>'),
  draw:EBc('#7d848e','<text x="10" y="14" font-size="10" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif">½</text>')};
let tipped='',shownBadge='',shownEnd='';

var flippedGame;
// mientras juegas con el entrenador, el panel muestra esa partida y no el análisis de la partida anterior
// (el análisis no se borra: vuelve a aparecer al salir)
var PANELG=false,PANELN=-1;
var PANELK=null;const inSetup=()=>!game&&!!document.getElementById('glevel');
// piezas capturadas y ventaja de material junto al nombre (P1 C3 A3 T5 D9), como en Chess.com
const MATV={p:1,n:3,b:3,r:5,q:9},MAT0={p:8,n:2,b:2,r:2,q:1};
// posición en la que se está viendo la jugada del rival: hasta que termina, el tablero no adelanta los premovimientos
// (si ibas a recapturar, tu pieza ya estaba en la casilla de llegada y la del rival nunca se veía moverse)
var VERIV='';
// letras y números de afuera: solo cambian al girar el tablero
let coutK=null;

// evaluaciones que trae el PGN (Lichess las añade como { [%eval 0.45] } tras cada jugada; ignora las variantes entre paréntesis)
var LIEV=null;
var PZN='',CURPGN='',SHSIDE=null,JUP=null,JU=null;


// ---------- Paso 2: Stockfish ----------
// mismas categorías, símbolos y orden que la revisión de Chess.com (insignias dibujadas por nosotros)
const CATS={brill:['!!','Brillante','c-brill'],great:['!','Genial','c-great'],best:['★','Mejor','c-best'],exc:['👍','Excelente','c-exc'],good:['✓','Buena','c-good'],book:['📖','Libro','c-book'],inac:['?!','Imprecisión','c-inac'],mist:['?','Error','c-mist'],miss:['✗','Oportunidad perdida','c-miss'],blun:['??','Error grave','c-blun']};
const dcat=m=>m&&m.miss?'miss':m.cat;
var TIME=null;
const fmtS=x=>x<10?x.toFixed(1)+'s':x<60?Math.round(x)+'s':`${Math.floor(x/60)}:${String(Math.round(x%60)).padStart(2,'0')}`;
const mTime=i=>TIME&&TIME.spent[i]!=null?`<small class="mt" title="Tiempo que se pensó esta jugada">${fmtS(TIME.spent[i])}</small>`:'';
const fmtT=x=>x==null?'?':x<60?`${x<10?x.toFixed(1):Math.round(x)} s`:`${Math.floor(x/60)} min ${Math.round(x%60)} s`;
const timeTag=i=>{const f=timeFlag(i);return f==='low'?`<span class="tt" title="Te quedaban ${fmtT(clkBefore(i))} en el reloj: apuro de tiempo">⏳</span>`:f==='fast'?`<span class="tt" title="Jugada en ${fmtT(TIME.spent[i])}: te apuraste">⚡</span>`:f==='slow'?`<span class="tt" title="Pensaste ${fmtT(TIME.spent[i])}">🐢</span>`:''};
let engines=null,engineName='';
// el servidor del PC solo se busca cuando la página se abre en el mismo computador (o desde servidor.py);
// la app publicada en internet nunca lo busca, así el celular no pide permisos de red local
const LOCALPC=location.protocol==='file:'||/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||location.port==='8777';
const NAT=location.port==='8777'?'':'http://127.0.0.1:8777';
let iaModel=null;
// ¿está servidor.py con Ollama? (entrenador con IA opcional)
if(LOCALPC)fetch(NAT+'/info',{signal:AbortSignal.timeout(1500)}).then(r=>r.json()).then(i=>{iaModel=i.ia||null;if(iaModel&&an)coach()}).catch(()=>{});
const winPct=cp=>50+50*(2/(1+Math.exp(-0.00368208*cp))-1);
// % de victoria con la pendiente según el Elo (como los "puntos esperados" de Chess.com). Sin Elo, la curva normal.
var CCK0=0.00368208,CCKA=0.5,CCKE=2000;
const ccK=elo=>{const e=parseInt(elo,10);return e>0?CCK0*Math.min(1,CCKA+(1-CCKA)*e/CCKE):CCK0};
const winPctK=(cp,k)=>100/(1+Math.exp(-(k||CCK0)*cp));

let ANSTOP=null;
$('acancel').onclick=()=>{if(ANSTOP)ANSTOP()};
$('analyze').onclick=async()=>{
  if(game&&!game.lesson&&!game.over&&game.sans.length){setTimeout(reviewGame,0);return}
  if(hist.length===0){$('amsg').textContent='Primero carga una partida.';return}
  const depth=+$('depth').value,btn=$('analyze'),pr=$('aprog');
  btn.disabled=true;pr.classList.remove('inv');pr.max=fens.length;pr.value=0;
  const cx=$('acancel');let stopped=false,onStop;const stopP=new Promise(r=>onStop=r);
  ANSTOP=()=>{if(stopped)return;stopped=true;cx.disabled=true;$('amsg').textContent='Cancelando…';onStop()};cx.disabled=false;cx.classList.remove('inv');
  try{
    const ms={12:500,16:1500,20:4000}[depth]||1500;
    const key='an2:'+depth+':'+fens.join('|').length+':'+hist.map(m=>m.from+m.to).join('');
    let pos=null,nueva=false;try{pos=JSON.parse(localStorage.getItem(key))}catch(e){}
    if(!pos||pos.length!==fens.length){nueva=true;
      $('amsg').textContent='Cargando Stockfish (solo tarda la primera vez)…';
      const es_=await Promise.race([getEngines(),stopP]);if(stopped)throw {cancel:1};
      pos=new Array(fens.length);let done=0,next=0;const t0=Date.now();
      const busy=new Map();const work=async e=>{while(next<fens.length&&!stopped){const i=next++;
        const g=new Chess(fens[i]),wtm=g.turn()==='w';let r;
        if(g.in_checkmate())r={cp:wtm?-10000:10000,sc:{t:'mate',v:0},best:null};
        else if(g.game_over())r={cp:0,sc:null,best:null};
        else{busy.set(e,fens[i]);const x=await e.eval(fens[i],depth,ms);busy.delete(e);r={cp:toCp(x.sc,wtm),sc:x.sc&&{t:x.sc.t,v:wtm?x.sc.v:-x.sc.v},best:x.best,pv:x.pv,cp2:x.sc2?toCp(x.sc2,wtm):null}}
        if(stopped)return;pos[i]=r;done++;pr.value=done;
        const left=Math.round((Date.now()-t0)/done*(fens.length-done)/1000);
        $('amsg').textContent=`Analizando con ${es_.length} ${es_.length>1?'motores':'motor'} en paralelo: ${done} de ${fens.length} posiciones` +(done>3?` · quedan unos ${left} s`:'')+'…'}};
      await Promise.race([Promise.all(es_.map(work)),stopP]);
      if(stopped){for(const [e,f] of busy)try{e.stop&&e.stop(f)}catch(_){}throw {cancel:1}}
      try{localStorage.setItem(key,JSON.stringify(pos))}catch(e){}
    }
    // si la partida se jugó en Lichess y el PGN trae su análisis, usamos sus mismas evaluaciones (así coinciden las etiquetas)
    const LM=critMode()==='li';let liUsed=false;
    if(LM&&LIEV&&LIEV.length===hist.length){let ok=0;
      for(let i=0;i<hist.length;i++){const e=LIEV[i],p=pos[i+1];if(!e||!p||(p.sc&&p.sc.t==='mate'&&p.sc.v===0))continue;
        if(e.t==='mate')pos[i+1]={...p,cp:(e.v>0?1:-1)*(10000-Math.abs(e.v)*10),sc:{t:'mate',v:e.v}};else pos[i+1]={...p,cp:e.cp,sc:{t:'cp',v:e.cp}};ok++}
      if(ok>=hist.length*.8){liUsed=true;if(fens[0]===new Chess().fen())pos[0]={...pos[0],cp:15,sc:{t:'cp',v:15}}}}
    let bookN=0;if(fens[0]===new Chess().fen()){let t=OT;for(const h of hist){const u=h.from+h.to+(h.promotion||'');if(!t.ch[u])break;t=t.ch[u];bookN++}}
    // Chess.com: la apertura llega hasta donde dice su enlace ECOUrl (p. ej. "...4.Bd3-Bd6-5.O-O-O-O")
    if(!LM)bookN=Math.max(bookN,ccBookPlies(meta.ECOUrl,hist));
    // Chess.com calcula las probabilidades de ganar según el Elo de cada jugador (puntos esperados):
    // con Elo bajo una ventaja grande no es tan decisiva, así que perder parte de ella cuesta más
    const kW=LM?null:ccK(meta.WhiteElo),kB=LM?null:ccK(meta.BlackElo);
    const moves=hist.map((m,i)=>{
      const white=m.color==='w',sgn=white?1:-1,wp=cp=>LM?winPct(cp):winPctK(cp,white?kW:kB);
      const before=wp(sgn*pos[i].cp),after=wp(sgn*pos[i+1].cp);
      const loss=Math.max(0,before-after),loss0=Math.max(0,winPct(sgn*pos[i].cp)-winPct(sgn*pos[i+1].cp));
      const played=m.from+m.to+(m.promotion||'');
      // dar jaque mate siempre es la mejor jugada, aunque el motor sugiera otro mate igual de rápido (Chess.com la marca Mejor)
      const isBest=/#$/.test(m.san)||pos[i].best&&pos[i].best.slice(0,4)===played.slice(0,4);
      const mt=(p,s)=>p.sc&&p.sc.t==='mate'&&p.sc.v!==0&&Math.sign(p.sc.v)===s;
      // (si ya estabas perdido de todas formas, dejar un mate no es un error grave: así lo marca Chess.com)
      const allowsMate=mt(pos[i+1],-sgn)&&!mt(pos[i],-sgn)&&winPct(sgn*pos[i].cp)>15;
      // Genial: la única buena jugada (la segunda mejor era mucho peor)
      // (con la curva normal: Chess.com es más generoso con el Genial en Elo bajo; salir de un jaque no cuenta)
      const onlyMove=isBest&&pos[i].cp2!=null&&winPct(sgn*pos[i].cp)-winPct(sgn*pos[i].cp2)>=20&&!(i>0&&/[+#]$/.test(hist[i-1].san))&&!(i>0&&hist[i-1].captured&&m.captured&&hist[i-1].to===m.to);
      // Brillante: buena jugada que entrega material a propósito
      const brill=(isBest||loss<=2)&&after>=50&&before<95&&isSacrifice(i);
      let cat=brill?'brill':onlyMove?'great':isBest?'best':allowsMate?'blun':loss<=2?'exc':loss<=5?'good':loss<=10?'inac':loss<=20?'mist':'blun';
      // como Chess.com: si sigues claramente ganando, o ya estabas perdido, no es un error grave
      const rank=['brill','great','best','exc','good','inac','mist','blun'];
      if(LM){const j=liJudge(pos[i],pos[i+1],sgn);if(j)cat=j;else if(rank.indexOf(cat)>rank.indexOf('good'))cat=isBest?'best':loss<=2?'exc':'good'}
      else{if(!allowsMate&&(after>=85||before<=15)&&rank.indexOf(cat)>rank.indexOf('inac'))cat='inac';
      if(!brill&&!onlyMove&&!isBest)cat=refineCat(cat,pos[i],pos[i+1],sgn)}
      // apertura: jugadas teóricas de las primeras jugadas
      if(i<bookN&&i<20&&loss<=3&&!brill&&!onlyMove)cat='book';
      // oportunidad perdida: el rival acababa de equivocarse y esta jugada no lo aprovecha
      let miss=false;if(!LM&&i>0&&['inac','mist','blun'].includes(cat)&&!allowsMate){const w0=wp(sgn*pos[i-1].cp),gain=before-w0;if(gain>=10&&after-w0<=gain*.4)miss=true}
      const acc=Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*loss0)-3.1669));
      return {cat,miss,loss,acc,white,isBest:!!isBest,best:pos[i].best,bestSan:uciToSan(fens[i],pos[i].best)};
    });
    an={pos,moves,crit:LM?'li':'cc',liEv:liUsed,depth};an.acc=lichessAcc(pos,moves,LM);
    list();draw();summary();saveGame();try{markGames(true)}catch(e){}try{showEndCard()}catch(e){}if(nueva)tiAviso('Tu revisión está lista','revision');
    $('amsg').textContent=`Análisis terminado con ${engineName} a profundidad ${depth}${LM?(liUsed?', con las evaluaciones y el criterio de Lichess':', con el criterio de Lichess'):''}. Recorre las jugadas para ver cada una.`;
  }catch(err){$('amsg').textContent=err&&err.cancel?'Análisis cancelado. Elige otro nivel y pulsa "Analizar partida" cuando quieras.':(err.message||String(err))}
  finally{btn.disabled=false;pr.classList.add('inv');cx.classList.add('inv');ANSTOP=null}
};

// ---------- Paso 3: explicaciones ----------
const NAME={p:'peón',n:'caballo',b:'alfil',r:'torre',q:'dama',k:'rey'},VAL={p:1,n:3,b:3,r:5,q:9,k:100};
const pz=(t,sq)=>`${t==='q'||t==='r'?'la':'el'} ${NAME[t]}${sq?' de '+sq:''}`;
const matNow=fen=>matAfter(fen,'',0);
// ¿por qué la mejor jugada era mejor? Compara la línea del motor con la tuya
// lenguaje de las explicaciones: simple (por defecto) o jerga de ajedrez
let JERGA=false;try{JERGA=localStorage.getItem('jerga')==='1'}catch(e){}
const T=(simple,tec)=>JERGA?tec:simple;
const GLOS={
  'evaluación':'Número que da el motor: positivo = ventaja de blancas, negativo = de negras. 1.0 equivale más o menos a un peón de ventaja.',
  'desarrollas':'Sacar una pieza (caballo o alfil) de su casilla inicial para que participe en el juego.',
  'enroque':'Jugada especial que mueve el rey dos casillas hacia una torre y pone esa torre a su lado: protege al rey.',
  'enrocas':'Jugada especial que mueve el rey dos casillas hacia una torre y pone esa torre a su lado: protege al rey.',
  'horquilla':'Una sola pieza ataca dos (o más) piezas rivales a la vez; el rival solo puede salvar una.',
  'colgando':'Una pieza que el rival puede capturar gratis porque no está bien defendida.',
  'material':'Las piezas que tienes. Valores: peón 1, caballo 3, alfil 3, torre 5, dama 9.',
  'tempo':'Un turno de ventaja: obligas al rival a gastar su jugada en defenderse.',
  'iniciativa':'Ser tú quien ataca y obliga al rival a reaccionar.',
  'variante':'Una secuencia de jugadas posibles a partir de la posición.',
  'actividad':'Qué tan útiles son tus piezas: cuántas casillas controlan y si participan en el juego.',
  'centro':'Las casillas d4, d5, e4 y e5: controlarlas da espacio y movilidad a tus piezas.',
  'imprecisión':'Jugada que no es un error grave, pero pierde un poco de ventaja.',
  'teoría':'Jugadas de apertura estudiadas y recomendadas por los maestros.',
  'sacrificio':'Entregar material a propósito para conseguir algo mejor (ataque, mate, ventaja).',
  'seguridad del rey':'Qué tan protegido está tu rey frente a ataques.',
  'bloqueas':'Poner una pieza delante de tu propio peón, que ya no puede avanzar.',
  'pasiva':'Jugada que no amenaza nada ni mejora mucho tus piezas.',
};
// marca un término técnico con su significado simple (al pasar el ratón)
const G=(w,k)=>`<abbr class="jg" title="${GLOS[k||w.toLowerCase()]||''}">${w}</abbr>`;
// veredicto de una línea por categoría
const VERD={
  book:['Jugada de apertura conocida: así la juegan los maestros.',()=>`Jugada de ${G('teoría')}.`],
  brill:['¡Jugadón! Entregas material a propósito y te sale bien.',()=>`¡${G('Sacrificio','sacrificio')} correcto! La posición sigue siendo buena tras entregar ${G('material')}.`],
  great:['¡Muy bien! Era la única jugada buena y la encontraste.',()=>'Única jugada: las alternativas pierden mucha ventaja.'],
  best:['Perfecto: es justo lo que jugaría el motor.',()=>'Mejor jugada según el motor.'],
  exc:['Muy buena: casi igual que la mejor.',()=>`Excelente: la ${G('evaluación')} apenas cambia.`],
  good:['Bien, aunque había algo un poco mejor.',()=>'Jugada correcta, con una pequeña pérdida de ventaja.'],
  inac:['Jugada floja: no es un error grave, pero había algo mejor.',()=>`${G('Imprecisión','imprecisión')}: cedes algo de ventaja.`],
  mist:['Error: esta jugada te complica bastante la partida.',()=>`Error: la ${G('evaluación')} empeora claramente.`],
  blun:['Error grave: esta jugada puede costarte la partida.',()=>'Error grave: se pierde la ventaja o la partida.'],
};
const verdict=cat=>{const v=VERD[cat];return v?(JERGA?v[1]():v[0]):''};
var LASTBAR=null;
let detOpen=false;
// ---------- La idea, jugada a jugada: narra la línea del motor y nombra las tácticas ----------
var idea=null;
const own=(t,sq,mine)=>`${mine?'tu':'su'} ${NAME[t]}${sq?' de '+sq:''}`;
// pasar el ratón por un paso: el tablero muestra la línea hasta esa jugada (animada); al salir vuelve
let pvHover=null;
// en los puzzles los pasos están en el texto del entrenador (ol[data-pz], con la línea en PZW) y no en CUR
var PZW=null;const pvFuera=e=>e.currentTarget!==CUR&&CUR.contains(e.target);
for(const Q of [CUR,$('coach')])Q.addEventListener('mouseover',e=>{const li=e.target.closest('.idea li');if(!li||pvFuera(e))return;const ol=li.parentElement,k=+li.dataset.k,pzl='pz' in ol.dataset;if(pzl?!PZW:!an)return;if(pzl)solTok++;
  if(!pvHover||pvHover.ol!==ol){const [i,who,pl]=(ol.dataset.pv||'').split(':');pvHover={ol,saved:view,N:pzl?PZW:narrate(fens[+i],pl?playedU(+i)+' '+((an.pos[+i+1]||{}).pv||''):an.pos[+i].pv,who),k:-1}}
  if(pvHover.k===k)return;const N=pvHover.N,st=N.steps[k];if(!st)return;
  const after=k+1<N.steps.length?N.steps[k+1].fen:N.end;
  ol.querySelectorAll('li').forEach(x=>{x.classList.toggle('on',+x.dataset.k<=k);x.classList.toggle('cur',+x.dataset.k===k)});
  view={fen:after,hl:st.mv,marks:{},arrows:arrow(st.u,st.mine?'#5b9e3a':'#d0473c'),preview:true};draw();animate(st.mv.from,st.mv.to,st.mv);pvHover.k=k});
for(const Q of [CUR,$('coach')])Q.addEventListener('mouseout',e=>{if(!pvHover||pvHover.pin||pvFuera(e))return;const box=pvHover.ol.closest('.idea')||pvHover.ol,to=e.relatedTarget;if(to&&box.contains(to))return;
  if(!e.target.closest||!box.contains(e.target))return;pvRestore()});
for(const Q of [CUR,$('coach')])Q.addEventListener('click',e=>{if(pvFuera(e))return;if(e.target.closest('.pvback')){e.stopPropagation();pvRestore();return}
  const li=e.target.closest('.idea li');if(!li||!pvHover||pvHover.ol!==li.parentElement)return;e.stopPropagation();const k=+li.dataset.k;
  if(pvHover.pin&&pvHover.pk===k){pvRestore();return}
  pvHover.pin=true;pvHover.pk=k;pvHover.ol.classList.add('pvpin');const box=pvHover.ol.closest('.idea');
  if(box&&!box.querySelector('.pvback'))pvHover.ol.insertAdjacentHTML('afterend','<button type="button" class="small pvback">↩ '+('pz' in pvHover.ol.dataset?'Volver al puzzle':'Volver a la partida')+'</button>')});
CUR.addEventListener('click',e=>{const b=e.target.closest('[data-idea]');if(!b)return;e.stopPropagation();
  const [k,who,pl]=b.dataset.idea.split(':');const i=+k,q=an.pos[i];if(pl){showIdea(fens[i],playedU(i)+' '+((an.pos[i+1]||{}).pv||''),who);return}if(q&&q.pv)showIdea(fens[i],q.pv,who)});

// jugadas del rival: se explican en tercera persona y, sobre todo, qué puedes hacer tú ahora
const RVERD={
  book:['Tu rival juega una jugada de apertura conocida.',()=>`Tu rival sigue la ${G('teoría')}.`],
  brill:['¡Jugadón de tu rival! Entregó material a propósito y le sale bien.',()=>`${G('Sacrificio','sacrificio')} correcto de tu rival.`],
  great:['Buena jugada de tu rival: era la única que lo mantenía bien.',()=>'Única jugada de tu rival.'],
  best:['Tu rival jugó la mejor jugada.',()=>'Mejor jugada del rival según el motor.'],
  exc:['Buena jugada de tu rival.',()=>'Jugada excelente del rival.'],
  good:['Jugada correcta de tu rival, aunque tenía algo un poco mejor.',()=>'Jugada correcta del rival, con una pequeña pérdida.'],
  inac:['Tu rival jugó algo flojo: tienes una pequeña oportunidad.',()=>`${G('Imprecisión','imprecisión')} del rival: puedes mejorar tu posición.`],
  mist:['¡Tu rival se equivocó! Puedes sacar ventaja.',()=>`Error del rival: la ${G('evaluación')} se inclina a tu favor.`],
  blun:['¡Error grave de tu rival! Busca cómo castigarlo.',()=>'Error grave del rival: hay algo decisivo para ti.'],
};

// ---------- Paso 4: entrenador ----------
const AV0='<svg width="30" height="30" viewBox="0 0 45 45"><g fill="#fff" stroke="#fff"><circle cx="22.5" cy="11" r="5"/><path d="M15 38h15l-2-14c3-2 3-6 0-7h-11c-3 1-3 5 0 7z"/><rect x="11" y="38" width="23" height="4" rx="1"/></g></svg>';let AV=AV0;
// modo "intentarlo": tablero en la posición anterior, el jugador busca la mejor jugada
let trySt=null;
$('coach').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c==='gsinp'){e.stopImmediatePropagation();sinpToggle();return}if(b.dataset.c==='gpz'){e.stopImmediatePropagation();pzToggle();return}const c=b.dataset.c,i=idx-1,m=an&&an.moves[i];if(game&&game.paused&&/^(gundo|gcont|gpzok|ghint|gmate|gplan|gplx|gresign|gana)$/.test(c))clkPausa(false);
  if(c==='pback'){PZN='';prac=null;trySt=null;view=null;game=null;gs=null;draw();return}
  if(c==='gresume'){const S=liveSaved();if(S)restoreGame(S);return}
  if(c==='bhist'){showBotHistory();return}
  if(c==='gamigo'){window.abrirAmigos();return}
  if(c==='bhnew'){showPlaySetup();return}
  if(c==='gsugsel'){const sl=$('glevel'),e=+b.dataset.e;if(sl){sl.value=e;try{localStorage.setItem('elo',e)}catch(x){}b.classList.add('on');b.textContent='✓ '+b.textContent.replace(/^✓ /,'')}return}
  if(c==='gsug'){playSug(+b.dataset.e);return}
  if(c==='gnivq'){const w=b.closest('.gniv').querySelector('.gniv-w');if(w){w.hidden=!w.hidden;b.setAttribute('aria-expanded',!w.hidden)}return}
  if((c==='gnew'||c==='ghere')&&$('glevel')){const elo=+$('glevel').value,c0=$('gcolor').value;try{localStorage.setItem('elo',elo)}catch(e){}LS.set('gcol',c0);
    const fen=c==='ghere'&&view&&view.here?view.here:new Chess().fen(),col=c==='ghere'?new Chess(fen).turn():c0==='r'?(Math.random()<.5?'w':'b'):c0;startGame(Object.assign({fen,color:col,elo},playExtras(c)));return}
  if(c==='acsi'||c==='acno'||c==='acotra'){acClic(c);return}
  if(c==='gundo'){gameUndo();return}
  if(c==='gresign'&&game&&!game.busy){game.resigned=true;game.wait=null;gameOver();return}
  if(c==='gvel'){const K=Object.keys(VEL),n=K[(K.indexOf(velKey())+1)%K.length];LS.set('gvel',n);b.outerHTML=velBtn();return}
  if(c==='gpzok'){pzAcepta();return}
  if(c==='gcont'&&game&&game.wait){const a=game.wait;game.wait=null;view.arrows='';draw();
    const p=$('coach').querySelector('.say p');gameSay((p?p.innerHTML:'')+' Ahora mueve el rival…',gameBtns());setTimeout(()=>engineMove(a),400);return}
  if(c==='gaid'&&game){aidOn=!aidOn;try{localStorage.setItem('ayuda',aidOn?'1':'0')}catch(e){}
    const p=$('coach').querySelector('.say p'),old=p.querySelector('.aidl');if(old)old.remove();
    const L=!game.busy?refreshAid():'';if(L)p.insertAdjacentHTML('beforeend',L);draw();b.innerHTML=`${GI.eye}<span>${aidOn?'Ocultar ayuda':'Ver ayuda'}</span>`;return}
  if(c==='ghint'&&game){gameHint();return}
  if(c==='gana'&&game){reviewGame();return}
  if(c==='gagain'&&game){playAgain();return}
  if(c==='lesson'){startLesson(+b.dataset.l);return}
  if(c==='lessons'){showLessons();return}
  if(c==='ia'){explainIA(idx-1);return}
  if(c==='znext'){nextPuzzle();return}
  if(c==='zany'){nextPuzzle(puzKind,true);return}
  if(c==='kmom'){showMoments();return}
  if(c==='vsr'){showVsRival();return}
  if(c==='vsback'){go(hist.length);return}
  if(c==='kgo'){go(+b.dataset.to);return}
  if(c==='expgn'){exportPgn();return}
  if(c==='cpgn'){copyPgn();return}
  if(c==='zday'){puzTema='';puzGrupo='';nextPuzzle('');return}
  if(c==='ztema'){puzTema=b.dataset.t;puzGrupo='';nextPuzzle('',false);return}
  if(c==='zgrp'){puzTema='';puzKind='';puzGrupo=b.dataset.g;nextPuzzle('',false);return}
  if(c==='zgli'){lpGrupo(b.dataset.g);return}
  if(c==='zmenu'){showPuzMenu();return}
  if(c==='rejugar'&&an&&!game){startRetry(+b.dataset.at);return}
  if(c==='rback'){retryBack();return}
  if(c==='zplay'&&PZEND){const E=PZEND;PZEND=null;PZN='';startGame({fen:E.fen,color:E.color,elo:+localStorage.getItem('elo')||800,retry:{fromPuzzle:1,back:null,flip:flipped,san:E.played||'',vs:E.vs||''}});return}
  if(c==='mgame'){startGuess(b.dataset.g);return}
  if(c==='mskip'){guessSkip();return}
  if(c==='mlist'){showMasters();return}
  if(c==='zplayed'&&trySt&&trySt.puzzle){const p=trySt.puzzle;let u=p.playedU;if(!u){const m=new Chess(p.fen).move(p.played,{sloppy:true});u=m?m.from+m.to:null}
    if(u){view.arrows=arrow(u,'#d0473c');draw()}
    $('coach').querySelector('.say p').innerHTML=`En la partida jugaste <b>${esc(es(p.played))}</b> (flecha roja). No era lo mejor: busca algo más fuerte.`;return}
  if((c==='zhint'||c==='zsol')&&trySt&&trySt.puzzle)trySt.helped=true;
  if(c==='zhint'&&trySt&&trySt.puzzle){const w=trySt.steps[trySt.step]||trySt.best;const pc=new Chess(trySt.fen).get(w.slice(0,2));if(!pc)return;if(trySt.busy)return;const t=pistaVer(trySt,w);$('coach').querySelector('.say p').innerHTML=t;return}
  if(c==='zsol'&&trySt&&trySt.puzzle){const w=trySt.steps[trySt.step]||trySt.best;senalFuera();view.arrows=arrow(w,'#5b9e3a');draw();$('coach').querySelector('.say p').innerHTML=`La solución es <b>${esc(es(uciToSan(trySt.fen,w)))}</b> (flecha verde). Juégala en el tablero.`;return}
  if(c==='xundo'&&trySt&&trySt.explore){const f=exStack.pop();if(f){trySt={fen:f,best:'',sel:null,fails:0,explore:true};view={fen:f,hl:null,trying:true,marks:{},arrows:''};draw();evalExplore()}return}
  if(c==='pagain'&&prac){startPractice(prac.d,prac.learn);return}
  if(c==='potra'){showAper();return}
  if(c==='ptest'&&prac){startPractice(prac.d,false);return}
  if(c==='plearn'&&prac){startPractice(prac.d,true);return}
  if(c==='phint'&&prac){const u=pracNext();if(u){const m=moveIdea(prac.fen,u).mv;view.arrows=arrow(u,'#5b9e3a');view.marks={[u.slice(0,2)]:'sel'};draw();$('coach').querySelector('.say p').innerHTML=`Pista: mueve ${pz(m.piece)} de ${u.slice(0,2)} (flecha verde).`.replace(/ a el /g,' al ')}return}
  if(c==='next'){view=null;go(idx+1)}
  else if(c==='err'){go(+b.dataset.to)}
  else if(c==='restart'){go(1)}
  else if(c==='back'){if(game&&!game.lesson){resumeGame();return}view=null;trySt=null;idea=null;draw()}
  else if(c==='inext'&&idea){idea.k++;ideaStep(true)}
  else if(c==='iprev'&&idea){idea.k=Math.max(0,idea.k-1);ideaStep(false)}
  else if(c==='irep'&&idea){idea.k=0;ideaStep(false)}
  else if(c==='sidea'){const [k,who]=b.dataset.k.split(':');showIdea(fens[+k],an.pos[+k].pv,who)}
  else if(c==='try')startTry(i,m.best,'Volvamos a antes de tu jugada.');
  else if(c==='show')showBest(i,m.best,an.pos[i].pv);
  else if(c==='punish')startTry(idx,an.pos[idx].best,'A ver, ¿cómo castigas su error?');
  else if(c==='showp')showBest(idx,an.pos[idx].best,an.pos[idx].pv);
  else if(c==='show2'&&trySt){const k=fens.indexOf(trySt.fen);showBest(k,trySt.best,an.pos[k].pv)}
};
// clic o arrastre de piezas en el modo "Intentarlo"
let drag=null;
const sqAt=(x,y)=>{const el=document.elementFromPoint(x,y);const q=el&&el.closest('#board .sq');return q?q.dataset.sq:null};
$('board').addEventListener('pointerdown',e=>{
  if(!trySt||!view||!view.trying)return;
  const s=sqAt(e.clientX,e.clientY);if(!s)return;
  if(trySt.vis){e.preventDefault();visTap(s);return}
  if(trySt.toca){e.preventDefault();plToca(s);return}
  const g=new Chess(trySt.fen),pc=g.get(s);
  if(pc&&pc.color===g.turn()){
    e.preventDefault();selectSq(s);if(LS.get('soloClic',false))return;
    const img=document.querySelector(`[data-sq="${s}"] .pc`);if(!img)return;
    const gh=img.cloneNode();const w=img.getBoundingClientRect().width;
    gh.className='ghost';if(document.body.classList.contains('pz-oj')){const q=g.get(s);if(q)gh.src=psrc(OJSURP[q.color+q.type.toUpperCase()])}gh.style.width=w+'px';gh.style.height=w+'px';gh.style.left=e.clientX+'px';gh.style.top=e.clientY+'px';
    img.style.opacity='.35';document.body.appendChild(gh);drag={from:s,gh,moved:false};phyStart(drag,e.clientX);
  }else if(trySt.sel)attempt(trySt.sel,s,false);
});
window.addEventListener('pointermove',e=>{if(!drag)return;drag.moved=true;drag.gh.style.left=e.clientX+'px';drag.gh.style.top=e.clientY+'px';if(drag.phy)drag.phy.x=e.clientX});
window.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;d.gh.remove();
  const to=sqAt(e.clientX,e.clientY);
  if(to&&to!==d.from&&d.moved)attempt(d.from,to,true);
  else{const img=document.querySelector(`[data-sq="${d.from}"] .pc`);if(img)img.style.opacity=''}});

// ---------- Aperturas ----------
const FAM={'Sicilian Defense':'Defensa Siciliana','French Defense':'Defensa Francesa','Caro-Kann Defense':'Defensa Caro-Kann',"Queen's Gambit Declined":'Gambito de Dama Rehusado',"Queen's Gambit Accepted":'Gambito de Dama Aceptado',"Queen's Gambit":'Gambito de Dama','Italian Game':'Apertura Italiana','Ruy Lopez':'Apertura Española (Ruy López)','Scotch Game':'Apertura Escocesa',"King's Indian Defense":'Defensa India de Rey',"Queen's Indian Defense":'Defensa India de Dama',"Queen's Pawn Game":'Apertura de Peón de Dama',"King's Pawn Game":'Apertura de Peón de Rey','English Opening':'Apertura Inglesa','Slav Defense':'Defensa Eslava','Semi-Slav Defense':'Defensa Semieslava','Pirc Defense':'Defensa Pirc','Scandinavian Defense':'Defensa Escandinava','Dutch Defense':'Defensa Holandesa','Nimzo-Indian Defense':'Defensa Nimzoindia','Grünfeld Defense':'Defensa Grünfeld','Russian Game':'Defensa Petrov (Partida Rusa)','Vienna Game':'Partida Vienesa',"King's Gambit Accepted":'Gambito de Rey Aceptado',"King's Gambit Declined":'Gambito de Rey Rehusado',"King's Gambit":'Gambito de Rey','Four Knights Game':'Partida de los Cuatro Caballos','Three Knights Opening':'Apertura de los Tres Caballos','Philidor Defense':'Defensa Philidor','Alekhine Defense':'Defensa Alekhine','Modern Defense':'Defensa Moderna','Indian Defense':'Defensa India','Catalan Opening':'Apertura Catalana','Benoni Defense':'Defensa Benoni',"Bishop's Opening":'Apertura de Alfil','Zukertort Opening':'Apertura Zukertort','Réti Opening':'Apertura Réti','Center Game':'Partida del Centro','Ponziani Opening':'Apertura Ponziani','Bird Opening':'Apertura Bird','Tarrasch Defense':'Defensa Tarrasch','Nimzowitsch Defense':'Defensa Nimzowitsch','Owen Defense':'Defensa Owen','Petrov\'s Defense':'Defensa Petrov','London System':'Sistema Londres',"King's Indian Attack":'Ataque Indio de Rey','Englund Gambit':'Gambito Englund','Latvian Gambit':'Gambito Letón','Elephant Gambit':'Gambito Elefante','Danish Gambit':'Gambito Danés','Evans Gambit':'Gambito Evans','Budapest Defense':'Defensa Budapest','Old Indian Defense':'Defensa India Antigua','Bogo-Indian Defense':'Defensa Bogo-India','Trompowsky Attack':'Ataque Trompowsky'};
const esName=n=>{const [f,...v]=n.split(':');return varQ(f.trim())+(v.length?' · '+v.join(':').split(',').map(x=>varQ(x.trim())).join(', '):'')};
// árbol de jugadas de la teoría
const OT={ch:{},n:0};
for(const [eco,name,mv] of OPENINGS){let t=OT;t.n++;for(const u of mv.split(' ')){t=t.ch[u]||(t.ch[u]={ch:{},n:0});t.n++}t.eco=eco;t.name=name}
const kids=t=>Object.entries(t.ch).sort((a,b)=>b[1].n-a[1].n);
const OPOS={};for(const [eco,name,mv] of OPENINGS){}
// identifica la apertura de la partida cargada
const START0=new Chess().fen();
// jugadas de la partida en vivo, guardadas entre llamadas: esto se pide varias veces en cada redibujado, y rehacer la partida
// entera cada vez congelaba la página más y más con cada jugada (medio segundo a las 15 jugadas)
var LHC={s:[],g:null,M:[],F:[START0]};
// --- qué apertura jugó cada uno: cada parte del nombre es de quien la eligió con su jugada
const FAMQ={"King's Pawn":'Peón de Rey',"King's Pawn Game":'Peón de Rey',"King's Pawn Opening":'Peón de Rey',"Queen's Pawn Game":'Peón de Dama',"King's Knight Opening":'Apertura de Caballo de Rey','Giuoco Piano':'Giuoco Piano','Center Game Accepted':'Partida del Centro Aceptada','Danish Gambit Accepted':'Gambito Danés Aceptado','Danish Gambit Declined':'Gambito Danés Rehusado','Horwitz Defense':'Defensa Horwitz','Neo-Grünfeld Defense':'Defensa Neo-Grünfeld'};
const VARQ={'Main Line':'Línea Principal','Kingside Fianchetto':'Fianchetto de Rey','Queenside Fianchetto':'Fianchetto de Dama','Kingside Fianchetto Variation':'Variante del Fianchetto de Rey','Queenside Fianchetto Variation':'Variante del Fianchetto de Dama','Double Fianchetto Variation':'Variante del Doble Fianchetto','Double Grob':'Doble Grob','Old Benoni':'Benoni Antigua','French Benoni':'Benoni Francesa','Hyperaccelerated Dragon':'Dragón Hiperacelerado','Accelerated Dragon':'Dragón Acelerado','Fianchetto Traditional':'Fianchetto Tradicional','Double Spanish':'Doble Española','Vienna Hybrid':'Híbrido Vienés','Central Exchange':'Cambio Central','Early Deviations':'Desvíos Tempranos','Sicilian Two Knights':'Siciliana de los Dos Caballos','Two Knights Defense':'Defensa de los Dos Caballos','Knight Variation':'Variante del Caballo','Open':'Variante Abierta','Closed':'Variante Cerrada','Exchange Variation':'Variante del Cambio','Dragon Variation':'Variante del Dragón','Advance Variation':'Variante del Avance','Classical Variation':'Variante Clásica','Modern Variation':'Variante Moderna','Berlin Defense':'Defensa Berlinesa','Four Knights Variation':'Variante de los Cuatro Caballos','Three Knights Variation':'Variante de los Tres Caballos','Wayward Queen Attack':'Ataque de Dama temprano (Wayward Queen)','Vienna Gambit':'Gambito Vienés','English Attack':'Ataque Inglés','Fried Liver Attack':'Ataque Fegatello (Fried Liver)','Symmetrical Variation':'Variante Simétrica','French Variation':'Variante Francesa','Scotch Gambit':'Gambito Escocés',"King's Knight Variation":'con el caballo de rey'};
const NOMQ=/^(Main Line|Normal Variation|Normal Defense|Modern Variations|General)$/; // nombres que no dicen nada
const famQ=n=>FAMQ[n]||FAM[n]||varQ(n);
// adjetivos en inglés: [masculino, femenino]
const ADJQ={Main:['Principal','Principal'],Normal:['Normal','Normal'],Fianchetto:['del Fianchetto','del Fianchetto'],Declined:['Rehusado','Rehusada'],'Fully Accepted':['Aceptado','Aceptada'],Old:['Antiguo','Antigua'],Russian:['Ruso','Rusa'],German:['Alemán','Alemana'],American:['Americano','Americana'],Vienna:['Vienés','Vienesa'],Danish:['Danés','Danesa'],Early:['Temprano','Temprana'],
  "King's English":['Inglés de Rey','Inglesa de Rey'],"King's Knight":['del Caballo de Rey','del Caballo de Rey'],"Queen's Knight":['del Caballo de Dama','del Caballo de Dama'],'Four Pawns':['de los Cuatro Peones','de los Cuatro Peones'],'Three Pawns':['de los Tres Peones','de los Tres Peones'],'Three Pawn':['de los Tres Peones','de los Tres Peones'],'Two Pawn':['de los Dos Peones','de los Dos Peones'],Knights:['de los Caballos','de los Caballos'],'Rook Pawn':['del Peón de Torre','del Peón de Torre'],'Semi-Classical':['Semiclásico','Semiclásica'],
  'Anglo-Indian':['Angloindio','Angloindia'],'Anglo-Dutch':['Angloholandés','Angloholandesa'],'Anglo-Scandinavian':['Angloescandinavo','Angloescandinava'],English:['Inglés','Inglesa'],'East Indian':['Indio del Este','India del Este'],Indian:['Indio','India'],'Old Indian':['Indio Antiguo','India Antigua'],"King's Indian":['Indio de Rey','India de Rey'],"Queen's Indian":['Indio de Dama','India de Dama'],
  French:['Francés','Francesa'],Dutch:['Holandés','Holandesa'],Spanish:['Español','Española'],Italian:['Italiano','Italiana'],Hungarian:['Húngaro','Húngara'],Polish:['Polaco','Polaca'],Czech:['Checo','Checa'],Australian:['Australiano','Australiana'],Mexican:['Mexicano','Mexicana'],
  Norwegian:['Noruego','Noruega'],Portuguese:['Portugués','Portuguesa'],Irish:['Irlandés','Irlandesa'],Austrian:['Austriaco','Austriaca'],Yugoslav:['Yugoslavo','Yugoslava'],Swiss:['Suizo','Suiza'],Argentine:['Argentino','Argentina'],Scotch:['Escocés','Escocesa'],Scandinavian:['Escandinavo','Escandinava'],
  Sicilian:['Siciliano','Siciliana'],Slav:['Eslavo','Eslava'],Catalan:['Catalán','Catalana'],Benoni:['Benoni','Benoni'],Center:['del Centro','del Centro'],Central:['Central','Central'],Symmetrical:['Simétrico','Simétrica'],Traditional:['Tradicional','Tradicional'],Orthodox:['Ortodoxo','Ortodoxa'],
  Modern:['Moderno','Moderna'],Classical:['Clásico','Clásica'],Closed:['Cerrado','Cerrada'],Open:['Abierto','Abierta'],Accelerated:['Acelerado','Acelerada'],Exchange:['del Cambio','del Cambio'],Advance:['del Avance','del Avance'],Dragon:['del Dragón','del Dragón'],Double:['Doble','Doble'],
  Quiet:['Tranquilo','Tranquila'],Wing:['de Flanco','de Flanco'],Knight:['del Caballo','del Caballo'],Bishop:['del Alfil','del Alfil'],Queen:['de Dama','de Dama'],King:['de Rey','de Rey'],"King's":['de Rey','de Rey'],"Queen's":['de Dama','de Dama'],'Two Knights':['de los Dos Caballos','de los Dos Caballos'],
  'Three Knights':['de los Tres Caballos','de los Tres Caballos'],'Four Knights':['de los Cuatro Caballos','de los Cuatro Caballos'],Lion:['del León','del León'],Rat:['de la Rata','de la Rata'],Hippopotamus:['del Hipopótamo','del Hipopótamo'],Kangaroo:['del Canguro','del Canguro']};
const TIPOQ={Variation:['Variante',1],Attack:['Ataque',0],Defense:['Defensa',1],Gambit:['Gambito',0],System:['Sistema',0],Opening:['Apertura',1],Countergambit:['Contragambito',0],Counterattack:['Contraataque',0],Formation:['Formación',1],Line:['Línea',1],Game:['Partida',1],Trap:['Trampa',1]};
// líneas típicas de las aperturas del catálogo, elegidas a mano y revisadas con Stockfish. Sin esto la línea seguiría por la
// rama con más variantes con nombre, que muchas veces es una rareza (la Italiana acababa en el Gambito Evans)
const LTIP={"Italian Game":"e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3",
  "Ruy Lopez":"e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3",
  "Scotch Game":"e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4 Ne5 Be2",
  "Vienna Game":"e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7 d4 O-O Bd3",
  "Queen's Pawn Game: London System":"d4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3",
  "Queen's Gambit":"d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3",
  "King's Gambit":"e4 e5 f4 exf4 Nf3 d5 exd5 Nf6 Bc4 Nxd5 O-O Be7 Bxd5 Qxd5 Nc3",
  "Italian Game: Evans Gambit":"e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O Nge7 cxd4 d5 exd5",
  "Danish Gambit":"e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2 d5 Bxd5 Nf6 Bxf7+ Kxf7 Qxd8 Bb4+ Qd2 Bxd2+ Nxd2",
  "Bishop's Opening":"e4 e5 Bc4 Nf6 d3 c6 Nf3 d5 Bb3 Bd6 O-O O-O exd5",
  "Four Knights Game":"e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6 Bg5 Bxc3 bxc3",
  "Ponziani Opening":"e4 e5 Nf3 Nc6 c3 Nf6 d4 Nxe4 d5 Ne7 Nxe5 Ng6 Nxg6 hxg6 Qe2",
  "English Opening":"c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6 O-O Be7 d3",
  "Catalan Opening":"d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2 a6 Qxc4",
  "Réti Opening":"Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O b3 c5 Bb2",
  "King's Indian Attack":"Nf3 Nf6 g3 d5 Bg2 e6 O-O Be7 d3 O-O Nbd2 c5 e4 Nc6 Re1",
  "Trompowsky Attack":"d4 Nf6 Bg5 e6 e4 h6 Bxf6 Qxf6 Nf3 d6 Nc3 Nd7 Qd2",
  "Queen's Pawn Game: Colle System":"d4 d5 Nf3 Nf6 e3 e6 Bd3 c5 c3 Nc6 Nbd2 Bd6 O-O O-O dxc5 Bxc5 e4",
  "Bird Opening":"f4 d5 Nf3 g6 g3 Bg7 Bg2 Nf6 O-O O-O d3 c5 Nc3",
  "Sicilian Defense":"e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Bg5 e6 Qd2 Be7 O-O-O O-O",
  "Sicilian Defense: Najdorf Variation":"e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O Be3 Be6",
  "Sicilian Defense: Dragon Variation":"e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7",
  "French Defense":"e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6 Be3 cxd4 Nxd4 Bc5",
  "Caro-Kann Defense":"e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7",
  "Scandinavian Defense":"e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6",
  "Pirc Defense":"e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O c6",
  "Alekhine Defense":"e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4 Be2 e6 O-O Be7 c4 Nb6",
  "Russian Game":"e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7",
  "Italian Game: Two Knights Defense":"e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Be2 h6 Nf3 e4",
  "Ruy Lopez: Berlin Defense":"e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8",
  "Philidor Defense":"e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7 O-O O-O Re1 c6",
  "Elephant Gambit":"e4 e5 Nf3 d5 exd5 Bd6 d4 e4 Ne5 Nf6 Nc3 O-O",
  "Latvian Gambit":"e4 e5 Nf3 f5 Nxe5 Qf6 d4 d6 Nc4 fxe4 Nc3 Qg6 f3 exf3 Qxf3 Nf6",
  "Queen's Gambit Declined":"d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6",
  "Queen's Gambit Accepted":"d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6",
  "Slav Defense":"d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4",
  "Semi-Slav Defense":"d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5",
  "King's Indian Defense":"d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7",
  "Nimzo-Indian Defense":"d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6",
  "Grünfeld Defense":"d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Rb1 O-O",
  "Dutch Defense":"d4 f5 c4 Nf6 g3 e6 Bg2 Be7 Nf3 O-O O-O d6 Nc3 Qe8",
  "Benoni Defense":"d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6 Nf3 Bg7 Be2 O-O",
  "Benko Gambit":"d4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 Bxa6 Nc3 d6 e4 Bxf1 Kxf1 g6",
  "Queen's Indian Defense":"d4 Nf6 Nf3 b6 c4 e6 g3 Bb7 Bg2 Be7 O-O O-O Nc3 Ne4",
  "Bogo-Indian Defense":"d4 Nf6 c4 e6 Nf3 Bb4+ Bd2 Qe7 g3 Nc6 Bg2 Bxd2+ Nbxd2 d6 O-O O-O",
  "Modern Defense":"d4 g6 e4 Bg7 Nc3 d6 Be3 a6 Qd2 b5 f3 Nd7",
  "Englund Gambit":"d4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Nc3 Bb4"};
const ltip=n=>{if(typeof LTIP[n]==='string'){const g=new Chess();LTIP[n]=LTIP[n].split(' ').map(x=>{const m=g.move(x);return m.from+m.to+(m.promotion||'')})}return LTIP[n]};
const apLado=n=>(OCAT.find(x=>x[2].includes(n))||[])[1];
// seguimiento de la línea: ✓ seguida, ✗ salida, ▶ la que toca ahora (+ flecha verde en el tablero)
var OL={key:'',all:null};
['mouseenter','mouseleave','transitionend','click'].forEach(ev=>$('odrawer').addEventListener(ev,()=>setTimeout(()=>{try{olArrow()}catch(e){}},30)));
// la misma idea contada en tercera persona (para las jugadas del rival)
const third=t=>t.replace(/\b([Pp]ones|[Ss]acas|[Gg]anas|[Ee]nrocas|[Pp]eleas|[Rr]efuerzas|[Pp]reparas|[Cc]olocas|[Mm]ueves|[Mm]ejoras|[Dd]as|[Aa]menazas|[Aa]bres|[Dd]esarrollas|[Cc]apturas|[Oo]cupas|[Cc]oronas|[Hh]aces|[Aa]tacas|[Aa]ctivas)\b/g,w=>w.slice(0,-1))
  .replace(/al rey rival/g,'a tu rey').replace(/una pieza rival/g,'una pieza tuya').replace(/[Tt]e comes/g,m=>m[0]==='T'?'Se come':'se come').replace(/\bTu (\w)/g,'Su $1').replace(/\btu (rey|centro)\b/g,'su $1').replace(/\btus piezas\b/g,'sus piezas').replace(/\btu propio\b/g,'su propio');
// ===== Qué logra una jugada en ESTA posición, contado en concreto (entrenador de "Jugar") =====
// who: 'me' = tu jugada (tú hablas en 2ª persona) · 'riv' = jugada del rival (3ª persona, avisándote a ti)
const XB=fen=>{const g=new Chess(fen),B={};for(const f of 'abcdefgh')for(let r=1;r<=8;r++){const p=g.get(f+r);if(p)B[f+r]=p}Object.defineProperty(B,'_f',{value:fen});return B};
const XS=(c,r)=>c>=0&&c<8&&r>=1&&r<=8?'abcdefgh'[c]+r:null;
const xBy=(B,sq,col)=>Object.keys(B).filter(s=>B[s].color===col&&xAtt(B,s).includes(sq));
// ¿puede el bando col capturar ya en sq? (jugada legal)
const xCanTake=(B,sq,col)=>B._f?legalFor(B._f,col).some(m=>m.to===sq&&m.captured):xBy(B,sq,col).length>0;
const xKing=(B,col)=>Object.keys(B).find(s=>B[s].type==='k'&&B[s].color===col);
const xDist=(a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(a[1]-b[1]));
// revisión: qué logra la jugada i, con las mismas explicaciones concretas que el entrenador
const playedU=i=>hist[i].from+hist[i].to+(hist[i].promotion||'');
const pzA=(t,sq)=>`${t==='q'||t==='r'?'la':'el'} ${NAME[t]} a ${sq}`;
// modo práctica: tú juegas tu lado, el entrenador responde con jugadas de la teoría
let prac=null;
// jugada que toca ahora: la de la línea aprendida (o la más jugada si la línea terminó)
const pracNext=()=>{const u=prac.path[prac.ply];return u&&prac.t.ch[u]?u:(kids(prac.t)[0]||[])[0]};
// veredicto de tu última jugada: la misma insignia que se ve sobre la pieza y una frase. Se queda hasta que vuelvas a mover
const PNO=['✗','No es la jugada de esta apertura','c-blun'];
const pracVer=(ok,t)=>`<div class="prv ${ok?'ok':'no'}" role="status"><span class="tag ${ok?'c-best':'c-blun'}">${ok?CATS.best[0]:PNO[0]}</span><span>${t}</span></div>`;
$('otab').onclick=()=>{if(!$('odrawer').classList.contains('pinned'))$('odrawer').classList.toggle('open')};
for(const [id,side] of [['drawer','pinL'],['odrawer','pinR']]){
  $(id).querySelector('.pin').onclick=e=>{e.stopPropagation();const on=!$(id).classList.contains('pinned');setPin(id,side,on);if(!on){$(id).classList.remove('open');document.activeElement&&document.activeElement.blur()}};
  try{if(localStorage.getItem(side)==='1')setPin(id,side,true)}catch(e){}}

// ---------- Mi repertorio ----------
const REP=()=>LS.get('repertorio',{w:[],b:[]});
// ---------- Jugar contra Stockfish ----------
let game=null;
const LEVELS=[[1,.4,60],[2,.25,80],[4,.15,120],[6,.08,200],[8,.04,300],[10,.02,500],[13,0,800],[16,0,1200]];
const LVN=['1 · Principiante','2 · Novato','3 · Casual','4 · Intermedio','5 · Club','6 · Avanzado','7 · Fuerte','8 · Máximo'];
// cuánto espera el rival antes de responder, para que alcances a leer el comentario
const VEL={rapido:[700,'Rápido'],normal:[2500,'Normal'],lento:[5000,'Lento'],manual:[0,'Yo pulso Seguir']};
const velKey=()=>{const k=LS.get('gvel','normal');return VEL[k]?k:'normal'};
const GI=(d=>Object.fromEntries(Object.entries(d).map(([k,v])=>[k,`<svg class="gico" viewBox="0 0 24 24" aria-hidden="true">${v}</svg>`])))({
  two:'<circle cx="9" cy="8" r="3.5"/><path d="M2.500 20c0-4 2.800-6.500 6.500-6.500s6.500 2.500 6.500 6.500"/><path d="M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.200c2.200.9 3.500 3 3.500 5.800"/>',again:'<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',exit:'<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h10"/>',bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  rew:'<path d="M11 6 4 12l7 6z"/><path d="M20 6l-7 6 7 6z"/>',clock:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M10 2h4"/>',
  flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',play:'<path d="M7 4l13 8-13 8z"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  crown:'<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',hash:'<path d="M9 3 7 21M17 3l-2 18M4 9h17M3 15h17"/>',back:'<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',next:'<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',chev:'<path d="m6 9 6 6 6-6"/>'});
const VELC={rapido:'Rápido',normal:'Normal',lento:'Lento',manual:'Manual'};
const velBtn=()=>`<button data-c="gvel" title="Cuánto espera el rival antes de jugar, para que leas el comentario (pulsa para cambiar)">${GI.clock}<span>${VELC[velKey()]||VEL[velKey()][1]}</span></button>`;
// Rival por Elo: el motor mira varias jugadas candidatas y elige como lo haría una persona de ese nivel
const ELOS=[100,200,400,600,800,900,1000,1200,1400,1600,1800,2000,2200,2400,2600,2800,3200];
const eloName=e=>e>=3200?'Máximo':e<400?'Debutante':e<600?'Principiante':e<900?'Novato':e<1200?'Intermedio':e<1600?'Intermedio II':e<2000?'Avanzado':e<2400?'Experto':e<2800?'Maestro':'Gran Maestro';
const eloTxt=e=>e>=3200?'Stockfish al máximo':`Elo ${e}`;
// [elo, profundidad, temperatura (cuánto se equivoca entre las candidatas), probabilidad de un descuido "humano"]
// [elo, profundidad, temperatura, probabilidad de descuido, probabilidad de no ver la mejor jugada]
const ELOP=[[100,1,48,.36,.75],[200,2,38,.29,.7],[400,3,28,.21,.62],[600,5,16,.14,.5],[800,6,11,.11,.42],[1000,7,6,.1,.36],[1200,8,4,.085,.32],[1400,9,2.8,.07,.27],[1600,11,2.1,.05,.22],[1800,11,2.2,.035,.18],[2000,12,1.9,.006,.15],[2200,15,.8,0,.07],[2400,17,.45,0,.04],[2800,18,.15,0,.01],[3200,20,0,0,0]];
const hereFen=()=>view&&view.fen?view.fen:(fens[idx]||new Chess().fen());
$('playbtn').onclick=showPlaySetup;
// Pedir la jugada (Pista) o ver un mate concreto (Mate) es ayuda: esa partida queda en tu historial, pero no cuenta para tu Elo, metas, logros ni estadísticas
const conPistas=r=>!!(r&&r.hints);
// aviso al terminar (tarjeta final del entrenador y tarjeta después del análisis)
const avisoPistas=n=>+n>0?`<span class="nocta" role="note">${GI.bulb}<span><b>Usaste ${plur(+n,'pista','pistas')}: esta partida no cuenta</b> para tu Elo ni tus logros.</span></span>`:'';
// partidas analizadas que cuentan: sin las del entrenador en las que pediste pistas
const histCuenta=()=>Object.values(LS.get('historial',{})).filter(g=>g&&!g.pistas);
// una sola vez: marca las que ya estaban analizadas antes de que las pistas dejaran de contar
setTimeout(()=>{if(LS.get('pistasMarcadas',0))return;const H=LS.get('historial',{});let n=0;
  for(const r of botGames())if(conPistas(r)){const g=H[botKey(r)];if(g&&!g.pistas){g.pistas=r.hints;n++}}
  if(n)LS.set('historial',H);LS.set('pistasMarcadas',1)},2500);
const acOn=()=>LS.get('consejoAp',true);
let ACP=null;
// posiciones por las que pasa la línea típica de una apertura
const ACL={};
const acMove=(fen,u)=>new Chess(fen).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
// por qué tu jugada fue mala, en una frase (mira la mejor respuesta del rival)
// ---------- Detectores del entrenador: tácticas, rey, cambios y peones, línea concreta y tus errores repetidos ----------
const sideOf=p=>p===p.toUpperCase()?'w':'b';
const slowFlaws=(...a)=>moveFlaws(...a).map(x=>x[1]);
// limpieza única: quita del historial las partidas analizadas en las que no jugabas tú
try{if(!localStorage.getItem('pzLimpio')&&myName()){const n=myName(),P=JSON.parse(localStorage.getItem('puzzles')||'{}'),H=JSON.parse(localStorage.getItem('historial')||'{}');let a=0,b=0;
  for(const k of Object.keys(P))if((P[k].vs||'').trim().toLowerCase()===n){delete P[k];a++}
  for(const k of Object.keys(H))if((H[k].vs||'').trim().toLowerCase()===n){delete H[k];b++}
  if(a)localStorage.setItem('puzzles',JSON.stringify(P));if(b)localStorage.setItem('historial',JSON.stringify(H));localStorage.setItem('pzLimpio','1')}}catch(e){}
try{if(!localStorage.getItem('histLimpio')&&myName()){const H=JSON.parse(localStorage.getItem('historial')||'{}'),n=myName();let k0=0;
  for(const k of Object.keys(H)){const suf=k.replace(/^([a-h][1-8][a-h][1-8])+/,'').toLowerCase();if(suf&&!suf.includes(n)&&!suf.includes('yo')){delete H[k];k0++}}
  if(k0)localStorage.setItem('historial',JSON.stringify(H));localStorage.setItem('histLimpio','1')}}catch(e){}
// puzzles de partidas ajenas: su rival no aparece en ninguna de tus partidas guardadas
try{if(!localStorage.getItem('pzLimpio2')&&myName()){const P=JSON.parse(localStorage.getItem('puzzles')||'{}'),H=Object.values(JSON.parse(localStorage.getItem('historial')||'{}'));
  if(H.length){const vs=new Set(H.map(g=>(g.vs||'').trim().toLowerCase())),d0=H.map(g=>g.date||'').sort()[0]||'';let a=0;
    for(const k of Object.keys(P)){const p=P[k],v=(p.vs||'').trim().toLowerCase();if(v&&!vs.has(v)&&(p.date||'')>=d0){delete P[k];a++}}
    if(a)localStorage.setItem('puzzles',JSON.stringify(P))}
  localStorage.setItem('pzLimpio2','1')}}catch(e){}
// tipos sin una causa concreta: no sirven como aviso y solo salen en las listas si no hay nada mejor
const KVAGO=['worse','slow'],kOrden=(a,b)=>KVAGO.includes(a[0])-KVAGO.includes(b[0])||b[1]-a[1];
const mateTxt=M=>`jaque mate${M.n>1?' en '+M.n:''}`;
// ---------- Ver el error en el tablero desde el texto del entrenador (partida en vivo) ----------
// data-lv = "fen|jugadas uci" (se ve la posición tras la última) y, para el error entero, "|insignia|castigo|lo que era mejor".
// Con el ratón encima se ve; al salir del recuadro vuelve la partida tal como iba; con clic queda fijo.
var LV=null;
// solo cuando mueves el ratón de verdad: si el texto cambia debajo del ratón quieto, el navegador también avisa con mouseover,
// y eso tapaba la jugada del rival a mitad de su animación. LVT: hasta cuándo se deja ver esa jugada antes de enseñar nada
var LVT=0;
$('coach').addEventListener('mousemove',e=>{if(!(e.movementX||e.movementY)||performance.now()<LVT)return;
  if(LV&&LV.pin&&LV.v===view)return;const box=e.target.closest('.lvb');if(!box)return;
  const el=e.target.closest('[data-lv]')||(LV&&LV.box===box?null:box.querySelector('[data-lv]'));if(el)lvShow(el)});
$('coach').addEventListener('mouseout',e=>{if(!LV||LV.pin||(e.relatedTarget&&LV.box.contains(e.relatedTarget)))return;lvBack()});
$('coach').addEventListener('click',e=>{if(e.target.closest('.lvback')){e.stopPropagation();lvBack();return}
  const el=e.target.closest('.lvb [data-lv]');if(!el||!game)return;e.stopPropagation();
  if(LV&&LV.pin&&LV.el===el){lvBack();return}
  lvShow(el);if(!LV)return;LV.pin=true;LV.box.classList.add('lvpin');
  if(!$('coach').querySelector('.lvback'))LV.box.closest('.say').insertAdjacentHTML('beforeend','<button type="button" class="small lvback">📌 Fijado · Volver a la partida</button>')});
// cualquier otra acción (tocar el tablero, un botón, las flechas del teclado) vuelve primero a la partida
document.addEventListener('pointerdown',e=>{if(!LV||e.target.closest('#coach .say'))return;const own=LV.v===view;lvBack();
  if(own&&e.target.closest('#board')){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('keydown',e=>{if(!LV)return;lvBack();if(e.key==='Escape')e.stopPropagation()},true);
// ---------- Piensa antes de mover (opcional) ----------
// Si tu jugada pierde una pieza (o deja que te den mate), el entrenador no la acepta todavía: te pregunta qué puede hacer tu rival.
// Puedes contestar moviendo tú la pieza del rival, cambiar de jugada (cuenta igual que rebobinar) o jugarla de todos modos.
// No dice la respuesta ni qué era mejor, así que no es una pista y la partida sigue contando.
// G.pz = {mv: tu jugada en duda, after: evaluación, msg: lo que se explica si la juegas igual, duda, pinta, fen, fails, visto}
const pzOn=()=>LS.get('piensaAntes',false);
const pzBtn=()=>{const on=pzOn();return `<button type="button" class="sw${on?' on':''}" data-c="gpz" role="switch" aria-checked="${on}" title="Si vas a perder una pieza, antes de aceptar tu jugada te pregunto qué puede hacer tu rival. No te digo la respuesta y la partida sigue contando para tu Elo"><i></i>Piensa antes de mover</button>`};
const pzBase=(G,o)=>Object.assign({pz:true,fen:G.pz.fen,hl:G.pz.mv,trying:!G.pz.visto,marks:{},arrows:'',badge:{sq:G.pz.mv.to,cat:'duda',c:['🤔','¿Qué puede hacer tu rival?','c-duda']}},o);
const pzTurno=G=>({fen:G.pz.fen,best:'',sel:null,fails:0,piensa:true});
const pzBtns=()=>`<div class="gch"><button class="pri" data-c="gundo">${GI.rew} Cambiar de jugada</button><button data-c="gpzok">Jugarla igual</button><span class="sp"></span>${pzBtn()}</div>`;
const probada=L=>({n:L.n,san:L.san,cat:L.cat,best:(()=>{try{return L.best?uciToSan(L.fenB,L.best):''}catch(e){return ''}})(),why:L.why||''});
// ---------- Reloj de la partida (opcional) ----------
// G.clk = {w,b: ms que le quedan a cada uno, i: incremento en ms, sn: relojes después de cada jugada (para rebobinar y para el PGN)}
const TCS=[['Bala',[[1,0],[2,1]]],['Blitz',[[3,0],[3,2],[5,0],[5,3]]],['Rápida',[[10,0],[10,5],[15,10],[20,0],[30,0]]],['Clásica',[[60,0],[90,30]]]];
const tcTxt=t=>`${String(t.b/60).replace('.',',')}\u00a0min${t.i?`\u00a0+\u00a0${t.i}\u00a0s`:''}`;
const tcNorm=t=>{t=t||{b:600,i:0};const n=(v,a,z,d)=>Number.isFinite(+v)?Math.min(z,Math.max(a,+v)):d;return {b:Math.round(n(t.b,30,10800,600)),i:Math.round(n(t.i,0,60,0)),on:!!t.on,otro:!!t.otro}};
const tcCfg=()=>tcNorm(LS.get('gtiempo',null));
const tcGet=()=>{const t=tcCfg();return t.on?{b:t.b,i:t.i}:null};
const clkCopia=G=>G.clk?{w:Math.round(G.clk.w),b:Math.round(G.clk.b),sn:G.clk.sn}:undefined;
const clkLow=G=>Math.min(20000,G.opts.tc.b*100);
// el rival se apura cuando le queda poco: nunca gasta en una jugada más de 1/k de su tiempo
const clkWait=(G,ms,k)=>G.clk?Math.min(ms,G.clk[G.color==='w'?'b':'w']/k):ms;
const clkEspera=async(G,gen)=>{while(G.paused&&game===G&&G.gen===gen)await new Promise(r=>setTimeout(r,120))};
document.addEventListener('click',e=>{const b=e.target.closest('[data-pausa]');if(b){e.stopPropagation();clkPausa(b.dataset.pausa==='1')}});
// relojes (en segundos) después de cada jugada, con décimas, y el PGN con {[%clk h:mm:ss]}
const clkList=G=>{if(!G.clk)return null;const w0=new Chess(G.fen0).turn();return G.sans.map((_,k)=>{const x=G.clk.sn[k+1];return x?Math.round(((k%2===0)===(w0==='w')?x[0]:x[1])/100)/10:0})};
// lo que se ve: 5 clases de reloj (aguja, anillo, arena, píxel y vela) que se vacían con el tiempo; --f es la parte que queda
const RJI={aguja:'<circle cx="12" cy="13.5" r="8.5"/><path d="M9.5 2h5"/><path class="mv" style="transform-origin:12px 13.5px;transform:rotate(calc(var(--f,1)*360deg))" d="M12 13.5V8"/>',
  anillo:'<circle cx="12" cy="12" r="9" opacity=".3" stroke-width="3"/><circle cx="12" cy="12" r="9" pathLength="100" stroke-width="3" stroke-linecap="butt" transform="rotate(-90 12 12)" style="stroke-dasharray:calc(var(--f,1)*100) 100"/>',
  arena:'<path d="M5 2.5h14M5 21.5h14M7 2.5v4l5 5.5 5-5.5v-4M7 21.5v-4l5-5.5 5 5.5v4"/><path class="fl mv" style="transform-origin:12px 11px;transform:scale(var(--f,1))" d="M8.2 5h7.6v1l-3.8 4.4L8.2 6z"/><path class="fl mv" style="transform-origin:12px 20.5px;transform:scaleY(calc(1 - var(--f,1)))" d="M8.2 20.5v-2l3.8-4 3.8 4v2z"/>',
  pixel:'<path shape-rendering="crispEdges" stroke-linecap="butt" stroke-linejoin="miter" d="M2 6h17v12H2zM21.5 9.5v5"/><path class="fl mv" shape-rendering="crispEdges" style="transform-origin:4.5px 12px;transform:scaleX(var(--f,1))" d="M4.5 8.5h12v7h-12z"/>',
  vela:'<path d="M5 21.5h14"/><path class="fl mv" style="transform-origin:12px 20px;transform:scaleY(calc(.25 + var(--f,1)*.75))" d="M8.5 9.5h7V20h-7z"/><path class="fl mv" style="transform:translateY(calc((1 - var(--f,1))*7.9px))" d="M12 1.5c2 2.300 2.600 3.400 2.600 4.500a2.600 2.600 0 0 1-5.200 0c0-1.100.6-2.200 2.600-4.500z"/>'};
setInterval(clkTick,100);
addEventListener('visibilitychange',()=>{clkTick();if(document.hidden&&game&&game.clk)saveLive()});addEventListener('pagehide',()=>{if(game&&game.clk){clkTick();saveLive()}});
// al terminar una partida con el entrenador: la cargamos y la analizamos juntos, sin pasos extra
var LIVEREV=false;const EVMIRA='Partida entre amigos';
let reviewT=0;
// ☑ "Sin parar": si te equivocas, el entrenador te dice qué era mejor y la partida sigue (sin pedirte rebobinar)
const sinpBtn=t=>{const on=LS.get('sinParar',false);return `<button type="button" class="sw sinp${on?' on':''}" data-c="gsinp" role="switch" aria-checked="${on}" title="Si te equivocas, el entrenador te dice qué era mejor y la partida sigue, sin pedirte rebobinar"><i></i>${t}</button>`};
// 🔁 Volver a jugar: otra partida con el mismo rival y los mismos ajustes
var LASTG=null;
// 📜 Historial de partidas contra el entrenador (LS 'partidasBot': la más nueva primero, máx. 60)
// Solo partidas terminadas (mate, tablas, rendirse…): las que quedaron a medias no se guardan, y las viejas 'aband' se borran
const BOTH_MAX=60;
// 🎯 Elo estimado: una sola cifra que junta todo lo que se sabe de ti, en la escala de Chess.com.
// Para cada Elo posible (100 a 2800) se mira qué tan bien explica: tus resultados contra cada rival, cuánto pierdes por jugada,
// tus errores graves, tu rating real y tus puzzles. Lo reciente pesa más. Las tablas salen de 1.900 partidas de Lichess.
// [Elo, pérdida típica por jugada en una partida, % de jugadas que son error grave]
const NIVT=[[100,108,12],[150,103,11.2],[300,88,9.7],[475,84,8],[650,71,6.7],[860,65,5.9],[1100,62,5.5],[1350,55,4.7],[1600,50,4.4],[1860,48,4],[2150,44,3.5],[2400,38,2.8],[2800,26,1.2]];
const LI2CC=[[400,100],[600,200],[800,400],[1000,550],[1200,750],[1400,980],[1600,1230],[1800,1470],[2000,1720],[2200,2000],[2400,2300],[2800,2800]];
const lerpT=(T,x,k=1)=>{if(x<=T[0][0])return T[0][k];for(let i=1;i<T.length;i++)if(x<=T[i][0]){const a=T[i-1],b=T[i];return a[k]+(b[k]-a[k])*(x-a[0])/(b[0]-a[0])}return T[T.length-1][k]};
const li2cc=r=>Math.round(lerpT(LI2CC,r));
const NIVG=[];for(let e=100;e<=2800;e+=25)NIVG.push([e,Math.log(lerpT(NIVT,e)),lerpT(NIVT,e,2)/100]);
const TCSD={rapid:80,classical:80,blitz:140,bullet:240,daily:240,correspondence:260};
const nivOk=r=>r&&!conPistas(r)&&r.elo&&r.elo<3200&&['win','lose','draw'].includes(r.res)&&r.sans&&r.sans.length>=14
  &&!(r.o&&(r.o.variant==='koth'||r.o.variant==='3check'))&&(r.fen0===new Chess().fen()||(r.o&&r.o.variant==='c960'));
// tu Elo de hoy, cuánto cambió y su recorrido. No se guarda: se rehace siempre desde tus partidas, igual en todos tus equipos
let ELOC=null;
window.eloEstimado=eloEstimado;
const eloFlecha=d=>`<svg class="eldi" viewBox="0 0 12 12" aria-hidden="true"><path d="${d>0?'M6 2l5 8H1z':d<0?'M6 10L1 2h10z':'M1 5h10v2H1z'}"/></svg>`;
window.eloBox=eloBox;
// el inicio se vuelve a dibujar cuando llegan partidas: el detalle sigue abierto si lo abriste
let eloAb=false;document.addEventListener('toggle',e=>{if(e.target.closest&&e.target.closest('.elob')&&e.target.isConnected)eloAb=e.target.open},true);
// 📈 Rival sugerido: un poco más fuerte que tu Elo estimado, según tus últimas partidas con el entrenador
const NIV_MIN=3;
window.nivelJugador=nivelJugador;
const plur=(n,a,b)=>`${n} ${n===1?a:b}`;
const nivelIco=N=>N.dir==='up'?'⬆':N.dir==='down'?'⬇':'✓';
window.showBotHistory=showBotHistory;window.botGames=botGames;
// ---------- Ayudas visuales sobre el tablero (finales) ----------
let aidOn=true;try{aidOn=localStorage.getItem('ayuda')!=='0'}catch(e){}
const SQN=(r,c)=>'abcdefgh'[c]+(8-r),onB=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const rcOf=sq=>[8-+sq[1],'abcdefgh'.indexOf(sq[0])];
const dXY=sq=>{const [r,c]=rcOf(sq);return flipped?[7-c,7-r]:[c,r]};
const shade=(sq,f,o)=>{const [x,y]=dXY(sq);return `<rect x="${x}" y="${y}" width="1" height="1" fill="${f}" opacity="${o}"/>`};
const dot=(sq,f,rad)=>{const [x,y]=dXY(sq);return `<circle cx="${x+.5}" cy="${y+.5}" r="${rad||.17}" fill="${f}" stroke="#fff" stroke-width=".04"/>`};
const xmark=(sq,f)=>{const [x,y]=dXY(sq);return `<path d="M${x+.3} ${y+.3}L${x+.7} ${y+.7}M${x+.7} ${y+.3}L${x+.3} ${y+.7}" stroke="${f}" stroke-width=".09" stroke-linecap="round"/>`};
const ring=(sq,f,r=.3)=>{const [x,y]=dXY(sq);return `<circle cx="${x+.5}" cy="${y+.5}" r="${r}" fill="none" stroke="${f}" stroke-width=".08"/>`};
const star=(sq,f)=>{const [x,y]=dXY(sq);return `<text x="${x+.5}" y="${y+.68}" text-anchor="middle" font-size=".5" fill="${f}" stroke="#fff" stroke-width=".02">★</text>`};
const findP=(b,ch)=>{const o=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(b[r][c]===ch)o.push(SQN(r,c));return o};
const cheb=(a,b2)=>{const [r1,c1]=rcOf(a),[r2,c2]=rcOf(b2);return Math.max(Math.abs(r1-r2),Math.abs(c1-c2))};
// cada tipo de ejercicio dibuja su ayuda y devuelve la explicación de lo que se ve
const AIDS={
  box(fen,myW){
    const box=kingBox(fen,myW),n=box.size,g=new Chess(fen);let h='';
    for(const q of box)h+=shade(q,'#e0443a',.22);h+=outline(box,'#c0392b');
    const k=findP(parseFen(fen),myW?'k':'K')[0],good=new Set(),kingMv=new Set();
    for(const m of g.moves({verbose:true})){const t=new Chess(fen);t.move(m);if(t.in_stalemate())continue;
      if(m.piece==='k'){if(cheb(m.to,k)<cheb(m.from,k)&&cheb(m.to,k)>=2)kingMv.add(m.to);continue}
      const nb=kingBox(t.fen(),myW);if(nb.size>=n)continue;
      const b2=parseFen(t.fen());if(cheb(m.to,k)<=1&&!attackSet(b2,myW,null).has(m.to))continue; // la pieza quedaría colgando
      good.add(m.to)}
    for(const q of good)h+=dot(q,'#2f9e4f');
    if(!good.size)for(const q of kingMv)h+=dot(q,'#2d7fd0');
    return {svg:h,txt:`Zona roja: la <b>caja</b> donde está encerrado el rey rival (${n} ${n===1?'casilla':'casillas'}). ${good.size?'Puntos verdes: jugadas que hacen la caja más pequeña sin dejar tu pieza en peligro.':'Ahora no se puede achicar la caja: puntos azules = acerca tu rey para ayudar.'}`}},
  square(fen,myW){
    const b=parseFen(fen),P=findP(b,myW?'p':'P'),K=findP(b,myW?'K':'k')[0],g=new Chess(fen);if(!P.length)return null;
    const [r,c]=rcOf(P[0]),steps=myW?Math.min(7-r,5)/*negro baja*/:Math.min(r,5);
    // negras (rival) coronan en la fila 1: el cuadrado va desde el peón hasta la fila 1
    const r0=myW?r:r-steps,r1=myW?r+steps:r;const kc=rcOf(K)[1];
    let c0=kc>=c?c:c-steps,c1=kc>=c?c+steps:c;if(c1>7){c0=c-steps;c1=c}if(c0<0){c0=c;c1=c+steps}
    const S=new Set();for(let rr=Math.max(r0,0);rr<=Math.min(r1,7);rr++)for(let cc=c0;cc<=c1;cc++)S.add(SQN(rr,cc));
    let h='';for(const q of S)h+=shade(q,'#f0c040',.28);h+=outline(S,'#d4a017');
    const inside=S.has(K);let ok=0;
    if(!inside)for(const m of g.moves({verbose:true}))if(m.piece==='k'){if(S.has(m.to)){h+=dot(m.to,'#2f9e4f');ok++}else h+=dot(m.to,'#d0473c',.1)}
    h+=ring(P[0],'#d4a017');
    return {svg:h,txt:inside?'Zona amarilla: el <b>cuadrado del peón</b>. ¡Tu rey ya está dentro! Síguelo y cómetelo.':`Zona amarilla: el <b>cuadrado del peón</b> (desde el peón hasta donde corona). ${ok?'Puntos verdes: desde ahí tu rey entra en el cuadrado y lo alcanza. Puntos rojos: no llega a tiempo.':'Tu rey ya no puede entrar en el cuadrado a tiempo.'}`}},
  key(fen,myW){
    const b=parseFen(fen),P=findP(b,myW?'P':'p'),K=findP(b,myW?'K':'k')[0],O=findP(b,myW?'k':'K')[0],g=new Chess(fen);if(!P.length)return null;
    const [r,c]=rcOf(P[0]),rank=myW?8-r:r+1,ahead=myW?-1:1,keys=new Set();
    const rows=rank<=4?[r+2*ahead]:[r+ahead,r+2*ahead];
    for(const rr of rows)for(let cc=c-1;cc<=c+1;cc++)if(onB(rr,cc))keys.add(SQN(rr,cc));
    let h='';for(const q of keys){h+=shade(q,'#2f9e4f',.22);h+=star(q,'#2f9e4f')}
    const onKey=keys.has(K),near=q=>Math.min(...[...keys].map(k=>cheb(q,k)));
    if(!onKey)for(const m of g.moves({verbose:true}))if(m.piece==='k'&&near(m.to)<near(K))h+=dot(m.to,'#2f9e4f');
    // oposición: reyes frente a frente con una casilla en medio
    let opp='';const [a1,b1]=rcOf(K),[a2,b3]=rcOf(O||K);
    if(O&&((a1===a2&&Math.abs(b1-b3)===2)||(b1===b3&&Math.abs(a1-a2)===2))){const [x1,y1]=dXY(K),[x2,y2]=dXY(O);
      h+=`<line x1="${x1+.5}" y1="${y1+.5}" x2="${x2+.5}" y2="${y2+.5}" stroke="#f0a020" stroke-width=".08" stroke-dasharray=".15 .1"/>`;
      opp=` Línea naranja: los reyes están en <b>oposición</b> (frente a frente); ${g.turn()===(myW?'w':'b')?'te toca a ti, así que la tiene el rival: rodéalo o haz una jugada de espera':'el rival tiene que ceder el paso'}.`}
    return {svg:h,txt:(onKey?'¡Tu rey está en una <b>casilla clave</b> (estrella)! Ahora el peón corona seguro: avanza con cuidado de no ahogar.':'Estrellas verdes: las <b>casillas clave</b>. Si tu rey llega a una, el peón corona seguro. Puntos verdes: jugadas de rey que te acercan a ellas.')+opp}},
  escape(fen,myW){
    const b=parseFen(fen),k=findP(b,myW?'k':'K')[0];if(!k)return null;
    const att=attackSet(b,myW,k),[r,c]=rcOf(k);let h=ring(k,'#c0392b'),free=0;
    for(let a=-1;a<=1;a++)for(let b2=-1;b2<=1;b2++){if(!a&&!b2)continue;const rr=r+a,cc=c+b2;if(!onB(rr,cc))continue;const q=SQN(rr,cc),p=b[rr][cc];
      if(p&&(p===p.toUpperCase())!==myW)h+=xmark(q,'#888');else if(att.has(q))h+=xmark(q,'#d0473c');else{h+=dot(q,'#2f9e4f',.2);free++}}
    return {svg:h,txt:`Alrededor del rey rival: <b>✕ rojas</b> = casillas que ya controlas, <b>✕ grises</b> = tapadas por sus propias piezas, <b>círculos verdes</b> = por donde puede escapar (${free}). Busca un jaque que no deje ninguna salida.`}},
};
$('finbtn').onclick=showLessons;

// ---------- Puzzles por tema ----------
var puzTema='';
const TEMAS={mate:['Jaque mate','👑'],fork:['Horquillas (doble ataque)','🍴'],pin:['Clavadas','📌'],disc:['Ataques descubiertos','💥'],free:['Piezas sin defensa','🎁'],pos:['Mejorar la posición','🧭']};
var puzGrupo='',LPG='',PZEND=null;
// grupos de errores: une el tipo de error en que caíste (p.kind) y la táctica que se te escapó (temaOf) con los temas de los puzzles de Lichess
const GRUPOS={
  colg:{n:'Piezas colgadas',i:'🎁',d:'Piezas que se quedan sin defensa: las tuyas que pierdes y las del rival que no te comes.',k:['hang','capture','matLoss','badTrade','missWin'],t:['free'],lp:['hangingPiece','trappedPiece']},
  fork:{n:'Horquillas',i:'🍴',d:'Una pieza que ataca dos cosas a la vez.',k:['fork'],t:['fork'],lp:['fork']},
  pin:{n:'Clavadas y pinchos',i:'📌',d:'Piezas en la misma línea que no se pueden mover sin perder algo.',k:['pin','skewer'],t:['pin'],lp:['pin','skewer']},
  disc:{n:'Ataques descubiertos',i:'💥',d:'Una pieza se mueve y destapa el ataque de otra.',k:['disc'],t:['disc'],lp:['discoveredAttack','doubleCheck']},
  mate:{n:'Jaque mate',i:'👑',d:'Mates que te dan o que se te escapan.',k:['mateAllow','mateMiss','backRank'],t:['mate'],lp:['mateIn1','mateIn2','backRankMate']},
  pos:{n:'Jugadas flojas',i:'🧭',d:'Sin táctica clara: jugadas lentas o que debilitan tu posición.',k:['slow','worse','late','passive','dev','block','queen','king','kingSafe','weakPawn'],t:['pos'],lp:[]}};
// si seleccionas la lista de jugadas y copias, se copia el PGN limpio (sin símbolos ni intentos rebobinados)
document.addEventListener('copy',e=>{const sel=getSelection();if(!sel||sel.isCollapsed)return;const n=sel.anchorNode&&(sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement);
  if(!n||!n.closest('#moves,#movc,.gmv,.gmoves'))return;const t=currentPgn();if(!t)return;e.clipboardData.setData('text/plain',t);e.preventDefault()});
// ---------- Coach con voz ----------
let voz=false;try{voz=localStorage.getItem('voz')==='1'}catch(e){}
const setVozBtn=()=>{$('voz').style.opacity=voz?1:.45;$('voz').title=voz?'Voz activada (toca para silenciar)':'Leer las explicaciones en voz alta'};setVozBtn();
$('voz').onclick=()=>{voz=!voz;try{localStorage.setItem('voz',voz?'1':'0')}catch(e){}setVozBtn();if(!voz&&window.speechSynthesis)speechSynthesis.cancel();else speakCur(true)};
const SPK={R:'rey',D:'dama',T:'torre',A:'alfil',C:'caballo'};
let spkT=null;
new MutationObserver(()=>{if(voz)speakCur()}).observe($('coach'),{childList:true});
// ---------- Adivina la jugada (partidas de maestros) ----------
var gs=null;
const MASTERS={
  legal:['El mate de Légal','Légal contra Saint Brie','París, 1750','w','1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 g6 5.Nxe5 Bxd1 6.Bxf7+ Ke7 7.Nd5#','Una trampa famosa: Légal entrega su dama para dar mate.'],
  reti:['Réti contra Tartakower','Richard Réti contra Savielly Tartakower','Viena, 1910','w','1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Qd3 e5 6.dxe5 Qa5+ 7.Bd2 Qxe5 8.O-O-O Nxe4 9.Qd8+ Kxd8 10.Bg5+ Kc7 11.Bd8#','Una partida corta con un sacrificio de dama espectacular.'],
  opera:['La partida de la ópera','Paul Morphy contra el Duque de Brunswick y el Conde Isouard','París, 1858','w','1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3 Qe7 8.Nc3 c6 9.Bg5 b5 10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O Rd8 13.Rxd7 Rxd7 14.Rd1 Qe6 15.Bxd7+ Nxd7 16.Qb8+ Nxb8 17.Rd8#','La mejor lección de desarrollo rápido: todas las piezas atacan.'],
  inmortal:['La Inmortal','Adolf Anderssen contra Lionel Kieseritzky','Londres, 1851','w','1.e4 e5 2.f4 exf4 3.Bc4 Qh4+ 4.Kf1 b5 5.Bxb5 Nf6 6.Nf3 Qh6 7.d3 Nh5 8.Nh4 Qg5 9.Nf5 c6 10.g4 Nf6 11.Rg1 cxb5 12.h4 Qg6 13.h5 Qg5 14.Qf3 Ng8 15.Bxf4 Qf6 16.Nc3 Bc5 17.Nd5 Qxb2 18.Bd6 Bxg1 19.e5 Qxa1+ 20.Ke2 Na6 21.Nxg7+ Kd8 22.Qf6+ Nxf6 23.Be7#','Anderssen entrega las dos torres, un alfil y la dama, y da mate con las piezas menores.'],
  siempreviva:['La Siempreviva','Adolf Anderssen contra Jean Dufresne','Berlín, 1852','w','1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O d3 8.Qb3 Qf6 9.e5 Qg6 10.Re1 Nge7 11.Ba3 b5 12.Qxb5 Rb8 13.Qa4 Bb6 14.Nbd2 Bb7 15.Ne4 Qf5 16.Bxd3 Qh5 17.Nf6+ gxf6 18.exf6 Rg8 19.Rad1 Qxf3 20.Rxe7+ Nxe7 21.Qxd7+ Kxd7 22.Bf5+ Ke8 23.Bd7+ Kf8 24.Bxe7#','Ataque en el centro y una combinación final preciosa.'],
  lasker:['Caza del rey','Edward Lasker contra George Thomas','Londres, 1912','w','1.d4 e6 2.Nf3 f5 3.Nc3 Nf6 4.Bg5 Be7 5.Bxf6 Bxf6 6.e4 fxe4 7.Nxe4 b6 8.Ne5 O-O 9.Bd3 Bb7 10.Qh5 Qe7 11.Qxh7+ Kxh7 12.Nxf6+ Kh6 13.Neg4+ Kg5 14.h4+ Kf4 15.g3+ Kf3 16.Be2+ Kg2 17.Rh2+ Kg1 18.Kd2#','Lasker entrega la dama y persigue al rey negro por todo el tablero hasta darle mate en la primera fila.'],
  rubinstein:['La inmortal de Rubinstein','Georg Rotlewi contra Akiba Rubinstein','Lodz, 1907','b','1.d4 d5 2.Nf3 e6 3.e3 c5 4.c4 Nc6 5.Nc3 Nf6 6.dxc5 Bxc5 7.a3 a6 8.b4 Bd6 9.Bb2 O-O 10.Qd2 Qe7 11.Bd3 dxc4 12.Bxc4 b5 13.Bd3 Rd8 14.Qe2 Bb7 15.O-O Ne5 16.Nxe5 Bxe5 17.f4 Bc7 18.e4 Rac8 19.e5 Bb6+ 20.Kh1 Ng4 21.Be4 Qh4 22.g3 Rxc3 23.gxh4 Rd2 24.Qxd2 Bxe4+ 25.Qg2 Rh3','Rubinstein sacrifica la dama y las torres para que sus dos alfiles apunten al rey blanco.'],
  morphy:['Morphy contra Paulsen','Louis Paulsen contra Paul Morphy','Nueva York, 1857','b','1.e4 e5 2.Nf3 Nc6 3.Nc3 Nf6 4.Bb5 Bc5 5.O-O O-O 6.Nxe5 Re8 7.Nxc6 dxc6 8.Bc4 b5 9.Be2 Nxe4 10.Nxe4 Rxe4 11.Bf3 Re6 12.c3 Qd3 13.b4 Bb6 14.a4 bxa4 15.Qxa4 Bd7 16.Ra2 Rae8 17.Qa6 Qxf3 18.gxf3 Rg6+ 19.Kh1 Bh3 20.Rd1 Bg2+ 21.Kg1 Bxf3+ 22.Kf1 Bg2+ 23.Kg1 Bh3+ 24.Kh1 Bxf2 25.Qf1 Bxf1 26.Rxf1 Re2 27.Ra1 Rh6 28.d4 Be3','Morphy entrega su dama para abrir el enroque blanco y atacar con torres y alfiles.'],
  kasparov:['La inmortal de Kasparov','Garry Kasparov contra Veselin Topalov','Wijk aan Zee, 1999','w','1.e4 d6 2.d4 Nf6 3.Nc3 g6 4.Be3 Bg7 5.Qd2 c6 6.f3 b5 7.Nge2 Nbd7 8.Bh6 Bxh6 9.Qxh6 Bb7 10.a3 e5 11.O-O-O Qe7 12.Kb1 a6 13.Nc1 O-O-O 14.Nb3 exd4 15.Rxd4 c5 16.Rd1 Nb6 17.g3 Kb8 18.Na5 Ba8 19.Bh3 d5 20.Qf4+ Ka7 21.Rhe1 d4 22.Nd5 Nbxd5 23.exd5 Qd6 24.Rxd4 cxd4 25.Re7+ Kb6 26.Qxd4+ Kxa5 27.b4+ Ka4 28.Qc3 Qxd5 29.Ra7 Bb7 30.Rxb7 Qc4 31.Qxf6 Kxa3 32.Qxa6+ Kxb4 33.c3+ Kxc3 34.Qa1+ Kd2 35.Qb2+ Kd1 36.Bf1 Rd2 37.Rd7 Rxd7 38.Bxc4 bxc4 39.Qxh8 Rd3 40.Qa8 c3 41.Qa4+ Ke1 42.f4 f5 43.Kc1 Rd2 44.Qa7','Kasparov entrega una torre y arrastra al rey negro hasta el otro lado del tablero. Muy difícil: ¡no te desanimes!'],
  siglo:['La partida del siglo','Donald Byrne contra Bobby Fischer (13 años)','Nueva York, 1956','b','1.Nf3 Nf6 2.c4 g6 3.Nc3 Bg7 4.d4 O-O 5.Bf4 d5 6.Qb3 dxc4 7.Qxc4 c6 8.e4 Nbd7 9.Rd1 Nb6 10.Qc5 Bg4 11.Bg5 Na4 12.Qa3 Nxc3 13.bxc3 Nxe4 14.Bxe7 Qb6 15.Bc4 Nxc3 16.Bc5 Rfe8+ 17.Kf1 Be6 18.Bxb6 Bxc4+ 19.Kg1 Ne2+ 20.Kf1 Nxd4+ 21.Kg1 Ne2+ 22.Kf1 Nc3+ 23.Kg1 axb6 24.Qb4 Ra4 25.Qxb6 Nxd1 26.h3 Rxa2 27.Kh2 Nxf2 28.Re1 Rxe1 29.Qd8+ Bf8 30.Nxe1 Bd5 31.Nf3 Ne4 32.Qb8 b5 33.h4 h5 34.Ne5 Kg7 35.Kg1 Bc5+ 36.Kf1 Ng3+ 37.Ke1 Bb4+ 38.Kd1 Bb3+ 39.Kc1 Ne2+ 40.Kb1 Nc3+ 41.Kc1 Rc2#','Fischer, con 13 años, sacrifica su dama y gana con un "molino" de jaques. Juegas con negras.'],
};
$('mastbtn').onclick=showMasters;
// los juegos de piezas viven en datos/piezas.js: se cargan al inicio solo si usas uno, o al abrir el menú (ver cargaPiezas)
const PSETS=Object.assign({},window.PIEZAS);
const LSk={get(k,d){try{return localStorage.getItem(k)||d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const BOARDS={tema:['Del tema'],verde:['Verde','#eeeed2','#769656'],madera:['Madera','#f0d9b5','#b58863'],nogal:['Nogal','#d8b48a','#6e4a2e'],azul:['Azul','#dee3e6','#8ca2ad'],marino:['Marino','#c9d6e8','#3e5f8a'],gris:['Gris','#e8e8e8','#9a9a9a'],carbon:['Carbón','#b8b8b8','#4a4a4a'],morado:['Morado','#ece4f5','#8f72b5'],rosa:['Rosa','#fbe4ec','#d97a9b'],coral:['Coral','#f5e6d8','#d0856b'],arena:['Arena','#f3e7c9','#c9a66b'],menta:['Menta','#e9f5ec','#6aa483'],esmeralda:['Esmeralda','#d9f0e3','#2e8b57'],turquesa:['Turquesa','#dff4f4','#3a9a9a'],hielo:['Hielo','#eaf6fb','#7fb3c8'],rojo:['Rojo','#f6e3df','#b5413b'],noche:['Noche','#c9d1d9','#4b6584'],contraste:['Alto contraste','#ffffff','#3a3a3a']};
// tableros realistas: [nombre, color medio claro, oscuro, descripción]; la foto es tableros/<clave>.webp y mini.webp trae las muestras en este orden
const BREAL={nogalr:['Nogal real','#debd89','#815637','Nogal y arce con su veta'],caoba:['Caoba','#dea975','#7b3826','Madera rojiza barnizada'],ebano:['Ébano','#cdb48f','#58473c','Madera oscura y fresno'],arce:['Arce y cerezo','#efdcb9','#bf8552','Madera clara y suave'],raiz:['Raíz de nogal','#d7ac73','#824f2b','Madera con nudos y remolinos'],marmolr:['Mármol verde','#e4e1dc','#5b7c6c','Mármol blanco y verde pulido'],marmolnegro:['Mármol negro','#e1d5c3','#57585b','Mármol crema y negro con vetas doradas'],piedra:['Granito','#cec9c1','#6c7076','Piedra moteada gris'],metal:['Metal','#c3c9ce','#727b84','Acero cepillado'],vidrio:['Vidrio','#d5e3e0','#729e9c','Vidrio esmerilado y brillante'],hielor:['Mar helado','#e3f0f4','#73a6c0','Hielo con grietas'],cuero:['Cuero','#c2a680','#76432a','Cuero cosido a mano'],pergamino:['Pergamino','#e4d0a5','#9d7951','Papel antiguo pintado con tinta'],torneo:['Torneo','#f1ecd6','#4a7a50','Lona enrollable de torneo']};
Object.assign(BOARDS,BREAL);
const boardImg=k=>BREAL[k]?`tableros/${k}.webp`:'';
let curSkin='noche';
const B3D={no:['Plano (2D)','','','','El tablero de siempre, visto desde arriba'],madera:['Madera','#f3d9ab','#a96f3c','#5a3019','Tablero de madera con marco de nogal'],
  marmol:['Mármol','#f1eee8','#5d726d','#c9a646','Mármol blanco y verde con marco dorado'],hielo:['Hielo','#eef9ff','#7db8de','#bfe6fb','Casillas de hielo que brillan'],
  ojitos:['Caramelo','#fff3dc','#f49cc0','#ff5e8e','Tablero de caramelo con marco a rayas'],galaxia:['Galaxia','#9aa3f0','#3c3f92','#7df9ff','Tablero espacial con estrellas y marco de neón']};
// modelos de piezas 3D y sus colores: se eligen aparte del tablero 3D (como en 2D)
const B3PZ={clasicas:['Clásicas','Las de torneo de toda la vida'],ojitos:['Con ojitos','Parpadean, te miran y se asustan cuando las agarras'],modernas:['Modernas','Formas simples: cilindros, conos y cubos'],facetadas:['Facetadas','Talladas como un cristal, con caras planas'],gorditas:['Gorditas','Redonditas y bajitas, como de juguete'],recortes:['Recortables','Tus piezas 2D (pestaña Piezas) como figuras de cartón']};
const B3COL={tablero:['Según el tablero','',''],marfil:['Marfil y ébano','#f2e6cc','#2a1f19'],madera:['Madera','#e8c48e','#5b3418'],cristal:['Cristal','#f4fbff','#3f86b8'],metal:['Plata y oro','#d9dde3','#a8822e']};
(function(){// una sola vez: antes la temática Ojitos cambiaba también las piezas 2D; ahora cada cosa va por su lado
  if(LSk.get('b3pz','')==='')try{const v=LSk.get('b3d','no');LSk.set('b3pz',v==='ojitos'?'ojitos':'clasicas');
    if(v==='ojitos'&&LSk.get('piezas','')==='ojitos'&&LSk.get('pzAntes3d',''))LSk.set('piezas',LSk.get('pzAntes3d','cburnett'))}catch(e){}})();
try{new ResizeObserver(size3D).observe(document.getElementById('board'))}catch(e){}
// dónde van las coordenadas: adentro de las casillas, afuera del tablero o en ningún lado
const COORDS={in:'Adentro',out:'Afuera',no:'Sin coordenadas'};
const PIECES0=Object.assign({},PIECES);
const psrc=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
PSETS.ojitos={n:'Con ojitos',s:mkOjitos(PIECES0)};const OJSURP=mkOjitos(PIECES0,1);
// Íconos del menú en cada tema: [trazo, color sobre la barra (si falta, el acento del tema), tamaño del texto, color sobre los paneles si el acento no se lee]
const SKICO={noche:['linea'],carbon:['lleno'],medianoche:['linea'],vino:['fino'],aurora:['luz'],obsidiana:['fino','',10.5],tinta:['fino'],club:['lleno','#d9a441'],editorial:['fino'],juego:['lleno'],
  arcade:['pixel','#ff5c93',15],pop:['lleno','#ffd400'],pizarra:['mano','',13],tv:['lleno','','','#ffc400'],pergamino:['fino','#e3b95c',13],japon:['fino'],terminal:['pixel','',10.5],oceano:['lleno'],bosque:['lleno','#e08a45'],marmol:['fino','#d0a94e',11],
  comic:['lleno','#ffe14a',12.5],setentas:['lleno','#ec7a3f'],hielo:['linea'],lava:['luz'],pastel:['lleno','#ea4c8b','','#d93b7b'],cuaderno:['mano','#d64f4f',12],espacio:['luz'],egipto:['lleno'],cafe:['linea','#dba679'],neon:['luz','#6ef3ff',13],
  vitral:['lleno','',13],periodico:['fino','',12],plano:['mano','',10],selva:['lleno'],halloween:['lleno','',13],navidad:['lleno','#ffd27a']};
const lumi=h=>{h=h.slice(1);if(h.length===3)h=h.replace(/./g,'$&$&');const [r,g,b]=[0,2,4].map(i=>{const v=parseInt(h.substr(i,2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const contr=(a,b)=>{a=lumi(a);b=lumi(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
const OLD_SKIN={verde:'noche',madera:'club',azul:'editorial',gris:'periodico',morado:'pastel',coral:'setentas',hielo:'hielo',menta:'bosque'};
(function(){const st=document.createElement('style');st.id='relojx';
  st.textContent=Object.entries(RELOJ).map(([k,r])=>r[1].replace(/(^|\})R\{/g,`$1body[data-skin="${k}"] .pl .rlj{`).replace(/(^|\})N\{/g,`$1body[data-skin="${k}"] .pl .rlj.rlj.on:not(.low){`)).join('\n')
    +'\nbody .pl .rlj.rlj.low:not(.on){color:var(--bad);background:var(--card)}body .pl .rlj.rlj.low.on{color:#fff;background:#c62828;border-color:#c62828;text-shadow:none}';document.head.appendChild(st)})();
const setTheme=setSkin;
(function(){const st=document.createElement('style');st.id='skinx';
  st.textContent=Object.entries(SKINS).map(([k,s])=>(s.x||'').replace(/(^|[},])S /g,`$1body[data-skin="${k}"] `)).join('\n')
    // con las coordenadas afuera, los marcos gruesos se afinan a 3px para que las letras no queden encima (el brillo se conserva)
    +'\n'+Object.entries(SKINS).map(([k,s])=>{const m=/S #board\{[^}]*box-shadow:([^;}]+)/.exec(s.x||'');if(!m)return '';
      const L=m[1].split(/,(?![^(]*\))/),R=L.map(x=>/^0 0 0 ([\d.]+)px (.+)$/.exec(x)).filter(Boolean),R0=R[R.length-1];if(!R0||+R0[1]<=3)return '';
      return `body[data-skin="${k}"].co-out:not(.b3d) #board{box-shadow:${[`0 0 0 3px ${R0[2]}`,...L.filter(x=>/^0 0 \d{2}px/.test(x))].join()}}`}).join('\n');document.head.appendChild(st)})();
let cargaPiezas;
(function(){const sw=(a,b)=>`<span style="background:${a}"></span><span style="background:${b}"></span><span style="background:${b}"></span><span style="background:${a}"></span>`;
  const T=Object.entries(SKINS).map(([k,s])=>{const c=s.c;return `<button type="button" data-g="tema" data-k="${k}" role="menuitem"><span class="sw" style="background:${c[0]};border-color:${c[4]}"><i style="background:${c[9]}"></i><span class="mb">${sw(c[7],c[8])}</span><b style="background:${c[5]}"></b></span>${s.n}</button>`}).join('');
  const nR=Object.keys(BREAL).length,Br=Object.entries(BREAL).map(([k,b],i)=>`<button type="button" data-g="tab" data-k="${k}" role="menuitem" title="${b[3]}"><span class="sw bsw brw" style="background-position:${i/(nR-1)*100}% 0"></span>${b[0]}</button>`).join('');
  const B=Object.entries(BOARDS).filter(([k])=>!BREAL[k]).map(([k,b])=>`<button type="button" data-g="tab" data-k="${k}" role="menuitem"><span class="sw bsw">${b[1]?sw(b[1],b[2]):'<em>🎨</em>'}</span>${b[0]}</button>`).join('');
  const Co=Object.entries(COORDS).map(([k,n])=>`<button type="button" data-g="co" data-k="${k}" role="menuitem"><span class="sw cosw co-${k}"><span class="bsw">${sw('var(--lt)','var(--dk)')}</span>${k==='no'?'':'<b>1</b><b>a</b>'}</span>${n}</button>`).join('');
  const pc=(n,a,b)=>`<button type="button" data-g="pz" data-k="${n}" role="menuitem"><span class="sw psw"><img src="${a}" alt=""><img src="${b}" alt=""></span>${n==='cburnett'?'Clásicas':PSETS[n].n}</button>`;
  const mkPz=()=>pc('cburnett',PIECES0.wN,PIECES0.bQ)+Object.keys(PSETS).sort((a,b)=>(a==='ojitos')-(b==='ojitos')).map(k=>pc(k,psrc(PSETS[k].s.wN),psrc(PSETS[k].s.bQ))).join('');
  let pzP=null;const pzListo=()=>Object.keys(PSETS).length>1;
  cargaPiezas=()=>pzP=pzP||new Promise((ok,ko)=>{if(pzListo())return ok();const c=document.createElement('script');c.src='datos/piezas.js';c.onload=()=>{Object.assign(PSETS,window.PIEZAS);ok()};c.onerror=()=>{c.remove();pzP=null;ko()};document.head.append(c)})
    .then(()=>{const g=$('themes').querySelector('.pzl');if(g.children.length<3){g.innerHTML=mkPz();markMenu()}});
  const brd=t=>`<i style="--f:${t[3]}">${[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].map(n=>`<u style="background:${(n+(n>>2))%2?t[2]:t[1]}"></u>`).join('')}</i>`;
  const V3=`<h4 class="v3h">Vista</h4><div class="v3row v3vista"><button type="button" data-g="v3v" data-k="no" role="menuitem"><span class="sw v3w"><em class="v3t">2D</em></span>Plano (2D)</button><button type="button" data-g="v3v" data-k="si" role="menuitem"><span class="sw v3w">${brd(B3D.madera)}</span>En 3D</button></div>`+
    `<h4 class="v3h">Tablero 3D</h4><div class="v3row">${Object.entries(B3D).filter(([k])=>k!=='no').map(([k,t])=>`<button type="button" data-g="v3" data-k="${k}" role="menuitem" title="${t[4]}"><span class="sw v3w">${brd(t)}</span>${t[0]}</button>`).join('')}</div>`+
    `<h4 class="v3h">Piezas 3D</h4><div class="v3row v3pzr">${Object.entries(B3PZ).map(([k,t])=>`<button type="button" data-g="v3pz" data-k="${k}" role="menuitem" title="${t[1]}"><span class="sw v3w v3pzw"><img src="${B3IMG[k]}" alt=""></span>${t[0]}</button>`).join('')}</div>`+
    `<h4 class="v3h">Color de las piezas 3D</h4><div class="v3row">${Object.entries(B3COL).map(([k,t])=>`<button type="button" data-g="v3col" data-k="${k}" role="menuitem"><span class="sw v3w v3cw">${t[1]?`<b style="background:${t[1]}"></b><b style="background:${t[2]}"></b>`:'<em class="v3t" style="font-size:20px">🎨</em>'}</span>${t[0]}</button>`).join('')}</div>`+
    `<p class="thn v3nota">El tablero 3D, el modelo de piezas y su color se eligen por separado. Las piezas 2D se cambian en la pestaña Piezas.</p>`;
  $('themes').innerHTML=`<div class="thd" role="tablist"><button type="button" data-tab="tema" class="on">Tema de la app</button><button type="button" data-tab="tab">Tablero</button><button type="button" data-tab="pz">Piezas</button><button type="button" data-tab="v3">3D</button></div><div class="tgr" data-p="tema">${T}</div><div class="tgr hid" data-p="tab"><h4 class="v3h">Coordenadas</h4><div class="v3row v3co">${Co}</div><h4 class="v3h">Realistas</h4>${Br}<h4 class="v3h">Colores lisos</h4>${B}</div><div class="tgr hid" data-p="pz"><div class="pzl" style="display:contents">${mkPz()}</div><p class="thn pzcred">Piezas de Lichess y sus autores: cburnett, Merida, sadsnake1, Maurizio Monge, cham y michael1241, Randall Munroe (xkcd), avi, fejfar, ChessboArt (Michał Fudalej), blunder_reign, James Faure y otros. Licencias libres (GPL, MIT, CC BY, CC BY-NC-SA).</p></div><div class="tgr v3g hid" data-p="v3">${V3}</div><p class="thn">El tablero y las piezas se quedan como los elijas aunque cambies de tema.</p>`})();
$('theme').onclick=e=>{cargaPiezas().catch(()=>{});const m=$('themes');m.classList.toggle('hid');if(!m.classList.contains('hid')){if(e.isTrusted){m.dataset.modo='estilo';const a=m.querySelector('[data-tab="aj"].on'),t0=m.querySelector('[data-tab="tema"]');if(a&&t0)t0.click()}const r=$('theme').getBoundingClientRect();m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-8)+'px'}e.stopPropagation()};
$('themes').onclick=e=>{e.stopPropagation();const t=e.target.closest('button[data-tab]');if(t){$('themes').querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('on',x===t));$('themes').querySelectorAll('.tgr').forEach(g=>g.classList.toggle('hid',g.dataset.p!==t.dataset.tab));return}
  const b=e.target.closest('button[data-k]');if(!b)return;const g=b.dataset.g;if(g==='tema')setSkin(b.dataset.k);else if(g==='tab')setBoard(b.dataset.k);else if(g==='co')setCoords(b.dataset.k);else if(g==='v3')set3D(b.dataset.k);else if(g==='v3v')set3D(b.dataset.k==='no'?'no':LSk.get('b3last','madera'));else if(g==='v3pz')set3Dpz(b.dataset.k);else if(g==='v3col')set3Dcol(b.dataset.k);else setPieces(b.dataset.k)};
document.addEventListener('click',e=>{if(!e.target.closest('#themes'))$('themes').classList.add('hid')});
try{setSkin(localStorage.getItem('tema')||'noche')}catch(e){setSkin('noche')}
setPieces(LSk.get('piezas','cburnett'),true);
set3D(LSk.get('b3d','no'),true);
applyCoords();
$('graph').addEventListener('click',e=>{if(!an)return;const r=$('graph').getBoundingClientRect();go(Math.round((e.clientX-r.left)/r.width*(an.pos.length-1)))});
// los audios de Lichess viven en datos/sonidos.json y se piden la primera vez que suena uno
let SNDP=null;const sndb=()=>SNDP=SNDP||fetch('datos/sonidos.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(e=>{SNDP=null;throw e});
const SNDS={"standard":{"Move":0,"Capture":1,"Confirmation":2,"Defeat":3,"Draw":3,"Error":4,"Explosion":5,"GenericNotify":3,"LowTime":6,"Select":7,"Victory":3},"piano":{"Move":8,"Capture":9,"Check":10,"Checkmate":10,"Confirmation":11,"Defeat":12,"Draw":13,"Error":4,"Explosion":14,"GenericNotify":15,"LowTime":16,"Victory":17},"nes":{"Move":18,"Capture":19,"Check":20,"Checkmate":20,"Confirmation":11,"Defeat":21,"Draw":22,"Error":4,"Explosion":23,"GenericNotify":24,"LowTime":25,"Victory":26},"sfx":{"Move":27,"Capture":28,"Check":29,"Checkmate":29,"Confirmation":11,"Defeat":30,"Draw":31,"Error":4,"Explosion":32,"GenericNotify":11,"LowTime":33,"Victory":34},"woodland":{"Move":35,"Capture":36,"Check":37,"Checkmate":37,"Confirmation":38,"Defeat":39,"Draw":40,"Error":4,"Explosion":41,"GenericNotify":42,"LowTime":43,"Victory":44},"robot":{"Move":0,"Capture":45,"Check":46,"Checkmate":47,"Confirmation":11,"Defeat":48,"Draw":49,"Error":4,"Explosion":50,"GenericNotify":51,"LowTime":52,"Victory":53},"futuristic":{"Move":54,"Capture":55,"Check":56,"Checkmate":56,"Confirmation":11,"Defeat":57,"Draw":58,"Error":4,"Explosion":59,"GenericNotify":60,"LowTime":61,"Victory":62},"lisp":{"Move":63,"Capture":64,"Castles":65,"Check":66,"Checkmate":66,"Confirmation":67,"Defeat":68,"Draw":69,"Error":70,"Explosion":71,"GenericNotify":72,"LowTime":73,"Victory":74}};
// ---------- Sonidos: paquetes propios + paquetes libres de Lichess, volumen y sonidos propios ----------
let actx=null,muted=false,OUTG=null;try{muted=localStorage.getItem('mute')==='1'}catch(e){}
$('snd').textContent=muted?'🔇':'🔊';
$('snd').onclick=()=>{muted=!muted;$('snd').textContent=muted?'🔇':'🔊';try{localStorage.setItem('mute',muted?'1':'0')}catch(e){}};
const SEV=[['move','Tu jugada','Move'],['opp','Jugada del rival','Move'],['capture','Captura','Capture'],['castle','Enroque','Castles|Move'],['check','Jaque','Check|Move'],['promote','Coronación','Confirmation|Move'],['illegal','Jugada ilegal','Error'],['premove','Premovimiento','Select|Move'],['start','Empieza la partida','GenericNotify'],['win','Ganas la partida','Victory'],['lose','Pierdes la partida','Defeat'],['draw','Tablas','Draw'],['lowtime','Poco tiempo','LowTime'],['correct','Puzzle resuelto / acierto','Confirmation|Victory'],['wrong','Puzzle fallado','Error'],['brill','Brillante / Genial','Confirmation|GenericNotify'],['blun','Error / Error grave','Error'],['logro','Notificaciones, mensajes y logros','GenericNotify']];
const SPACKS=[['mios','♟ Jaque y Mate (principal)'],['madera','🪵 Madera (propio)'],['suave','☁️ Suave (propio)'],['bits','👾 8 bits (propio)'],['standard','Lichess estándar'],['piano','🎹 Piano'],['nes','🎮 Retro NES'],['sfx','💥 Efectos'],['woodland','🌲 Bosque'],['robot','🤖 Robot'],['futuristic','🚀 Futurista'],['lisp','🗣 Voces (inglés)']];
let NBUF=null;
// un mismo guion para los 3 paquetes propios; cambia el "instrumento"
const SYNI={madera:{N:nz,T:tone},suave:{N:(t,f,d,v)=>tone(f/4,t,d*1.6,'sine',v*.4),T:(f,t,d,ty,v)=>tone(f,t,d*1.2,'sine',v*.8)},bits:{N:(t,f,d,v)=>tone(f/5,t,d,'square',v*.13),T:(f,t,d,ty,v)=>tone(f,t,d,'square',v*.5)}};
const arp=(T,fs,st,d,ty,v)=>fs.forEach((f,i)=>T(f,i*st,d,ty,v));
const SYN={move:({N})=>{N(0,1900,.05,0.9,3);N(0,700,.07,0.6,2)},opp:({N})=>{N(0,1450,.05,0.8,3);N(0,540,.07,0.55,2)},
  capture:({N})=>{N(0,1150,.09,1.1,1.5);N(.035,480,.11,0.9,1.5)},castle:({N})=>{N(0,1900,.05,0.9,3);N(0,700,.07,0.6,2);N(.12,1700,.05,0.8,3);N(.12,640,.07,0.55,2)},
  check:({N,T})=>{N(0,1900,.05,0.9,3);T(988,.03,.2,'sine',.2)},promote:({N,T})=>{N(0,1900,.05,0.9,3);T(784,.04,.1,'sine',.16);T(1175,.13,.2,'sine',.16)},
  illegal:({T})=>{T(170,0,.12,'sine',.18);T(150,.07,.1,'sine',.14)},premove:({N})=>N(0,2600,.035,0.45,4),
  start:({T})=>{T(523,0,.16,'sine',.12);T(784,.13,.3,'sine',.11)},win:({T})=>arp(T,[523,659,784],.12,.35,'sine',.13),
  lose:({T})=>arp(T,[392,330],.18,.4,'sine',.12),draw:({T})=>arp(T,[523,523],.18,.22,'sine',.11),
  lowtime:({T})=>{T(1000,0,.05,'square',.08);T(1000,.16,.05,'square',.08)},correct:({T})=>{T(659,0,.12,'sine',.13);T(988,.09,.25,'sine',.12)},
  wrong:({T})=>{T(262,0,.16,'sine',.13);T(196,.12,.25,'sine',.12)},brill:o=>SYNV.destello[1](o),
  blun:({T})=>{T(233,0,.22,'sine',.12);T(175,.13,.32,'sine',.11)},logro:({T})=>arp(T,[784,988,1175],.09,.3,'sine',.09)};
const SYNV={
  destello:['✨ Destello',({T})=>{sweep(700,1400,0,.25,.07);T(1568,.12,.35,'sine',.12);T(2093,.2,.45,'sine',.11);T(2637,.28,.8,'sine',.09);T(3136,.36,.9,'triangle',.04)}],
  campana:['🔔 Campanita',({T})=>{T(1047,0,.5,'sine',.1);T(1319,.08,.55,'sine',.09);T(1568,.16,.7,'sine',.08)}],
  arpa:['🎼 Arpa',({T})=>arp(T,[523,659,784,1047,1319,1568,2093],.045,.5,'sine',.08)],
  cristal:['💎 Cristal',({T})=>{T(2093,0,.9,'triangle',.08);T(2637,.1,1,'triangle',.07);T(3520,.2,1.1,'sine',.05)}],
  fanfarria:['🎺 Fanfarria suave',({T})=>{T(523,0,.12,'triangle',.1);T(659,.1,.12,'triangle',.1);T(784,.2,.12,'triangle',.1);T(1047,.3,.6,'triangle',.12)}],
  estrella:['⭐ Estrella fugaz',({T})=>{sweep(2400,900,0,.5,.06);T(1760,.25,.6,'sine',.08);T(2349,.32,.7,'sine',.06)}],
  ding:['🛎 Ding',({T})=>{T(1319,0,.7,'sine',.14);T(2637,0,.4,'sine',.03)}],
  moneda:['🪙 Moneda',({T})=>{T(988,0,.08,'square',.05);T(1319,.07,.35,'square',.05)}],
  burbuja:['🫧 Burbuja',()=>{sweep(400,1200,0,.18,.12);sweep(600,1600,.12,.18,.09)}],
  gong:['🥁 Gong suave',({T})=>{T(196,0,1.4,'sine',.16);T(392,0,.9,'sine',.06);T(588,0,.6,'sine',.03)}],
  toc:['🪵 Toc de madera',({N})=>{N(0,1900,.05,.9,3);N(0,700,.07,.6,2)}],
  clic:['🖱 Clic',({N})=>N(0,3200,.025,.7,5)],
  doble:['✔ Doble nota',({T})=>{T(659,0,.12,'sine',.13);T(988,.09,.25,'sine',.12)}],
  baja:['↘ Nota baja',({T})=>{T(262,0,.16,'sine',.13);T(196,.12,.25,'sine',.12)}],
  zumbido:['⛔ Zumbido',({T})=>{T(170,0,.12,'sine',.18);T(150,.07,.1,'sine',.14)}]};
// SBUF: promesa del sonido decodificado; SBUFR: el sonido ya listo, para tocarlo al instante (sin esperar)
const SBUF={},SBUFR={};
const MINE={};
['pointerdown','keydown'].forEach(e=>addEventListener(e,function f(){removeEventListener(e,f,true);if(Object.values(LS.get('sndEv',{})).includes('mine'))loadMine()},true));
['pointerdown','pointerup','touchend','keydown','click'].forEach(e=>addEventListener(e,sndWake,true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&actx&&actx.state!=='running'){const r=actx.resume();if(r&&r.catch)r.catch(()=>{})}});
const MIS_SONIDOS={
  move:'sounds/movmismo.mp3',
  opp:'sounds/movoponente.mp3',
  capture:'sounds/captura.mp3',
  castle:'sounds/enroque.mp3',
  check:'sounds/jaque.mp3',
  promote:'sounds/promote.mp3',
  illegal:'sounds/movilegal.mp3',
  premove:'sounds/premove.mp3',
  start:'sounds/juegoempieza.mp3',
  win:'sounds/juegotermina.mp3',
  lose:'sounds/juegotermina.mp3',
  draw:'sounds/juegotermina.mp3',
  lowtime:'sounds/pocotiempo.mp3',
  logro:'sounds/notificacion.mp3'
};
// Paquete 'mios': es el que suena por defecto; en Ajustes > Sonidos cada uno puede elegir otro.
// MIOB: promesa de cada audio; MIOR: el audio ya listo, para tocarlo al instante. MIO_VOL sube el volumen de los archivos.
const MIO_VOL=2,MIOB={},MIOR={};

// ---------- Modo explorar ----------
let exStack=[];
$('explore').onclick=startExplore;
// ---------- Historial, puzzles y estadísticas (guardado en este navegador) ----------
// un false guardado se respeta: si no, las casillas que vienen marcadas no se podían apagar
const LS={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v===false?v:v||d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
// una sola vez: quien ya tenía otro paquete guardado pasa al principal (después puede volver a cambiarlo)
if(!LS.get('sndMios',false)){const v=LS.get('sndPack',null);if(v&&v!=='mios'){if(v!=='none')LS.set('sndBase',v);LS.set('sndPack','mios')}LS.set('sndMios',true)}
if(SEV.some(([e])=>evPack(e)==='mios'))mioLoadAll();
// repaso espaciado: cada puzzle tiene una "caja"; si lo resuelves sin ayuda vuelve cada vez más tarde, si fallas vuelve mañana
const DAY=864e5,GAPS=[1,3,7,14,30,60];
const isDue=p=>!(p.due>Date.now());
const KINDS={
  pin:['Caer en clavadas','Antes de mover, mira si tu pieza tapa una línea hacia tu rey o tu dama.'],
  skewer:['Caer en pinchos','No dejes tu dama o tu rey en la misma línea que otra pieza tuya sin defensa.'],
  disc:['No ver ataques descubiertos','Cuando una pieza rival se mueve, mira qué otra pieza suya queda destapada detrás.'],
  backRank:['Mate del pasillo','Abre una "ventana" para tu rey (mueve un peón delante de él) cuando tengas un momento tranquilo.'],
  kingSafe:['Debilitar a tu rey','No adelantes los peones que protegen a tu rey sin una buena razón.'],
  badTrade:['Malos cambios','Antes de capturar, cuenta: ¿lo que das vale más que lo que te comes?'],
  weakPawn:['Peones débiles','Intenta que tus peones se defiendan entre ellos; evita peones aislados o doblados.'],
  hang:['Dejar piezas sin defensa','Antes de mover, pregúntate: ¿qué piezas mías quedan atacadas y sin nadie que las defienda?'],
  matLoss:['Perder material en pocas jugadas','Antes de cada jugada, revisa qué capturas y jaques tiene el rival.'],
  fork:['Caer en dobles ataques','Cuidado con dejar dos piezas valiosas (o pieza y rey) donde una misma pieza rival pueda atacarlas a la vez.'],
  mateAllow:['Permitir jaque mate','Mira si tu rey tiene casillas de escape y qué jaques puede darte el rival.'],
  mateMiss:['No ver un jaque mate','Antes de mover, busca siempre jaques: a veces hay mate.'],
  capture:['Dejar capturas al rival','Después de elegir tu jugada, mira qué puede comer el rival.'],
  slow:['Jugadas lentas','Cuando no hay peligro, saca una pieza nueva o mejora tu pieza peor colocada.'],
  missWin:['No comerte piezas que podías ganar','Antes de mover, mira todas tus capturas: ¿hay alguna pieza del rival que puedas ganar?'],
  late:['Dejar pasar el momento de una buena jugada','Antes de una jugada tranquila, mira si hay un avance que el rival está a punto de impedir.'],
  passive:['Llevar una pieza a una casilla peor','Antes de mover una pieza, compara cuántas casillas controla ahora y cuántas controlará.'],
  dev:['No sacar tus piezas en la apertura','Saca caballos y alfiles antes de mover otra vez una pieza que ya salió.'],
  worse:['Otras jugadas flojas','No perdiste piezas, pero el rival quedó mejor. Compara dos o tres jugadas antes de decidir.'],
  block:['Tapar a tus propias piezas','Antes de mover, mira si le quitas el camino o la casilla a otra pieza tuya.'],
  queen:['Sacar la dama muy pronto','En la apertura, saca primero caballos y alfiles, y enroca.'],
  king:['Mover el rey sin necesidad','En la apertura, enroca pronto en vez de mover el rey a mano.'],
};
updPuzBtn();
// --- puzzles con tus errores
let puzList=[];
let puzKind='';
// señal de acierto o error en puzzles y ejercicios: insignia en la casilla (sello) y franja de color en el texto (senal).
// La franja sigue puesta mientras dure ese intento (SEN.st) y la quitan una pista o el puzzle siguiente
var SEN=null;
// texto que llega después (lo calcula el motor): solo se pone si sigues en el mismo punto
const pzLuego=(id,p,f)=>p.then(t=>{const e=document.getElementById(id);if(!e)return;if(t)e.innerHTML=f(t);else e.remove()}).catch(()=>{const e=document.getElementById(id);if(e)e.remove()});
const sello=(mv,ok)=>({sq:mv.to,cat:ok?'best':'pno',c:ok?CATS.best:['✗','No es la jugada','c-blun']});
$('puzbtn').onclick=showPuzMenu;
// --- estadísticas
// resumen de los últimos 7 días comparado con los 7 anteriores: junta las partidas analizadas y las que jugaste con el entrenador
const diaSem=k=>{const d=new Date();d.setDate(d.getDate()-k);return d.toLocaleDateString('sv')};
// exportar / importar los datos guardados en este navegador
const SAVE_KEYS=['historial','puzzles','miPerfil','perfiles','site','tema','tabColor','piezas','jerga','mute','tablero','pinL','pinR','repertorio','finales','partidasBot','apFav','apNo','consejoAp','logros','logrosVistos','brillantes','racha','lpr','lprH','ratingReal','rushBest','pdia','camino','duelo','bots','tacticas','mates','ejercicios','entrenos','habilidades'];
const PROG_KEYS=['racha','lpr','lprH','ratingReal','rushBest','pdia','camino','duelo','bots','tacticas','mates','ejercicios','finales'];
// un archivo de progreso puede venir de otra persona: se quita todo lo que pueda meter código en la página
// (solo pasan las etiquetas de formato que usan las explicaciones guardadas del entrenador)
const IMPMAL=/<(?!\/?(?:b|i|s|u|br|small|span|p|div)\b)[a-z\/!?]|\bon\w+\s*=/i;
const impTxt=t=>IMPMAL.test(t)?t.replace(/[<>"'`]/g,''):t;
{const fi=document.createElement('input');fi.type='file';fi.accept='.json,application/json';fi.style.display='none';document.body.append(fi);
  fi.onchange=()=>{if(fi.files[0])importData(fi.files[0]);fi.value=''};
  $('sbody').addEventListener('click',e=>{const b=e.target.closest('[data-io]');if(!b)return;
    if(b.dataset.io==='exp')exportData();else if(b.dataset.io==='imp')fi.click();
    else if(b.dataset.io==='all'){if(b.disabled)return;b.disabled=true;const m=$('allmsg');
      importAll(t=>{m.textContent=t}).then(n=>{const sb=document.querySelector('#stats .sbox'),y=sb.scrollTop;showStats();sb.scrollTop=y;$('allmsg').textContent=`Listo: ${n} partidas.`}).catch(er=>{m.textContent=er.message||String(er);b.disabled=false})}
    else if(b.dataset.io==='train'){$('stats').classList.add('hid');nextPuzzle(b.dataset.k,true)}
    else if(['lpg','due','fin','ap','jug'].includes(b.dataset.io)){$('stats').classList.add('hid');const k=b.dataset.io;
      if(k==='jug')$('playbtn').click();else if(k==='fin')$('finbtn').click();else if(k==='ap')$('odrawer').classList.add('open');
      else{puzTema='';showPuzMenu();if(k==='lpg')lpGrupo(b.dataset.k);else nextPuzzle('')}}})}
const DRAWS=['agreed','repetition','stalemate','insufficient','50move','timevsinsufficient'];
$('statbtn').onclick=showStats;$('sclose').onclick=()=>$('stats').classList.add('hid');
$('stats').onclick=e=>{if(e.target.id==='stats')$('stats').classList.add('hid')};
// ---------- Entrenador con IA local (Ollama, a través de servidor.py) ----------
const plain=x=>String(x).replace(/<[^>]+>/g,'').replace(/ a el /g,' al ');
new MutationObserver(attachCur).observe($('coach'),{childList:true});
// divisor arrastrable entre el tablero y la columna derecha (el tamaño queda guardado)
{const sp=$('split'),mn=document.querySelector('main');
  let bsv=0;
  // el tamaño elegido se respeta mientras quepa; en una ventana más chica el tablero se achica solo y no tapa el panel
  const setBs=v=>{bsv=v;mn.style.setProperty('--bs',`min(${v}px,max(260px,calc(100vw - 520px)))`)};
  try{const v=+localStorage.getItem('tablero');if(v)setBs(v)}catch(e){}
  sp.addEventListener('pointerdown',e=>{sp.setPointerCapture(e.pointerId);sp.classList.add('drag');
    const x0=$('board').getBoundingClientRect().left;
    const mv=ev=>{const v=Math.round(Math.max(260,Math.min(innerHeight-200,ev.clientX-x0-3)));setBs(v)};
    const up=()=>{sp.classList.remove('drag');sp.removeEventListener('pointermove',mv);sp.removeEventListener('pointerup',up);
      if(bsv)try{localStorage.setItem('tablero',bsv)}catch(e){}};
    sp.addEventListener('pointermove',mv);sp.addEventListener('pointerup',up)});
  sp.addEventListener('dblclick',()=>{mn.style.removeProperty('--bs');try{localStorage.removeItem('tablero')}catch(e){}})}
// vuelve a la partida cargada, en la misma jugada, cerrando aperturas, puzzles, maestros, explorar…
let olTok=0;
const gLast=()=>game.sans.length,gIdx=()=>game.pk==null?gLast():game.pk;
// piezas que se están deslizando ahora: si el tablero se redibuja a mitad del viaje (revisión de tu jugada, fin de la partida,
// premovimiento, tocar otra pieza…), la animación sigue en la pieza nueva desde donde iba en vez de cortarse
var SLIDES=[];
// ---------- aviso de jaque, con el ritmo del de Chess.com: la casilla del rey crece en rojo (50 ms), tiembla 5 veces
// (200 ms cada una, 4 grados a cada lado) y se encoge (250 ms). El rey tiembla a la vez, un poco más ----------
// JAQ = {rey: 'K' o 'k', fen: posición en la que se dio, a: animación}. Si el tablero se redibuja a la mitad, sigue desde donde iba
var JAQ=null,JAQT=0;
const JAQMS=1300,JAQK=(()=>{const o=ms=>ms/JAQMS,k=[{offset:0,transform:'scale(0)'},{offset:o(50),transform:'scale(1.08)'}];
  for(let i=0;i<5;i++)k.push({offset:o(100+i*200),transform:'scale(1.08) rotate(-4deg)'},{offset:o(200+i*200),transform:'scale(1.08) rotate(4deg)'});
  k.push({offset:o(1050),transform:'scale(1.08)',easing:'cubic-bezier(.16,1,.3,1)'},{offset:1,transform:'scale(0)'});return k})(),
  JAQR=JAQK.map(({offset,transform})=>({offset,transform:/-4deg/.test(transform)?'rotate(-7deg)':/4deg/.test(transform)?'rotate(7deg)':'none'}));
const fenVista=()=>view?view.fen:fens[idx]||'';
// velocidad con la que se mueven las piezas (Ajustes): nombre y duración en ms según el estilo.
// Suave: igual para los dos lados. Clásico: [tus jugadas, las del rival], el rival un poco más lento
const VMOV={instantanea:{n:'Instantánea',suave:[0,0],clasico:[0,0]},rapida:{n:'Rápida',suave:[110,110],clasico:[120,170]},
  normal:{n:'Normal',suave:[190,190],clasico:[220,320]},lenta:{n:'Lenta',suave:[400,400],clasico:[440,640]}};
// quien había apagado el deslizamiento con la casilla de antes (animMov) sigue en instantánea
const vmovKey=()=>{const k=LS.get('velMov',LS.get('animMov',true)?'normal':'instantanea');return VMOV[k]?k:'normal'};
// Suave: acelera y frena sin rebote; la captura y el sonido ocurren cuando la pieza llega. Clásico: como era antes
const EMOV={suave:'Suave',clasico:'Clásico'};
const emovKey=()=>{const k=LS.get('estMov','suave');return EMOV[k]?k:'suave'};
// parte del recorrido en la que la pieza ya se ve encima de su destino (estilo Suave)
const TOQUE=.75;
// en 3D la pieza además salta, así que necesita un poco más de tiempo
const B3EXTRA=1.3;
// lo que lee el tablero 3D: k multiplica sus tiempos clásicos (0 = sin animación), dur es la duración en segundos del Suave
window.movCfg=()=>{const v=VMOV[vmovKey()];return{k:v.clasico[0]/VMOV.normal.clasico[0],suave:emovKey()==='suave',dur:v.suave[0]*B3EXTRA/1000,toque:TOQUE}};
// jugada que acabas de soltar con el arrastre: la pieza ya está en su sitio, no se desliza otra vez desde el origen
var DROP=null;
// ---------- registro de animaciones (Ajustes): para saber por qué una jugada del rival no se vio deslizar ----------
// Por cada jugada del rival: cuánto tardó en verse el primer cuadro, cuántos cuadros se vieron y qué pasó mientras tanto
var RANI=[];try{RANI=JSON.parse(sessionStorage.getItem('regAnim')||'[]')}catch(e){}
var RAA=null;
document.addEventListener('visibilitychange',()=>raNota(document.hidden?'pestaña oculta':'pestaña visible'));
$('first').onclick=()=>go(0);$('prev').onclick=()=>go(game?gIdx()-1:idx-1);
$('next').onclick=()=>go(game?gIdx()+1:idx+1);$('last').onclick=()=>go(game?gLast():fens.length-1);
$('flip').onclick=()=>{flipped=!flipped;draw()};
$('moves').onclick=e=>{const s=e.target.closest('.gmv');if(s&&game){go(+s.dataset.g);return}const b=e.target.closest('button');if(b)go(+b.dataset.i)};
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key==='ArrowLeft')go(game?gIdx()-1:idx-1);else if(e.key==='ArrowRight')go(game?gIdx()+1:idx+1);
  else if(e.key==='Home')go(0);else if(e.key==='End')go(game?gLast():fens.length-1)});

document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-selected',x===b));
  $('t-cc').classList.toggle('hid',b.dataset.t!=='cc');$('t-pgn').classList.toggle('hid',b.dataset.t!=='pgn')});

$('loadpgn').onclick=()=>{const ok=load($('pgn').value);if(ok)closeDrawer();
  $('pgnmsg').textContent=ok?'Partida cargada.':'No pude leer ese PGN. Revisa que esté completo.';
  $('pgnmsg').classList.toggle('err',!ok)};

let games=[];
let me='';try{me=localStorage.getItem('miPerfil')||''}catch(e){}
// perfiles: uno por sitio, guardados a la vez (LS 'perfiles' {cc:'usuario',li:'usuario'}).
// 'miPerfil' sigue existiendo como perfil principal ("li:usuario" si es de Lichess) para lo que ya lo usaba
let PERF=LS.get('perfiles',null);
if(!PERF||typeof PERF!=='object'){PERF={};const m0=me.replace(/^"|"$/g,'');if(m0)PERF[m0.startsWith('li:')?'li':'cc']=m0.replace(/^li:/,'').trim().toLowerCase();LS.set('perfiles',PERF)}
// sitio: 'cc' (Chess.com) o 'li' (Lichess); 'both' = tus partidas de los dos sitios juntas
let site='cc';try{site=localStorage.getItem('site')||(me.startsWith('li:')?'li':'cc')}catch(e){}
if(site!=='cc'&&site!=='li')site='cc';
$('site').value=site;$('site').onchange=()=>{site=$('site').value;try{localStorage.setItem('site',site)}catch(e){}if(PERF[site])$('user').value=PERF[site]};
const SITE={cc:'Chess.com',li:'Lichess',both:'Chess.com ni Lichess'};
const myNames=()=>['cc','li'].filter(k=>PERF[k]);
document.addEventListener('submit',e=>{const f=e.target.closest('[data-aform]');if(!f)return;e.preventDefault();
  const k=f.dataset.aform,u=f.querySelector('input').value.trim().replace(/^@/,'').toLowerCase();if(!u){f.querySelector('input').focus();return}
  PERF[k]=u;saveP();prof();mine()});
document.addEventListener('click',e=>{const d=e.target.closest('[data-adel]'),m=e.target.closest('[data-amine]');
  if(d){delete PERF[d.dataset.adel];saveP();prof();if(myNames().length)mine()}
  else if(m){mine();if(window.matchMedia('(max-width:899px)').matches||!document.getElementById('drawer').classList.contains('open'))document.getElementById('drawer').classList.add('open')}});
window.acctBox=acctBox;
const MINIC={};window.gameMini=i=>{const g=games[+i];if(!g||!g.pgn)return '';if(MINIC[g.url])return MINIC[g.url];
  try{const c=new Chess();if(!c.load_pgn(g.pgn.replace(/\{[^}]*\}/g,'').replace(/\r/g,'').trim(),{sloppy:true}))return '';const h=c.history({verbose:true}),l=h[h.length-1];
    return MINIC[g.url]=miniBoard(c.fen(),l?l.from+l.to:'',gSide(g,'')==='b'?'b':'w')}catch(e){return ''}};
$('setme').onclick=()=>{const u=$('user').value.trim().toLowerCase();if(!u)return;
  PERF[site]=u;saveP();try{localStorage.setItem('site',site)}catch(e){}prof();mine()};
$('ccf').onsubmit=e=>{e.preventDefault();const u=$('user').value.trim().toLowerCase();if(u)search(u)};
let searched='';
// lista de partidas; con quiet=true solo busca partidas nuevas sin borrar la lista
let seenUrls=new Set(),newUrls=new Set(),refreshing=false,searchedSite='',again=null;
// solo los datos que usa la lista (así la copia guardada ocupa poco)
const slimG=g=>({url:g.url,pgn:g.pgn,white:{username:g.white.username,rating:g.white.rating,result:g.white.result},black:{username:g.black.username,rating:g.black.rating,result:g.black.result},time_class:g.time_class||'',end_time:g.end_time});
// etiqueta del sitio de donde viene cada partida
const srcOf=u=>/lichess\.org/i.test(u||'')?'li':/chess\.com/i.test(u||'')?'cc':'',srcTag=u=>{const k=srcOf(u);return k?`<span class="src ${k}" title="Partida de ${SITE[k]}">${SITE[k]}</span>`:''};
// revisa si hay partidas nuevas cada 30 segundos mientras la página está a la vista, y al volver a ella
// con la pestaña oculta busca cada 2 minutos, hasta 3 horas: así el título avisa cuando tu partida nueva está lista
let buscaT=0;setInterval(()=>{if(!searched||document.hidden&&(!autoOn()||Date.now()-buscaT<115e3||Date.now()-OCULTA>108e5))return;buscaT=Date.now();search(searched,true,searchedSite)},30000);
let lastBack=0;const backCheck=()=>{if(searched&&document.visibilityState==='visible'&&Date.now()-lastBack>5000){lastBack=Date.now();search(searched,true,searchedSite)}};
document.addEventListener('visibilitychange',backCheck);window.addEventListener('focus',backCheck);
$('refresh').onclick=()=>{if(searched)return search(searched,'btn',searchedSite);const u=$('user').value.trim().toLowerCase();if(u)search(u)};
$('dtab').onclick=()=>$('drawer').classList.toggle('open');
const closeDrawer=()=>{$('drawer').classList.remove('open');document.activeElement&&document.activeElement.blur()};
$('games').onclick=e=>{const b=e.target.closest('button');if(!b)return;closeDrawer();
  const g=games[+b.dataset.g];
  if(newUrls.delete(g.url)){b.classList.remove('newg');b.querySelector('.nb')?.remove();const nw=newUrls.size;$('dtab').textContent=nw?`Partidas · ${nw} ${nw>1?'nuevas':'nueva'}`:'Partidas';$('dtab').classList.toggle('new',nw>0)}
  flipped=gSide(g,searched)==='b';
  if(!load(g.pgn)){$('ccmsg').textContent='No pude leer esa partida.';$('ccmsg').classList.add('err')}
  else{window.scrollTo({top:0,behavior:'smooth'});autoOpened(g)}};
// estado de cada partida de la lista: la que estás viendo, analizada, vista sin analizar o sin ver (LS 'estadoP' {url:'v'|'a'})
const pgnKeys=new Map();
// ================= Entrenar: entrenadores, puzzles de Lichess, Rush, amenazas, visión, metas =================
// --- personajes del entrenador (dibujos propios)
const COACHES={
  peon:{n:'Peón',d:'Tranquilo y directo: te dice las cosas claras.',svg:AV0,
    s:{best:'¡La mejor jugada! 👏',exc:'¡Muy bien jugado!',good:'Bien.',inac:'Esto no fue lo mejor.',mist:'Esto estuvo mal.',blun:'¡Uy! Esto estuvo muy mal.',ok:'¡Resuelto!',no:'No, esa no es.'}},
  lumi:{n:'Lumi, la búho',d:'Sabia y paciente: te hace pensar antes de mover.',
    svg:'<svg width="44" height="44" viewBox="0 0 45 45"><path d="M10 13L13 3l6 8zM35 13L32 3l-6 8z" fill="#7b4f24"/><ellipse cx="22.5" cy="25" rx="14" ry="16" fill="#a8743c"/><ellipse cx="22.5" cy="32" rx="8" ry="8" fill="#ecd7ab"/><path d="M18 30q2 2 4 0M23 33q2 2 4 0M19 36q2 2 4 0" stroke="#c9a46b" fill="none"/><circle cx="16" cy="19" r="6.2" fill="#fff"/><circle cx="29" cy="19" r="6.2" fill="#fff"/><circle cx="16.8" cy="19.6" r="3" fill="#222"/><circle cx="28.2" cy="19.6" r="3" fill="#222"/><circle cx="17.8" cy="18.6" r="1" fill="#fff"/><circle cx="29.2" cy="18.6" r="1" fill="#fff"/><path d="M20.5 24h4l-2 4z" fill="#f0a020"/></svg>',
    s:{best:'¡Uuh, brillante! Es la mejor jugada.',exc:'Muy sabio.',good:'Correcto.',inac:'Hmm… esto no fue lo mejor.',mist:'Uuh… esto estuvo mal.',blun:'¡Uuh! Esto estuvo muy mal.',ok:'¡Uuh, muy bien pensado!',no:'Hmm, piénsalo otra vez.'}},
  chispa:{n:'Chispa, el dragón',d:'Enérgico y con mucha chispa: celebra todo a lo grande.',
    svg:'<svg width="44" height="44" viewBox="0 0 45 45"><path d="M12 13L9 2l8 7zM33 13l3-11-8 7z" fill="#f5c542"/><path d="M18 9l4.5-6 4.5 6z" fill="#ff7043"/><circle cx="22.5" cy="23" r="15" fill="#43a047"/><ellipse cx="22.5" cy="31" rx="9.5" ry="6.5" fill="#a5d6a7"/><circle cx="16" cy="19" r="4.2" fill="#fff"/><circle cx="29" cy="19" r="4.2" fill="#fff"/><circle cx="16.8" cy="19.3" r="2.2" fill="#222"/><circle cx="28.2" cy="19.3" r="2.2" fill="#222"/><circle cx="19.5" cy="30" r="1.3" fill="#2e7d32"/><circle cx="25.5" cy="30" r="1.3" fill="#2e7d32"/><path d="M18 34q4.5 3 9 0" stroke="#2e7d32" stroke-width="1.3" fill="none"/></svg>',
    s:{best:'¡FUEGO! 🔥 La mejor jugada.',exc:'¡Así se juega!',good:'¡Vale!',inac:'Ups, esto no fue lo mejor.',mist:'¡Ay! Esto estuvo mal.',blun:'¡Uy, uy, uy! Esto estuvo muy mal.',ok:'¡Toma ya! 🔥',no:'¡Casi! Esa no es.'}},
  bit:{n:'Bit, el robot',d:'Preciso y calculador: va al grano, como un motor.',
    svg:'<svg width="44" height="44" viewBox="0 0 45 45"><path d="M22.5 5v6" stroke="#cfd8dc" stroke-width="2"/><circle cx="22.5" cy="4.5" r="2.6" fill="#ff5252"/><rect x="5" y="18" width="3.5" height="9" rx="1" fill="#90a4ae"/><rect x="36.5" y="18" width="3.5" height="9" rx="1" fill="#90a4ae"/><rect x="8" y="11" width="29" height="25" rx="6" fill="#b0bec5"/><rect x="12" y="15.5" width="21" height="10" rx="3" fill="#263238"/><circle cx="18" cy="20.5" r="2.6" fill="#4dd0e1"/><circle cx="27" cy="20.5" r="2.6" fill="#4dd0e1"/><path d="M15 30h15" stroke="#607d8b" stroke-width="3" stroke-dasharray="2 1.5"/></svg>',
    s:{best:'Jugada óptima detectada. 🤖',exc:'Precisión alta.',good:'Aceptable.',inac:'Aviso: no fue lo mejor.',mist:'Alerta: esto estuvo mal.',blun:'¡Alerta roja! Esto estuvo muy mal.',ok:'Solución correcta. ✔',no:'Error de cálculo. Reintenta.'}},
  tito:{n:'Tito, la tortuga',d:'Calmado: te recuerda ir despacio y revisar antes de mover.',
    svg:'<svg width="44" height="44" viewBox="0 0 45 45"><circle cx="34" cy="17" r="7" fill="#9ccc65"/><circle cx="36" cy="15.5" r="1.6" fill="#222"/><path d="M34 20q2.5 1.5 4.5-.5" stroke="#33691e" fill="none"/><ellipse cx="11" cy="37" rx="4" ry="3" fill="#9ccc65"/><ellipse cx="30" cy="37" rx="4" ry="3" fill="#9ccc65"/><path d="M5 33q2-17 18-17t16 17z" fill="#6d8b3a"/><path d="M12 31l5-9h10l5 9M17 22l-3-4M27 22l3-4" stroke="#c5e1a5" stroke-width="1.4" fill="none"/></svg>',
    s:{best:'Despacito y perfecto. 🐢 La mejor jugada.',exc:'Muy bien, sin prisa.',good:'Bien.',inac:'Sin prisa: esto no fue lo mejor.',mist:'Uf, esto estuvo mal. Más despacio.',blun:'¡Alto! Esto estuvo muy mal. Revisa antes de mover.',ok:'¡Muy bien! Pensarlo con calma funciona.',no:'Tranquilo, mira otra vez.'}},
};
const CO=()=>COACHES[LS.get('coach','peon')]||COACHES.peon;
setCoach(LS.get('coach','peon'));

// --- metas diarias y racha
const today=()=>new Date().toLocaleDateString('sv'),yday=()=>new Date(Date.now()-DAY).toLocaleDateString('sv');
const GOAL={puz:5,game:1};
const bar=(v,m)=>`<span class="gbar"><span style="width:${Math.min(100,v/m*100)}%"></span></span> ${Math.min(v,m)}/${m}`;

// --- puzzles de Lichess (base de datos libre CC0 de lichess.org)
const LPT={mateIn1:['Mate en 1','🎯','Hay jaque mate en una jugada: revisa todos tus jaques.'],mateIn2:['Mate en 2','🎯','Mate en dos: el primer jaque obliga al rival y el segundo es mate.'],mateIn3:['Mate en 3','🎯','Mate en tres: jaques que no le dejan respirar al rey.'],
  backRankMate:['Mate del pasillo','🚪','El rey está encerrado detrás de sus peones: una torre o dama en su última fila da mate.'],fork:['Horquilla','🍴','Una pieza ataca dos cosas a la vez y el rival solo puede salvar una.'],
  pin:['Clavada','📌','Una pieza no se puede mover porque dejaría detrás algo más valioso (o al rey).'],skewer:['Pincho','🍢','Atacas una pieza valiosa; cuando se aparta, te comes la que estaba detrás.'],
  discoveredAttack:['Ataque descubierto','🎭','Mueves una pieza y destapas el ataque de otra que estaba escondida detrás.'],doubleCheck:['Jaque doble','⚡','Dos piezas dan jaque a la vez: el rey está obligado a moverse.'],
  hangingPiece:['Pieza sin defensa','🎁','Hay una pieza que nadie defiende: ¡cómetela!'],trappedPiece:['Pieza atrapada','🪤','Una pieza rival no tiene adónde escapar: atácala y cae.'],
  deflection:['Desviación','↪','Obligas a una pieza que defiende a irse de su puesto.'],attraction:['Atracción','🧲','Atraes al rey o a una pieza a una casilla mala, casi siempre entregando algo.'],
  sacrifice:['Sacrificio','💥','Entregas material a propósito para ganar algo más grande.'],promotion:['Coronación','👑','Un peón llega al final del tablero y se convierte en dama.'],endgame:['Finales','🏁','Quedan pocas piezas: precisión con el rey y los peones.']};
const lpRating=()=>LS.get('lpr',700);
const lpTh=p=>p[4].split(' ').filter(t=>t!=='endgame'||p[4]==='endgame')[0]||'endgame';
let lpTema='';
const lpBtns=()=>`<button data-c="lphint">Pista</button><button data-c="lpsol">Solución</button><button data-c="${LPG?'zmenu':'ttemas'}">Cambiar tema</button>`;
let solTok=0;

// --- Puzzle Rush: 3 minutos, 3 fallos y se acaba
let rush=null;

// --- Visión: encuentra la casilla y a ciegas
let vis=null;
const EMPTY='8/8/8/8/8/8/8/8 w - - 0 1';
const PIECE_START=(()=>{const o={},R='rnbqkbnr',N={r:'la torre',n:'el caballo',b:'el alfil',q:'la dama',k:'el rey',p:'el peón'};
  for(let c=0;c<8;c++){const f='abcdefgh'[c];o[f+'1']=[`${N[R[c]]} blanc${'rq'.includes(R[c])?'a':'o'}`];o[f+'2']=[`el peón blanco`];o[f+'8']=[`${N[R[c]]} negr${'rq'.includes(R[c])?'a':'o'}`];o[f+'7']=[`el peón negro`]}return o})();

// --- botones del menú Entrenar
const TRAIN_C={tplay:showPlaySetup,tmenu:showTrain,tcoaches:showCoaches,ttemas:showTemas,trush:rushStart,tthr:thrNext,thrnext:thrNext,tblind:blindStart,lpnext:lpNext,lpsol:lpSolution,
  tvis:()=>visStart(LS.get('visCol','w')),tvisb:()=>{const c=vis&&vis.col==='b'?'w':'b';LS.set('visCol',c);clearInterval(vis&&vis.tick);visStart(c)},
  rushend:rushEnd,clk:showClock,thrsol:()=>trySt&&trySt.thr&&thrReveal(trySt,false),
  thrhint:()=>{const st=trySt;if(!st||!st.thr)return;st.hint=1;if(st.busy)return;const s=st.thr.mv[1].slice(0,2);senalFuera();st.svg=ring(s,'#2d7fd0',.43);view.marks={[s]:'sel'};view.arrows=st.svg;draw();
    const p=$('coach').querySelector('.say p');if(p)p.innerHTML=`💡 Mira su ${NAME[new Chess(st.fen).get(s).type]} de ${s} (círculo azul). ¿Qué daño puede hacerte?`},
  lphint:()=>{const st=trySt;if(!st||!st.lp||st.busy)return;st.lp.hint++;const t=pistaVer(st,st.lp.mv[st.lp.k]);lpSay(t,lpBtns())}};
$('coach').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;solTok++;
  if(c==='pback'||c==='tmenu'){if(rush){rush.over=true;clearInterval(rush.tick);rush=null}if(vis){clearInterval(vis.tick);vis=null}$('board').classList.remove('nocoord')}
  if(c==='tcoach'){setCoach(b.dataset.k);showCoaches();return}
  if(c==='tlp'){lpTema=b.dataset.t;LPG='';lpNext();return}
  if(TRAIN_C[c])TRAIN_C[c]()});
$('trainbtn').onclick=showTrain;updTrainBtn();

// ================= Revisión al estilo de las grandes webs (diseño propio) =================
// --- Elo estimado de una partida a partir de la precisión (aproximado)
// calibrado con 140 partidas revisadas de Chess.com (ratings 100-2400) y 60 de Lichess (2026-12-18). Es solo orientativo: la precisión de una partida dice poco del Elo
var ELOACC=[[0,100],[50,150],[56,250],[62,400],[68,650],[73,1000],[77,1400],[80,1900],[84,2300],[90,2700],[95,3000],[100,3200]];
var ELOACC_LI=[[0,100],[50,400],[65,900],[75,1400],[80,1800],[85,2300],[88,2600],[91,2850],[95,3050],[100,3200]];
// precisión estilo Chess.com: curva sobre la pérdida media de % de victoria (cada jugada cuenta como máximo 30 puntos).
// Ajustada con 140 partidas revisadas de Chess.com (2026-12-18): error medio 4 puntos (antes 9.6)
var ACCK=0.06,ACCP=1.2,ACCCAP=30;
// --- notas por fase
var GRADES=[[90,'⭐','Excelente','var(--ok)'],[80,'👍','Bien','var(--ok)'],[65,'〰','Regular','var(--warn)'],[0,'⚠','Floja','var(--bad)']];
const gradeOf=a=>GRADES.find(g=>a>=g[0]);
// --- habilidades: 5 áreas que suben con cada partida analizada
var SKILLS={tac:['Táctica','⚔','Encontrar las jugadas que ganan material o dan mate'],ata:['Ataque','🔥','Jugar bien cuando vas ganando y rematar'],def:['Defensa','🛡','Aguantar cuando vas peor'],fin:['Finales','🏁','Jugar bien con pocas piezas'],ape:['Aperturas','📖','Las primeras jugadas de la partida']};
const skLevel=p=>1+Math.floor((p||0)/40);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const c=document.getElementById('ecard');if(c)c.classList.add('hid')}});
// --- reproducción automática que se detiene en las jugadas que elijas
var auto=null,autoHeld=false;
var AUTO_DEF=['blun','mist','miss','brill','great'];
const autoStops=()=>LS.get('autoStop',AUTO_DEF);
$('coach').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;
  if(c==='rinf'){autoStop();showReport()}
  else if(c==='aplay')autoPlay();
  else if(c==='apause'){autoStop(true);coach()}
  else if(c==='opr'){$('odrawer').classList.add('open')}
  else if(c&&!['aplay','apause'].includes(c)&&auto&&c!=='next')autoStop()});

// ================= Tablero de análisis: flechas propias, editor, explorador, finales perfectos, variantes =================
// --- flechas y casillas marcadas con el botón derecho (se borran al cambiar de posición o con un clic izquierdo)
var UA={key:'',a:{},s:{}},uaFrom=null;
const curFen=()=>view&&view.fen?view.fen:(fens[idx]||'');
const uaCol=e=>e.shiftKey?'#4caf50':e.altKey?'#d0473c':e.ctrlKey||e.metaKey?'#3b82c4':'#e8912d';
$('bwrap').addEventListener('contextmenu',e=>e.preventDefault());
$('bwrap').addEventListener('pointerdown',e=>{const s=sqAt(e.clientX,e.clientY);if(!s)return;
  if(ED){e.stopPropagation();e.preventDefault();edTap(s,e.button===2);return}
  if(e.button===2||JU&&JU.marca){e.stopPropagation();e.preventDefault();uaFrom=s;return}
  if(Object.keys(UA.a).length||Object.keys(UA.s).length){UA.a={};UA.s={};drawUser();juMarcas()}
  juToca(s)},true);
$('bwrap').addEventListener('pointerup',e=>{if(!uaFrom||e.button!==2&&!(JU&&JU.marca))return;const s=sqAt(e.clientX,e.clientY),f=uaFrom;uaFrom=null;if(!s)return;const c=uaCol(e);
  if(s===f){if(UA.s[s]===c)delete UA.s[s];else UA.s[s]=c}else{const u=f+s;if(UA.a[u]===c)delete UA.a[u];else UA.a[u]=c}drawUser();juMarcas()},true);

// --- editor de posición
var ED=null;

// --- teoría local (sin internet): posición -> nodo del árbol de aperturas
var OTF=null;
const fkey=f=>f.split(' ').slice(0,4).join(' ');
// --- explorador de aperturas (en vivo con un token de Lichess; sin él, con los datos guardados) y tus partidas
// datos/aperturas.json: lo más jugado en cada posición de la teoría, contado en partidas de la base libre de Lichess (CC0).
// p = {posición: "ganan blancas,tablas,ganan negras;jugada,blancas,tablas,negras;…"}
let APD=null;
const apDatos=()=>APD=APD||fetch('datos/aperturas.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>{APD=null;return null});
var exCache={};
var MYT=null;
const pct=(a,n)=>n?Math.round(a/n*100):0;
const wdl=(w,d,b)=>{const n=w+d+b||1;return `<span class="wdl"><i style="width:${w/n*100}%;background:#eee"></i><i style="width:${d/n*100}%;background:#999"></i><i style="width:${b/n*100}%;background:#333"></i></span>`};
const kfmt=n=>n>=1e6?(n/1e6).toFixed(1)+' M':n>=1e3?(n/1e3).toFixed(n>=1e4?0:1)+' mil':String(n);

// --- modo explorar mejorado (motor + explorador + finales perfectos + guardar)
var exBase={gi:null,key:null,fen:''},exLine=[],exTabSel=null;

// --- notas por jugada y variantes guardadas
const notesOf=()=>{const N=LS.get('notas',{});return N[gameKey()]||{}};
const noteOf=i=>hist.length?notesOf()[i]:'';
var noteCache=null;
$('coach').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;
  if(c==='pback'){ED=null;return}
  if(c==='xtab'){exTabSel=b.dataset.t;if(trySt&&trySt.explore)evalExplore();return}
  if(c==='xdb'){LS.set('exDb',b.dataset.d);if(trySt&&trySt.explore)evalExplore();return}
  if(c==='xmv'&&trySt&&trySt.explore){const u=b.dataset.u;let from=u.slice(0,2),to=u.slice(2,4);
    // los enroques del explorador vienen como "rey come torre" (e1h1)
    const g=new Chess(trySt.fen),p=g.get(from);if(p&&p.type==='k'){if(u==='e1h1')to='g1';else if(u==='e1a1')to='c1';else if(u==='e8h8')to='g8';else if(u==='e8a8')to='c8'}
    exploreMove(from,to);return}
  if(c==='xundo'){exLine.pop();return}
  if(c==='xedit'){edStart(trySt&&trySt.fen);return}
  if(c==='xsave'&&trySt&&trySt.explore){const p=$('xbody');if(p)p.innerHTML=`<p>Guardar ${exLine.length?`la línea <b>${esc(exLine.map(es).join(' '))}</b>`:'esta posición'}.</p><input id="xsnote" placeholder="Nota (opcional): qué idea tiene, por qué es buena…"><p><button class="pri small" data-c="xsdo">💾 Guardar</button></p>`;const i=$('xsnote');if(i)i.focus();return}
  if(c==='xsdo'&&trySt&&trySt.explore){const V=LS.get('variantes',{}),k=exBase.key||'libre';(V[k]=V[k]||[]).push({gi:exBase.gi,fen0:exBase.fen,sans:exLine.slice(),note:($('xsnote')||{}).value||'',date:new Date().toLocaleDateString('sv')});LS.set('variantes',V);
    const p=$('xbody');if(p)p.innerHTML=`<p class="cw-ok">✓ Guardado en 📚 Estudios${exBase.key?' y en esta jugada de la partida':''}.</p>`;return}
  if(c==='xstud'){studiesList();return}
  if(c==='vopen'){const V=LS.get('variantes',{}),v=(V[b.dataset.g]||[])[+b.dataset.v];if(!v)return;
    exBase={gi:v.gi,key:b.dataset.g==='libre'?null:b.dataset.g,fen:v.fen0};trySt={fen:v.fen0,best:'',sel:null,fails:0,explore:true};game=null;prac=null;exGoto(v.fen0,v.sans);return}
  if(c==='vnote'){const d=b.closest('.stud');if(!d)return;const i=idx;d.innerHTML=`<textarea id="vntx" rows="2" style="min-height:0" placeholder="Escribe tu nota sobre esta jugada…">${esc(noteOf(i)||'')}</textarea><button class="small pri" data-c="vnsave" data-i="${i}">Guardar nota</button>`;$('vntx').focus();return}
  if(c==='vnsave'){saveNote(+b.dataset.i,($('vntx')||{}).value.trim());return}
  if(c==='edp'&&ED){ED.sel=b.dataset.p;edRender();return}
  if(c==='edturn'&&ED){ED.turn=ED.turn==='w'?'b':'w';edRender();return}
  if(c==='edstart'&&ED){ED.b=parseFen(new Chess().fen());ED.turn='w';edRender();return}
  if(c==='edclear'&&ED){ED.b=parseFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1');edRender();return}
  if(c==='edflip'&&ED){flipped=!flipped;edRender();return}
  if(c==='edfenl'&&ED){const f=($('edfen')||{}).value||'';const v=new Chess().validate_fen(f.trim());if(!v.valid){const p=$('coach').querySelector('.say p');if(p)p.insertAdjacentHTML('beforeend',`<span class="line" style="color:var(--bad)">FEN no válido: ${esc(v.error)}</span>`);return}ED.b=parseFen(f.trim());ED.turn=f.trim().split(' ')[1]||'w';edRender();return}
  if(c==='edana'&&ED&&!edCheck()){const f=edFen();ED=null;view={fen:f,hl:null,trying:true,marks:{},arrows:''};startExplore();exBase={gi:null,key:null,fen:f};return}
  if(c==='edplay'&&ED&&!edCheck()){const f=edFen(),t=ED.turn;ED=null;startGame({fen:f,color:t,elo:+localStorage.getItem('elo')||800});return}
});
// botón del explorador en el panel de aperturas
$('opan').addEventListener('click',e=>{if(!e.target.closest('#oexb'))return;$('odrawer').classList.remove('open');startExplore();exTabSel='ex';evalExplore()});

// --- pestaña ⚙ Ajustes en el menú 🎨
var SETTINGS=[];
SETTINGS.push(()=>`<h4>📊 Explorador de aperturas</h4><p class="line">Lo más jugado en cada apertura ya viene incluido: <b>no necesitas nada</b>. Un token gratis de Lichess solo agrega las partidas de maestros y los datos en vivo de cualquier posición. Si lo quieres, créalo en <a href="https://lichess.org/account/oauth/token/create?description=Jaque%20y%20Mate" target="_blank" rel="noopener">lichess.org → Tokens</a> (no marques ningún permiso), cópialo y pégalo aquí.</p>
  <div class="row"><input id="ajtok" type="password" autocomplete="off" placeholder="lip_…" value="${esc(LS.get('liToken',''))}"><button class="small" data-s="tok">Guardar</button></div>
  <label>Nivel de "Jugadores como tú": <select data-s="exr">${[['400,1000,1200','Hasta 1200'],['1200,1400,1600,1800','1200 a 1800'],['1600,1800,2000,2200','1600 a 2200'],['2000,2200,2500','2000 o más']].map(([v,n])=>`<option value="${v}"${LS.get('exRatings','1200,1400,1600,1800')===v?' selected':''}>${n}</option>`).join('')}</select></label>`);
SETTINGS.push(()=>{const S=autoStops();return `<h4>▶ Reproducción automática</h4><label>Velocidad: <select data-s="ams">${[[900,'Rápida'],[1600,'Normal'],[2800,'Lenta']].map(([v,n])=>`<option value="${v}"${LS.get('autoMs',1600)==v?' selected':''}>${n}</option>`).join('')}</select></label>
  <p class="line">Se detiene en tus jugadas de tipo:</p><div class="ajck">${['blun','mist','miss','inac','brill','great','best'].map(k=>`<label><input type="checkbox" data-s="ast" value="${k}"${S.includes(k)?' checked':''}> <span class="tag ${CATS[k][2]}">${CATS[k][0]}</span> ${CATS[k][1]}</label>`).join('')}</div>`});
(function(){const thd=$('themes').querySelector('.thd');if(!thd)return;thd.insertAdjacentHTML('beforeend','<button type="button" data-tab="aj">⚙ Ajustes</button>');
  $('themes').querySelector(':scope>.thn').insertAdjacentHTML('beforebegin','<div class="tgr hid ajg" data-p="aj"></div>');wireSettings();
  thd.addEventListener('click',e=>{if(e.target.closest('[data-tab="aj"]'))wireSettings()});
  const box=$('themes').querySelector('[data-p="aj"]');
  box.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;if(b.dataset.s==='tok'){LS.set('liToken',$('ajtok').value.trim());exCache={};b.textContent='✓ Guardado'}});
  box.addEventListener('change',e=>{const t=e.target,s=t.dataset.s;if(!s)return;
    if(s==='exr'){LS.set('exRatings',t.value);exCache={}}
    else if(s==='ams')LS.set('autoMs',+t.value);
    else if(s==='ast')LS.set('autoStop',[...box.querySelectorAll('[data-s="ast"]:checked')].map(x=>x.value));
    else if(SETCH[s])SETCH[s](t)})})();
var SETCH={};
SETTINGS.push(()=>`<h4>🔎 Criterio del análisis</h4><p class="line">Cada web clasifica las jugadas a su manera. En automático, las partidas de Lichess se juzgan como en Lichess (y si traen su análisis, con sus mismas evaluaciones) y las demás como en Chess.com.</p><label>Clasificar las jugadas: <select data-s="crit">${[['auto','Automático (según dónde se jugó)'],['cc','Siempre como Chess.com'],['li','Siempre como Lichess']].map(([v,n])=>`<option value="${v}"${LS.get('criterio','auto')===v?' selected':''}>${n}</option>`).join('')}</select></label>`);
SETCH.crit=t=>{LS.set('criterio',t.value);if(an&&hist.length)setTimeout(()=>$('analyze').click(),0)};
// leyenda de los símbolos (mismo sistema que Chess.com)
const LEG={brill:'Una jugada muy buena y difícil de ver, normalmente entregando material.',great:'La única buena jugada en una posición crítica.',best:'La mejor jugada según el motor.',
  exc:'Casi tan buena como la mejor.',good:'Una jugada correcta, aunque había algo mejor.',book:'Jugada de teoría de aperturas.',inac:'Una jugada floja: pierdes algo de ventaja.',
  mist:'Un error que empeora claramente tu posición.',miss:'Tu rival se equivocó y no lo aprovechaste.',blun:'Un error muy grave: puede costarte la partida.'};
SETTINGS.push(()=>`<h4>✨ Movimiento de las piezas</h4><label>Velocidad: <select data-s="velmov">${Object.keys(VMOV).map(k=>`<option value="${k}"${vmovKey()===k?' selected':''}>${VMOV[k].n}</option>`).join('')}</select></label><label>Estilo: <select data-s="estmov">${Object.keys(EMOV).map(k=>`<option value="${k}"${emovKey()===k?' selected':''}>${EMOV[k]}</option>`).join('')}</select></label><div class="ajck"><label><input type="checkbox" data-s="asent"${LS.get('asentar',true)?' checked':''}> Física suave: la pieza se inclina al arrastrarla y rebota al caer</label><label><input type="checkbox" data-s="vibr"${LS.get('vibrar',true)?' checked':''}> Vibración suave en el celular</label><label><input type="checkbox" data-s="bool" data-k="animJaque"${LS.get('animJaque',true)?' checked':''}> Avisar el jaque: la casilla del rey se pone roja y tiembla</label></div><button type="button" class="small" data-regani title="Copia qué pasó con cada jugada del rival, para averiguar por qué no se animó">Copiar registro de animaciones</button>`);
document.addEventListener('click',async e=>{const b=e.target.closest('[data-regani]');if(!b)return;await shCopy(raTexto(),'Registro copiado: pégalo en el chat')},true);
SETCH.asent=t=>LS.set('asentar',t.checked);SETCH.velmov=t=>{LS.set('velMov',t.value);raSuceso('velocidad cambiada a '+t.value)};SETCH.estmov=t=>{LS.set('estMov',t.value);raSuceso('estilo cambiado a '+t.value)};SETCH.vibr=t=>LS.set('vibrar',t.checked);

// ================= Puzzles: del día, camino por mundos, duelo y lecciones de táctica =================
var LPH={};
const hashStr=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const shuffleSeed=(a,seed)=>{const o=a.slice();let x=seed||1;for(let i=o.length-1;i>0;i--){x=Math.imul(x^(x>>>15),2246822507)>>>0;const j=x%(i+1);[o[i],o[j]]=[o[j],o[i]]}return o};

// --- 📅 puzzle del día (5 vidas, racha de días)
const DPOOL=()=>LP.filter(p=>p[3]>=900&&p[3]<=1900);
var DAYD=null;
const hearts=n=>'❤️'.repeat(n)+'🖤'.repeat(5-n);
LPH.dia={say(t){const d=DAYD,S=dayState(d);puzSay(`<b>📅 Puzzle del día</b> <span class="line">${d===today()?'Hoy':d} · ${hearts(S.lives)} · racha ${dayStreak()} 🔥</span><br>${t}`,'<button data-c="lphint">Pista</button><button data-c="pdarch">Días anteriores</button>')},
  fail(st,mv,g){const d=st.lp.day,S=dayState(d);S.lives=Math.max(0,S.lives-1);daySave(d,S);
    if(S.lives<=0){S.done=true;S.ok=false;daySave(d,S);const a=lpShowAnswer(st);dayEnd(d,false,a);return true}
    lpBounce(st,mv,g);LPH.dia.say(`${CO().s.no} Te quedan ${S.lives} ${S.lives>1?'vidas':'vida'}.`);pzMotivo(st,mv,st.lp.mv.slice(st.lp.k).join(' '));return true},
  ok(st,mv){const d=st.lp.day,S=dayState(d);S.done=true;S.ok=true;daySave(d,S);dg('puz');trySt=null;view.trying=false;draw();dayEnd(d,false)}};

// --- 🗺 camino de puzzles: 10 mundos de 10 niveles; 5 puzzles por nivel, pasas con 4
var WORLDS=[['Pradera','🌱'],['Bosque','🌲'],['Río','🏞'],['Montaña','⛰'],['Desierto','🏜'],['Volcán','🌋'],['Glaciar','🧊'],['Océano','🌊'],['Cielo','☁'],['Galaxia','🚀']];
const pathTarget=L=>450+L*19;
var PATH=null;
LPH.path={say(t){if(!PATH)return;puzSay(`${pathHead()}<br>${t}`,'<button data-c="lphint">Pista</button><button data-c="pthmap">Mapa</button>')},
  fail(st,mv,g){const P=PATH;if(!P)return false;P.res.push(false);P.k++;view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:'',badge:sello(mv)};draw();animate(mv.from,mv.to,mv);
    const a=lpShowAnswer(st);LPH.path.say(`Era <b>${esc(a)}</b> (flecha verde).`);setTimeout(()=>{if(PATH===P)pathNext()},1800);return true},
  ok(st){const P=PATH;if(!P)return;const L=st.lp,good=!L.hint&&!L.fail;P.res.push(good);if(good){P.ok++;dg('puz')}P.k++;trySt=null;
    LPH.path.say(good?'':'Con pista no cuenta.');setTimeout(()=>{if(PATH===P)pathNext()},900)}};

// --- ⚔ duelo de puzzles contra un rival simulado (3 minutos, 3 fallos)
var DUELR=[{k:'f',n:'Rival fácil',r:700,t:16},{k:'m',n:'Rival medio',r:1200,t:11},{k:'d',n:'Rival difícil',r:1700,t:8}],DUEL=null;
const duelLeft=()=>Math.max(0,180-(Date.now()-DUEL.t0)/1000);
LPH.duel={say(t){if(!DUEL)return;puzSay(`${duelHead()}<br>${t}`,'<button data-c="duelend">Terminar</button>')},
  fail(st,mv,g){const D=DUEL;if(!D)return false;D.me.e++;D.me.k++;view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:'',badge:sello(mv)};draw();animate(mv.from,mv.to,mv);flash(mv.to);
    const a=lpShowAnswer(st);LPH.duel.say(`Era <b>${esc(a)}</b>.`);setTimeout(()=>{if(DUEL===D)duelNext()},1400);return true},
  ok(st){const D=DUEL;if(!D)return;D.me.n++;D.me.k++;dg('puz');trySt=null;LPH.duel.say('');setTimeout(()=>{if(DUEL===D)duelNext()},450)}};

// --- 📘 lecciones de táctica: ejemplo animado y luego 3 puzzles del mismo tema
var TACT=[['Ataques dobles',[['fork','La pieza que ataca dos cosas a la vez. El caballo es el rey de las horquillas porque salta y nadie lo bloquea. Busca dos piezas valiosas (o el rey) a un salto de caballo de la misma casilla.'],['discoveredAttack','Una pieza tapa a otra de largo alcance (alfil, torre o dama). Al moverla, atacan las dos a la vez: la que se mueve y la que estaba detrás.'],['doubleCheck','Una pieza da jaque al moverse y además destapa otro jaque. Como hay dos jaques, no se puede tapar ni comer: el rey tiene que moverse.']]],
  ['Piezas en línea',[['pin','Una pieza no se puede mover sin dejar algo más valioso detrás. Si detrás está el rey, no se puede mover nunca. Ataca a la pieza clavada con un peón y gánala.'],['skewer','Como la clavada, pero al revés: atacas primero la pieza valiosa. Cuando se aparta, te comes la que estaba detrás.']]],
  ['Ganar material',[['hangingPiece','Antes de pensar en tácticas, mira si el rival dejó algo sin defender. Cuenta atacantes y defensores de cada pieza.'],['trappedPiece','Una pieza que no tiene casillas seguras: atácala y no podrá escapar. Pasa mucho con alfiles y caballos metidos en campo rival.'],['deflection','La pieza rival tiene un trabajo (defender algo). La obligas a irse de su puesto y lo que defendía queda suelto.'],['attraction','Atraes una pieza (casi siempre el rey) a una casilla mala, muchas veces entregando material, para luego dar una horquilla o un mate.']]],
  ['Jaque mate',[['mateIn1','Revisa todos los jaques que tienes. Un jaque es mate si el rey no puede escapar, ni tapar, ni comer la pieza que da jaque.'],['backRankMate','El rey está detrás de sus peones sin casilla de escape. Una torre o dama en su última fila da mate.'],['mateIn2','Primero un jaque o una amenaza que deja al rival sin buenas defensas, y luego el mate. Piensa: «¿qué casillas le quedan al rey?»']]]];
var TL=null;
const tactText=k=>{for(const [,L] of TACT)for(const [kk,t] of L)if(kk===k)return t;return ''};
LPH.tles={say(t){if(!TL)return;const L=LPT[TL.k];puzSay(`<b>${L[1]} ${L[0]}</b> · puzzle ${TL.i+1} de ${TL.list.length}<br>${t}<span class="line">${L[2]}</span>`,'<button data-c="lphint">Pista</button><button data-c="tlex">Ver el ejemplo otra vez</button>')},
  ok(st){const T=TL;if(!T)return;const L=st.lp;if(!L.hint&&!L.fail){T.ok++;dg('puz')}trySt=null;view.trying=false;draw();
    LPH.tles.say(`${CO().s.ok} ${L.fail||L.hint?'Lo lograste con ayuda.':'¡A la primera!'}${lpPorque(L.p)}`);const r=$('coach').querySelector('.row');if(r)r.insertAdjacentHTML('afterbegin','<button class="pri" data-c="tlnext">Siguiente</button>')}};

Object.assign(TRAIN_C,{tdia:()=>dayOpen(),pdarch:dayArchive,tpath:()=>pathMap(),pthmap:()=>pathMap(),tduel:duelMenu,duelend:duelEnd,tles:tactMenu,tlplay:tactPlay,tlnext:tactNext,tlex:()=>{trySt=null;tactExample()}});

// --- 👑 Prepara el mate: cada lección es un final que se repite. Se aprende al revés: primero cómo termina, luego qué falta
// y al final la jugada que lo prepara. Posiciones de partidas reales de la base libre de Lichess (CC0): [id, fen, jugadas, puntos]
const MTEX={"peon":[["b6NsO","r4rk1/pp3p1p/1qp2Pp1/3p4/3P2b1/5N2/PP1Q1PPP/R4RK1 b - - 0 16","g4f3 d2h6 c6c5 h6g7",969],["vJg8D","5rk1/pp3ppp/1q2pP2/2n3Q1/2P5/8/PP3PPP/4N1K1 b - - 0 20","g7g6 g5h6 e6e5 h6g7",1034],["1tQDd","3r1rk1/pb3p1p/2q1pPp1/2p5/2PB4/1P1P1P2/P2Q2PP/R3R1K1 b - - 0 23","d8d4 d2h6 e6e5 h6g7",1087],["OMhah","1nkr3r/Bpp5/5p2/1P1pp1p1/2P1PPqp/Q2P4/P4PbP/R3NRK1 w - - 0 19","e1g2 h4h3 f2f3 g4g2",1038],["8kd88","1b6/k1p5/1pBp4/1P1P4/p5q1/P4p2/1Q3PP1/2R3K1 w - - 2 40","g2g3 g4h3 g3g4 h3g2",1093],["cbHL1","4bk2/p6p/3Q3P/6P1/p2Pp1p1/P1r5/1r4P1/6K1 b - - 11 44","f8f7 d6f6 f7g8 f6g7",962]],"alfil":[["rvLK9","r2q1rk1/ppp2p1p/4np2/b7/6Q1/2P5/P4PPP/RNB2RK1 b - - 2 15","e6g7 c1h6 f6f5 g4g7",1022],["evO9X","3q1rk1/p2bppbp/3r1p2/1B6/8/6Q1/PPP2PPP/R1B2RK1 b - - 9 16","d7b5 c1h6 f6f5 g3g7",1044],["rmBB7","rn3rk1/pp1q1pbp/2p1pp2/5N2/2PP4/6Q1/PP3PPP/R1B1R1K1 b - - 1 14","e6f5 c1h6 f5f4 g3g7",1057],["jwD6g","r4rk1/p1p2ppp/2pp1q2/8/1PP1b3/P3P1P1/3PNP1P/R2QK2R w KQ - 2 14","e1g1 f6f3 d2d3 f3h1",1109],["MFprb","5rk1/3q1p1p/6pn/p3p3/P1PB4/2QP1bP1/R4P1P/1N2R1K1 w - - 0 23","d4e5 d7h3 d3d4 h3g2",1117],["rMQRk","r1bk1Q2/ppq1np1r/2pb2p1/3p2B1/3P4/8/PPP2PP1/RN2RK2 b - - 1 16","d8d7 e1e7 d6e7 f8e7",1116]],"caballo":[["Hl2Jh","r1n1qr2/3bnppk/4p3/3pP1N1/1b1P3P/8/2P1QPP1/2BR1RK1 b - - 1 22","h7g8 e2h5 f7f6 h5h7",1102],["nIB9p","5rk1/2pp2pp/4pnp1/7q/2NP4/4P3/2Q2PPK/4BR2 w - - 1 24","h2g1 f6g4 f2f3 h5h2",1069],["mZWWI","r4r1k/pp1b2pB/1q2pn2/3p4/1n1P3Q/5NN1/PP3PPP/R4RK1 b - - 0 17","f6h7 f3g5 e6e5 h4h7",1126],["UZJK0","8/1p3pk1/5npp/3P4/2P2P2/1P2q1P1/7P/R2R1K1B w - - 5 39","h1g2 f6g4 h2h3 e3f2",1116],["9SvBy","2k4r/ppp2Q2/6pp/3Pp3/5nq1/3P4/PPP2P1P/R4R1K w - - 3 23","f1g1 g4f3 g1g2 f3g2",1083],["4VobG","2rqr1k1/1p2bp2/p4R1Q/2p1p1N1/4P3/3P3P/PPP3P1/R5K1 b - - 0 18","e7f6 h6h7 g8f8 h7f7",951]],"torre":[["e14zb","r2q1r2/ppp2ppk/4np2/7Q/P7/R7/2PP1PPP/5RK1 b - - 1 17","h7g8 a3h3 f6f5 h5h7",979],["pqKFg","8/1QP2pk1/1P3pp1/p6p/8/P7/4rqPP/3R3K w - - 1 33","d1g1 e2e1 g2g3 f2g1",1047],["BLnw0","r4r2/p4ppk/4bp2/7Q/1R6/q7/2P2PPP/4R1K1 b - - 1 21","h7g8 b4h4 f6f5 h5h7",1182],["EW2ua","r2q2k1/pp3ppp/2p4r/3p4/3Pn3/PPNQP3/1B3PPK/2R2R2 w - - 1 18","h2g1 d8h4 f2f3 h4h2",1154],["fdBE0","4r1k1/1R3pp1/7p/3Q4/q3r3/7P/5PP1/5R1K b - - 0 28","e4e2 d5f7 g8h8 f7g7",956],["0IGp2","r4rk1/5Rpp/p7/1p6/8/5Q2/q5PP/5R1K b - - 0 29","f8f7 f3a8 f7f8 a8f8",1152]],"pasillo":[["dCgPh","r1br2k1/1p3ppp/p7/4n1q1/3pQ3/PN1B4/1PP2PPP/R3R1K1 b - - 10 20","e5d3 e4e8 d8e8 e1e8",859],["YcZrp","3r2k1/2Q2pp1/pp6/7p/4b3/5B2/3q1PPP/2R3K1 w - - 4 32","f3e4 d2d1 c1d1 d8d1",1072],["v4DMn","5rk1/ppp2ppp/6n1/4p2Q/8/1B5P/Pq3PP1/3R2K1 b - - 4 24","g6f4 h5f7 f8f7 d1d8",1526],["fTpkE","2kr2R1/4bQ2/p2p4/2pP2P1/1qn2P2/2N5/PPP2B2/2K5 w - - 1 27","c3d1 b4d2 c1b1 d2d1",1164],["y3hzh","3R3k/p3r1pp/8/2Q1r3/8/1P2p1qP/P1P1RbP1/7K b - - 2 33","e7e8 c5f8 e8f8 d8f8",1276],["iUds3","3r1k2/2R3R1/p3p1p1/1p3b2/5n2/1B6/PP3P2/2K5 w - - 7 38","b3c2 f4e2 c1b1 d8d1",1392]],"escalera":[["9AtVN","1k4r1/8/4p3/2b2p2/Q1P2P1p/3R1K1P/2P5/5r2 w - - 4 41","f3e2 f1f2 e2d1 g8g1",1165],["tBK3e","rr3k2/2pb1p2/4p1BR/ppnpP3/8/2P1P3/PP3PP1/2K4R b - - 4 22","f7g6 h6h8 f8e7 h1h7",963],["4BUmb","4r3/p4p1k/7p/R2R4/3P1P1p/7P/6P1/1r5K w - - 3 41","h1h2 e8e1 g2g3 e1e2",1452],["SFXNj","2kr1br1/1p6/p1n2p1p/3P1p2/3P4/PB1NB1q1/1P6/R2Q1R1K w - - 0 23","d1f3 g3h4 f3h3 h4h3",1272],["w1k31","r1b5/5p2/p3p2k/2qpP3/2p5/2Pp2R1/PPB2PK1/R7 b - - 3 35","c5e7 a1h1 e7h4 h1h4",1363],["UbW8g","3r1r1k/1p3pp1/2np1R1n/q3p3/P3R3/2pB4/2P4K/6Q1 b - - 0 31","g7f6 e4h4 e5e4 h4h6",1278]],"torrecab":[["87Sz1","r6k/p2R2pp/n7/3N3b/8/1P6/P5PP/7K b - - 7 27","g7g6 d5f6 g6g5 d7h7",1274],["bnTUP","r6k/p4R1p/b1p1p2p/1p1nP2N/8/1PP5/P5PP/7K b - - 0 26","d5c3 h5f6 b5b4 f7h7",1328],["YcU7f","3r3k/pb1pR2p/1p1P2p1/8/3p2N1/8/P4PPP/6K1 b - - 1 27","d4d3 g4f6 d3d2 e7h7",1238],["fEzYD","6k1/p1p3pp/2B1p3/2n5/8/2P5/PPK1r2P/R6R w - - 3 20","c2b1 c5d3 a2a3 e2b2",1074],["3jdSU","8/1pr4k/p6p/5p1N/1q2p3/4PP2/K5RP/8 b - - 3 37","c7d7 h5f6 h7h8 g2g8",1380],["xZvee","5br1/ppp2p1k/2b1qprp/4pN1Q/4P3/3P3R/PPPN2PP/5R1K b - - 13 21","g6g5 h5h6 f8h6 h3h6",914]],"coz":[["43C5C","8/R4pk1/4p1pp/8/1r3Pn1/7N/2r3PP/1R5K w - - 0 32","b1b4 c2c1 h3g1 g4f2",1052],["IkDM3","r3nr1k/pp3Nbp/6p1/2PQpb2/3q4/5PP1/P2B3P/3RK1NR b K - 3 20","h8g8 f7h6 g8h8 d5g8 f8g8 h6f7",1176],["9u7BR","r4rnk/pp2b1pp/3p4/q3p1P1/1n2P3/1PN1BP2/1PPQB3/2KR3R w - - 1 17","g5g6 a5a1 c3b1 b4a2",1155],["S9y6i","4Q3/6pk/8/1p1pP3/2rP4/4q3/P4nPP/R4R1K w - - 3 35","h1g1 f2h3 g1h1 e3g1 f1g1 h3f2",1339],["d2m8c","5q1k/5r1p/1p6/p2p2p1/3Pn2Q/4B3/PP4PP/4R2K w - - 0 30","h4g4 f7f1 e1f1 f8f1 e3g1 e4f2",1249],["BmCm6","Q7/5ppk/1q5p/3p4/4n3/1P3N2/P4RPP/6K1 w - - 1 27","a8d5 b6f2 g1h1 f2f1 f3g1 e4f2",1560]]};
const MATES=[
  {k:'peon',n:'Dama y peón',d:'La dama se pega al rey y un peón la cuida.'},
  {k:'alfil',n:'Dama y alfil',d:'El alfil apunta desde lejos a la casilla donde entra la dama.'},
  {k:'caballo',n:'Dama y caballo',d:'El caballo cuida la casilla donde la dama da el mate.'},
  {k:'torre',n:'Dama y torre',d:'La torre abre camino por una columna y la dama entra protegida.'},
  {k:'pasillo',n:'El pasillo',d:'Sus propios peones encierran al rey: falta un jaque en su última fila.'},
  {k:'escalera',n:'Una corta, la otra da jaque',d:'Una pieza le quita una fila o columna entera y la otra da el mate.'},
  {k:'torrecab',n:'Torre y caballo',d:'El caballo tapa las salidas y la torre da el mate.'},
  {k:'coz',n:'La coz del caballo',d:'El rey queda rodeado por sus propias piezas y el caballo salta por encima.'}];
let MT=null;
const mtY=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];
const mtMv=(g,u)=>g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
const mtUci=m=>m.from+m.to+(m.promotion||'');
const mtVec=sq=>{const [r,c]=rcOf(sq),o=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if((a||b)&&onB(r+a,c+b))o.push(SQN(r+a,c+b));return o};
const mtEn=(b,sq)=>{const [r,c]=rcOf(sq);return b[r][c]};
const mtNom=(b,s)=>`${NAME[mtEn(b,s).toLowerCase()]} de ${s}`;
// --- pantallas
window.showMates=showMates;
const mtHead=()=>{const l=MATES.find(x=>x.k===MT.k);return `<b>👑 ${l.n}</b> ${ENT?'':` · ${MT.i+1} de ${MTEX[MT.k].length}`} · mate en ${MT.P.n}<br>`};
const mtBtns=()=>`<button data-c="mtpista">Pista</button><button data-c="mtfin">Ver cómo termina</button><button data-c="mates">Lecciones</button>`;
LPH.mate={say(t,b){if(MT)puzSay(mtHead()+t,b||mtBtns())},
  // jugada correcta que todavía no es mate: se explica con calma y el rival responde cuando tú quieras
  paso(st,mv){const L=st.lp,P=st.pp;st.busy=true;st.espera=true;setTimeout(()=>sfx('ok'),120);
    view.arrows=(P.jaque?'':P.ms[2]?ring(P.K0,'#c0392b')+star(P.S,'#e0a020'):'')||'';draw();
    this.say(`${L.k===2&&MT.i<2?'<b>3 de 3 · ¡Mate preparado!</b> ':CO().s.ok+' '}${mtTras(P)}`,'<button class="pri" data-c="mtresp">Que responda el rival</button><button data-c="mates">Lecciones</button>');return true},
  fail(st,mv,g){const L=st.lp,S=`<b>${esc(es(mv.san))}</b>`,ult=L.k===L.mv.length-1,fen=g.fen(),P=st.pp;L.fail=true;
    st.fails++;st.busy=true;view={fen,hl:mv,trying:true,marks:{},arrows:'',badge:sello(mv)};draw();animate(mv.from,mv.to,mv);
    setTimeout(()=>{if(trySt!==st)return;view={fen:st.fen,hl:null,trying:true,marks:{},arrows:st.svg||''};draw();animate(mv.to,mv.from,null);flash(mv.from);st.busy=false},1100);
    const n=st.fails,no=mtNoMate(fen);this.say(`${S}: ${no} Prueba otra.`);
    if(!ult)evalPos(fen,12,600).then(e=>{if(trySt!==st||st.fails!==n||st.lp.k!==L.k||st.espera||!e||!e.sc)return;
      if(e.sc.t==='mate'&&(e.sc.v>0)===(P.me==='w')){this.say(`${S} también gana, pero tarda más. Hay un mate en ${P.n}: búscalo.`);return}
      const r=e.best&&mtMv(new Chess(fen),e.best);if(!r)return;const b2=(()=>{const x=new Chess(fen);mtMv(x,e.best);return parseFen(x.fen())})();
      const q=r.captured?` y se come tu ${NAME[r.captured]}`:r.piece==='k'?' y su rey se escapa':mtAtac(b2,P.me!=='w',P.S).includes(r.to)&&MT.ayuda?' y ahora cuida la estrella':'';
      this.say(`${S} no basta: el rival responde <b>${esc(es(r.san))}</b>${q}, y ya no hay mate en ${P.n}. Prueba otra.`)}).catch(()=>{});
    return true},
  ok(st,mv){const L=st.lp,F=mtFinal(st.fen,mv.to),D=LS.get('mates',{}),l=D[MT.k]=D[MT.k]||[],T=MTEX[MT.k].length,nuevo=!l.includes(MT.p[0]);
    if(nuevo){l.push(MT.p[0]);LS.set('mates',D);if(!L.fail&&!L.hint)dg('puz')}
    entRes(!L.fail&&!L.hint);trySt=null;view.trying=false;view.badge=null;view.arrows=mtFinSvg(F);draw();
    const sig=MATES[MATES.findIndex(x=>x.k===MT.k)+1],fin=MT.i===T-1;
    this.say(`<b>¡Jaque mate!</b> ${L.fail||L.hint?'Lo lograste con ayuda.':'¡A la primera!'} ¿Por qué no se salva?${mtFinTxt(F)}${fin&&!ENT?`<br>🏁 Terminaste esta lección (${l.length} de ${T}).`:''}`,
      `${fin?(sig?`<button class="pri" data-c="mtlec" data-k="${sig.k}">Siguiente: ${sig.n}</button>`:'')+'<button data-c="tlp" data-t="mateIn2">Más mates en 2</button>':`<button class="pri" data-c="mtsig">Siguiente</button>`}<button data-c="mtotra">Repetir</button><button data-c="mates">Lecciones</button>`)}};
Object.assign(TRAIN_C,{mates:showMates,mtver:()=>MT&&mtPlay(1),mtfin:()=>{if(MT){MT.vio=1;mtFin()}},mtpista:mtPista,mtresp:mtResp,mtsig:()=>MT&&mtStart(MT.k,MT.i+1),mtotra:()=>MT&&mtStart(MT.k,MT.i),gmate:mtVivo});
$('coach').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;
  if(c==='pdgo')dayOpen(b.dataset.d);else if(c==='pdshare'){try{navigator.clipboard.writeText(b.dataset.t)}catch(x){}b.textContent='✓ Copiado'}
  else if(c==='pthgo')pathStart(+b.dataset.l);else if(c==='pthw')pathMap(+b.dataset.w);
  else if(c==='duelgo')duelStart(b.dataset.k);else if(c==='tlgo')tactStart(b.dataset.k);else if(c==='mtlec')mtStart(b.dataset.k);
  if(['pback','tmenu'].includes(c)){entFuera(true);PATH=null;TL=null;if(DUEL){clearInterval(DUEL.tick);DUEL=null}}});

// --- 🏆 logros
const yearOf=d=>String(d||'').slice(0,4);
// [id, ícono (TI), nombre, descripción, valor actual, meta, 'mejor' si el valor es una marca y no una cuenta]
var ACHG=[
 ['Revisar partidas',[
  ['an1','lupa','Primera revisión','Analiza tu primera partida',D=>D.H.length,1],
  ['an10','libro','Estudioso','Analiza 10 partidas',D=>D.H.length,10],
  ['an50','jugar','Investigador','Analiza 50 partidas',D=>D.H.length,50],
  ['acc80','diana','Buena puntería','Precisión de 80 o más en una partida',D=>D.acc,80,'mejor'],
  ['acc90','diana','Francotirador','Precisión de 90 o más en una partida',D=>D.acc,90,'mejor'],
  ['elo15','progreso','Como un 1500','Elo estimado de 1500 o más en una partida',D=>D.elo,1500,'mejor'],
  ['elo20','progreso','Como un 2000','Elo estimado de 2000 o más en una partida',D=>D.elo,2000,'mejor'],
  ['clean','escudo','Partida limpia','Gana una partida sin errores graves',D=>D.H.filter(g=>g.r==='victoria'&&g.bl===0).length,1]]],
 ['Grandes jugadas',[
  ['br1','gema','Brillante','Haz una jugada brillante',D=>D.BR.filter(x=>x.cat==='brill').length,1],
  ['br5','corona','Coleccionista de joyas','Haz 5 jugadas brillantes',D=>D.BR.filter(x=>x.cat==='brill').length,5],
  ['gr5','estrella','Única salida','Encuentra 5 jugadas geniales',D=>D.BR.filter(x=>x.cat==='great').length,5]]],
 ['Contra la máquina',[
  ['b12','robot','Vence a la máquina','Gana a un rival de Elo 1200 o más',D=>D.bot,1200,'mejor'],
  ['b18','robot','Rompe-motores','Gana a un rival de Elo 1800 o más',D=>D.bot,1800,'mejor'],
  ['bmx','logros','Imposible','Gana a Stockfish al máximo',D=>D.bot,3200,'mejor']]],
 ['Puzzles',[
  ['pz12','practicar','Ojo táctico','Nivel de puzzles 1200',D=>D.lpr,1200,'mejor'],
  ['pz16','practicar','Calculadora','Nivel de puzzles 1600',D=>D.lpr,1600,'mejor'],
  ['pz20','practicar','Mente rápida','Nivel de puzzles 2000',D=>D.lpr,2000,'mejor'],
  ['ru10','reloj','A toda prisa','10 en Puzzle Rush',D=>D.rush,10,'mejor'],
  ['ru20','reloj','Rayo','20 en Puzzle Rush',D=>D.rush,20,'mejor'],
  ['dia7','calendario','Fiel al día','Resuelve 7 puzzles del día',D=>D.dia,7],
  ['du1','espadas','Duelista','Gana un duelo de puzzles',D=>D.duel,1],
  ['w1','mapa','Explorador','Completa el mundo 1 del camino',D=>D.cam,10],
  ['w5','mapa','Viajero','Llega al mundo 6 del camino',D=>D.cam,50],
  ['w10','mapa','Hasta la galaxia','Completa todo el camino',D=>D.cam,99]]],
 ['Lecciones y habilidades',[
  ['tac','libro','Táctico','Supera las 12 lecciones de táctica',D=>D.tac,12],
  ['fin','bandera','Rey de los finales','Supera todas las lecciones de finales',D=>D.fin,LESSONS.length],
  ['sk5','estrella','Especialista','Llega al nivel 5 en una habilidad',D=>D.skmax,5]]],
 // las rachas diarias ya no se proponen: solo se ven si las ganaste
 ['Constancia',[
  ['st3','fuego','Constante','Racha de 3 días cumpliendo las metas',D=>D.racha.best||0,3],
  ['st7','fuego','Una semana entera','Racha de 7 días',D=>D.racha.best||0,7],
  ['st30','fuego','Imparable','Racha de 30 días',D=>D.racha.best||0,30]],true]];
var ACH=ACHG.flatMap(g=>g[1]);
setInterval(()=>checkAch(),4000);setTimeout(()=>checkAch(),1500);
// --- sección "Mis logros": lo ganado queda en LS 'logros' ({id:fecha}); 'logrosVistos' marca los que ya miraste
const achIco=k=>(window.TI||{})[k]||'';
const achDate=d=>{const m=/^(\d+)-(\d+)-(\d+)$/.exec(d||'');return m?`${+m[3]} ${MES[m[2]-1].slice(0,3)} ${m[1]}`:''};
const achNew=()=>{const V=LS.get('logrosVistos',null);return V?ACH.filter(a=>LS.get('logros',{})[a[0]]&&!V.includes(a[0])).length:0};
let lgBack=null;
window.showLogros=showLogros;window.achNew=achNew;
// lo que usa el modo debug (datos/debug.js)
window.debugPagina=()=>({v:APPVER,game,startGame,play,SEV,toast,achIco,ACH,today,raTexto,Chess});
window.achDe=id=>ACH.find(a=>a[0]===id);
$('lgclose').onclick=hideLogros;$('logros').onclick=e=>{if(e.target.id==='logros')hideLogros()};
document.addEventListener('keydown',e=>{if($('logros').classList.contains('hid'))return;
  if(e.key==='Escape'){e.stopImmediatePropagation();hideLogros()}else if(e.key.startsWith('Arrow'))e.stopImmediatePropagation()},true);
document.addEventListener('click',e=>{if(e.target.closest('#toast .achn')){$('toast').classList.remove('show');showLogros()}});

// --- 📅 tu año en ajedrez
var MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
var TCN={bullet:'bala',blitz:'blitz',rapid:'rápidas',daily:'diarias',classical:'clásicas',correspondence:'por correspondencia'};
var STABS=[['res','📊 Resumen',null],['hab','🏅 Habilidades',skillsTab],['bri','💎 Brillantes',briHtml],['ano','📅 Tu año',yearHtml]];
$('statbtn').onclick=showStatsX;
$('sbody').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;const s=b.dataset.st;
  if(s==='tab'){const k=b.dataset.k;$('sbody').querySelectorAll('[data-st="tab"]').forEach(x=>x.classList.toggle('on',x===b));
    const R=$('sbody').querySelector('[data-p="res"]'),X=$('sbody').querySelector('[data-p="x"]');R.classList.toggle('hid',k!=='res');X.classList.toggle('hid',k==='res');
    const f=STABS.find(t=>t[0]===k);if(f&&f[2])X.innerHTML=f[2]()}
  else if(s==='brgo')briOpen(+b.dataset.n);else if(s==='ypng')yearPng()});

// ================= Aperturas para ti: se eligen por lo que ya juegas, no por el % de victorias (con pocas partidas ese número es casi azar) =================
// De cada apertura del catálogo se cuenta en cuántas partidas estuviste a una jugada tuya de ella y qué jugaste en su lugar.
const APR_MAX=500,APR_MIN=8; // partidas que se miran (las más nuevas) · mínimo por grupo para sugerir algo
const APR_RARA={"Elephant Gambit":.2,"Latvian Gambit":.2,"Englund Gambit":.2,"Danish Gambit":.7,"Bird Opening":.6,"Ponziani Opening":.7,"King's Gambit":.8}; // más arriesgadas: solo si encajan muy bien
const APR_FIA=["Catalan Opening","King's Indian Attack","Sicilian Defense: Dragon Variation","Pirc Defense","Modern Defense","King's Indian Defense","Grünfeld Defense","Benko Gambit","Queen's Indian Defense"];
const APR_G=[['w','⚪ Con blancas',''],['e4','⚫ Con negras, contra 1.e4','e4'],['d4','⚫ Con negras, contra 1.d4','d4']];
const sanLimpio=m=>m.replace(/[+#!?]/g,'');
let APRC=null;
const aprNum=(k,x)=>`${Math.floor(k/2)+1}${k%2?'…':'.'}${esc(es(x))}`;
$('sbody').addEventListener('click',aprClic);

// ================= Mis aperturas en números =================
var APF={tc:'',per:0};
// de quién es la apertura: del color que hace su última jugada
const suya=fam=>{const o=famEntry(fam);return o&&o[2].split(' ').length%2===0?'b':'w'};
STABS.splice(1,0,['ape','📖 Mis aperturas',openTab],['rel','⏱ Mi reloj',clockTab]);
$('sbody').addEventListener('change',e=>{const s=e.target.closest('[data-apf]');if(!s)return;APF[s.dataset.apf]=s.dataset.apf==='per'?+s.value:s.value;const X=$('sbody').querySelector('[data-p="x"]');if(X)X.innerHTML=openTab()});
$('sbody').addEventListener('click',e=>{const b=e.target.closest('[data-apl]');if(b)apLearn(b.dataset.apl,b.dataset.col)});

// --- 🤖 bots con personalidad y apertura favorita
var STY={'':['⚖','Equilibrado','Juega normal para su nivel'],ata:['🔥','Atacante','Busca jaques, capturas y ataques al rey'],mur:['🛡','Muralla','Juega seguro, cambia piezas y defiende'],tra:['🎣','Tramposo','Prefiere jugadas con amenazas escondidas'],cao:['🎲','Caótico','Impredecible: a veces juega cosas raras']};
var FAVS={'':['Cualquiera',''],ita:['Italiana','Italian Game'],esp:['Española','Ruy Lopez'],sic:['Siciliana','Sicilian Defense'],fra:['Francesa','French Defense'],ck:['Caro-Kann','Caro-Kann Defense'],lon:['Sistema Londres','London System'],qg:['Gambito de Dama',"Queen's Gambit"],kid:['India de Rey',"King's Indian Defense"],esc:['Escandinava','Scandinavian Defense'],ing:['Inglesa','English Opening']};
var VARS={'':['Normal','Ajedrez de siempre'],c960:['Chess960','Las piezas de atrás empiezan en orden al azar (en esta versión, sin enroque)'],koth:['Rey de la colina','Gana quien lleve su rey al centro (d4, e4, d5 o e5), o por mate'],'3check':['Tres jaques','Gana quien dé tres jaques, o por mate']};
const optSel=(id,O,cur)=>`<select id="${id}">${Object.entries(O).map(([k,v])=>`<option value="${k}"${k===cur?' selected':''}>${v[0]&&v[0].length<=2?v[0]+' '+v[1]:v[0]}</option>`).join('')}</select>`;
const kingAt=(fen,c)=>findP(parseFen(fen),c==='w'?'K':'k')[0];

// --- ajustes de juego: solo clics, confirmar jugada, auto-dama y premovimientos
var PROMO='q',PRE=null,PREQ=[],PEND=null;
$('bwrap').addEventListener('click',e=>{const b=e.target.closest('[data-bo]');if(!b)return;e.stopPropagation();const k=b.dataset.bo,P=PEND;bover('');PEND=null;if(!P)return;
  if(k==='no'){if(view){view.marks={};if(trySt)trySt.sel=null;draw()}return}
  if(k==='pr'){if(LS.get('confirmar',false)&&trySt&&trySt.game){PEND=null;P.go_(b.dataset.p);return}PROMO=b.dataset.p;try{attempt0(P.from,P.to,P.dragged)}finally{PROMO='q'}return}
  if(k==='ok'){PROMO=P.pr||'q';try{attempt0(P.from,P.to,P.dragged)}finally{PROMO='q'}}});
$('bwrap').addEventListener('pointerdown',e=>{if(e.target.closest('#bover'))return e.stopPropagation();
  // premovimientos en cola: mientras piensa el rival, eliges una o varias jugadas seguidas.
  // Clic izquierdo solo elige/suelta la pieza (nunca borra la cola); clic derecho borra toda la cola.
  if(onMira()){e.stopImmediatePropagation();return}
  if(!(game&&trySt&&trySt.game&&LS.get('premove',true)))return;const g=new Chess(game.fen);if(g.turn()===game.color&&!game.busy){if(PRE){PRE=null;drawUser()}return}
  const s=sqAt(e.clientX,e.clientY);if(!s)return;e.stopPropagation();e.preventDefault();if(e.button===2){if(PRE||PREQ.length){PRE=null;PREQ=[];draw()}return}
  const B=preBoard(),q=B[s],mine=!!q&&(q===q.toUpperCase())===(game.color==='w');
  if(PRE&&!mine){if(preTargets(PRE.from).includes(s)){PREQ.push({from:PRE.from,to:s});PRE=null;draw();play('premove')}else{PRE=null;drawUser()}return}
  if(mine){const was=!!PRE&&PRE.from===s;PRE={from:s};drawUser();preDragStart(s,e,was);return}PRE=null;drawUser()},true);
document.addEventListener('pointerdown',e=>{if(PRE&&!e.target.closest('#bwrap')){PRE=null;drawUser()}});
// premovimientos también arrastrando la pieza, igual que una jugada normal (tocar origen y destino sigue funcionando)
let PDRAG=null;
window.addEventListener('pointermove',e=>{const d=PDRAG;if(!d||!d.gh)return;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<4)return;
  if(!d.moved){d.moved=true;d.gh.style.display='';d.img.style.opacity='.35'}d.gh.style.left=e.clientX+'px';d.gh.style.top=e.clientY+'px'});
window.addEventListener('pointerup',e=>{const d=PDRAG;if(!d)return;PDRAG=null;if(d.gh)d.gh.remove();if(d.img)d.img.style.opacity='';
  if(!d.moved){if(d.was){PRE=null;drawUser()}return}
  const to=sqAt(e.clientX,e.clientY);if(!to||to===d.from||!game||!trySt||!trySt.game)return;
  // si mientras arrastrabas el rival ya jugó y te toca, la jugada va directa
  if(new Chess(game.fen).turn()===game.color&&!game.busy&&!PREQ.length){PRE=null;drawUser();attempt(d.from,to,true);return}
  const q=preBoard()[d.from],mine=!!q&&(q===q.toUpperCase())===(game.color==='w');
  if(mine&&preTargets(d.from).includes(to)){PREQ.push({from:d.from,to});PRE=null;draw();play('premove')}else{PRE=null;drawUser()}});
SETTINGS.push(()=>{const ov=LS.get('sndEv',{}),P=LS.get('sndPack','mios');const opt=(v,sel)=>SPACKS.map(([k,n])=>`<option value="${k}"${sel===k?' selected':''}>${n}</option>`).join('');
  return `<h4>🔊 Sonidos</h4><label>Paquete: <select data-s="spack">${opt(0,P)}</select></label> <label>Volumen <input type="range" min="0" max="100" step="5" value="${LS.get('vol',60)}" data-s="svol" style="vertical-align:middle;width:110px"></label>
  <p class="line">Cada sonido se puede cambiar por separado: elige otro paquete o uno de los "Sonidos sueltos" (✨ Destello, 🔔 Campanita, 🎼 Arpa…). ▶ lo prueba. 📁 carga un archivo tuyo (mp3, ogg o wav), que se guarda en este navegador.</p>
  <div class="sndg">${SEV.map(([k,n])=>`<span>${n}</span><select data-s="sev" data-ev="${k}"><option value="">Como el paquete</option><optgroup label="Paquetes">${opt(0,ov[k])}</optgroup><optgroup label="Sonidos sueltos">${Object.entries(SYNV).map(([v,x])=>`<option value="v:${v}"${ov[k]==='v:'+v?' selected':''}>${x[0]}</option>`).join('')}</optgroup><option value="mine"${ov[k]==='mine'?' selected':''}>📁 Mi sonido</option><option value="none"${ov[k]==='none'?' selected':''}>🔇 Ninguno</option></select><button type="button" class="small" data-sndp="${k}" title="Probar">▶</button><button type="button" class="small" data-sndf="${k}" title="Cargar mi propio sonido">📁</button>`).join('')}</div>
  <p class="line" style="font-size:.8em">Paquetes "propio": hechos aquí. "Jaque y Mate": los audios de la carpeta sounds. Los demás son los sonidos libres de Lichess (Enigmahack y lila, AGPLv3; Voces: EdinburghCollective, CC BY-NC-SA 4.0).</p>`});
SETCH.spack=t=>{LS.set('sndPack',t.value);play('move',true)};
SETCH.svol=t=>{LS.set('vol',+t.value);if(OUTG)OUTG.gain.value=+t.value/100;play('move',true)};
SETCH.sev=t=>{const o=LS.get('sndEv',{});if(t.value)o[t.dataset.ev]=t.value;else delete o[t.dataset.ev];LS.set('sndEv',o);
  if(t.value==='mine'&&!MINE[t.dataset.ev])pickSnd(t.dataset.ev);else play(t.dataset.ev,true)};
document.addEventListener('click',e=>{const p=e.target.closest('[data-sndp]'),f=e.target.closest('[data-sndf]');if(p)play(p.dataset.sndp,true);if(f)pickSnd(f.dataset.sndf)});
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('[data-s="svol"]')){LS.set('vol',+e.target.value);if(OUTG)OUTG.gain.value=+e.target.value/100}});
SETTINGS.push(()=>`<h4>♟ Al jugar</h4><div class="ajck">${[['soloClic','Mover solo con clics (sin arrastrar)',false],['confirmar','Confirmar cada jugada en las partidas',false],['autoDama','Coronar siempre en dama (si lo quitas, eliges la pieza)',true],['premove','Premovimientos: elige tu jugada mientras piensa el rival',true],['piensaAntes','Piensa antes de mover: con el entrenador, si vas a perder una pieza te pregunto qué puede hacer tu rival',false]].map(([k,n,d])=>`<label><input type="checkbox" data-s="bool" data-k="${k}"${LS.get(k,d)?' checked':''}> ${n}</label>`).join('')}</div>`);
SETCH.bool=t=>LS.set(t.dataset.k,t.checked);

// rueda del ratón más lenta en la explicación del entrenador: baja poco a poco y con suavidad
var RUEDA={el:null,dest:0,raf:0};
document.addEventListener('wheel',e=>{if(e.ctrlKey||!e.deltaY)return;const coach=$('coach');if(!coach||!coach.contains(e.target))return;
  const el=ruedaScroller(e.target);if(!el||!coach.contains(el))return;
  const paso=+LS.get('ruedaPaso',40);if(paso<=0)return; // -1 = velocidad normal del navegador
  const max=el.scrollHeight-el.clientHeight;if((e.deltaY<0&&el.scrollTop<=0)||(e.deltaY>0&&el.scrollTop>=max-1))return;
  e.preventDefault();
  let n=e.deltaMode===1?e.deltaY/3:e.deltaMode===2?e.deltaY*3:e.deltaY/100; // muescas de la rueda
  if(Math.abs(n)>1)n=Math.sign(n); // una muesca = un paso, aunque el ratón mande más
  if(RUEDA.el!==el||!RUEDA.raf)RUEDA.dest=el.scrollTop;RUEDA.el=el;
  RUEDA.dest=Math.max(0,Math.min(max,RUEDA.dest+n*paso));
  RUEDA.from=el.scrollTop;RUEDA.t0=performance.now();
  if(!RUEDA.raf){const go=now=>{const k=Math.min(1,(now-RUEDA.t0)/140),e2=1-(1-k)*(1-k);el.scrollTop=RUEDA.from+(RUEDA.dest-RUEDA.from)*e2;RUEDA.raf=k<1?requestAnimationFrame(go):0};RUEDA.raf=requestAnimationFrame(go)}
},{passive:false});
SETTINGS.push(()=>`<h4>🖱 Rueda del ratón</h4><label>En la explicación del entrenador: <select data-s="rueda">${[[20,'Muy lenta'],[40,'Lenta'],[70,'Media'],[-1,'Normal (la del navegador)']].map(([v,n])=>`<option value="${v}"${+LS.get('ruedaPaso',40)===v?' selected':''}>${n}</option>`).join('')}</select></label>`);
SETCH.rueda=t=>LS.set('ruedaPaso',+t.value);

// ---------- Análisis automático de partidas nuevas ----------
// Cuando aparece en la lista una partida nueva tuya, Stockfish la analiza solo, en segundo plano, y te avisa
// "tu partida está lista". Guarda las evaluaciones en el mismo caché que "Analizar partida" (an2:...), así que
// al abrirla la revisión completa sale al instante. Mientras analizas otra partida, juegas o exploras, se pausa.
// LS 'autoAn' (sí/no, por defecto sí), 'autoListas' {url:hora}, 'autoAviso' (notificación del sistema)
var AUTO={q:[],busy:false,cur:null,pct:0};
const autoOn=()=>LS.get('autoAn','si')!=='no';
const autoSleep=ms=>new Promise(r=>setTimeout(r,ms));
SETTINGS.push(()=>`<h4>⚡ Análisis automático</h4><p class="line" style="font-size:13px">Cuando termines una partida y aparezca en la lista, la analizo sola y te aviso "tu partida está lista". Al abrirla, la revisión sale al instante.</p><div class="ajck">
<label><input type="checkbox" data-s="autoan"${autoOn()?' checked':''}> Analizar solas mis partidas nuevas</label>
<label><input type="checkbox" data-s="autoaviso"${LS.get('autoAviso',false)&&typeof Notification!=='undefined'&&Notification.permission==='granted'?' checked':''}${typeof Notification==='undefined'?' disabled':''}> Avisarme también con una notificación cuando la página esté en segundo plano</label></div>`);
SETCH.autoan=t=>{LS.set('autoAn',t.checked?'si':'no');if(t.checked)autoQueue();else{AUTO.q=[];markGames()}};
SETCH.autoaviso=t=>{if(!t.checked)return LS.set('autoAviso',false);if(typeof Notification==='undefined'){t.checked=false;return}
  Notification.requestPermission().then(p=>{const ok=p==='granted';LS.set('autoAviso',ok);t.checked=ok;if(!ok)toast('El navegador no dio permiso para notificaciones. Igual verás el aviso dentro de la página.')})};
// las dos líneas de aperturas van debajo del entrenador (en el celular, encima: abajo las tapan los botones)
$('coach').after(Object.assign(document.createElement('div'),{id:'ropen'}));setInterval(()=>openE(),700);
// estilo del panel de jugadas: A Lichess (por defecto), B pestañas, C barra compacta, D dos columnas
const PEST=[['E','Como Chess.com: tablero grande y un panel a la derecha (recomendado)'],['A','Estilo Lichess: jugadas arriba, gráfico abajo'],['B','Pestañas: Jugadas / Resumen'],['C','Barra compacta: resumen y gráfico en una franja'],['D','Dos columnas: jugadas y tabla de símbolos']];
const MQE=matchMedia('(min-width:900px)');
// ventana angosta: los paneles van debajo del tablero, así que la página baja sola hasta lo que hay que llenar y vuelve al tablero al empezar
const MQA=matchMedia('(min-width:600px) and (max-width:1150px)');
{let cfg=false;new MutationObserver(()=>{const g=!!$('coach').querySelector('.gsu');if(g===cfg)return;cfg=g;if(!MQA.matches)return;
  if(g)$('coach').scrollIntoView({block:$('coach').offsetHeight>innerHeight?'start':'end'});else window.scrollTo(0,0)}).observe($('coach'),{childList:true,subtree:true})}
$('otab').addEventListener('click',()=>{const o=$('odrawer');if(MQA.matches&&MQE.matches&&o.classList.contains('pinned'))o.classList.toggle('open')});
MQE.addEventListener('change',()=>anchoE(LS.get('panelV2','E')));
setPanel(LS.get('panelV2','E'));
document.querySelector('#movc .vtabs').addEventListener('click',e=>{const b=e.target.closest('[data-vt]');if(!b)return;
  document.querySelectorAll('#movc .vtabs button').forEach(x=>x.classList.toggle('act',x===b));$('movc').classList.toggle('tabR',b.dataset.vt==='1')});
SETTINGS.push(()=>`<h4>📋 Panel de jugadas</h4><label>Forma del panel: <select data-s="pest">${PEST.map(([k,n])=>`<option value="${k}"${LS.get('panelV2','E')===k?' selected':''}>${n}</option>`).join('')}</select></label>`);
SETCH.pest=t=>setPanel(t.value);

// ---------- 📤 Compartir una partida analizada: link con la partida y su análisis dentro (sin servidor), imagen y menú de compartir ----------
const SHICO='<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" style="vertical-align:-.2em" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
const SHURL=()=>/^https?:/.test(location.protocol)&&!/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname)?location.origin+location.pathname:'https://jaqueymate.pages.dev/';
const b64u=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const ub64=s=>{const b=atob(s.replace(/-/g,'+').replace(/_/g,'/'));const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const shImg=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
const shBlob=cv=>new Promise(r=>{try{cv.toBlob(b=>r(b),'image/png')}catch(e){r(null)}});
const SHSTATE={start:'key',names:LS.get('shNames',true)};
const shFile=()=>new File([SHSTATE.blob],'partida-jaque-y-mate.png',{type:'image/png'});
window.shareOpen=shareOpen;
document.addEventListener('click',e=>{const b=e.target.closest('[data-share]');if(!b)return;e.preventDefault();const c=$('ecard');if(c)c.classList.add('hid');shareOpen()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const o=$('shov');if(o)o.remove()}});
// botones fijos: barra de pestañas (computadora) y cabecera (celular)
(function shButtons(){const mk=(id,cls)=>{const b=document.createElement('button');b.type='button';b.id=id;b.className='shbtn '+cls;b.dataset.share='1';b.innerHTML=SHICO+' Compartir';b.title='Compartir esta partida analizada';return b};
  const put=()=>{const t=$('rtabs');if(t&&!$('shtab')){t.insertBefore(mk('shtab','shtab'),t.querySelector('.rbigc'))}};put();setTimeout(put,500);setTimeout(put,2000);
  const h=document.querySelector('header h1');if(h&&!$('shhd'))h.after(mk('shhd','shhd'))})();
try{const p=localStorage.getItem('ultimaPGN');if(p&&!window.SHP&&!/^#(ap|pj?=)/.test(location.hash)){$('pgn').value=p;load(p)}}catch(e){}
if(window.SHP||/^#pj?=/.test(location.hash)){try{if(localStorage.getItem('guia')==='0')localStorage.setItem('guia','hecha')}catch(e){}document.addEventListener('DOMContentLoaded',()=>setTimeout(shImport,50))}

try{const S=liveSaved();if(S)setTimeout(()=>{if(game||trySt||$('livenote'))return;const d=document.createElement('div');d.id='livenote';d.setAttribute('role','status');
  d.innerHTML=`<span>⏯ Partida a medias vs ${esc(game0Txt(S.o))} · jugada ${Math.ceil(S.sans.length/2)||1}</span><button type="button" class="small pri" data-ln="go">Seguir partida</button><button type="button" class="small" data-ln="no">Descartar</button>`;document.body.append(d)},900)}catch(e){}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ln]');if(!b)return;const n=$('livenote');if(n)n.remove();
  if(b.dataset.ln==='go'){const S=liveSaved();if(S)restoreGame(S)}else{try{localStorage.removeItem('partidaViva')}catch(e){}LIVEREV=false;try{draw()}catch(e){}}});
// ---------- catálogo de aperturas para practicar (sin partida) y botón "Practicar aperturas ↗" (con partida) ----------
const OCAT=[['⚪ Para jugar con blancas','w',["Italian Game","Ruy Lopez","Scotch Game","Vienna Game","Queen's Pawn Game: London System","Queen's Gambit","King's Gambit","Italian Game: Evans Gambit","Danish Gambit","Bishop's Opening","Four Knights Game","Ponziani Opening","English Opening","Catalan Opening","Réti Opening","King's Indian Attack","Trompowsky Attack","Queen's Pawn Game: Colle System","Bird Opening"]],
  ['⚫ Para negras contra 1.e4','b',["Sicilian Defense","Sicilian Defense: Najdorf Variation","Sicilian Defense: Dragon Variation","French Defense","Caro-Kann Defense","Scandinavian Defense","Pirc Defense","Alekhine Defense","Russian Game","Italian Game: Two Knights Defense","Ruy Lopez: Berlin Defense","Philidor Defense","Elephant Gambit","Latvian Gambit"]],
  ['⚫ Para negras contra 1.d4','b',["Queen's Gambit Declined","Queen's Gambit Accepted","Slav Defense","Semi-Slav Defense","King's Indian Defense","Nimzo-Indian Defense","Grünfeld Defense","Dutch Defense","Benoni Defense","Benko Gambit","Queen's Indian Defense","Bogo-Indian Defense","Modern Defense","Englund Gambit"]]];
let ocQ='',ocC='w';
// aperturas favoritas (estrellita): {nombre: color con el que se practica}
const FAV=()=>LS.get('apFav',{});
const ocNorm=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’'`´]/g,"'").replace(/[-:,.()·]/g,' ');
const ocFind=n=>OPENINGS.find(o=>o[1]===n);
window.uxClearGame=function(){try{game=null;trySt=null;prac=null;view=null;an=null;meta={};hist=[];fens=[new Chess().fen()];idx=0;$('sum').innerHTML='';$('movc').classList.remove('done');drawGraph();$('amsg').textContent='Carga una partida y pulsa "Analizar partida".';list();draw();renderOpenings()}catch(e){console.error(e)}};
$('opan').addEventListener('click',e=>{
  if(e.target.closest('#opnew')){showAper();return}
  const fv=e.target.closest('[data-fav]');if(fv){const n=fv.dataset.fav,on=favToggle(n,fv.dataset.col);
    $('opan').querySelectorAll('[data-fav]').forEach(x=>{if(x.dataset.fav!==n)return;x.classList.toggle('on',on);x.textContent=on?'★':'☆';x.setAttribute('aria-pressed',on);x.title=on?'Quitar de favoritas':'Marcar como favorita'});
    const fb=$('ocfav');if(fb)fb.outerHTML=favHtml();toast(on?'⭐ Guardada en tus favoritas':'Quitada de tus favoritas');return}
  const c=e.target.closest('[data-occ]');if(c){ocC=c.dataset.occ;$('opan').querySelectorAll('[data-occ]').forEach(x=>x.classList.toggle('on',x===c));$('ocr').innerHTML=ocResults();return}
  const b=e.target.closest('[data-oc]');if(!b)return;const o=ocFind(b.dataset.n);if(!o)return;
  const path=o[2].split(' ');let t=OT;for(const u of path)t=t&&t.ch[u];if(!t)return;
  if(!$('odrawer').classList.contains('pinned'))$('odrawer').classList.remove('open');
  startPractice({named:{name:o[1],eco:o[0]},path,color:b.dataset.col,node:t,dev:-1},b.dataset.oc==='l')});
$('opan').addEventListener('input',e=>{if(e.target.id!=='ocq')return;ocQ=e.target.value;$('ocr').innerHTML=ocResults()});
// --- pantalla "Aperturas": las del catálogo con su tablero y una frase, buscador de todas y "Para ti"
const APT=[['todas','Todas'],['0','Con blancas'],['1','Contra 1.e4'],['2','Contra 1.d4'],['ti','Para ti'],['fav','Favoritas']];
let apTab='todas',apBack=null,apFen={};
const apCol=n=>{const g=OCAT.find(x=>x[2].includes(n)),o=ocFind(n);return FAV()[n]||(g?g[1]:o&&o[2].split(' ').length%2===0?'b':'w')};
const apGrid=L=>`<div class="apG">${L.map(apCard).join('')}</div>`;
$('apclose').onclick=hideAper;$('apq').oninput=()=>apPinta(true);
$('apsor').onclick=()=>{$('apq').value='';if(!/^[012]$/.test(apTab))apTab='todas';apPinta();const C=[...$('apbody').querySelectorAll('.apC')],c=C[Math.floor(Math.random()*C.length)];c.classList.add('sor');c.scrollIntoView({block:'center'});c.querySelector('.pri').focus({preventScroll:true})};
$('aper').addEventListener('click',e=>{if(e.target.id==='aper'){hideAper();return}
  const t=e.target.closest('[data-apt]');if(t){$('apq').value='';apTab=t.dataset.apt;apPinta(true);return}
  const m=e.target.closest('[data-apm]');if(m){apStart(ocFind(m.dataset.n),apCol(m.dataset.n),m.dataset.apm);return}
  const f=e.target.closest('[data-fav]');if(f){const on=favToggle(f.dataset.fav,f.dataset.col);toast(on?'⭐ Guardada en tus favoritas':'Quitada de tus favoritas');
    if(apTab==='fav'&&!$('apq').value)apPinta();else f.outerHTML=favBtn(f.dataset.fav,f.dataset.col);const fb=$('ocfav');if(fb)fb.outerHTML=favHtml();return}
  aprClic(e)});
document.addEventListener('keydown',e=>{if($('aper').classList.contains('hid'))return;
  if(e.key==='Escape'){e.stopImmediatePropagation();hideAper()}else if(e.key.startsWith('Arrow'))e.stopImmediatePropagation()},true);
window.showAper=showAper;
window.aperAprende=n=>apStart(ocFind(n),apCol(n),'l');
// Inicio: tres para probar, una de cada grupo, que cambian cada día (sin los gambitos más arriesgados)
window.aperBox=()=>{const dia=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5),G=['Con blancas','Contra 1.e4','Contra 1.d4'];
  return `<div class="apH"><div class="apHt"><div><h3>Prueba una apertura nueva</h3><p>Te la enseño jugada a jugada. Estas tres cambian cada día.</p></div><button type="button" class="pri2" data-h="aperturas">Ver todas las aperturas</button></div><div class="apHg">${OCAT.map(([,c,L],i)=>{const S=L.filter(n=>(APR_RARA[n]||1)>.2),n=S[dia*5%S.length],p=apPos(ocFind(n));
    return `<button type="button" data-h="apl" data-n="${esc(n)}">${miniBoard(p.fen,p.last,c)}<span><small>${G[i]}</small><b>${esc(tiAp(n))}</b><i>Aprender</i></span></button>`}).join('')}</div></div>`};
try{renderOpenings()}catch(e){}
if(/^#ap=/.test(location.hash)){const [m,c,...n]=location.hash.slice(4).split('.');const o=ocFind(decodeURIComponent(n.join('.')));try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(o){const path=o[2].split(' ');let t=OT;for(const u of path)t=t&&t.ch[u];if(t)setTimeout(()=>{try{window.uxExit&&window.uxExit()}catch(e){}startPractice({named:{name:o[1],eco:o[0]},path,color:c==='b'?'b':'w',node:t,dev:-1},m==='l')},400)}}
// con una partida abierta: aprender/probar una apertura siempre se abre en otra pestaña, con el tablero limpio
$('opan').addEventListener('click',e=>{const b=e.target.closest('#olearn,#opractice,[data-rp="learn"],[data-rp="test"]');if(!b)return;
  const S=OSRC();if(!(S.h.length>0&&!ocTrain()))return;let spec=null;
  if(b.id==='olearn'||b.id==='opractice'){const d=(OL&&OL.d)||detectOpening(S);if(!d||!d.named)return;spec={n:d.named.name,line:openingLine(d).map(x=>x.u),c:S.my||'w',m:b.id==='olearn'?'l':'t'}}
  else{const l=(REP()[b.dataset.c]||[])[+b.dataset.i];if(!l)return;spec={n:l.name,line:l.line,c:b.dataset.c,m:b.dataset.rp==='learn'?'l':'t'}}
  e.preventDefault();e.stopImmediatePropagation();window.open(location.pathname+location.search+'#apx='+encodeURIComponent(JSON.stringify(spec)),'_blank')},true);
if(/^#apx=/.test(location.hash)){let sp=null;try{sp=JSON.parse(decodeURIComponent(location.hash.slice(5)))}catch(e){}try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(sp&&sp.n&&Array.isArray(sp.line))setTimeout(()=>{try{window.uxExit&&window.uxExit()}catch(e){}startPractice({named:{name:sp.n},line:sp.line,color:sp.c==='b'?'b':'w'},sp.m==='l')},400)}
if(location.hash==='#aperturas'){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}setTimeout(()=>showAper(),300)}
// t: e = recoger estrellas · j = hacer una jugada · q = responder
const EJT={
  torre:{t:'e',n:'La torre',d:'Va recta: por filas y columnas, todo lo lejos que quiera.'},
  alfil:{t:'e',n:'El alfil',d:'Va en diagonal y nunca cambia de color de casilla.'},
  dama:{t:'e',n:'La dama',d:'Junta torre y alfil: recta o en diagonal.'},
  rey:{t:'e',n:'El rey',d:'Un paso en cualquier dirección. Es lento: planea el camino.'},
  caballo:{t:'e',n:'El caballo',d:'Salta en L: dos casillas rectas y una al lado.'},
  peon:{t:'e',n:'El peón',d:'Avanza recto, pero come en diagonal.'},
  suelta:{t:'j',n:'Come lo que está suelto',d:'Encuentra la pieza del rival que puedes comerte gratis.',q:'El rival dejó <b>una pieza que puedes ganar gratis</b>. ¿Cuál es? Cómetela.',i:'Mira cada pieza rival que puedas comer y pregúntate: «si me la como, ¿me lo pueden devolver?»'},
  segura:{t:'q',n:'¿Es segura esta jugada?',d:'Antes de mover: ¿el rival podrá comerte algo?',i:'Imagina la jugada ya hecha y revisa todo lo que el rival podría comerse.'},
  salva:{t:'j',n:'Salva tu pieza',d:'Te atacan una pieza: muévela, protégela o tapa.',q:'El rival <b>amenaza ganarte una pieza</b>. Encuentra cuál y sálvala.',i:'Tienes tres maneras: llevarla a una casilla segura, protegerla con otra pieza o tapar el ataque.'},
  cuenta:{t:'q',n:'¿Te conviene comer?',d:'Cuenta el cambio completo antes de capturar.',i:'Peón 1, caballo 3, alfil 3, torre 5, dama 9. Suma lo que te comes y resta lo que te comen.'},
  valor:{t:'j',n:'Come lo que más vale',d:'Puedes comer varias cosas: elige la mejor.',q:'Puedes comer <b>más de una cosa</b>. Elige la captura con la que más ganas.',i:'Peón 1, caballo 3, alfil 3, torre 5, dama 9.'},
  salir:{t:'j',n:'Sal del jaque',d:'Mueve el rey, tapa o cómete la pieza que ataca.',q:'<b>Estás en jaque.</b> Encuentra la mejor manera de salir.',i:'Hay tres maneras: comerte la pieza que da jaque, ponerte en medio o mover el rey. Mira las tres antes de elegir.'},
  fin:{t:'q',n:'¿Mate, jaque o ahogado?',d:'Aprende a distinguirlos para no regalar un empate.',i:'Mate: está en jaque y no tiene salida. Ahogado: NO está en jaque, pero no puede mover nada. Es empate.'},
  mate1:{t:'j',n:'Mate en 1',d:'Encuentra el jaque que ya es mate.',q:'<b>Tienes jaque mate en una jugada.</b> ¿Cuál es?',i:'Prueba en tu cabeza cada jaque: ¿el rey puede escapar, tapar o comerse la pieza?'},
  para:{t:'j',n:'Para el mate',d:'El rival te va a dar mate: evítalo.',q:'<b>El rival amenaza darte mate en la próxima jugada.</b> Encuentra la amenaza y evítala.',i:'Pregúntate: «si yo no hiciera nada, ¿qué jaque me daría?»'},
  enroque:{t:'q',n:'¿Puedes enrocar?',d:'Las condiciones del enroque, una por una.',i:'El rey no puede estar en jaque, ni pasar por una casilla atacada, ni acabar en ella. Y no puede haber nada en medio.'},
  paso:{t:'j',n:'Comer al paso',d:'La captura especial de los peones.',i:'Solo vale justo después de que el peón rival avance dos casillas y quede al lado del tuyo.'},
  corona:{t:'j',n:'Corona tu peón',d:'Llega a la última fila y consigue una dama.',q:'Tu peón está a un paso de <b>convertirse en dama</b>. Corónalo.',i:'Un peón que llega a la última fila se cambia por la pieza que quieras: casi siempre, una dama.'},
  sacar:{t:'j',n:'Saca una pieza nueva',d:'En la apertura: caballos, alfiles y enroque.',q:'Es el comienzo de la partida. <b>Saca un caballo o un alfil que siga en su casilla de inicio, o enroca</b>, sin perder nada.',i:'Cada pieza que sale es una más que ayuda. Mueve una que todavía no haya salido.'}};
// --- "¿Y ahora qué hago?": qué hacer cuando termina la apertura y no hay nada que ganar ya mismo. Primero tocas en el tablero
// lo que hay que ver (la peor pieza, la columna, el punto débil…) y luego haces la jugada. Todas son la mejor jugada según Stockfish.
//   [fen, jugadas que valen, casilla o columna que hay que tocar] · cambio [fen, jugada, motivo] · mezcla [fen, jugadas que valen, idea:casilla]
const PLX={"peor":[["r6r/ppk2b1p/2pbn1p1/4p1P1/4B2R/2PPB1P1/PP3P2/RN2K3 w Q -","b1d2","b1"],["2rq3r/ppk1p1bp/2np1np1/8/4P3/1Q1P1N2/P2B1PPP/RN2K2R w KQ -","b1c3","b1"],["r1b1k2r/p2p1ppp/1p2p3/4P3/1nBP1n2/N4N2/PP3PPP/R4RK1 b kq -","c8b7","c8"],["r2r2k1/1p1bnppp/1p2p3/nNb1P3/P1pN1P2/2P3P1/1P2K1BP/R1B4R w - -","c1e3","c1"],["r2q1rk1/pp2npbp/2n1p1p1/3pP3/3P1P2/5N1P/PP2B1P1/R1BQ1RK1 b - -","e7f5","e7"],["r2qk1nr/pp1np1bp/6p1/3p1p2/3P4/1P3N2/PBP2PPP/RN1Q1RK1 b kq -","g8f6","g8"],["r1bq1rk1/p2p2pp/1ppP1n2/4np2/8/2P1P1P1/P3NPBP/R1BQ1RK1 b - -","c8a6","c8"],["2kr1b1r/1ppq1p2/p1n1bn1p/P3p1p1/4P3/2P3BP/1PQN1PP1/R3KBNR w KQ -","g1f3","g1"]],"columna":[["6k1/pp2r2p/2p3p1/3p4/3PbPP1/1PN5/P4KP1/2R5 w - -","c1e1","e"],["2rr2k1/6pp/8/p2p1p2/2pP4/4P2P/P2RKPP1/2R5 w - -","d2b2 c1b1","b"],["7r/4nk1p/p1nR1pp1/1pB1p3/4P1PN/P1P5/5P1P/6K1 b - -","h8d8","d"],["2k4r/1pp3pp/p1p1bp2/8/4P3/1P6/P1r1NPPP/R3R1K1 b - -","h8d8","d"],["r1b1r1k1/4qppp/1n6/p2p4/Pp6/1B1P2NP/1PPQ1PK1/R4R2 w - -","a1e1 f1e1","e"],["2k4r/1pp5/pnnrq2p/4Npp1/8/P2P3P/1PP1QPP1/R1B1R1K1 b - -","h8e8","e"],["r4n1k/ppq3pp/2p2pn1/2Pp4/3P2P1/4rN1P/PP1N2P1/R2Q1RK1 w - -","f1e1","e"],["r2q1rk1/ppp2ppp/2nb1n2/8/2BP1Pb1/2N1BN2/PP4PP/R2Q1RK1 b - -","f8e8","e"]],"fuerte":[["4r1k1/5ppp/8/1pbp4/8/1PP2N1P/3B1nP1/R4K2 b - -","f2e4","e4"],["k5rr/pp2qp2/2b5/7p/4PQ2/2N5/P4PPP/3R1RK1 w - -","c3d5","d5"],["2r4r/2pk4/2Rnpp1p/pp6/3PP3/P2K1NP1/5PP1/2R5 b - -","d6c4","c4"],["2r1r1k1/p1q2p1p/6p1/2nR4/1Q1Np3/2P1P2P/P4PP1/R5K1 b - -","c5d3","d3"],["r4rk1/pp2bppp/2n1qn2/1BPp4/Q2P4/4BN2/PP4PP/4RRK1 b - -","f6e4","e4"],["r4k1r/ppqnn1p1/2p2p2/2P2b2/1P1PN2p/1Q2P2P/P2N1PP1/R4RK1 w - -","e4d6","d6"],["r3k2r/p4p1p/bqpbp1p1/3nN3/3p1PQ1/1P1P4/PBPN2PP/R4RK1 w kq -","e5c4 d2c4","c4"],["r6r/1pkbbp2/1q3p2/n1p1pP2/p1PpP1NP/P2P4/KPBB2P1/1R2Q2R b - -","a5b3","b3"]],"debil":[["r4rk1/1b6/p1p3p1/3p2p1/3P4/2N4P/PPP5/R4RK1 b - -","b7c8","h3"],["r5k1/pp4pp/8/2r5/4pn2/2P5/PP3PPP/RN3RK1 w - -","b1d2","e4"],["6k1/5pp1/2np2bp/1rp1p3/4P1P1/3PP2P/3N2B1/2R3K1 w - -","d2c4","d6"],["r1rb2k1/p4pp1/Q3p1qp/PP1pP3/5P2/2P5/6PP/RN3RK1 b - -","g6d3","c3"],["r2qkb1r/p2b1ppp/4p2n/2ppP3/3P1P2/5N2/PP4PP/RNBQ1RK1 b kq -","h6f5","d4"],["r4rk1/p3bppp/b1p1p3/2ppP3/3P3q/2P1P1N1/PP1N1RPP/R2Q2K1 b - -","h4h6 h4g5","e3"],["1r3rk1/p1qnbppp/2bpp3/2p4n/2P5/P1NP1NP1/2QBPPBP/1R3RK1 w - -","c3b5","a7"],["r1b1nrk1/pp1nbpp1/3p3p/q1pPp2P/2P1P2N/2N2P2/PP2B1P1/R1BQK2R w KQ -","h4f5","d6"]],"palanca":[["2R5/1p1r2pk/p2q3p/3p1p2/PP2p3/2Q1P2P/5PP1/6K1 b - -","d5d4"],["8/rbb2k1p/1p4p1/4p2n/1PPp2N1/1P1B2PP/5P2/1RN3K1 w - -","c4c5"],["1r3rk1/2q2p1p/1n2p1p1/8/2p5/P3P1P1/1PQ2PP1/1RR1N1K1 w - -","b2b3"],["r3k2r/pbp2pb1/1p3q1p/3np1p1/6P1/P2PBN1P/1PPQBP2/2KR3R w kq -","d3d4"],["rn3rk1/p1pq1ppp/1p2pn2/1P1p4/P4Q2/3P2P1/1P2PPBP/R3K1NR b KQ -","a7a6"],["r1bq1rk1/2bp1ppp/p1p1pn2/8/1P2P3/P1NQBP2/2P1B1PP/R3K2R b KQ -","d7d5 a6a5"],["r3r1k1/pbq1bppp/1pp1p1n1/8/1PPPN3/P4NP1/2Q1BPP1/3RR1K1 b - -","c6c5 a7a5"],["rnbqk1nr/4bpp1/p2p3p/1p1Pp3/1Pp1P3/P1N2N1P/2P2PP1/R1BQKB1R w KQkq -","a3a4"]],"cambio":[["6k1/R4r2/3q2r1/1P1p4/2pP1p1Q/2P3P1/4PP1P/R5K1 w - -","a7f7","gana"],["rnb2rk1/5p1p/pb1p1p2/3Pp3/4P3/1NP2P2/1P4PP/2KR1BNR b - -","b6g1","activa"],["r1b2rk1/pp1p1pp1/2n1pn1p/q7/2P4B/P1Q1PN2/1P3PPP/R3KB1R w KQ -","h4f6","pasiva"],["r1b2rk1/p4p1p/1p2p1p1/2p4P/2Bq2Q1/3P2R1/P5P1/5R1K b - -","d4g4","gana"],["2rqk2r/1p2pp2/p2p1bp1/8/2nNPP2/2NQB2b/PPP5/2KR3R b k -","c4e3","activa"],["r1bq1rk1/1p2bppp/p1p5/3p4/1n1P1B2/3B1N1P/PPPQ1PP1/1K1RR3 b - -","b4d3","pasiva"],["r1b2rk1/pp3pbp/3p2p1/1B1P4/N2q1P2/3Q4/PP4PP/5R1K b - -","d4d3","gana"],["1r1q1rk1/1bp2pp1/n3p2p/p3N3/3Pp3/P3Q3/R3BPPP/2B2RK1 w - -","e2a6","activa"]],"mezcla":[["3r1r1k/ppp2ppp/2n1bq2/2b1p3/4P2P/2P3Q1/PP1NBPP1/R3K1NR w KQ -","g1f3","peor:g1"],["2bqk2r/rp5p/3p1p2/p2Pnnp1/8/2P2NP1/P1QB1PBP/R4RK1 w k -","f3d4","fuerte:d4"],["2kr3r/p2p2pp/bpp2p2/8/3nPN2/P1N5/1PP3PP/2K1R2R b - -","d8e8 h8e8","debil:e4"],["r4rk1/pppq1ppp/1bn1b3/3p2N1/1P6/P5P1/1B1PPPBP/R2Q1RK1 b - -","e6g4 e6f5","peor:e6"],["2r2rk1/pp2nppb/1qn1p2p/3pP2P/3P2PR/P1B2N2/1P2BP2/2RQK3 w - -","g4g5","palanca:"],["r2q1rk1/1p3p2/p3b2p/2p1p1p1/1b2P3/1PN3P1/1PP1N1PP/R2Q1R1K w - -","c3d5","fuerte:d5"],["r4r1k/1b3ppp/p2bp3/1p2n3/1P1B4/P1N4P/5PP1/1BR2RK1 b - -","e5c4","debil:a3"],["r5k1/pp3pp1/2p1rn1p/2P5/1P1q4/P2p1BPP/3P1PK1/R2Q3R w - -","h1e1","columna:e"],["r1br2k1/p1q2pp1/1ppbpn1p/8/2PP4/3BBN1P/PPQ2PP1/3R1RK1 b - -","c6c5","palanca:"],["r4rk1/1n4pp/p2p4/1p2qP2/2pN2P1/2P2K1P/PPQ5/R4R2 w - -","a1e1 f1e1","columna:e"]]};
// un ejemplo resuelto por lección, que sale al empezarla
const PLE={"peor":["r1b1k2r/pp2nppp/1qn1p3/3pP3/3P4/P4N2/1P1Q1PPP/RN2KB1R w KQkq -","b1c3","b1"],"columna":["1k3r2/ppq2p2/2p1p1p1/4P2p/5P1P/P3Q3/1PP3P1/1K1R4 b - -","f8d8","d"],"fuerte":["r5k1/1q3pp1/pn2pb1p/3p4/1P3P2/PN1QB2P/2R3P1/6K1 b - -","b6c4","c4"],"debil":["1r3rk1/5ppp/B1p5/P2p4/6Q1/2n1P2P/3q1PP1/R4RK1 w - -","g4d7","c6"],"palanca":["2r3k1/pb6/q3p1pp/1p3p1n/3PP3/1P3Q2/PB1N1PPP/R5K1 w - -","d4d5",""],"cambio":["3r2k1/1bprbppp/1p2p3/p3P3/4P3/1PBn2P1/PN3PBP/3R1RK1 w - -","b2d3","pasiva"],"mezcla":["3r1r1k/ppp2ppp/2n1bq2/2b1p3/4P2P/2P3Q1/PP1NBPP1/R3K1NR w KQ -","g1f3","peor:g1"]};
PLX.romper=[["r1bq1rk1/3nbppp/p1p2n2/1p1p4/3P4/2NBPN1P/PP3PP1/R1BQ1RK1 w - -","e3e4",1,"d5e4 c3e4"],["r2qk1nr/1p2bpp1/p1n1p2p/3p1b2/3P1B2/2N2N2/PPPQ1PPP/1K2RB1R b kq -","e6e5",0,"a8c8"],["r1b2rk1/pp1nqpbp/2p1pnp1/2Pp4/3P4/2NBPN1P/PP3PP1/R1BQR1K1 b - -","e6e5",1,"e3e4 e5d4"],["rn1q1rk1/1p3ppp/p2bpn2/3p2B1/3P4/P1N2B1P/1PP2PP1/R2Q1RK1 b - -","e6e5",0,"h7h6"],["r1bq1rk1/1p1n1pbp/p1p1pnp1/3pN3/3P1P2/2PBP3/PP1NQ1PP/R1B2RK1 b - -","c6c5",1,"a2a4 d8c7"],["r1b2rk1/pp1nbppp/1qn1p3/2ppP3/3P1P2/2P2N2/PP2B1PP/RNBQ1R1K b - -","f7f6",1,"e2d3 f6f5"],["r1bq1rk1/pp2bpp1/2n2n1p/2p1p3/2B1P3/P1NP1N2/2P2PPP/R1BQ1RK1 w - -","d3d4",0,"c3d5"],["r4rk1/1ppq1ppp/p1n1bn2/3p4/3P4/3BP1NP/PP1Q1PP1/R3K1NR w KQ -","e3e4",0,"g1f3"],["r1bqr1k1/pp2bppp/2n2n2/2pp4/8/P1NP1N1P/1PP1BPP1/R1BQ1RK1 w - -","d3d4",1,"f6e4 d4c5"],["r2q1rk1/1p1nbppp/p1pp1n2/4p1B1/PPB1P3/2NP1Q2/2P2PPP/R4RK1 w - -","d3d4",0,"g5d2"]];PLE.romper=["r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w KQkq -","d2d4",1];
Object.assign(EJX,PLX);
const PLT={
  peor:{t:'j',n:'Mejora tu peor pieza',d:'Busca la pieza que menos hace y llévala a un sitio mejor.',
    q:'No hay nada que ganar ya mismo. <b>¿Cuál de tus caballos y alfiles trabaja menos? Tócalo.</b>',i:'Cuenta a cuántas casillas llega cada uno. El que llega a menos es tu peor pieza.',
    q2:'<b>¿A dónde lo llevas para que trabaje más?</b>'},
  columna:{t:'j',n:'La torre a la columna abierta',d:'Una columna sin peones es una autopista para tu torre.',
    q:'<b>¿Qué columna no tiene ningún peón, ni tuyo ni del rival? Toca cualquiera de sus casillas.</b>',i:'Una torre detrás de sus propios peones no ve nada. En una columna sin peones llega hasta el otro lado.',
    q2:'<b>Ahora pon una torre ahí.</b>'},
  fuerte:{t:'j',n:'Una casilla fuerte para el caballo',d:'Un sitio cerca del rival de donde ningún peón lo puede echar.',
    q:'Tu caballo puede llegar en una jugada a una <b>casilla fuerte</b>. <b>¿Cuál es? Tócala.</b>',i:'Tiene que cumplir dos cosas: la cuida un peón tuyo, y ningún peón del rival puede llegar a atacarla.',
    q2:'<b>Lleva tu caballo ahí.</b>'},
  debil:{t:'j',n:'Ataca su punto débil',d:'¿Por dónde ataco? Por el peón que ningún otro peón cuida.',
    q:'<b>¿Qué peón del rival no puede ser cuidado por otro peón? Tócalo.</b>',i:'Un peón se cuida con otro peón de la columna de al lado que esté detrás de él. Si no hay ninguno, tienen que cuidarlo las piezas.',
    q2:'<b>Ahora atácalo con una pieza más.</b>'},
  palanca:{t:'j',n:'La ruptura: abre el juego con un peón',d:'Si todo está cerrado, choca un peón contra los suyos.',
    q:'Tus torres necesitan un camino. <b>¿Qué peón avanzas para que choque con uno del rival?</b>',i:'Eso es una <b>ruptura</b>: tu peón avanza hasta donde puede comerse a uno rival. Si se cambian, se abre una columna.'},
  romper:{t:'q',n:'¿Rompo ya o todavía no?',d:'La ruptura abre el juego. Aprende a ver cuándo está lista.',
    i:'Imagina el peón ya avanzado. ¿Quién puede comérselo? ¿Puedes recuperar? ¿Dejaste algo sin cuidar?'},
  cambio:{t:'q',n:'¿Cambio piezas o no?',d:'Cuándo te conviene cambiar una pieza por otra igual.',
    i:'Las dos piezas valen lo mismo. Mira quién va ganando y, si van iguales, a cuántas casillas llega cada pieza.'},
  mezcla:{t:'j',n:'Ahora tú: ¿qué harías?',d:'Sin decirte la idea: elige tú el plan.',
    q:'No hay nada que ganar ya mismo. <b>¿Qué jugada harías?</b>',i:'Pregúntate en orden: ¿tengo una pieza que casi no trabaja?, ¿hay una columna sin peones?, ¿una casilla fuerte?, ¿un peón rival débil?, ¿un peón mío que pueda chocar?'}};
Object.assign(EJT,PLT);
const PLK=Object.keys(PLT),PLSEC='¿Y ahora qué hago?';
const plMio=(b,s,W)=>{const p=mtEn(b,s);return !!p&&(p===p.toUpperCase())===W};
// casillas a las que llega una pieza (sin contar las que ocupan las suyas)
const plLlega=(b,s)=>{const W=mtEn(b,s)===mtEn(b,s).toUpperCase();return [...attackSet(b,W,null,s)].filter(q=>!plMio(b,q,W))};
const plN=n=>`<b>${n} casilla${n===1?'':'s'}</b>`;
const plCol=f=>[1,2,3,4,5,6,7,8].map(r=>f+r);
const plPeones=(b,W)=>findP(b,W?'P':'p');
// lo mismo visto desde un bando: fila 0 = la suya de salida
const plFila=(s,W)=>W?+s[1]-1:8-s[1];
const plVec=(a,b)=>Math.abs(a.charCodeAt(0)-b.charCodeAt(0));
const plMenores=(b,W)=>[...findP(b,W?'N':'n'),...findP(b,W?'B':'b')];
const plTu=(b,s)=>'tu '+mtNom(b,s),plSu=(b,s)=>'su '+mtNom(b,s),plMay=t=>t.replace(/^(<b>)?([a-zñáéíóú])/,(m,a,c)=>(a||'')+c.toUpperCase());
// peones de W que cuidan una casilla y peones rivales que podrían llegar a atacarla
const plCuida=(b,s,W)=>mtAtac(b,W,s).filter(q=>mtEn(b,q).toLowerCase()==='p');
const plEcha=(b,s,W)=>plPeones(b,!W).filter(p=>plVec(p,s)===1&&plFila(p,W)>plFila(s,W));
// peones que pueden cuidar a otro peón de su bando
const plApoyo=(b,s,W)=>plPeones(b,W).filter(p=>plVec(p,s)===1&&plFila(p,W)<=plFila(s,W));
// peones rivales con los que choca un peón
const plChoca=(b,s,W)=>[...attackSet(b,W,null,s)].filter(q=>(mtEn(b,q)||'').toLowerCase()==='p'&&!plMio(b,q,W));
const plToque=(k,x)=>k==='columna'?plCol(x[2]):x[2]?[x[2]]:null;
const plIdea=x=>x[2].split(':');
const plSi=por=>por==='gana'||por==='pasiva';
// --- La ruptura en una posición cualquiera: avance de peón que choca con uno rival y abre el tablero
const plAtq=(b,s,W,t)=>mtAtac(b,W,s).map(q=>[q,mtEn(b,q).toLowerCase()]).filter(x=>!t||x[1]===t).map(x=>x[0]);
const plRompen=(fen,me)=>legalFor(fen,me).filter(m=>m.piece==='p'&&!m.captured&&!m.promotion&&'bcdefg'.includes(m.to[0])).filter(m=>{const g=new Chess(fen);if(g.turn()!==me){const f=fen.split(' ');f[1]=me;f[3]='-';if(!g.load(f.join(' ')))return false}return !!g.move({from:m.from,to:m.to})&&plChoca(parseFen(g.fen()),m.to,me==='w').length}).map(mtUci);
const plSvgR=R=>arrow(R.u,'#5b9e3a')+R.ch.map(s=>ring(s,'#d0473c',.43)).join('')+R.abre.concat(R.mia).map(k=>plCol(k).map(s=>shade(s,'#2f9e4f',.18)).join('')).join('');
const NVK=Object.keys(NVX);
// al terminar de practicar una apertura: su plan, si lo tiene, o la lista de lecciones
const NVA=[['Italian Game','ita'],['Colle','col'],["Queen's Gambit Declined",'gam'],["Queen's Gambit",'gam'],['French Defense','fra'],['Sicilian Defense','sic'],["King's Indian Defense",'ind'],['Caro-Kann','car']];
const nvBoton=()=>{const n=prac&&prac.name||'',c=prac&&prac.myC,x=/Evans|Accepted/.test(n)?null:NVA.find(([a,k])=>n.includes(a)&&NVX[k].c===c);return x?`<button data-c="ejir" data-id="p:${x[1]}" title="${NVX[x[1]].d}">¿Y ahora qué hago?</button>`:'<button data-c="ejplan" title="Lecciones: qué hacer cuando termina la apertura">¿Y ahora qué hago?</button>'};
let NV=null;
const nvSvg=t=>(t||'').split(' ').filter(Boolean).map(x=>{const [k,v]=x.split(':');return k==='g'?arrow(v,'#5b9e3a'):k==='x'?arrow(v,'#d0473c'):k==='r'?ring(v,'#d0473c',.43):k==='b'?ring(v,'#2d7fd0',.43):k==='c'?plCol(v).map(s=>shade(s,'#2f9e4f',.3)).join(''):shade(v,'#2f9e4f',.45)}).join('');
const nvBase=P=>{const g=new Chess();for(const s of P.L.split(' '))g.move(s);return g.fen()};
const nvSay=(t,b)=>puzSay(`<b>${NVX[NV.k].n}</b>${NV.i>=0?` · jugada ${NV.i+1} de ${NVX[NV.k].p.length}`:''}<br>${t}`,(b||'')+EJB);
Object.assign(TRAIN_C,{nvsig:()=>{if(!NV)return;const n=NVX[NV.k].ver.length;if(NV.v<n-1)nvVer(NV.v+1);else{NV.i=0;nvTurno()}},nvant:()=>NV&&NV.v&&nvVer(NV.v-1),nvpista:nvPista,nvresp:nvResp,nvfin:nvFin,nvrep:()=>NV&&nvStart(NV.k),nvjugar:nvJugar});

const EJSEC=[['Cómo se mueven',['e:torre','e:alfil','e:dama','e:rey','e:caballo','e:peon']],['Cuidar y ganar piezas',['e:suelta','e:segura','e:salva','e:cuenta','e:valor']],
  ['Jaque y mate',['e:salir','e:fin','e:mate1','e:para']],['Reglas especiales',['e:enroque','e:paso','e:corona']],['Empezar la partida',['e:sacar']],[PLSEC,[...NVK.map(k=>'p:'+k),...PLK.map(k=>'e:'+k)]],
  ['Tácticas',TACT.flatMap(([,L])=>L.map(x=>'t:'+x[0]))],['Preparar el mate',MATES.map(l=>'m:'+l.k)],['Finales',LESSONS.map(l=>'f:'+l.id)]];
// tipo de error que se repite -> ejercicio que lo trabaja
const EJK={missWin:'e:suelta',hang:'e:segura',capture:'e:segura',matLoss:'e:salva',badTrade:'e:cuenta',mateMiss:'e:mate1',mateAllow:'e:para',backRank:'e:para',dev:'e:sacar',queen:'e:sacar',king:'e:enroque',slow:'e:peor',passive:'e:peor',
  fork:'t:fork',pin:'t:pin',skewer:'t:skewer',disc:'t:discoveredAttack'};
document.addEventListener('click',e=>{const b=e.target.closest('[data-ej]');if(b&&!b.closest('#ejer'))window.open(location.pathname+location.search+'#ej='+b.dataset.ej,'_blank')});
// nombre, frase, posición y avance de cada tarjeta
let ejMini={};
let ejTab='',ejBack=null;
window.showEjer=showEjer;$('ejclose').onclick=hideEjer;
$('ejer').addEventListener('click',e=>{if(e.target.id==='ejer'){hideEjer();return}
  const t=e.target.closest('[data-ejt]');if(t){ejTab=t.dataset.ejt;ejPinta(true);return}
  const a=e.target.closest('[data-eja]');if(a)ejAbre(a.dataset.eja)});
document.addEventListener('keydown',e=>{if($('ejer').classList.contains('hid'))return;
  if(e.key==='Escape'){e.stopImmediatePropagation();hideEjer()}else if(e.key.startsWith('Arrow'))e.stopImmediatePropagation()},true);

// --- hacer un ejercicio
let EJ=null;
const ejHead=()=>`<b>${EJT[EJ.k].n}</b>${ENT?'':` · ${EJ.i+1} de ${EJX[EJ.k].length}`}<br>`;
const EJB='<button data-c="ejlista">Ejercicios</button>';
const ejSay=(t,b)=>puzSay(ejHead()+t,(b||'')+EJB);
const ejTu=t=>`${'qr'.includes(t)?'la':'lo'}`;
// la amenaza de mate del rival si tú no hicieras nada
const ejMate=(fen,op)=>legalFor(fen,op).find(m=>m.san.includes('#'));
const ejCae=fen=>new Chess(fen).moves({verbose:true}).filter(m=>m.captured).map(m=>[seeGain(fen,m),m]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]);
Object.assign(TRAIN_C,{ejya:()=>EJ&&ejPone(),ejplan:()=>showEjer(PLSEC),ejejem:()=>EJ&&PLE[EJ.k]&&plEjemplo(EJ.k),ejlista:()=>showEjer(),ejpista:ejPista,ejpista2:()=>{ejVuelve();ejPista()},ejvuelve:ejVuelve,ejsig:()=>{if(EJ&&EJ.cola.length){EJ.resp=false;ejPone()}},ejotra:()=>EJ&&ejPone(),ejrep:()=>EJ&&ejStart(EJ.k)});
$('coach').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c==='ejr')ejResp(b.dataset.v);else if(b.dataset.c==='ejir')ejAbre(b.dataset.id)});
// --- Entrenamiento de 10 minutos: una sesión corta armada con los errores que más repites.
// Son 10 pasos: un ejercicio de tu error, puzzles de tus partidas, puzzles nuevos del mismo tema y un mate para terminar.
// Usa las mismas pantallas de siempre: puzSay les pone la cabecera (entCab) y cambia los botones (entBot), y cada una avisa con entRes al resolverse
const ENT_N=10,ENT_S=600,ENTB={e:'Ejercicio',p:'De tus partidas',l:'Puzzle nuevo',m:'Para terminar, un mate'};
// botones que se quedan durante un paso; los que llevan a otra pantalla se quitan
const ENTOK=new Set(['ejya','ejejem','ejpista','ejpista2','ejvuelve','ejr','zplayed','zhint','zsol','lphint','lpsol','mtpista','mtfin','mtver','mtresp']);
var ENT=null; // {d, F: tipos de error, L: pasos [{t,k,i,id,r}], i, s: segundos, rep, nuevo, fin}
let entUlt=[],entAct=0;
const entGuarda=()=>{if(ENT&&!ENT.rep)LS.set('entrenoHoy',{d:ENT.d,F:ENT.F,L:ENT.L,i:ENT.i,s:ENT.s})};
const entHoy=()=>{const E=LS.get('entrenoHoy',null);return E&&E.d===today()&&Array.isArray(E.L)&&E.L.some(x=>x.r==null)?E:null};
const entTema=k=>{const g=Object.keys(GRUPOS).find(g=>GRUPOS[g].k.includes(k));return g?GRUPOS[g].lp:[]}; // ese paso ya no existe (borraste el puzzle, por ejemplo)
LPH.ent={say(t,b){puzSay(t,b||lpBtns())},
  ok(st){const L=st.lp,bien=!L.fail&&!L.hint;if(!L.fail)lpResult(st,!L.hint);if(bien&&!(ENT&&ENT.rep))dg('puz');entRes(bien);trySt=null;view.trying=false;draw();
    this.say(`${CO().s.ok} ${bien?'¡A la primera!':'Lo lograste, aunque con ayuda.'}${lpPorque(L.p)}`)}};
const entVeces=k=>{const n=myKinds()[k]||0;return `te pasó ${plur(n,'vez','veces')}`};
const entNom=x=>x.t==='e'?EJT[x.k].n:x.t==='m'?`Mate: ${MATES.find(l=>l.k===x.k).n}`:x.t==='l'?LPT[x.k]?`Puzzles: ${LPT[x.k][0].toLowerCase()}`:'Puzzles nuevos':'Errores de tus partidas';
Object.assign(TRAIN_C,{entreno:entAbre,entsig:entSig,entrep:()=>{if(!entUlt.length)return;ENT={d:today(),F:[],L:entUlt.map(x=>({...x})),i:0,s:0,rep:true};entPaso()}});
// el reloj solo corre mientras entrenas: se para si cambias de pestaña, vas a Inicio o llevas más de minuto y medio sin tocar nada
for(const e of ['pointerdown','pointermove','keydown'])document.addEventListener(e,()=>{entAct=Date.now()},{passive:true,capture:true});
setInterval(()=>{if(!ENT||document.hidden||document.body.classList.contains('home-on')||Date.now()-entAct>9e4||!$('coach').querySelector('.enth'))return;ENT.s++;if(ENT.s%10===0)entGuarda()},1000);
window.entAbre=entAbre;window.entFuera=entFuera;
window.entFalta=()=>{const E=entHoy();return E?`${E.L.filter(x=>x.r!=null).length} de ${E.L.length}`:''};
// tarjeta de Inicio
window.entBox=()=>{const E=entHoy(),F=E?E.F:entFoco(),k=F[0],u=LS.get('entrenos',[]).filter(x=>x.d===today()).pop(),h=E?E.L.filter(x=>x.r!=null).length:0;
  const t=h?`Vas ${h} de ${E.L.length}. Sigues justo donde lo dejaste.`:u&&!E?`Hoy resolviste ${u.ok} de ${u.n} a la primera. Si quieres más, te armo otro.`
    :k?`Hoy trabajamos un error que repites: <b>${KINDS[k][0].toLowerCase()}</b> (${entVeces(k)}). Ejercicios, puzzles y un mate para terminar.`:'Ejercicios, puzzles y un mate para terminar. Cuando analices partidas, lo armaré con tus errores.';
  return `<div class="apH entH"><div class="apHt"><div><h3>Entrenamiento de 10 minutos</h3><p>${t}</p></div><button type="button" class="${u&&!E?'pri2':'pri'}" data-h="entreno">${h?'Seguir':u&&!E?'Hacer otro':'Empezar'}</button></div></div>`};

// --- En tus partidas con el entrenador: "¿Y ahora qué?" Lee tu posición y te explica un plan, sin decirte la jugada.
// Las ideas salen del tablero y solo se enseñan si el motor las ve bien: ninguna te manda a perder algo
const GV_RUP=3,GV_MAX=6;
const PL_AV=/<div class="acon"><b class="acon-t">Se acabó la apertura[\s\S]*?<\/div>/;
const plAviso=G=>{if(!plFinAp(G))return '';G.plv=G.sans.length;return '<div class="acon"><b class="acon-t">Se acabó la apertura. ¿Y ahora qué?</b><p>Ya no hay jugadas de memoria: toca hacer un plan. Puedo explicarte el de tu posición. No cuenta como pista.</p><button type="button" class="small pri" data-c="gplan">Explícame un plan</button></div>'};
TRAIN_C.gplan=planVivo;
$('coach').addEventListener('click',e=>{const b=e.target.closest('[data-c="gplx"]');if(b)plPinta(+b.dataset.i)});
// durante un ejercicio o un puzzle se esconde la partida que tenías abierta (jugadas, resultado, "Analizar partida"): vuelve al salir
new MutationObserver(()=>{const c=$('coach'),on=!!(view&&!game&&!(trySt&&trySt.explore)&&c.querySelector('.say.pz'));if(on===document.body.classList.contains('enejer'))return;
  if(on){const t=document.querySelector('#rtabs [data-rt=""]');if(t&&/\btab[RI]\b/.test($('movc').className))t.click()}
  document.body.classList.toggle('enejer',on)}).observe($('coach'),{childList:true});
if(/^#ej=/.test(location.hash)){const id=decodeURIComponent(location.hash.slice(4));try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}if(/^[etmf]:\w+$/.test(id))setTimeout(()=>ejAbre(id),400)}
// al aprender una apertura: qué se juega más en cada posición (en vivo con token de Lichess; si no, los datos guardados)
let pxF='',pxH='';
setInterval(async()=>{try{
  if(!prac||!prac.learn||!view||!view.trying){pxF='';pxH='';return}
  const f=prac.fen,say=$('coach').querySelector('.say');if(!say)return;
  if(f===pxF){if(pxH&&!say.querySelector('.pxst'))say.insertAdjacentHTML('beforeend',`<p class="line pxst">${pxH}</p>`);return}
  pxF=f;pxH='';const r=await liExplorer(f,'lichess');if(pxF!==f||!prac)return;
  if(r&&r.moves&&r.moves.length){const T=r.white+r.draws+r.black||1,wt=new Chess(f).turn()==='w';
    pxH='📊 <b>Lo más jugado aquí</b> en Lichess: '+r.moves.slice(0,3).map(m=>{const n=m.white+m.draws+m.black||1;return `<b>${esc(es(m.san))}</b> ${Math.round(n/T*100)}% <small>(gana ${Math.round((wt?m.white:m.black)/n*100)}%)</small>`}).join(' · ')}
  if(pxH){const s2=$('coach').querySelector('.say');if(s2&&!s2.querySelector('.pxst'))s2.insertAdjacentHTML('beforeend',`<p class="line pxst">${pxH}</p>`)}
}catch(e){}},700);

// ---------- Partidas en línea con amigos ----------
// El servidor (functions/api/_partidas.js) es el árbitro: valida las jugadas y lleva los relojes. Aquí la partida es un "game" normal
// con game.online = {id, rival, rev, us: jugadas uci, S: último estado, pend: jugada que se está mandando}. No hay ayudas del
// entrenador mientras se juega; al terminar se analiza como cualquier otra. En window: retarAmigo(nombre), partidaCon(nombre).
var AVI={recibidos:[],enviados:[],partidas:[],revisar:[]},AVF='',AVON=false,AVERR=0,AVNO=new Set(),AVESP=new Set(),AVSON=new Set(),OCULTA=document.hidden?Date.now():0,AVLENTO=0,AVISTA=new Set(),AVGEN=0,AVDESP=()=>{};
// algo cambió aquí: la petición abierta ya es vieja y se pide otra al momento
const avCambia=()=>{AVGEN++;AVF='';AVDESP()};
const onEspera=ms=>new Promise(r=>setTimeout(r,ms)),onYo=()=>window.cuentaUsuario?window.cuentaUsuario():null;
// mira = {w, b} con los nombres, si es la partida de otros: se ve en vivo, pero no se toca nada
const onMira=()=>!!(game&&game.online&&game.online.mira&&!game.over);
const onVivo=()=>!!(game&&game.online&&!game.over&&!game.online.mira),onMsg=e=>window.cuentaMsg?window.cuentaMsg(e):'Algo falló. Prueba otra vez.';
const onTc=o=>o.base?tcTxt({b:o.base,i:o.inc}):'Sin tiempo',igualN=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
const ONMSG={'sigue-en-juego':'Esa partida todavía no termina.','no-esta-jugando':'Ya no está jugando.','no-son-amigos':'Para jugar, primero tienen que ser amigos.','muchas-partidas':'Tienes demasiadas partidas en juego. Termina alguna primero.','sin-reto':'Esa invitación ya no está disponible.','no-hay-partida':'Esa partida ya no existe.','muchos-intentos':'Mandaste muchas invitaciones seguidas. Espera un rato.'};
const onErr=e=>toast(esc(ONMSG[e&&e.message]||onMsg(e)));
// --- avisos: una petición abierta mientras la app se ve (también marca "en línea")
// con la pestaña oculta sigue igual 10 minutos, para que el título avise; después pregunta una vez por minuto, hasta 3 horas
const avRato=()=>!document.hidden||Date.now()-OCULTA<600000;
setInterval(avBucle,3000);
document.addEventListener('visibilitychange',()=>{OCULTA=document.hidden?Date.now():0;if(!document.hidden)avBucle()});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-on]');if(!b)return;e.stopPropagation();const k=b.dataset.on,n=b.dataset.n;
  if(k==='x'){AVNO.add(b.dataset.k);avPinta();return}
  if(k==='abre'){onAbrir(b.dataset.id);return}
  if(k==='cierra'){retoCierra();return}
  if(b.disabled)return;b.disabled=true;
  try{if(k==='si'){const r=await cuentaApi('reto-responder',{usuario:n,si:true});retoFuera('recibidos',n);await onAbrir(r.partida)}
    else if(k==='no'){await cuentaApi('reto-responder',{usuario:n});retoFuera('recibidos',n)}
    else if(k==='cancela'){AVESP.delete(n);await cuentaApi('reto-cancelar',{usuario:n});retoFuera('enviados',n);retoCierra()}}
  catch(x){if(x.message==='sin-reto')retoFuera('recibidos',n);onErr(x)}b.disabled=false},true);
// --- invitar
const ONTC=[[0,0],[1,0],[3,2],[5,0],[10,0],[15,10],[20,0],[30,0],[60,0]];
window.retarAmigo=retarAmigo;window.partidaCon=partidaCon;
// torneos (tor-js): jugar la partida que toca, y si ya nos estamos llamando para una de ese torneo
window.torneoJugar=async(id,rival,nombre)=>{const r=await cuentaApi('torneo-jugar',{id,usuario:rival});await retoListo(r,r.base,r.inc,r.color,nombre)};
window.retoCon=(n,torneo)=>{const de=l=>l.some(x=>x.nombre===n&&x.torneo===torneo);return de(AVI.recibidos)?'rec':de(AVI.enviados)?'env':''};
window.avisosPinta=avPinta;
// mirar en vivo: mirarAmigo(nombre) busca su partida; mirarPartida(id) abre una que ya se conoce
const mirar=async q=>{const k=q.id||'@'+q.usuario;if(onAbriendo===k)return;onAbriendo=k;
  try{if(onVivo()&&game.clk){toast('Termina tu partida antes de mirar otra.');return}
    const S=await cuentaApi('partida-mirar',q);if(!S.activa&&S.motivo==='cancelada')toast('Esa partida se canceló.');else onEmpieza(S)}
  catch(e){if(e.message==='es-tu-partida'&&q.id){onAbriendo='';await onAbrir(q.id)}else onErr(e)}finally{onAbriendo=''}};
window.mirarAmigo=usuario=>mirar({usuario});window.mirarPartida=id=>mirar({id});
// --- la partida
let onAbriendo='';
const onLado=G=>G.sans.length<2||G.over?'':G.fen.split(' ')[1];
// --- mensajes rápidos: el servidor solo acepta estas claves (DICHOS en _partidas.js)
const ONDI={suerte:'¡Suerte!',buena:'¡Buena jugada!',uf:'Uf…',ups:'¡Ups!',jaja:'Jajaja',pienso:'Estoy pensando…',gracias:'¡Gracias!',partida:'¡Buena partida!'};
let onDiT=0;
const onPor=(S,r)=>r==='draw'?({ahogado:'Tablas por ahogado',material:'Tablas: no quedan piezas para dar mate',repeticion:'Tablas por repetición','50':'Tablas por 50 jugadas sin avances',acuerdo:'Tablas de común acuerdo','tiempo-tablas':'Tablas por tiempo'}[S.motivo]||'Tablas')
  :r==='win'?({mate:'Ganaste por jaque mate',tiempo:'Ganaste por tiempo',rendicion:'Ganaste: se rindió'}[S.motivo]||'Ganaste'):({mate:'Te dieron jaque mate',tiempo:'Perdiste por tiempo',rendicion:'Te rendiste'}[S.motivo]||'Perdiste');
const onFuera=id=>{AVI={...AVI,partidas:AVI.partidas.filter(x=>x.id!==id)};avCambia()};
$('coach').addEventListener('click',e=>{const b=e.target.closest('[data-c^="on-"]');if(b){e.stopImmediatePropagation();onAccion(b.dataset.c,b)}},true);
if(window.amigosPinta)window.amigosPinta();
// ---------- Revisar juntos: los dos jugadores ven el análisis de su partida en el mismo tablero ----------
// El servidor guarda qué se ve (jugada i + variante v) y las flechas de cada uno; el análisis lo hace cada navegador.
// JUP = {id, rival, pgn}: la partida abierta se puede revisar con ese amigo. JU = la revisión en curso:
// k = "i|variante" que se ve, sucia = 'pos' o 'm' (falta mandar la posición o solo mis flechas), env = envío en camino, otro = el amigo está
const JUC={o:'#e8912d',g:'#4caf50',r:'#d0473c',b:'#3b82c4'};
setInterval(()=>{if(JU&&!juAqui())juSale()},1500);
let juYendo=false;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ju]');if(!b)return;e.stopPropagation();const k=b.dataset.ju,id=b.dataset.id;
  if(k==='entra'){if(JUP)juEntra(JUP.id)}
  else if(k==='fin'){const O=game&&game.online;if(O){reviewGame();juEntra(O.id)}}
  else if(k==='unirme')juEntra(id);
  else if(k==='no'){AVNO.add(b.dataset.k);avPinta();cuentaApi('revisar-salir',{id}).catch(()=>{})}
  else if(k==='sale')juSale();
  else if(k==='volver')backToGame();
  else if(k==='marca'&&JU){JU.marca=!JU.marca;document.body.classList.toggle('jumarca',JU.marca);draw()}},true);
// ---------- título de la pestaña: "Jaque y Mate: lo que estás haciendo" ----------
// una sección nueva solo necesita una línea en seccion()
const TIADJ={Exchange:'del Cambio',Advance:'del Avance',Classical:'Clásica',Modern:'Moderna',Dragon:'del Dragón',Closed:'Cerrada',Open:'Abierta',Main:'Principal'};
let tiUlt='';
// ¿se puede recargar sola la página sin cortarte nada? Solo en Inicio, sin partida, lección, revisión ni análisis abiertos,
// sin una ventana encima, sin un aviso por responder y sin estar escribiendo
window.inicioLibre=()=>{const a=document.activeElement;
  return seccion()==='Inicio'&&localStorage.getItem('inicio')!=='no'&&(game?game.over:!trySt)&&!prac&&!gs&&!an&&!idx&&!$('analyze').disabled
    &&!AUTO.busy&&!AUTO.q.length&&!refreshing&&!TIAV.some(x=>x.k!=='version')
    &&!document.querySelector('#cuentam,#retom,#dbg,#autoready,#avisos .av-c,#mkmenu:not(.hid),#themes:not(.hid),[data-io="all"]:disabled')
    &&!(a&&a.matches('input:not([type=checkbox]),textarea,select'))};
// avisos: "● Ana te invita a jugar · Jaque y Mate", o "(2) …" si se juntan varios. Con la pestaña oculta se quedan hasta que vuelves;
// si la estás viendo, unos segundos. Uno con la misma clave reemplaza al anterior ("Te toca" no se acumula)
var TIAV=[],TITAR=new Set();
// las tarjetas de arriba (#avisos): cada una nueva es un aviso. "Esperando a…" no, porque es algo que hiciste tú
const tiTxt=c=>{const x=c.querySelector('span').cloneNode(true),m=x.querySelector('small'),d=m?m.textContent:'';if(m)m.remove();const t=x.textContent.trim();return d.startsWith('Te toca jugar')?t.replace('Tu partida','Te toca en tu partida'):t};
let tiPend=false;
{const O=new MutationObserver(titulo);for(const id of ['coach','board','moves'])O.observe($(id),{childList:true,subtree:true});
  for(const e of [document.body,$('stats'),$('logros'),$('aper'),$('ejer'),$('drawer'),$('odrawer')])O.observe(e,{attributes:true,attributeFilter:['class'],childList:e===document.body}); // la ventana de amigos se agrega y se quita del body
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)TIAV=[];titulo()});window.tituloYa=titulo;window.tiAviso=tiAviso;titulo()}

if(!fens.length){fens=[new Chess().fen()];list();draw()}
prof();
mine();

