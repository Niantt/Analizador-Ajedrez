function endState(fen){if(view&&view.endres)return {...view.endres,key:'r'+fen};if(!fen)return null;
  try{const g=new Chess(fen);if(g.in_checkmate())return {kind:'mate',lose:g.turn(),key:fen};if(g.in_stalemate()||g.insufficient_material())return {kind:'draw',key:fen};
    if(view&&view.enddraw)return {kind:'draw',key:fen}}catch(e){}return null}
function parseFen(f){const rows=f.split(' ')[0].split('/');return rows.map(r=>{const o=[];for(const c of r){if(/\d/.test(c))for(let i=0;i<+c;i++)o.push(null);else o.push(c)}return o})} // pantalla "Partida nueva con el entrenador"
function syncGamePanel(){const gm=!!game||inSetup(),n=game?game.sans.length*100+(game.tried||[]).length:gm?0:-1,pk=game?game.pk:null;if(gm===PANELG&&n===PANELN&&pk===PANELK)return;PANELK=pk;const entra=gm&&!PANELG;PANELG=gm;PANELN=n;
  document.body.classList.toggle('engame',gm);
  if(entra){const c=document.getElementById('ecard');if(c)c.classList.add('hid');const t=document.querySelector('#rtabs [data-rt=""]');if(t&&$('movc').className.match(/\btab[RI]\b/))t.click()}
  list();drawGraph()}
function matBars(fen){const cnt={w:{p:0,n:0,b:0,r:0,q:0},b:{p:0,n:0,b:0,r:0,q:0}};
  for(const ch of fen.split(' ')[0]){const l=ch.toLowerCase();if(MATV[l]!=null)cnt[ch===l?'b':'w'][l]++}
  const pts=c=>Object.keys(MATV).reduce((a,k)=>a+cnt[c][k]*MATV[k],0),diff=pts('w')-pts('b');
  const html=c=>{const o=c==='w'?'b':'w';let h='';for(const k of ['p','n','b','r','q']){const n=Math.max(0,MAT0[k]-cnt[o][k]);if(n)h+=`<span class="mg mc${o}">${`<img src="${PIECES[o+k.toUpperCase()]}" alt="">`.repeat(n)}</span>`}
    const adv=c==='w'?diff:-diff;return h||adv>0?`<span class="mat" title="Piezas que ha capturado${adv>0?' · ventaja de '+adv+' punto'+(adv===1?'':'s'):''}">${h}${adv>0?`<b>+${adv}</b>`:''}</span>`:''};
  const top=flipped?'w':'b',bot=flipped?'b':'w';
  for(const [id,c] of [['top',top],['bot',bot]]){const sp=$(id)&&$(id).firstElementChild;if(!sp)continue;const old=sp.querySelector('.mat');if(old)old.remove();const m=html(c);if(m)sp.insertAdjacentHTML('beforeend',m)}}
function coordsOut(){if(coutK===flipped)return;coutK=flipped;const L=s=>[...s].map(x=>`<i>${x}</i>`).join(''),g=s=>flipped?[...s].reverse().join(''):s;
  $('cout').innerHTML=`<div class="r">${L(g('87654321'))}</div><div class="f">${L(g('abcdefgh'))}</div>`}
