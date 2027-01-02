// ¿la jugada i deja una pieza (alfil o más) que el rival puede ganar? (sacrificio)
function isSacrifice(i){
  const h=hist[i],fen=fens[i+1],me=h.color,gained=h.captured?VAL[h.captured]:0;
  for(const c of new Chess(fen).moves({verbose:true})){
    if(!c.captured||VAL[c.captured]<3||c.captured==='k')continue;
    if(c.to!==h.to&&legalFor(fens[i],c.color).some(x=>x.from===c.from&&x.to===c.to))continue; // ya estaba colgando antes
    const t=new Chess(fen);t.move(c);
    const recapture=t.moves({verbose:true}).some(r=>r.to===c.to&&r.captured);
    const net=recapture?VAL[c.captured]-VAL[c.piece]:VAL[c.captured];
    if(net-gained>=2)return true;
  }
  return false;
}
// fecha y hora local en que se jugó (los PGN traen UTCDate/UTCTime)
function gameWhen(m){m=m||{};const d=(m.UTCDate||'').replace(/\./g,'-'),t=m.UTCTime||'';
  if(/^\d{4}-\d\d-\d\d$/.test(d)&&/^\d\d:\d\d/.test(t)){const x=new Date(d+'T'+t+'Z');if(!isNaN(x))return x.toLocaleString('es',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})}
  return m.Date&&!/\?/.test(m.Date)?m.Date:''}
// ⚡ = error jugado muy rápido · 🐢 = pensaste muchísimo
function timeFlag(i){if(!TIME||TIME.spent[i]==null)return '';const t=TIME.spent[i],m=an&&an.moves[i];
  if(m&&['inac','mist','blun'].includes(m.cat)){const b=clkBefore(i);if(b!=null&&b<=lowLim())return 'low';if(t<=fastLim(hist[i].color))return 'fast'}
  if(t>=Math.max(20,TIME.base*.08))return 'slow';return ''}
function tagOf(i){const m=an&&an.moves[i];if(!m)return '';const c=CATS[dcat(m)];return `<span class="tag ${c[2]}" title="${c[1]}">${c[0]}</span>`}
// Arranca varios Stockfish en paralelo (uno por núcleo libre del procesador) para analizar varias posiciones a la vez
async function getEngines(){
  if(engines)return engines;
  // 1) Stockfish nativo, si está corriendo servidor.py en este computador (mucho más rápido)

  if(LOCALPC)try{const r=await fetch(NAT+'/info',{signal:AbortSignal.timeout(800)});
    if(r.ok){const inf=await r.json();engineName=inf.name+' (nativo)';
      engines=Array.from({length:inf.workers},()=>({eval:(fen,depth,ms,multi)=>fetch(NAT+'/eval',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({fen,depth,ms,multi})}).then(r=>r.json())}));
      return engines}}catch(e){}
  // 2) si no, Stockfish dentro del navegador
  // Stockfish 19 (red neuronal "lite"); si falla, Stockfish 10 como respaldo
  const SF=new URL('sf/stockfish-19-lite-single',location.href).href;
  const opts=[[SF+'.js','#'+encodeURIComponent(SF+'.wasm'),'Stockfish 19'],
    ['https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js','','Stockfish 10']];
  const n=Math.max(1,Math.min(6,(navigator.hardwareConcurrency||2)-1));
  const start=url=>new Promise(res=>{const w=new Worker(url);const t=setTimeout(()=>{w.terminate();res(null)},30000);
    w.onerror=()=>{clearTimeout(t);w.terminate();res(null)};
    w.onmessage=e=>{if(String(e.data)==='uciok'){clearTimeout(t);res(w)}};w.postMessage('uci')});
  let ws=[];
  for(const [js,hash,name] of opts){
    try{const r=await fetch(js);if(!r.ok)continue;
      const url=URL.createObjectURL(new Blob([await r.text()],{type:'application/javascript'}))+hash;
      const first=await start(url);if(!first)continue;   // el primero descarga el motor; los demás lo reutilizan
      ws=[first,...(await Promise.all(Array.from({length:n-1},()=>start(url)))).filter(Boolean)];
      engineName=name;break}catch(e){}
  }
  if(!ws.length)throw new Error('No pude cargar Stockfish. Revisa tu conexión a internet.');
  engines=await Promise.all(ws.map(async w=>{
    let lis=null;w.onmessage=e=>{if(lis)lis(String(e.data))};
    const until=(send,test)=>new Promise(res=>{lis=l=>{if(test(l))res(l)};send.forEach(x=>w.postMessage(x))});
    await until(['setoption name Hash value 16','setoption name MultiPV value 2','isready'],l=>l==='readyok');
    let q=Promise.resolve();
    let cur=null;
    return {stop(f){if(cur&&cur===f)w.postMessage('stop')},eval(...A){const r=q.then(()=>{cur=A[0];return this.run(...A)}).finally(()=>{cur=null});q=r.catch(()=>{});return r},
      run(fen,depth,ms,multi){let sc=null,sc2=null,pv='';const C={};multi=multi>2?multi:0;
      return until([...(multi?['setoption name MultiPV value '+multi]:[]),'position fen '+fen,`go depth ${depth} movetime ${ms}`],l=>{
      if(l.startsWith('info')&&l.includes(' score ')&&!l.includes('lowerbound')&&!l.includes('upperbound')){
        const m=l.match(/score (cp|mate) (-?\d+)/),k=(l.match(/ multipv (\d+)/)||[0,'1'])[1];
        if(multi&&m){const p=l.match(/ pv (\S+)/);if(p)C[k]={m:p[1],sc:{t:m[1],v:+m[2]}}}
        if(k==='2'){if(m)sc2={t:m[1],v:+m[2]}}
        else{if(m)sc={t:m[1],v:+m[2]};const p=l.match(/ pv (.+)$/);if(p)pv=p[1]}}
      return l.startsWith('bestmove')}).then(l=>{if(multi)w.postMessage('setoption name MultiPV value 2');
        return {sc,sc2,best:l.split(' ')[1],pv,cands:multi?Object.keys(C).sort((a,b)=>a-b).map(k=>C[k]):undefined}})}};
  }));
  return engines;
}
// puntuación en centipeones desde el punto de vista de las blancas
function toCp(sc,whiteToMove){if(!sc)return 0;let v=sc.t==='mate'?(sc.v>0?1:-1)*(10000-Math.abs(sc.v)*10):sc.v;return whiteToMove?v:-v}
// cuántas jugadas cubre el enlace de apertura de Chess.com (ECOUrl), si trae jugadas al final
function ccBookPlies(url,H){url=String(url||'');if(!/\d\.{1,3}[A-Za-z]/.test(url))return 0;const S=H.map(h=>h.san.replace(/[+#]/g,''));
  for(let n=Math.min(S.length,30);n>0;n--)for(let j=n-1;j>=Math.max(0,n-8);j--){
    const num=Math.floor(j/2)+1,t=(j%2?num+'...':num+'.')+S.slice(j,n).map((x,k)=>(j+k)%2===0&&k>0?Math.floor((j+k)/2)+1+'.'+x:x).join('-');
    if(url.endsWith(t)&&/[-.]$/.test(url.slice(0,url.length-t.length)))return n}
  return 0}
// corrige la etiqueta cuando el % de victoria engaña: perder mucho material, dejar escapar un mate o acortar el propio mate
function refineCat(cat,b,a,sgn){if(!b||!a||cat==='book')return cat;
  const R=['brill','great','best','exc','good','inac','mist','blun'],atLeast=c=>R.indexOf(cat)<R.indexOf(c)?c:cat;
  const mFor=(p,s)=>p.sc&&p.sc.t==='mate'&&p.sc.v!==0&&Math.sign(p.sc.v)===s?Math.abs(p.sc.v):0;
  const kMe=mFor(b,sgn),kOpp=mFor(b,-sgn),mMe=mFor(a,sgn),mOpp=mFor(a,-sgn);
  if(kMe&&!mMe)return atLeast(winPct(sgn*a.cp)<97?'mist':'inac');          // tenías mate y lo dejaste escapar
  if(kOpp&&mOpp&&mOpp<kOpp)return atLeast('inac');                          // te dan mate antes de lo necesario
  if(!kMe&&!kOpp&&!mMe&&!mOpp){const drop=sgn*(b.cp-a.cp),aft=sgn*a.cp;     // regalas material aunque sigas mejor
    if(aft<1000){if(drop>=600)return atLeast('mist');if(drop>=300)return atLeast('inac')}}
  return cat}
function uciToSan(fen,u){if(!u||u==='(none)')return null;const g=new Chess(fen);const m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});return m?m.san:null}
function fmt(cp,sc){if(sc&&sc.t==='mate'&&sc.v===0)return cp>0?'1-0':'0-1';if(sc&&sc.t==='mate')return (cp>0?'M':'-M')+Math.abs(sc.v);if(Math.abs(cp)<5)return '0.0';return (cp>0?'+':'')+(cp/100).toFixed(1)}

function summary(){document.body.classList.toggle('has-an',!!an);
  if(!an){$('sum').innerHTML='';$('movc').classList.remove('done');drawGraph();return}
  const side=w=>an.moves.filter(m=>m.white===w);
  const acc=w=>{const a=sideAcc(w);return a==null?'–':a.toFixed(1)};
  let h=`<div class="accs"><span><i>${esc(meta.White||'Blancas')}</i> <b>${acc(true)}</b></span><span>Precisión<br><small>Elo est. ~${gameElo(true)||'–'} · ~${gameElo(false)||'–'}</small>${an.crit==='li'?`<small title="Pérdida promedio en centipeones, como la muestra Lichess">Criterio Lichess${an.liEv?' (sus evaluaciones)':''} · pérdida ${sideAcpl(true)} · ${sideAcpl(false)}</small>`:''}</span><span><b>${acc(false)}</b> <i>${esc(meta.Black||'Negras')}</i></span></div><div class="cnts">`;
  for(const k in CATS){const c=CATS[k];if(!an.moves.some(m=>dcat(m)===k))continue;
    h+=`<span data-k="${k}" style="cursor:pointer" title="${c[1]}: toca para ir a la jugada (otra vez: la siguiente)"><span class="tag ${c[2]}">${c[0]}</span><em class="cl">${c[1]}</em> <span class="cv">${[true,false].map(w=>{const n=side(w).filter(m=>dcat(m)===k).length;return `<span role="button" tabindex="0" data-w="${w?1:0}"${n?' style="text-decoration:underline dotted;text-underline-offset:3px"':''}>${n}</span>`}).join('')}</span></span>`}
  h+=`<button type="button" class="small legb" title="Qué significa cada símbolo">ⓘ Símbolos</button><button type="button" class="small ecopen" title="Ver la tarjeta con el resumen del entrenador">🏁 Tarjeta</button><button type="button" class="small" data-share="1" title="Compartir esta partida analizada">📤 Compartir</button>`;
  $('sum').innerHTML=h+'</div>';$('movc').classList.add('done');
  $('sum').querySelector('.legb').onclick=showLegend;{const o=$('sum').querySelector('.ecopen');if(o)o.onclick=()=>showEndCard()}
  $('sum').querySelectorAll('.cnts>[data-k]').forEach(f=>{
    f.onclick=e=>{const c=e.target.closest('[data-w]'),w=c?c.dataset.w==='1':null;irCategoria(f.dataset.k,w);
      revStart(f.title.split(':')[0],an.moves.map((m,i)=>m&&dcat(m)===f.dataset.k&&(w===null||m.white===w)?i+1:0).filter(Boolean))};
    f.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();f.onclick(e)}}});
  {const a=ayudas();if(a.p+a.r)$('sum').insertAdjacentHTML('beforeend',`<p class="msg">Tu precisión y tu Elo estimado bajan por la ayuda: ${a.p} pista${a.p===1?'':'s'} y ${a.r} rebobinada${a.r===1?'':'s'}.</p>`)}
  drawGraph();
}
// desde el resumen: salta a la siguiente jugada de esa categoría (white: true blancas, false negras, null cualquiera)
function irCategoria(k,white){const L=an.moves.map((m,i)=>m&&dcat(m)===k&&(white===null||m.white===white)?i+1:0).filter(Boolean);
  if(!L.length)return;go(L.find(n=>n>idx)||L[0])}

