function setCoach(k){if(!COACHES[k])return;LS.set('coach',k);AV=COACHES[k].svg.replace('<svg ',`<svg role="img" aria-label="${COACHES[k].n}" `)}
function showCoaches(){const cur=LS.get('coach','peon');
  puzSay(`<b>🎭 Elige a tu entrenador</b><div class="lessons">${Object.entries(COACHES).map(([k,c])=>`<button data-c="tcoach" data-k="${k}" class="coachb${k===cur?' pri':''}"><span class="cav">${c.svg}</span><span><b>${c.n}</b>${k===cur?' ✓':''}<br><span class="line">${c.d}</span></span></button>`).join('')}</div>`,'<button data-c="tmenu">Volver</button>')}
function dgGet(){const d=LS.get('diario',{});return d.d===today()?d:{d:today(),puz:0,game:0}}
function streak(){const r=LS.get('racha',{n:0,last:''});return r.last===today()||r.last===yday()?r.n:0}
function dg(k,n){const d=dgGet(),was=d.puz>=GOAL.puz&&d.game>=GOAL.game;d[k]=(d[k]||0)+(n||1);LS.set('diario',d);
  const done=d.puz>=GOAL.puz&&d.game>=GOAL.game;
  if(done&&!was){const r=LS.get('racha',{n:0,last:''});if(r.last!==today()){r.n=r.last===yday()?r.n+1:1;r.last=today();r.best=Math.max(r.best||0,r.n);LS.set('racha',r)}
    setTimeout(()=>{sfx('ok');const p=$('coach').querySelector('.say p');if(p)p.insertAdjacentHTML('beforeend',` <span class="line">🔥 ¡Metas de hoy cumplidas! Racha: ${streak()} ${streak()>1?'días':'día'}.</span>`)},700)}
  updTrainBtn()}
function updTrainBtn(){const s=streak(),d=dgGet(),ok=d.puz>=GOAL.puz&&d.game>=GOAL.game;
  $('trainbtn').innerHTML=`Entrenar${s?` <span class="strk${ok?'':' pend'}">🔥${s}</span>`:''}`;
  $('trainbtn').title=`Hoy: ${Math.min(d.puz,GOAL.puz)}/${GOAL.puz} puzzles · ${Math.min(d.game,GOAL.game)}/${GOAL.game} partida (jugada o analizada)${ok?' ✓':''}`}
function showTrain(){game=null;gs=null;prac=null;trySt=null;view=null;draw();
  const d=dgGet(),s=streak(),r=LS.get('racha',{});
  puzSay(`<b>🔥 Racha: ${s} ${s===1?'día':'días'}</b>${r.best?` <span class="line">(récord ${r.best})</span>`:''}<br>Hoy: 🧩 puzzles ${bar(d.puz,GOAL.puz)} · ♟ partida ${bar(d.game,GOAL.game)}
  <div class="lessons tgrid"><button class="pri" data-c="entreno">⏱ Entrenamiento de 10 minutos</button><button data-c="tplay">🎓 Jugar con el entrenador (en vivo)</button><button data-c="ejlista">⭐ Ejercicios por secciones</button><button data-c="ttemas">🧩 Puzzles por tema</button><button data-c="tdia">📅 Puzzle del día</button><button data-c="tpath">🗺 Camino de puzzles</button><button data-c="tduel">⚔ Duelo de puzzles</button><button data-c="mates">👑 Prepara el mate</button><button data-c="tles">📘 Lecciones de táctica</button><button data-c="trush">⏱ Puzzle Rush (3 min)</button><button data-c="tthr">🛡 ¿Qué amenaza?</button><button data-c="tvis">📍 Encuentra la casilla</button><button data-c="tblind">🙈 A ciegas</button><button data-c="tcoaches">🎭 Elegir entrenador</button></div>`,'')}
function lpPick(f,target,avoid){const done=new Set(LS.get('lpdone',[])),av=avoid||new Set();
  let pool=LP.filter(p=>f(p)&&!av.has(p[0]));const fresh=pool.filter(p=>!done.has(p[0]));if(fresh.length)pool=fresh;
  if(!pool.length)return null;
  for(const w of [120,250,450,9999]){const c=pool.filter(p=>Math.abs(p[3]-target)<=w);if(c.length)return c[Math.floor(Math.random()*c.length)]}}
function showTemas(){const r=lpRating(),C={};for(const p of LP)for(const t of p[4].split(' '))C[t]=(C[t]||0)+1;
  puzSay(`<b>🧩 Puzzles por tema</b> · tu nivel de puzzles: <b>${r}</b> <span class="line">Puzzles reales de partidas de Lichess. Te doy los de tu nivel y suben o bajan según aciertes.</span><div class="lessons tgrid"><button class="pri" data-c="tlp" data-t="">🎲 Mezcla de todo</button>${Object.entries(LPT).map(([k,v])=>`<button data-c="tlp" data-t="${k}" title="${v[2]}">${v[1]} ${v[0]}</button>`).join('')}</div>`,'<button data-c="tmenu">Volver</button>')}
function lpStart(p,mode){
  prac=null;game=null;gs=null;PZN='Puzzle de Lichess';const mv=p[2].split(' '),g=new Chess(p[1]),first=g.move({from:mv[0].slice(0,2),to:mv[0].slice(2,4),promotion:mv[0][4]||'q'});
  const me=g.turn();flipped=me==='b';
  const st={fen:g.fen(),best:mv[1],sel:null,fails:0,lp:{p,mv,k:1,mode,me,fail:false,hint:0},busy:true};trySt=st;
  view={fen:p[1],hl:null,trying:true,marks:{},arrows:''};draw();
  setTimeout(()=>{if(trySt!==st)return;view={fen:st.fen,hl:first,trying:true,marks:{},arrows:''};draw();animate(first.from,first.to,first);st.busy=false},450);
  return st}
function lpSay(t,b){const st=trySt;if(st&&st.lp&&st.lp.mode==='rush')return rushSay(t);if(st&&st.lp&&LPH[st.lp.mode])return LPH[st.lp.mode].say(t,b);puzSay(t,b)}
function lpNext(pre){const t=lpTema,ts=t?t.split(','):[],p=lpPick(x=>!t||ts.some(k=>x[4].split(' ').includes(k)),lpRating());if(!p){LPG?showPuzMenu():showTemas();return}
  const st=lpStart(p,'tema'),T=LPT[t]||LPT[lpTh(p)];
  lpSay(`${typeof pre==='string'&&pre?`${pre}<br>`:''}${LPG&&GRUPOS[LPG]?`<span class="line">${GRUPOS[LPG].i} Entrenando: ${GRUPOS[LPG].n.toLowerCase()}</span><br>`:''}${T?`<span class="line">${T[1]} ${T[0]}: ${T[2]}</span><br>`:''}Juegan ${st.lp.me==='w'?'blancas':'negras'}. Encuentra la mejor jugada. <span class="line">Puzzle de ${p[3]} puntos</span>`,lpBtns())}
function lpResult(st,ok){const L=st.lp,p=L.p,done=LS.get('lpdone',[]);if(!done.includes(p[0])){done.push(p[0]);LS.set('lpdone',done.slice(-1500))}
  if(L.mode==='tema'||L.mode==='ent'&&!(ENT&&ENT.rep)){const r=lpRating(),E=1/(1+Math.pow(10,(p[3]-r)/400)),nr=Math.max(100,Math.round(r+24*((ok?1:0)-E)));LS.set('lpr',nr);const H=LS.get('lprH',{});H[new Date().toLocaleDateString('sv')]=[nr,LS.get('lpdone',[]).length];LS.set('lprH',H);return nr-r}return 0}
function lpMove(from,to){
  const st=trySt,L=st.lp;if(st.busy)return;
  const want=L.mv[L.k],g=new Chess(st.fen),mv=g.move({from,to,promotion:from+to===want.slice(0,4)&&want[4]||'q'});if(!mv){st.sel=null;view.marks={};draw();return} // a veces hay que coronar un caballo
  if(from+to===want.slice(0,4)||g.in_checkmate()){
    st.fen=g.fen();L.k++;st.sel=null;st.pn=0;st.svg='';view={fen:st.fen,hl:mv,trying:true,marks:{[mv.to]:'ok'},arrows:'',badge:sello(mv,true)};draw();senal(true,mv.san);animate(mv.from,mv.to,mv);
    if(L.k>=L.mv.length||g.in_checkmate())return lpSolved(st,mv);
    if(LPH[L.mode]&&LPH[L.mode].paso&&LPH[L.mode].paso(st,mv))return;
    st.busy=true;setTimeout(()=>sfx('ok'),120);if(L.mode!=='rush')lpSay('Ahora responde tu rival…',lpBtns());
    const u=L.mv[L.k];setTimeout(()=>{if(trySt!==st)return;const g2=new Chess(st.fen),r=g2.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
      st.fen=g2.fen();L.k++;st.best=L.mv[L.k]||'';st.busy=false;view={fen:st.fen,hl:r,trying:true,marks:{},arrows:'',badge:r.to===mv.to?null:sello(mv,true)};draw();animate(r.from,r.to,r);
      if(L.mode!=='rush')lpSay(`El rival responde <b>${esc(es(r.san))}</b>. ¿Y ahora?`,lpBtns())},650);
    return}
  // error
  st.sel=null;sfx('bad');senal(false,mv.san);
  if(LPH[L.mode]&&LPH[L.mode].fail&&LPH[L.mode].fail(st,mv,g))return;
  if(L.mode==='rush'){view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:'',badge:sello(mv)};draw();animate(mv.from,mv.to,mv);flash(mv.to);return rushFail(st)}
  if(!L.fail){L.fail=true;const d=lpResult(st,false);L.delta=d}
  st.fails++;st.busy=true;view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:'',badge:sello(mv)};draw();animate(mv.from,mv.to,mv);flash(mv.to);
  const p=$('coach').querySelector('.say p');if(p)p.innerHTML=`${CO().s.no} Prueba otra.${st.fails>=2?' Si quieres, pulsa "Pista".':''}`;pzMotivo(st,mv,L.mv.slice(L.k).join(' '));
  setTimeout(()=>{if(trySt!==st)return;view={fen:st.fen,hl:null,trying:true,marks:{},arrows:st.svg||''};draw();animate(mv.to,mv.from,null);flash(mv.from);st.busy=false},1100)}
// posición y línea completa de un puzzle de Lichess (desde tu primera jugada)
function lpPorque(p){const m=p[2].split(' '),g=new Chess(p[1]),r=mtMv(g,m[0]);return r?pzPorque(g.fen(),m.slice(1).join(' '),g.turn(),r):''}
function lpSolved(st,mv){const L=st.lp;setTimeout(()=>sfx('ok'),150);senal(true,mv.san,new Chess(st.fen).in_checkmate()?'¡Jaque mate!':'¡Resuelto!');
  if(L.mode==='rush')return rushOk(st);
  if(LPH[L.mode])return LPH[L.mode].ok(st,mv);
  const d=L.fail?L.delta:lpResult(st,!L.hint);if(!L.fail)dg('puz');
  trySt=null;view.trying=false;draw();const T=LPT[lpTema]||LPT[lpTh(L.p)];
  puzSay(`${CO().s.ok} ${L.fail||L.hint?'Lo lograste, aunque con ayuda.':'¡A la primera!'} ${d?`Tu nivel de puzzles: <b>${lpRating()}</b> (${d>0?'+':''}${d}).`:''}${T?` <span class="line">${T[1]} ${T[0]}: ${T[2]}</span>`:''}${lpPorque(L.p)}`,`<button class="pri" data-c="lpnext">Siguiente</button><button data-c="${LPG?'zmenu':'ttemas'}">Cambiar tema</button>`)}
function lpSolution(){const st=trySt;if(!st||!st.lp)return;const L=st.lp;if(L.mode==='ent')entRes(false);if(!L.fail){L.fail=true;L.delta=lpResult(st,false)}
  const rest=L.mv.slice(L.k),line=sanLine(st.fen,rest.join(' '),rest.length);
  view.arrows=arrow(rest[0],'#5b9e3a');trySt=null;draw();
  const fen=st.fen;st.busy=true;let k=0;const g=new Chess(fen);
  const tok=++solTok;const step=()=>{if(k>=rest.length||tok!==solTok||trySt)return;const u=rest[k++],m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)return;view={fen:g.fen(),hl:m,trying:true,marks:{},arrows:''};draw();animate(m.from,m.to,m);setTimeout(step,900)};setTimeout(step,700);
  puzSay(`La solución era: <b>${esc(line)}</b>. ${L.delta?`Tu nivel de puzzles: <b>${lpRating()}</b> (${L.delta}).`:''}${lpPorque(L.p)}`,`<button class="pri" data-c="lpnext">Siguiente</button><button data-c="${LPG?'zmenu':'ttemas'}">Cambiar tema</button>`)}
function rushStart(){if(rush)clearInterval(rush.tick);rush={t0:Date.now(),n:0,err:0,target:450,seen:new Set(),tick:null,over:false};rush.tick=setInterval(rushTick,250);rushNext()}
function rushLeft(){return Math.max(0,180-(Date.now()-rush.t0)/1000)}
function rushHead(){const s=rushLeft();return `<span class="rushh"><span class="rt">⏱ ${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}</span> · ✔ <b>${rush.n}</b> · ${'❌'.repeat(rush.err)}${'▫️'.repeat(3-rush.err)}</span>`}
function rushSay(t){puzSay(`${rushHead()}<br>${t}`,'<button data-c="rushend">Terminar</button>')}
function rushTick(){if(!rush||rush.over)return;const h=$('coach').querySelector('.rushh');
  if(!h){clearInterval(rush.tick);rush=null;return}  // saliste a otra cosa
  h.outerHTML=rushHead();if(rushLeft()<=10&&!rush.lw){rush.lw=1;play('lowtime')}if(rushLeft()<=0)rushEnd()}
function rushNext(){if(!rush||rush.over)return;const p=lpPick(()=>true,rush.target,rush.seen);if(!p)return rushEnd();rush.seen.add(p[0]);
  const st=lpStart(p,'rush');rushSay(`Juegan ${st.lp.me==='w'?'blancas':'negras'}. ¡Rápido!`)}
function rushOk(st){rush.n++;rush.target+=rush.n<10?70:50;dg('puz');trySt=null;setTimeout(rushNext,500);rushSay('')}
function rushFail(st){rush.err++;rush.target=Math.max(400,rush.target-40);trySt=null;
  const L=st.lp,u=L.mv[L.k];setTimeout(()=>{if(trySt||!rush||rush.over)return;view={fen:st.fen,hl:null,trying:true,marks:{},arrows:arrow(u,'#5b9e3a')};draw()},650);
  rushSay(`Era <b>${esc(es(uciToSan(st.fen,u)||''))}</b> (flecha verde).`);setTimeout(()=>{if(!rush||rush.over)return;rush.err>=3?rushEnd():rushNext()},1600)}
function rushEnd(){if(!rush||rush.over)return;rush.over=true;clearInterval(rush.tick);trySt=null;if(view)view.trying=false;draw();
  const b=LS.get('rushBest',0),rec=rush.n>b;if(rec)LS.set('rushBest',rush.n);sfx(rec?'ok':'bad');
  puzSay(`🏁 <b>Puzzle Rush terminado:</b> resolviste <b>${rush.n}</b> ${rush.n===1?'puzzle':'puzzles'}. ${rec?'🏆 ¡Nuevo récord!':`Tu récord: ${b}.`} ${rush.err>=3?'Te quedaste sin vidas.':'Se acabó el tiempo.'}`,'<button class="pri" data-c="trush">Otra vez</button><button data-c="tmenu">Volver</button>')}

// --- ¿Qué amenaza? (te pones en el lugar del rival)
function thrNext(){const r=LS.get('thrr',650),p=lpPick(x=>!/mateIn1\b/.test(x[4])||Math.random()<.5,r);if(!p)return;
  prac=null;game=null;gs=null;const mv=p[2].split(' '),g=new Chess(p[1]),first=g.move({from:mv[0].slice(0,2),to:mv[0].slice(2,4),promotion:mv[0][4]||'q'});
  const me=first.color;flipped=me==='b';
  const st={fen:g.fen(),best:mv[1],sel:null,fails:0,thr:{p,mv,me,first}};trySt=st;
  view={fen:p[1],hl:null,trying:true,marks:{},arrows:''};draw();
  setTimeout(()=>{if(trySt!==st)return;view={fen:st.fen,hl:first,trying:true,marks:{},arrows:''};draw();animate(first.from,first.to,first)},450);
  const S=LS.get('amenaza',{ok:0,n:0});
  puzSay(`🛡 Acabas de jugar <b>${esc(es(first.san))}</b>. Ahora le toca a tu rival.<br><b>¿Qué te amenaza?</b> Mueve <u>su</u> pieza como lo haría él. <span class="line">Aciertos: ${S.ok} de ${S.n}</span>`,'<button data-c="thrhint">Pista</button><button data-c="thrsol">No lo veo</button><button data-c="tmenu">Volver</button>')}
function thrMove(from,to){const st=trySt,T=st.thr;if(st.busy)return;
  const g=new Chess(st.fen),mv=g.move({from,to,promotion:'q'});if(!mv){st.sel=null;view.marks={};draw();return}
  if(from+to===T.mv[1].slice(0,4)||(g.in_checkmate()))return thrReveal(st,true);
  st.fails++;st.sel=null;st.busy=true;sfx('bad');view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:'',badge:sello(mv)};draw();animate(mv.from,mv.to,mv);flash(mv.to);senal(false,mv.san);
  setTimeout(()=>{if(trySt!==st)return;view={fen:st.fen,hl:T.first,trying:true,marks:{},arrows:st.svg||''};draw();animate(mv.to,mv.from,null);flash(mv.from);st.busy=false},1100);
  const p=$('coach').querySelector('.say p');if(p)p.innerHTML=`Así no te hace tanto daño. Busca algo más fuerte: capturas, jaques, ataques dobles.${st.fails>=2?' Prueba "Pista".':''}`}
function thrReveal(st,ok){const T=st.thr,S=LS.get('amenaza',{ok:0,n:0});S.n++;const clean=ok&&!st.fails&&!st.hint;if(clean)S.ok++;LS.set('amenaza',S);
  const r=LS.get('thrr',650);LS.set('thrr',Math.max(300,r+(clean?40:-30)));if(clean)dg('puz');
  trySt=null;const N=narrate(st.fen,T.mv.slice(1).join(' '),T.me),th=LPT[lpTh(T.p)];
  const g=new Chess(st.fen),m=g.move({from:T.mv[1].slice(0,2),to:T.mv[1].slice(2,4),promotion:T.mv[1][4]||'q'});
  view={fen:st.fen,hl:T.first,trying:false,marks:{},arrows:arrow(T.mv[1],'#d03a2f')};draw();if(clean)setTimeout(()=>sfx('ok'),100);if(ok){view.badge={...sello(m,true),sq:m.from};draw();senal(true,m.san,clean?'¡La viste!':'¡La encontraste!')}
  const steps=N.steps.slice(0,4).map(s=>`<li>${s.text}</li>`).join('');
  puzSay(`${clean?`${CO().s.ok} Sí: la amenaza es <b>${esc(es(m.san))}</b>.`:`La amenaza era <b>${esc(es(m.san))}</b> (flecha roja).`}${th?` <span class="line">${th[1]} ${th[0]}: ${th[2]}</span>`:''}${steps?`<ol class="thrl">${steps}</ol>`:''}<span class="line">Antes de cada jugada, pregúntate: «¿qué quiere hacer mi rival?»</span>`,'<button class="pri" data-c="thrnext">Otra</button><button data-c="tmenu">Volver</button>')}
function visStart(col){if(vis)clearInterval(vis.tick);flipped=col==='b';vis={mode:'sq',n:0,bad:0,t0:Date.now(),col,tick:null};game=null;prac=null;gs=null;
  trySt={fen:EMPTY,best:'',sel:null,fails:0,vis:true};view={fen:EMPTY,hl:null,trying:true,marks:{},arrows:''};$('board').classList.add('nocoord');draw();
  const id=setInterval(()=>{if(!vis||vis.tick!==id||vis.mode!=='sq'||!trySt||!trySt.vis){clearInterval(id);return}const h=$('coach').querySelector('.rt');const s=Math.max(0,30-(Date.now()-vis.t0)/1000);if(h)h.textContent=`⏱ ${Math.ceil(s)} s`;if(s<=0)visEnd()},200);vis.tick=id;visAsk()}
