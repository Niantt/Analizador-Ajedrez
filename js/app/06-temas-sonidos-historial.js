function setSkin(k){if(!SKINS[k])k=OLD_SKIN[k]||'noche';const s=SKINS[k],c=s.c,r=document.documentElement.style;
  [['--bg',0],['--card',1],['--ink',2],['--mute',3],['--line',4],['--acc',5],['--accfg',6],['--hdr',9],['--hdrfg',10],['--gbg',11]].forEach(([v,i])=>r.setProperty(v,c[i]));
  r.setProperty('--font',s.f[0]+',system-ui,sans-serif');r.setProperty('--hfont',s.f[1]+',Georgia,serif');r.setProperty('--rb',s.r[0]+'px');r.setProperty('--rc',s.r[1]+'px');
  // --ra: íconos de la barra, --rm: íconos de los menús; si el color no se distingue del fondo, usa el del texto
  const ic=SKICO[k]||['linea'],ra=[ic[1]||c[5],c[10]].find(x=>contr(x,c[9])>=3)||c[10];
  r.setProperty('--ra',ra);r.setProperty('--rafg',contr(ra,'#111')>contr(ra,'#fff')?'#111':'#fff');r.setProperty('--rm',[c[5],ic[3]].find(x=>x&&contr(x,c[1])>=3.6)||c[2]);r.setProperty('--rt',(ic[2]||11.5)+'px');
  // verde / ámbar / rojo de estado: el primer tono que se lee bien sobre los paneles del tema
  for(const [v,T] of [['--ok',['#2f7d4f','#4f9a3c','#6cc04a','#a5e887']],['--warn',['#a86400','#d18a1c','#f0b13a','#ffd873']],['--bad',['#c0392b','#e5534b','#ff7b70','#ffb8b0']]])r.setProperty(v,T.find(x=>contr(x,c[1])>=4)||T.reduce((a,b)=>contr(b,c[1])>contr(a,c[1])?b:a));
  r.colorScheme=s.d?'dark':'light';document.body.dataset.skin=k;document.body.dataset.ico=ic[0];
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=c[9];
  let l=document.getElementById('skinfont');if(!l){l=document.createElement('link');l.id='skinfont';l.rel='stylesheet';document.head.appendChild(l)}
  l.href='https://fonts.googleapis.com/css2?family='+s.g.split('|').join('&family=')+'&display=swap';
  try{localStorage.setItem('tema',k)}catch(e){}
  // el marco del tablero de algunos temas se mete en la franja del nombre: el reloj se corre para no taparlo
  r.setProperty('--rjo',Math.min(5,Math.max(0,...[...((s.x.match(/#board\{[^}]*/)||[''])[0]).matchAll(/0 0 0 (\d+)px|0 (\d+)px 0/g)].map(m=>+(m[1]||m[2])-5)))+'px');
  curSkin=k;applyBoard();try{clkPaint()}catch(e){}}
// ---------- Gráfico de evaluación ----------
function drawGraph(){
  const g=$('graph');if(!an||game){g.classList.add('hid');return}
  g.classList.remove('hid');const n=an.pos.length-1||1;
  const pts=an.pos.map((p,i)=>`${(i/n*100).toFixed(2)},${(100-winPct(p.cp)).toFixed(2)}`);
  let h=`<path d="M0,100 L${pts.join(' L')} L100,100 Z" fill="#f4f4f4"/><line x1="0" y1="50" x2="100" y2="50" stroke="#999" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="3 3"/>`;
  const col={blun:'#ca3431',mist:'#e6812c',brill:'#1baca6',great:'#5c8bb0'};
  an.moves.forEach((m,i)=>{if(col[m.cat])h+=`<line x1="${((i+1)/n*100).toFixed(2)}" y1="0" x2="${((i+1)/n*100).toFixed(2)}" y2="100" stroke="${col[m.cat]}" stroke-width="2" vector-effect="non-scaling-stroke" opacity=".85"/>`});
  h+=`<line id="gcur" x1="0" y1="0" x2="0" y2="100" stroke="#4a90e2" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  g.innerHTML=h;markGraph();
}
function markGraph(){const c=document.getElementById('gcur');if(!c||!an)return;const x=(idx/((an.pos.length-1)||1)*100).toFixed(2);c.setAttribute('x1',x);c.setAttribute('x2',x)}
function ctx(){if(actx&&actx.state==='closed'){actx=null;OUTG=null;NBUF=null}actx=actx||new AudioContext();if(actx.state!=='running'&&actx.state!=='closed'){const r=actx.resume();if(r&&r.catch)r.catch(()=>{})}if(!OUTG){OUTG=actx.createGain();OUTG.connect(actx.destination)}OUTG.gain.value=LS.get('vol',60)/100;return actx}
function tone(f,t0,d,type,vol){const c=ctx(),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(vol,c.currentTime+t0);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t0+d);o.connect(g).connect(OUTG);o.start(c.currentTime+t0);o.stop(c.currentTime+t0+d)}function nz(t0,f,d,v,q){const c=ctx();if(!NBUF){NBUF=c.createBuffer(1,c.sampleRate*.3,c.sampleRate);const a=NBUF.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const s=c.createBufferSource();s.buffer=NBUF;const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q||2;const g=c.createGain();
  g.gain.setValueAtTime(v,c.currentTime+t0);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t0+d);s.connect(b).connect(g).connect(OUTG);s.start(c.currentTime+t0);s.stop(c.currentTime+t0+d+.02)}
function sweep(f1,f2,t0,d,v,ty){const c=ctx(),o=c.createOscillator(),g=c.createGain();o.type=ty||'sine';o.frequency.setValueAtTime(f1,c.currentTime+t0);o.frequency.exponentialRampToValueAtTime(f2,c.currentTime+t0+d*.7);
  g.gain.setValueAtTime(.0001,c.currentTime+t0);g.gain.exponentialRampToValueAtTime(v,c.currentTime+t0+.02);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t0+d);o.connect(g).connect(OUTG);o.start(c.currentTime+t0);o.stop(c.currentTime+t0+d+.02)}function sbuf(i){if(SBUF[i])return SBUF[i];
  return SBUF[i]=sndb().then(D=>ctx().decodeAudioData(Uint8Array.from(atob(D[i]),c=>c.charCodeAt(0)).buffer)).then(x=>SBUFR[i]=x,e=>{delete SBUF[i];throw e})}// sonidos propios: IndexedDB
function sdb(){return new Promise((ok,ko)=>{const r=indexedDB.open('analizador-sonidos',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=ko})}
async function sGet(k){const d=await sdb();return new Promise(ok=>{const r=d.transaction('f').objectStore('f').get(k);r.onsuccess=()=>ok(r.result||null);r.onerror=()=>ok(null)})}
async function sPut(k,v){const d=await sdb();return new Promise(ok=>{const t=d.transaction('f','readwrite');v==null?t.objectStore('f').delete(k):t.objectStore('f').put(v,k);t.oncomplete=ok;t.onerror=ok})}
function evPack(ev){const o=LS.get('sndEv',{});return o[ev]||LS.get('sndPack','mios')}
function srcBuf(b,rate,vol){const c=ctx(),s=c.createBufferSource();s.buffer=b;s.playbackRate.value=rate||1;const g=c.createGain();g.gain.value=vol==null?1:vol;s.connect(g).connect(OUTG);s.start()}
async function playBuf(p,rate,vol){try{srcBuf(await p,rate,vol)}catch(e){}}
// si el audio está en pausa (el navegador lo suspendió), no dejamos sonidos en cola: al reactivarse sonarían todos de golpe.
// Intentamos despertarlo y el sonido solo suena si llega a tiempo; si no, se salta.
function play(ev,force){if(muted&&!force)return;try{if(evPack(ev)==='none')return;const c=ctx();
  if(c.state!=='running'){const t=performance.now(),r=c.resume();if(r&&r.then)r.then(()=>{if(c.state==='running'&&performance.now()-t<150)playNow(ev,force)},()=>{});return}
  playNow(ev,force)}catch(e){}}
function playNow(ev,force){try{const pk=evPack(ev);
  // "Mi sonido" sin archivo (o que no se puede leer): suena el del paquete, en vez de quedarse mudo
  if(pk==='mine'){const alt=()=>{const g=LS.get('sndPack','mios');g==='mios'?playMio(ev):packPlay(g,ev)};
    if(MINE[ev])MINE[ev].then(b=>srcBuf(b),alt);else alt();return}
  if(pk==='mios')return playMio(ev);
  packPlay(pk,ev)}catch(e){}}
function packPlay(pk,ev){try{
  if(pk.startsWith('v:')){const v=SYNV[pk.slice(2)];return v&&v[1](SYNI.madera)}
  if(SYNI[pk])return SYN[ev]&&SYN[ev](SYNI[pk]);
  const S=SNDS[pk];if(!S)return;const e=SEV.find(x=>x[0]===ev);const n=e&&e[2].split('|').find(x=>S[x]!=null);if(n==null)return;
  const rt=ev==='opp'?.9:1,vl=['move','opp','capture','castle','check','premove'].includes(ev)?1:.5;
  // ya decodificado: suena en el mismo instante (y dentro del toque, que algunos navegadores exigen para reactivar el audio)
  if(SBUFR[S[n]])return srcBuf(SBUFR[S[n]],rt,vl);
  playBuf(sbuf(S[n]),rt,vl)}catch(e){}}
async function loadMine(){try{for(const [ev] of SEV){const f=await sGet(ev);if(f)MINE[ev]=f.arrayBuffer().then(b=>ctx().decodeAudioData(b))}}catch(e){}}
// compatibilidad con el resto del código
// qué sonido le toca a una jugada (null = retroceder)
function sndOf(m){if(!m)return 'opp';
  const mine=game?m.color===game.color:m.color===(flipped?'b':'w');
  return /[+#]/.test(m.san||'')?'check':m.flags&&m.flags.includes('p')?'promote':m.flags&&/[kq]/.test(m.flags)?'castle':m.captured?'capture':mine?'move':'opp'}
function sfx(kind){play(kind==='ok'?'correct':kind==='bad'?'wrong':kind)}
// El audio se puede quedar en pausa (el navegador lo suspende, otra app usó el audio, el celular se bloqueó…).
// Solo se puede reactivar dentro de un toque o tecla, así que en cada toque lo despertamos y dejamos listos los sonidos del paquete.
function sndWake(){if(muted)return;try{const c=ctx();if(!sndWake.ok){sndWake.ok=1;const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start()}
  const P=new Set(SEV.map(([e])=>evPack(e)));if(P.has('mios')){mioLoadAll();P.add(mioBase())}P.forEach(pk=>{const S=SNDS[pk];if(S)Object.values(S).forEach(i=>{if(!SBUF[i])sbuf(i).catch(()=>{})})})}catch(e){}}
function mioLoad(ev){const u=MIS_SONIDOS[ev];return MIOB[u]=MIOB[u]||fetch(u)
  .then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})
  .then(b=>ctx().decodeAudioData(b))
  .then(a=>{for(let c=0;c<a.numberOfChannels;c++){const d=a.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=Math.max(-1,Math.min(1,d[i]*MIO_VOL))}return MIOR[u]=a})
  .catch(e=>{delete MIOB[u];console.warn('No pude cargar '+u);throw e})}
function mioLoadAll(){for(const ev in MIS_SONIDOS)mioLoad(ev).catch(()=>{})}
// los avisos sin audio propio (acierto, fallo, brillante, error) y los que no carguen usan el paquete que tenía antes cada uno
function mioBase(){return LS.get('sndBase','madera')}
function playMio(ev){const u=MIS_SONIDOS[ev];if(!u)return packPlay(mioBase(),ev);
  if(MIOR[u])return srcBuf(MIOR[u]);
  mioLoad(ev).then(a=>srcBuf(a),()=>packPlay(mioBase(),ev))}
function startExplore0(){
  game=null;
  const fen=view?view.fen:(fens[idx]||new Chess().fen());prac=null;exStack=[];
  trySt={fen,best:'',sel:null,fails:0,explore:true};
  view={fen,hl:view?view.hl:(idx>0?hist[idx-1]:null),trying:true,marks:{},arrows:''};draw();evalExplore();
}
function exploreMove0(from,to){
  const g=new Chess(trySt.fen),mv=g.move({from,to,promotion:PROMO});
  if(!mv){trySt.sel=null;view.marks={};draw();return}
  exStack.push(trySt.fen);trySt={fen:g.fen(),best:'',sel:null,fails:0,explore:true};
  view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:''};draw();animate(mv.from,mv.to,mv);evalExplore();
}
async function evalExplore0(){
  const fen=trySt.fen,g=new Chess(fen),wtm=g.turn()==='w';
  const btns='<button data-c="xundo">Deshacer</button><button data-c="pback">Salir de explorar</button>';
  const say=t=>{$('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>${t}</p></div><div class="row">${btns}</div></div>`};
  if(g.in_checkmate()){say('Jaque mate.');return}if(g.game_over()){say('La partida terminó (tablas).');return}
  say('Pensando…');
  try{const es_=await getEngines();const x=await es_[0].eval(fen,16,1500);
    if(!trySt||!trySt.explore||trySt.fen!==fen)return;
    const cp=toCp(x.sc,wtm),sc=x.sc&&{t:x.sc.t,v:wtm?x.sc.v:-x.sc.v};
    view.ev={cp,sc};view.arrows=x.best&&x.best!=='(none)'?arrow(x.best,'#5b9e3a'):'';draw();
    const b=uciToSan(fen,x.best),line=sanLine(fen,x.pv,5);
    const who=cp>60?'Ventaja de las blancas':cp<-60?'Ventaja de las negras':'Posición equilibrada';
    say(`${who} (${fmt(cp,sc)}). Juegan ${wtm?'blancas':'negras'}. Lo mejor aquí: <b>${esc(es(b))}</b> (flecha verde).${line?` <span class="line">Línea: ${esc(line)}</span>`:''} Mueve cualquier pieza para probar.`);
  }catch(e){say('No pude usar Stockfish: '+esc(e.message||e))}
}
function phaseOf(i){if(i<20)return 'apertura';let m=0;for(const c of fens[i].split(' ')[0])if(/[nbrq]/i.test(c))m+=VAL[c.toLowerCase()];return m<=26?'final':'medio juego'}
function gameKey(){return hist.map(m=>m.from+m.to).join('').slice(0,400)+(meta.White||'')+(meta.Black||'')}
function saveGame(){
  if(SHSIDE||!isMyGame())return; // partida que te compartieron: no es tuya, no va a tu historial
  const myW=myWhite(),mine=an.moves.filter(m=>m.white===myW);if(!mine.length)return;
  const key=gameKey(),acc=sideAcc(myW)||0;
  const res=meta.Result||'*',r=res==='1/2-1/2'?'tablas':(res==='1-0')===myW&&res!=='*'?'victoria':res==='*'?'?':'derrota';
  const d=(meta.UTCDate||meta.Date||'').replace(/\./g,'-');const date=/^\d{4}-\d\d-\d\d$/.test(d)?d:new Date().toLocaleDateString('sv');
  const op=detectOpening({h:hist});const fam=op.named?esName(op.named.name.split(':')[0]):'Sin nombre';
  const errs={apertura:0,'medio juego':0,final:0};
  const kinds={},kindAt={};
  an.moves.forEach((m,i)=>{if(m.white===myW&&['inac','mist','blun'].includes(m.cat)){errs[phaseOf(i)]++;
    try{const k=explain(i).K[0];if(k){kinds[k]=(kinds[k]||0)+1;kindAt[i]=k}}catch(e){}}});
  const H=LS.get('historial',{}),pistas=+meta.Pistas||0;if(!H[key]&&!pistas)dg('game');H[key]={...(pistas?{pistas}:{}),clk:clkSave(myW),date,acc:+acc.toFixed(1),elo:gameElo(myW),r,fam,errs,kinds,vs:myW?meta.Black:meta.White,color:myW?'w':'b',src:/lichess/i.test((meta.Site||'')+(meta.Link||''))?'Lichess':/chess\.com/i.test((meta.Site||'')+(meta.Link||''))?'Chess.com':meta.Site?'PGN':''};LS.set('historial',H);
  const P=LS.get('puzzles',{});
  an.moves.forEach((m,i)=>{if(m.white===myW&&['mist','blun'].includes(m.cat)&&m.best){const id=fens[i];
    const extra={prevFen:i>0?fens[i-1]:null,prev:i>0?hist[i-1].from+hist[i-1].to+(hist[i-1].promotion||''):null,playedU:hist[i].from+hist[i].to+(hist[i].promotion||'')};
    if(!P[id])P[id]={fen:fens[i],best:m.best,pv:an.pos[i].pv,played:hist[i].san,date,vs:myW?meta.Black:meta.White,solved:0,tries:0,box:0,due:0,kind:kindAt[i]||'',...extra};
    else{if(!P[id].prev)Object.assign(P[id],extra);if(!P[id].kind&&kindAt[i])P[id].kind=kindAt[i]}}});
  LS.set('puzzles',P);updPuzBtn();
  try{awardSkills(key)}catch(e){}
  if(pistas)return; // con pistas, los errores quedan como puzzles pero no suma habilidades ni logros
  try{achGame(key)}catch(e){}
}
function updPuzBtn(){const P=Object.values(LS.get('puzzles',{}));const n=P.filter(isDue).length;
  $('puzbtn').textContent=!P.length?'Puzzles':n?`Puzzles (${n})`:'Puzzles ✓';
  $('puzbtn').title=P.length?(n?`${n} puzzles para repasar hoy`:'Estás al día. Los puzzles vuelven cuando toca repasarlos.'):'Analiza tus partidas para crear puzzles con tus errores'}
function nextPuzzle(kind,any){
  if(typeof kind!=='string')kind=puzKind;puzKind=kind||'';
  const P=LS.get('puzzles',{});let all=Object.values(P);
  if(puzKind){const f=all.filter(p=>p.kind===puzKind);if(f.length)all=f;else puzKind=''}
  if(kind)puzGrupo='';
  if(puzGrupo&&GRUPOS[puzGrupo]){const f=all.filter(p=>grupoOf(p)===puzGrupo);
    if(!f.some(isDue)&&!any&&GRUPOS[puzGrupo].lp.length){lpGrupo(puzGrupo,f.length?`Ya repasaste hoy tus puzzles de <b>${GRUPOS[puzGrupo].n.toLowerCase()}</b>. Sigamos con puzzles de Lichess del mismo tema.`:`Todavía no tienes errores tuyos de <b>${GRUPOS[puzGrupo].n.toLowerCase()}</b>. Practica con puzzles de Lichess del mismo tema.`);return}
    if(f.length){all=f;if(!f.some(isDue))any=true}else puzGrupo=''}
  if(puzTema){const f=all.filter(p=>temaOf(p)===puzTema);if(f.length){all=f;if(!all.some(isDue))any=true}else puzTema=''}
  if(!all.length){$('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>Todavía no hay puzzles. Analiza tus partidas: cada error o error grave tuyo se convierte en un ejercicio.</p></div><div class="row"></div></div>`;return}
  const due=all.filter(isDue);
  if(!due.length&&!any){const nx=Math.min(...all.map(p=>p.due||0));
    $('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>¡Estás al día con tus puzzles${puzKind?` de "${esc(KINDS[puzKind][0].toLowerCase())}"`:''}! 🎉 El próximo repaso toca el <b>${new Date(nx).toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'})}</b>. Repasar cuando toca es lo que hace que se te queden grabados.</p></div><div class="row"><button data-c="zany">Practicar igual</button><button data-c="pback">Salir</button></div></div>`;return}
  const pool=due.length&&!any?due:all;
  pool.sort((a,b)=>((a.due||0)-(b.due||0))||(a.solved-b.solved)||(Math.random()-.5));const p=any?pool[Math.floor(Math.random()*pool.length)]:pool[0];
  puzAbre(p)}
function puzAbre(p){prac=null;game=null;const g=new Chess(p.fen),me=g.turn();flipped=me==='b';PZN='Rival: '+(p.vs||'?');
  const steps=(p.pv||p.best).split(' ').filter(Boolean);if(steps[0]!==p.best)steps.unshift(p.best);
  // solo verificamos hasta 2 jugadas tuyas (la mejor y, si la línea sigue, una más)
  trySt={fen:p.fen,best:p.best,sel:null,fails:0,puzzle:p,steps:steps.slice(0,3),step:0,busy:false};
  const tm=puzGrupo&&GRUPOS[puzGrupo]?['· entrenando '+GRUPOS[puzGrupo].n.toLowerCase(),GRUPOS[puzGrupo].i]:TEMAS[temaOf(p)];
  const intro=`${tm?`<span class="line">${tm[1]} ${tm[0]}</span><br>`:''}${p.box?'🔁 Repaso: ':''}Puzzle de tu partida contra ${esc(p.vs||'?')} (${esc(p.date)}). Juegan ${me==='w'?'blancas':'negras'}.`;
  const btns='<button data-c="zplayed">Lo que jugaste</button><button data-c="zhint">Pista</button><button data-c="zsol">Solución</button>';
  // muestra la última jugada del rival que llevó a esta posición
  if(p.prevFen&&p.prev){
    const g0=new Chess(p.prevFen),mv=g0.move({from:p.prev.slice(0,2),to:p.prev.slice(2,4),promotion:p.prev[4]||'q'});
    view={fen:p.prevFen,hl:null,trying:true,marks:{},arrows:''};draw();
    setTimeout(()=>{view={fen:p.fen,hl:mv,trying:true,marks:{},arrows:''};draw();animate(mv.from,mv.to,mv)},450);
    puzSay(`${intro} Tu rival acaba de jugar <b>${esc(es(mv.san))}</b>. ¿Cuál es la mejor respuesta?`,btns);
  }else{view={fen:p.fen,hl:null,trying:true,marks:{},arrows:''};draw();puzSay(`${intro} Encuentra la mejor jugada.`,btns)}
}
// por qué era la mejor jugada, con las mismas explicaciones que el análisis: lo que hace, y la línea paso a paso
function pzPorque(fen,pv,me,prev){const u=String(pv||'').split(' ')[0],up=t=>t.replace(/^(<b>)?([a-zñáéíóú])/,(m,a,c)=>(a||'')+c.toUpperCase());if(!u)return '';
  let t='',N=null;try{t=bestIdea(fen,u,pv,me,prev||null,false)}catch(e){}
  if(!t)try{t=explainMove(fen,u,'me',me,'',prev||null,null,2).trim().replace(/\.$/,'')}catch(e){}
  try{N=narrate(fen,pv,me)}catch(e){}
  let h=t?`<div class="pzw"><b>¿Por qué ${esc(es(uciToSan(fen,u)||''))}?</b> ${up(t)}.</div>`:'';
  if(N&&N.steps.length>1){PZW=N;const S=/^(No se gana|Entregas algo|Los cambios quedan)/.test(N.summary)?'':N.summary;
    h+=`<div class="idea"><b>Cómo sigue, paso a paso:</b> <span class="line">Pasa el ratón por un paso para verlo en el tablero. Con clic se queda fijo.</span><ol data-pz>${N.steps.map((s,k)=>`<li data-k="${k}">${s.text}</li>`).join('')}</ol>${S?`<div>${S}</div>`:''}</div>`}
  if(N&&N.last&&N.last.color===me&&N.last.san.includes('#')){const F=mtFinal(N.end,N.last.to);h+=`<div class="pzw"><b>¿Por qué es mate?</b> ${mtFinTxt(F)}</div>`}
  return h}
// qué tiene de malo una jugada que no era la buena (la que pruebas o la de tu partida). Usa el motor: devuelve una promesa
async function pzFallo(fen,san,me,best,pv){const g=new Chess(fen),mv=g.move(san,{sloppy:true});if(!mv||g.game_over())return '';const fA=g.fen(),s=me==='w'?1:-1;
  const b=await evalPos(fen,12,500),a=await evalPos(fA,12,500);if(!a||!b||!a.best)return '';
  const flojo=winPct(s*b.cp)-winPct(s*a.cp)<5&&!(a.sc&&a.sc.t==='mate');
  if(flojo)return 'Esa jugada no es mala, pero hay otra todavía mejor.';
  const t=liveWhy(fen,fA,a,me,mv,{...b,best,pv});return /^El rival responde <b>[^<]*<\/b>\.$/.test(t.trim())?'No pierdes nada al momento, pero hay una jugada más fuerte.':t}
// al fallar: se cambia el aviso general por el motivo, sin decir la jugada buena
function pzMotivo(st,mv,pv){const n=st.fails,p=$('coach').querySelector('.say p'),fen=st.fen,u=String(pv).split(' ')[0],sol=es(uciToSan(fen,u)||'').replace(/[+#]/g,'');
  pzFallo(fen,mv.san,mv.color,u,pv).then(t=>{if(!t||trySt!==st||st.fails!==n||st.fen!==fen||!p||!p.isConnected||st.pn)return;const plano=t.replace(/<[^>]+>/g,'');
    p.insertAdjacentHTML('beforeend',`<span class="pzm">${plano.includes(sol)?'El rival queda mejor así.':t}</span>`)}).catch(()=>{})}
function senal(ok,san,txt){const S=SEN={st:trySt,ya:true,h:pracVer(ok,`${san?`<b>${esc(es(san))}</b> · `:''}<b class="cw-${ok?'ok':'blun'}">${txt||(ok?['¡Eso es!','¡Muy bien!','¡Perfecto!','¡Bien hecho!'][Math.floor(Math.random()*4)]:'No es esa')}</b>`)};
  setTimeout(()=>{S.ya=false});const y=$('coach').querySelector('.say');if(y){y.querySelectorAll('.prv').forEach(e=>e.remove());const c=y.querySelector('.enth');if(c)c.insertAdjacentHTML('afterend',S.h);else y.insertAdjacentHTML('afterbegin',S.h)}}
function senalFuera(){SEN=null;$('coach').querySelectorAll('.prv').forEach(e=>e.remove())}
// pista en dos pasos: primero la pieza (círculo azul) y, si la pides otra vez, la jugada (flecha verde). Devuelve el texto.
// st.svg guarda el dibujo para volver a ponerlo si fallas después
function pistaVer(st,u){senalFuera();st.pn=(st.pn||0)+1;const s=u.slice(0,2),p=new Chess(st.fen).get(s),mas=st.pn>1;
  st.svg=mas?arrow(u,'#5b9e3a'):ring(s,'#2d7fd0',.43);view.marks={[s]:'sel'};view.arrows=st.svg;view.badge=null;st.sel=null;draw();
  return mas?`La jugada es <b>${esc(es(uciToSan(st.fen,u)||''))}</b> (flecha verde).`:`💡 Mueve ${pz(p.type)} de ${s} (círculo azul). ¿A dónde?`}
function puzSay(t,b){const ec=entMio()?entCab():'';if(ec)b=entBot(b);$('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say pz">${ec}${SEN&&(SEN.ya||trySt&&SEN.st===trySt)?SEN.h:''}<p>${t}</p></div><div class="row">${b||''}<button data-c="pback">Salir</button></div></div>`}
function flash(sq,c='210,50,40'){const el=document.querySelector(`[data-sq="${sq}"]`);if(el)el.animate([{boxShadow:`inset 0 0 0 100px rgba(${c},.65)`},{boxShadow:`inset 0 0 0 100px rgba(${c},0)`}],{duration:700})}
function puzzleMove(from,to){
  const st=trySt,p=st.puzzle;if(st.busy)return;
  const g=new Chess(st.fen),mv=g.move({from,to,promotion:'q'});
  if(!mv){st.sel=null;view.marks={};draw();return}
  const want=st.steps[st.step]||'',P=LS.get('puzzles',{}),q=P[p.fen];
  if((from+to)===want.slice(0,4)){
    st.fen=g.fen();st.step++;st.sel=null;st.pn=0;st.svg='';
    view={fen:st.fen,hl:mv,trying:true,marks:{[mv.to]:'ok'},arrows:'',badge:sello(mv,true)};draw();senal(true,mv.san);animate(mv.from,mv.to,mv);setTimeout(()=>sfx('ok'),150);
    const reply=st.steps[st.step];
    if(st.step<st.steps.length-1&&reply){ // el rival responde solo y sigues tú
      st.busy=true;
      puzSay(`Ahora responde tu rival…`,'<button data-c="zhint">Pista</button><button data-c="zsol">Solución</button>');
      setTimeout(()=>{const g2=new Chess(st.fen),r=g2.move({from:reply.slice(0,2),to:reply.slice(2,4),promotion:reply[4]||'q'});
        if(!r){finishPuzzle(mv);return}
        st.fen=g2.fen();st.step++;st.busy=false;view={fen:st.fen,hl:r,trying:true,marks:{},arrows:'',badge:r.to===mv.to?null:sello(mv,true)};draw();animate(r.from,r.to,r);
        puzSay(`Tu rival contesta <b>${esc(es(r.san))}</b>. ¿Y ahora?`,'<button data-c="zhint">Pista</button><button data-c="zsol">Solución</button>')},800);
    }else finishPuzzle(mv);
  }else{
    // jugada equivocada: se ve, suena el error y la pieza vuelve sola
    st.fails++;st.sel=null;st.busy=true;if(q){q.tries++;LS.set('puzzles',P)}
    view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:'',badge:sello(mv)};draw();animate(mv.from,mv.to,mv);flash(mv.to);sfx('bad');senal(false,mv.san);
    $('coach').querySelector('.say p').innerHTML=`Hay una jugada mejor. Prueba otra vez.${st.fails>=2?' Si quieres, pulsa "Pista".':''}`;pzMotivo(st,mv,st.steps.slice(st.step).join(' '));
    setTimeout(()=>{if(trySt!==st)return;view={fen:st.fen,hl:null,trying:true,marks:{},arrows:st.svg||''};draw();
      const back={from:mv.to,to:mv.from};animate(back.from,back.to,null);flash(mv.from);st.busy=false},1100);
  }
}
function finishPuzzle(mv){
  const st=trySt,p=st.puzzle,P=LS.get('puzzles',{}),q=P[p.fen];
  const clean=!st.fails&&!st.helped;let when='';
  if(q){q.solved++;q.tries++;
    if(clean){q.box=Math.min((q.box||0)+1,GAPS.length);const d=GAPS[q.box-1];q.due=Date.now()+d*DAY-36e5;when=`Lo resolviste sin ayuda: volverá en ${d} ${d>1?'días':'día'}.`}
    else{q.box=0;q.due=Date.now()+DAY-36e5;when='Como necesitaste ayuda o fallaste, volverá mañana para repasarlo.'}
    LS.set('puzzles',P)}updPuzBtn();if(clean)dg('puz');entRes(clean);
  PZEND={fen:st.fen,color:new Chess(p.fen).turn(),vs:p.vs};
  view.badge=sello(mv,true);view.trying=false;trySt=null;draw();senal(true,mv.san,'¡Resuelto!');
  const me=new Chess(p.fen).turn(),pv=(p.pv||'').split(' ')[0]===p.best?p.pv:p.best,jug=p.played&&es(p.played);let prev=null;try{if(p.prevFen&&p.prev)prev=mtMv(new Chess(p.prevFen),p.prev)}catch(e){}
  puzSay(`${pzPorque(p.fen,pv,me,prev)||`<b>${esc(es(uciToSan(p.fen,p.best)))}</b> era la mejor jugada.`}${jug?`<div class="pzw" id="pzjug"><b>En la partida jugaste ${esc(jug)}.</b> <span class="line">Mirando qué tenía de malo…</span></div>`:''}${when?`<span class="line">${when}</span>`:''}`,'<button class="pri" data-c="znext">Siguiente puzzle</button><button data-c="zplay" title="Sigue la partida desde aquí contra el bot, para practicar cómo ganarla">♟ Seguir contra el bot</button>');
  if(jug)pzLuego('pzjug',pzFallo(p.fen,p.played,me,p.best,pv),t=>`<b>En la partida jugaste ${esc(jug)}.</b> ${t}`);
}
function semGames(desde,hasta){const H=LS.get('historial',{}),ok=d=>d>=desde&&(!hasta||d<hasta),R={victoria:'win',derrota:'lose',tablas:'draw'};
  const L=histCuenta().filter(g=>ok(g.date||'')).map(g=>({res:R[g.r]||'',acc:g.acc,kinds:g.kinds,errs:g.errs,fam:g.fam}));
  // la partida con el entrenador que ya analizaste está en el historial: no se cuenta dos veces
  for(const b of botGames())if(!conPistas(b)&&ok(new Date(b.t).toLocaleDateString('sv'))&&!H[botKey(b)])L.push({res:b.res,kinds:b.kinds});
  return L}
function semKinds(L){const K={};for(const g of L)for(const k in (g.kinds||{}))if(KINDS[k])K[k]=(K[k]||0)+g.kinds[k];return K}
// qué practicar: primero tu error, después la fase floja, lo que toca repasar y una partida. Máximo 3 cosas
function semPlan(top,wk){const P=[],pz=Object.values(LS.get('puzzles',{}));
  if(top){const mine=pz.filter(p=>p.kind===top).length,g=Object.keys(GRUPOS).find(g=>GRUPOS[g].k.includes(top));
    if(mine)P.push(['Tu error más repetido',`${plur(mine,'puzzle','puzzles')} de tus propias partidas`,'train','Entrenar',top]);
    else if(g&&GRUPOS[g].lp.length)P.push([GRUPOS[g].n,'Puzzles de Lichess de este tema','lpg','Entrenar',g])}
  const E={apertura:0,'medio juego':0,final:0};for(const g of wk)for(const f in E)E[f]+=(g.errs||{})[f]||0;
  const [f,n]=Object.entries(E).sort((a,b)=>b[1]-a[1])[0];
  if(n>=3&&f==='final')P.push(['Finales',`Ahí tuviste ${n} de tus ${E.apertura+E['medio juego']+n} errores`,'fin','Ver lecciones']);
  if(n>=3&&f==='apertura')P.push(['Aperturas',`Ahí tuviste ${n} de tus ${E['medio juego']+E.final+n} errores`,'ap','Practicar']);
  const due=pz.filter(isDue).length;if(due)P.push(['Repaso de hoy',`${plur(due,'puzzle te toca','puzzles te tocan')} hoy`,'due','Repasar']);
  const N=nivelJugador();P.push(['Una partida con el entrenador',N.need?'Te aviso al momento si una jugada es mala':`Rival sugerido: Elo ${N.sug}`,'jug','Jugar']);
  return P.slice(0,3)}
function weekly(){
  const wk=semGames(diaSem(6)),pw=semGames(diaSem(13),diaSem(6)),n1=x=>x.toFixed(1).replace('.',',');
  const f=k=>{const d=new Date();d.setDate(d.getDate()-k);return d.toLocaleDateString('es',{day:'numeric',month:'short'})};
  const chg=(d,t)=>`<span class="${d>0?'up':d<0?'dn':''}">${eloFlecha(d)} ${t}</span>`;
  let h=`<div class="week"><h3>Tu semana <small>${f(6)} al ${f(0)}</small></h3>`,E=null;try{E=eloEstimado()}catch(e){}
  const T=[];
  if(E&&!E.need){const d=E.d;T.push(`<div><small>Elo estimado</small><b>${E.est}</b>${d==null?'':chg(d,d?`${d>0?'Subiste':'Bajaste'} ${Math.abs(d)}${E.dq==='esta semana'?'':' desde que empezaste'}`:'Sigues igual')}</div>`)}
  const c=r=>wk.filter(g=>g.res===r).length,w=c('win'),l=c('lose'),d=c('draw');
  T.push(`<div><small>Partidas</small><b>${wk.length}</b><span>${wk.length?[plur(w,'ganada','ganadas'),plur(l,'perdida','perdidas'),d?`${d} en tablas`:''].filter(Boolean).join(', '):'Ninguna esta semana'}</span></div>`);
  const av=L=>{const A=L.filter(g=>g.acc!=null);return A.length?A.reduce((s,g)=>s+g.acc,0)/A.length:null},a=av(wk),b=av(pw);
  if(a!=null){const x=b==null?0:Math.round(a*10)/10-Math.round(b*10)/10;T.push(`<div><small>Precisión</small><b>${n1(a)}</b>${b==null?'':chg(Math.abs(x)<.5?0:x,Math.abs(x)<.5?'Igual que la semana anterior':`${x>0?'Subió':'Bajó'} ${n1(Math.abs(x))}`)}</div>`)}
  h+=`<div class="wk">${T.join('')}</div>`;
  const K=semKinds(wk),top=(Object.entries(K).sort(kOrden)[0]||[])[0]||'',nk=L=>L.filter(g=>g.kinds).length;
  if(top){const n=K[top],m=semKinds(pw)[top]||0,A=nk(wk),B=nk(pw);
    // se compara por partida, porque no juegas lo mismo todas las semanas
    const cmp=A>=2&&B>=2?` Son ${n1(n/A)} por partida; la semana anterior ${m?`eran ${n1(m/B)}`:'no te pasó'}.`:'';
    h+=`<h4>${n>1?'Tu error más repetido':'Tu error de la semana'}: ${KINDS[top][0].toLowerCase()}</h4><p>Te pasó ${plur(n,'vez','veces')}.${cmp} ${KINDS[top][1]}</p>`}
  else if(nk(wk))h+='<p>No encontré errores en tus partidas de esta semana.</p>';
  else if(wk.length)h+='<p>Analiza una de estas partidas y te digo qué error repites más.</p>';
  h+=`<h4>Qué practicar</h4><ol>${semPlan(top,wk).map(([t,s,io,bt,k],i)=>`<li><span>${t}<small>${s}</small></span><button type="button"${i?'':' class="pri"'} data-io="${io}"${k?` data-k="${k}"`:''}>${bt}</button></li>`).join('')}</ol>`;
  return h+'</div>'}
// une dos avances quedándose siempre con lo mejor de cada uno, para no perder nada
function mergeBest(a,b){if(a==null)return b;if(b==null)return a;if(typeof a==='number'&&typeof b==='number')return Math.max(a,b);if(typeof a==='boolean')return a||b;
  if(typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)){const o={...a};for(const k in b)o[k]=mergeBest(a[k],b[k]);return o}return a}
function exportData(){const o={app:'analizador-ajedrez',v:1,fecha:new Date().toISOString(),datos:{}};
  for(const k of SAVE_KEYS){const v=localStorage.getItem(k);if(v!=null)o.datos[k]=v}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));
  a.download=`analizador-datos-${new Date().toLocaleDateString('sv')}.json`;document.body.append(a);a.click();a.remove();
  $('iomsg').textContent='Listo: revisa tu carpeta de Descargas.'}
function impLimpia(v){if(typeof v==='string')return impTxt(v);if(Array.isArray(v))return v.map(impLimpia);if(!v||typeof v!=='object')return v;
  const o={};for(const k of Object.keys(v))if(k!=='__proto__')o[impTxt(k)]=impLimpia(v[k]);return o}
// cada dato es un texto: casi siempre JSON, a veces suelto (el tema, el usuario)
function impDato(t){if(typeof t!=='string')return null;let v;try{v=JSON.parse(t)}catch(e){return impTxt(t)}return JSON.stringify(impLimpia(v))}
function importData(file){const fr=new FileReader();fr.onload=()=>{try{
  const o=JSON.parse(fr.result);if(!o||o.app!=='analizador-ajedrez'||!o.datos)throw 0;const D={};for(const k of SAVE_KEYS)D[k]=impDato(o.datos[k]);
  // historial y puzzles se combinan con lo que ya tienes; el resto se reemplaza
  const merge=(k,f)=>{if(!D[k])return 0;const cur=LS.get(k,{}),inc=JSON.parse(D[k]);let n=0;for(const id in inc){if(!cur[id]){cur[id]=inc[id];n++}else if(f)cur[id]=f(cur[id],inc[id])}LS.set(k,cur);return n};
  const nh=merge('historial'),np=merge('puzzles',(a,b)=>(b.tries||0)>(a.tries||0)?b:a);
  if(D.repertorio){const cur=LS.get('repertorio',{w:[],b:[]}),inc=JSON.parse(D.repertorio);for(const c of ['w','b'])for(const r of inc[c]||[])if(!cur[c].some(x=>x.line.join()===r.line.join()))cur[c].push(r);LS.set('repertorio',cur)}
  if(D.partidasBot){const cur=botGames(),inc=JSON.parse(D.partidasBot)||[];for(const r of inc)if(r&&r.id&&r.res!=='aband'&&!cur.some(x=>x.id===r.id))cur.push(r);cur.sort((a,b)=>b.t-a.t);LS.set('partidasBot',cur.slice(0,BOTH_MAX))}
  for(const k of PROG_KEYS){if(!D[k])continue;const cur=LS.get(k,null),inc=JSON.parse(D[k]);let m=mergeBest(cur,inc);
    if((k==='mates'||k==='ejercicios')&&cur&&inc)for(const x in inc)if(Array.isArray(inc[x]))m[x]=[...new Set([...(cur[x]||[]),...inc[x]])]; // lecciones: se suman las hechas en los dos lados
    if(k==='racha'&&cur&&inc){const [o,n]=(cur.last||'')<(inc.last||'')?[cur,inc]:[inc,cur];m={...n,best:Math.max(o.best||0,n.best||0,o.n||0,n.n||0)}}LS.set(k,m)}
  if(D.logros){const cur=LS.get('logros',{}),inc=JSON.parse(D.logros);for(const k in inc)if(!cur[k]||inc[k]<cur[k])cur[k]=inc[k];LS.set('logros',cur)}
  if(D.entrenos){const cur=LS.get('entrenos',[]);for(const x of JSON.parse(D.entrenos)||[])if(x&&x.id&&!cur.some(y=>y.id===x.id))cur.push(x);LS.set('entrenos',cur.sort((a,b)=>a.id-b.id).slice(-60))}
  if(D.logrosVistos)LS.set('logrosVistos',[...new Set([...LS.get('logrosVistos',[]),...JSON.parse(D.logrosVistos)])]);
  if(D.brillantes){const cur=LS.get('brillantes',[]);for(const x of JSON.parse(D.brillantes))if(!cur.some(y=>y.key===x.key&&y.i===x.i))cur.push(x);LS.set('brillantes',cur.sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(-80))}
  if(D.habilidades){const cur=LS.get('habilidades',{g:[],k:{}}),inc=JSON.parse(D.habilidades);if((inc.g||[]).length>(cur.g||[]).length)LS.set('habilidades',inc)}
  for(const k of SAVE_KEYS)if(!['historial','puzzles','repertorio','partidasBot','logros','logrosVistos','brillantes','habilidades','entrenos',...PROG_KEYS].includes(k)&&D[k]!=null)localStorage.setItem(k,D[k]);
  updPuzBtn();showStats();$('iomsg').textContent=`Importado: ${nh} partidas y ${np} puzzles nuevos. Recarga la página para aplicar los ajustes.`}
  catch(e){$('iomsg').textContent='Ese archivo no parece una exportación del analizador.'}};fr.readAsText(file)}
// ---------- Todas mis partidas (resumen de cientos de partidas, sin analizarlas) ----------
function openingOfPgn(pgn){const body=pgn.replace(/\[[^\]]*\]/g,'').replace(/\{[^}]*\}/g,'').replace(/\d+\.(\.\.)?/g,' ');
  const g=new Chess();let t=OT,named=null;for(const tk of body.split(/\s+/).filter(Boolean).slice(0,30)){if(/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tk))break;
    const m=g.move(tk,{sloppy:true});if(!m)break;const u=m.from+m.to+(m.promotion||'');if(!t.ch[u])break;t=t.ch[u];if(t.name)named=t}
  return named?esName(named.name.split(':')[0]):'Sin nombre'}