function draw(){revBar();document.body.classList.toggle('enlinea',!!(game&&game.online&&!game.over));
  if(!view&&!game)flippedGame=flipped;
  try{if(game)liveBar();if(LASTBAR)setBar(...LASTBAR);else{$('efill').style.top=flipped?'0':'auto';$('efill').style.bottom=flipped?'auto':'0'}}catch(e){}
  try{drawUser()}catch(e){}
  const b=parseFen((view&&game&&view.fen===game.fen&&VERIV!==game.fen&&preFen())||(view?view.fen:(fens[idx]||new Chess().fen())));
  const mv=view?view.hl:(idx>0?hist[idx-1]:null);
  const files='abcdefgh';let h='';
  // ícono de la clasificación sobre la casilla de destino
  const bdg=view?(view.badge||null):(an&&idx>0&&an.moves[idx-1]?{sq:hist[idx-1].to,cat:dcat(an.moves[idx-1])}:null);
  // en una pregunta sin contestar (view.preg) la insignia de mate o tablas daría la respuesta
  const endB=view&&view.preg?null:endState(view?view.fen:(fens[idx]||''));
  // una insignia que ya se veía no vuelve a "saltar" al redibujar el tablero
  const bKey=bdg?bdg.sq+bdg.cat:'',eSt=endB&&endB.key===shownEnd?' still':'';
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const r=flipped?7-i:i,c=flipped?7-j:j;
    const sq=files[c]+(8-r),p=b[r][c];
    const cls=((r+c)%2?'d':'l')+(mv&&(mv.from===sq||mv.to===sq)?' hl':'')+(view&&view.marks&&view.marks[sq]?' '+view.marks[sq]:'');
    h+=`<div class="sq ${cls}" data-sq="${sq}">`;
    if(j===0)h+=`<span class="co r">${8-r}</span>`;
    if(i===7)h+=`<span class="co f">${files[c]}</span>`;
    if(bdg&&bdg.sq===sq){const c=bdg.c||CATS[bdg.cat];h+=`<span class="badge ${c[2]}${bKey===shownBadge?' still':''}" title="${c[1]}">${c[0]}</span>`}
    let tip='';if(endB&&p&&p.toLowerCase()==='k'){const kc=p===p.toUpperCase()?'w':'b';
      if(endB.kind==='draw')h+=`<span class="ebadge${eSt}" title="Tablas">${EB.draw}</span>`;
      else if(kc===endB.lose){h+=`<span class="ebadge${eSt}" title="${endB.kind==='mate'?'Jaque mate':endB.kind==='time'?'Se le acabó el tiempo':'Se rindió'}">${endB.kind==='mate'?EB.mate:endB.kind==='time'?EB.time:EB.flag}</span>`;tip=endB.key===tipped?' tipped':' tip'}
      else h+=`<span class="ebadge${eSt}" title="Ganador">${EB.win}</span>`}
    if(p)h+=`<img class="pc${tip}" draggable="false" alt="${p}" src="${PIECES[(p===p.toUpperCase()?'w':'b')+p.toUpperCase()]}">`;
    h+='</div>';
  }
  coordsOut();
  $('board').innerHTML=h;if(typeof RAA!=='undefined'&&RAA)raNota('tablero redibujado');if(SLIDES.length)resumeSlides();if(JAQ)jaquePon();if(endB&&endB.lose)tipped=endB.key;
  if(bdg&&bKey!==shownBadge&&(bdg.cat==='brill'||bdg.cat==='great'))brillFx(bdg.sq,bdg.cat);
  shownBadge=bKey;shownEnd=endB?endB.key:'';
  $('board').classList.toggle('try',!!(view&&view.trying));
  if(view&&view.preview){$('arrows').innerHTML=view.arrows||'';return}
  drawAnalysis();
  if(view)$('arrows').innerHTML=(aidOn&&view.aid?view.aid:'')+(view.arrows||'');
  try{olSync()}catch(e){}
  if(view&&view.ev)setBar(view.ev.cp,view.ev.sc);
  if(trySt&&(trySt.puzzle||trySt.lp||trySt.thr||trySt.vis)){$('efill').style.height='50%';$('etxt').textContent=''}
  if(view&&view.trying)CUR.innerHTML='<p class="msg">Modo entrenamiento: oculto la explicación para no darte la respuesta.</p>';
  else if(!(view&&!game&&$('coach').querySelector('.say.pz')))coach(); // el texto de un puzzle se queda (al girar el tablero, por ejemplo)
  const W=[meta.White||'Blancas',meta.WhiteElo||''],B=[meta.Black||'Negras',meta.BlackElo||''];
  const gN=c=>game&&game.online&&game.online.mira?[game.online.mira[c],'']:c===(game?game.color:(flipped?'b':'w'))?['Tú','']:[!game||game.lesson?'Rival':game.online?game.online.rival:game.elo?eloTxt(game.elo):'Rival',''];
  const [t,bo]=game||inSetup()?[gN(flipped?'w':'b'),gN(flipped?'b':'w')]:PZN?[[PZN,''],['Tú','']]:flipped?[W,B]:[B,W];
  $('top').innerHTML=`<span>${esc(t[0])}</span><span>${esc(t[1])}</span>${JU||juPuede()?juBarra():!game&&LIVEREV&&liveSaved()?`<button type="button" class="backg" data-live="1" title="Vuelve a tu partida contra el rival, tal como la dejaste">⏯ Seguir tu partida · jugada ${Math.ceil(liveSaved().sans.length/2)||1}</button>`:game&&!game.lesson&&!game.over&&!(trySt&&trySt.game)&&!(view&&view.pz)?`<button type="button" class="backg" title="Vuelve a tu partida contra el rival, tal como la dejaste">${GI.back} Volver a tu partida · jugada ${Math.ceil(game.sans.length/2)||1}</button>`:view&&hist.length&&!game?`<button type="button" class="backg" title="Salir de lo que estás viendo y volver a tu partida, en la misma jugada">⟵ Volver a tu partida · ${idx?`jugada ${Math.ceil(idx/2)}`:'inicio'}</button>`:''}${!JU&&!juPuede()&&!game&&LASTG&&!view&&!(LIVEREV&&liveSaved())?'<span class="backw">'+sugBtn('backg sug',LASTG.elo)+'<button type="button" class="backg again" title="Otra partida contra el mismo rival, con los mismos ajustes">'+GI.again+(LASTG.online?' Revancha':' Volver a jugar')+'</button></span>':''}`;
  const ag=$('top').querySelector('.again');if(ag)ag.onclick=playAgain;
  const sg=$('top').querySelector('.backg.sug');if(sg)sg.onclick=()=>playSug(+sg.dataset.e);
  const bg=$('top').querySelector('.backg:not(.again):not(.sug):not(.ju)');if(bg)bg.onclick=bg.dataset.live?()=>{const S=liveSaved();LIVEREV=false;if(S)restoreGame(S)}:backToGame;
  $('bot').innerHTML=`<span>${esc(bo[0])}</span><span>${esc(bo[1])}</span>`;
  try{matBars(view?view.fen:(fens[idx]||new Chess().fen()))}catch(e){}
  clkPaint();syncGamePanel();juMira();
  document.querySelectorAll('#moves button').forEach(x=>x.classList.toggle('on',+x.dataset.i===idx));
  // desplaza solo la lista de jugadas, nunca la página entera
  const on=document.querySelector('#moves button.on'),box=$('moves');
  if(on){const t=on.offsetTop;if(t<box.scrollTop)box.scrollTop=t;else if(t+on.offsetHeight>box.scrollTop+box.clientHeight)box.scrollTop=t+on.offsetHeight-box.clientHeight}
}