function visAsk(){vis.target='abcdefgh'[Math.floor(Math.random()*8)]+(1+Math.floor(Math.random()*8));
  puzSay(`<span class="rt">⏱ ${Math.ceil(Math.max(0,30-(Date.now()-vis.t0)/1000))} s</span> · ✔ <b>${vis.n}</b> · Tableros desde las ${vis.col==='b'?'negras':'blancas'}<br><span class="bigsq">${vis.target}</span> Toca esa casilla.`,'<button data-c="tvisb">Ver desde las '+(vis.col==='b'?'blancas':'negras')+'</button><button data-c="tmenu">Volver</button>')}
function visTap(s){if(!vis)return;
  if(vis.mode==='sq'){if((Date.now()-vis.t0)/1000>30)return;const el=q=>document.querySelector(`[data-sq="${q}"]`);
    if(s===vis.target){vis.n++;const e=el(s);if(e)e.animate([{boxShadow:'inset 0 0 0 100px rgba(60,170,80,.7)'},{boxShadow:'inset 0 0 0 100px rgba(60,170,80,0)'}],{duration:500})}
    else{vis.bad++;flash(s);const e=el(vis.target);if(e)e.animate([{boxShadow:'inset 0 0 0 100px rgba(60,170,80,.7)'},{boxShadow:'inset 0 0 0 100px rgba(60,170,80,0)'}],{duration:900});sfx('bad')}
    visAsk();return}
  if(vis.mode==='blind'&&!vis.done){vis.done=true;const ok=s===vis.ans;const L=LS.get('ciego',{lv:1,ok:0});
    if(ok){L.ok++;if(L.ok>=2){L.lv=Math.min(10,L.lv+1);L.ok=0}}else{L.ok=0;L.lv=Math.max(1,L.lv-1)}LS.set('ciego',L);
    trySt=null;$('board').classList.remove('nocoord');view={fen:vis.fen,hl:vis.last,trying:false,marks:{[vis.ans]:'ok',...(ok?{}:{[s]:'no'})},arrows:'',badge:sello({to:s},ok)};draw();if(!ok)flash(s);sfx(ok?'ok':'bad');senal(ok,'',ok?'¡Correcto!':'No está ahí');
    puzSay(`${ok?CO().s.ok+' Está en <b>'+vis.ans+'</b>.':`No: está en <b>${vis.ans}</b> (tocaste ${s}).`} Así quedó el tablero. <span class="line">Nivel a ciegas: ${L.lv}</span>`,'<button class="pri" data-c="tblind">Otra</button><button data-c="tmenu">Volver</button>')}}
function visEnd(){if(!vis)return;clearInterval(vis.tick);const k='visBest'+vis.col,b=LS.get(k,0),rec=vis.n>b;if(rec)LS.set(k,vis.n);
  trySt=null;$('board').classList.remove('nocoord');view=null;draw();vis.mode='end';if(rec)sfx('ok');
  puzSay(`🏁 Encontraste <b>${vis.n}</b> ${vis.n===1?'casilla':'casillas'} en 30 segundos${vis.bad?` (${vis.bad} ${vis.bad>1?'fallos':'fallo'})`:''}. ${rec?'🏆 ¡Récord!':`Tu récord: ${b}.`}`,`<button class="pri" data-c="tvis">Otra vez</button><button data-c="tmenu">Volver</button>`)}
function blindStart(){const L=LS.get('ciego',{lv:1,ok:0}),n=2+L.lv*2,keys=Object.keys(MASTERS),G=MASTERS[keys[Math.floor(Math.random()*keys.length)]];
  const g=new Chess(),moves=[];for(const t of G[4].replace(/\d+\./g,' ').split(/\s+/).filter(Boolean)){if(moves.length>=n)break;const m=g.move(t,{sloppy:true});if(!m)break;moves.push(m)}
  // sigue las piezas desde su casilla de salida
  const where={},when={};for(const sq of Object.keys(PIECE_START))where[sq]=sq;
  moves.forEach((m,i)=>{const cap=m.flags.includes('e')?m.to[0]+m.from[1]:m.to,o=Object.keys(where).find(k=>where[k]===cap);if(o&&m.captured)delete where[o];when[m.to]=i;const k=Object.keys(where).find(k=>where[k]===m.from);if(k)where[k]=m.to;
    if(m.flags.includes('k')||m.flags.includes('q')){const r=m.color==='w'?'1':'8',[rf,rt]=m.flags.includes('k')?['h'+r,'f'+r]:['a'+r,'d'+r];const kk=Object.keys(where).find(k=>where[k]===rf);if(kk)where[kk]=rt}});
  const moved=Object.keys(where).filter(k=>where[k]!==k),late=moved.filter(k=>(when[where[k]]||0)>=moves.length/2),C=late.length?late:moved,o=C[Math.floor(Math.random()*C.length)];
  game=null;prac=null;gs=null;flipped=false;vis={mode:'blind',fen:g.fen(),ans:where[o],last:moves[moves.length-1],done:false};
  trySt={fen:EMPTY,best:'',sel:null,fails:0,vis:true};view={fen:new Chess().fen(),hl:null,trying:true,marks:{},arrows:''};$('board').classList.remove('nocoord');draw();
  const t=moves.map((m,i)=>(i%2===0?`${i/2+1}.`:'')+es(m.san)).join(' '),P=PIECE_START[o];
  puzSay(`🙈 Imagina estas jugadas sin mover nada:<br><b class="blindl">${esc(t)}</b><br>¿En qué casilla está ahora ${P[0]} que empezó en <b>${o}</b>? Tócala.`,`<button data-c="tmenu">Volver</button>`)}

// --- análisis del reloj de la partida
function showClock(){if(!an||!TIME)return;const myW=!flipped,S=clkStats(myW);if(!S)return;const M=S.M;
  const mx=Math.max(...M.map(x=>x.t),1),W=M.length,col=c=>c==='blun'?'#ca3431':c==='mist'?'#e6812c':c==='inac'?'#e0b43a':'#9aa59b';
  const bars=M.map((x,k)=>{const h=Math.max(1.5,Math.sqrt(x.t/mx)*56);return `<rect x="${k+.12}" y="${60-h}" width=".76" height="${h}" fill="${col(x.cat)}"><title>${Math.floor(x.i/2)+1}. ${esc(es(hist[x.i].san))}: ${fmtT(x.t)}</title></rect>`}).join('');
  // reloj que le quedaba a cada uno, jugada a jugada
  let lines='';if(TIME.left&&TIME.left.some(v=>v!=null)){const n=hist.length,top=Math.max(TIME.base,...TIME.left.filter(v=>v!=null)),X=i=>(i+1)/n*300,Y=v=>58-v/top*54;
    const pl=c=>[`0,${Y(TIME.base)}`,...TIME.left.map((v,i)=>v==null||hist[i].color!==c?'':X(i)+','+Y(v)).filter(Boolean)].join(' ');
    const me=myW?'w':'b',lw=Y(lowLim());
    lines=`<span class="line">Reloj que les quedaba: <b style="color:var(--ok)">tú</b> · <b style="color:#8a8f95">tu rival</b>. La zona roja es apuro de tiempo.</span><svg class="clk" viewBox="0 0 300 60" preserveAspectRatio="none"><rect x="0" y="${lw}" width="300" height="${60-lw}" fill="var(--bad)" opacity=".12"/><polyline fill="none" stroke="#8a8f95" stroke-width="1.5" vector-effect="non-scaling-stroke" points="${pl(me==='w'?'b':'w')}"/><polyline fill="none" stroke="var(--ok)" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${pl(me)}"/></svg>`}
  const L=M.slice().sort((a,b)=>b.t-a.t)[0],pct=k=>S.tot?Math.round(S.ph[k]/S.tot*100):0,nm=i=>`${Math.floor(i/2)+1}${hist[i].color==='w'?'.':'...'} ${es(hist[i].san)}`;
  const R=M.filter(x=>x.f==='fast'||x.f==='low');
  let tip=S.fast>=2&&S.fast>=S.errs/2?`<b>Te apuraste:</b> ${S.fast} de tus ${S.errs} fallos fueron jugadas hechas muy rápido (menos de ${fmtT(S.fl)}, cuando tu ritmo normal era ${fmtT(S.avg)}). Antes de mover, mira 5 segundos qué puede hacer tu rival.`
    :S.low>=2?`<b>Te quedaste sin reloj:</b> ${S.low} de tus ${S.errs} fallos llegaron con menos de ${fmtT(lowLim())} en el reloj. Juega más rápido la apertura para tener tiempo al final.`
    :S.slowBad?`Pensaste mucho y aun así fallaste en ${S.slowBad} ${S.slowBad>1?'jugadas':'jugada'}: cuando dudes mucho, elige la jugada más segura.`
    :pct('apertura')>40?'Gastaste mucho tiempo en la apertura: aprender tus aperturas te ahorrará reloj para el medio juego.'
    :S.errs?'Tu reparto del tiempo fue razonable: tus fallos no se deben al reloj.':'¡Buen uso del reloj y sin fallos!';
  puzSay(`<b>⏱ Tu reloj en esta partida</b> <span class="line">Cada barra es una jugada tuya (más alta = más tiempo). Rojo error grave, naranja error, amarillo imprecisión.</span>
  <svg class="clk" viewBox="0 0 ${W} 60" preserveAspectRatio="none">${bars}</svg>${lines}
  <span class="line">Media: ${fmtT(S.avg)} por jugada · Pensaste más en ${esc(nm(L.i))} (${fmtT(L.t)}) · Tiempo: apertura ${pct('apertura')}%, medio juego ${pct('medio juego')}%, final ${pct('final')}%.</span><br>${tip}
  ${R.length?`<div class="lessons">${R.map(x=>{const c=CATS[dcat(an.moves[x.i])];return `<button data-c="kgo" data-to="${x.i+1}">${x.f==='low'?'⏳':'⚡'} ${esc(nm(x.i))} <span class="tag ${c[2]}">${c[0]}</span> ${x.f==='low'?`te quedaban ${fmtT(clkBefore(x.i))}`:`la jugaste en ${fmtT(x.t)}`}</button>`}).join('')}</div>`:''}`,'<button data-c="vsback">Volver al resumen</button>')}
function estElo(acc,T){T=T||ELOACC;if(!(acc>=0))return null;for(let k=0;k<T.length-1;k++){const [a,ea]=T[k],[b,eb]=T[k+1];if(acc<=b)return Math.round((ea+(eb-ea)*(acc-a)/(b-a))/25)*25}return 3200}
// sin contar las jugadas de libro (inflan la precisión); con menos de 5 jugadas propias no se estima
function gameElo(w){const a=an?an.moves.filter(m=>m.white===w&&m.cat!=='book'):[];return a.length>=5?estElo(sideAcc(w),an.crit==='li'?ELOACC_LI:ELOACC):null}
function sideAcc(w){if(!an)return null;if(!an.acc)an.acc=lichessAcc(an.pos,an.moves,an.crit==='li');const v=an.acc[w?'w':'b'];return v==null?null:conAyuda(v,w)}
// con pistas o rebobinadas, una parte de tus jugadas no las pensaste: cada ayuda vale como una jugada de precisión 40
const AYUDA_VALE=40;
const ayudas=()=>({p:+meta.Pistas||0,r:+meta.Rebobinadas||0});
function conAyuda(v,w){const a=ayudas(),n=a.p+a.r;if(!n||!isMyGame()||w!==myWhite())return v;
  const mias=an.moves.filter(m=>m&&m.white===w).length;return mias?v-Math.min(1,n/mias)*Math.max(0,v-AYUDA_VALE):v}
// precisión de la partida como Lichess: media ponderada por volatilidad + media armónica (castiga los errores graves)
function lichessAcc(pos,moves,pure){const out={w:null,b:null};try{const W=pos.map(p=>winPct(Math.max(-1000,Math.min(1000,p.cp||0)))),n=moves.length;if(!n)return out;
  const ws=Math.max(2,Math.min(8,Math.floor(n/10))),first=W.slice(0,ws),wins=[];for(let k=0;k<Math.min(ws,W.length)-2;k++)wins.push(first);for(let k=0;k+ws<=W.length;k++)wins.push(W.slice(k,k+ws));
  const sd=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return Math.sqrt(a.reduce((x,y)=>x+(y-m)*(y-m),0)/a.length)};const wt=wins.map(a=>Math.max(.5,Math.min(12,sd(a))));
  const LL={w:[],b:[]};moves.forEach((m,i)=>{const sg=m.white?1:-1;LL[m.white?'w':'b'].push(Math.max(0,sg*(W[i]-W[i+1])))});
  for(const c of ['w','b']){let sw=0,sa=0,inv=0,cnt=0;moves.forEach((m,i)=>{if((m.white?'w':'b')!==c)return;const sg=m.white?1:-1,b=sg>0?W[i]:100-W[i],a=sg>0?W[i+1]:100-W[i+1];
      const acc=Math.max(0,Math.min(100,103.1668100711649*Math.exp(-0.04354415386753951*(b-a))-3.166924740191411+1)),w=wt[i]!=null?wt[i]:1;sw+=w;sa+=acc*w;inv+=1/Math.max(1,acc);cnt++});
    if(cnt){const L=LL[c],avg=L.reduce((x,y)=>x+Math.min(ACCCAP,y),0)/L.length,cc=Math.max(0,Math.min(100,103.1668*Math.exp(-ACCK*Math.pow(avg,ACCP))-3.1669));out[c]=pure?(sa/sw+cnt/inv)/2:cc}}}catch(e){}return out}
function phaseAcc(w){const P={apertura:[],'medio juego':[],final:[]};an.moves.forEach((m,i)=>{if(m.white===w)P[phaseOf(i)].push(m.cat==='book'?100:m.acc)});
  const o={};for(const k in P)o[k]=P[k].length?{a:P[k].reduce((x,y)=>x+y,0)/P[k].length,n:P[k].length}:null;return o}
function gameSkills(){const myW=!flipped,sg=myW?1:-1,S={tac:[],ata:[],def:[],fin:[],ape:[]};
  an.moves.forEach((m,i)=>{if(m.white!==myW)return;const b=winPct(sg*an.pos[i].cp),ph=phaseOf(i);
    if(ph==='apertura')S.ape.push(m.cat==='book'?100:m.acc);if(ph==='final')S.fin.push(m.acc);
    if(b>=65)S.ata.push(m.acc);else if(b<=40)S.def.push(m.acc);
    const p=an.pos[i];let tac=!!(p.sc&&p.sc.t==='mate'&&p.sc.v!==0&&Math.sign(p.sc.v)===sg);
    if(!tac&&p.pv){try{tac=sg*(matAfter(fens[i],p.pv,4)-matNow(fens[i]))>=2}catch(e){}}
    if(tac)S.tac.push(m.isBest||m.loss<=3?100:Math.max(0,m.acc-20))});
  const o={};for(const k in S){const a=S[k];o[k]=a.length>=2?{s:Math.round(a.reduce((x,y)=>x+y,0)/a.length),n:a.length}:null}return o}
function awardSkills(key){const HS=LS.get('habilidades',{g:[],k:{}}),G=gameSkills(),earned={};
  if(!HS.g.includes(key)&&!+meta.Pistas){for(const k in G){if(!G[k])continue;const pts=Math.max(1,Math.round(G[k].s/10)),o=HS.k[k]||{pts:0,h:[]};
      earned[k]=pts;o.pts+=pts;o.h=[...(o.h||[]),G[k].s].slice(-10);HS.k[k]=o}
    HS.g.push(key);HS.g=HS.g.slice(-800);LS.set('habilidades',HS)}
  an.skills={G,earned};return an.skills}
function skillsHtml(G,earned){const HS=LS.get('habilidades',{g:[],k:{}});
  return '<div class="skl">'+Object.entries(SKILLS).map(([k,[n,ic,d]])=>{const o=HS.k[k]||{pts:0,h:[]},lv=skLevel(o.pts),into=(o.pts||0)%40,g=G&&G[k],e=earned&&earned[k];
    const avg=o.h&&o.h.length?Math.round(o.h.reduce((a,b)=>a+b,0)/o.h.length):null;
    return `<div class="skr" title="${esc(d)}"><span class="ski">${ic}</span><span class="skn"><b>${n}</b> <span class="line">nivel ${lv}${avg!=null?` · media ${avg}`:''}</span></span><span class="gbar skb"><span style="width:${into/40*100}%"></span></span><span class="skp">${g?`${g.s}${e?` <b class="cw-ok">+${e}</b>`:''}`:'<span class="line">—</span>'}</span></div>`}).join('')+'</div>'}
// --- conclusiones de la partida
function takeaways(){const myW=!flipped,me=myW?'w':'b',T=[];
  const mine=an.moves.map((m,i)=>({m,i})).filter(x=>x.m.white===myW);
  const star=mine.find(x=>x.m.cat==='brill')||mine.find(x=>x.m.cat==='great');
  const nm=i=>`${Math.floor(i/2)+1}${hist[i].color==='w'?'.':'...'} ${es(hist[i].san)}`;
  if(star)T.push(['💎','Lo mejor',`Tu jugada <b>${esc(nm(star.i))}</b> fue ${star.m.cat==='brill'?'brillante: entregaste material y funcionaba':'genial: era la única buena'}.`,star.i+1]);
  else{let best=0,cur=0,end=-1;mine.forEach((x,k)=>{if(!['inac','mist','blun'].includes(x.m.cat)){cur++;if(cur>best){best=cur;end=k}}else cur=0});
    if(best>=6){const a=mine[end-best+1].i,b=mine[end].i;T.push(['🔗','Lo mejor',`Hiciste <b>${best} jugadas seguidas sin fallar</b>, de la ${Math.floor(a/2)+1} a la ${Math.floor(b/2)+1}.`,a+1])}
    else{const P=phaseAcc(myW),bp=Object.entries(P).filter(([,v])=>v).sort((x,y)=>y[1].a-x[1].a)[0];if(bp)T.push(['👍','Lo mejor',`Tu mejor fase fue <b>${bp[0]}</b> (precisión ${bp[1].a.toFixed(0)}).`,0])}}
  const K={};const at={};mine.forEach(({m,i})=>{if(['inac','mist','blun'].includes(m.cat)){try{const k=explain(i).K[0];if(k){K[k]=(K[k]||0)+(m.cat==='inac'?1:2);if(at[k]==null)at[k]=i}}catch(e){}}});
  const top=Object.entries(K).sort(kOrden)[0];
  const misses=mine.filter(x=>x.m.miss);
  if(misses.length)T.push(['✗','A mejorar',`Tu rival se equivocó y <b>no lo aprovechaste ${misses.length>1?misses.length+' veces':'en '+esc(nm(misses[0].i))}</b>. Después de cada jugada del rival, pregúntate: «¿qué dejó sin defender?»`,misses[0].i+1]);
  else if(top&&KINDS[top[0]])T.push(['🎯','A mejorar',`<b>${KINDS[top[0]][0]}</b> (por ejemplo en ${esc(nm(at[top[0]]))}). ${KINDS[top[0]][1]}`,at[top[0]]+1]);
  else{const P=phaseAcc(myW),wp=Object.entries(P).filter(([,v])=>v).sort((x,y)=>x[1].a-y[1].a)[0];if(wp)T.push(['🎯','A mejorar',`Tu fase más floja fue <b>${wp[0]}</b> (precisión ${wp[1].a.toFixed(0)}).`,0])}
  try{const C=TIME&&clkStats(myW);if(C&&C.errs&&(C.fast+C.low)>=2&&(C.fast+C.low)*2>=C.errs){const f=C.M.find(x=>x.f==='fast'||x.f==='low');
    T.push(['⏱','Tu reloj',C.fast>=C.low?`<b>${C.fast} de tus ${C.errs} fallos</b> fueron por jugar muy rápido.`:`<b>${C.low} de tus ${C.errs} fallos</b> llegaron con muy poco reloj.`,f?f.i+1:null,['Ver tu reloj','clk','']])}}catch(e){}
  // qué practicar
  const k=top&&top[0],P=phaseAcc(myW),weak=Object.entries(P).filter(([,v])=>v).sort((x,y)=>x[1].a-y[1].a)[0];
  let pr;
  if(misses.length||['hang','capture','matLoss'].includes(k))pr=['Puzzles de piezas sin defensa','tlp','hangingPiece'];
  else if(k==='fork')pr=['Puzzles de horquillas','tlp','fork'];
  else if(k==='mateAllow'||k==='mateMiss')pr=['Puzzles de mate en 2','tlp','mateIn2'];
  else if(weak&&weak[0]==='apertura')pr=['Practicar tu apertura','opr',''];
  else if(weak&&weak[0]==='final')pr=['Lecciones de finales','lessons',''];
  else pr=['Lecciones de táctica','tles',''];
  T.push(['🏋','Qué practicar',`${esc(pr[0])}.`,null,pr]);
  return T}