// trae las partidas de todos tus perfiles (Chess.com y Lichess) a una sola lista
async function importAll(onProg){const PF=LS.get('perfiles',{})||{},raw0=(localStorage.getItem('miPerfil')||'').replace(/^"|"$/g,'').trim();
  const list=['cc','li'].filter(k=>PF[k]).map(k=>(k==='li'?'li:':'')+PF[k]);if(!list.length&&raw0)list.push(raw0);
  if(!list.length)throw new Error('Primero guarda tu usuario en el panel "Partidas".');
  const T=LS.get('todas',{user:'',g:{},done:[]}),sig=list.join('|');
  if(T.user!==sig&&!(T.user&&sig.split('|').includes(T.user))){T.g={};T.done=[]}
  T.user=sig;if(T.v!==3){T.v=3;T.done=[]}
  for(const raw of list){const li=raw.startsWith('li:'),u=li?raw.slice(3):raw,lc=u.toLowerCase();
  if(li){onProg('Descargando tus partidas de Lichess (puede tardar un minuto)…');
    const r=await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(u)}?max=2000&moves=true&opening=true&accuracy=true`,{headers:{Accept:'application/x-ndjson'}});
    if(r.status===429)throw new Error('Lichess pide esperar un minuto.');if(!r.ok)throw new Error('Lichess respondió con un error ('+r.status+').');
    for(const l of (await r.text()).split('\n')){let g;try{g=JSON.parse(l)}catch(e){continue}
      if(!g||(g.variant&&g.variant!=='standard')||['aborted','noStart','created','started'].includes(g.status))continue;
      const pw=g.players&&g.players.white,c=pw&&pw.user&&pw.user.name.toLowerCase()===lc?'w':'b',P=g.players[c==='w'?'white':'black']||{};
      const t=Math.round((g.createdAt||0)/1000);
      T.g['li'+g.id]={t,c,r:g.winner?(g.winner===(c==='w'?'white':'black')?'v':'d'):'t',op:g.opening?esName(g.opening.name.split(':')[0]):'Sin nombre',tc:g.speed||'',e:g.status==='outoftime'&&g.winner?(g.winner===(c==='w'?'white':'black')?'g':'p'):'',me:P.rating||null,acc:P.analysis&&P.analysis.accuracy!=null?P.analysis.accuracy:null,mv:(g.moves||'').split(' ').slice(0,16).join(' ')}}
  }else{const a=await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(u)}/games/archives`);
    if(a.status===404)throw new Error('No encontré ese usuario en Chess.com.');if(!a.ok)throw new Error('Chess.com respondió con un error ('+a.status+').');
    const arch=(await a.json()).archives||[];let k=0;
    for(const url of arch){k++;const cur=k>=arch.length-1;if(!cur&&T.done.includes(url))continue;
      onProg(`Descargando mes ${k} de ${arch.length}…`);
      const r=await fetch(url);if(!r.ok)continue;
      for(const g of (await r.json()).games||[]){if(!g.pgn||(g.rules&&g.rules!=='chess'))continue;
        const c=g.white.username.toLowerCase()===lc?'w':'b',P=c==='w'?g.white:g.black;
        T.g[g.url]={t:g.end_time,c,r:P.result==='win'?'v':DRAWS.includes(P.result)?'t':'d',op:openingOfPgn(g.pgn),tc:g.time_class||'',e:P.result==='timeout'?'p':(c==='w'?g.black:g.white).result==='timeout'?'g':'',me:P.rating||null,acc:g.accuracies?g.accuracies[c==='w'?'white':'black']:null,mv:pgnMoves(g.pgn)}}
      if(!cur&&!T.done.includes(url))T.done.push(url);LS.set('todas',T)}}
  }
  LS.set('todas',T);ratTodas();return Object.keys(T.g).length}