function sqXY(sq){let x='abcdefgh'.indexOf(sq[0]),y=8-+sq[1];if(flipped){x=7-x;y=7-y}return [x+.5,y+.5]}
function arrow(u,color){const [x1,y1]=sqXY(u.slice(0,2)),[x2,y2]=sqXY(u.slice(2,4));
  // salto de caballo: flecha en L (tramo largo y luego el corto)
  const ax=Math.abs(x2-x1),ay=Math.abs(y2-y1),knight=(ax===1&&ay===2)||(ax===2&&ay===1);
  const cx=knight?(ax===2?x2:x1):x1,cy=knight?(ax===2?y1:y2):y1;
  const dx=x2-cx,dy=y2-cy,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,hx=x2-ux*.45,hy=y2-uy*.45;
  const pts=`${x2},${y2} ${hx-uy*.3},${hy+ux*.3} ${hx+uy*.3},${hy-ux*.3}`;
  const seg=(c,w)=>`<polyline points="${x1},${y1} ${knight?cx+','+cy+' ':''}${hx},${hy}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // contorno negro para que la flecha se vea sobre cualquier color de tablero
  return `<g opacity=".92">${seg('#000','.28')}`+
  `<polygon points="${pts}" fill="#000" stroke="#000" stroke-width=".1" stroke-linejoin="round"/>`+
  seg(color,'.18')+
  `<polygon points="${pts}" fill="${color}"/></g>`}
function legalFor(fen,color){const f=fen.split(' ');f[1]=color;f[3]='-';const g=new Chess();return g.load(f.join(' '))?g.moves({verbose:true}):[]}
function sanLine(fen,pv,n){const g=new Chess(fen),out=[];for(const u of (pv||'').split(' ').slice(0,n)){if(!u)break;
  const m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)break;out.push(es(m.san))}return out.join(' ')}
// piezas valiosas que una pieza ataca a la vez (doble ataque)
function forkTargets(fenAfter,sq,color){const g=new Chess(fenAfter);const me=g.get(sq);if(!me)return [];
  return legalFor(fenAfter,color).filter(m=>m.from===sq&&m.captured&&(VAL[m.captured]>VAL[me.type]||m.captured==='k'||VAL[m.captured]>=5)).map(m=>m.captured)
    .concat(new Chess(fenAfter).in_check()?['k']:[]).filter((t,j,a)=>a.indexOf(t)===j)}
// material (blancas - negras) tras jugar las primeras n jugadas de la línea del motor
function matAfter(fen,pv,n){const g=new Chess(fen);for(const u of (pv||'').split(' ').slice(0,n)){if(!u||!g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'}))break}
  let m=0;for(const c of g.fen().split(' ')[0])if(/[pnbrq]/i.test(c))m+=(c===c.toUpperCase()?1:-1)*VAL[c.toLowerCase()];return m}
// describe la evaluación en palabras
function evalWords(cp,sc){
  const side=cp>0?'las blancas':'las negras',a=Math.abs(cp);
  if(sc&&sc.t==='mate'&&sc.v===0)return 'la partida terminó';
  if(sc&&sc.t==='mate')return `${side} tienen jaque mate a la vista`;
  if(a<50)return 'la posición está igualada';
  if(a<150)return `${side} están un poco mejor`;
  if(a<400)return `${side} tienen clara ventaja`;
  return `${side} están ganando`;
}
// ¿por qué la mejor jugada era mejor? Compara la línea del motor con la tuya
function whyBest(i){
  const h=hist[i],mm=an.moves[i],P=an.pos,me=h.color,sgn=me==='w'?1:-1,opp=me==='w'?'b':'w';
  const u=mm.best;if(!u)return [];
  const g=new Chess(fens[i]),b=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!b)return [];
  const after=g.fen(),R=[];
  const line=sanLine(fens[i],P[i].pv,4);
  R.idea=line;R.ev=`${fmt(P[i].cp,P[i].sc)} en vez de ${fmt(P[i+1].cp,P[i+1].sc)}`;
  const mateIn=P[i].sc&&P[i].sc.t==='mate'&&Math.sign(P[i].sc.v)===sgn?Math.abs(P[i].sc.v):0;
  if(mateIn){R.push(T(`lleva a jaque mate en ${mateIn}`,`fuerza mate en ${mateIn}`));return R}
  if(b.captured)R.push(T(`te comes ${pz(b.captured,b.to)}`,`capturas ${pz(b.captured,b.to)}`));
  if(b.flags.includes('k')||b.flags.includes('q'))R.push(T('pones a tu rey a salvo enrocando',`${G('enrocas')} y mejoras la ${G('seguridad del rey')}`));
  const f=forkTargets(after,b.to,me);
  if(f.length>=2)R.push(T(`atacas a la vez ${f.map(t=>pz(t)).join(' y ')}, y el rival no puede salvar todo`,`haces una ${G('horquilla')} a ${f.map(t=>pz(t)).join(' y ')}`));
  else{
    const before=new Set(legalFor(fens[i],me).filter(m=>m.captured).map(m=>m.to));
    const thr=legalFor(after,me).filter(m=>m.from===b.to&&m.captured&&m.captured!=='k'&&VAL[m.captured]>=3&&!before.has(m.to));
    if(thr.length)R.push(T(`amenazas con comerte ${pz(thr[0].captured,thr[0].to)}`,`creas una amenaza sobre ${pz(thr[0].captured,thr[0].to)}`));
  }
  if(b.san.includes('+')&&f.length<2)R.unshift(T('das jaque y el rival tiene que gastar su turno en defenderse',`das jaque y ganas un ${G('tempo')}`));
  const oppMate=P[i+1].sc&&P[i+1].sc.t==='mate'&&P[i+1].sc.v!==0&&Math.sign(P[i+1].sc.v)===-sgn;
  if(oppMate)R.unshift('evitas el jaque mate que permitía tu jugada');
  const base=matNow(fens[i]);
  const mBest=sgn*(matAfter(fens[i],P[i].pv,6)-base);
  const mMine=sgn*(matAfter(fens[i+1],P[i+1].pv,5)-base);
  if(mBest-mMine>=2){
    const lost=-mMine===1?'un peón':-mMine>=9?'mucho material':-mMine>=5?'una torre o más':-mMine>=3?'una pieza':'material';
    if(mMine<=-2&&mBest>-2)R.push(T(`no regalas nada (con lo que jugaste en la partida acabas perdiendo ${lost})`,`no pierdes ${G('material')} (tu jugada pierde ${lost} en la ${G('variante')})`));
    else if(mBest>=2&&!b.captured)R.push(T('en las jugadas siguientes te quedas con piezas del rival',`la ${G('variante')} gana ${G('material')}`));
  }
  if(!R.length){
    if((b.piece==='n'||b.piece==='b')&&b.from[1]===(me==='w'?'1':'8')&&i<24)R.push(T(`sacas ${pz(b.piece)} a jugar, y así ayuda al resto`,`${G('desarrollas')} ${pz(b.piece)}`));
    else if(b.piece==='p'&&'de'.includes(b.to[0])&&'3456'.includes(b.to[1])&&i<24)R.push(T('pones un peón en el medio del tablero, lo que da espacio a tus piezas',`ganas espacio en el ${G('centro')}`));
    else{
      const r=P[i+1].best&&new Chess(fens[i+1]).move({from:P[i+1].best.slice(0,2),to:P[i+1].best.slice(2,4),promotion:'q'});
      if(r&&r.captured&&VAL[r.captured]>=3&&r.to!==h.to&&(()=>{const q=new Chess(fens[i]).get(r.to);return q&&q.color===me&&q.type===r.captured})())R.push(T(`evitas que el rival te coma ${pz(r.captured,r.to)}`,`evitas que el rival capture ${pz(r.captured,r.to)}`));
    }
  }
  if(!R.length&&!JERGA){let t='';try{t=bestIdea(fens[i],u,P[i].pv,me,i>0?hist[i-1]:null)}catch(e){}if(t)R.push(t)}
  if(!R.length)R.push(T('tus piezas quedan mejor colocadas y más listas para atacar',`mejora la ${G('actividad')} de tus piezas`));
  return R;
}
function explain(i){
  const h=hist[i],mm=an.moves[i],before=an.pos[i],after=an.pos[i+1],sgn=h.color==='w'?1:-1,opp=h.color==='w'?'b':'w';
  const P=[],Q=[],A=[],K=[];let B=null;const nMove=Math.floor(i/2)+1;
  const bad=['inac','mist','blun'].includes(mm.cat);
  const mateFor=(p,s)=>p.sc&&p.sc.t==='mate'&&p.sc.v!==0&&Math.sign(p.sc.v)===s?Math.abs(p.sc.v):0;
  // qué hace la jugada
  if(h.flags.includes('k')||h.flags.includes('q'))P.push(T('Pones a tu rey a salvo y tu torre entra en juego.',`${G('Enrocas','enrocas')}: mejoras la ${G('seguridad del rey')} y activas la torre.`));
  else if(h.captured)P.push(T(`Te comes ${pz(h.captured,h.to)}.`,`Capturas ${pz(h.captured,h.to)}.`));
  else if((h.piece==='n'||h.piece==='b')&&nMove<=12&&h.from[1]===(h.color==='w'?'1':'8'))P.push(T(`Sacas ${pz(h.piece)} de su casilla inicial para que participe.`,`${G('Desarrollas','desarrollas')} ${pz(h.piece)}.`));
  else if(h.piece==='p'&&nMove<=10&&'de'.includes(h.to[0])&&'45'.includes(h.to[1]))P.push(T('Pones un peón en el medio del tablero, lo que da espacio a tus piezas.',`Ocupas el ${G('centro')} con un peón y ganas espacio.`));
  if(h.promotion)P.push(`Coronas el peón: se convierte en ${NAME[h.promotion]}.`);
  if(h.san.includes('#'))P.push('¡Jaque mate!');else if(h.san.includes('+'))P.push('Das jaque al rey rival.');
  const myFork=forkTargets(fens[i+1],h.to,h.color);
  if(myFork.length>=2&&!h.san.includes('#'))P.push(T(`Tu ${NAME[h.piece]} ataca a la vez ${myFork.map(t=>pz(t)).join(' y ')}.`,`${G('Horquilla','horquilla')}: tu ${NAME[h.piece]} ataca ${myFork.map(t=>pz(t)).join(' y ')}.`));
  if(bad||mm.cat==='good'){
    const oppMate=mateFor(after,-sgn),myMate=mateFor(before,sgn);
    const rep=after.best&&uciToSan(fens[i+1],after.best);
    if(myMate&&!mateFor(after,sgn))K.push('mateMiss'),Q.push(`Tenías jaque mate en ${myMate} y se te escapó. Empezaba con <b>${esc(es(mm.bestSan))}</b>.`);
    if(oppMate){K.push('mateAllow');Q.push(`Ahora el rival puede darte jaque mate en ${oppMate}${rep?`, empezando con <b>${esc(es(rep))}</b>`:''}.`);if(after.best)A.push(arrow(after.best,'#d0473c'))}
    else if(rep&&bad){
      const g=new Chess(fens[i+1]),r=g.move({from:after.best.slice(0,2),to:after.best.slice(2,4),promotion:after.best[4]||'q'});
      const gain=-sgn*(matAfter(fens[i+1],after.pv,6)-matNow(fens[i+1]));
      const R=r?`<b>${esc(es(r.san))}</b>`:'';
      // pieza delante de su propio peón central sin mover (p. ej. Ad3 con el peón en d2)
      const home=h.color==='w'?'2':'7',front=h.color==='w'?'3':'6';
      const blk=(h.piece==='n'||h.piece==='b')&&nMove<=12&&'de'.includes(h.to[0])&&h.to[1]===front&&(()=>{const q=new Chess(fens[i+1]).get(h.to[0]+home);return q&&q.type==='p'&&q.color===h.color})();
      // "sin defensa" solo si es verdad (jugadas legales); si estaba defendida, se cuenta por qué se pierde igual
      const L=r&&r.captured&&gain>=2&&VAL[r.captured]>=gain-1?lossWhy(fens[i],fens[i+1],r,h):null;
      if(L)K.push(L.k==='free'?'hang':'matLoss'),Q.push(lossTxt(L,R));
      else if(r&&gain>=2)K.push('matLoss'),Q.push(T(`El rival juega ${R} y en pocas jugadas te gana piezas.`,`Tras ${R} el rival gana ${G('material')} en la ${G('variante')}.`));
      else if(r){const f=forkTargets(g.fen(),r.to,opp),calm=(()=>{if(myMate)return '';try{return calmKind(fens[i],h,fens[i+1],before,after,h.color)}catch(e){return ''}})();
        if(f.length>=2)K.push('fork'),Q.push(T(`El rival juega ${R} y ataca a la vez ${f.map(t=>pz(t)).join(' y ')}.`,`El rival responde ${R} con una ${G('horquilla')} a ${f.map(t=>pz(t)).join(' y ')}.`));
        else if(r.captured)K.push('capture'),Q.push(T(`El rival juega ${R} y se come ${pz(r.captured)}.`,`El rival responde ${R}, capturando ${pz(r.captured)}.`));
        else if(blk)K.push('block'),Q.push(T(`Pones ${pz(h.piece)} justo delante de tu peón de ${h.to[0]+home}: ese peón ya no puede avanzar y tus otras piezas se quedan encerradas. El rival aprovecha para jugar ${R}.`,`${G('Bloqueas','bloqueas')} tu peón de ${h.to[0]+home} y frenas tu propio desarrollo; el rival responde ${R}.`));
        else if(calm==='missWin')K.push(calm),Q.push(`Podías ganar ${missGain(fens[i],h,fens[i+1],before.pv,after.pv,h.color)} y no lo hiciste. El rival juega ${R}.`);
        else if(calm==='late')K.push(calm),Q.push(`No pierdes piezas, pero ${lateTxt(lateMove(fens[i],h,fens[i+1],before.best,after.best,h.color))}.`);
        else if(mm.cat==='inac')K.push(calm||'slow'),Q.push(T((()=>{let F=[];try{F=slowFlaws(fens[i],fens[i+1],h,h.color,mm.best)}catch(e){}return F.length?`No pierdes piezas, pero ${F.join('. Además, ')}. El rival aprovecha para jugar ${R}.`:`No pierdes ninguna pieza, pero tu jugada es más lenta de lo necesario. El rival aprovecha ese tiempo para jugar ${R}.`})(),`Jugada ${G('pasiva')}: no pierde ${G('material')}, pero cedes la ${G('iniciativa')}; el rival responde ${R}.`));
        else K.push(calm||'worse'),Q.push(T((()=>{let F=[];try{F=slowFlaws(fens[i],fens[i+1],h,h.color,mm.best)}catch(e){}return F.length?`${F.map(x=>x[0].toUpperCase()+x.slice(1)).join('. ')}. El rival aprovecha para jugar ${R}.`:`No pierdes piezas en seguida, pero el rival juega ${R} y queda mucho mejor.`})(),`La ${G('evaluación')} cae a ${fmt(after.cp,after.sc)}: el rival responde ${R}.`))}
      if(after.best)A.push(arrow(after.best,'#d0473c'));
    }
    if(h.piece==='q'&&nMove<=6&&!h.captured&&mm.cat!=='good')K.push('queen'),Q.push(T('Sacar la dama tan pronto es arriesgado: el rival la persigue mientras saca sus piezas.',`Sacar la dama pronto cuesta ${G('tempo','tempo')}s: el rival la ataca mientras se ${G('desarrolla','desarrollas')}.`));
    if(h.piece==='k'&&!h.flags.match(/[kq]/)&&nMove<=15&&!h.san.includes('x')&&!(i>0&&hist[i-1].san.includes('+')))K.push('king'),Q.push(T('Mover el rey tan pronto te quita la posibilidad de enrocar (ponerlo a salvo).',`Mover el rey pronto te quita el ${G('enroque')}.`));
    if(mm.best&&!mm.isBest&&!myMate){
      const g=new Chess(fens[i]),b=g.move({from:mm.best.slice(0,2),to:mm.best.slice(2,4),promotion:mm.best[4]||'q'});
      if(b)B={san:es(b.san),why:whyBest(i)};
    }
  }
  if(bad&&!(an&&an.noX)){try{const X=coachX(fens[i],fens[i+1],h,after,h.color,before.pv);
    for(const x of X.notes)if(!K.includes(x.k)){K.push(x.k);Q.push(x.t)}
    if(X.line&&['mist','blun'].includes(mm.cat))Q.push(X.line);
    if(h.color===(flipped?'b':'w')&&['mist','blun'].includes(mm.cat)&&isMyGame()&&h.color===(myWhite()?'w':'b')){const rp=repeatNote(K[0],gameKey());if(rp)Q.push(rp)}}catch(e){}}
  const praise=verdict(mm.cat);
  const line=!mm.isBest&&before.pv?sanLine(fens[i],before.pv,6):'';
  const bestTxt=B?`Mejor era <b>${esc(B.san)}</b>${B.why.length?': '+B.why.join(', y ')+'.':'.'}`:'';
  // lista plana (para la IA y el entrenador): en jugadas malas, primero el problema
  const L=bad?[...Q,bestTxt,...P].filter(Boolean):[...P,praise,...Q,bestTxt].filter(Boolean);
  return {L,A,line,P,Q,K,B,bestTxt,praise,bad};
}
// partida con el entrenador: la barra sigue ESA partida. G.bar[n] = evaluación después de n jugadas (la guardan userTurn, gameMove y gameOver)
function barNeutra(){LASTBAR=null;$('efill').style.height='50%';$('etxt').textContent=''}
function liveBar(){const G=game,B=G.bar||[];let n=G.pk==null?G.sans.length:G.pk;while(n>=0&&!B[n])n--;
  if(n<0)barNeutra();else setBar(B[n].cp,B[n].sc)}
function barSave(G,x){if(!x||!x.sc)return;(G.bar=G.bar||[])[G.sans.length]={cp:x.cp,sc:x.sc};if(game===G)liveBar()}function setBar(cp,sc){LASTBAR=[cp,sc];
  const wp=winPct(cp);$('efill').style.height=wp+'%';
  $('efill').style.top=flipped?'0':'auto';$('efill').style.bottom=flipped?'auto':'0';
  const et=$('etxt');et.textContent=fmt(cp,sc).replace('+','');
  const wTop=flipped;const whiteAhead=cp>=0;
  et.style.top=(whiteAhead!==wTop)?'auto':'2px';et.style.bottom=(whiteAhead!==wTop)?'2px':'auto';
  et.style.color=whiteAhead?'#222':'#eee'}
function matWord(d){return d>=8?'mucho material (casi una dama o más)':d>=5?'una torre o más':d>=3?'una pieza':d===2?'dos peones':'un peón'}
function narrate(fen,pv,me){
  const g=new Chess(fen),us=(pv||'').split(' ').filter(Boolean),steps=[];let mateEnd=false;
  const m0=matNow(fen),sg=me==='w'?1:-1;
  for(let k=0;k<us.length;k++){
    if(k>=6&&!(steps[k-1]&&steps[k-1].cap&&!steps[k-1].mine))break;if(k>=7)break;
    const u=us[k],fb=g.fen(),m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)break;
    const mine=m.color===me,white=m.color==='w',b=parseFen(g.fen()),M=[];
    const oppDef=attackSet(b,!white,null);
    const tg=[...attackSet(b,white,null,m.to)].map(sq=>{const [r,c]=rcOf(sq),p=b[r][c];return p&&((p===p.toUpperCase())!==white)?{sq,t:p.toLowerCase()}:null}).filter(Boolean);
    const val=t=>t==='k'?100:VAL[t];
    const prev=steps[k-1];
    // captura / recaptura
    if(m.captured)M.push(prev&&prev.mv.to===m.to&&prev.mv.captured?(mine?`recuperas material comiéndote ${own(m.captured,'',false)}`:`recupera material comiéndose ${own(m.captured,'',true)}`):(mine?`te comes ${own(m.captured,m.to,false)}`:`se come ${own(m.captured,m.to,true)}`));
    if(m.promotion)M.push(`el peón corona y se convierte en ${NAME[m.promotion]==='dama'?'dama':NAME[m.promotion]}`);
    if(m.san.includes('#')){M.push('¡jaque mate!');mateEnd=true}
    else{
      const big=tg.filter(x=>x.t==='k'||val(x.t)>val(m.piece)||(val(x.t)>=3&&!oppDef.has(x.sq)));
      const chk=g.in_check(),direct=tg.some(x=>x.t==='k');
      if(big.length>=2)M.push(`<b>¡horquilla!</b> ${mine?'tu':'su'} ${NAME[m.piece]} ataca a la vez ${big.length===2&&big[0].t===big[1].t&&big[0].t!=='k'?`a ${mine?'sus':'tus'} dos ${{n:'caballos',b:'alfiles',r:'torres',q:'damas',p:'peones'}[big[0].t]}`:big.map(x=>x.t==='k'?'al rey':own(x.t,'',!mine).replace(/^/,'a ')).join(' y ')}${mine?', y el rival solo puede salvar uno':''}`);
      else if(chk&&!direct)M.push('<b>jaque descubierto</b>: al moverse esta pieza, otra queda dando jaque al rey');
      else if(chk)M.push(mine?'das jaque: el rival tiene que gastar su turno en salvar al rey':'te da jaque y tienes que salvar a tu rey');
      // clavada
      if('brq'.includes(m.piece)){const D=[];if(m.piece!=='b')D.push([1,0],[-1,0],[0,1],[0,-1]);if(m.piece!=='r')D.push([1,1],[1,-1],[-1,1],[-1,-1]);
        const [r0,c0]=rcOf(m.to);
        for(const [a,d] of D){let r=r0+a,c=c0+d,p1=null;while(onB(r,c)){const p=b[r][c];if(p){const en=(p===p.toUpperCase())!==white;if(!en)break;
          if(!p1){if(p.toLowerCase()==='k')break;p1={t:p.toLowerCase(),sq:SQN(r,c)}}else{const t2=p.toLowerCase();if((t2==='k'||(val(t2)>val(p1.t)&&val(t2)>=5))&&(p1.t!=='p'||t2==='k'))M.push(`<b>clavada</b>: ${own(p1.t,p1.sq,!mine)} no se puede mover sin dejar ${t2==='k'?(mine?'a su rey en jaque':'a tu rey en jaque'):own(t2,'',!mine)+' expuesta'.replace('expuesta',t2==='q'||t2==='r'?'expuesta':'expuesto')}`);break}}r+=a;c+=d}}}
      // amenaza simple
      if(!big.length||big.length<2){const th=tg.filter(x=>x.t!=='k'&&val(x.t)>=3&&(val(x.t)>val(m.piece)||!oppDef.has(x.sq)));
        if(th.length&&!m.captured)M.push(mine?`amenazas ${own(th[0].t,th[0].sq,false)}`:`amenaza ${own(th[0].t,th[0].sq,true)}`)}
    }
    const san=`<b>${esc(es(m.san))}</b>`;
    let txt=mine?`Juegas ${san}`:(k===1?`Si tu rival responde ${san}`:`Tu rival responde ${san}`);
    txt+=M.length?`: ${M.join('; ')}.`:mine?'.':'.';
    steps.push({u,fen:fb,mv:m,mine,text:txt.replace(/ a el /g,' al ').replace(/ de el /g,' del '),cap:!!m.captured,chk:m.san.includes('+')||m.san.includes('#'),tac:M.some(x=>/<b>/.test(x))});
    if(mateEnd)break;
  }
  const d=sg*(matNow(g.fen())-m0);
  // qué se come cada uno en la línea (los cambios iguales se anulan)
  let A=steps.filter(x=>x.mine&&x.mv.captured).map(x=>x.mv.captured),Bv=steps.filter(x=>!x.mine&&x.mv.captured).map(x=>x.mv.captured);
  for(const t of A.slice()){const j=Bv.indexOf(t);if(j>=0){Bv.splice(j,1);A.splice(A.indexOf(t),1)}}
  const NUM=['','un','dos','tres','cuatro'],PL={p:'peones',n:'caballos',b:'alfiles',r:'torres',q:'damas'};
  const lst=a=>{const c={};for(const t of a)c[t]=(c[t]||0)+1;return Object.entries(c).sort((x,y)=>VAL[y[0]]-VAL[x[0]]).map(([t,n])=>n>1?`${NUM[n]||n} ${PL[t]}`:(t==='q'||t==='r'?'una ':'un ')+NAME[t]).join(' y ')};
  const summary=mateEnd?(steps[steps.length-1].mine?'Y es jaque mate: ganas la partida.':'Ojo: termina en jaque mate contra ti.')
    :d>=1?(A.length&&Bv.length?`Al final de la línea ganas ${lst(A)} a cambio de ${lst(Bv)}: te quedas con ventaja de material.`:A.length?`Al final de la línea ganas ${lst(A)}.`:`Al final de la línea ganas ${matWord(d)}.`)
    :d<=-1?'Entregas algo de material, pero tu posición queda mucho mejor.':A.length||Bv.length?'Los cambios quedan parejos, pero tu posición queda mejor.':'No se gana material, pero tu posición queda mejor (piezas más activas o rey más seguro).';
  return {steps,summary,end:g.fen(),last:steps.length?steps[steps.length-1].mv:null};
}
function ideaHtml(fen,pv,me,btnData){
  const N=narrate(fen,pv,me);if(N.steps.length<2)return '';
  return `<div class="sec idea"><b>La idea, paso a paso:</b> <span class="line">(pasa el ratón por cada paso; con clic se queda fijo)</span><ol data-pv="${btnData}">${N.steps.map((s,k)=>`<li data-k="${k}">${s.text}</li>`).join('')}</ol><div>${N.summary}</div><button class="small pri" data-idea="${btnData}">▶ Verla en el tablero</button></div>`;
}
function showIdea(fen,pv,me){const N=narrate(fen,pv,me);if(!N.steps.length)return;game=null;prac=null;trySt=null;idea={N,k:0,fen,pv,me};ideaStep()}
function ideaSay(t,b){$('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>${t}</p></div><div class="row">${b}</div></div>`}
function ideaStep(anim){
  const I=idea,N=I.N,k=I.k;
  if(k<N.steps.length){const st=N.steps[k],pr=k?N.steps[k-1].mv:null;
    view={fen:st.fen,hl:pr,marks:{},arrows:arrow(st.u,st.mine?'#5b9e3a':'#d0473c')};draw();if(anim&&pr)animate(pr.from,pr.to,pr);
    ideaSay(`<b>Paso ${k+1} de ${N.steps.length}</b> <span class="line">(flecha ${st.mine?'verde: tu jugada':'roja: la del rival'})</span><br>${st.text}`,
      `<button class="pri" data-c="inext">Jugar ▶</button>${k?'<button data-c="iprev">◀ Atrás</button>':''}<button data-c="back">Volver a la partida</button>`)}
  else{view={fen:N.end,hl:N.last,marks:{},arrows:''};draw();if(anim&&N.last)animate(N.last.from,N.last.to,N.last);
    ideaSay(`<b>Fin de la línea.</b> ${N.summary}`,`<button class="pri" data-c="irep">Ver otra vez</button><button data-c="iprev">◀ Atrás</button><button data-c="back">Volver a la partida</button>`)}
}
// el paso se queda en el tablero mientras el ratón siga dentro del recuadro de la idea (no se pierde al pasar entre líneas);
// con clic queda fijo hasta pulsar "Volver a la partida" o el mismo paso otra vez
function pvRestore(){if(!pvHover)return;const box=pvHover.ol.closest('.idea');pvHover.ol.querySelectorAll('li').forEach(x=>x.classList.remove('on','cur'));
  pvHover.ol.classList.remove('pvpin');const bk=box&&box.querySelector('.pvback');if(bk)bk.remove();view=pvHover.saved;pvHover=null;
  // la explicación se vuelve a pegar en el globo de forma asíncrona (MutationObserver): restaurar el scroll después
  const sy=$('coach').querySelector('.say'),keep=sy?sy.scrollTop:0,mv=$('moves'),mk=mv.scrollTop;draw();
  const back=()=>{const sy2=$('coach').querySelector('.say');if(sy2)sy2.scrollTop=keep;mv.scrollTop=mk};back();setTimeout(back,0);requestAnimationFrame(back)}