// ---------- tarjeta de fin de análisis, como la de Chess.com (texto y dibujos propios) ----------
function endCardHtml(){const myW=isMyGame()?myWhite():!flipped,me=myW?'w':'b';
  const mine=an.moves.map((m,i)=>({m,i})).filter(x=>x.m.white===myW);
  const res=meta.Result||'*',won=(res==='1-0'&&myW)||(res==='0-1'&&!myW),lost=(res==='1-0'&&!myW)||(res==='0-1'&&myW);
  const last=hist[hist.length-1],mate=last&&last.san.includes('#');
  const head=!isMyGame()?(res==='1-0'?`🏆 Ganaron las blancas (${esc(meta.White||'?')})${mate?' por jaque mate':''}`:res==='0-1'?`🏆 Ganaron las negras (${esc(meta.Black||'?')})${mate?' por jaque mate':''}`:res==='1/2-1/2'?'½ Tablas':'📋 Resumen de la partida'):won?`🏆 ¡Has ganado${mate?' por jaque mate':''}!`:lost?`Perdiste${mate?' por jaque mate':''}`:res==='1/2-1/2'?'½ Tablas':'📋 Resumen de la partida';
  const nm=i=>`${Math.floor(i/2)+1}${hist[i].color==='w'?'.':'...'} ${es(hist[i].san)}`;
  const acc=w=>{const a=sideAcc(w);return a==null?'–':a.toFixed(1)},e=gameElo(myW),re=gameElo(!myW);
  const meN=esc((myW?meta.White:meta.Black)||'Tú'),riN=esc((myW?meta.Black:meta.White)||'Rival');
  const nd=k=>mine.filter(x=>dcat(x.m)===k).length;
  const tiles=Object.keys(CATS).filter(k=>nd(k)).map(k=>`<div><b><span class="tag ${CATS[k][2]}">${CATS[k][0]}</span>${nd(k)}</b>${CATS[k][1]}</div>`).join('');
  const isErr=m=>['inac','mist','blun'].includes(m.cat),errs=mine.filter(x=>isErr(x.m)),big=mine.filter(x=>['mist','blun'].includes(x.m.cat));
  // lo que pasó, en lenguaje sencillo
  const P=[];
  if(won)P.push(big.length?`Ganaste, aunque hubo ${big.length} ${big.length>1?'errores':'error'} que tu rival pudo aprovechar.`:'Ganaste y casi sin errores serios. ¡Muy bien!');
  else if(lost)P.push(big.length?`Esta vez se escapó. ${big.length>1?`Hubo ${big.length} errores que cambiaron la partida`:'Hubo un error que cambió la partida'}.`:'Perdiste, pero sin errores graves: tu rival simplemente jugó un poco mejor.');
  else P.push(big.length?`Hubo ${big.length} ${big.length>1?'errores importantes':'error importante'}.`:'Una partida bastante limpia.');
  try{const d=detectOpening({h:hist});if(d.named){const n=esName(d.named.name);
    if(d.dev>=0&&hist[d.dev].color===me&&d.dev<16)P.push(`En la apertura (${esc(n)}) te saliste de la teoría pronto, en la jugada ${Math.floor(d.dev/2)+1}.`);
    else P.push(`La apertura (${esc(n)}) la jugaste bien.`)}}catch(x){}
  const ph={apertura:0,'medio juego':0,final:0};errs.forEach(x=>ph[phaseOf(x.i)]++);
  const wph=Object.entries(ph).sort((a,b)=>b[1]-a[1])[0];if(wph&&wph[1]>=2)P.push(`Donde más fallaste fue en ${wph[0]==='final'?'el final':wph[0]==='apertura'?'la apertura':'el medio juego'} (${wph[1]} ${wph[1]>1?'imprecisiones o errores':'fallo'}).`);
  let fast=0,slow=0;if(TIME){fast=errs.filter(x=>timeFlag(x.i)==='fast').length;slow=mine.filter(x=>timeFlag(x.i)==='slow').length}
  if(fast)P.push(`⚡ Te apuraste: ${fast} de tus ${errs.length} fallos fueron jugadas hechas en muy pocos segundos.`);
  else if(slow>=3)P.push(`🐢 Pensaste mucho en ${slow} jugadas: cuida el reloj.`);
  const key=mine.filter(x=>x.m.loss>=10).sort((a,b)=>b.m.loss-a.m.loss)[0];
  if(key)P.push(`El momento clave fue <b>${esc(nm(key.i))}</b>${key.m.bestSan?`: era mejor <b>${esc(es(key.m.bestSan))}</b>`:''}.`);
  const star=mine.find(x=>x.m.cat==='brill')||mine.find(x=>x.m.cat==='great');
  if(star)P.push(`Lo mejor: <b>${esc(nm(star.i))}</b>, una jugada ${star.m.cat==='brill'?'brillante':'genial'}.`);
  // consejos para la próxima
  const tips=[];try{for(const [ic,h,t] of takeaways())if(h!=='Lo mejor')tips.push([ic,t.replace(/<button[\s\S]*?<\/button>/g,'')])}catch(x){}
  if(fast)tips.unshift(['⏱','Antes de mover, date 5 segundos para mirar qué amenaza tu rival. La mayoría de tus fallos fueron por ir rápido.']);
  const firstErr=errs.length?errs[0].i+1:0;const mineG=isMyGame();
  if(!mineG){P.length=0;tips.length=0;P.push(big.length?`${meN} cometió ${big.length} ${big.length>1?'errores importantes':'error importante'}${fast?` (${fast} por jugar muy rápido)`:''}.`:`${meN} jugó sin errores graves.`);
    try{const d=detectOpening({h:hist});if(d.named)P.push(`Apertura: ${esc(esName(d.named.name))}${d.dev>=0?`. Se salió de la teoría ${hist[d.dev].color==='w'?esc(meta.White||'las blancas'):esc(meta.Black||'las negras')} en la jugada ${Math.floor(d.dev/2)+1}`:''}.`)}catch(x){}
    if(key)P.push(`El momento clave fue <b>${esc(nm(key.i))}</b>${key.m.bestSan?`: era mejor <b>${esc(es(key.m.bestSan))}</b>`:''}.`);
    if(star)P.push(`Lo mejor de ${meN}: <b>${esc(nm(star.i))}</b>, una jugada ${star.m.cat==='brill'?'brillante':'genial'}.`)}
  return `<div class="ec" role="dialog" aria-label="Resumen de la partida"><button type="button" class="ecx" data-ec="x" title="Cerrar">✕</button>
  <h3>${head}</h3><div class="ecsub">${meN} vs ${riN}${res!=='*'?' · '+esc(res):''}</div>
  <div class="ecacc"><div class="ecme">${mineG?'Tu precisión':meN}<b>${acc(myW)}</b>${e?(mineG?`juegas como ~${e}`:`~${e}`):''}</div><div class="ecri">${riN}<b>${acc(!myW)}</b>${re?`~${re}`:''}</div></div>
  ${avisoPistas(meta.Pistas)}
  ${tiles?`<div class="ectl">${tiles}</div>`:''}
  <div class="ecsay"><div class="av">${AV}</div><div class="bb">${P.map(x=>`<p>${x}</p>`).join('')}${(()=>{try{return detectOpening({h:hist}).named?openingSidesHtml({h:hist}):''}catch(x){return ''}})()}</div></div>
  ${tips.length?`<b>Para la próxima:</b><ul class="ectips">${tips.slice(0,3).map(([ic,t])=>`<li><span>${ic}</span><span>${t}</span></li>`).join('')}</ul>`:''}
  <div class="ecbt"><div class="ecsh"><button type="button" class="pri" data-ec="rev">★ Revisar la partida</button><button type="button" data-share="1">${SHICO} Compartir</button></div>${firstErr?`<button type="button" data-ec="err" data-to="${firstErr}">${mineG?'Repasar mis errores':'Repasar errores'}</button>`:''}${keyMoments().length?'<button type="button" data-ec="kmom">⭐ Momentos clave</button>':''}<button type="button" data-ec="rinf">📋 Informe</button><button type="button" data-ec="x">Cerrar</button></div></div>`}
function showEndCard(){if(!an||!hist.length)return;let c=$('ecard');if(!c){c=document.createElement('div');c.id='ecard';$('bwrap').append(c);
    c.addEventListener('click',e=>{if(e.target===c){c.classList.add('hid');return}const b=e.target.closest('[data-ec]');if(!b)return;const k=b.dataset.ec;c.classList.add('hid');
      if(k==='rev'){go(1);return}if(k==='err'){go(+b.dataset.to);return}
      if(k==='kmom'||k==='rinf'){const t=document.createElement('button');t.dataset.c=k;t.hidden=true;$('coach').append(t);t.click();t.remove()}})}
  c.innerHTML=endCardHtml();c.classList.remove('hid')}
function showReport(){if(!an)return;const myW=!flipped,P=phaseAcc(myW),e=gameElo(myW),re=gameElo(!myW);
  const sk=an.skills||awardSkills(gameKey());
  const ph=Object.entries(P).map(([k,v])=>{if(!v)return `<div class="phg"><span>${k[0].toUpperCase()+k.slice(1)}</span><b class="line">—</b></div>`;const g=gradeOf(v.a);
    return `<div class="phg" title="Precisión ${v.a.toFixed(1)} en ${v.n} jugadas"><span>${k[0].toUpperCase()+k.slice(1)}</span><b style="color:${g[3]}">${g[1]} ${g[2]}</b></div>`}).join('');
  const T=takeaways();
  puzSay(`<b>📋 Informe de la partida</b> <span class="line">${e?`Jugaste como un <b>Elo ~${e}</b>${re?` · tu rival como ~${re}`:''} (estimado por la precisión sin contar la teoría; no es tu rating real).`:'Partida muy corta o casi toda de teoría: no puedo estimar tu Elo.'}</span>
  <div class="phgs">${ph}</div>
  <div class="tkw">${T.map(([ic,h,t,go_,pr])=>`<div class="tk"><span class="tki">${ic}</span><span><b>${h}:</b> ${t} ${go_?`<button class="small" data-c="kgo" data-to="${go_}">Ver</button>`:''}${pr?`<button class="small pri" data-c="${pr[1]}" data-t="${pr[2]}">Ir</button>`:''}</span></div>`).join('')}</div>
  <b>🏅 Habilidades en esta partida</b>${skillsHtml(sk.G,sk.earned)}`,
  `<button data-c="vsr" title="Compara tu partida con la de tu rival, fase por fase">⚖ Vs rival</button>${TIME?'<button data-c="clk" title="Dónde gastaste tu tiempo">⏱ Tu reloj</button>':''}<button data-c="cpgn" title="Copia la partida en formato PGN para pegarla donde quieras">📋 Copiar PGN</button><button data-c="expgn" title="Descarga la partida con comentarios">⬇ PGN</button><button data-c="vsback">Volver al resumen</button>`)}
function autoStop(hold){if(auto){clearTimeout(auto.t);auto=null}autoHeld=!!hold}
function autoPlay(){if(!an)return;autoHeld=false;if(idx>=fens.length-1)go(0);auto={exp:idx,t:0};draw();autoTick()}
function autoTick(){const A=auto;if(!A)return;
  A.t=setTimeout(()=>{if(auto!==A)return;
    if(idx!==A.exp||view||game||trySt||prac){autoStop();return}
    if(idx>=fens.length-1){autoStop();draw();return}
    go(idx+1);A.exp=idx;const m=an.moves[idx-1],mine=hist[idx-1].color===(flipped?'b':'w');
    if(mine&&autoStops().includes(dcat(m))){autoStop(true);coach();return}
    autoTick()},LS.get('autoMs',1600))}
function drawUser(){const svg=$('uarrows');if(!svg)return;const pon=typeof PRE!=='undefined'&&game&&trySt&&trySt.game,QQ=pon?PREQ:[],pre=pon?QQ.map((m,i)=>shade(m.from,'#c0392b',.35)+shade(m.to,'#c0392b',.45)).join('')+QQ.map(m=>arrow(m.from+m.to,'rgba(192,57,43,.8)')).join('')+(QQ.length>1?QQ.map((m,i)=>{const [x,y]=dXY(m.to);return `<circle cx="${x+.82}" cy="${y+.18}" r=".15" fill="#c0392b"/><text x="${x+.82}" y="${y+.235}" font-size=".19" text-anchor="middle" fill="#fff" font-weight="700" font-family="sans-serif">${i+1}</text>`}).join(''):'')+(PRE&&PRE.from?shade(PRE.from,'#c0392b',.45)+(()=>{const B=preBoard();return preTargets(PRE.from).map(q=>{const [x,y]=dXY(q);return B[q]?`<circle cx="${x+.5}" cy="${y+.5}" r=".42" fill="none" stroke="rgba(192,57,43,.55)" stroke-width=".08"/>`:`<circle cx="${x+.5}" cy="${y+.5}" r=".15" fill="rgba(192,57,43,.55)"/>`}).join('')})():''):'';const k=curFen().split(' ')[0];
  if(k!==UA.key){UA={key:k,a:{},s:{}}}
  svg.innerHTML=pre+Object.entries(UA.s).map(([sq,c])=>ring(sq,c).replace('r=".3"','r=".42"').replace('stroke-width=".08"','stroke-width=".09"')).join('')+Object.entries(UA.a).map(([u,c])=>arrow(u,c)).join('')+juSuyas()}
function edFen(){const rows=ED.b.map(r=>{let s='',n=0;for(const p of r){if(!p)n++;else{if(n){s+=n;n=0}s+=p}}return s+(n||'')});
  const at=sq=>{const [r,c]=rcOf(sq);return ED.b[r][c]};let c='';
  if(at('e1')==='K'){if(at('h1')==='R')c+='K';if(at('a1')==='R')c+='Q'}if(at('e8')==='k'){if(at('h8')==='r')c+='k';if(at('a8')==='r')c+='q'}
  return rows.join('/')+' '+ED.turn+' '+(c||'-')+' - 0 1'}
function edCheck(){const f=edFen(),pos=f.split(' ')[0],R=pos.split('/');
  if((pos.match(/K/g)||[]).length!==1||(pos.match(/k/g)||[]).length!==1)return 'Tiene que haber exactamente un rey de cada color.';
  if(/[pP]/.test(R[0]+R[7]))return 'No puede haber peones en la primera ni en la última fila.';
  const o=f.split(' ');o[1]=ED.turn==='w'?'b':'w';try{if(new Chess(o.join(' ')).in_check())return `El rey de las ${ED.turn==='w'?'negras':'blancas'} está en jaque y no le toca mover: así no puede ser.`}catch(e){}
  const v=new Chess().validate_fen(f);return v.valid?'':'Posición no válida: '+v.error}
function edStart(fen){autoStop&&autoStop();game=null;gs=null;prac=null;trySt=null;ED={b:parseFen(fen||curFen()||new Chess().fen()),turn:(fen||curFen()||'x w').split(' ')[1]||'w',sel:'P'};edRender()}
function edRender(){view={fen:edFen(),hl:null,trying:true,marks:{},arrows:'',preview:true};draw();
  const pb=(p)=>`<button data-c="edp" data-p="${p}" class="edb${ED.sel===p?' pri':''}" title="${p==='x'?'Borrar':({K:'Rey',Q:'Dama',R:'Torre',B:'Alfil',N:'Caballo',P:'Peón'})[p.toUpperCase()]+(/[QR]/.test(p.toUpperCase())?(p===p.toUpperCase()?' blanca':' negra'):(p===p.toUpperCase()?' blanco':' negro'))}">${p==='x'?'🧽':`<img src="${PIECES[(p===p.toUpperCase()?'w':'b')+p.toUpperCase()]}" alt="${p}">`}</button>`;
  const err=edCheck();
  puzSay(`<b>✏ Editor de posición</b> <span class="line">Elige una pieza y toca las casillas para ponerla (clic derecho o 🧽 para borrar).</span>
  <span class="edpal">${'KQRBNP'.split('').map(pb).join('')}</span><span class="edpal">${'kqrbnp'.split('').map(pb).join('')}${pb('x')}</span>
  <span class="edrow">Juegan: <button class="small" data-c="edturn">${ED.turn==='w'?'⚪ blancas':'⚫ negras'}</button><button class="small" data-c="edstart">Inicial</button><button class="small" data-c="edclear">Vaciar</button><button class="small" data-c="edflip">⇅ Girar</button></span>
  <span class="edrow"><input id="edfen" value="${esc(edFen())}" aria-label="FEN"><button class="small" data-c="edfenl" title="Carga la posición escrita en FEN">Cargar FEN</button></span>
  ${err?`<span class="line" style="color:var(--bad)">⚠ ${esc(err)}</span>`:'<span class="line cw-ok">✓ Posición válida.</span>'}`,
  `<button class="pri" data-c="edana"${err?' disabled':''}>🔍 Analizar aquí</button><button data-c="edplay"${err?' disabled':''}>🎓 Jugar desde aquí</button>`)}
function edTap(s,erase){const [r,c]=rcOf(s);const cur=ED.b[r][c];ED.b[r][c]=erase||ED.sel==='x'||cur===ED.sel?null:ED.sel;edRender()}
function otByFen(){if(OTF)return OTF;OTF={};const walk=(t,g,d)=>{OTF[fkey(g.fen())]=OTF[fkey(g.fen())]||t;if(d>24)return;
    for(const [u,ch] of Object.entries(t.ch)){const m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)continue;walk(ch,g,d+1);g.undo()}};
  walk(OT,new Chess(),0);return OTF}
async function apLocal(fen){const D=await apDatos(),r=D&&D.p[fkey(fen)];if(!r)return null;
  const [t,...M]=r.split(';').map(x=>x.split(','));
  return {local:true,white:+t[0],draws:+t[1],black:+t[2],moves:M.map(([u,w,d,b])=>({uci:u,san:sanOf(fen,u)[0],white:+w,draws:+d,black:+b}))}}
async function liExplorer(fen,db){const tok=LS.get('liToken','');const k=db+'|'+fen;if(exCache[k])return exCache[k];const PC=exPGet(k)||(db==='lichess'?await apLocal(fen):null);if(!tok)return PC||{err:'token'};
  const q=`fen=${encodeURIComponent(fen)}&moves=12&topGames=0&recentGames=0`;
  const url=db==='masters'?`https://explorer.lichess.ovh/masters?${q}`:`https://explorer.lichess.ovh/lichess?variant=standard&speeds=blitz,rapid,classical&ratings=${LS.get('exRatings','1200,1400,1600,1800')}&${q}`;
  try{const r=await fetch(url,{headers:{Authorization:'Bearer '+tok}});if(!r.ok)return PC||{err:String(r.status)};const j=await r.json();exPPut(k,j);return exCache[k]=j}catch(e){return PC||{err:'net'}}}
async function tablebase(fen){const k='tb|'+fen;if(exCache[k])return exCache[k];
  try{const r=await fetch('https://tablebase.lichess.ovh/standard?fen='+encodeURIComponent(fen));if(!r.ok)return {err:String(r.status)};return exCache[k]=await r.json()}catch(e){return {err:'net'}}}
function myTree(){const T=LS.get('todas',null);if(!T)return null;const L=Object.values(T.g).filter(g=>g.mv);if(MYT&&MYT.n===L.length)return MYT;
  const M={};for(const G of L){const g=new Chess();for(const t of G.mv.split(' ')){const k=fkey(g.fen()),m=g.move(t,{sloppy:true});if(!m)break;
      const o=(M[k]=M[k]||{})[m.san]=(M[k]||{})[m.san]||{n:0,v:0,t:0,d:0,u:m.from+m.to+(m.promotion||'')};o.n++;o[G.r]++}}
  return MYT={n:L.length,M}}