function allGamesHtml(){const T=LS.get('todas',null),H=histCuenta();
  const btn=`<div class="row"><button type="button" class="pri" data-io="all">📥 ${T?'Actualizar':'Importar'} todas mis partidas</button><span class="msg" id="allmsg">${T?'':'Trae todas tus partidas de Chess.com o Lichess (solo resultados, sin analizarlas) para ver tendencias.'}</span></div>`;
  if(!T||!Object.keys(T.g).length)return '<h3>Todas mis partidas</h3>'+btn;
  const G=Object.values(T.g).sort((a,b)=>a.t-b.t),N=G.length,pc=(a,b)=>b?Math.round(a/b*100):0;
  const cnt=L=>({n:L.length,v:L.filter(g=>g.r==='v').length,t:L.filter(g=>g.r==='t').length,d:L.filter(g=>g.r==='d').length});
  let h='<h3>Todas mis partidas</h3>'+btn;const A=cnt(G),W=cnt(G.filter(g=>g.c==='w')),B=cnt(G.filter(g=>g.c==='b'));
  h+=`<div class="kpi"><div><b>${N}</b><span>partidas</span></div><div><b>${pc(A.v,N)}%</b><span>victorias (${A.v} / ${A.t} / ${A.d})</span></div><div><b>${pc(W.v,W.n)}%</b><span>ganas con blancas</span></div><div><b>${pc(B.v,B.n)}%</b><span>ganas con negras</span></div></div>`;
  // por mes
  const M={};for(const g of G){const k=new Date(g.t*1000).toISOString().slice(0,7);(M[k]||(M[k]={L:[],acc:[],me:null})).L.push(g);if(g.acc!=null)M[k].acc.push(g.acc);if(g.me)M[k].me=g.me}
  for(const x of H){const k=(x.date||'').slice(0,7);if(M[k])M[k].acc.push(x.acc)}
  const ms=Object.keys(M).sort().slice(-18),Wd=600,Ht=170,X=i=>ms.length>1?40+i/(ms.length-1)*(Wd-60):Wd/2;
  const wr=ms.map(k=>{const c=cnt(M[k].L);return pc(c.v,c.n)}),ac=ms.map(k=>M[k].acc.length?M[k].acc.reduce((a,b)=>a+b,0)/M[k].acc.length:null);
  const Y=v=>Ht-22-v/100*(Ht-40);
  h+='<h3>Mes a mes</h3><svg viewBox="0 0 '+Wd+' '+Ht+'" style="width:100%;height:auto;max-height:200px">'+[0,50,100].map(v=>`<line x1="40" x2="${Wd}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".15"/><text x="8" y="${Y(v)+4}" font-size="11" fill="currentColor" opacity=".6">${v}</text>`).join('')+
    ms.map((k,i)=>{const w=Math.max(6,(Wd-60)/ms.length-6);return `<rect x="${X(i)-w/2}" y="${Y(wr[i])}" width="${w}" height="${Y(0)-Y(wr[i])}" fill="#4f8fd0" opacity=".55"><title>${k}: ${wr[i]}% de victorias en ${M[k].L.length} partidas</title></rect><text x="${X(i)}" y="${Ht-6}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${k.slice(2).replace('-','/')}</text>`}).join('')+
    (ac.some(v=>v!=null)?`<polyline fill="none" stroke="var(--ok)" stroke-width="2.5" points="${ac.map((v,i)=>v==null?'':X(i)+','+Y(v)).filter(Boolean).join(' ')}"/>`+ac.map((v,i)=>v==null?'':`<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="var(--ok)"><title>${ms[i]}: precisión media ${v.toFixed(1)}</title></circle>`).join(''):'')+
    '</svg><p class="msg"><span style="color:#4f8fd0">■</span> % de partidas ganadas · <span style="color:var(--ok)">●</span> precisión media (de las partidas analizadas aquí o en Chess.com/Lichess)</p>';
  // aperturas que más pierdes
  const O={};for(const g of G)(O[g.op]||(O[g.op]=[])).push(g);
  const op=Object.entries(O).filter(([k,L])=>L.length>=3&&k!=='Sin nombre').map(([k,L])=>[k,cnt(L)]);
  const lose=op.slice().sort((a,b)=>b[1].d/b[1].n-a[1].d/a[1].n||b[1].n-a[1].n).slice(0,6);
  if(lose.length){h+='<h3>Aperturas donde más pierdes</h3>'+lose.map(([k,c])=>`<div class="bar" title="${c.v} ganadas / ${c.t} tablas / ${c.d} perdidas"><span>${esc(k)}</span><i style="width:${pc(c.d,c.n)*.6}%;background:var(--bad)"></i><span>pierdes ${pc(c.d,c.n)}% (${c.n} partidas)</span></div>`).join('');
    h+='<p class="msg">Con pocas partidas estos números cambian mucho. Para elegir qué aprender, mira la pestaña "Mis aperturas".</p>'}
  // por ritmo
  const TC={bullet:'Bala',blitz:'Blitz',rapid:'Rápida',daily:'Diaria',classical:'Clásica',correspondence:'Por correspondencia',ultraBullet:'Ultrabala'};const R={};for(const g of G)(R[g.tc]||(R[g.tc]=[])).push(g);
  h+='<h3>Por ritmo de juego</h3>'+Object.entries(R).sort((a,b)=>b[1].length-a[1].length).map(([k,L])=>{const c=cnt(L),last=L.filter(g=>g.me).slice(-1)[0];return `<div class="bar"><span>${esc(TC[k]||k||'?')}</span><i style="width:${pc(c.v,c.n)*.6}%"></i><span>ganas ${pc(c.v,c.n)}% de ${c.n}${last?` · elo ${last.me}`:''}</span></div>`}).join('');
  return h}