function list(){
  let h='';
  if(game||inSetup()){const S=game&&game.sans||[],gOn=k=>game&&k===(game.pk==null?S.length:game.pk)?' on':'',TR=game&&game.tried||[],gT=k=>{const t=TR.filter(x=>x.n===k);return t.length?` <small class="gtry" title="Jugadas que probaste aquí y rebobinaste">↺ ${t.map(x=>`<s>${esc(es(x.san))}</s>${x.cat==='blun'?'??':x.cat==='mist'?'?':'?!'}`).join(' ')}</small>`:''};for(let i=0;i<S.length;i+=2)h+=`<span class="n">${i/2+1}.</span><span class="gmv${gOn(i+1)}" data-g="${i+1}">${esc(es(S[i]))}${gT(i+1)}</span>${S[i+1]?`<span class="gmv${gOn(i+2)}" data-g="${i+2}">${esc(es(S[i+1]))}${gT(i+2)}</span>`:'<span></span>'}`;
    {const lost=TR.filter(x=>x.n>S.length);if(lost.length)h+=`<span class="n"></span><span class="gtry" style="grid-column:2/-1">↺ Rebobinaste: ${lost.map(x=>`<s>${esc(es(x.san))}</s>${x.cat==='blun'?'??':x.cat==='mist'?'?':'?!'}`).join(' ')}</span>`}
    $('moves').innerHTML=h||'<span class="n" style="grid-column:1/-1">Aquí irán las jugadas de esta partida.</span>';$('moves').scrollTop=$('moves').scrollHeight;
    $('title').textContent=game&&game.lesson?'Jugadas':game&&game.online?(game.online.mira?game.online.mira.w+' contra '+game.online.mira.b:'Tu partida con '+game.online.rival):'Tu partida con el entrenador';return}
  for(let i=0;i<hist.length;i+=2){
    h+=`<span class="n">${i/2+1}.</span><button data-i="${i+1}">${esc(es(hist[i].san))}${tagOf(i)}${timeTag(i)}${mTime(i)}${noteMark(i+1)}</button>`;
    h+=hist[i+1]?`<button data-i="${i+2}">${esc(es(hist[i+1].san))}${tagOf(i+1)}${timeTag(i+1)}${mTime(i+1)}${noteMark(i+2)}</button>`:'<span></span>';
  }
  $('moves').innerHTML=h||'<span class="n" style="grid-column:1/-1">Carga una partida para ver sus jugadas.</span>';
  const r=meta.Result&&meta.Result!=='*'?' · '+meta.Result:'';
  $('title').textContent=hist.length?`${meta.White||'?'} vs ${meta.Black||'?'}${r}`:'Jugadas';$('title').title=hist.length?gameWhen(meta):'';
}
function parseEvals(pgn,n){try{const ln=String(pgn).replace(/\r/g,'').split('\n');let h=0;while(h<ln.length&&(/^\s*\[/.test(ln[h])||!ln[h].trim()))h++;
  const b=ln.slice(h).join('\n'),L=b.length,ev=new Array(n).fill(null);let i=0,d=0,k=0,any=0;
  while(i<L){const c=b[i];
    if(c==='{'){let j=b.indexOf('}',i);if(j<0)j=L;if(!d&&k>0&&k<=n){const m=b.slice(i+1,j).match(/\[%eval\s+(#?)(-?\d+(?:\.\d+)?)/);if(m){ev[k-1]=m[1]?{t:'mate',v:+m[2]}:{cp:Math.round(+m[2]*100)};any++}}i=j+1;continue}
    if(c===';'){let j=b.indexOf('\n',i);i=j<0?L:j+1;continue}
    if(c==='('){d++;i++;continue}if(c===')'){d=Math.max(0,d-1);i++;continue}
    if(/\s/.test(c)){i++;continue}
    let j=i;while(j<L&&!/[\s{}();]/.test(b[j]))j++;const t=b.slice(i,j).replace(/^\d+\.+/,'');i=j;if(!d&&/^[a-zA-Z]/.test(t))k++}
  return any?ev:null}catch(e){return null}}
// criterio para clasificar: 'li' (como Lichess) o 'cc' (como Chess.com). Automático: según dónde se jugó la partida
function critMode(){let c='auto';try{c=JSON.parse(localStorage.getItem('criterio'))||'auto'}catch(e){}
  if(c==='li'||c==='cc')return c;return /lichess\.org/i.test(String(meta.Site||''))||(LIEV&&/lichess/i.test(String(meta.Annotator||'')))?'li':'cc'}
// veredicto de Lichess (lila Advice): mates creados/perdidos y caída de "winning chances" de 0.1 / 0.2 / 0.3
function liJudge(b,a,sgn){if(!b||!a||(a.sc&&a.sc.t==='mate'&&a.sc.v===0))return null;
  const mt=p=>p.sc&&p.sc.t==='mate'&&p.sc.v!==0?Math.sign(p.sc.v)*sgn:0,mb=mt(b),ma=mt(a),cb=sgn*b.cp,ca=sgn*a.cp;
  if(!mb&&ma<0)return cb<-999?'inac':cb<-700?'mist':'blun';      // ahora el mate es inevitable
  if(mb>0&&ma<0)return 'blun';
  if(mb>0&&!ma)return ca>999?'inac':ca>700?'mist':'blun';         // se te escapó un mate forzado
  if(mb||ma)return null;
  const wc=c=>2/(1+Math.exp(-0.00368208*Math.max(-1000,Math.min(1000,c))))-1,dl=wc(cb)-wc(ca);
  return dl>=.3?'blun':dl>=.2?'mist':dl>=.1?'inac':null}
// pérdida promedio en centipeones (ACPL, como la muestra Lichess)
function sideAcpl(w){if(!an)return null;const cl=p=>Math.max(-1000,Math.min(1000,p.cp||0));let s=0,n=0;
  an.moves.forEach((m,i)=>{if(m.white!==w)return;const g=w?1:-1;s+=Math.max(0,g*(cl(an.pos[i])-cl(an.pos[i+1])));n++});return n?Math.round(s/n):null} // JUP y JU: revisar juntos (más abajo)
function load(pgn){PZN='';SHSIDE=null;LASTG=null;JUP=null;if(JU)juSale();
  const g=new Chess();
  // Chess.com añade comentarios {[%clk ...]} que no necesitamos
  const clkRaw=[...pgn.matchAll(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map(m=>+m[1]*3600+ +m[2]*60+ +m[3]);
  const clean=pgn.replace(/\{[^}]*\}/g,'').replace(/\r/g,'').trim();
  if(!g.load_pgn(clean,{sloppy:true}))return false;
  try{game=null;trySt=null;view=null;prac=null}catch(e){} // también si estabas en un puzzle, un ejercicio o practicando una apertura
  meta=g.header();hist=g.history({verbose:true});LIEV=parseEvals(pgn,hist.length);
  // tiempo usado en cada jugada (si el PGN trae los relojes)
  TIME=null;{const tc=String(meta.TimeControl||''),mm=tc.match(/^(\d+)(?:\+(\d+(?:\.\d+)?))?$/);
    if(mm&&clkRaw.length>=hist.length-1&&hist.length){const base=+mm[1],inc=+(mm[2]||0);
      TIME={base,inc,left:hist.map((_,i)=>i<clkRaw.length?clkRaw[i]:null),spent:hist.map((_,i)=>i<clkRaw.length?Math.max(0,(i<2?base:clkRaw[i-2])-clkRaw[i]+(i<2?(clkRaw[i]>base?inc:0):inc)):null)}}}
  const r=new Chess(meta.FEN||undefined);fens=[r.fen()];
  for(const m of hist){r.move(m.san,{sloppy:true});fens.push(r.fen())}
  // el tablero se muestra desde tu lado si reconocemos tu nombre en la partida
  {const N=myNamesAll(),w=(meta.White||'').trim().toLowerCase(),b=(meta.Black||'').trim().toLowerCase(),yoW=w==='yo'||N.has(w),yoB=b==='yo'||N.has(b);if(yoW!==yoB)flipped=yoB}
  idx=0;an=null;document.body.classList.remove('has-an');setTimeout(renderOpenings,0);$('sum').innerHTML='';$('movc').classList.remove('done');drawGraph();$('amsg').textContent='Pulsa "Analizar partida" para evaluar cada jugada.';list();draw();
  try{localStorage.setItem('ultimaPGN',pgn)}catch(e){}
  CURPGN=pgn;try{if(typeof markGames==='function')markGames()}catch(e){}
  return true;
}