function exRow(fen,u,san,n,bar,extra){return `<button class="exr" data-c="xmv" data-u="${u}"><b>${esc(es(san))}</b><span class="exn">${n}</span>${bar||''}<span class="exx">${extra||''}</span></button>`}
async function exTabHtml(fen,tab){const g=new Chess(fen);
  if(tab==='tb'){const x=await tablebase(fen);if(x.err)return `<p class="line">No pude consultar las tablas de finales (${esc(x.err==='net'?'sin conexión':x.err)}). Necesitan internet.</p>`;
    const side=g.turn()==='w'?'blancas':'negras',other=g.turn()==='w'?'negras':'blancas',N=x.dtm!=null?Math.ceil(Math.abs(x.dtm)/2):null;
    const C={win:`<b class="cw-ok">Ganan las ${side}</b>${N?` · mate en ${N}`:''}`,loss:`<b style="color:var(--bad)">Ganan las ${other}</b>${N?` · mate en ${N}`:''}`,draw:'<b>Tablas</b> con juego perfecto','cursed-win':`Las ${side} ganan, pero la regla de 50 jugadas lo hace tablas`,'blessed-loss':`Las ${other} ganan, pero la regla de 50 jugadas lo hace tablas`,'maybe-win':`Probablemente ganan las ${side}`,'maybe-loss':`Probablemente ganan las ${other}`}[x.category]||'Sin datos';
    const lab={loss:['Gana','var(--ok)'],draw:['Tablas','#888'],win:['Pierde','var(--bad)'],'blessed-loss':['Gana*','var(--ok)'],'cursed-win':['Pierde*','var(--warn)'],'maybe-loss':['Gana?','var(--ok)'],'maybe-win':['Pierde?','var(--warn)']};
    return `<p>🏁 <b>Juego perfecto</b> (tablas de 7 piezas): ${C}.</p>`+(x.moves||[]).slice(0,12).map(m=>{const l=lab[m.category]||['?','#888'];
      const d=m.dtm!=null?`mate en ${Math.ceil(Math.abs(m.dtm)/2)}`:m.dtz!=null&&m.category!=='draw'?`${Math.abs(m.dtz)} para cambiar`:'';
      return exRow(fen,m.uci,m.san,`<b style="color:${l[1]}">${l[0]}</b>`,'',d)}).join('')}
  if(tab==='mine'){const T=myTree();if(!T)return '<p class="line">Importa todas tus partidas (Estadísticas → "Importar todas mis partidas") y aquí verás qué jugaste tú en esta posición y cómo te fue.</p>';
    const o=T.M[fkey(fen)];if(!o)return `<p class="line">No tienes partidas con esta posición (miro las primeras 8 jugadas de ${T.n} partidas).</p>`;
    return '<p class="line">Tus partidas que pasaron por aquí: ganadas · tablas · perdidas.</p>'+Object.entries(o).sort((a,b)=>b[1].n-a[1].n).map(([san,s])=>exRow(fen,s.u,san,`${s.n}`,wdl(s.v,s.t,s.d),`ganas ${pct(s.v,s.n)}%`)).join('')}
  // explorador
  const node=otByFen()[fkey(fen)];
  const theory=node?kids(node).slice(0,10).map(([u,ch])=>{const m=new Chess(fen).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});return m?exRow(fen,u,m.san,'📖','',ch.name?esc(esName(ch.name)):''):''}).join(''):'';
  const db=LS.get('exDb','lichess'),sw=`<span class="xdb"><button class="small${db==='lichess'?' pri':''}" data-c="xdb" data-d="lichess">Jugadores como tú</button><button class="small${db==='masters'?' pri':''}" data-c="xdb" data-d="masters">Maestros</button></span>`;
  const x=await liExplorer(fen,db);
  if(x.err){const why=x.err==='token'?(db==='masters'?'Las partidas de maestros se piden a Lichess en vivo y necesitan un <b>token gratis de Lichess</b> (🎨 → ⚙ Ajustes).':'Aquí ya se juega muy poco y no tengo datos guardados de esta posición.'):x.err==='401'?'Lichess no aceptó tu token: revísalo en 🎨 → ⚙ Ajustes.':x.err==='429'?'Lichess pide esperar un minuto.':'No pude conectar con el explorador de Lichess.';
    return `${sw}<p class="line">${why}</p>${theory?`<p class="line">Mientras tanto, la teoría que conozco:</p>${theory}`:'<p class="line">Esta posición ya no está en mi libro de aperturas.</p>'}`}
  const tot=x.white+x.draws+x.black;
  if(!tot)return `${sw}<p class="line">Nadie ha llegado a esta posición en ${db==='masters'?'partidas de maestros':'esa base'}.</p>${theory}`;
  return `${sw}${x.opening?`<p>📖 <b>${esc(esName(x.opening.name))}</b></p>`:''}<p class="line">${kfmt(tot)} partidas · blancas ${pct(x.white,tot)}% · tablas ${pct(x.draws,tot)}% · negras ${pct(x.black,tot)}%${x.local?' · datos guardados de Lichess':''}</p>`+
    x.moves.map(m=>{const n=m.white+m.draws+m.black;return exRow(fen,m.uci,m.san,`${pct(n,tot)}%`,wdl(m.white,m.draws,m.black),`${kfmt(n)}${m.averageRating?` · ${m.averageRating}`:''}`)}).join('')}
function startExplore(){ED=null;autoStop&&autoStop();const fromGame=!view&&hist.length>0;exBase={gi:fromGame?idx:null,key:fromGame?gameKey():null,fen:view&&view.fen?view.fen:(fens[idx]||new Chess().fen())};exLine=[];exTabSel=null;startExplore0()}
function exploreMove(from,to){const f=trySt.fen;
  // revisando juntos, mover la jugada que sigue en la partida es avanzar, no abrir una variante
  if(JU&&!exLine.length&&exBase.gi===idx&&f===fens[idx]&&hist[idx]&&hist[idx].from===from&&hist[idx].to===to&&(!hist[idx].promotion||hist[idx].promotion===PROMO)){trySt=null;go(idx+1);return}
 exploreMove0(from,to);if(trySt&&trySt.fen!==f&&view&&view.hl)exLine.push(view.hl.san)}