function showStats(){
  const H=histCuenta().sort((a,b)=>a.date.localeCompare(b.date));
  const B=$('sbody');
  const io=`<div class="row io"><button type="button" data-io="exp" title="Descarga un archivo con tus puzzles, estadísticas, logros, repertorio y ajustes">⬇ Exportar mis datos</button><button type="button" data-io="imp" title="Carga un archivo exportado desde otro computador">⬆ Importar datos</button><span class="msg" id="iomsg"></span></div>`;
  if(!H.length){B.innerHTML=weekly()+io+allGamesHtml()+'<p>Todavía no hay partidas analizadas. Cada partida que analices se guarda aquí automáticamente.</p>';$('stats').classList.remove('hid');return}
  const avg=H.reduce((s,g)=>s+g.acc,0)/H.length,w=H.filter(g=>g.r==='victoria').length,dr=H.filter(g=>g.r==='tablas').length,l=H.filter(g=>g.r==='derrota').length;
  let h=weekly()+io+`<h3>Desde el principio</h3><div class="kpi"><div><b>${H.length}</b><span>partidas analizadas</span></div><div><b>${avg.toFixed(1)}</b><span>precisión media</span></div><div><b>${w} / ${dr} / ${l}</b><span>victorias / tablas / derrotas</span></div></div>`;
  // precisión en el tiempo
  const L=H.slice(-40),W=600,Ht=160;
  const pts=L.map((g,i)=>[L.length>1?i/(L.length-1)*(W-40)+30:W/2,Ht-10-(g.acc/100)*(Ht-30)]);
  h+=`<h3>Tu precisión partida a partida</h3><svg viewBox="0 0 ${W} ${Ht}" style="width:100%;height:auto;max-height:200px">`+
    [25,50,75,100].map(v=>{const y=Ht-10-(v/100)*(Ht-30);return `<line x1="30" x2="${W}" y1="${y}" y2="${y}" stroke="currentColor" opacity=".15"/><text x="0" y="${y+4}" font-size="11" fill="currentColor" opacity=".6">${v}</text>`}).join('')+
    `<polyline fill="none" stroke="var(--ok)" stroke-width="2.5" points="${pts.map(p=>p.join(',')).join(' ')}"/>`+
    pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${L[i].r==='victoria'?'var(--ok)':L[i].r==='derrota'?'var(--bad)':'#999'}"><title>${esc(L[i].date)} vs ${esc(L[i].vs||'?')}${L[i].src?' · '+esc(L[i].src):''}: ${L[i].acc} (${L[i].r})</title></circle>`).join('')+'</svg><p class="msg">Verde: victoria · rojo: derrota · gris: tablas.</p>';
  // errores más repetidos (todas las partidas)
  const KA={};for(const g of H)for(const k in (g.kinds||{}))KA[k]=(KA[k]||0)+g.kinds[k];
  const ks=Object.entries(KA).filter(([k])=>KINDS[k]).sort(kOrden).slice(0,5);
  if(ks.length){const m=Math.max(...ks.map(x=>x[1]));h+='<h3>Tus errores más repetidos</h3>'+ks.map(([k,v])=>`<div class="bar" title="${esc(KINDS[k][1])}"><span>${KINDS[k][0]}</span><i style="width:${v/m*50}%"></i><span>${v}</span></div>`).join('')}
  // aperturas
  const F={};for(const g of H){const f=F[g.fam]||(F[g.fam]={n:0,w:0,d:0,l:0,acc:0});f.n++;f.acc+=g.acc;if(g.r==='victoria')f.w++;else if(g.r==='tablas')f.d++;else if(g.r==='derrota')f.l++}
  h+='<h3>Cómo te va en cada apertura</h3><div style="overflow-x:auto"><table><tr><th>Apertura</th><th class="n">Partidas</th><th class="n">G / T / P</th><th class="n">% victorias</th><th class="n">Precisión</th></tr>'+
    Object.entries(F).sort((a,b)=>b[1].n-a[1].n).map(([k,f])=>`<tr><td>${esc(k)}</td><td class="n">${f.n}</td><td class="n">${f.w} / ${f.d} / ${f.l}</td><td class="n">${Math.round(f.w/f.n*100)}%</td><td class="n">${(f.acc/f.n).toFixed(1)}</td></tr>`).join('')+'</table></div>';
  // fases
  const E={apertura:0,'medio juego':0,final:0};for(const g of H)for(const k in E)E[k]+=g.errs[k]||0;
  const mx=Math.max(1,...Object.values(E)),worst=Object.entries(E).sort((a,b)=>b[1]-a[1])[0][0];
  const LG=H.slice(-15),MX=Math.max(1,...LG.map(g=>(g.errs.apertura||0)+(g.errs['medio juego']||0)+(g.errs.final||0))),PC={apertura:'#4f8fd0','medio juego':'#e0a030',final:'#c0504d'};
  h+='<h3>Errores por fase, partida a partida</h3><svg viewBox="0 0 600 150" style="width:100%;height:auto;max-height:170px">'+LG.map((g,k)=>{let y=130,o='';const x=30+k*(560/LG.length),w=Math.max(8,560/LG.length-8);
    for(const f of ['apertura','medio juego','final']){const v=g.errs[f]||0,hh=v/MX*110;if(v){y-=hh;o+=`<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${PC[f]}"><title>${esc(g.date)} · ${f}: ${v}</title></rect>`}}
    return o+`<text x="${x+w/2}" y="145" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${esc(g.date.slice(5))}</text>`}).join('')+'</svg>'+
    `<p class="msg"><span style="color:${PC.apertura}">■</span> apertura · <span style="color:${PC['medio juego']}">■</span> medio juego · <span style="color:${PC.final}">■</span> final</p>`;
  h+='<h3>¿En qué fase fallas más?</h3>'+Object.entries(E).map(([k,v])=>`<div class="bar"><span>${k[0].toUpperCase()+k.slice(1)}</span><i style="width:${v/mx*60}%"></i><span>${v} errores (${(v/H.length).toFixed(1)} por partida)</span></div>`).join('')+
    `<p>Donde más fallas es en <b>${worst}</b>.${worst==='apertura'?' Practica tus aperturas en el panel "Aperturas".':worst==='final'?' Repasa finales básicos: rey y peón, torres.':' Haz los puzzles de tus errores para entrenar la táctica.'}</p>`;
  h=h.replace('<h3>Desde el principio</h3>',allGamesHtml()+'<h3>Partidas analizadas aquí</h3>');
  B.innerHTML=h;$('stats').classList.remove('hid');
}
async function explainIA(i){
  if(!an||i<0)return;an.ia=an.ia||{};
  const p=$('coach').querySelector('.say');const h=hist[i],m=an.moves[i],c=CATS[m.cat];
  p.innerHTML='<p>Pensando cómo explicártelo… (la IA de tu computador puede tardar unos segundos)</p>';
  const mine=h.color===(flipped?'b':'w');
  const ex=explain(i),why=mine?(m.isBest?[]:whyBest(i)):(i+1<hist.length&&an.pos[i+1].best?(()=>{try{return whyBest(i+1)}catch(e){return []}})():[]);
  const rep=an.pos[i+1].best&&uciToSan(fens[i+1],an.pos[i+1].best);
  const fmtTxt=JERGA
  ?`Puedes usar términos de ajedrez (evaluación, desarrollo, horquilla, clavada, pieza colgada, iniciativa, tempo, casilla débil), pero explica cada uno entre paréntesis la primera vez, porque el alumno los está aprendiendo.`
  :`Habla en lenguaje muy simple, como a un amigo que está aprendiendo: nada de jerga de ajedrez (si es imprescindible, explícala en palabras normales) y nada de números de evaluación ni porcentajes.`;
  const prompt=`Eres un entrenador de ajedrez amable que habla español de Latinoamérica y tutea. Tu alumno es principiante o intermedio (800 a 1200 de Elo).
${mine?`Explícale su jugada usando EXACTAMENTE este formato de 3 líneas, sin títulos extra ni listas:
Veredicto: (una frase corta: ¿la jugada es buena, floja o un error, y por qué importa?)
Qué pasa: (una o dos frases con la razón concreta: qué pieza queda mal, qué amenaza tiene el rival, o qué oportunidad se pierde)
Mejor era ${es(m.bestSan||'…')}: (una o dos frases con la idea de esa jugada, en palabras sencillas)
${m.isBest?'Como la jugada fue la mejor, en "Qué pasa" explica qué consigue y en la tercera línea escribe "Mejor era: esta misma, bien jugado".':''}`
:`La jugada la hizo SU RIVAL, no el alumno. Habla del rival en tercera persona ("tu rival") y al alumno de tú. Lo importante es qué puede hacer el alumno ahora. Usa EXACTAMENTE este formato de 3 líneas, sin títulos extra ni listas:
Veredicto: (una frase corta: ¿la jugada del rival es buena, floja o un error?)
Qué pasa: (una o dos frases: qué deja o qué permite la jugada del rival)
Tu mejor respuesta, ${es(rep||'…')}: (una o dos frases con la idea de esa jugada para el alumno, en palabras sencillas)`}
${fmtTxt}
Usa SOLO los datos de abajo: no inventes jugadas, amenazas ni variantes. Si la línea explicada tiene una táctica (horquilla, clavada, jaque descubierto, mate), nómbrala y explica en palabras sencillas por qué funciona. Usa notación española (R rey, D dama, T torre, A alfil, C caballo).

Datos de Stockfish:
- Posición antes de la jugada (FEN): ${fens[i]}
- Juega: ${h.color==='w'?'blancas':'negras'} (${mine?'el alumno':'el rival del alumno'})
- Jugada: ${es(h.san)}. Clasificación: ${c[1]}.
- Evaluación antes: ${fmt(an.pos[i].cp,an.pos[i].sc)}; después: ${fmt(an.pos[i+1].cp,an.pos[i+1].sc)} (positivo = ventaja de blancas).
- Mejor jugada según Stockfish ${mine?'para el alumno':'para el rival'}: ${es(m.bestSan||'')}. Línea: ${sanLine(fens[i],an.pos[i].pv,6)}.
${rep?`- Mejor respuesta ${mine?'del rival':'del alumno'} a la jugada hecha: ${es(rep)}. Línea: ${sanLine(fens[i+1],an.pos[i+1].pv,5)}.`:''}
- Línea explicada jugada a jugada (desde el punto de vista del alumno): ${(()=>{try{const N=mine?narrate(fens[i],an.pos[i].pv,h.color):narrate(fens[i+1],an.pos[i+1].pv,h.color==='w'?'b':'w');return plain(N.steps.map(x=>x.text).join(' ')+' '+N.summary)}catch(e){return ''}})()}
- Hechos detectados: ${mine?plain(ex.L.join(' '))+(!ex.B&&why.length?' La mejor jugada era mejor porque '+plain(why.join('; '))+'.':''):(why.length?`La mejor respuesta del alumno es buena porque ${plain(why.join('; '))}.`:'')}`;
  try{
    const r=await fetch(NAT+'/explicar',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({prompt})}).then(r=>r.json());
    if(r.error)throw new Error(r.error);
    const txt=esc(r.texto.replace(/\*\*/g,'').replace(/^#+\s*/gm,'').trim()).replace(/^(Veredicto:|Qué pasa:|Mejor era[^:]*:|Tu mejor respuesta[^:]*:)/gm,'<b>$1</b>').replace(/\n+/g,'<br>');
    an.ia[i+(JERGA?'j':'')]=txt;if(idx-1===i&&!view)$('coach').querySelector('.say').innerHTML=`<p>${txt}</p>`;
  }catch(e){p.innerHTML=`<p>No pude usar la IA (${esc(e.message||e)}). Revisa que Ollama esté abierto. Mientras tanto, la explicación normal sigue en el panel de la derecha.</p>`}
}
function attachCur(){const say=$('coach').querySelector('.say');if(!say||!an||say.contains(CUR))return;
  if(game||gs||say.classList.contains('pz')||say.closest('.gm'))return;
  if(idea){CUR.remove();return}
  if(view&&view.trying&&!prac&&!(trySt&&(trySt.explore||trySt.puzzle))){CUR.remove();return}
  if(trySt&&(trySt.explore||trySt.puzzle)||prac)return;
  const hr=document.createElement('hr');say.append(hr,CUR)}
function backToGame(){if(game&&!game.lesson){olTok++;resumeGame();return}olTok++;const f=document.createElement('button');f.dataset.c='pback';f.style.display='none';$('coach').appendChild(f);f.click();f.remove();
  for(const d of ['drawer','odrawer']){const e=$(d);if(e&&!e.classList.contains('pinned'))e.classList.remove('open')}
  trySt=null;flipped=myColorFlip();go(idx)}
function myColorFlip(){return typeof flippedGame==='boolean'?flippedGame:flipped}
// durante la partida con el entrenador, las flechas recorren ESA partida (solo para mirar) y no la analizada antes
function gameNav(i){const G=game,g=new Chess(G.fen0),F=[g.fen()],M=[];for(const x of G.sans){const m=g.move(x,{sloppy:true});if(!m)break;M.push(m);F.push(g.fen())}
  const last=F.length-1,cur=G.pk==null?last:G.pk;i=Math.max(0,Math.min(last,i));if(i===cur)return;
  if(G.pk==null){G.liveV=view;G.liveT=trySt}
  if(i===last){view=G.liveV;trySt=G.liveT;G.pk=null;G.liveV=G.liveT=null}
  else{G.pk=i;trySt=null;view={fen:F[i],hl:i?M[i-1]:null,marks:{},arrows:'',preview:true}}
  draw();syncGamePanel();if(i-cur===1)animate(M[cur].from,M[cur].to,M[cur]);else if(cur-i===1)animate(M[i].to,M[i].from,null)}
function go(i){if(game){gameNav(i);return}if(inSetup())return;PZN='';view=null;prac=null;idea=null;gs=null;if(game){game=null;trySt=null}const old=idx;idx=Math.max(0,Math.min(fens.length-1,i));draw();
  if(idx-old===1)animate(hist[old].from,hist[old].to,hist[old]);
  else if(old-idx===1)animate(hist[idx].to,hist[idx].from,null)}
function runSlide(S,img){const size=$('board').clientWidth/8,[x1,y1]=sqXY(S.f),[x2,y2]=sqXY(S.t);
  // la casilla de destino se pone por encima de todas las demás mientras la pieza viaja
  const cell=img.closest('.sq');cell.style.zIndex=10;img.style.zIndex=10;
  // la pieza comida se queda en su casilla hasta que la otra le llega encima (el tablero ya se dibujó sin ella)
  if(S.cap){const left=S.ms*TOQUE-(S.p||0),cc=left>0&&document.querySelector(`[data-sq="${S.cap.sq}"]`);
    if(cc){const g=document.createElement('img');g.className='pcg';g.alt='';g.src=S.cap.src;cc.appendChild(g);setTimeout(()=>g.remove(),left)}}
  const a=img.animate([{translate:`${(x1-x2)*size}px ${(y1-y2)*size}px`},{translate:'0px 0px'}],{duration:S.ms,easing:S.suave?'cubic-bezier(.4,0,.2,1)':'ease-out'});
  // empieza a correr en el segundo cuadro: Firefox cuenta el tiempo desde el cuadro anterior, y si la página estaba ocupada
  // daba por hecha parte de la animación (o toda) antes de mostrarla
  a.pause();a.currentTime=Math.min(S.ms,S.p||0);S.a=a;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(S.a===a)a.play()}));
  a.onfinish=()=>{if(S.a!==a)return;cell.style.zIndex='';const i=SLIDES.indexOf(S);if(i>=0)SLIDES.splice(i,1);if(img.isConnected&&!S.suave)settle(img)}}