function rivalView(i){
  const m=an.moves[i],ex=explain(i),nx=an.pos[i+1],bad=ex.bad;
  const v=RVERD[m.cat],verd=v?(JERGA?v[1]():v[0]):'';
  const myU=nx.best&&nx.best!=='(none)'?nx.best:null,mySan=myU?es(uciToSan(fens[i+1],myU)||''):'';
  let why=[];try{if(myU&&i+1<hist.length)why=whyBest(i+1)}catch(e){}
  const mate=nx.sc&&nx.sc.t==='mate'&&nx.sc.v!==0&&(Math.sign(nx.sc.v)===(hist[i].color==='w'?-1:1));
  const wasMate=(()=>{const q=an.pos[i];return q.sc&&q.sc.t==='mate'&&q.sc.v!==0&&Math.sign(q.sc.v)===(hist[i].color==='w'?-1:1)})();
  let t=mate&&!wasMate?`<div class="verd">¡Tu rival dejó un jaque mate en ${Math.abs(nx.sc.v)}! Juega <b>${esc(mySan)}</b>.</div>`:`<div class="verd">${verd}</div>`;
  {const RWh=reviewWhy(i);if(RWh.sac)t+=`<div class="sec"><b>${m.cat==='brill'?'Por qué es brillante':'Por qué entrega material'}:</b> ${RWh.sac}</div>`;
    if(RWh.txt)t+=`<div class="sec"><b>Qué hace:</b> ${RWh.txt}</div>`;else if(!bad&&ex.P.length)t+=`<div class="sec"><b>Qué hace:</b> ${third(ex.P.join(' '))}</div>`}
  if(myU){
    const head=bad||(mate&&!wasMate)?'Cómo aprovecharlo:':'Ahora lo mejor para ti:';
    const reason=mate?` ¡Tienes jaque mate en ${Math.abs(nx.sc.v)}!`:why.length?` porque ${why.join(', y ')}.`:'.';
    t+=`<div class="sec"><b>${head}</b> juega <span class="ok"><b>${esc(mySan)}</b></span>${reason}${why.idea?` <span class="line">(flecha verde; la idea: ${esc(why.idea)})</span>`:' <span class="line">(flecha verde)</span>'}</div>`;
    t+=ideaHtml(fens[i+1],nx.pv,hist[i].color==='w'?'b':'w',`${i+1}:${hist[i].color==='w'?'b':'w'}`);
    if(i+1<hist.length){const r=an.moves[i+1];
      t+=`<div class="sec line">${r.isBest?'¡Y en la partida lo encontraste! 👏':`En la partida jugaste <b>${esc(es(hist[i+1].san))}</b> (${CATS[r.cat][1].toLowerCase()}).`}</div>`}
  }
  if(!m.isBest&&m.bestSan&&!['book'].includes(m.cat))t+=`<div class="sec line">Lo mejor para tu rival era <b>${esc(es(m.bestSan))}</b>.</div>`;
  return {t,myU};
}
function drawAnalysis(){
  markGraph();
  const svg=$('arrows'),cur=CUR;
  if(!an){svg.innerHTML='';cur.innerHTML='<p class="msg">'+(hist.length?'Pulsa "Analizar partida" y aquí verás la explicación de cada jugada.':'Aquí verás la explicación de cada jugada.')+'</p>';if(!game)barNeutra();return}
  const p=an.pos[idx];
  // barra de evaluación
  if(!game)setBar(p.cp,p.sc);
  let a='';
  if(idx>0){
    const m=an.moves[idx-1],h=hist[idx-1],c=CATS[dcat(m)];
    const ex=explain(idx-1),mine=h.color===(flipped?'b':'w'),rv=mine?null:rivalView(idx-1);
    if(rv){if(rv.myU)a+=arrow(rv.myU,'#5b9e3a')}
    else{if(!m.isBest&&m.best)a+=`<g opacity=".55">${arrow(m.best,'#3b82c4')}</g>`;
      const nb=p.best&&p.best!=='(none)'?p.best:null;if(nb)a+=arrow(nb,'#d0473c');}
    const n=Math.ceil(idx/2)+(h.color==='w'?'. ':'... ');
    const fix=x=>x.replace(/ a el /g,' al ');
    const tog=`<button class="jtog" title="${JERGA?'Explicar con palabras simples':'Explicar con términos de ajedrez (pasa el ratón por las palabras subrayadas)'}">${JERGA?'Simple · <b>Ajedrez</b>':'<b>Simple</b> · Ajedrez'}</button>`;
    let t=tog+`<div class="big">${n}${esc(es(h.san))} <span class="tag ${c[2]}">${c[0]}</span> ${c[1]}</div>`;
    if(!rv)t+=`<div class="verd">${ex.praise}</div>`;
    if(!rv&&m.miss)t+=`<div class="sec"><b class="cw-miss">✗ Oportunidad perdida:</b> tu rival acababa de equivocarse con <b>${esc(es(hist[idx-2].san))}</b> y esta jugada no lo aprovecha.</div>`;
    const sit=JERGA?`${G('Evaluación','evaluación')} ${fmt(p.cp,p.sc)}: ${evalWords(p.cp,p.sc)}.`:`Ahora ${evalWords(p.cp,p.sc)}.`;
    if(rv)t+=rv.t;
    else if(ex.bad){
      if(ex.Q.length)t+=`<div class="sec"><b>Qué pasa:</b> ${fix(ex.Q.join(' '))}</div>`;
      if(ex.B)t+=`<div class="sec"><b>${ex.B.san?'Mejor era <span class="ok">'+esc(ex.B.san)+'</span>':''}</b>${ex.B.why.length?' porque '+fix(ex.B.why.join(', y '))+'.':'.'}${ex.B.why.idea?` <span class="line">(flecha azul; la idea: ${esc(ex.B.why.idea)})</span>`:' <span class="line">(flecha azul)</span>'}</div>`;
      if(ex.B)t+=ideaHtml(fens[idx-1],an.pos[idx-1].pv,h.color,`${idx-1}:${h.color}`);
      if(ex.P.length)t+=`<div class="sec line">Lo que sí hace tu jugada: ${fix(ex.P.join(' '))}</div>`;
    }else{
      const RWh=reviewWhy(idx-1);
      if(RWh.sac)t+=`<div class="sec"><b>${m.cat==='brill'?'Por qué es brillante':'Por qué vale la pena entregar material'}:</b> ${RWh.sac}</div>`+ideaHtml(fens[idx-1],playedU(idx-1)+' '+(p.pv||''),h.color,`${idx-1}:${h.color}:p`);
      else if(m.cat==='brill')t+=`<div class="sec"><b>Por qué es brillante:</b> dejas una pieza al alcance del rival, pero si se la come le sale mal: el motor ve que pierde más de lo que gana.</div>`;
      if(RWh.txt)t+=`<div class="sec"><b>Qué hace:</b> ${RWh.txt}</div>`;
      else if(ex.P.length)t+=`<div class="sec">${fix(ex.P.join(' '))}</div>`;
      if(ex.Q.length)t+=`<div class="sec"><b>Ojo:</b> ${fix(ex.Q.join(' '))}</div>`;
      if(ex.B)t+=`<div class="sec"><b>Aún mejor era <span class="ok">${esc(ex.B.san)}</span></b>${ex.B.why.length?': '+fix(ex.B.why.join(', y '))+'.':'.'} <span class="line">(flecha azul)</span> <button class="small" data-idea="${idx-1}:${h.color}">▶ Ver la idea</button></div>`;
    }
    if(!rv&&p.best&&p.best!=='(none)'&&!ex.bad){const rs=uciToSan(fens[idx],p.best);if(rs)t+=`<div class="sec line">Ahora el rival seguramente juega <b>${esc(es(rs))}</b> (flecha roja).</div>`}
    if(TIME&&TIME.spent[idx-1]!=null){const f=timeFlag(idx-1),ts=fmtT(TIME.spent[idx-1]);
      if(f==='low')t+=`<div class="sec line">⏳ ${mine?`Te quedaban solo ${fmtT(clkBefore(idx-1))} en el reloj: con tan poco tiempo cuesta ver todo. Para llegar con más reloj, juega más rápido la apertura y las jugadas obvias.`:`A tu rival le quedaban ${fmtT(clkBefore(idx-1))}: estaba apurado de tiempo.`}</div>`;
      else if(f==='fast')t+=`<div class="sec line">⚡ ${mine?`Jugaste esto en ${ts}: te apuraste. Con unos segundos más quizá lo veías.`:`Tu rival jugó esto en ${ts}: se apuró.`}</div>`;
      else if(f==='slow')t+=`<div class="sec line">🐢 ${mine?`Pensaste ${ts} esta jugada${m.isBest||['best','exc','great','brill'].includes(m.cat)?' y valió la pena.':'. Ojo con el reloj: si es una posición sencilla, decide más rápido.'}`:`Tu rival pensó ${ts}.`}</div>`;}
    t+=`<div class="sec line">${sit}</div>`;
    const det=[`Evaluación: <b>${fmt(p.cp,p.sc)}</b> (positivo = ventaja de blancas)`];
    if(TIME&&TIME.spent[idx-1]!=null)det.push(`Tiempo usado: ${fmtT(TIME.spent[idx-1])}`);
    if(!m.isBest&&m.loss>=0.5)det.push(rv?`Tu rival perdió ${m.loss.toFixed(1)}% de probabilidad de ganar`:`Perdiste ${m.loss.toFixed(1)}% de probabilidad de ganar`);
    if(!rv&&ex.B&&ex.B.why.ev)det.push(`Con la mejor jugada la evaluación quedaba en ${ex.B.why.ev}`);
    if(rv&&p.pv)det.push(`Tu mejor línea: ${esc(sanLine(fens[idx],p.pv,6))}`);
    else if(ex.line)det.push(`Línea del motor: ${esc(ex.line)}`);
    det.push(rv?'Flecha verde: tu mejor jugada ahora':'Flecha roja: la mejor respuesta del rival ahora · flecha azul: lo que era mejor para ti');
    t+=`<details class="det"${detOpen?' open':''}><summary>Ver detalles</summary>${det.map(x=>`<div>${x}</div>`).join('')}</details>`;
    cur.innerHTML=t+studyHtml(idx);
  }else cur.innerHTML=`<div>Posición inicial · evaluación <b>${fmt(p.cp,p.sc)}</b></div>`;
  svg.innerHTML=a;
}
// pantalla de resumen (al inicio y al final de la partida), como la de Chess.com
function finalSummary(box){
  const mineG=isMyGame(),myW=mineG?myWhite():!flipped,mine=an.moves.filter(m=>m.white===myW);
  const acc=sideAcc(myW)||0,nm=w=>`${w?'las blancas':'las negras'} (${esc((w?meta.White:meta.Black)||'?')})`,cap=t=>t[0].toUpperCase()+t.slice(1);
  const res=meta.Result||'*',won=(res==='1-0'&&myW)||(res==='0-1'&&!myW),lost=(res==='1-0'&&!myW)||(res==='0-1'&&myW);
  const last=hist[hist.length-1],how=last&&last.san.includes('#')?' por jaque mate':'';
  const head=!mineG?(res==='1-0'?`Ganaron ${nm(true)}${how}.`:res==='0-1'?`Ganaron ${nm(false)}${how}.`:res==='1/2-1/2'?'Tablas.':'Resumen de la partida.'):won?`¡Has ganado${how}!`:lost?`Perdiste${how}.`:res==='1/2-1/2'?'Tablas.':'Resumen de la partida.';
  const n=k=>mine.filter(m=>m.cat===k).length;
  const errs=n('mist')+n('blun'),good=n('brill')+n('great')+n('best');
  let say=!mineG?`${cap(nm(myW))}: ${errs?`${errs} ${errs>1?'errores':'error'}`:'ningún error grave'}${n('brill')?', con una jugada brillante':n('great')?`, con ${n('great')} ${n('great')>1?'jugadas geniales':'jugada genial'}`:''}. Vamos a repasarlos.`:errs===0?'¡Partida muy limpia! No cometiste errores graves.':`Tuviste ${errs} ${errs>1?'errores':'error'}. Vamos a repasarlos juntos.`;
  if(mineG){if(n('brill'))say='¡Encontraste una jugada brillante! '+say;else if(n('great'))say=`Hiciste ${n('great')} ${n('great')>1?'jugadas geniales':'jugada genial'}. `+say}
  const nd=k=>mine.filter(m=>dcat(m)===k).length,chips=Object.keys(CATS).filter(k=>nd(k)).map(k=>`<span title="${CATS[k][1]}"><span class="tag ${CATS[k][2]}">${CATS[k][0]}</span> ${nd(k)}</span>`).join(' ');
  const firstErr=an.moves.findIndex(m=>m.white===myW&&['inac','mist','blun'].includes(m.cat));
  box.className='';
  const ph={apertura:0,'medio juego':0,final:0};an.moves.forEach((m,i)=>{if(m.white===myW&&['inac','mist','blun'].includes(m.cat))ph[phaseOf(i)]++});
  const fast=TIME?an.moves.filter((m,i)=>m.white===myW&&timeFlag(i)==='fast').length:0;
  let opn='';try{const d=detectOpening({h:hist});if(d.named){opn=`📖 <b>Apertura:</b> ${esc(esName(d.named.name))}.`;
    if(d.dev>=0){const ks=kids(d.node),bk=ks.length?sanOf(fens[d.dev],ks[0][0])[0]:'',who=hist[d.dev].color===(myW?'w':'b');
      opn+=` Se siguió la teoría hasta la jugada ${Math.floor(d.dev/2)+1}: ${!mineG?`se salieron ${nm(hist[d.dev].color==='w')}`:who?'<b>tú te saliste</b>':'tu rival se salió'} con <b>${esc(es(hist[d.dev].san))}</b>${bk?` (lo habitual era <b>${esc(es(bk))}</b>)`:''}.`}}}catch(e){}
  let rbl='';try{const RB=LS.get('rebobinados',{})[gameKey()]||[];if(RB.length&&mineG){const real=mine.filter(m=>['mist','blun'].includes(m.cat)).length;rbl=`<p class="line">↺ Rebobinaste ${RB.length} ${RB.length>1?'jugadas malas':'jugada mala'} y las cambiaste. Errores que se quedaron de verdad: <b>${real}</b>.</p>`}}catch(e){}
  let extra=`${rbl}${opn?`<p class="line">${opn}</p>${openingSidesHtml({h:hist})}`:''}<p class="line">Errores por fase: apertura ${ph.apertura} · medio juego ${ph['medio juego']} · final ${ph.final}.${fast?` ⚡ ${fast} ${fast>1?'errores':'error'} por jugar demasiado rápido.`:''}</p>`;
  box.innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p><b>${head}</b> ${mineG?`Precisión ${acc.toFixed(1)}${gameElo(myW)?` · jugaste como un <b>Elo ~${gameElo(myW)}</b>`:''}.`:`Precisión: ${esc(meta.White||'Blancas')} ${(sideAcc(true)||0).toFixed(1)} · ${esc(meta.Black||'Negras')} ${(sideAcc(false)||0).toFixed(1)}.`} ${say}</p><p>${chips}</p>${extra}</div><div class="row">${firstErr>=0?`<button class="pri" data-c="err" data-to="${firstErr+1}">${mineG?'Repasar mis errores':'Repasar errores'}</button>`:''}${keyMoments().length?'<button data-c="kmom" title="Las jugadas que decidieron la partida">⭐ Momentos clave</button>':''}${idx===0?'<button data-c="next">Empezar revisión</button>':'<button data-c="restart">Ver desde el inicio</button>'}<button data-c="rinf" title="Notas por fase, conclusiones, habilidades, tu reloj y PGN">📋 Informe</button><button data-c="aplay" title="La partida avanza sola y se detiene en tus errores">▶ Auto</button></div></div>`;
}
function coach(){
  const box=$('coach');
  if(an&&(idx===0||idx===fens.length-1)&&!view){finalSummary(box);return}
  if(!an||idx===0){box.className='';box.innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>${an?'Avanza jugada a jugada con ▶ o las flechas del teclado y te comento cada una.':'Carga una partida y pulsa "Analizar partida": te comentaré cada jugada.'}</p></div><div class="row"></div></div>`;return}
  const i=idx-1,h=hist[i],m=an.moves[i],ex=explain(i);
  const mine=h.color===(flipped?'b':'w');
  const bad=['inac','mist','blun'].includes(m.cat);
  const san=`<b>${esc(es(h.san))}</b>`,best=m.bestSan?`<b>${esc(es(m.bestSan))}</b>`:'';
  const why=ex.Q[0]||'';
  let t='',btn='';
  // ¿el rival se equivocó? entonces la siguiente posición tiene un castigo que encontrar
  const mfor=(q,sg)=>q.sc&&q.sc.t==='mate'&&q.sc.v!==0&&Math.sign(q.sc.v)===sg;const msg_=h.color==='w'?-1:1;
  const leftMate=!mine&&an.pos[idx].best&&mfor(an.pos[idx],msg_)&&!mfor(an.pos[idx-1],msg_);
  const oppBad=!mine&&(bad||leftMate)&&an.pos[idx].best;
  if(mine&&bad){
    t=m.miss?`<p>✗ <b>Oportunidad perdida.</b> Tu rival acababa de equivocarse con <b>${esc(es(hist[i-1].san))}</b> y ${san} no lo aprovecha.</p><p>¿Encuentras cómo castigarlo?</p>`:`<p>${m.cat==='blun'?'¡Uy!':'Hmm…'} Jugaste ${san}. ${why?why.replace(/ a el /g,' al '):''}</p><p>Había algo mejor. ¿Quieres intentarlo?</p>`;
    btn=`<button class="pri" data-c="try">Intentarlo</button><button data-c="show">Ver la mejor</button><button data-c="rejugar" data-at="${i}" title="Vuelve a la posición de antes de tu error y sigue la partida contra el bot desde ahí">♟ Rejugar</button><button data-c="next">Seguir</button>`;
  }else if(oppBad){
    t=leftMate?`<p>¡Tu rival jugó ${san} y te dejó un jaque mate en ${Math.abs(an.pos[idx].sc.v)}! ¿Lo encuentras?</p>`:`<p>Tu rival falló con ${san}. ¿Ves cómo aprovecharlo?</p>`;
    btn=`<button class="pri" data-c="punish">Intentarlo</button><button data-c="showp">Ver la mejor</button><button data-c="rejugar" data-at="${idx}" title="Sigue la partida contra el bot desde aquí, a ver si aprovechas el error del rival">♟ Rejugar</button><button data-c="next">Seguir</button>`;
  }else if(mine){
    const praise={book:'Jugada de apertura, de las que se juegan en la teoría.',brill:'¡Brillante!',great:'¡Genial! Era la única buena jugada.',best:'¡Perfecto! Es justo lo que yo habría jugado.',exc:'¡Muy bien jugado!',good:'Bien.'}[m.cat];
    t=`<p>${san}: ${praise} ${(()=>{const R=reviewWhy(i);return R.sac?'Entregas material a propósito: abajo te explico qué ganas y cómo.':''})()}</p>`+(m.cat==='good'&&best?`<p>Aún mejor era ${best}.</p>`:'');
    btn=(m.cat==='good'&&best?`<button data-c="show">Ver la mejor</button>`:'')+`<button data-c="next">Siguiente</button>`;
  }else{t=`<p>Tu rival juega ${san}. ${m.isBest?'Es una buena jugada.':''}</p>`;btn=`<button data-c="next">Siguiente</button>`}
  if(auto)btn='<button class="pri" data-c="apause">⏸ Pausa</button>'+btn;else if(autoHeld)btn+='<button data-c="aplay" title="Sigue reproduciendo sola">▶ Seguir auto</button>';
  box.className=mine&&bad?(m.cat==='blun'?'blun':'bad'):'';
  if(iaModel&&(mine||oppBad))btn+='<button data-c="ia" title="Explicación redactada por la IA de tu computador">✨ Explícamelo</button>';
  if(an.ia&&an.ia[i+(JERGA?'j':'')])t=`<p>${an.ia[i+(JERGA?'j':'')]}</p>`;
  // partida contra el entrenador: lo que rebobinaste aquí, y si este error sí te lo quedaste
  try{const RB=(LS.get('rebobinados',{})[gameKey()]||[]);if(RB.length&&mine){const here=RB.filter(x=>x.n===idx);
    if(here.length){const lab=c=>CATS[c]?CATS[c][1].toLowerCase():'error';t=`<div class="rbk">↺ <b>Aquí rebobinaste.</b> ${here.map(x=>`Primero jugaste <b><s>${esc(es(x.san))}</s></b> (${lab(x.cat)})${x.why?`: ${x.why}`:''}${x.best?` Lo mejor era <b>${esc(es(x.best))}</b>.`:''}`).join(' ')} Después jugaste ${san}${bad?', que tampoco era lo mejor.':['brill','great','best','exc','good','book'].includes(m.cat)?': ¡bien, aprendiste de ese error!':'.'}</div>`+t}
    else if(['mist','blun'].includes(m.cat))t=`<div class="rbk real">⚠ <b>Aquí te equivocaste de verdad:</b> este error no lo rebobinaste y se quedó en la partida.</div>`+t}}catch(e){}
  box.innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say">${t}</div><div class="row">${btn}</div></div>`;
}
function startTry(fenIdx,bestUci,label){
  view={fen:fens[fenIdx],hl:fenIdx>0?hist[fenIdx-1]:null,trying:true,marks:{}};
  trySt={fen:fens[fenIdx],best:bestUci,sel:null,fails:0};
  draw();
  $('coach').className='';
  $('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>${label} Toca o arrastra la pieza que quieres mover.</p></div><div class="row"><button data-c="show2">Dame la respuesta</button><button data-c="back">Volver a la partida</button></div></div>`;
}
function showBest(fenIdx,bestUci,pv){
  const g=new Chess(fens[fenIdx]),mv=g.move({from:bestUci.slice(0,2),to:bestUci.slice(2,4),promotion:bestUci[4]||'q'});
  view={fen:g.fen(),hl:mv,arrows:'',marks:{},badge:{sq:mv.to,cat:'best'}};
  const line=sanLine(fens[fenIdx],pv,6);
  draw();animate(mv.from,mv.to,mv);
  $('coach').className='';
  const why=fenIdx<hist.length?whyBest(fenIdx):[];
  $('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>La mejor jugada era <b>${esc(es(mv.san))}</b>${why.length?' porque '+why.join(', y ').replace(/ a el /g,' al '):''}.</p>${line?`<p class="line">La idea continúa así: ${esc(line)}</p>`:''}</div><div class="row">${fenIdx<hist.length&&pv?`<button class="pri" data-c="sidea" data-k="${fenIdx}:${new Chess(fens[fenIdx]).turn()}">▶ Ver la idea paso a paso</button>`:''}<button data-c="back">Volver a la partida</button><button data-c="next">Seguir</button></div></div>`;
}
// selecciona una pieza y marca sus jugadas legales (puntos y anillos, como en Chess.com)
function selectSq(s){const g=new Chess(trySt.fen);trySt.sel=s;if(view.badge&&view.badge.cat==='pno')view.badge=null;view.marks={[s]:'sel'};
  for(const m of g.moves({square:s,verbose:true}))view.marks[m.to]=m.captured?'cap':'dot';draw();
  if(prac||trySt.explore||trySt.puzzle||trySt.game||trySt.guess||trySt.lp||trySt.thr||trySt.ej||trySt.nv||trySt.piensa)return;
  const p=$('coach').querySelector('.say p');if(!p)return;
  if(s===trySt.best.slice(0,2))p.textContent=trySt.fails?'¡Eso, esa es la pieza! ¿Adónde la llevas?':'Bien, esa pieza. ¿Adónde la llevas?';
  else if(trySt.fails>=1)p.textContent='Mmm, yo no movería esa pieza. Busca otra.';
  else p.textContent='¿Adónde la llevas?'}
function attempt0(from,to,dragged){
  DROP=dragged?{from,to}:null;
  if(prac)return practiceMove(from,to);
  if(trySt&&trySt.game)return gameMove(from,to);
  if(trySt&&trySt.piensa)return pzMueve(from,to);
  if(trySt&&trySt.guess)return guessMove(from,to);
  if(trySt&&trySt.explore)return exploreMove(from,to);
  if(trySt&&trySt.puzzle)return puzzleMove(from,to);
  if(trySt&&trySt.ej)return ejMove(from,to);
  if(trySt&&trySt.nv)return nvMove(from,to);
  if(trySt&&trySt.lp)return lpMove(from,to);
  if(trySt&&trySt.thr)return thrMove(from,to);
  const g=new Chess(trySt.fen),mv=g.move({from,to,promotion:'q'});
  if(!mv){trySt.sel=null;view.marks={};draw();return}
  const k=fens.indexOf(trySt.fen);
  if((mv.from+mv.to)===trySt.best.slice(0,4)){
    view={fen:g.fen(),hl:mv,marks:{[mv.to]:'ok'},arrows:'',badge:{sq:mv.to,cat:'best'}};trySt=null;draw();if(!dragged)animate(mv.from,mv.to,mv);
    const line=sanLine(fens[k],an.pos[k].pv,6);
    $('coach').className='';
    const whyK=k<hist.length?whyBest(k):[];
    $('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p><b>${esc(es(mv.san))}</b> es la mejor jugada${whyK.length?' porque '+whyK.join(', y ').replace(/ a el /g,' al '):''}.</p>${line?`<p class="line">La idea continúa así: ${esc(line)}</p>`:''}</div><div class="row"><button class="pri" data-c="next">Seguir</button><button data-c="back">Volver a la partida</button></div></div>`;setTimeout(()=>sfx('ok'),150);senal(true,mv.san,'¡Correcto!');
  }else{
    trySt.fails++;trySt.sel=null;view.marks={[mv.to]:'no'};draw();
    const bp=new Chess(trySt.fen).get(trySt.best.slice(0,2));
    view.badge=sello(mv);if(trySt.fails>=2&&bp)view.arrows=ring(trySt.best.slice(0,2),'#2d7fd0',.43);draw();sfx('bad');senal(false,mv.san);
    const hint=trySt.fails>=2&&bp?` Pista: mueve ${pz(bp.type)} de ${trySt.best.slice(0,2)} (círculo azul).`:'';
    const p=$('coach').querySelector('.say p');p.innerHTML=`No, ${esc(es(mv.san))} no. Prueba otra vez.${hint}`.replace(/ a el /g,' al ');
    // pregunta rápida al motor: ¿qué contesta el rival a esa jugada?
    const myTry=trySt,after=g.fen(),side=mv.color==='w'?1:-1;
    (engines?Promise.resolve(engines):Promise.reject()).then(es_=>es_[0].eval(after,12,400)).then(x=>{
      if(trySt!==myTry||!x.best||x.best==='(none)')return;
      const rr=new Chess(after).move({from:x.best.slice(0,2),to:x.best.slice(2,4),promotion:x.best[4]||'q'});if(!rr)return;
      const gain=-side*(matAfter(after,x.pv,6)-matNow(after));
      const why=x.sc&&x.sc.t==='mate'&&x.sc.v>0?`el rival te da mate empezando con ${es(rr.san)}`:gain>=2?`el rival responde ${es(rr.san)} y gana material`:`el rival contesta ${es(rr.san)} y estás peor que con la mejor`;
      p.innerHTML=`No, no hagas ${esc(es(mv.san))}: ${esc(why)}. Prueba otra vez.${hint}`.replace(/ a el /g,' al ');
    }).catch(()=>{});
  }
}
// ---------- barra para recorrer lo que estás revisando ("Error grave · 2 de 5") ----------
let REV=null;
function revStart(tit,L){if(!L.length)return;REV={tit,L,m:an.moves,i:0};revBar()}
function revBar(){let el=document.getElementById('revbar');
  if(REV&&(REV.m!==an.moves||game))REV=null;
  if(!REV){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='revbar';
    el.style.cssText='display:flex;align-items:center;gap:8px;margin:6px 0;padding:4px 10px;border:1px solid #8886;border-radius:10px';
    el.innerHTML='<b style="flex:1" role="status"></b><button type="button" data-r="-1">‹ Anterior</button><button type="button" class="pri" data-r="1">Siguiente ›</button><button type="button" data-r="0" aria-label="Cerrar">✕</button>';
    el.onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;const d=+b.dataset.r;if(!d){REV=null;revBar();return}
      REV.i=(REV.i+d+REV.L.length)%REV.L.length;go(REV.L[REV.i])};
    $('coach').before(el)}
  const p=REV.L.indexOf(idx);if(p>=0)REV.i=p;
  el.querySelector('b').textContent=`Revisando: ${REV.tit} · ${REV.i+1} de ${REV.L.length}`}
// los botones "Repasar errores" y "Momentos clave" también abren la barra
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-c=err],[data-ec=err],[data-c=kmom],[data-ec=kmom]');if(!b)return;
  const clave=(b.dataset.c||b.dataset.ec)==='kmom';
  setTimeout(()=>{const mia=isMyGame(),w=mia&&myWhite();
    revStart(clave?'momentos clave':'errores',clave?keyMoments().map(k=>k.i+1).sort((x,y)=>x-y)
      :an.moves.map((m,i)=>m&&(!mia||m.white===w)&&['inac','mist','blun'].includes(m.cat)?i+1:0).filter(Boolean))},0)},true);