async function evalExplore(){
  const fen=trySt.fen,g=new Chess(fen),wtm=g.turn()==='w',pcs=fen.split(' ')[0].replace(/[^a-z]/gi,'').length;
  const tabs=[['ex','📊 Explorador'],['mine','🗂 Mis partidas']];if(pcs<=7)tabs.push(['tb','🏁 Juego perfecto']);
  let tab=exTabSel&&tabs.some(t=>t[0]===exTabSel)?exTabSel:pcs<=7?'tb':'ex';
  const btns='<button data-c="xundo">Deshacer</button><button data-c="xedit" title="Poner las piezas como quieras">✏ Editar</button><button data-c="xsave" title="Guarda esta línea con una nota">💾 Guardar</button><button data-c="xstud">📚 Estudios</button><button data-c="pback">Salir de explorar</button>';
  $('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p id="xev">${g.in_checkmate()?'Jaque mate.':g.game_over()?'La partida terminó (tablas).':'Pensando…'}</p>
    ${exLine.length?`<p class="line">${JU?'Están probando':'Tu línea'}: ${esc(exLine.map(es).join(' '))}</p>`:''}<div class="xtabs">${tabs.map(([k,n])=>`<button class="small${k===tab?' on':''}" data-c="xtab" data-t="${k}">${n}</button>`).join('')}</div><div id="xbody"><p class="line">Cargando…</p></div></div><div class="row">${btns}</div></div>`;
  exTabHtml(fen,tab).then(h=>{if(trySt&&trySt.explore&&trySt.fen===fen){const b=$('xbody');if(b)b.innerHTML=h}}).catch(()=>{});
  if(g.game_over())return;
  try{const es_=await getEngines();const x=await es_[0].eval(fen,16,1500);
    if(!trySt||!trySt.explore||trySt.fen!==fen)return;
    const cp=toCp(x.sc,wtm),sc=x.sc&&{t:x.sc.t,v:wtm?x.sc.v:-x.sc.v};
    view.ev={cp,sc};view.arrows=x.best&&x.best!=='(none)'?arrow(x.best,'#5b9e3a'):'';draw();
    const b=uciToSan(fen,x.best),line=sanLine(fen,x.pv,5),who=cp>60?'Ventaja de las blancas':cp<-60?'Ventaja de las negras':'Posición equilibrada';
    const e=$('xev');if(e)e.innerHTML=`${who} (${fmt(cp,sc)}). Juegan ${wtm?'blancas':'negras'}. Lo mejor: <b>${esc(es(b))}</b> (flecha verde).${line?` <span class="line">Línea: ${esc(line)}</span>`:''}`;
  }catch(e){const el=$('xev');if(el)el.textContent='No pude usar Stockfish: '+(e.message||e)}}
function exGoto(fen0,sans){exStack=[];const g=new Chess(fen0);let last=null;exLine=[];for(const s of sans){const f=g.fen(),m=g.move(s,{sloppy:true});if(!m)break;exStack.push(f);exLine.push(m.san);last=m}
  trySt={fen:g.fen(),best:'',sel:null,fails:0,explore:true};view={fen:g.fen(),hl:last,trying:true,marks:{},arrows:''};draw();evalExplore()}
function noteMark(i){if(!noteCache||noteCache.k!==hist.length)noteCache={k:hist.length,n:hist.length?notesOf():{}};return noteCache.n[i]?'<span class="tt" title="Tiene una nota tuya">💬</span>':''}
function varsHere(i){const V=LS.get('variantes',{});return (V[gameKey()]||[]).map((v,k)=>({...v,k})).filter(v=>v.gi===i)}
function studyHtml(i){if(!hist.length)return '';const n=noteOf(i),V=varsHere(i);
  return `<div class="stud">${n?`<div class="note">💬 ${esc(n)}</div>`:''}${V.map(v=>`<button class="small" data-c="vopen" data-g="${esc(gameKey())}" data-v="${v.k}" title="${esc(v.note||'')}">🌿 ${esc(v.sans.map(es).join(' ').slice(0,60))}${v.note?' · '+esc(v.note.slice(0,30)):''}</button>`).join('')}<button class="small" data-c="vnote">✎ ${n?'Editar nota':'Nota'}</button></div>`}
function saveNote(i,t){const N=LS.get('notas',{}),k=gameKey(),o=N[k]||{};if(t)o[i]=t;else delete o[i];N[k]=o;LS.set('notas',N);noteCache=null;list();draw()}
function studiesList(){const V=LS.get('variantes',{}),L=[];for(const [k,a] of Object.entries(V))a.forEach((v,j)=>L.push({...v,k,j}));L.sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  puzSay(`<b>📚 Tus estudios y variantes</b> <span class="line">Líneas que guardaste desde Explorar. Toca una para abrirla.</span><div class="lessons">${L.length?L.slice(0,40).map(v=>`<button data-c="vopen" data-g="${esc(v.k)}" data-v="${v.j}">🌿 ${esc(v.sans.length?v.sans.map(es).join(' ').slice(0,70):'(posición)')}${v.note?`<br><span class="line">${esc(v.note)}</span>`:''}<span class="line"> · ${esc(v.date||'')}${v.k==='libre'?'':' · de una partida'}</span></button>`).join(''):'<p class="line">Todavía no has guardado nada. En Explorar, mueve piezas y pulsa 💾 Guardar.</p>'}</div>`,'')}
function exBtn(){const h=$('opan').querySelector('h2');if(h&&!$('oexb'))h.insertAdjacentHTML('afterend','<button type="button" class="small" id="oexb" title="Qué se juega más en esta posición y cuánto gana cada jugada">📊 Explorador de aperturas</button>')}
// importación: guarda las primeras jugadas de cada partida para "Mis partidas"
function pgnMoves(pgn){const body=pgn.replace(/\[[^\]]*\]/g,'').replace(/\{[^}]*\}/g,'').replace(/\d+\.(\.\.)?/g,' ');return body.split(/\s+/).filter(t=>t&&!/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)).slice(0,16).join(' ')}
function settingsHtml(){return SETTINGS.map(f=>f()).join('')}
function wireSettings(){const box=$('themes').querySelector('[data-p="aj"]');if(!box)return;box.innerHTML=settingsHtml()}
// asentado muy sutil de la pieza al caer (y vibración corta en el celular)
// "física" sutil al agarrar una pieza: se levanta un poco y se inclina como un resorte según hacia dónde la mueves
function phyStart(d,x){if(!LS.get('asentar',true)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const P=d.phy={x,px:x,ang:0,vel:0,sc:1};d.gh.style.filter='drop-shadow(0 8px 9px rgba(0,0,0,.38))';
  const step=()=>{if(drag!==d){return}const v=P.x-P.px;P.px=P.x;
    const target=Math.max(-11,Math.min(11,v*1.1));P.vel+=(target-P.ang)*.22;P.vel*=.72;P.ang+=P.vel;P.sc+=(1.07-P.sc)*.25;
    d.gh.style.transform=`translate(-50%,-50%) rotate(${P.ang.toFixed(2)}deg) scale(${P.sc.toFixed(3)})`;requestAnimationFrame(step)};
  requestAnimationFrame(step)}
function showLegend(){puzSay(`<b>Qué significa cada símbolo</b><div class="legl">${Object.entries(CATS).map(([k,c])=>`<div><span class="tag ${c[2]}">${c[0]}</span> <b>${c[1]}</b>: ${LEG[k]}</div>`).join('')}</div>`,an?'<button data-c="vsback">Volver al resumen</button>':'')}
function brillFx(sq,cat){setTimeout(()=>play('brill'),200);if(!LS.get('asentar',true)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const bw=$('bwrap'),cl='fx-'+cat;bw.classList.remove('fx-brill','fx-great');void bw.offsetWidth;bw.classList.add(cl);setTimeout(()=>bw.classList.remove(cl),1000);
  const cell=document.querySelector(`[data-sq="${sq}"]`);if(!cell)return;const sp=document.createElement('span');sp.className='spark'+(cat==='great'?' g':'');
  if(cat==='brill')for(let k=0;k<8;k++){const a=k*Math.PI/4,i=document.createElement('i');i.animate([{transform:'translate(-50%,-50%)',opacity:1},{transform:`translate(${Math.cos(a)*420-50}%,${Math.sin(a)*420-50}%)`,opacity:0}],{duration:650,delay:280,easing:'ease-out',fill:'both'});sp.appendChild(i)}
  cell.appendChild(sp);setTimeout(()=>sp.remove(),1200)}
function settle(img){if(LS.get('asentar',true))img.animate(document.body.classList.contains('pz-oj')?[{transform:'scale(1.18,.78)'},{transform:'scale(.9,1.12)'},{transform:'scale(1.04,.97)'},{transform:'none'}]:[{transform:'scale(1.03)'},{transform:'scale(.992)'},{transform:'none'}],{duration:document.body.classList.contains('pz-oj')?380:150,easing:'ease-out'});
  if(LS.get('vibrar',true)&&navigator.vibrate&&matchMedia('(pointer:coarse)').matches)try{navigator.vibrate(8)}catch(e){}}   // ganchos por modo de puzzle: ok(st,mv), fail(st,mv,g) -> true si lo maneja, say(t,b)
function lpBounce(st,mv,g){st.fails++;st.busy=true;view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:'',badge:sello(mv)};draw();animate(mv.from,mv.to,mv);
  setTimeout(()=>{if(trySt!==st)return;view={fen:st.fen,hl:null,trying:true,marks:{},arrows:st.svg||''};draw();animate(mv.to,mv.from,null);flash(mv.from);st.busy=false},1100)}
function lpShowAnswer(st){const L=st.lp,u=L.mv[L.k];trySt=null;setTimeout(()=>{if(trySt)return;view={fen:st.fen,hl:null,trying:true,marks:{},arrows:arrow(u,'#5b9e3a')};draw()},650);return es(uciToSan(st.fen,u)||'')}
function dayPuzzle(d){const P=DPOOL();return P[hashStr('dia'+d)%P.length]}
function dayState(d){const S=LS.get('pdia',{});return S[d]||{lives:5,done:false,ok:false}}
function daySave(d,o){const S=LS.get('pdia',{});S[d]=o;const ks=Object.keys(S).sort();while(ks.length>60)delete S[ks.shift()];LS.set('pdia',S)}
function dayStreak(){const S=LS.get('pdia',{});let n=0,t=Date.now();for(;;){const d=new Date(t).toLocaleDateString('sv');if(S[d]&&S[d].ok){n++;t-=DAY}else if(d===today()&&!(S[d]&&S[d].done)){t-=DAY}else break}return n}
function dayOpen(d){d=d||today();DAYD=d;const p=dayPuzzle(d),S=dayState(d);
  if(S.done){view={fen:p[1],hl:null,trying:false,marks:{},arrows:''};flipped=new Chess(p[1]).turn()==='w';draw();return dayEnd(d,true)}
  const st=lpStart(p,'dia');st.lp.day=d;
  LPH.dia.say(`Juegan ${st.lp.me==='w'?'blancas':'negras'}. Encuentra la mejor jugada.`)}
function dayEnd(d,again,ans){const S=dayState(d),p=dayPuzzle(d);
  const share=`♟ Puzzle del día ${d}: ${S.ok?'✅':'❌'} ${hearts(S.lives)}${S.ok?` · racha ${dayStreak()} 🔥`:''}`;
  puzSay(`<b>📅 Puzzle del día</b> <span class="line">${d}</span><br>${S.ok?`${CO().s.ok} Resuelto con ${hearts(S.lives)}.`:`Se acabaron las vidas.${ans?` Era <b>${esc(ans)}</b> (flecha verde).`:''}`}${again?' <span class="line">Ya lo jugaste.</span>':''} Racha: <b>${dayStreak()}</b> ${dayStreak()===1?'día':'días'} 🔥. ${d===today()?'Mañana a medianoche hay otro.':''}<span class="line">Puzzle de ${p[3]} puntos · ${esc(share)}</span>${lpPorque(p)}`,
    `<button class="pri" data-c="pdshare" data-t="${esc(share)}">📋 Copiar resultado</button><button data-c="pdarch">Días anteriores</button><button data-c="tmenu">Volver</button>`)}
function dayArchive(){const L=[];for(let k=0;k<14;k++){const d=new Date(Date.now()-k*DAY).toLocaleDateString('sv'),S=dayState(d);L.push(`<button data-c="pdgo" data-d="${d}">${k===0?'Hoy':d} · ${S.done?(S.ok?'✅ '+hearts(S.lives):'❌'):'sin jugar'}</button>`)}
  puzSay(`<b>📅 Puzzles de días anteriores</b> <span class="line">Los de días pasados no cuentan para la racha.</span><div class="lessons tgrid">${L.join('')}</div>`,'<button data-c="tmenu">Volver</button>')}
function pathMap(w){const C=LS.get('camino',{lv:0,st:{}});if(w==null)w=Math.min(9,Math.floor(C.lv/10));const W=WORLDS[w];
  const lv=[...Array(10)].map((_,k)=>{const L=w*10+k,s=C.st[L]||0,lock=L>C.lv;return `<button data-c="pthgo" data-l="${L}"${lock?' disabled':''} class="pthl${L===C.lv?' pri':''}"><b>${lock?'🔒':L+1}</b><span>${lock?'':s?'⭐'.repeat(s):L===C.lv?'¡Ahora!':''}</span></button>`}).join('');
  const tot=Object.values(C.st).reduce((a,b)=>a+b,0);
  puzSay(`<b>🗺 Camino de puzzles</b> · ${W[1]} Mundo ${w+1}: <b>${W[0]}</b> <span class="line">Cada nivel son 5 puzzles; pasas con 4 bien a la primera. ⭐⭐⭐ = 5 de 5. Estrellas: ${tot} de 300.</span><div class="pthg">${lv}</div>`,
    `${w>0?`<button data-c="pthw" data-w="${w-1}">◀ ${WORLDS[w-1][1]}</button>`:''}${w<9&&C.lv>=(w+1)*10?`<button data-c="pthw" data-w="${w+1}">${WORLDS[w+1][1]} ▶</button>`:''}<button data-c="tmenu">Volver</button>`)}
function pathStart(L){const seen=new Set(),list=[];for(let k=0;k<5;k++){const p=lpPick(()=>true,pathTarget(L)+k*12,seen);if(!p)break;seen.add(p[0]);list.push(p)}
  PATH={L,k:0,ok:0,res:[],list};pathNext()}
function pathHead(){const P=PATH,W=WORLDS[Math.floor(P.L/10)];return `<b>${W[1]} Nivel ${P.L+1}</b> · puzzle ${Math.min(P.k+1,5)} de 5 · ${P.res.map(r=>r?'✅':'❌').join('')}${'▫️'.repeat(5-P.res.length)}`}
function pathNext(){const P=PATH;if(!P)return;if(P.k>=P.list.length)return pathEnd();const st=lpStart(P.list[P.k],'path');LPH.path.say(`Juegan ${st.lp.me==='w'?'blancas':'negras'}.`)}
function pathEnd(){const P=PATH;PATH=null;const C=LS.get('camino',{lv:0,st:{}}),s=P.ok>=5?3:P.ok>=4?2:0,pass=s>0;
  if(pass){C.st[P.L]=Math.max(C.st[P.L]||0,s);if(P.L===C.lv)C.lv=Math.min(99,C.lv+1);LS.set('camino',C);sfx('ok')}else sfx('bad');
  const newWorld=pass&&P.L%10===9;
  puzSay(`${pass?`🎉 <b>¡Nivel ${P.L+1} superado!</b> ${'⭐'.repeat(s)}`:`Nivel ${P.L+1}: ${P.ok} de 5. Necesitas 4 para pasar.`}${newWorld?`<br>${WORLDS[Math.floor(P.L/10)+1]?.[1]||'🏆'} ¡Desbloqueaste el mundo <b>${WORLDS[Math.floor(P.L/10)+1]?.[0]||'final'}</b>!`:''}`,
    `${pass&&P.L<99?`<button class="pri" data-c="pthgo" data-l="${P.L+1}">Siguiente nivel</button>`:''}<button${pass?'':' class="pri"'} data-c="pthgo" data-l="${P.L}">Repetir</button><button data-c="pthmap">Mapa</button>`)}
function duelMenu(){const R=LS.get('duelo',{w:0,l:0,d:0});
  puzSay(`<b>⚔ Duelo de puzzles</b> <span class="line">3 minutos, los dos con los mismos puzzles, que se ponen cada vez más difíciles. 3 fallos y quedas fuera. Gana quien resuelva más. Tu marcador: ${R.w} ganados · ${R.d} empates · ${R.l} perdidos.</span><div class="lessons tgrid">${DUELR.map(r=>`<button data-c="duelgo" data-k="${r.k}">${r.n}<br><span class="line">resuelve uno cada ~${r.t} s</span></button>`).join('')}</div>`,'<button data-c="tmenu">Volver</button>')}
function duelStart(k){const R=DUELR.find(r=>r.k===k)||DUELR[1];if(DUEL)clearInterval(DUEL.tick);
  const seen=new Set(),list=[];for(let i=0;i<40;i++){const p=lpPick(()=>true,500+i*45,seen);if(!p)break;seen.add(p[0]);list.push(p)}
  DUEL={R,list,t0:Date.now(),me:{n:0,e:0,k:0},rv:{n:0,e:0,k:0,at:Date.now()+R.t*1000*(.7+Math.random()*.6)},over:false};
  DUEL.tick=setInterval(duelTick,250);duelNext()}
function duelHead(){const D=DUEL,s=duelLeft(),x=o=>`✔ <b>${o.n}</b> ${'❌'.repeat(o.e)}${'▫️'.repeat(3-o.e)}`;
  return `<span class="duelh"><span class="rt">⏱ ${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}</span> · Tú ${x(D.me)} · ${esc(D.R.n)} ${x(D.rv)}</span>`}
function duelTick(){const D=DUEL;if(!D||D.over)return;const h=$('coach').querySelector('.duelh');if(!h){clearInterval(D.tick);DUEL=null;return}
  const r=D.rv;if(r.e<3&&Date.now()>=r.at){const p=D.list[r.k]||D.list[D.list.length-1],pr=1/(1+Math.pow(10,(p[3]-D.R.r)/400));
    if(Math.random()<Math.min(.97,pr+.15))r.n++;else r.e++;r.k++;r.at=Date.now()+D.R.t*1000*(.6+Math.random()*.8)*(1+r.k*.04)}
  h.outerHTML=duelHead();
  if(duelLeft()<=0||(D.me.e>=3&&(r.e>=3||r.n>D.me.n))||(r.e>=3&&D.me.n>r.n))duelEnd()}
function duelNext(){const D=DUEL;if(!D||D.over)return;if(D.me.e>=3){LPH.duel.say('Te quedaste sin vidas: mira cómo termina tu rival…');trySt=null;return}
  const p=D.list[D.me.k];if(!p)return duelEnd();const st=lpStart(p,'duel');LPH.duel.say(`Juegan ${st.lp.me==='w'?'blancas':'negras'}. ¡Rápido!`)}
function duelEnd(){const D=DUEL;if(!D||D.over)return;D.over=true;clearInterval(D.tick);trySt=null;if(view)view.trying=false;draw();
  const a=D.me.n,b=D.rv.n,R=LS.get('duelo',{w:0,l:0,d:0}),res=a>b?'w':a<b?'l':'d';R[res]++;LS.set('duelo',R);sfx(res==='w'?'ok':'bad');DUEL=null;
  puzSay(`🏁 <b>${res==='w'?'¡Ganaste el duelo!':res==='l'?'Ganó tu rival.':'¡Empate!'}</b> Tú ${a} · ${esc(D.R.n)} ${b}. <span class="line">Marcador total: ${R.w} ganados · ${R.d} empates · ${R.l} perdidos.</span>`,`<button class="pri" data-c="duelgo" data-k="${D.R.k}">Revancha</button><button data-c="tduel">Otro rival</button><button data-c="tmenu">Volver</button>`)}
function tactMenu(){const D=LS.get('tacticas',{});
  puzSay(`<b>📘 Lecciones de táctica</b> <span class="line">Cada lección: te muestro un ejemplo jugada a jugada y luego resuelves 3 puzzles del mismo tema.</span>${TACT.map(([g,L])=>`<div class="lessons"><h4>${g}</h4>${L.map(([k])=>{const T=LPT[k];return `<button data-c="tlgo" data-k="${k}">${T[1]} ${T[0]} ${D[k]?'✅':''}</button>`}).join('')}</div>`).join('')}`,'<button data-c="tmenu">Volver</button>')}
function tactStart(k){const pool=LP.filter(p=>p[4].split(' ').includes(k)).sort((a,b)=>a[3]-b[3]);if(!pool.length)return;
  TL={k,ex:pool[0],list:pool.slice(1,30).filter((_,i)=>i%3===0).slice(0,3),i:-1,ok:0};tactExample()}
function tactExample(){const T=TL,p=T.ex,mv=p[2].split(' '),g=new Chess(p[1]);const first=g.move({from:mv[0].slice(0,2),to:mv[0].slice(2,4),promotion:mv[0][4]||'q'});
  const me=g.turn(),fen=g.fen();flipped=me==='b';trySt=null;game=null;prac=null;
  let N=null;try{N=narrate(fen,mv.slice(1).join(' '),me)}catch(e){}
  const L=LPT[T.k];view={fen,hl:first,trying:false,marks:{},arrows:arrow(mv[1],'#5b9e3a')};draw();
  const steps=N?N.steps.map(s=>`<li>${s.text}</li>`).join(''):'';
  puzSay(`<b>${L[1]} ${L[0]}</b><br>${tactText(T.k)}<br><b>Ejemplo:</b> juegan ${me==='w'?'blancas':'negras'}. La flecha verde es la jugada clave. Pulsa "Ver el ejemplo" para verlo moverse.${steps?`<ol class="thrl">${steps}</ol>`:''}`,
    `<button class="pri" data-c="tlplay">▶ Ver el ejemplo</button><button data-c="tlnext">Practicar (3 puzzles)</button><button data-c="tles">Lecciones</button>`)}
function tactPlay(){const p=TL.ex,mv=p[2].split(' '),g=new Chess(p[1]);g.move({from:mv[0].slice(0,2),to:mv[0].slice(2,4),promotion:mv[0][4]||'q'});
  const tok=++solTok;let k=1;const fen0=g.fen();view={fen:fen0,hl:null,trying:true,marks:{},arrows:''};draw();
  const step=()=>{if(tok!==solTok||!TL||k>=mv.length)return;const u=mv[k++],m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)return;
    view={fen:g.fen(),hl:m,trying:true,marks:{},arrows:k<mv.length?arrow(mv[k],k%2?'#5b9e3a':'#d0473c'):''};draw();animate(m.from,m.to,m);setTimeout(step,1400)};setTimeout(step,600)}
function tactNext(){const T=TL;if(!T)return;T.i++;if(T.i>=T.list.length)return tactEnd();const st=lpStart(T.list[T.i],'tles');LPH.tles.say(`Juegan ${st.lp.me==='w'?'blancas':'negras'}. Busca la ${LPT[T.k][0].toLowerCase()}.`)}
function tactEnd(){const T=TL;const D=LS.get('tacticas',{});if(T.ok>=2)D[T.k]=Math.max(D[T.k]||0,T.ok);LS.set('tacticas',D);const L=LPT[T.k];
  puzSay(`🏁 <b>${L[1]} ${L[0]}</b>: ${T.ok} de ${T.list.length} a la primera. ${T.ok>=2?'¡Lección superada! ✅':'Repítela cuando quieras para afianzarla.'}`,`<button class="pri" data-c="tlp" data-t="${T.k}">Más puzzles de este tema</button><button data-c="tles">Otras lecciones</button><button data-c="tmenu">Volver</button>`);TL=null}
// piezas de un bando que atacan una casilla
function mtAtac(b,white,sq,xr){const o=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=b[r][c];if(p&&(p===p.toUpperCase())===white&&attackSet(b,white,xr||null,SQN(r,c)).has(sq))o.push(SQN(r,c))}return o}
// por qué una posición es mate: qué salidas tapan sus piezas, cuáles cubres tú y quién ayuda a la pieza que da el jaque
function mtFinal(fen,S){
  const b=parseFen(fen),me=new Chess(fen).turn()==='w'?'b':'w',W=me==='w',K=kingSq(fen,W?'b':'w'),t=mtEn(b,S).toLowerCase();
  const own=[],mias=[];for(const q of mtVec(K)){const p=mtEn(b,q);if(p&&(p===p.toUpperCase())!==W)own.push(q);else mias.push(q)}
  const Q={};for(const q of mias)Q[q]=mtAtac(b,W,q,K);
  const cub=[{s:S,q:mias.filter(q=>Q[q].includes(S))}];let rest=mias.filter(q=>!Q[q].includes(S));
  while(rest.length){const C={};for(const q of rest)for(const s of Q[q])C[s]=(C[s]||0)+1;const s=Object.keys(C).sort((x,y)=>C[y]-C[x])[0];if(!s)break;cub.push({s,q:rest.filter(q=>Q[q].includes(s))});rest=rest.filter(q=>!Q[q].includes(s))}
  return {b,me,K,S,t,own,cub,pega:mtVec(K).includes(S)}}
function mtFinSvg(F){let h=ring(F.K,'#c0392b');for(const q of F.own)h+=xmark(q,'#888');for(const c of F.cub)for(const q of c.q)if(q!==F.S)h+=xmark(q,'#d0473c');
  for(const c of F.cub)if(c.s!==F.S){h+=shade(c.s,'#2f9e4f',.45);if(c.q.includes(F.S))h+=arrow(c.s+F.S,'#2f9e4f')}
  return h}
function mtFinTxt(F){const o=[],la='qr'.includes(F.t)?'la':'lo',Y=F.cub[0].q;
  if(F.own.length)o.push(`<b>Cruces grises</b>: ahí están sus propias piezas, que le estorban.`);
  const R=[];if(Y.length)R.push(`${mtY(Y)} ${Y.length>1?'las':'la'} ataca tu ${mtNom(F.b,F.S)}`);
  for(const c of F.cub.slice(1)){const q=c.q.filter(x=>x!==F.S);if(q.length)R.push(`${mtY(q)} ${q.length>1?'las':'la'} ataca tu ${mtNom(F.b,c.s)}`)}
  if(R.length)o.push(`<b>Cruces rojas</b>: ${R.join('; ')}.`);
  const p=F.cub.find(c=>c.s!==F.S&&c.q.includes(F.S));
  if(F.pega&&p)o.push(`<b>Flecha verde</b>: su rey no puede comerse ${pz(F.t)}, porque ${la} protege tu ${mtNom(F.b,p.s)}.`);
  else if(F.t==='n')o.push('El jaque de un caballo no se puede tapar, y nadie se lo puede comer.');
  else o.push(`Nadie puede comerse ${pz(F.t)} ni ponerse en medio.`);
  return o.map(x=>'<br>• '+x).join('')}
// compara la posición de ahora con el mate en el que acaba la línea
function mtPlan(fen,pv){
  const g=new Chess(fen),me=g.turn(),ms=[];for(const u of (pv||'').split(' ').filter(Boolean)){const m=mtMv(g,u);if(!m)break;ms.push(m);if(g.in_checkmate())break}
  if(!g.in_checkmate()||ms[ms.length-1].color!==me)return null;
  const S=ms[ms.length-1].to,F=mtFinal(g.fen(),S),W=me==='w',b=parseFen(fen);
  const de=q=>{for(let i=ms.length-1;i>=0;i--)if(ms[i].color===me&&ms[i].to===q)q=ms[i].from;return q};
  const o=de(S),opp=W?'b':'w',K0=kingSq(fen,opp);
  const est=mtAtac(b,!W,S).filter(q=>q!==K0),g1=new Chess(fen),m0=mtMv(g1,mtUci(ms[0]));
  return {fen,ms,F,S,o,K0,est,b,me,ffin:g.fen(),n:(ms.length+1)/2,ayu:F.cub.slice(1).map(c=>({s:c.s,de:de(c.s)})),jaque:g1.in_check(),resp:g1.moves({verbose:true}),m0,f1:g1.fen(),t0:mtEn(b,o).toLowerCase()}}
function mtSvg(P){let h=ring(P.K0,'#c0392b')+star(P.S,'#e0a020')+ring(P.o,'#2d7fd0');
  for(const a of P.ayu)if(a.s===a.de)h+=shade(a.s,'#2f9e4f',.45);
  for(const q of P.est)if(q!==P.S)h+=xmark(q,'#d0473c');return h}
function mtFalta(P){const L=[];
  for(const a of P.ayu)L.push(a.s===a.de?`✅ Tu ${mtNom(P.F.b,a.s)} ya está en su sitio.`:`❌ Tu ${NAME[mtEn(P.F.b,a.s).toLowerCase()]} tiene que llegar a ${a.s} (ahora está en ${a.de}).`);
  if(P.F.K===P.K0&&P.F.own.length>=2&&P.F.own.every(q=>mtEn(P.b,q)))L.push('✅ Sus propias piezas ya le tapan salidas a su rey.');
  else if(P.F.K!==P.K0)L.push(`❌ Su rey tiene que acabar en ${P.F.K} (ahora está en ${P.K0}).`);
  if(P.o===P.S)L.push(`❌ Tu ${NAME[P.F.t]} sale de la <b>estrella</b> (${P.S}) y tiene que volver a ella para dar el mate.`);
  else L.push(`❌ Falta tu ${NAME[P.F.t]} en la <b>estrella</b> (${P.S}). Ahora ${P.t0==='p'&&P.F.t!=='p'?`es el peón de ${P.o}`:`está en ${P.o}, con el círculo azul`}.`);
  if(P.est.length)L.push(`❌ Estorba${P.est.length>1?'n':''} su ${mtY(P.est.map(q=>mtNom(P.b,q)))}: cuida${P.est.length>1?'n':''} la estrella (cruz roja).`);
  return L.join('<br>')}
function mtPreg(P){const m=P.ms[0],r=P.ms[1];if(!r)return '¿Cuál es el jaque que ya es mate?';
  if(!P.jaque)return m.from===P.o?`<b>¿A qué casilla llevas tu ${NAME[P.t0]} para que en la siguiente entre en la estrella?</b>`:'<b>¿Qué otra pieza tienes que mover primero para que el mate sea imparable?</b>';
  if(P.resp.length===1&&r.to===m.to)return '<b>¿Qué pieza puedes entregar con jaque, para que el rival esté obligado a comerla?</b>';
  if(r.piece==='k')return '<b>¿Qué jaque obliga a su rey a moverse justo a donde lo quieres?</b>';
  return '<b>¿Con qué jaque empiezas, para que el rival casi no pueda elegir?</b>'}
// ¿después de cualquier respuesta hay mate en una?
function mtTodas(f1){const g=new Chess(f1);for(const r of g.moves()){g.move(r);const ok=g.moves().some(x=>x.includes('#'));g.undo();if(!ok)return false}return true}
// qué consigue la jugada que prepara el mate
function mtTras(P){const m=P.ms[0],r=P.ms[1],X=`<b>${esc(es(m.san))}</b>`;if(!r)return `${X} es jaque mate.`;
  const N=P.resp.length,fin=esc(es(P.ms[2].san.replace('#',''))),todas=P.n===2&&mtTodas(P.f1);
  if(P.jaque){
    if(N===1&&r.to===m.to)return `${X} entrega ${pz(m.piece)} a propósito. Es jaque y la única jugada del rival es comerla con ${pz(r.piece)}. ${P.n===2?`Entonces <b>${fin}</b> es mate.`:'Así queda como tú quieres.'}`;
    return `${X} es jaque y el rival solo tiene ${N===1?'una jugada':N+' jugadas'}.${todas?` ${N===1?'Después':'Haga la que haga,'} le das mate.`:' Así decides tú lo que pasa.'}`}
  let am='';try{const f=P.f1.split(' ');f[1]=P.me;f[3]='-';const g=new Chess();if(g.load(f.join(' '))){const q=g.moves().filter(x=>x.includes('#'));if(q.length)am=` Pero ahora amenazas <b>${esc(es(q.find(x=>x===P.ms[2].san)||q[0]).replace('#',''))} mate</b>.`}}catch(e){}
  return `${X} no da jaque${m.captured?'':' ni come nada'}, y por eso cuesta verla.${am}${todas?` El rival tiene ${N} ${N>1?'jugadas posibles y <b>ninguna evita el mate</b>':'jugada posible y no evita el mate'}.`:''}`}
// por qué un jaque todavía no es mate
function mtNoMate(fen){const g=new Chess(fen);if(!g.in_check())return g.in_stalemate()?'Su rey se queda sin jugadas pero sin jaque: es <b>tablas por ahogado</b>.':'No da jaque, así que todavía no es mate.';
  const M=g.moves({verbose:true}),kc=M.find(m=>m.piece==='k'&&m.captured),k=[...new Set(M.filter(m=>m.piece==='k').map(m=>m.to))],c=M.find(m=>m.captured&&m.piece!=='k'),t=M.find(m=>m.piece!=='k'&&!m.captured);
  if(kc)return `Es jaque, pero su rey se come tu ${NAME[kc.captured]} en ${kc.to}: nadie ${'qr'.includes(kc.captured)?'la':'lo'} protege.`;
  if(k.length)return `Es jaque, pero su rey se escapa a <b>${mtY(k)}</b>.`;
  if(c)return `Es jaque, pero se la come ${pz(c.piece,c.from)}.`;
  return t?`Es jaque, pero lo tapa con ${pz(t.piece,t.from)}.`:''}
function showMates(){const D=LS.get('mates',{});MT=null;PZN='';flipped=false;game=null;gs=null;prac=null;trySt=null;view=null;draw();
  puzSay(`<b>👑 Prepara el mate</b> <span class="line">Ves cómo termina el mate, qué te falta, y haces tú la jugada que lo prepara.</span><div class="lessons">${MATES.map(l=>{const n=(D[l.k]||[]).length,T=MTEX[l.k].length;return `<button data-c="mtlec" data-k="${l.k}"><b>${n>=T?'✅ ':''}${l.n}</b> · ${n} de ${T}<span class="line">${l.d}</span></button>`}).join('')}</div>`,'<button data-c="lessons">Mates básicos y finales</button>')}
function mtStart(k,i){const D=LS.get('mates',{})[k]||[],L=MTEX[k];if(!L)return;
  if(i==null){i=L.findIndex(p=>!D.includes(p[0]));if(i<0)i=0}
  const p=L[i],g=new Chess(p[1]);mtMv(g,p[2].split(' ')[0]);
  MT={k,i,p,P:mtPlan(g.fen(),p[2].split(' ').slice(1).join(' ')),ayuda:0};
  if(i<2)mtFin();else mtPlay(0)}
function mtFin(){const P=MT.P;solTok++;trySt=null;game=null;gs=null;prac=null;flipped=P.me==='b';
  view={fen:P.ffin,hl:null,trying:false,marks:{},arrows:''};view.arrows=mtFinSvg(P.F);draw();
  puzSay(`${mtHead()}<b>1 de 3 · Así va a terminar.</b> Esto es <b>jaque mate</b>, y su rey no puede hacer nada:${mtFinTxt(P.F)}`,'<button class="pri" data-c="mtver">Ya lo veo, siguiente</button><button data-c="mates">Lecciones</button>')}
// nivel 0: solo la posición · 1: qué falta · 2: qué pieza mover · 3: la jugada
function mtPlay(nv){const P=MT.P,st=lpStart(MT.p,'mate');PZN='Tu rival';MT.ayuda=nv;st.svg='';st.pp=P;
  if(nv){st.svg=mtSvg(P);setTimeout(()=>{if(trySt===st&&!st.fails&&st.lp.k===1){view.arrows=st.svg;draw()}},480)}
  LPH.mate.say(nv?`<b>2 de 3 · ¿Qué te falta?</b> La partida, un poco antes:<br>${mtFalta(P)}<br>${mtPreg(P)} Muévela tú.`
    :`Juegan ${P.me==='w'?'blancas':'negras'} y hay un mate en ${P.n}. Antes de mover, piensa: ¿cómo terminaría y qué pieza te falta?`)}
function mtPista(){const st=trySt;if(!st||!st.lp||st.lp.mode!=='mate'||st.busy)return;const L=st.lp,P=st.pp,u=L.mv[L.k];if(!P)return;senalFuera();st.pn=(st.pn||0)+1;L.hint++;
  if(L.k===1&&!MT.ayuda){MT.ayuda=1;st.pn=0;st.svg=mtSvg(P);view.arrows=st.svg;draw();LPH.mate.say(`${mtFalta(P)}<br>${mtPreg(P)}`);return}
  if(st.pn===1){view.marks={[u.slice(0,2)]:'sel'};view.arrows=(st.svg||'')+ring(u.slice(0,2),'#2d7fd0',.43);senalFuera();draw();LPH.mate.say(`Mueve ${pz(new Chess(st.fen).get(u.slice(0,2)).type,u.slice(0,2))}. ¿A dónde?`);return}
  view.marks={[u.slice(0,2)]:'sel'};view.arrows=arrow(u,'#5b9e3a');draw();LPH.mate.say(`La jugada es <b>${esc(es(uciToSan(st.fen,u)||''))}</b> (flecha verde). Hazla y te explico por qué.`)}
function mtResp(){const st=trySt;if(!st||!st.lp||st.lp.mode!=='mate'||!st.espera)return;st.espera=false;const L=st.lp,u=L.mv[L.k],g=new Chess(st.fen),r=mtMv(g,u);if(!r)return;
  st.fen=g.fen();L.k++;st.best=L.mv[L.k]||'';st.sel=null;st.pn=0;st.pp=mtPlan(st.fen,L.mv.slice(L.k).join(' '));st.busy=false;
  st.svg='';view={fen:st.fen,hl:r,trying:true,marks:{},arrows:''};draw();animate(r.from,r.to,r);
  LPH.mate.say(`El rival juega <b>${esc(es(r.san))}</b>. ${st.pp&&st.pp.n===1?'<b>¡Ahora da el mate!</b>':'¿Y ahora?'}`)}
// --- en tus partidas con el entrenador: ¿cómo le doy mate?
// sin mate a la vista: por dónde escapa su rey, quién ataca ya y quién falta
function mtZona(fen,me){const b=parseFen(fen),W=me==='w',K=kingSq(fen,W?'b':'w'),V=mtVec(K),att=attackSet(b,W,K),Z=[K,...V];
  const lib=V.filter(q=>{const p=mtEn(b,q);return !att.has(q)&&!(p&&(p===p.toUpperCase())!==W)}),ya=[],no=[];let solo=true;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=b[r][c],s=SQN(r,c);if(!p)continue;const mio=(p===p.toUpperCase())===W,t=p.toLowerCase();if(!mio){if(t!=='k')solo=false;continue}
    const A=attackSet(b,W,null,s);if(Z.some(q=>A.has(q))){if(t!=='k')ya.push(s)}else if('qrbn'.includes(t))no.push(s)}
  return {b,K,lib,ya,no,solo}}
async function mtVivo(){const G=game;if(!G||G.over||G.online)return;const fen=G.fen,s=G.color==='w'?1:-1;
  let ev=G.evFen===fen?G.ev:null;if(!ev&&G.evFen===fen&&G.evP){try{ev=await G.evP}catch(e){}}
  if(game!==G||G.fen!==fen||G.busy||new Chess(fen).turn()!==G.color)return;
  if(!ev){toast('Espera a que te toque mover');return}
  const mio=ev.sc&&ev.sc.t==='mate'&&ev.sc.v*s>0;let P=mio?mtPlan(fen,ev.pv):null;
  if(mio&&!P){try{const e2=await evalPos(fen,20,2500);if(game!==G||G.fen!==fen)return;P=mtPlan(fen,e2.pv)}catch(e){}if(game!==G||G.fen!==fen)return}
  let t,h='',av='';
  const Z=mtZona(fen,G.color),caja=Z.solo&&/[qr]/i.test(Z.b.flat().filter(p=>p&&(p===p.toUpperCase())===(s>0)).join(''))?AIDS.box(fen,s>0):null;
  if(P&&P.n>4)P=null;
  if(P){h=mtSvg(P);G.mtP=P;av=usaPista(G);
    t=P.n===1?`<b>Tienes mate en una jugada.</b> Busca un jaque con tu ${NAME[P.t0]} de ${P.o} que no le deje salida.`
      :`<b>Aquí hay un mate en ${P.n}.</b> Terminaría con tu ${NAME[P.F.t]} en ${P.S}${P.F.K!==P.K0?` y su rey en ${P.F.K}`:''}.<br>${mtFalta(P)}<br>${mtPreg(P)}`}
  else if(caja){h=caja.svg;t=`<b>Su rey está solo: ya puedes ir a por él.</b> Enciérralo contra un borde y acerca tu rey.<br>${caja.txt}`}
  else if(mio)t='<b>Hay un mate, pero es largo.</b> Pide la jugada y ve paso a paso: después de cada una vuelve a pulsar «Mate».';
  else{const cp=(ev.cp||0)*s,nm=L=>mtY([...L.slice(0,L.length>4?3:4).map(q=>'tu '+mtNom(Z.b,q)),...(L.length>4?[`${L.length-3} piezas más`]:[])]);
    if(ev.sc&&ev.sc.t==='mate')t='<b>Ahora no: es el rival quien amenaza darte mate.</b> Primero defiende a tu rey. Pide la jugada y te digo cómo.';
    else{h=ring(Z.K,'#c0392b')+Z.lib.map(q=>dot(q,'#2f9e4f',.2)).join('')+Z.ya.map(q=>shade(q,'#2f9e4f',.45)).join('');
        t=`<b>Todavía no hay un mate seguro.</b> Para prepararlo mira tres cosas:<br>1. <b>Por dónde escapa su rey</b>: ${Z.lib.length?`${mtY(Z.lib)} (círculos verdes)`:'por ningún lado, ya está encerrado. Falta un jaque que no pueda parar'}.<br>2. <b>Quién lo ataca ya</b>: ${Z.ya.length?`${nm(Z.ya)} (en verde)`:'ninguna de tus piezas'}.<br>3. <b>Quién falta</b>: ${Z.no.length?nm(Z.no):'nadie, todas tus piezas ayudan'}.<br>${cp<=-300?'Ojo: vas perdiendo material. Antes de atacar, cuida lo tuyo.':Z.ya.length>=2?'Ya tienes varias piezas cerca: quítale salidas y busca un jaque protegido.':'Con una sola pieza casi nunca hay mate: una da el jaque y otra la protege. Trae otra antes de dar jaques sueltos.'}`}}
  view.arrows=h;view.marks={};draw();
  const base=(G.say&&G.say[0]||'').replace(/<div class="ghint">[\s\S]*?<\/div>/g,'');
  gameSay(`${base}<div class="ghint">👑 ${t}<br><button type="button" class="small" data-c="ghint">Dime la jugada</button>${av}</div>`,gameBtns());
  // que se lea desde el principio del plan, no desde el final
  const sy=$('coach').querySelector('.say'),bx=sy&&sy.querySelector('.ghint');if(bx)sy.scrollTop+=bx.getBoundingClientRect().top-sy.getBoundingClientRect().top-6}

// ================= Extras: logros, brillantes, tu año, bots con personalidad, variantes y ajustes de juego =================
// --- partida guardada: datos extra (errores graves, brillantes) para logros y galería
function miniPgn(){const std=fens[0]===new Chess().fen(),startB=fens[0].split(' ')[1]==='b',n0=+fens[0].split(' ')[5]||1;let mv='';
  hist.forEach((h,i)=>{const num=n0+Math.floor((i+(startB?1:0))/2);if(h.color==='w')mv+=`${num}. `;else if(i===0)mv+=`${num}... `;mv+=h.san+' '});
  const H={White:meta.White||'?',Black:meta.Black||'?',Result:meta.Result||'*',Date:meta.Date||''};if(!std){H.SetUp='1';H.FEN=fens[0]}
  return Object.entries(H).map(([k,v])=>`[${k} "${String(v).replace(/"/g,"'")}"]`).join('\n')+'\n\n'+mv+(meta.Result||'*')}
function achGame(key){const H=LS.get('historial',{}),g=H[key];if(!g)return;const myW=myWhite();let bl=0,br=0;const BR=LS.get('brillantes',[]);let pg=null;
  an.moves.forEach((m,i)=>{if(m.white!==myW)return;if(m.cat==='blun')bl++;if(m.cat==='brill')br++;
    if((m.cat==='brill'||m.cat==='great')&&!BR.some(x=>x.key===key&&x.i===i))BR.push({key,i,cat:m.cat,fen:fens[i],san:hist[i].san,u:hist[i].from+hist[i].to,date:g.date,vs:g.vs||'',pgn:pg=pg||miniPgn(),color:myW?'w':'b'})});
  g.bl=bl;g.br=br;LS.set('historial',H);LS.set('brillantes',BR.slice(-80))}
function achData(){const HS=LS.get('habilidades',{k:{}});return {H:histCuenta(),BR:LS.get('brillantes',[]),racha:LS.get('racha',{}),lpr:LS.get('lpr',0),rush:LS.get('rushBest',0),
  dia:Object.values(LS.get('pdia',{})).filter(x=>x.ok).length,cam:LS.get('camino',{lv:0}).lv,duel:LS.get('duelo',{w:0}).w,bot:LS.get('bots',{best:0}).best,
  tac:Object.keys(LS.get('tacticas',{})).length,fin:Object.keys(LS.get('finales',{})).length,skmax:Math.max(0,...Object.values(HS.k||{}).map(o=>skLevel(o.pts))),
  acc:Math.max(0,...histCuenta().map(g=>+g.acc||0)),elo:Math.max(0,...histCuenta().map(g=>+g.elo||0))}}
function checkAch(silent){let L;try{L=JSON.parse(localStorage.getItem('logros'))}catch(e){}const first=!L;L=L||{};const D=achData(),nw=[];
  for(const a of ACH){if(L[a[0]])continue;let ok=false;try{ok=a[4](D)>=a[5]}catch(e){}if(ok){L[a[0]]=today();nw.push(a)}}
  if(nw.length||first)LS.set('logros',L);if(LS.get('logrosVistos',null)===null)LS.set('logrosVistos',first?[]:Object.keys(L).filter(k=>!nw.some(a=>a[0]===k)));if(!silent&&!first)nw.slice(0,3).forEach((a,k)=>setTimeout(()=>{toast(`<button type="button" class="achn" title="Ver mis logros">${achIco(a[1])}<span><b>¡Logro desbloqueado!</b> ${esc(a[2])}</span></button>`,'Nuevo logro: '+a[2]);const t=$('toast');t.style.pointerEvents='auto';setTimeout(()=>{t.style.pointerEvents=''},3200)},k*2600))}
// tit: qué decir en el título de la pestaña (si no se pasa, con la pestaña oculta va el mismo texto)
function toast(h,tit){let t=$('toast');if(!t){t=document.createElement('div');t.id='toast';document.body.append(t)}t.innerHTML=h;t.classList.remove('show','act');void t.offsetWidth;t.classList.add('show');if(tit||document.hidden)tiAviso(tit||t.textContent.trim());try{play('logro')}catch(e){}}
function achHtml(){const L=LS.get('logros',{}),V=LS.get('logrosVistos',[]),D=achData(),val=a=>{try{return Math.max(0,+a[4](D)||0)}catch(e){return 0}},num=v=>String(Math.floor(v*10)/10).replace('.',',');
  const GR=ACHG.map(([n,l,h])=>[n,h?l.filter(a=>L[a[0]]):l]).filter(g=>g[1].length),all=GR.flatMap(g=>g[1]),n=all.filter(a=>L[a[0]]).length;
  const prog=a=>a[6]?`Tu mejor marca: ${num(val(a))} de ${a[5]}`:`Llevas ${num(val(a))} de ${a[5]}`;
  const near=all.filter(a=>!L[a[0]]&&a[5]>1&&val(a)>0).sort((a,b)=>val(b)/b[5]-val(a)/a[5])[0];
  const card=a=>{const d=L[a[0]],v=val(a);return `<div class="ach${d?' on':''}"><span class="md">${achIco(d?a[1]:'candado')}</span><div><b>${esc(a[2])}${d&&!V.includes(a[0])?'<span class="nw">Nuevo</span>':''}</b><span class="line">${esc(a[3])}</span>${d?`<span class="line">Ganado el ${achDate(d)}</span>`:a[5]>1&&v>0?`<span class="pb"><i style="width:${Math.min(100,v/a[5]*100)}%"></i></span><span class="line">${prog(a)}</span>`:''}</div></div>`};
  return `<div class="lgt"><p>${n?`Has ganado <b>${n} de ${all.length}</b> logros.`:`Todavía no tienes logros. Hay ${all.length} por ganar.`}${n===all.length?' ¡Los tienes todos!':near?` El que tienes más cerca es <b>${esc(near[2])}</b>. ${prog(near)}.`:''}</p><span class="pb"><i style="width:${n/all.length*100}%"></i></span></div>`+
    GR.map(([t,l])=>`<h3>${t}<span>${l.filter(a=>L[a[0]]).length} de ${l.length}</span></h3><div class="achg">${l.map(card).join('')}</div>`).join('')}
function showLogros(){checkAch(true);lgBack=document.activeElement;$('stats').classList.add('hid');const t=$('toast');if(t)t.classList.remove('show');$('lgbody').innerHTML=achHtml();$('logros').classList.remove('hid');$('logros').querySelector('.sbox').scrollTop=0;$('lgclose').focus({preventScroll:true});
  LS.set('logrosVistos',Object.keys(LS.get('logros',{})))}
function hideLogros(){$('logros').classList.add('hid');if(lgBack&&lgBack.isConnected)lgBack.focus({preventScroll:true});lgBack=null}

// --- 💎 galería de jugadas brillantes y geniales
function miniBoard(fen,u,col){const b=parseFen(fen);let h='';for(let i=0;i<8;i++)for(let j=0;j<8;j++){const r=col==='b'?7-i:i,c=col==='b'?7-j:j,sq='abcdefgh'[c]+(8-r),p=b[r][c];
    h+=`<span class="mbq ${(r+c)%2?'d':'l'}${u&&(u.slice(0,2)===sq||u.slice(2,4)===sq)?' hl':''}">${p?`<img src="${PIECES[(p===p.toUpperCase()?'w':'b')+p.toUpperCase()]}" alt="">`:''}</span>`}return `<span class="mb">${h}</span>`}
function briHtml(){const BR=LS.get('brillantes',[]).slice().reverse();
  if(!BR.length)return '<h3>💎 Tus jugadas brillantes</h3><p>Todavía no hay ninguna. Cuando analices una partida con una jugada brillante (!!) o genial (!), aparecerá aquí.</p>';
  return `<h3>💎 Tus jugadas brillantes y geniales (${BR.length})</h3><div class="brg">${BR.map((x,k)=>`<div class="bri">${miniBoard(x.fen,x.u,x.color)}<div><span class="tag ${CATS[x.cat][2]}">${CATS[x.cat][0]}</span> <b>${esc(es(x.san))}</b><br><span class="line">${esc(x.date||'')} · vs ${esc(x.vs||'?')}</span><br><button type="button" class="small" data-st="brgo" data-n="${BR.length-1-k}">Ver en la partida</button></div></div>`).join('')}</div>`}
function briOpen(n){const x=LS.get('brillantes',[])[n];if(!x)return;$('stats').classList.add('hid');if(!load(x.pgn))return;flipped=x.color==='b';draw();
  $('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>💎 Abriendo tu jugada… dame unos segundos mientras Stockfish revisa la partida.</p></div><div class="row"></div></div>`;
  $('analyze').click();const t0=Date.now(),iv=setInterval(()=>{if(an){clearInterval(iv);go(x.i+1)}else if(Date.now()-t0>180000)clearInterval(iv)},300)}
function yearData(y){const T=LS.get('todas',null),G=T?Object.values(T.g).filter(g=>g.t&&new Date(g.t*1000).getFullYear()===y).sort((a,b)=>a.t-b.t):[];
  const H=histCuenta().filter(g=>yearOf(g.date)===String(y)),BR=LS.get('brillantes',[]).filter(x=>yearOf(x.date)===String(y));
  const o={y,n:G.length,v:G.filter(g=>g.r==='v').length,t:G.filter(g=>g.r==='t').length,d:G.filter(g=>g.r==='d').length,an:H.length,brill:BR.filter(x=>x.cat==='brill').length,great:BR.filter(x=>x.cat==='great').length};
  const M=Array(12).fill(0);G.forEach(g=>M[new Date(g.t*1000).getMonth()]++);o.M=M;o.mes=M.some(x=>x)?MES[M.indexOf(Math.max(...M))]:'';
  const days=new Set(G.map(g=>new Date(g.t*1000).toLocaleDateString('sv')));o.dias=days.size;
  const OP={};G.forEach(g=>{if(g.op&&g.op!=='Sin nombre')OP[g.op]=(OP[g.op]||0)+1});o.op=Object.entries(OP).sort((a,b)=>b[1]-a[1])[0]||null;
  let s=0;o.racha=0;G.forEach(g=>{if(g.r==='v'){s++;o.racha=Math.max(o.racha,s)}else s=0});
  const TC={};G.forEach(g=>{if(g.me){const k=g.tc||'?';TC[k]=Math.max(TC[k]||0,g.me)}});o.peak=Object.entries(TC).sort((a,b)=>b[1]-a[1])[0]||null;
  const tcN={};G.forEach(g=>tcN[g.tc]=(tcN[g.tc]||0)+1);o.tc=Object.entries(tcN).sort((a,b)=>b[1]-a[1])[0]||null;
  const A=H.map(g=>g.acc).concat(G.filter(g=>g.acc!=null).map(g=>g.acc));o.acc=A.length?A.reduce((a,b)=>a+b,0)/A.length:null;
  o.dia=Object.entries(LS.get('pdia',{})).filter(([d,x])=>yearOf(d)===String(y)&&x.ok).length;o.rush=LS.get('rushBest',0);o.lpr=LS.get('lpr',0);o.rachaBest=(LS.get('racha',{}).best)||0;
  o.logros=Object.values(LS.get('logros',{})).filter(d=>yearOf(d)===String(y)).length;return o}
function yearCards(o){const C=[];
  if(o.n)C.push(['♟',`${o.n}`,`partidas jugadas en ${o.dias} días distintos`]);
  if(o.n)C.push(['🏆',`${pct(o.v,o.n)}%`,`de victorias (${o.v} ganadas, ${o.t} tablas, ${o.d} perdidas)`]);
  if(o.mes)C.push(['📆',o.mes,`tu mes más activo (${Math.max(...o.M)} partidas)`]);
  if(o.op)C.push(['📖',o.op[0],`tu apertura favorita (${o.op[1]} partidas)`]);
  if(o.racha>=2)C.push(['🔥',`${o.racha}`,'victorias seguidas: tu mejor racha']);
  if(o.peak)C.push(['📈',`${o.peak[1]}`,`tu rating más alto (${TCN[o.peak[0]]||o.peak[0]})`]);
  if(o.acc!=null)C.push(['🎯',o.acc.toFixed(1),'de precisión media']);
  if(o.an)C.push(['🔍',`${o.an}`,'partidas analizadas aquí']);
  if(o.brill||o.great)C.push(['💎',`${o.brill} + ${o.great}`,'jugadas brillantes y geniales']);
  if(o.dia)C.push(['📅',`${o.dia}`,'puzzles del día resueltos']);
  if(o.rush)C.push(['⏱',`${o.rush}`,'tu récord en Puzzle Rush']);
  if(o.logros)C.push(['🏅',`${o.logros}`,'logros desbloqueados']);
  return C}
function yearHtml(){const y=new Date().getFullYear(),o=yearData(y),C=yearCards(o);
  if(!C.length)return `<h3>📅 Tu año en ajedrez ${y}</h3><p>Para armar tu resumen del año, pulsa "Importar todas mis partidas" en la pestaña Resumen (trae tus partidas de Chess.com o Lichess) y analiza algunas.</p>`;
  const bars=o.M.map((v,k)=>{const m=Math.max(1,...o.M);return `<div class="ymb"><i style="height:${v/m*100}%"></i><span>${MES[k][0].toUpperCase()}</span></div>`}).join('');
  return `<h3>📅 Tu año en ajedrez ${y}</h3><div class="yrc">${C.map(([i,b,t])=>`<div class="yc"><span class="yci">${i}</span><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join('')}</div>${o.n?`<p class="line">Partidas por mes</p><div class="ymbs">${bars}</div>`:''}<div class="row"><button type="button" class="pri" data-st="ypng">⬇ Descargar tarjeta para compartir</button></div>`}
function yearPng(){const y=new Date().getFullYear(),o=yearData(y),C=yearCards(o).slice(0,8),cv=document.createElement('canvas');cv.width=1080;cv.height=1350;const x=cv.getContext('2d');
  const g=x.createLinearGradient(0,0,1080,1350);g.addColorStop(0,'#1d2b24');g.addColorStop(1,'#0f1416');x.fillStyle=g;x.fillRect(0,0,1080,1350);
  x.fillStyle='#e9c46a';x.font='bold 64px system-ui,sans-serif';x.fillText(`Mi año en ajedrez ${y}`,70,130);
  x.fillStyle='#cfd8d3';x.font='32px system-ui,sans-serif';x.fillText((localStorage.getItem('miPerfil')||'').replace(/^"|"$/g,'').replace(/^li:/,'')||'Jaque y Mate',70,185);
  C.forEach(([i,b,t],k)=>{const cx=70+(k%2)*480,cy=240+Math.floor(k/2)*260;x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.roundRect?x.roundRect(cx,cy,450,230,24):x.rect(cx,cy,450,230);x.fill();
    x.font='54px system-ui,sans-serif';x.fillStyle='#fff';x.fillText(i,cx+30,cy+75);x.font='bold 58px system-ui,sans-serif';x.fillStyle='#e9c46a';x.fillText(String(b).slice(0,14),cx+30,cy+150);
    x.font='26px system-ui,sans-serif';x.fillStyle='#cfd8d3';const w=String(t).split(' ');let line='',ly=cy+195;for(const ww of w){if(x.measureText(line+ww).width>400){x.fillText(line,cx+30,ly);line='';ly+=30}line+=ww+' '}x.fillText(line,cx+30,ly)});
  x.font='26px system-ui,sans-serif';x.fillStyle='#7f8c86';x.fillText('♛ Jaque y Mate',70,1310);
  const a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download=`mi-ano-en-ajedrez-${y}.png`;document.body.append(a);a.click();a.remove()}

// --- pestañas de Estadísticas
function skillsTab(){const HS=LS.get('habilidades',{g:[],k:{}});return `<h3>🏅 Tus habilidades</h3><p class="line">Suben con cada partida que analizas (${HS.g.length} contadas). Cada 40 puntos subes de nivel; la media es la nota de tus últimas 10 partidas en esa área.</p>${skillsHtml(null,null)}`}
function showStatsX(){showStats();const B=$('sbody');const main=B.innerHTML;
  B.innerHTML=`<div class="stabs">${STABS.map(([k,n],i)=>`<button type="button" data-st="tab" data-k="${k}" class="${i?'':'on'}">${n}</button>`).join('')}</div><div class="stp" data-p="res">${main}</div><div class="stp hid" data-p="x"></div>`}

// ================= Control del reloj =================
// reloj que quedaba ANTES de la jugada i
function clkBefore(i){if(!TIME||!TIME.left)return null;const v=i<2?TIME.base:TIME.left[i-2];return v==null?null:v}
// apuro de tiempo: menos del 10% del reloj inicial (mínimo 10 s)
function lowLim(){return TIME?Math.max(10,TIME.base*.1):10}
// "te apuraste": bastante más rápido que tu propio ritmo en esta partida
function sideAvgT(c){const L=TIME?TIME.spent.filter((t,i)=>t!=null&&hist[i]&&hist[i].color===c):[];return L.length?L.reduce((a,b)=>a+b,0)/L.length:0}
function fastLim(c){if(!TIME)return 0;if(!TIME.fl)TIME.fl={};if(TIME.fl[c]==null)TIME.fl[c]=Math.max(2,Math.min(sideAvgT(c)*.35,TIME.base*.05));return TIME.fl[c]}
function clkStats(myW){if(!an||!TIME)return null;const c=myW?'w':'b',M=[];
  an.moves.forEach((m,i)=>{if(m.white===myW&&TIME.spent[i]!=null)M.push({i,t:TIME.spent[i],cat:m.cat,f:timeFlag(i)})});if(!M.length)return null;
  const isE=x=>['inac','mist','blun'].includes(x.cat),tot=M.reduce((s,x)=>s+x.t,0),avg=tot/M.length,ph={apertura:0,'medio juego':0,final:0};M.forEach(x=>ph[phaseOf(x.i)]+=x.t);
  return {M,n:M.length,tot,avg,ph,fl:fastLim(c),errs:M.filter(isE).length,fast:M.filter(x=>x.f==='fast').length,low:M.filter(x=>x.f==='low').length,
    slowBad:M.filter(x=>x.f==='slow'&&['mist','blun'].includes(x.cat)).length,minLeft:TIME.left?Math.min(...TIME.left.filter((v,i)=>v!=null&&hist[i].color===c)):null}}
// lo que se guarda en el historial para "⏱ Mi reloj"
function clkSave(myW){try{const S=clkStats(myW);if(!S)return null;const r=x=>Math.round(x*10)/10;
  return {tc:TIME.base+'+'+TIME.inc,n:S.n,avg:r(S.avg),e:S.errs,f:S.fast,l:S.low,op:r(S.ph.apertura),mj:r(S.ph['medio juego']),fi:r(S.ph.final),min:S.minLeft==null?null:r(S.minLeft),base:TIME.base}}catch(e){return null}}
function clockTab(){const H=histCuenta().filter(g=>g.clk).sort((a,b)=>a.date.localeCompare(b.date));
  const T=LS.get('todas',null),G=T?Object.values(T.g):[],withE=G.filter(g=>g.e!=null),lost=withE.filter(g=>g.r==='d'),lostT=lost.filter(g=>g.e==='p').length,wonT=withE.filter(g=>g.e==='g').length;
  let h='<h3>⏱ Cómo usas el reloj</h3>';
  if(withE.length&&lost.length)h+=`<div class="kpi"><div><b>${lostT}</b><span>derrotas por tiempo (${Math.round(lostT/lost.length*100)}% de tus derrotas)</span></div><div><b>${wonT}</b><span>victorias porque a tu rival se le acabó el tiempo</span></div></div><p class="msg">De ${withE.length} partidas en "Todas mis partidas".</p>`;
  else if(T)h+='<p class="msg">Pulsa "Actualizar todas mis partidas" en el Resumen para ver cuántas partidas pierdes por tiempo.</p>';
  if(!H.length)return h+'<p>Todavía no hay partidas analizadas con reloj. Analiza una partida de Chess.com o Lichess (traen el reloj de cada jugada) y aquí verás si tus errores vienen de jugar rápido o de quedarte sin tiempo.</p>';
  const S=H.reduce((o,g)=>{const c=g.clk;o.e+=c.e;o.f+=c.f;o.l+=c.l;o.n+=c.n;o.t+=c.avg*c.n;o.op+=c.op;o.mj+=c.mj;o.fi+=c.fi;return o},{e:0,f:0,l:0,n:0,t:0,op:0,mj:0,fi:0});
  const pc=(a,b)=>b?Math.round(a/b*100):0,ph=S.op+S.mj+S.fi;
  h+=`<div class="kpi"><div><b>${pc(S.f,S.e)}%</b><span>de tus fallos fueron por jugar muy rápido ⚡</span></div><div><b>${pc(S.l,S.e)}%</b><span>de tus fallos fueron con poco reloj ⏳</span></div><div><b>${pc(S.e-S.f-S.l,S.e)}%</b><span>fallos pensando con calma</span></div></div><p class="msg">${H.length} partidas analizadas con reloj · ${S.e} fallos tuyos en total.</p>`;
  const L=H.slice(-15),MX=Math.max(1,...L.map(g=>g.clk.e)),CL={f:'#e6812c',l:'#ca3431',o:'#9aa59b'};
  h+='<h3>Tus fallos partida a partida</h3><svg viewBox="0 0 600 150" style="width:100%;height:auto;max-height:170px">'+L.map((g,k)=>{let y=130,o='';const w=Math.min(40,Math.max(8,560/L.length-8)),x=30+k*(560/L.length)+(560/L.length-w)/2-4,c=g.clk;
    for(const [key,v,t] of [['f',c.f,'muy rápido'],['l',c.l,'con poco reloj'],['o',c.e-c.f-c.l,'con calma']]){const hh=v/MX*110;if(v){y-=hh;o+=`<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${CL[key]}"><title>${esc(g.date)} vs ${esc(g.vs||'?')} · ${v} ${t}</title></rect>`}}
    return o+`<text x="${x+w/2}" y="145" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${esc(g.date.slice(5))}</text>`}).join('')+'</svg>'+
    `<p class="msg"><span style="color:${CL.f}">■</span> jugadas muy rápido · <span style="color:${CL.l}">■</span> con poco reloj · <span style="color:${CL.o}">■</span> pensando con calma</p>`;
  if(ph)h+='<h3>Dónde gastas tu tiempo</h3>'+[['Apertura',S.op],['Medio juego',S.mj],['Final',S.fi]].map(([k,v])=>`<div class="bar"><span>${k}</span><i style="width:${pc(v,ph)*.6}%"></i><span>${pc(v,ph)}%</span></div>`).join('');
  const R={};for(const g of H)(R[g.clk.tc]||(R[g.clk.tc]=[])).push(g);const tcN=k=>{const [b,i]=k.split('+');return (b>=60?Math.round(b/60)+' min':b+' s')+(+i?' + '+i+' s':'')};
  const RR=Object.entries(R).sort((a,b)=>b[1].length-a[1].length).slice(0,4);
  if(RR.length>1||RR[0][1].length>1)h+='<h3>Por ritmo</h3><div style="overflow-x:auto"><table><tr><th>Ritmo</th><th class="n">Partidas</th><th class="n">Tiempo por jugada</th><th class="n">Fallos rápidos</th><th class="n">Fallos sin reloj</th></tr>'+
    RR.map(([k,L])=>{const e=L.reduce((s,g)=>s+g.clk.e,0),f=L.reduce((s,g)=>s+g.clk.f,0),l=L.reduce((s,g)=>s+g.clk.l,0),n=L.reduce((s,g)=>s+g.clk.n,0),t=L.reduce((s,g)=>s+g.clk.avg*g.clk.n,0);
      return `<tr><td>${tcN(k)}</td><td class="n">${L.length}</td><td class="n">${fmtT(n?t/n:0)}</td><td class="n">${pc(f,e)}%</td><td class="n">${pc(l,e)}%</td></tr>`}).join('')+'</table></div>';
  const tip=S.e<3?'Todavía hay pocos fallos para sacar conclusiones: sigue analizando partidas.'
    :S.f>=S.l&&pc(S.f,S.e)>=30?'<b>Tu problema principal es la prisa.</b> Antes de cada jugada hazte tres preguntas: ¿qué amenaza mi rival?, ¿qué piezas quedan sin defender?, ¿hay jaques o capturas? En partidas rápidas, prueba un ritmo con incremento (por ejemplo 10+5).'
    :pc(S.l,S.e)>=30?'<b>Llegas sin reloj al final.</b> Juega más rápido la apertura (repasa tus líneas en "📖 Mis aperturas") y no pienses mucho las jugadas obvias.'
    :ph&&pc(S.op,ph)>35?'Gastas mucho tiempo en la apertura. Conocer bien tus aperturas te deja más reloj para el medio juego.'
    :'Tus fallos no vienen tanto del reloj: entrena táctica con los puzzles de tus errores.';
  return h+`<div class="aptip"><p>${tip}</p></div>`}