// S.p es lo que la animación alcanzó a avanzar en pantalla. No se mide con el reloj: si la computadora se queda pensando
// justo después de la jugada, el reloj corre sin que se haya visto nada y la pieza aparecía de golpe
function resumeSlides(){
  for(let i=SLIDES.length-1;i>=0;i--){const S=SLIDES[i];S.p=S.a&&S.a.currentTime||0;const img=S.p<S.ms-15&&document.querySelector(`[data-sq="${S.t}"] .pc`);
    if(!img||img.alt!==S.alt){SLIDES.splice(i,1);continue}runSlide(S,img)}}
function jaqueQuita(){clearTimeout(JAQT);JAQ=null;document.querySelectorAll('#board .jaq').forEach(e=>{const c=e.parentNode;c.style.zIndex='';e.remove();const k=c.querySelector('.pc');if(k)k.getAnimations().forEach(a=>{if(a.id==='jaq')a.cancel()})})}
// color = el del rey en jaque; espera = ms hasta que la pieza que da jaque llega a su casilla
function jaqueFx(color,espera){jaqueQuita();if(!LS.get('animJaque',true))return;
  const J={rey:color==='w'?'K':'k',fen:fenVista(),a:null};JAQT=setTimeout(()=>{if(fenVista()!==J.fen)return;JAQ=J;jaquePon()},espera||0)}
function jaquePon(){const J=JAQ,img=J.fen===fenVista()&&document.querySelector(`#board .pc[alt="${J.rey}"]`);if(!img){JAQ=null;return}
  const p=J.a&&J.a.currentTime||0,cell=img.closest('.sq'),e=document.createElement('span');e.className='jaq';
  // por encima de las casillas vecinas, pero por debajo de la pieza que se esté deslizando (10)
  if(!cell.style.zIndex)cell.style.zIndex=1;cell.insertBefore(e,img);if(window.b3Jaque)b3Jaque();
  img.animate(JAQR,{duration:JAQMS,id:'jaq'}).currentTime=p;const a=J.a=e.animate(JAQK,{duration:JAQMS});a.currentTime=p;a.onfinish=()=>{if(JAQ===J&&J.a===a)jaqueQuita()}}
function raNota(t){if(RAA&&performance.now()-RAA.t0<1500)RAA.r.ev.push(Math.round(performance.now()-RAA.t0)+'ms '+t)}
function raGuarda(){while(RANI.length>80)RANI.shift();try{sessionStorage.setItem('regAnim',JSON.stringify(RANI))}catch(e){}}
function raSuceso(t){RANI.push({h:new Date().toLocaleTimeString('es'),x:t});raGuarda()}
function raJugada(m,ms){const G=game,b3=window.__b3&&__b3().active,r={h:new Date().toLocaleTimeString('es'),n:G.sans.length,j:m.san,ms,v:vmovKey(),b3:b3?1:0,ini:null,c:0,ev:[]},A={r,t0:performance.now(),nf:0};
  RAA=A;RANI.push(r);if(document.hidden)r.ev.push('pestaña oculta');if(PREQ.length)r.ev.push('premovimientos en cola: '+PREQ.length);
  const paso=()=>{const t=performance.now()-A.t0;if(RAA!==A||t>1500){if(RAA===A)RAA=null;raGuarda();return}
    A.nf++;if(r.ini==null)r.ini=Math.round(t);let se=false;
    if(b3)se=__b3().mueve(m.to);else{const i=document.querySelector(`[data-sq="${m.to}"] .pc`),x=i&&getComputedStyle(i).translate;se=!!x&&x!=='none'&&!/^0px( 0px)?$/.test(x)}
    if(se)r.c++;else if(r.c&&!r.fin)r.fin=Math.round(t);requestAnimationFrame(paso)};requestAnimationFrame(paso)}