function aprPartidas(){const T=LS.get('todas',null),L=T&&T.g?Object.values(T.g).filter(g=>g.mv).map(g=>({t:g.t||0,c:g.c,m:g.mv.split(' ').map(sanLimpio)})):[],ini=new Chess().fen();
  for(const g of botGames())if(!conPistas(g))if(!g.fen0||g.fen0===ini)if(!(g.o&&g.o.variant))L.push({t:(g.t||0)/1000,c:g.color,m:(g.sans||[]).slice(0,16).map(sanLimpio)});
  return L.filter(g=>g.m.length>1).sort((a,b)=>b.t-a.t).slice(0,APR_MAX)}
// nombres de apertura por los que pasó la partida (cada posición del árbol se calcula una sola vez)
function aprNombres(m){let t=OT,f=new Chess().fen();const N=[];
  for(const x of m){if(!t.san){t.san={};for(const u in t.ch){const [n,nf]=sanOf(t.f||f,u);t.ch[u].f=nf;t.san[sanLimpio(n)]=t.ch[u]}}
    t=t.san[x];if(!t)break;if(t.name)N.push(t.name)}
  return N} // catálogo con sus jugadas en texto
function aprCat(){return APRC||(APRC=OCAT.map(([,c,L],i)=>L.map(n=>{const o=ocFind(n);if(!o)return null;let f=new Chess().fen();const p=o[2].split(' ').map(u=>{const [x,nf]=sanOf(f,u);f=nf;return sanLimpio(x)});
  let k=p.length-1;if((k%2===0)!==(c==='w'))k--;return {n,c,p,k,fen:f}}).filter(Boolean)))}
function aprCalc(){const G=aprPartidas(),no=LS.get('apNo',{});for(const g of G)g.N=aprNombres(g.m);
  return {n:G.length,R:APR_G.map(([id,tit,m0],i)=>{const L=G.filter(g=>id==='w'?g.c==='w':g.c==='b'&&g.m[0]===m0),tot=L.length,r={id,tit,m0,tot};if(tot<APR_MIN)return r;
    const fia=L.filter(g=>g.m.some((x,j)=>(j%2===0)===(id==='w')&&/^B[bg][27]$/.test(x))).length,X=aprCat()[i].map((o,ord)=>{
      const [fam,v]=o.n.split(': '),va=v||'',jug=L.filter(g=>g.N.some(n=>va?n===o.n||n.split(':').slice(1).join(':').includes(va):n.startsWith(fam))).length;
      // si nunca empiezas así, lo que cambia es tu primera jugada, no la última de la línea
      const j0=id==='w'?0:1,k=L.filter(g=>g.m[j0]===o.p[j0]).length<tot*.1?j0:o.k,A={};let cerca=0;for(const g of L)if(g.m.length>k&&o.p.slice(0,k).every((x,j)=>g.m[j]===x)){cerca++;A[g.m[k]]=(A[g.m[k]]||0)+1}
      const alt=Object.entries(A).filter(([x])=>x!==o.p[k]).sort((a,b)=>b[1]-a[1])[0]||null,prev=Math.floor(k/2); // jugadas tuyas que ya coinciden
      const conFia=APR_FIA.includes(o.n)&&fia/tot>=.3;
      return {...o,k,ord,jug,cerca,alt,prev,conFia,fia,pts:cerca/tot*[.15,1,1.7][Math.min(2,prev)]*(APR_RARA[o.n]||1)*(conFia?1.3:1)}});
    const fija=X.filter(o=>o.jug/tot>=.6&&(APR_RARA[o.n]||1)>.2).sort((a,b)=>b.p.length-a.p.length||b.jug-a.jug)[0];if(fija)return {...r,X,fija};
    return {...r,X,C:X.filter(o=>!(o.n in no)&&o.alt&&o.cerca>=3&&o.jug<tot*.1).sort((a,b)=>b.pts-a.pts||a.ord-b.ord)}})}}
function aprBtn(o,a,txt,cls){return `<button type="button" class="small${cls||''}" data-apr="${a}" data-n="${esc(o.n)}" data-col="${o.c}">${txt}</button>`}
function aprHtml(){const {n,R}=aprCalc();let h='<div id="apr"><h3>🧭 Aperturas para ti</h3>';
  if(!R.some(r=>r.tot>=APR_MIN))return h+`<p>${n?`Tengo las jugadas de ${plur(n,'partida tuya','partidas tuyas')} y todavía son pocas para recomendarte algo.`:'Todavía no tengo las jugadas de tus partidas.'} Ve al Resumen y pulsa <b>"📥 Importar todas mis partidas"</b>, o juega algunas contra el entrenador.</p></div>`;
  h+=`<p class="msg">Elegidas según lo que ya juegas en ${n===APR_MAX?`tus últimas ${n}`:n} partidas.</p>`;
  for(const r of R){const donde=r.id==='w'?'con blancas':`contra 1.${r.m0}`;
    if(r.tot<APR_MIN){h+=`<p class="msg">${r.tit}: ${r.tot?`solo tengo ${plur(r.tot,'partida','partidas')}`:'no tengo partidas'}. Con ${APR_MIN} ya puedo recomendarte algo.</p>`;continue}
    if(r.fija){const o=r.fija;h+=`<div class="aptip"><b>✓ ${r.id==='w'?'Con blancas':`Contra 1.${r.m0}`} ya tienes la tuya</b><p>Jugaste la <b>${esc(esName(o.n))}</b> en ${o.jug} de ${r.tot} partidas. Te conviene profundizarla antes que cambiarla.</p><div class="row">${aprBtn(o,'l','Repasarla',' pri')}${aprBtn(o,'t','Probar')}</div></div>`;continue}
    const [o,...mas]=r.C;if(!o){h+=`<p class="msg">${r.tit}: no encontré otra apertura que se parezca a lo que ya juegas.</p>`;continue}
    const fav=o.n in FAV(),siempre=o.alt[1]===o.cerca;
    h+=`<div class="apR">${miniBoard(o.fen,'',o.c)}<div class="apRt"><span class="apRk">${r.tit} · ${o.prev?'empieza como ya juegas':'cambia tu primera jugada'}</span><b class="apRn">${esc(esName(o.n))}</b><ul>`+
      (o.k>1||r.id==='w'&&o.k?`<li>Estuviste a una jugada de esta apertura en <b>${o.cerca} de tus ${r.tot}</b> partidas ${donde}.</li>`:'')+
      `<li>${siempre?'Siempre seguiste con':o.alt[1]/o.cerca>=.8?'Casi siempre seguiste con':'Lo que más jugaste ahí fue'} <b>${aprNum(o.k,o.alt[0])}</b>${siempre?'':` (${o.alt[1]} de ${o.cerca})`}. Aquí juegas <b>${aprNum(o.k,o.p[o.k])}</b>.</li>`+
      (o.conFia?`<li>Sueles sacar un alfil por el costado (${o.fia} de ${r.tot} partidas), y aquí también se hace.</li>`:'')+
      `</ul><div class="row">${aprBtn(o,'l','Aprender',' pri')}${aprBtn(o,'t','Probar')}${aprBtn(o,'fav',fav?'★ Guardada':'☆ Guardar')}${aprBtn(o,'no','No me interesa')}</div>`+
      (mas.length?`<div class="row msg" style="margin-top:10px"><span>También te quedan cerca:</span>${mas.slice(0,2).map(x=>aprBtn(x,'l',esc(esName(x.n)))).join('')}</div>`:'')+'</div></div>'}
  const no=Object.keys(LS.get('apNo',{})).length;
  return h+(no?`<p class="msg">Descartaste ${plur(no,'apertura','aperturas')}. <button type="button" class="small" data-apr="reset">Volver a mostrarlas</button></p>`:'')+'</div>'}
function aprClic(e){const b=e.target.closest('[data-apr]');if(!b)return;const a=b.dataset.apr,n=b.dataset.n,c=b.dataset.col;
  if(a==='l'||a==='t'){apStart(ocFind(n),c,a);return}
  if(a==='fav')toast(favToggle(n,c)?'⭐ Guardada en tus favoritas':'Quitada de tus favoritas');
  else if(a==='no'){const N=LS.get('apNo',{});N[n]=1;LS.set('apNo',N)}
  else if(a==='reset')LS.set('apNo',{});
  if(a==='fav'){const fb=$('ocfav');if(fb)fb.outerHTML=favHtml()}
  const X=b.closest('#apr');if(X)X.outerHTML=aprHtml()}
function famEntry(fam){let best=null;for(const o of OPENINGS){if(esName(o[1].split(':')[0])!==fam)continue;const n=o[2].split(' ').length;if(!best||n<best[0]||(n===best[0]&&!o[1].includes(':')&&best[1][1].includes(':')))best=[n,o]}return best?best[1]:null}
function apGames(){const T=LS.get('todas',null),H=histCuenta();let G,src;
  if(T&&Object.keys(T.g).length){G=Object.values(T.g).map(g=>({c:g.c,r:g.r,op:g.op,tc:g.tc||'',t:g.t||0,acc:g.acc}));src='todas'}
  else{G=H.filter(g=>g.color&&g.fam).map(g=>({c:g.color,r:g.r==='victoria'?'v':g.r==='tablas'?'t':g.r==='derrota'?'d':'',op:g.fam,tc:'',t:Date.parse(g.date)/1000||0,acc:g.acc})).filter(g=>g.r);src='hist'}
  return {G,H,src}}