function raTexto(){const q=k=>{try{return localStorage.getItem(k)}catch(e){return '?'}},b=window.__b3?__b3():{};
  return ['Registro de animaciones, Jaque y Mate v'+APPVER,`velMov=${q('velMov')} estMov=${q('estMov')} animMov=${q('animMov')} gvel=${q('gvel')} sinParar=${q('sinParar')} premove=${q('premove')} vista=${b.active?'3D':'2D'} b3d=${document.body.classList.contains('b3d')} falla3D=${!!b.failed}`,
    `reducirMovimiento=${matchMedia('(prefers-reduced-motion: reduce)').matches} núcleos=${navigator.hardwareConcurrency} pantalla=${innerWidth}x${innerHeight}@${devicePixelRatio} ${navigator.userAgent}`,
    ...RANI.map(r=>r.x?`${r.h} * ${r.x}`:`${r.h} jugada ${r.n} ${r.j}: ${!r.ms?'INSTANTÁNEA':r.c<3?'NO SE VIO':'bien'} | cuadros ${r.c}, primero a ${r.ini}ms, fin ${r.fin||'-'}ms, dura ${r.ms}ms, ${r.v}, ${r.b3?'3D':'2D'}${r.ev.length?' | '+r.ev.join('; '):''}`)].join('\n')}
// desliza la pieza desde la casilla de origen hasta la de destino
function animate(from,to,m){
  const drop=DROP&&m&&DROP.from===from&&DROP.to===to;DROP=null;
  // no depende de "reducir animaciones" del sistema: el ahorro de batería del celular lo activa solo y entonces las jugadas
  // del rival aparecían de golpe. Se cambia en Ajustes (Movimiento de las piezas).
  SLIDES.length=0;
  const suave=emovKey()==='suave',b3=document.body.classList.contains('b3d'),ev=sndOf(m);
  const ms=VMOV[vmovKey()][suave?'suave':'clasico'][game&&m&&m.color&&m.color!==game.color?1:0];
  const llega=suave&&ms&&!drop?ms*(b3?B3EXTRA:1)*TOQUE:0;if(llega)setTimeout(()=>play(ev),llega);else play(ev);
  // el mate ya tiene su propia insignia sobre el rey
  if(m&&/\+/.test(m.san||''))jaqueFx(m.color==='w'?'b':'w',llega);else jaqueQuita();
  if(game&&m&&m.color&&m.color!==game.color&&!game.online&&!(typeof LV!=='undefined'&&LV&&LV.v===view)&&game.pk==null)raJugada(m,ms);else raNota('otra animación: '+(m?m.san:from+to));
  if(!ms)return;
  const slide=(f,t,cap)=>{const img=document.querySelector(`[data-sq="${t}"] .pc`);if(!img)return;
    const S={f,t,ms,suave,cap,alt:img.alt,p:0};SLIDES.push(S);runSlide(S,img)};
  // en 3D las capturas las anima el propio tablero 3D
  const cap=suave&&!b3&&m&&m.captured?{sq:m.flags.includes('e')?to[0]+from[1]:to,src:PIECES[(m.color==='w'?'b':'w')+m.captured.toUpperCase()]}:null;
  if(drop){const img=document.querySelector(`[data-sq="${to}"] .pc`);if(img)settle(img)}else slide(from,to,cap);
  if(m&&m.flags.includes('k'))slide('h'+m.from[1],'f'+m.from[1]);
  if(m&&m.flags.includes('q'))slide('a'+m.from[1],'d'+m.from[1]);
}
function saveP(){LS.set('perfiles',PERF);me=PERF.cc||(PERF.li?'li:'+PERF.li:'');try{me?localStorage.setItem('miPerfil',me):localStorage.removeItem('miPerfil')}catch(e){}}
// "Mis partidas": con los dos perfiles junta las partidas de ambos sitios, ordenadas por fecha
function mine(){const k=myNames();if(!k.length)return;
  if(k.length>1)return search('mis',false,'both');
  site=k[0];$('site').value=site;$('user').value=PERF[site];search(PERF[site],false,site)}
// casillas "Agregar cuenta de Chess.com / Lichess" (en Partidas y en Inicio)
function acctBox(){return `<div class="acct"><div class="ah">Tus cuentas <small>Se guardan en este navegador; tus partidas se cargan solas al abrir.</small></div>`+['cc','li'].map(k=>PERF[k]
  ?`<div class="arow ok"><span class="src ${k}">${SITE[k]}</span><b>${esc(PERF[k])}</b><span class="aok">✓ agregada</span><button type="button" class="small" data-adel="${k}" title="Quitar esta cuenta">Quitar</button></div>`
  :`<form class="arow" data-aform="${k}"><span class="src ${k}">${SITE[k]}</span><input autocomplete="off" spellcheck="false" placeholder="Tu usuario de ${SITE[k]}" aria-label="Tu usuario de ${SITE[k]}"><button class="pri small">+ Agregar cuenta</button></form>`).join('')+
  (myNames().length?'<div class="arow"><button type="button" class="small" data-amine>📂 Ver mis partidas</button></div>':'')+'</div>'}
function acctRefresh(){document.querySelectorAll('.acct').forEach(el=>{const d=document.createElement('div');d.innerHTML=acctBox();el.replaceWith(d.firstChild)})}
function prof(){$('prof').innerHTML=acctBox();acctRefresh()}
// descarga las últimas partidas (máx. 40) y las deja con el mismo formato que las de Chess.com
async function fetchGames(u,site){
  if(site==='both'){const k=myNames(),R=await Promise.allSettled(k.map(s=>fetchGames(PERF[s],s)));
    const ok=R.filter(r=>r.status==='fulfilled');if(!ok.length)throw R[0].reason;
    return [].concat(...ok.map(r=>r.value)).sort((a,b)=>(b.end_time||0)-(a.end_time||0))}
  if(site==='li'){
    const r=await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(u)}?max=40&pgnInJson=true&clocks=true&evals=true&opening=false`,{headers:{Accept:'application/x-ndjson'},cache:'no-store'});
    if(r.status===404)throw new Error('No encontré ese usuario en Lichess.');
    if(r.status===429)throw new Error('Lichess pide esperar un minuto antes de volver a consultar.');
    if(!r.ok)throw new Error('Lichess respondió con un error ('+r.status+').');
    return (await r.text()).split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch(e){return null}})
      .filter(g=>g&&g.pgn&&(!g.variant||g.variant==='standard')&&!['aborted','noStart','created','started'].includes(g.status))
      .map(g=>{const P=c=>{const p=(g.players||{})[c]||{};return {username:p.user?p.user.name:p.aiLevel?'Stockfish nivel '+p.aiLevel:'Anónimo',rating:p.rating||'?',result:g.winner?(g.winner===c?'win':'lose'):'agreed'}};
        return {url:'https://lichess.org/'+g.id,pgn:g.pgn,white:P('white'),black:P('black'),time_class:g.speed||'',end_time:Math.round((g.lastMoveAt||g.createdAt||Date.now())/1000)}});
  }
  // Chess.com: pide directo el mes actual y el anterior, a la vez (antes primero pedía la lista de meses,
  // que Chess.com guarda en caché por horas: a comienzo de mes el mes nuevo ni aparecía)
  const base=`https://api.chess.com/pub/player/${encodeURIComponent(u)}/games/`;
  const ym=d=>d.getUTCFullYear()+'/'+String(d.getUTCMonth()+1).padStart(2,'0');
  const now=new Date(),months=[ym(now),ym(new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1)))];
  const month=async url=>{try{const r=await fetch(url,{cache:'no-store'});if(!r.ok)return null;
    return ((await r.json()).games||[]).filter(g=>g.pgn&&(!g.rules||g.rules==='chess')).reverse()}catch(e){return null}};
  const got=await Promise.all(months.map(m=>month(base+m)));
  let list=[].concat(...got.map(x=>x||[]));
  if(list.length>=40)return list;
  // pocas partidas en estos dos meses (o falló): busca en los meses anteriores con la lista de archivos
  const a=await fetch(base+'archives',{cache:'no-store'});
  if(a.status===404)throw new Error('No encontré ese usuario en Chess.com.');
  if(!a.ok){if(got.some(Boolean))return list;throw new Error('Chess.com respondió con un error ('+a.status+').')}
  const arch=((await a.json()).archives||[]).filter(url=>!months.some(m=>url.endsWith('/'+m)));
  for(const url of arch.slice(-3).reverse()){
    const gs=await month(url);if(!gs)continue;
    list.push(...gs);if(list.length>=40)break;
  }
  return list;
}
// la lista se guarda para mostrarla al instante la próxima vez que abras la página (LS 'listaPartidas' {u,s,g})
function gSide(g,u){const W=g.white.username.toLowerCase(),B=g.black.username.toLowerCase();if(W===u)return 'w';if(B===u)return 'b';
  const N=myNamesAll();return N.has(B)&&!N.has(W)?'b':'w'}
function showGames(u){const m=$('ccmsg');
  const nw=games.filter(g=>newUrls.has(g.url)).length;
  m.classList.remove('err');
  m.textContent=`${games.length} partidas recientes${nw?` · ${nw} ${nw>1?'nuevas':'nueva'}`:''}. Actualizado a las ${new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'})}.`;
  $('dtab').textContent=nw?`Partidas · ${nw} ${nw>1?'nuevas':'nueva'}`:'Partidas';$('dtab').classList.toggle('new',nw>0);
  $('games').innerHTML=games.map((g,i)=>{
    const me=gSide(g,u)==='b'?g.black:g.white;
    const res=me.result==='win'?'Ganada':['agreed','repetition','stalemate','insufficient','50move','timevsinsufficient'].includes(me.result)?'Tablas':'Perdida';
    const d=new Date(g.end_time*1000).toLocaleString('es',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
    return `<button data-g="${i}"${newUrls.has(g.url)?' class="newg"':''}>${newUrls.has(g.url)?'<span class="nb">Nueva</span> ':''}<b>${esc(g.white.username)}</b> (${esc(g.white.rating)}) vs <b>${esc(g.black.username)}</b> (${esc(g.black.rating)})<br><small>${srcTag(g.url)}${esc(res)} · ${esc(g.time_class)} · ${esc(d)}</small></button>`}).join('');
  markGames()}
async function search(u,quiet,s=site){
  if(refreshing){if(!quiet||u!==searched||s!==searchedSite)again=[u,s];if(!quiet||quiet==='btn'){if(quiet==='btn')again=[u,s];$('ccmsg').textContent='Buscando partidas nuevas…'}return}
  refreshing=true;
  const m=$('ccmsg'),btn=quiet==='btn';
  if(btn){m.classList.remove('err');m.textContent=m.textContent.replace(/ ?Actualizado a las.*$/,' ')+'Buscando partidas nuevas…'}
  if(!quiet||u!==searched||s!==searchedSite){
    const fresh=u!==searched||s!==searchedSite;searched=u;searchedSite=s;
    if(fresh){seenUrls=new Set();newUrls=new Set();games=[];$('games').innerHTML='';
      const c=LS.get('listaPartidas',null);
      if(c&&c.u===u&&c.s===s&&Array.isArray(c.g)&&c.g.length){games=c.g;games.forEach(g=>seenUrls.add(g.url));showGames(u)}}
    m.classList.remove('err');m.textContent=(games.length?m.textContent.replace(/ ?Actualizado a las.*$/,' '):'')+'Buscando partidas nuevas…';
  }
  try{
    let list=(await fetchGames(u,searchedSite)).slice(0,searchedSite==='both'?60:40).map(slimG);
    const first=seenUrls.size===0;
    for(const g of list)if(!seenUrls.has(g.url)){if(!first)newUrls.add(g.url);seenUrls.add(g.url)}
    games=list;
    if(!games.length){m.textContent='No hay partidas recientes para ese usuario.';$('games').innerHTML='';return}
    if(searchedSite==='both'||PERF[searchedSite]===u){LS.set('listaPartidas',{u,s:searchedSite,g:games});ratGames(games)}
    showGames(u);try{autoQueue()}catch(e){}
  }catch(err){if(!quiet||btn){m.classList.add('err');
    m.textContent=err instanceof TypeError?`No pude conectar con ${SITE[searchedSite]}. Revisa tu conexión, o usa la pestaña "Pegar PGN".`:err.message}}
  finally{refreshing=false;if(again){const [a,b]=again;again=null;search(a,a===searched&&b===searchedSite,b)}}
}
function pgnKey(pgn){if(pgnKeys.has(pgn))return pgnKeys.get(pgn);let k='';
  try{const c=new Chess();if(c.load_pgn(pgn.replace(/\{[^}]*\}/g,'').replace(/\r/g,'').trim(),{sloppy:true})){const h=c.header();k=c.history({verbose:true}).map(m=>m.from+m.to).join('').slice(0,400)+(h.White||'')+(h.Black||'')}}catch(e){}
  pgnKeys.set(pgn,k);return k}
function markGames(done){const box=$('games');if(!box||!games.length)return;const E=LS.get('estadoP',{});let ch=false,H=null;
  games.forEach((g,i)=>{const cur=!!CURPGN&&g.pgn===CURPGN;
    if(cur){const s=done||E[g.url]==='a'||(an&&an.moves)?'a':'v';if(E[g.url]!==s){E[g.url]=s;ch=true}}
    else if(!E[g.url]){if(!H)H=LS.get('historial',{});const k=pgnKey(g.pgn);if(k&&H[k]){E[g.url]='a';ch=true}}
    const b=box.querySelector(`button[data-g="${i}"]`);if(!b)return;b.classList.toggle('cur',cur);
    let t=b.querySelector('.gst');if(!t){t=document.createElement('span');b.prepend(t)}
    const s=E[g.url];t.className='gst '+(cur?'cur':s||'n');
    t.textContent=cur?'▶ La estás viendo'+(s==='a'?' · analizada':' · sin analizar'):s==='a'?'✓ Analizada':s==='v'?'👁 Vista, sin analizar':'● Sin ver';
    if(!cur&&s!=='a'){const A=autoState(g.url);if(A){t.className='gst '+A[0];t.textContent=A[1];t.title=A[2];return}}
    t.title=cur?'Esta es la partida que tienes abierta en el tablero':s==='a'?'Ya la analizaste':s==='v'?'La abriste pero no la analizaste':'Todavía no la abres'});
  if(ch)LS.set('estadoP',E);try{window.uxRefreshHome&&window.uxRefreshHome()}catch(e){}}