function openTab(){const {G:G0,H,src}=apGames();
  let h=aprHtml()+'<h3>📖 Mis aperturas en números</h3>';
  if(!G0.length)return h+'<p>Todavía no tengo partidas tuyas. Ve al Resumen y pulsa <b>"📥 Importar todas mis partidas"</b>: traigo tus partidas de Chess.com y Lichess y te digo con qué aperturas ganas y con cuáles pierdes.</p>';
  const tcs=[...new Set(G0.map(g=>g.tc).filter(Boolean))],TC={bullet:'Bala',blitz:'Blitz',rapid:'Rápida',daily:'Diaria',classical:'Clásica',correspondence:'Correspondencia',ultraBullet:'Ultrabala'};
  if(APF.tc&&!tcs.includes(APF.tc))APF.tc='';
  const now=Date.now()/1000,G=G0.filter(g=>(!APF.tc||g.tc===APF.tc)&&(!APF.per||g.t>=now-APF.per*86400));
  h+=`<div class="apf">${tcs.length>1?`<label>Ritmo <select data-apf="tc"><option value="">Todos</option>${tcs.map(k=>`<option value="${k}"${k===APF.tc?' selected':''}>${TC[k]||k}</option>`).join('')}</select></label>`:''}
    <label>Período <select data-apf="per">${[[0,'Desde siempre'],[365,'Último año'],[90,'Últimos 3 meses'],[30,'Último mes']].map(([v,t])=>`<option value="${v}"${v===APF.per?' selected':''}>${t}</option>`).join('')}</select></label>
    <span class="msg">${src==='todas'?`${G.length} de tus partidas`:`${G.length} partidas analizadas aquí. Para ver todas, importa tus partidas desde el Resumen.`}</span></div>`;
  if(!G.length)return h+'<p>No hay partidas con estos filtros.</p>';
  // datos de las partidas analizadas aquí: precisión y fallos en la apertura por apertura y color
  const A={};for(const g of H){if(!g.fam||!g.color)continue;const k=g.color+'|'+g.fam,a=A[k]||(A[k]={n:0,acc:0,eo:0});a.n++;a.acc+=g.acc||0;a.eo+=(g.errs&&g.errs.apertura)||0}
  const pc=(a,b)=>b?Math.round(a/b*100):0,recs=[];
  let body='';
  for(const c of ['w','b']){const L=G.filter(g=>g.c===c);if(!L.length)continue;const O={};
    for(const g of L)(O[g.op]||(O[g.op]=[])).push(g);
    const rows=Object.entries(O).filter(([k])=>k!=='Sin nombre').map(([k,M])=>{const v=M.filter(g=>g.r==='v').length,t=M.filter(g=>g.r==='t').length,d=M.length-v-t,a=A[c+'|'+k];
      const acc=M.filter(g=>g.acc!=null),accA=acc.length?acc.reduce((s,g)=>s+g.acc,0)/acc.length:null;
      const st=a&&a.n>=3&&a.eo/a.n>=1.5?'st':''; // solo tus fallos: el % de victorias por apertura cambia demasiado con pocas partidas
      return {k,n:M.length,v,t,d,acc:accA,a,st}}).sort((x,y)=>y.n-x.n);
    const study=rows.filter(r=>r.st==='st').sort((x,y)=>y.a.eo-x.a.eo)[0];
    if(study)recs.push(`<p>📚 Con ${c==='w'?'blancas':'negras'}, ${suya(study.k)===c?'repasa':'repasa cómo jugar contra'} la <b>${esc(study.k)}</b>: en las ${study.a.n} partidas que analizaste cometiste ${(study.a.eo/study.a.n).toFixed(1).replace('.',',')} fallos de apertura por partida. ${famEntry(study.k)?`<button type="button" class="small pri" data-apl="${esc(study.k)}" data-col="${c}">${suya(study.k)===c?'Aprenderla':'Repasar'}</button>`:''}</p>`);
    const shown=rows.slice(0,12),rest=rows.length-shown.length,sinN=(O['Sin nombre']||[]).length;
    body+=`<h3>${c==='w'?'⚪ Con blancas':'⚫ Con negras'} · ${L.length} partidas · ganas el ${pc(L.filter(g=>g.r==='v').length,L.length)}%</h3>
      <div style="overflow-x:auto"><table><tr><th>Apertura</th><th class="n">Partidas</th><th>Resultados</th><th class="n">G / T / P</th><th class="n">% victorias</th><th class="n" title="Precisión media de las partidas analizadas">Precisión</th><th></th><th></th></tr>`+
      shown.map(r=>`<tr><td>${esc(r.k)}</td><td class="n">${r.n}</td><td><span class="apres" title="${r.v} ganadas · ${r.t} tablas · ${r.d} perdidas"><i style="width:${pc(r.v,r.n)}%;background:var(--ok)"></i><i style="width:${pc(r.t,r.n)}%;background:#9aa59b"></i><i style="width:${pc(r.d,r.n)}%;background:var(--bad)"></i></span></td><td class="n">${r.v} / ${r.t} / ${r.d}</td><td class="n">${pc(r.v,r.n)}%</td><td class="n">${r.acc!=null?r.acc.toFixed(1):r.a&&r.a.n?(r.a.acc/r.a.n).toFixed(1):'–'}</td>
        <td>${r.st==='st'?'<span class="apchip st">📚 Repasar</span>':''}</td>
        <td>${famEntry(r.k)?`<button type="button" class="small" data-apl="${esc(r.k)}" data-col="${c}" title="Te enseño esta apertura jugada a jugada">Aprender</button>`:''}</td></tr>`).join('')+'</table></div>'+
      `<p class="msg">${rest>0?`Y ${rest} aperturas más con pocas partidas. `:''}${sinN?`${sinN} partidas sin nombre de apertura. `:''}${study?'📚 = cometes varios fallos en la apertura. ':''}Con pocas partidas, el % de victorias cambia mucho.</p>`}
  return h+(recs.length?`<div class="aptip"><b>Qué hacer</b>${recs.join('')}</div>`:'')+body}
function apLearn(fam,col){apStart(famEntry(fam),col,'l')}
function apStart(o,col,modo){if(!o)return;const path=o[2].split(' ');let t=OT;for(const u of path)t=t&&t.ch[u];if(!t)return;
  if(hist.length||(game&&!game.over)){window.open(location.pathname+location.search+'#ap='+modo+'.'+col+'.'+encodeURIComponent(o[1]),'_blank');return}
  $('stats').classList.add('hid');hideAper();if(!$('odrawer').classList.contains('pinned'))$('odrawer').classList.remove('open');try{window.uxHideHome&&window.uxHideHome();window.uxExit&&window.uxExit()}catch(e){}startPractice({named:{name:o[1],eco:o[0]},path,color:col==='b'?'b':'w',node:t,dev:-1},modo==='l')}
function playExtrasHtml(){return `<br>Estilo del rival: ${optSel('gstyle',STY,LS.get('gstyle',''))} Apertura favorita: ${optSel('gfav',FAVS,LS.get('gfav',''))} Modalidad: ${optSel('gvar',VARS,LS.get('gvar',''))}`}
function playExtras(c){const g=id=>{const e=$(id);return e?e.value:''};const o={style:g('gstyle'),fav:g('gfav'),variant:g('gvar'),tc:tcGet()};LS.set('gstyle',o.style);LS.set('gfav',o.fav);LS.set('gvar',o.variant);
  if(c==='gnew'&&o.variant==='c960')o.fen=fen960();return o}
function styleTag(G){const s=G.style?` · ${STY[G.style][0]} ${STY[G.style][1]}`:'',f=G.fav?` · le gusta la ${FAVS[G.fav][0]}`:'',v=G.variant?` · <b>${VARS[G.variant][0]}</b>: ${VARS[G.variant][1].toLowerCase()}`:'';return s+f+v}
function fen960(){const r=Array(8).fill(null),free=()=>r.map((x,i)=>x?null:i).filter(x=>x!=null),pick=a=>a[Math.floor(Math.random()*a.length)];
  r[pick([0,2,4,6])]='b';r[pick([1,3,5,7])]='b';r[pick(free())]='q';r[pick(free())]='n';r[pick(free())]='n';const f=free();r[f[0]]='r';r[f[1]]='k';r[f[2]]='r';
  const row=r.join('');return `${row}/pppppppp/8/8/8/8/PPPPPPPP/${row.toUpperCase()} w - - 0 1`}
function styleBonus(G,u){const s=G.style,v=G.variant;if(!s&&!v)return 0;const g=new Chess(G.fen),m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)return 0;
  let b=0;const chk=g.in_check(),opK=kingAt(g.fen(),m.color==='w'?'b':'w'),myK=kingAt(g.fen(),m.color);
  if(v==='3check'&&chk)b+=8;
  if(v==='koth'&&m.piece==='k'){const d=x=>Math.min(...['d4','e4','d5','e5'].map(c=>cheb(x,c)));if(d(m.to)<d(m.from))b+=4}
  if(s==='ata'){if(chk)b+=4;if(m.captured)b+=2;if(opK&&cheb(m.to,opK)<cheb(m.from,opK))b+=1.5}
  if(s==='mur'){if(m.captured&&VAL[m.captured]>=VAL[m.piece])b+=3;if(myK&&m.piece!=='k'&&cheb(m.to,myK)<cheb(m.from,myK))b+=1.5;if(chk)b-=1}
  if(s==='tra'){const thr=legalFor(g.fen(),m.color).filter(x=>x.from===m.to&&x.captured&&VAL[x.captured]>VAL[m.piece]);if(thr.length)b+=3;if(!m.captured&&!chk&&thr.length)b+=1}
  if(s==='cao')b+=Math.random()*5;
  return b}
function favMove(G){if(!G.fav||G.fen0!==new Chess().fen()||G.sans.length>=14)return null;const fam=FAVS[G.fav][1],g=new Chess(),played=[];
  for(const s of G.sans){const m=g.move(s);if(!m)return null;played.push(m.from+m.to+(m.promotion||''))}
  const pre=played.join(' '),C={};for(const o of OPENINGS){if(!o[1].includes(fam))continue;const L=o[2].split(' ');if(L.length<=played.length||L.slice(0,played.length).join(' ')!==pre)continue;const nx=L[played.length];C[nx]=(C[nx]||0)+1}
  const K=Object.entries(C);if(!K.length)return null;let r=Math.random()*K.reduce((a,b)=>a+b[1],0);for(const [u,n] of K){r-=n;if(r<=0)return u}return K[0][0]}
// --- variantes: quién gana
function variantWinner(G,g,sans){if(G.variant==='koth'){for(const c of ['w','b']){const k=kingAt(g.fen(),c);if(k&&['d4','e4','d5','e5'].includes(k))return c}return null}
  if(G.variant==='3check'){const first=G.fen0.split(' ')[1],n={w:0,b:0};sans.forEach((s,i)=>{if(/[+#]/.test(s)){const c=i%2===0?first:(first==='w'?'b':'w');n[c]++}});return n.w>=3?'w':n.b>=3?'b':null}return null}
function variantGuard(G,legal,u){if(!G.variant||G.variant==='c960'||!u)return u;const me=new Chess(G.fen).turn(),op=me==='w'?'b':'w';
  const after=uu=>{const g=new Chess(G.fen),m=g.move({from:uu.slice(0,2),to:uu.slice(2,4),promotion:uu[4]||'q'});return m?{g,sans:[...G.sans,m.san]}:null};
  for(const m of legal){const a=after(m.from+m.to+(m.promotion||''));if(a&&variantWinner(G,a.g,a.sans)===me)return m.from+m.to+(m.promotion||'')}
  const lets=uu=>{const a=after(uu);if(!a)return true;return a.g.moves({verbose:true}).some(r=>{const h=new Chess(a.g.fen());const rm=h.move(r);return variantWinner(G,h,[...a.sans,rm.san])===op})};
  if(!lets(u))return u;const safe=legal.filter(m=>!lets(m.from+m.to+(m.promotion||'')));if(!safe.length)return u;
  safe.sort((a,b)=>(b.captured?VAL[b.captured]:0)-(a.captured?VAL[a.captured]:0));return safe[0].from+safe[0].to+(safe[0].promotion||'')}
function variantStatus(G){if(G.variant!=='3check')return '';const first=G.fen0.split(' ')[1],n={w:0,b:0};G.sans.forEach((s,i)=>{if(/[+#]/.test(s))n[i%2===0?first:(first==='w'?'b':'w')]++});
  return ` <span class="line">Jaques: tú ${n[G.color]} · rival ${n[G.color==='w'?'b':'w']} (gana el primero que llegue a 3)</span>`}
function bover(h){let o=$('bover');if(!o){o=document.createElement('div');o.id='bover';$('bwrap').append(o)}o.innerHTML=h;o.classList.toggle('hid',!h)}
function attempt(from,to,dragged){
  if(!trySt){return}
  const g=new Chess(trySt.fen),p=g.get(from),legal=g.moves({verbose:true}).some(m=>m.from===from&&m.to===to);
  if(!legal&&p&&p.color===g.turn()&&from!==to){const q=g.get(to);if(!(q&&q.color===p.color)){play('illegal');if(g.in_check())jaqueFx(g.turn())}}
  const isPromo=p&&p.type==='p'&&(to[1]==='8'||to[1]==='1')&&legal;
  const go_=pr=>{if(trySt&&trySt.game&&LS.get('confirmar',false)&&legal){const san=new Chess(trySt.fen).move({from,to,promotion:pr||'q'}).san;PEND={from,to,pr,dragged};
      view.marks={[from]:'sel',[to]:'ok'};draw();bover(`<div class="bo-box">¿Jugar <b>${esc(es(san))}</b>? <button type="button" class="pri" data-bo="ok">✔ Sí</button><button type="button" data-bo="no">✖ No</button></div>`);return}
    PROMO=pr||'q';try{attempt0(from,to,dragged)}finally{PROMO='q'}};
  if(isPromo&&!LS.get('autoDama',true)){const c=p.color;bover(`<div class="bo-box">Coronar en: ${'qrbn'.split('').map(x=>`<button type="button" class="bo-pc" data-bo="pr" data-p="${x}"><img src="${PIECES[c+x.toUpperCase()]}" alt="${x}"></button>`).join('')}<button type="button" data-bo="no">✖</button></div>`);PEND={from,to,dragged,promo:true,go_};return}
  go_('q')}
function preDragStart(s,e,was){PDRAG={from:s,was,moved:false,gh:null,x:e.clientX,y:e.clientY};if(LS.get('soloClic',false))return;
  const img=document.querySelector(`[data-sq="${s}"] .pc`);if(!img)return;const gh=img.cloneNode(),w=img.getBoundingClientRect().width;
  if(document.body.classList.contains('pz-oj')){const q=preBoard()[s];if(q)gh.src=psrc(OJSURP[(q===q.toUpperCase()?'w':'b')+q.toUpperCase()])}
  gh.className='ghost';gh.style.width=w+'px';gh.style.height=w+'px';gh.style.left=e.clientX+'px';gh.style.top=e.clientY+'px';gh.style.display='none';
  document.body.appendChild(gh);PDRAG.gh=gh;PDRAG.img=img}
function pickSnd(ev){const i=document.createElement('input');i.type='file';i.accept='audio/*';i.onchange=async()=>{const f=i.files[0];if(!f)return;
  if(f.size>3e6){toast('Ese archivo es muy grande (máximo 3 MB).');return}
  try{const b=await f.arrayBuffer();await ctx().decodeAudioData(b.slice(0))}catch(e){toast('No pude leer ese sonido. Prueba con mp3, ogg o wav.');return}
  await sPut(ev,f);MINE[ev]=f.arrayBuffer().then(b=>ctx().decodeAudioData(b));const o=LS.get('sndEv',{});o[ev]='mine';LS.set('sndEv',o);
  const s=document.querySelector(`[data-s="sev"][data-ev="${ev}"]`);if(s)s.value='mine';play(ev,true)};i.click()}
// tablero "como quedará" si se cumplen los premovimientos en cola (las piezas se ven ya movidas, como en Lichess)
function preBoard(){const B={};if(!game)return B;game.fen.split(' ')[0].split('/').forEach((r,i)=>{let f=0;for(const c of r){if(/\d/.test(c))f+=+c;else{B['abcdefgh'[f]+(8-i)]=c;f++}}});
  for(const m of PREQ){const p=B[m.from];if(!p)continue;delete B[m.from];B[m.to]=/p/i.test(p)&&/[18]/.test(m.to[1])?(p==='P'?'Q':'q'):p;
    if(/k/i.test(p)&&m.from[0]==='e'&&/[gc]/.test(m.to[0])&&m.from[1]===m.to[1]){const ks=m.to[0]==='g',rf=(ks?'h':'a')+m.to[1],rt=(ks?'f':'d')+m.to[1];if(B[rf]){B[rt]=B[rf];delete B[rf]}}}
  return B}
function preFen(){if(!(PREQ.length&&game&&trySt&&trySt.game))return null;const B=preBoard();let s='';
  for(let r=8;r>=1;r--){let e=0;for(const f of 'abcdefgh'){const p=B[f+r];if(p){if(e){s+=e;e=0}s+=p}else e++}if(e)s+=e;if(r>1)s+='/'}return s+' '+game.fen.split(' ').slice(1).join(' ')}
// casillas a las que podría ir la pieza en un premovimiento, sobre el tablero "como quedará": movimientos de la pieza
// sin mirar si las del rival estorban (pueden moverse antes); si al llegar el turno no es legal, se borra la cola
function preTargets(from){const B=preBoard(),p=B[from];if(!p)return [];const w=p===p.toUpperCase(),t=p.toLowerCase(),fx=from.charCodeAt(0)-97,fy=+from[1]-1,out=[];
  const sq=(x,y)=>String.fromCharCode(97+x)+(y+1),own=(x,y)=>{const q=B[sq(x,y)];return !!q&&(q===q.toUpperCase())===w},on=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
  const add=(x,y)=>{if(on(x,y)&&!own(x,y))out.push(sq(x,y))};
  if(t==='n')[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([a,b])=>add(fx+a,fy+b));
  else if(t==='k'){for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(a||b)add(fx+a,fy+b);const hr=w?0:7,R=w?'R':'r';
    if(fx===4&&fy===hr){if(B[sq(7,hr)]===R)add(6,hr);if(B[sq(0,hr)]===R)add(2,hr)}}
  else if(t==='p'){const d=w?1:-1;add(fx,fy+d);if(fy===(w?1:6)&&!own(fx,fy+d))add(fx,fy+2*d);add(fx-1,fy+d);add(fx+1,fy+d)}
  else{const D=(t==='r'?[]:[[1,1],[1,-1],[-1,1],[-1,-1]]).concat(t==='b'?[]:[[1,0],[-1,0],[0,1],[0,-1]]);
    for(const [a,b] of D)for(let k=1;k<8;k++){const x=fx+a*k,y=fy+b*k;if(!on(x,y)||own(x,y))break;out.push(sq(x,y))}}
  return out}
// le toca a él: se juega el primer premovimiento de la cola si es legal; si no, se borra toda la cola
function runPremove(G){if(game!==G)return;if(PRE){PRE=null;drawUser()}if(!PREQ.length)return;const p=PREQ[0];
  const ok=new Chess(G.fen).moves({verbose:true}).some(m=>m.from===p.from&&m.to===p.to);if(!ok){PREQ=[];draw();return}
  // espera a que se vea entera la jugada del rival (en 3D dura un poco más); el tope es por si la pestaña está oculta
  const t0=performance.now(),b3=document.body.classList.contains('b3d')?VMOV[vmovKey()].suave[1]*(B3EXTRA-1)+30:0;let fin=0;
  const ya=()=>{if(game!==G||PREQ[0]!==p)return;const t=performance.now();if(t-t0<1500&&!document.hidden){if(SLIDES.length)return setTimeout(ya,16);fin=fin||t;if(t-fin<b3)return setTimeout(ya,16)}
    VERIV='';PREQ.shift();if(trySt&&trySt.game&&new Chess(G.fen).turn()===G.color)attempt(p.from,p.to,false);else{PREQ=[];draw()}};setTimeout(ya,200)}
function ruedaScroller(t){for(let e=t;e&&e!==document.body;e=e.parentElement){const s=getComputedStyle(e).overflowY;if((s==='auto'||s==='scroll')&&e.scrollHeight>e.clientHeight+1)return e}return null}