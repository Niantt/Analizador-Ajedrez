// (nombres por posición se calculan al vuelo)
function sanOf(fen,u){const g=new Chess(fen);const m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});return m?[m.san,g.fen()]:[u,fen]}
function liveHist(S){let k=0;while(k<LHC.s.length&&k<S.length&&LHC.s[k]===S[k])k++;
  if(k<LHC.s.length||!LHC.g){const g=k?new Chess(LHC.F[Math.min(k,LHC.M.length)]):new Chess();LHC={s:S.slice(0,k),g,M:LHC.M.slice(0,k),F:LHC.F.slice(0,k+1)}}
  if(S.length>k&&LHC.M.length===k){const M=LHC.M.slice(),F=LHC.F.slice();for(let i=k;i<S.length;i++){const m=LHC.g.move(S[i]);if(!m)break;M.push(m);F.push(LHC.g.fen())}LHC.M=M;LHC.F=F}
  LHC.s=S.slice();return LHC}
function OSRC(){if(game&&!game.lesson){if(game.fen0!==START0)return {h:[],f:[game.fen0],cur:0,my:game.color,live:true,odd:true};
  const C=liveHist(game.sans);return {h:C.M,f:C.F,cur:C.M.length,my:game.color,live:true}}
  return {h:hist,f:fens,cur:idx,my:flipped?'b':'w'}}
function detectOpening(S){const H=(S||OSRC()).h;
  let t=OT,named=null,namedPly=0,dev=-1;const path=[];
  for(let i=0;i<H.length&&i<40;i++){const h=H[i],u=h.from+h.to+(h.promotion||'');
    if(!t.ch[u]){dev=i;break}t=t.ch[u];path.push(u);if(t.name){named=t;namedPly=i+1}}
  return {named,namedPly,dev,path,node:t};
}
function varQ(n){if(VARQ[n]||FAM[n])return VARQ[n]||FAM[n];
  let m=/^(.+?),? (Accepted|Declined|Reversed|Deferred)$/.exec(n.replace(/^Reversed (.+)$/,'$1 Reversed'));
  if(m){const b=varQ(m[1]),f=/^(Defensa|Variante|Apertura|Formación|Línea|Partida)/.test(b)?'a':'o';return b+' '+({Accepted:'Aceptad',Declined:'Rehusad',Reversed:'Invertid',Deferred:'Diferid'})[m[2]]+f}
  if(n.includes(', '))return n.split(', ').map(varQ).join(', ');
  m=/^(.+) (\w+)$/.exec(n);const t=m&&TIPOQ[m[2]];if(!t)return ADJQ[n]?'Variante '+ADJQ[n][1]:n;
  return t[0]+' '+(ADJQ[m[1]]?ADJQ[m[1]][t[1]]:m[1].replace(/'s$/,''))}
// de quién es una apertura: las defensas son de las negras aunque el nombre se complete con una jugada blanca, y al revés
function famDe(n,c){return /Defense|Countergambit/.test(n)?'b':/Attack|Opening|System|^Amar/.test(n)&&!/^Borg/.test(n)?'w':c}
function openingSides(S){const H=(S||OSRC()).h,D=[{fam:'',v:'',f:''},{fam:'',v:'',f:''}];let t=OT,fam='',prev=[],own={};
  for(let i=0;i<H.length&&i<40;i++){const h=H[i];t=t.ch[h.from+h.to+(h.promotion||'')];if(!t)break;if(!t.name)continue;
    const k=t.name.indexOf(':'),f=(k<0?t.name:t.name.slice(0,k)).trim(),ps=k<0?[]:t.name.slice(k+1).split(',').map(x=>x.trim()).filter(Boolean),c=h.color;
    if(f!==fam){const o=famDe(f,c);D[o==='w'?0:1].fam=f;fam=f;own={};prev=[]}
    for(const x of ps)if(!prev.includes(x)&&!own[x]){own[x]=c;if(!NOMQ.test(x)){const d=D[c==='w'?0:1];d.v=x;d.f=f}}
    prev=ps}
  // si varias partes del nombre final son del mismo jugador, manda la primera (Najdorf antes que sus ramas)
  for(const c of ['w','b']){const x=prev.find(x=>own[x]===c&&!NOMQ.test(x));if(x){D[c==='w'?0:1].v=x;D[c==='w'?0:1].f=fam}}
  return ['w','b'].map((c,i)=>{const m=H[i],d=D[i];if(!m)return {c,t:'',first:''};
    const first=(c==='w'?'1.':'1...')+es(m.san),v0=d.v&&d.f===fam?varQ(d.v):'',
      // las negras no "abren" con peón de rey o de dama: responden
      fm=d.fam&&!(c==='b'&&/^(King|Queen)'s Pawn/.test(d.fam))?famQ(d.fam):'',v=v0!==fm?v0:'';
    const t=[fm,v].filter(Boolean).join(' · ');
    return t?{c,first,t}:{c,first:'',t:(c==='w'?'Abrió con ':'Respondió con ')+first}})}
// cómo llamar a cada jugador, y el texto de las dos líneas
function openingWho(S){const live=S.live,mine=live||isMyGame(),my=live?S.my:(myWhite()?'w':'b');
  return c=>{const n=((c==='w'?meta.White:meta.Black)||'').trim(),col=c==='w'?'Blancas':'Negras';
    const seg=live||[meta.White,meta.Black].some(x=>{x=(x||'').trim().toLowerCase();return x==='yo'||myNamesAll().has(x)}); // sin saber quién es el usuario, van los nombres
    return mine&&seg?(c===my?'Tú':live||!n||n==='?'?'Rival':n):n&&n!=='?'?n:col}}
function openingSidesHtml(S){S=S||OSRC();const nm=openingWho(S),L=S.odd?[]:openingSides(S);if(!L.length||!L[0].t)return '';
  return '<div class="opq">'+L.map(x=>{const w=nm(x.c),t=x.t||'todavía no movió';
    return `<div title="${esc(`${w} (${x.c==='w'?'blancas':'negras'}): ${t}${x.first?' · '+x.first:''}`)}"><i class="${x.c}" role="img" aria-label="${x.c==='w'?'Blancas':'Negras'}"></i><b>${esc(w)}:</b> <span>${esc(t)}</span>${x.first?` <small>${esc(x.first)}</small>`:''}</div>`}).join('')+'</div>'}
function mainLine(fen,t,max){const out=[];let f=fen;for(let k=0;k<max;k++){const ks=kids(t);if(!ks.length)break;const [u,c]=ks[0];const [san,nf]=sanOf(f,u);out.push({u,san,fen:f,name:c.name});t=c;f=nf}return out}
function apIdea(n,col){const x=APID[n];return x?(col&&col!==apLado(n)?`Para quien juega con ${apLado(n)==='w'?'blancas':'negras'}: ${x[0][0].toLowerCase()}${x[0].slice(1)}`:x[0]):''}
// jugadas de la línea típica: número, texto y para qué sirve (si es una de las claves)
function apPasos(n){const L=ltip(n),K=APID[n]?APID[n][1]:[],neg=apLado(n)==='b'?1:0;let f=new Chess().fen(),j=0;
  return L.map((u,k)=>{const [san,nf]=sanOf(f,u);f=nf;const c=k%2===neg&&K[j]&&K[j][0]===san?K[j++][1]:'';return {u,san,num:Math.floor(k/2)+1+(k%2?'…':'.'),por:c}})}
function apIdeaHtml(n){const x=APID[n];if(!x)return '';const P=apPasos(n);
  return `<details class="apid"><summary>Cuándo usarla y para qué sirve cada jugada</summary><p class="apl"><b>Lo que suele seguir:</b> ${P.map((m,k)=>(k%2?'':`${k/2+1}.`)+esc(es(m.san))).join(' ')}</p><ul>${P.filter(m=>m.por).map(m=>`<li><b>${m.num}${esc(es(m.san))}:</b> ${esc(m.por)}.</li>`).join('')}</ul><p><b>Después:</b> ${esc(x[2])}</p>${APCU[n]?`<p><b>Úsala si</b> ${esc(APCU[n][0])}.</p><p><b>Mejor otra si</b> ${esc(APCU[n][1])}.</p>`:''}</details>`}
// línea recomendada: la de la partida hasta el nombre de la apertura, y luego la típica o la rama con más teoría (14 jugadas)
function openingLine(d){let t=OT,f=new Chess().fen();const steps=[],L=d.named&&ltip(d.named.name);
  if(L&&d.path.every((u,i)=>L[i]===u)){for(const u of L){t=t&&t.ch[u];const [san,nf]=sanOf(f,u);steps.push({san,u,fen:f,name:t&&t.name});f=nf}return steps}
  for(const u of d.path){const [san,nf]=sanOf(f,u);steps.push({san,u,fen:f});t=t.ch[u];f=nf}
  return steps.concat(mainLine(f,t,Math.max(0,14-steps.length)))}
function renderOpenings(){renderOpenings0();exBtn();const P=$('opan'),d=hist.length?detectOpening():null;
  P.insertAdjacentHTML('beforeend',repHtml(d));
  const top=P.querySelector('.repw');if(top)P.querySelector('h2').after(top);
  repWire(P,d);const c=hist.length?repCheck():null;$('otab').classList.toggle('new',!!(c&&!c.ok&&c.mine));try{openCat()}catch(e){console.error(e)}}
function renderOpenings0(){
  const P=$('opan'),S=OSRC();OL={key:olKey(),all:null};
  if(S.odd){P.innerHTML='<h2>Aperturas</h2><p class="msg">Esta partida no empieza desde la posición inicial, así que no hay teoría de aperturas.</p>';return}
  if(!S.h.length&&!S.live){P.innerHTML='<h2>Aperturas</h2><p class="msg">Carga una partida para ver qué apertura se jugó.</p>';return}
  const d=detectOpening(S),myC=S.my;
  if(!d.named&&!(S.live&&d.dev<0)){P.innerHTML='<h2>Aperturas</h2><p>No reconocí una apertura con nombre en esta partida.</p>';return}
  let h=d.named?`<h2>Aperturas</h2><div><span class="eco">${esc(d.named.eco)}</span><span class="oname">${esc(esName(d.named.name))}</span>${ocFind(d.named.name)?favBtn(d.named.name,myC,'ostar'):''}</div><p class="msg" style="margin-top:4px">${esc(d.named.name)}</p>${openingSidesHtml(S)}`:'<h2>Aperturas</h2><p class="msg">Todavía no tiene nombre: juega unas jugadas más.</p>';
  // dónde se salió de la teoría
  if(d.dev>=0){const hd=S.h[d.dev],who=hd.color===myC?'Tú te saliste':'Tu rival se salió';
    const ks=kids(d.node).slice(0,3).map(([u])=>es(sanOf(S.f[d.dev],u)[0]));
    const n=Math.floor(d.dev/2)+1+(hd.color==='w'?'. ':'... ');
    h+=`<div class="dev">${who} de la teoría en <b>${n}${esc(es(hd.san))}</b>.${ks.length?` Lo habitual aquí: <b>${esc(ks.join(', '))}</b>.`:''}</div>`}
  else h+=S.live?`<div class="dev">Vas siguiendo la teoría: ${d.path.length} jugadas. La flecha verde te dice la siguiente.</div>`:`<div class="dev">La partida siguió la teoría durante ${d.path.length} jugadas.</div>`;
  // línea principal desde el inicio
  const all=openingLine(d);let t,f;OL.all=all;OL.d=d;OL.my=myC;
  h+='<h3>Línea recomendada, en orden</h3><ol class="oll">';
  for(let k=0;k<all.length;k+=2){h+=`<li><span class="mv" data-k="${k}">${esc(es(all[k].san))}</span>${all[k+1]?` <span class="mv" data-k="${k+1}">${esc(es(all[k+1].san))}</span>`:''}${all[k+1]&&all[k+1].name?` <small>(${esc(esName(all[k+1].name))})</small>`:all[k].name?` <small>(${esc(esName(all[k].name))})</small>`:''}</li>`}
  h+='</ol>';
  // variantes: qué hacer si el rival juega otra cosa
  h+='<h3>Si el rival juega otra cosa</h3>';let shown=0;t=OT;f=S.f[0];
  for(let k=0;k<all.length&&shown<5;k++){
    const mover=new Chess(f).turn();
    if(mover!==myC){for(const [u,c] of kids(t).filter(([x])=>x!==all[k].u).slice(0,2)){if(shown>=5)break;
      const [san,nf]=sanOf(f,u);const cont=mainLine(nf,c,3).map(x=>es(x.san)).join(' ');
      const n=Math.floor(k/2)+1+(mover==='w'?'. ':'... ');
      h+=`<div class="var">Si en <b>${n}</b> juega <b>${esc(es(san))}</b>${c.name||kids(c)[0]?.[1]?.name?` (${esc(esName(c.name||kids(c)[0][1].name))})`:''}: sigue con <b>${esc(cont)}</b>.</div>`;shown++}}
    t=t.ch[all[k].u];if(!t)break;f=sanOf(f,all[k].u)[1];
  }
  if(!shown)h+='<p class="msg">No hay variantes importantes registradas en esta línea.</p>';
  h+=`<div class="row" style="margin-top:14px"><button class="pri" id="olearn" title="Te enseño cada jugada con una flecha y te explico para qué sirve">Aprender paso a paso</button><button id="opractice" title="Juegas tú sin flechas; si te equivocas te doy una pista">Ponerme a prueba</button></div>`;
  P.innerHTML=h;
  P.querySelectorAll('.mv').forEach(el=>el.onclick=()=>{const k=+el.dataset.k;const st=all[k];
    // anima las jugadas: si vas hacia delante desde la que ya se ve, una a una; si no, solo la jugada pulsada
    const from=view&&view.olK!=null&&view.olK<k&&view.olAll===all?view.olK+1:k,tok=++olTok;
    const step=j=>{if(tok!==olTok)return;const sj=all[j],g=new Chess(sj.fen),mv=g.move({from:sj.u.slice(0,2),to:sj.u.slice(2,4),promotion:sj.u[4]});
      if(j===from){view={fen:sj.fen,hl:null,marks:{},arrows:'',olK:j-1,olAll:all};draw()}
      view={fen:g.fen(),hl:mv,marks:{},arrows:'',olK:j,olAll:all};draw();animate(mv.from,mv.to,mv);if(j<k)setTimeout(()=>step(j+1),Math.max(160,420-(k-from)*30))};
    if(game)trySt=null;step(from);$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>Posición de la teoría tras <b>${esc(es(st.san))}</b>.${game?' Tu partida contra el rival sigue guardada tal cual.':''}</p></div><div class="row"><button class="pri" data-c="back">⟵ Volver a ${game?'tu partida':'la partida'}</button></div></div>`});
  olMark();
  $('opractice').onclick=()=>{$('odrawer').classList.remove('open');startPractice(d,false)};
  $('olearn').onclick=()=>{$('odrawer').classList.remove('open');startPractice(d,true)};
}
function olKey(){const S=OSRC();return (ocTrain()?'T':'')+(S.live?'L'+S.h.map(m=>m.san).join(','):'H'+hist.map(m=>m.san).join(','))}
function olOpen(){const o=$('odrawer');return o&&(o.classList.contains('open')||o.classList.contains('pinned')||o.matches(':hover')||document.body.classList.contains('pinR'))}
function olMark(){const P=$('opan'),A=OL.all;if(!P||!A)return null;const S=OSRC(),cur=S.cur,dev=OL.d.dev;let now=null;
  P.querySelectorAll('.oll .mv').forEach(el=>{const k=+el.dataset.k;let c='',t='';
    if(k<cur&&(dev<0||k<dev)){c='ok';t='Se jugó tal cual la teoría'}
    else if(k<cur&&k===dev){const pl=S.h[k];c='bad';t=`Aquí ${pl.color===OL.my?'te saliste':'el rival se salió'}: se jugó ${es(pl.san)}`}
    else if(k===cur&&(dev<0||k<=dev)){c='now';now=A[k];t=new Chess(S.f[cur]||A[k].fen).turn()===OL.my?'Te toca: esta es la jugada de la teoría':'Lo que suele jugar el rival aquí'}
    else if(dev>=0&&k>dev&&k<cur)c='off';
    el.className='mv'+(c?' '+c:'');el.title=t;const li=el.parentNode;let x=li.querySelector('.olx');
    if(c==='bad'){if(!x){x=document.createElement('span');x.className='olx';li.appendChild(x)}x.textContent=`← ${S.h[k].color===OL.my?'aquí te saliste':'aquí se salió el rival'} (${es(S.h[k].san)})`}
    else if(x&&!P.querySelector(`.oll .mv.bad[data-k="${li.querySelector('.mv').dataset.k}"],.oll .mv.bad[data-k="${+li.querySelector('.mv').dataset.k+1}"]`))x.remove()});
  const n=P.querySelector('.oll .mv.now,.oll .mv.bad');if(n&&olOpen()){const din=P;const r=n.getBoundingClientRect(),b=din.getBoundingClientRect();if(r.top<b.top+40||r.bottom>b.bottom-20)din.scrollTop+=r.top-b.top-b.height/3}
  return now}
function olSync(){if(view&&view.olK!=null)return;if(olKey()!==OL.key)renderOpenings();
  OL.now=olMark();olArrow()}
function olArrow(){const old=document.getElementById('olarr');if(old)old.remove();const now=OL.now;if(!now||!olOpen()||(view&&view.olK!=null))return;
  const live=game&&view&&view.trying,ana=!view&&!game;if(!(live||ana))return;if(view&&view.arrows)return;if(ana&&$('arrows').innerHTML.trim())return;
  if((view?view.fen:fens[idx])!==now.fen)return;
  $('arrows').insertAdjacentHTML('beforeend',`<g id="olarr">${arrow(now.u,'#3fae49')}</g>`)}
// partida contra el rival: volver a ella sin perderla, y guardarla por si se recarga la página
function saveLive(){const G=game;if(!G||G.lesson||!G.opts||G.over||G.online)return;const Z=G.pz,n=G.sans.length-1,q=Z&&G.clk&&G.clk.sn[n];try{LS.set('partidaViva',{o:G.opts,t0:G.t0||0,sans:Z?G.sans.slice(0,n):G.sans,tried:Z?[...(G.tried||[]),probada(G.last)]:G.tried||[],cnt:G.cnt,cpl:G.cpl||{},kin:G.kin||{},errs:G.errs,hints:G.hints,undos:G.undos||0,ac:G.ac||null,plv:G.plv||0,clk:Z?q?{w:q[0],b:q[1],sn:G.clk.sn.slice(0,n+1)}:undefined:clkCopia(G),t:Date.now()})}catch(e){}}
function resumeGame(){const G=game;if(!G)return;{const n=document.getElementById('livenote');if(n)n.remove()}G.paused=false;olTok++;PRE=null;PREQ=[];prac=null;idea=null;
  for(const d of ['drawer','odrawer']){const e=$(d);if(e&&!e.classList.contains('pinned'))e.classList.remove('open')}
  const g=new Chess(G.fen0);let hl=null;for(const x of G.sans)hl=g.move(x)||hl;
  flipped=G.color==='b';trySt={fen:G.fen,best:'',sel:null,fails:0,game:true};
  view={fen:G.fen,hl,trying:true,marks:{},arrows:''};$('coach').innerHTML='';draw();
  if(G.online){if(!G.over)onDi(G);return}
  if(G.pz){pzPon(G);return}
  const t=G.say||['Seguimos con tu partida.',''];gameSay(t[0],gameBtns());
  if(new Chess(G.fen).game_over()){gameOver();return}
  if(new Chess(G.fen).turn()!==G.color){G.busy=false;G.wait=null;setTimeout(()=>{if(game===G)engineMove()},400)}
  else{acFlecha(G);if(!G.ev||G.evFen!==G.fen){G.busy=false;userTurn('')}}}
function restoreGame(S){if(!S||!S.o)return;PRE=null;PREQ=[];prac=null;exStack=[];const o=S.o,g=new Chess(o.fen),stack=[];
  for(const x of S.sans){if(g.turn()===o.color)stack.push(g.fen());if(!g.move(x))break}
  game={t0:S.t0||0,opts:o,style:o.style||'',fav:o.fav||'',variant:o.variant||'',fen0:o.fen,fen:g.fen(),color:o.color,level:o.level||8,elo:o.elo||0,lesson:null,sans:g.history(),stack,ev:null,busy:false,hints:S.hints||0,undos:S.undos||0,errs:S.errs||0,cnt:S.cnt||{inac:0,mist:0,blun:0},cpl:S.cpl||{},kin:S.kin||{},tried:S.tried||[],clk:clkNew(o.tc,S.clk,S.sans.length),say:[`Recuperé tu partida contra el rival (${game0Txt(o)}), jugada ${Math.ceil(S.sans.length/2)||1}. Seguimos.`,'']};
  game.ac=S.ac||{st:'no'};game.plv=S.plv||0;game.say[0]+=acTurno(game);
  resumeGame()}
function game0Txt(o){return o.elo?eloTxt(o.elo):'nivel '+LVN[(o.level||8)-1]}
function liveSaved(){const S=LS.get('partidaViva',null);return S&&S.o&&S.sans&&S.sans.length&&Date.now()-(S.t||0)<14*864e5?S:null}
// ¿para qué sirve esta jugada? (lenguaje simple, para aprender aperturas)
function moveIdea(fen,u){
  const g=new Chess(fen),mv=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!mv)return {mv:null,txt:''};
  const me=mv.color,after=g.fen(),R=[];
  const hm=me==='w'?'1':'8',prev=g.history({verbose:true});
  if(mv.flags.includes('k')||mv.flags.includes('q'))R.push('enrocas: tu rey se esconde en una esquina segura y la torre entra en juego');
  else if(mv.captured)R.push(`te comes ${pz(mv.captured,mv.to)}`);else if(mv.piece==='p'){
    if('de'.includes(mv.to[0])&&'45'.includes(mv.to[1]))R.push('pones un peón en el centro del tablero: así ganas espacio y abres camino a tus piezas');
    else if('cf'.includes(mv.to[0])&&'45'.includes(mv.to[1]))R.push('peleas por el centro desde un lado, atacando las casillas del medio');
    else if('cf'.includes(mv.to[0])&&'36'.includes(mv.to[1])&&mv.to[0]==='c'&&new Chess(after).get('d'+(me==='w'?'2':'7')))R.push('preparas el avance del peón de d al centro, para que quede apoyado');
    else if('de'.includes(mv.to[0]))R.push('refuerzas tu centro y abres paso a un alfil');
    else if('bg'.includes(mv.to[0])&&'36'.includes(mv.to[1]))R.push(`preparas una casilla para el alfil en ${mv.to[0]}${me==='w'?'2':'7'} (eso se llama fianchetto)`);
    else if('ah'.includes(mv.to[0])&&'36'.includes(mv.to[1])){const c=String.fromCharCode(mv.to.charCodeAt(0)+(mv.to[0]==='a'?1:-1))+(me==='w'?'4':'5');R.push(`jugada de seguridad: impide que una pieza rival se meta en ${c}`)}
    else R.push('ganas espacio con el peón');
  }else if((mv.piece==='n'||mv.piece==='b')&&mv.from[1]===hm){
    R.push(mv.piece==='n'?'sacas el caballo hacia el centro, donde controla más casillas':'sacas el alfil a una diagonal abierta, donde tiene más alcance');
  }else if(mv.piece==='q')R.push('colocas la dama en una casilla más activa');
  else if(mv.piece==='r')R.push('pones la torre en una columna donde será útil');
  else if(mv.piece==='k')R.push('mueves el rey a una casilla más segura');
  else R.push(`mejoras la posición de ${pz(mv.piece)}`);
  // ¿ataca algo?
  if(mv.san.includes('+'))R.push('además das jaque');
  else{const thr=legalFor(after,me).filter(m=>m.from===mv.to&&m.captured&&m.captured!=='p').map(m=>m.captured);
    if(thr.length)R.push(`y amenazas ${pz(thr[0])}`)}
  return {mv,txt:R.join(', ').replace(/ de el /g,' del ').replace(/ a el /g,' al ')};
}
function xAtt(B,sq){const p=B[sq];if(!p)return [];const c=sq.charCodeAt(0)-97,r=+sq[1],o=[];
  const add=(a,b)=>{const s=XS(c+a,r+b);if(s)o.push(s)},ray=(a,b)=>{for(let k=1;;k++){const s=XS(c+a*k,r+b*k);if(!s)break;o.push(s);if(B[s])break}};
  if(p.type==='p'){const d=p.color==='w'?1:-1;add(-1,d);add(1,d)}
  else if(p.type==='n')[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([a,b])=>add(a,b));
  else if(p.type==='k'){for(const a of [-1,0,1])for(const b of [-1,0,1])if(a||b)add(a,b)}
  else{if(p.type!=='b')[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>ray(a,b));if(p.type!=='r')[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>ray(a,b))}
  return o}
// ¿esta pieza se puede perder? (atacada y sin defensa, o atacada por algo que vale menos) -> casilla del atacante más barato
// con la posición (B._f) se usan jugadas legales de verdad: una pieza clavada no ataca ni defiende, el rey no recaptura si la casilla sigue atacada
function xInfo(B,sq){const p=B[sq];if(!p)return {A:[],D:[]};const o=p.color==='w'?'b':'w',F=B._f;
  const A=F?[...new Set(legalFor(F,o).filter(m=>m.to===sq).map(m=>m.from))]:xBy(B,sq,o);if(!A.length)return {A,D:[]};
  A.sort((x,y)=>VAL[B[x].type]-VAL[B[y].type]);
  let D;if(F){const f=F.split(' ');f[1]=o;f[3]='-';const h=new Chess();if(h.load(f.join(' '))&&h.move({from:A[0],to:sq,promotion:'q'}))D=h.moves({verbose:true}).filter(m=>m.to===sq).map(m=>m.from);else D=xBy(B,sq,p.color)}
  else D=xBy(B,sq,p.color);
  return {A,D}}
function xDanger(B,sq){const p=B[sq];if(!p||p.type==='k')return null;const {A,D}=xInfo(B,sq);if(!A.length)return null;
  return !D.length||VAL[B[A[0]].type]<VAL[p.type]?A[0]:null}
// Cambios en una casilla (SEE) con jugadas legales: lo que gana quien hace la captura "first" si luego ambos capturan siempre con su pieza más barata y paran cuando les conviene
function seeGain(fen,first){const g=new Chess(fen),sq=first.to,m=g.move({from:first.from,to:sq,promotion:first.promotion||'q'});if(!m||!m.captured)return 0;
  const gain=[VAL[m.captured]];let on=VAL[m.promotion||m.piece];
  for(let d=1;d<32;d++){const c=g.moves({verbose:true}).filter(x=>x.to===sq&&x.captured).sort((a,b)=>VAL[a.piece]-VAL[b.piece]);if(!c.length)break;
    const x=g.move(c[0]);gain.push(on-gain[d-1]);on=VAL[x.promotion||x.piece]}
  for(let d=gain.length-1;d>0;d--)gain[d-1]=-Math.max(-gain[d-1],gain[d]);return gain[0]}
// La pieza que el rival se come con r (en fenA, tras tu jugada), ¿de verdad estaba sin defensa? Todo con jugadas legales (clavadas, rey que no puede recapturar…)
// k: 'free' nadie puede recuperarla · 'cheap' defendida, pero la come algo que vale menos · 'more' defendida, pero la atacan más piezas de las que la defienden
//    null: estaba bien defendida (lo que se pierde viene de otra cosa: clavada, horquilla, una pieza sobrecargada…)
// was: ya estaba atacada y se perdía antes de tu jugada (fenB) · moved: es la pieza que acabas de mover
function lossWhy(fenB,fenA,r,h){if(!r||!r.captured||r.flags.includes('e'))return null;const sq=r.to,me=r.color==='w'?'b':'w';
  const g=new Chess(fenA);if(!g.move({from:r.from,to:sq,promotion:r.promotion||'q'}))return null;
  const rec=g.moves({verbose:true}).filter(m=>m.to===sq).length,see=seeGain(fenA,r);
  const k=!rec?'free':VAL[r.piece]<VAL[r.captured]?'cheap':see>0?'more':null;if(!k)return null;
  // "defensores" que en realidad no pueden recuperar: el rey (casilla protegida), una pieza clavada, o la captura viene con jaque
  let fake=null;if(!rec){const ps=xBy(XB(g.fen()),sq,me);if(ps.length){const B=XB(g.fen());fake={sq:ps[0],t:B[ps[0]].type,why:g.in_check()?'chk':ps.every(x=>B[x].type==='k')?'king':'pin'}}}
  const moved=!!h&&h.to===sq;let was=false;
  if(!moved&&fenB&&!new Chess(fenB).in_check()){const f=fenB.split(' ');f[1]=r.color;f[3]='-';const b=new Chess();const p=b.load(f.join(' '))&&b.get(sq);
    if(p&&p.color===me&&p.type===r.captured)was=b.moves({verbose:true}).some(m=>m.to===sq&&m.captured&&seeGain(b.fen(),m)>0)}
  return {k,sq,t:r.captured,by:r.piece,moved,was,fake,took:moved&&h.captured?h.captured:null}}
// texto honesto según lossWhy (2ª persona, a quien perdió la pieza)
function lossTxt(L,R){const t=L.t,f=t==='q'||t==='r',lo=f?'la':'lo',a=f?'a':'o',P=`tu ${NAME[t]}`,by=`su ${NAME[L.by]}`;
  if(L.k==='free'&&L.fake){const F=L.fake,y=F.t==='k'?'tu rey':`tu ${NAME[F.t]} de ${F.sq}`;
    return T(`${L.took?`Te comes ${pz(L.took)}, pero `:''}${L.took?P:P[0].toUpperCase()+P.slice(1)} de ${L.sq} parece defendid${a} por ${y}, pero no sirve: ${F.why==='chk'?`el rival se ${lo} come dando jaque y primero tienes que salvar a tu rey`:F.why==='king'?`tu rey no puede recuperar${lo} porque esa casilla sigue atacada`:`${F.t==='q'||F.t==='r'?'esa pieza está clavada':'esa pieza está clavada'} (si se mueve, deja a tu rey en jaque)`}. El rival juega ${R} y se ${lo} come gratis.`,
      `${P[0].toUpperCase()+P.slice(1)} de ${L.sq} solo tiene una defensa falsa (${F.why==='chk'?'la captura es con jaque':F.why==='king'?'el rey no puede recapturar':'defensor clavado'}): ${R} gana ${G('material')}.`)}
  if(L.k==='free'){
    if(L.took)return T(`Te comes ${pz(L.took)}, pero ${P} se queda en ${L.sq} sin nadie que ${lo} defienda: el rival juega ${R} y se ${lo} come gratis.`,`Tras capturar, ${P} queda ${G('colgando')} en ${L.sq}: ${R} gana ${G('material')}.`);
    if(L.moved)return T(`Pones ${P} en ${L.sq}, donde ninguna pieza tuya ${lo} defiende: el rival juega ${R} y se ${lo} come gratis.`,`${P[0].toUpperCase()+P.slice(1)} queda ${G('colgando')} en ${L.sq}: ${R} gana ${G('material')}.`);
    if(L.was)return T(`${P[0].toUpperCase()+P.slice(1)} de ${L.sq} ya estaba atacad${a} y sin defensa, y no ${lo} salvas: el rival juega ${R} y se ${lo} come gratis.`,`No salvas ${P} de ${L.sq}, que ya estaba ${G('colgando')}: ${R} gana ${G('material')}.`);
    return T(`Con tu jugada, ${P} de ${L.sq} queda atacad${a} y sin nadie que ${lo} defienda: el rival juega ${R} y se ${lo} come gratis.`,`Tu jugada deja ${P} de ${L.sq} ${G('colgando')}: ${R} gana ${G('material')}.`)}
  const here=L.was?`${P[0].toUpperCase()+P.slice(1)} de ${L.sq} ya estaba atacad${a} y no ${lo} salvas: está defendid${a}, pero`:L.took?`Te comes ${pz(L.took)}, pero ${P} queda en ${L.sq}; está defendid${a}, pero`:L.moved?`Pones ${P} en ${L.sq}, donde está defendid${a}, pero`:`${P[0].toUpperCase()+P.slice(1)} de ${L.sq} está defendid${a}, pero`;
  if(L.k==='cheap')return T(`${here} el rival ${lo} captura con ${by}, que vale menos (${VAL[L.by]} contra ${VAL[t]}): aunque ${lo} recuperes, pierdes material. Juega ${R}.`,`${here} ${R} ${lo} captura con una pieza de menos valor: el cambio te cuesta ${G('material')}.`);
  return T(`${here} ${lo} atacan más piezas rivales de las que ${lo} defienden: el rival empieza los cambios con ${R} y acaba ganando material.`,`${here} tiene más atacantes que defensores: tras ${R} los cambios te cuestan ${G('material')}.`)}
function explainMove(fen,u,who,user,next,prev,cpAfter,max){
  const g=new Chess(fen),mv=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!mv)return '';
  const me=mv.color,op=me==='w'?'b':'w',inChk=new Chess(fen).in_check(),Ba=XB(g.fen()),M=who==='me';
  // si estaba en jaque, las jugadas legales de "antes" solo son salidas del jaque: ahí se cuenta con ataques simples
  const Bb=inChk?(()=>{const B=XB(fen),C={};for(const k of Object.keys(B))C[k]=B[k];return C})():XB(fen);
  const V=(a,b)=>M?a:b,fem=t=>t==='q'||t==='r';
  // nombres: tus piezas siempre "tu X"; las del rival, "el X rival" en tu jugada y "su X" en la suya
  const nm=(col,t,sq)=>(col===user?`tu ${NAME[t]}`:M?`${fem(t)?'la':'el'} ${NAME[t]} rival`:`su ${NAME[t]}`)+(sq?` de ${sq}`:'');
  const S=[],add=(p,t)=>{if(t)S.push([p,t])},kOp=xKing(Ba,op),kMe=xKing(Ba,me),dir=me==='w'?1:-1;
  const pv=String(next||'').split(' ').filter(Boolean);
  if(mv.flags.includes('k')||mv.flags.includes('q'))add(9,V(`Enrocas: tu rey se va a ${mv.to}, lejos del centro, que es por donde suelen llegar los ataques, y tu torre sale de la esquina para entrar en juego.`,`Enroca: pone su rey a salvo en ${mv.to} y saca su torre de la esquina.`));
  if(g.in_checkmate())return V('¡Es jaque mate!','Es jaque mate.');
  if(g.in_check()){const n=g.moves().length;add(10,V(`Das jaque: el rival está obligado a ocuparse de su rey${n<=3?` y solo tiene ${n===1?'una jugada posible':n+' jugadas posibles'}`:''}, así que no puede seguir con sus planes.`,`Te da jaque: tienes que ocuparte de tu rey antes que de nada.`))}
  if(inChk){const chk=xBy(Bb,xKing(Bb,me),op);add(10,mv.piece==='k'?V(`Sacas a tu rey del jaque moviéndolo a ${mv.to}.`,`Saca a su rey del jaque moviéndolo a ${mv.to}.`)
      :chk.includes(mv.to)&&mv.captured?V(`Sales del jaque comiéndote la pieza que te lo daba.`,`Sale del jaque comiéndose la pieza que le daba jaque.`)
      :V(`Sales del jaque tapándolo con ${nm(me,mv.piece)}.`,`Sale del jaque tapándolo con ${nm(me,mv.piece)}.`))}
  // capturas: ¿gratis, cambio o se pierde algo?
  // recaptura: la jugada anterior comió justo en esta casilla
  const reK=prev&&prev.captured&&prev.to===mv.to&&mv.captured;
  if(reK){const d=VAL[mv.captured]-VAL[prev.captured],a=nm(op,mv.captured),b=nm(me,prev.captured);
    add(9,V(`Recuperas la pieza: te comes ${a}, que acababa de comerse ${b}. ${d===0?'Así el cambio queda igualado.':d>0?'Y sales ganando, porque lo que te comes vale más.':'Pero en el cambio pierdes algo, porque lo que te comiste vale menos.'}`,
      `Recupera la pieza: se come ${a}, que acababa de comerse ${b}. ${d===0?'Así el cambio queda igualado.':d>0?'Y sale ganando en el cambio.':'Pero en el cambio sales ganando tú.'}`))}
  if(mv.captured&&!reK){const cap=nm(op,mv.captured,mv.to),rec=g.moves({verbose:true}).filter(m=>m.to===mv.to);
    const rep=pv[0]&&pv[0].slice(2,4)===mv.to?new Chess(g.fen()).move({from:pv[0].slice(0,2),to:pv[0].slice(2,4),promotion:'q'}):null;
    if(!rec.length)add(9,V(`Te comes ${cap} gratis: ninguna pieza rival puede recuperar${fem(mv.captured)?'la':'lo'}.`,`Se come ${cap} y no le puedes devolver el golpe en ${mv.to}.`));
    else if(VAL[mv.captured]>VAL[mv.piece])add(9,V(`Te comes ${cap} con ${nm(me,mv.piece)}: aunque te lo recuperen, ganas porque ${cap.replace(/ de \w\d$/,'')} vale más.`,`Se come ${cap} con ${nm(me,mv.piece)}, que vale menos: aunque lo recuperes, gana material.`));
    else if(VAL[mv.captured]===VAL[mv.piece]||mv.captured==='p'&&mv.piece==='p')add(8,V(`Cambias piezas: te comes ${cap} y, si te ${fem(mv.piece)?'la':'lo'} recuperan${rep?` (con ${es(rep.san)})`:''}, quedáis igual.`,`Cambia piezas: se come ${cap}; puedes recuperar en ${mv.to} y quedáis igual.`));
    else add(8,V(`Te comes ${cap}.`,`Se come ${cap}.`))}
  // salvar la pieza que movías
  if(!inChk){const a=xDanger(Bb,mv.from);if(a&&!mv.captured&&!xDanger(Ba,mv.to))add(9,V(`Salvas ${nm(me,mv.piece)}: en ${mv.from} ${fem(mv.piece)?'estaba atacada':'estaba atacado'} por ${nm(op,Bb[a].type,a)} y te ${fem(mv.piece)?'la':'lo'} iban a comer.`,`Salva ${nm(me,mv.piece)}, que tenías ${fem(mv.piece)?'atacada':'atacado'} en ${mv.from}.`))}
  // proteger otras piezas que estaban en peligro
  const said=new Set();if(!inChk)for(const s of Object.keys(Bb)){if(s===mv.from||Bb[s].color!==me)continue;const a=xDanger(Bb,s);if(a&&Ba[s]&&Ba[s].color===me&&Ba[s].type===Bb[s].type&&!xDanger(Ba,s)){said.add(s);
      add(8,a===mv.to?V(`De paso salvas ${nm(me,Bb[s].type,s)}: la pieza que te comes era justo la que ${fem(Bb[s].type)?'la':'lo'} atacaba.`,`De paso salva ${nm(me,Bb[s].type,s)}: la pieza que se come era justo la tuya que ${fem(Bb[s].type)?'la':'lo'} atacaba.`):(xInfo(Ba,s).A.length?V(`Proteges ${nm(me,Bb[s].type,s)}, que estaba ${fem(Bb[s].type)?'atacada':'atacado'} por ${nm(op,Bb[a].type,a)}: ahora, si te ${fem(Bb[s].type)?'la':'lo'} comen, ${fem(Bb[s].type)?'la':'lo'} recuperas.`,`Protege ${nm(me,Bb[s].type,s)}, que estabas atacando con ${nm(op,Bb[a].type,a)}: ya no te ${fem(Bb[s].type)?'la':'lo'} puedes comer gratis.`)
        :V(`Pones a salvo ${nm(me,Bb[s].type,s)}: estaba ${fem(Bb[s].type)?'atacada':'atacado'} por ${nm(op,Bb[a].type,a)} y ahora ya no te ${fem(Bb[s].type)?'la':'lo'} puede comer${Ba[a]&&Ba[a].color===op&&xAtt(Ba,a).includes(s)?`, porque esa pieza queda clavada: si se mueve, deja a su rey en jaque`:''}.`,`Pone a salvo ${nm(me,Bb[s].type,s)}: ya no te ${fem(Bb[s].type)?'la':'lo'} puedes comer con ${nm(op,Bb[a].type,a)}.`)));break}}
  // amenazas nuevas
  {const T=Object.keys(Ba).filter(s=>Ba[s].color===op&&Ba[s].type!=='k'&&xDanger(Ba,s)&&!xDanger(Bb,s)&&!(mv.captured&&s===mv.to));
    T.sort((x,y)=>VAL[Ba[y].type]-VAL[Ba[x].type]);
    const why=s=>{const l=fem(Ba[s].type)?'la':'lo';return !xInfo(Ba,s).D.length?V(`nadie podría recuperar${l}`,`no podrías recuperar${l}`):V('vale más que la pieza con la que atacas',`vale más que la pieza que ${l} ataca`)};
    if(T.length>=2)add(9,V(`Atacas a la vez ${nm(op,Ba[T[0]].type,T[0])} y ${nm(op,Ba[T[1]].type,T[1])}: el rival no puede salvar las dos cosas en una sola jugada (esto es un doble ataque).`,`Ojo: ataca a la vez ${nm(op,Ba[T[0]].type,T[0])} y ${nm(op,Ba[T[1]].type,T[1])}. Busca una jugada que salve las dos, o la que más vale.`));
    else if(T.length)add(8,V(`Amenazas comerte ${nm(op,Ba[T[0]].type,T[0])}, porque ${why(T[0])}: el rival tendrá que gastar su turno en salvarla.`,`Ojo: amenaza comerse ${nm(op,Ba[T[0]].type,T[0])}, porque ${why(T[0])}. Muévela o protégela.`).replace(/(salvarla|Muévela o protégela)/,m=>fem(Ba[T[0]].type)?m:m.replace(/la\b/g,'lo')))}
  // peones
  if(mv.piece==='p'&&!mv.captured){const c=mv.to.charCodeAt(0)-97,r=+mv.to[1],ahead=XS(c,r+dir);
    if(ahead&&Ba[ahead]&&Ba[ahead].type==='p'&&Ba[ahead].color===op){
      const near=kMe&&!'de'.includes(kMe[0])&&Math.abs(kMe.charCodeAt(0)-97-c)<=2&&(me==='w'?+kMe[1]<=2:+kMe[1]>=7);
      add(7,V(`Frenas ${nm(op,'p',ahead)}: tu peón se pone justo delante y ya no puede avanzar más.${near?` Eso es importante porque tu rey está cerca, en ${kMe}: si ese peón seguía avanzando, iba a abrir caminos para que las piezas rivales llegaran a tu rey.`:''}`,`Frena tu peón de ${ahead}: ya no puede avanzar.${near?` Así protege a su rey (está en ${kMe}) de que le abras líneas.`:''}`))}
    // ¿pasado?
    let free=true;for(let f=c-1;f<=c+1;f++)for(let rr=r+dir;rr>=1&&rr<=8;rr+=dir){const s=XS(f,rr);if(s&&Ba[s]&&Ba[s].type==='p'&&Ba[s].color===op)free=false}
    const left=me==='w'?8-r:r-1;
    if(free&&left<=4)add(7,V(`Tu peón ya no tiene peones rivales que lo paren (es un peón pasado) y ${left===1?'le falta 1 paso':`le faltan ${left} pasos`} para coronar y convertirse en dama: el rival tendrá que usar piezas para frenarlo.`,`Su peón ya no tiene peones tuyos que lo paren y ${left===1?'le falta 1 paso':`le faltan ${left} pasos`} para coronar: vigílalo con una pieza.`));
    // casillas que pasa a vigilar
    const cs=xAtt(Ba,mv.to).filter(s=>!Ba[s]||Ba[s].color===op);
    const useful=cs.filter(s=>Object.keys(Ba).some(o=>Ba[o].color===op&&Ba[o].type!=='p'&&Ba[o].type!=='k'&&xAtt(Ba,o).includes(s)));
    if(useful.length&&S.length<2&&!('de'.includes(mv.to[0])&&(me==='w'?'34':'56').includes(mv.to[1])))add(5,V(`Desde ${mv.to} tu peón vigila ${useful.join(' y ')}: si una pieza rival se pone ahí, el peón se la come, así que el rival pierde esa casilla.`,`Desde ${mv.to} su peón vigila ${useful.join(' y ')}: tus piezas ya no pueden ir ahí sin que se las coma.`));
    // abre paso a piezas propias
    const op2=Object.keys(Ba).filter(s=>Ba[s].color===me&&'bqr'.includes(Ba[s].type)).map(s=>[s,xAtt(Ba,s).length-(Bb[s]?xAtt(Bb,s).length:0)]).filter(x=>x[1]>=2).sort((a,b)=>b[1]-a[1])[0];
    if(op2&&S.length<3)add(4,V(`Además el peón se quita del camino de ${nm(me,Ba[op2[0]].type,op2[0])}, que ahora llega a ${op2[1]} casillas más.`,`Además deja salir ${nm(me,Ba[op2[0]].type,op2[0])}.`));
    {const half=me==='w'?r>=5:r<=4,ctr='de'.includes(mv.to[0])&&(me==='w'?'34':'56').includes(mv.to[1]);
      if(ctr||half||!S.length)add(ctr?6:3,half&&!ctr?V(`Tu peón se mete en la mitad del tablero del rival. Así detrás de él tus piezas tienen más sitio para moverse y el rival tiene menos casillas donde poner las suyas (a eso se le llama "ganar espacio").`,`Su peón avanza a tu mitad del tablero y te quita casillas para tus piezas.`)
        :ctr?V(`Pones un peón en el centro: desde ahí vigila ${xAtt(Ba,mv.to).join(' y ')}, casillas centrales donde al rival le gustaría colocar sus piezas.`,`Pone un peón en el centro, vigilando ${xAtt(Ba,mv.to).join(' y ')}.`)
        :V(`Mueves el peón para vigilar ${xAtt(Ba,mv.to).join(' y ')}.`,`Mueve el peón para vigilar ${xAtt(Ba,mv.to).join(' y ')}.`))}
  }
  // piezas
  if(mv.piece!=='p'&&!mv.flags.includes('k')&&!mv.flags.includes('q')){const n0=xAtt(Bb,mv.from).length,n1=xAtt(Ba,mv.to).length,P=nm(me,mv.piece);
    if(mv.from[1]===(me==='w'?'1':'8')&&'nb'.includes(mv.piece)&&S.length<2)add(5,V(`Sacas ${P} de su casilla de inicio: ahí no hacía nada y ahora ya puede participar.`,`Saca ${P} de su casilla de inicio.`));
    if(mv.piece==='r'){const f=mv.to[0];let mine=false,their=false;for(let r=1;r<=8;r++){const p=Ba[f+r];if(p&&p.type==='p'){if(p.color===me)mine=true;else their=true}}
      const dbl=Object.keys(Ba).find(x=>x!==mv.to&&x[0]===f&&Ba[x].color===me&&'rq'.includes(Ba[x].type));
      if(dbl)add(5,V(`Juntas la torre con ${nm(me,Ba[dbl].type,dbl)} en la columna ${f}: dos piezas en la misma columna empujan juntas y pegan más fuerte por ahí.`,`Junta su torre con ${nm(me,Ba[dbl].type,dbl)} en la columna ${f}, para presionar por ahí.`));
      if(!mine)add(6,V(`Pones la torre en la columna ${f}, donde no tiene peones tuyos delante${their?'':' ni del rival'}: así puede avanzar por ella y meterse en el campo del rival.`,`Pone su torre en la columna ${f}, que está ${their?'medio ':''}abierta, para atacar por ahí.`))}
    if(kOp){const z=xAtt(Ba,mv.to).filter(s=>xDist(s,kOp)<=1).length,z0=xAtt(Bb,mv.from).filter(s=>xDist(s,kOp)<=1).length;
      if(z>=2&&z>z0)add(6,V(`Desde ${mv.to} ${P} apunta a las casillas de alrededor del rey rival (en ${kOp}): empieza a meterle presión.`,`Desde ${mv.to} ${P} apunta a las casillas de alrededor de tu rey (en ${kOp}): ten cuidado con un ataque.`))}
    // a qué piezas o peones apunta (aunque estén defendidos)
    const tg=xAtt(Ba,mv.to).filter(s=>Ba[s]&&Ba[s].color===op&&Ba[s].type!=='k'&&!xAtt(Bb,mv.from).includes(s));
    if(tg.length&&!S.some(x=>x[0]>=8))add(5,V(`Ahora ${P} presiona ${tg.slice(0,2).map(s=>nm(op,Ba[s].type,s)).join(' y ')}.`,`Ahora ${P} presiona ${tg.slice(0,2).map(s=>nm(op,Ba[s].type,s)).join(' y ')}.`));
    if(n1-n0>=2&&S.length<3)add(4,V(`En ${mv.to} ${P} controla ${n1} casillas, ${n1-n0} más que en ${mv.from}: tiene más opciones para moverse y ayudar.`,`En ${mv.to} ${P} controla ${n1} casillas (antes ${n0}).`));
    {const df=xAtt(Ba,mv.to).filter(s=>Ba[s]&&Ba[s].color===me&&s!==mv.to&&Ba[s].type!=='k'&&!xAtt(Bb,mv.from).includes(s)&&xBy(Ba,s,op).length&&!said.has(s));
      if(df.length)add(4,V(`Desde ${mv.to} ${P} protege ${df.slice(0,2).map(s=>nm(me,Ba[s].type,s)).join(' y ')}, que ${df.length>1?'estaban':'estaba'} bajo ataque.`,`Desde ${mv.to} ${P} protege ${df.slice(0,2).map(s=>nm(me,Ba[s].type,s)).join(' y ')}, ${df.length>1?'que tú atacabas':'que tú atacabas'}.`))}
    if(!S.length)add(2,V(`Recolocas ${P} en ${mv.to}, desde donde vigila ${xAtt(Ba,mv.to).filter(s=>!Ba[s]).slice(0,4).join(', ')}.`,`Recoloca ${P} en ${mv.to}, desde donde vigila ${xAtt(Ba,mv.to).filter(s=>!Ba[s]).slice(0,4).join(', ')}.`))}
  let sac='';if(M&&pv.length){try{sac=sacWhy(fen,u+' '+pv.join(' '),me,'me',cpAfter)}catch(e){}}
  if(sac)add(11,sac);
  S.sort((a,b)=>b[0]-a[0]);let out=S.slice(0,max||(sac?2:3)).map(x=>x[1]).join(' ');
  // cómo sigue (según el motor)
  if(M&&!sac&&pv.length>=2){try{const h=new Chess(g.fen()),a=h.move({from:pv[0].slice(0,2),to:pv[0].slice(2,4),promotion:pv[0][4]||'q'}),b=a&&h.move({from:pv[1].slice(0,2),to:pv[1].slice(2,4),promotion:pv[1][4]||'q'});
    if(a&&b)out+=` <span class="line">Cómo puede seguir: si el rival juega <b>${esc(es(a.san))}</b>, lo bueno para ti es <b>${esc(es(b.san))}</b>.</span>`}catch(e){}}
  return out}
// 🍀 el rival dejó pasar una captura buena (solo si de verdad la dejó pasar y no era un simple cambio)
function luckyNote(fenR,mv,pre,color){const u=mv.from+mv.to;if(!pre||!pre.best||pre.best.slice(0,4)===u)return '';
    const r=new Chess(fenR).move({from:pre.best.slice(0,2),to:pre.best.slice(2,4),promotion:pre.best[4]||'q'});
    if(!r||!r.captured||r.captured==='p')return '';
    if(mv.captured&&(mv.to===r.to||VAL[mv.captured]>=VAL[r.captured]))return '';
    {const h=new Chess(fenR);h.move({from:r.from,to:r.to,promotion:r.promotion||'q'});if(h.moves({verbose:true}).some(m=>m.to===r.to)&&VAL[r.piece]>=VAL[r.captured])return ''}
    return ` <span class="line">🍀 El rival no vio <b>${esc(es(r.san))}</b>: podía comerte ${pz(r.captured,r.to)}. ¡Tuviste suerte!</span>`}
// sacrificio: qué entregas, qué ganas y cómo, siguiendo la línea del motor (line empieza con la jugada)
function sacWhy(fen,line,me,who,cpAfter){
  const us=String(line||'').split(' ').filter(Boolean).slice(0,16),g=new Chess(fen),m0=matNow(fen),sg=me==='w'?1:-1,M=[],D=[];let mate=false;
  for(const u of us){const m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)break;M.push(m);D.push(sg*(matNow(g.fen())-m0));if(g.in_checkmate()){mate=true;break}}
  // el rival tiene que comerse algo justo después: así sabemos que lo entrega ESTA jugada
  if(M.length<2||!M[1].captured||D[1]>-2)return '';
  // no es sacrificio si solo es un cambio (lo recuperas en la misma casilla) o si esa pieza ya se podía comer antes de tu jugada
  {let k=1;while(M[k+1]&&M[k+1].captured&&M[k+1].to===M[1].to)k++;if(D[k]>-2)return ''}
  if(legalFor(fen,M[1].color).some(x=>x.from===M[1].from&&x.to===M[1].to&&x.captured===M[1].captured)&&M[0].to!==M[1].to)return '';
  // solo si después de entregar sigues bien según el motor (si no, no es un sacrificio: es perder material)
  const wp=cpAfter==null?null:winPct(sg*cpAfter);if(wp!=null&&wp<45&&!mate)return '';
  const given=M[1],MI=who==='me';
  // dónde acaba la idea: cuando recuperas el material y no queda una captura pendiente; si no, al final de la línea (sin cortar un cambio)
  let end=-1;if(mate)end=M.length-1;
  else{for(let k=2;k<M.length;k++)if(D[k]>=0&&!(M[k+1]&&M[k+1].captured&&M[k+1].to===M[k].to)){end=k;break}
    if(end<0){end=Math.min(M.length-1,9);while(end>1&&M[end+1]&&M[end+1].captured)end--}}
  const own_=(t,sq)=>MI?`tu ${NAME[t]}${sq?' de '+sq:''}`:`su ${NAME[t]}${sq?' de '+sq:''}`;
  const opp_=(t,sq)=>MI?`${t==='q'||t==='r'?'la':'el'} ${NAME[t]}${sq?' de '+sq:''}`:`tu ${NAME[t]}${sq?' de '+sq:''}`;
  const seq=M.slice(1,end+1),hh=new Chess(fen);hh.move({from:M[0].from,to:M[0].to,promotion:M[0].promotion||'q'});hh.move({from:M[1].from,to:M[1].to,promotion:M[1].promotion||'q'});
  // cada jugada tuya de la línea, con lo que ataca (para ver CÓMO se recupera el material)
  const notes=M.slice(2,end+1).map(m=>{const r=hh.move({from:m.from,to:m.to,promotion:m.promotion||'q'});let x='';
      if(r&&r.color===me&&!/#/.test(r.san)){const B=XB(hh.fen()),tg=xAtt(B,r.to).filter(q=>B[q]&&B[q].color!==me&&B[q].type!=='p').sort((a,b)=>VAL[B[b].type]-VAL[B[a].type]);
        if(/\+/.test(r.san))x=MI?' (das jaque)':' (te da jaque)';else if(tg.length&&(B[tg[0]].type==='q'||B[tg[0]].type==='k'||xDanger(B,tg[0])))x=MI?` (atacando ${opp_(B[tg[0]].type)})`.replace('atacando el ','atacando al '):` (atacando ${opp_(B[tg[0]].type)})`}
      return `<b>${esc(es(m.san))}</b>${x}`});
  const txtSeq=notes.join(', ');
  const oursTook=seq.filter(m=>m.color===me&&m.captured),fin=D[end],nOur=seq.filter(m=>m.color===me).length;
  let t=MI?`Entregas ${own_(given.captured,given.to)} a propósito. Si el rival se ${given.captured==='q'||given.captured==='r'?'la':'lo'} come con <b>${esc(es(given.san))}</b>, ${txtSeq?`la jugada sigue así: ${txtSeq}.`:'ya está.'}`
    :`Tu rival entrega ${own_(given.captured,given.to)} a propósito. Si te ${given.captured==='q'||given.captured==='r'?'la':'lo'} comes con <b>${esc(es(given.san))}</b>${txtSeq?`, sigue así: ${txtSeq}`:''}.`;
  const took=oursTook.length?`${MI?'Te comes':'Se come'} ${oursTook.map(m=>`${opp_(m.captured,m.to)} (con <b>${esc(es(m.san))}</b>)`).join(' y ')}`:'';
  if(mate)t+=MI?` ¿Para qué? Porque termina en <b>jaque mate</b>: el material da igual si le das mate al rey.`:` Termina en jaque mate contra ti: por eso le vale la pena.`;
  else if(fin>=0)t+=` ${MI?'¿Para qué? ':'¿Para qué? '}${took?took+'. Así ':'Así '}${MI?`recuperas lo que diste${fin>0?` y además ganas ${matWord(fin)}`:''}`:`recupera lo que dio${fin>0?` y además gana ${matWord(fin)}`:''}`} en ${nOur} ${nOur===1?'jugada':'jugadas'}.`;
  else{const chk=seq.filter(m=>m.color===me&&/[+#]/.test(m.san)).length,kmv=seq.slice(1).filter(m=>m.color!==me&&m.piece==='k'&&!m.captured).length;
    const A=M.slice(0,end+1).filter(m=>m.color===me&&m.captured).map(m=>m.captured),Bv=M.slice(0,end+1).filter(m=>m.color!==me&&m.captured).map(m=>m.captured);
    for(const x of A.slice()){const j=Bv.indexOf(x);if(j>=0){Bv.splice(j,1);A.splice(A.indexOf(x),1)}}
    const PL={p:'peones',n:'caballos',b:'alfiles',r:'torres',q:'damas'},lst=a=>{const c={};for(const x of a)c[x]=(c[x]||0)+1;return Object.entries(c).sort((x,y)=>VAL[y[0]]-VAL[x[0]]).map(([x,n])=>n>1?`${n===2?'dos':n===3?'tres':n} ${PL[x]}`:(x==='q'||x==='r'?'una ':'un ')+NAME[x]).join(' y ')};
    const bal=Bv.length?(A.length?`${MI?'das':'da'} ${lst(Bv)} y ${MI?'te llevas':'se lleva'} ${lst(A)}`:`${MI?'das':'da'} ${lst(Bv)}`):'';
    const comp=chk>=2||chk&&kmv?MI?`no le dejas respirar: le das ${chk===1?'jaque':chk+' jaques'} y su rey queda al descubierto`:`te da ${chk===1?'jaque':chk+' jaques'} y tu rey queda al descubierto`
      :kmv?MI?'su rey tiene que salir de su refugio y queda expuesto a tu ataque':'tu rey tiene que salir de su refugio y queda expuesto'
      :MI?`tus piezas quedan más activas que las suyas: el motor ${wp!=null&&wp>=60?'ve tu posición mejor':'ve tu posición bien'} aunque tengas menos material`:'sus piezas quedan más activas';
    t+=` ¿Para qué? ${bal?`Al final ${bal}, pero `:took?took+'. Aunque te queda menos material, ':''}a cambio ${comp}.`.replace('pero a cambio','pero a cambio').replace(/^ ¿Para qué\? a cambio/,' ¿Para qué? A cambio')}
  return t.replace(/ de el /g,' del ')}
function reviewWhy(i){const h=hist[i],nx=an&&an.pos[i+1],user=flipped?'b':'w',who=h.color===user?'me':'riv',pv=nx&&nx.pv||'';
  let txt='',sac='';try{txt=explainMove(fens[i],playedU(i),who,user,'',i>0?hist[i-1]:null)}catch(e){}
  if(an.moves[i]&&!['inac','mist','blun'].includes(an.moves[i].cat))try{sac=sacWhy(fens[i],playedU(i)+' '+pv,h.color,who,nx&&nx.cp)}catch(e){}
  return {txt,sac,who}}
// árbol para practicar: el de la teoría más la línea elegida, que puede seguir donde la teoría con nombre se acaba (no toca OT)
function pracTree(L){const R={...OT,ch:{...OT.ch}};let t=R;for(const u of L){const c=t.ch[u];t=t.ch[u]=c?{...c,ch:{...c.ch}}:{ch:{},n:1}}return R}
function startPractice(d,learn){
  if(d.color)flipped=d.color==='b';game=null;
  const myC=d.color||(flipped?'b':'w'),line=d.line?d.line.map(u=>({u})):openingLine(d);
  prac={t:pracTree(line.map(x=>x.u)),fen:new Chess().fen(),path:line.map(x=>x.u),ply:0,myC,fails:0,name:d.named.name,idea:APID[d.named.name]&&apLado(d.named.name)===myC&&line.map(x=>x.u).join()===ltip(d.named.name).join()?APID[d.named.name]:null,learn:!!learn,d,n:line.length,mine:line.filter((x,k)=>(k%2===0)===(myC==='w')).length,done:0};
  trySt={fen:prac.fen,best:'',sel:null,fails:0,practice:true};
  view={fen:prac.fen,hl:null,trying:true,marks:{},arrows:''};draw();
  if(learn){
    const id=prac.idea?`<br>${esc(prac.idea[0])}`:'';
    if(myC==='w')pracGuide(`Vamos a aprender la <b>${esc(esName(prac.name))}</b> jugada a jugada. Juegas con blancas.${id}`);
    else{prac.intro=id;pracSay(`Vamos a aprender la <b>${esc(esName(prac.name))}</b> jugada a jugada. Juegas con negras: empieza tu rival.${id}`,'');setTimeout(pracReply,900)}
  }else{
    pracSay(`Ponte a prueba con la <b>${esc(esName(prac.name))}</b>. Juegas con ${myC==='w'?'blancas':'negras'}, sin flechas. Si fallas, te doy una pista.`+(myC==='w'?' Te toca.':''),'');
    if(myC==='b')setTimeout(pracReply,600);
  }
}
// para qué sirve la jugada u en la posición actual: la razón escrita para esta apertura o, si no hay, la explicación del entrenador
function pracWhy(u){const cl=prac.idea&&prac.path[prac.ply]===u&&apPasos(prac.d.named.name)[prac.ply].por;
  if(cl)return cl[0].toUpperCase()+cl.slice(1)+'.';try{return explainMove(prac.fen,u,'me',prac.myC)||''}catch(e){return ''}}
// modo aprender: flecha verde + frase simple con la siguiente jugada
function pracGuide(pre){
  const u=pracNext();if(!u){pracDone(true);return}
  const {mv,txt}=moveIdea(prac.fen,u);if(!mv){pracDone(true);return}
  view.arrows=arrow(u,'#5b9e3a');view.marks={[mv.from]:'sel'};draw();
  {const x=pracWhy(u);
  pracSay(`${pre?pre+'<br>':''}<b>Paso ${prac.done+1} de ${prac.mine}.</b> Ahora mueve ${pzA(mv.piece,mv.to)}${x?`. ${x}`:`: ${txt}.`}`.replace(/ a el /g,' al '),'')}
}
function pracSay(t,extra){$('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say">${prac&&prac.ver||''}${t?`<p>${t}</p>`:''}</div><div class="row">${extra||''}<button data-c="pback">Salir de la práctica</button></div></div>`}
function pracAdvance(u){const g=new Chess(prac.fen),mv=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
  prac.t=prac.t.ch[u];prac.fen=g.fen();prac.ply++;trySt={fen:prac.fen,best:'',sel:null,fails:0,practice:true};
  // la insignia de tu jugada sigue a la vista mientras responde el rival, salvo que te coma esa pieza
  const B=mv.color===prac.myC?{sq:mv.to,cat:'best'}:view&&view.badge&&view.badge.sq!==mv.to?view.badge:null;
  view={fen:prac.fen,hl:mv,trying:true,marks:{},arrows:'',badge:B};draw();animate(mv.from,mv.to,mv);return mv}
function pracDone(force){
  const end=force||!kids(prac.t).length||prac.ply>=24||(prac.learn&&prac.ply>=prac.n);
  if(!end)return false;
  trySt=null;view.trying=false;view.arrows='';draw();setTimeout(()=>sfx('ok'),200);
  const nm=esc(esName(prac.t.name||prac.name));
  if(prac.learn)pracSay(`🎉 ¡Muy bien! Te aprendiste la línea completa de la <b>${nm}</b>.${prac.idea?`<br><b>Y después:</b> ${esc(prac.idea[2])}<br>`:''} ¿Te la sabes sin ayuda?`,'<button class="pri" data-c="ptest">Ponerme a prueba</button>'+nvBoton()+'<button data-c="potra">Elegir otra apertura</button><button data-c="pagain">Repasar otra vez</button>');
  else pracSay(`🎉 ¡Completaste la línea! Llegaste a: <b>${nm}</b>.`,'<button class="pri" data-c="pagain">Otra vez</button>'+nvBoton()+'<button data-c="potra">Elegir otra apertura</button><button data-c="plearn">Repasar con flechas</button>');
  return true}
function pracReply(){
  if(pracDone())return;
  // aprender: sigue la línea fija. Prueba: la de la línea, o a veces otra jugada de teoría (las más jugadas tienen más peso)
  const ks=kids(prac.t);let u=pracNext();
  if(!prac.learn&&(!u||Math.random()<.25)){const tot=ks.reduce((s,[,c])=>s+c.n,0);let r=Math.random()*tot;for(const [k,c] of ks){r-=c.n;if(r<=0){u=k;break}}u=u||ks[0][0]}
  const idea=prac.learn?(()=>{let x='';try{x=explainMove(prac.fen,u,'riv',prac.myC)}catch(e){}return x?'. '+x.replace(/\.$/,''):(t=>t?': '+t:'')(third(moveIdea(prac.fen,u).txt))})():'';
  const mv=pracAdvance(u);
  if(pracDone())return;
  const said=`Tu rival juega <b>${esc(es(mv.san))}</b>${idea}${prac.t.name&&!prac.learn?` (${esc(esName(prac.t.name))})`:''}.`.replace(/ a el /g,' al ');
  if(prac.learn){const i=prac.intro||'';prac.intro='';setTimeout(()=>{if(prac&&prac.learn)pracGuide(said+(i?`<br><b>La idea:</b> ${i.slice(4)}`:''))},350)}
  else pracSay(`${said} ¿Qué juegas?`,'<button data-c="phint">Pista</button>');
}
function practiceMove(from,to){
  if(prac.busy||new Chess(prac.fen).turn()!==prac.myC)return;
  const P=prac,ks=kids(prac.t),pm=prac.path[prac.ply];
  // aprender: solo vale la jugada de la flecha. Prueba: las 3 más jugadas de la teoría y la de la línea
  const ok=prac.learn?ks.filter(([u])=>u===pracNext()):ks.slice(0,3).concat(ks.filter(([u])=>u===pm));
  const hit=ok.find(([u])=>u.slice(0,4)===from+to);
  const g=new Chess(prac.fen),mv=g.move({from,to,promotion:'q'});
  if(!mv){trySt.sel=null;view.marks=prac.learn&&view.marks?view.marks:{};draw();return}
  if(hit){prac.fails=0;const why=prac.learn?'':pracWhy(hit[0]);prac.done++;const m2=pracAdvance(hit[0]);flash(m2.to,'110,190,70');setTimeout(()=>sfx('ok'),150);
    const cheer=['¡Eso es!','¡Muy bien!','¡Perfecto!','¡Bien hecho!','¡Exacto!'][prac.done%5];
    prac.ver=pracVer(true,`<b>${esc(es(m2.san))}</b> · <b class="cw-ok">${cheer}</b>`);
    pracSay(prac.learn?'':`${why||'Es una jugada de esta apertura.'}${prac.t.name?` Esto es la ${esc(esName(prac.t.name))}.`:''}`,'');
    setTimeout(()=>{if(prac===P)pracReply()},prac.learn?1500:2200);
  }else{
    // jugada equivocada: se ve, suena el error y la pieza vuelve sola
    prac.fails++;prac.busy=true;const keep=prac.fen;
    view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:'',badge:{sq:mv.to,cat:'pno',c:PNO}};draw();animate(mv.from,mv.to,mv);flash(mv.to);sfx('bad');
    const nx=pracNext(),bm=nx&&moveIdea(prac.fen,nx).mv;
    const hint=prac.learn||prac.fails>=1;
    // no se dice que la jugada sea mala: puede ser buena y no ser de esta apertura
    prac.ver=pracVer(false,`<b>${esc(es(mv.san))}</b> · <b class="cw-blun">No es esa</b>`);
    const dar=prac.learn||prac.fails>=2;
    pracSay((bm&&dar?`En esta apertura toca mover ${pzA(bm.piece,bm.to)}. ${pracWhy(nx)}`:'No es la jugada de esta apertura.')
      .replace(/ a el /g,' al ')+' Sigue la flecha verde y prueba otra vez.',prac.learn?'':'<button data-c="phint">Pista</button>');
    setTimeout(()=>{if(prac!==P||prac.fen!==keep)return;trySt={fen:keep,best:'',sel:null,fails:0,practice:true};
      view={fen:keep,hl:null,trying:true,marks:bm?{[bm.from]:'sel'}:{},arrows:hint&&nx?arrow(nx,'#5b9e3a'):''};draw();
      animate(mv.to,mv.from,null);flash(mv.from);prac.busy=false},1300);
  }
}
// chincheta: deja el panel fijo abierto (queda guardado)
function setPin(id,side,on){$(id).classList.toggle('pinned',on);document.body.classList.toggle(side,on);
  $(id).querySelector('.pin').title=on?'Soltar el panel (vuelve a esconderse)':'Fijar el panel abierto';
  try{localStorage.setItem(side,on?'1':'0')}catch(e){}}
// ¿dónde se salió la partida cargada de tu repertorio?
function repCheck(){
  const myC=flipped?'b':'w',lines=REP()[myC];if(!lines.length||!hist.length)return null;
  let live=lines.map((l,k)=>({...l,k}));
  for(let i=0;i<hist.length&&i<30;i++){const u=hist[i].from+hist[i].to+(hist[i].promotion||'');
    const cont=live.filter(l=>l.line.length>i);if(!cont.length)return {ok:true,ply:i};
    const nx=cont.filter(l=>l.line[i]===u);
    if(!nx.length){const exp=[...new Set(cont.map(l=>l.line[i]))].map(x=>es(uciToSan(fens[i],x)||x));
      const n=Math.floor(i/2)+1+(hist[i].color==='w'?'. ':'... ');
      return {ply:i,mine:hist[i].color===myC,n,played:es(hist[i].san),exp,line:cont[0]}}
    live=nx}
  return {ok:true,ply:hist.length};
}
function repHtml(d){
  const R=REP(),myC=flipped?'b':'w';let h='';
  const c=hist.length?repCheck():null;
  if(c&&!c.ok)h+=c.mine?`<div class="repw">⚠ Te saliste de tu repertorio en <b>${c.n}${esc(c.played)}</b>. Tu línea dice <b>${esc(c.exp.join(' o '))}</b>.<div class="row" style="margin-top:6px"><button class="small pri" data-rp="learn" data-c="${myC}" data-i="${c.line.k}">Repasar esa línea</button></div></div>`
    :`<div class="repw" style="background:#eef6ff;color:#123;border-color:#9cc3ea">ℹ Tu rival se salió de tu repertorio en <b>${c.n}${esc(c.played)}</b> (tu línea esperaba ${esc(c.exp.join(' o '))}). Desde ahí tocaba pensar por tu cuenta.</div>`;
  else if(c&&c.ok&&c.ply>=4)h+=`<div class="repw" style="background:#e7f3ea;color:#1f3a2b;border-color:#9fd0ad">✓ Seguiste tu repertorio hasta el final de tu línea.</div>`;
  h+='<div class="repbox"><h3>Mi repertorio</h3>';
  if(d&&d.named){const line=openingLine(d).map(x=>x.u),has=R[myC].some(l=>l.line.join()===line.join());
    h+=has?`<p class="msg">Esta línea ya está en tu repertorio con ${myC==='w'?'blancas':'negras'}.</p>`:`<button class="small" data-rp="save">⭐ Guardar esta línea en mi repertorio (con ${myC==='w'?'blancas':'negras'})</button>`}
  for(const col of ['w','b']){if(!R[col].length)continue;h+=`<p style="margin:8px 0 2px"><b>Con ${col==='w'?'blancas':'negras'}</b></p>`;
    R[col].forEach((l,i)=>{h+=`<div class="ln"><span>${esc(esName(l.name))}</span><button class="small" data-rp="learn" data-c="${col}" data-i="${i}">Aprender</button><button class="small" data-rp="test" data-c="${col}" data-i="${i}">Prueba</button><button class="small" data-rp="del" data-c="${col}" data-i="${i}" title="Quitar del repertorio">✕</button></div>`})}
  if(!R.w.length&&!R.b.length)h+='<p class="msg">Guarda aquí las aperturas que quieres jugar. Cuando cargues una partida, te avisaré si te saliste de ellas.</p>';
  return h+'</div>';
}
function repWire(P,d){
  P.querySelectorAll('[data-rp]').forEach(b=>b.onclick=()=>{const R=REP(),k=b.dataset.rp,col=b.dataset.c,i=+b.dataset.i;
    if(k==='save'){const myC=flipped?'b':'w';R[myC].push({name:d.named.name,line:openingLine(d).map(x=>x.u)});LS.set('repertorio',R);renderOpenings();return}
    if(k==='del'){R[col].splice(i,1);LS.set('repertorio',R);renderOpenings();return}
    const l=R[col][i];if(!l)return;
    if(!$('odrawer').classList.contains('pinned'))$('odrawer').classList.remove('open');
    startPractice({named:{name:l.name},line:l.line,color:col},k==='learn')});
}
function eloParams(e){let a=ELOP[0],b=ELOP[ELOP.length-1];
  for(let k=0;k<ELOP.length-1;k++)if(e>=ELOP[k][0]&&e<=ELOP[k+1][0]){a=ELOP[k];b=ELOP[k+1];break}
  const t=b[0]===a[0]?0:Math.min(1,Math.max(0,(e-a[0])/(b[0]-a[0]))),L=k=>a[k]+(b[k]-a[k])*t;
  const OM=[[100,.4],[400,.22],[800,.1],[1200,.04],[1600,.015],[2000,.004],[2400,0]];let om=0;for(let k=0;k<OM.length;k++){if(e<=OM[k][0]){om=k?OM[k-1][1]+(OM[k][1]-OM[k-1][1])*(e-OM[k-1][0])/(OM[k][0]-OM[k-1][0]):OM[0][1];break}}
  return {depth:Math.round(L(1)),T:L(2),blunder:L(3),miss:L(4),obvMiss:om,multi:e>=2400?4:e>=1600?6:8,ms:e>=2400?1500:e>=1600?900:500}}
// elige la jugada del rival según su Elo
async function eloPick(G,legal){
  const P=eloParams(G.elo),E=G.elo||800,pick=a=>a[Math.floor(Math.random()*a.length)];
  // apertura: como una persona, juega jugadas de teoría (las más populares) durante las primeras jugadas
  try{if(G.fen0===new Chess().fen()&&G.sans.length<14){let t=OT;const g=new Chess();for(const x of G.sans){const m=g.move(x);if(!m){t=null;break}t=t&&t.ch[m.from+m.to+(m.promotion||'')]}
    const pB=E>=2000?.95:E>=1400?.85:E>=1000?.7:E>=600?.5:.3;const ks=t?kids(t).slice(0,4):[];
    if(ks.length&&Math.random()<pB){const tot=ks.reduce((a,k)=>a+k[1].n,0);let r=Math.random()*tot;for(const [u,c] of ks){r-=c.n;if(r<=0)return u}return ks[0][0]}}}catch(e){}
  let x=null;try{const es_=await getEngines();x=await es_[es_.length>1?1:0].eval(G.fen,P.depth,Math.max(80,clkWait(G,P.ms,30)),P.T>0?P.multi:0)}catch(e){}
  if(!x)return null;
  const C=(x.cands||[]).filter(c=>c&&c.m&&c.sc);
  if(P.T<=0||C.length<2)return x.best&&x.best!=='(none)'?x.best:null;
  // pérdida de cada jugada: en % de ganar, pero también en material (si ya va perdiendo, el % casi no cambia y no queremos que regale la dama)
  const wv=c=>winPct(toCp(c.sc,true)),cv=c=>Math.max(-2000,Math.min(2000,toCp(c.sc,true))),lossOf=(a,c)=>Math.max(wv(a)-wv(c),(cv(a)-cv(c))/25),gap=lossOf(C[0],C[1]);
  const mv=u=>{try{return new Chess(G.fen).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})}catch(e){return null}};
  const m0=mv(C[0].m);
  // lo obvio (comer una pieza gratis, dar mate, salvar una pieza atacada) casi nunca se le pasa a nadie
  const obvious=gap>=15&&(C[0].sc.t==='mate'||(m0&&(m0.captured||m0.san.includes('#')))||gap>=30);
  if(obvious&&Math.random()>P.obvMiss)return C[0].m;
  // error humano: a veces elige una jugada razonable a primera vista pero mala (de las que el motor también miró)
  if(Math.random()<P.blunder){const bad=C.filter(c=>lossOf(C[0],c)>=12);if(bad.length)return pick(bad).m}
  // a veces no ve la mejor jugada (solo si no es obvia)
  let Cs=C;if(!obvious&&Math.random()<P.miss&&C.length>2)Cs=C.slice(1);
  const W=Cs.map(c=>Math.exp(-Math.max(0,lossOf(Cs[0],c)-styleBonus(G,c.m))/(P.T*(G.style==='cao'?2:1))));
  let r=Math.random()*W.reduce((a,b)=>a+b,0);for(let k=0;k<Cs.length;k++){r-=W[k];if(r<=0)return Cs[k].m}
  return Cs[0].m}
// durante la partida el cuadro no se vuelve a dibujar: solo cambia el texto (así no parpadea ni se reinicia)
function gameSay(t,btns){if(game){game.say=[t,btns];saveLive()}const tx=$('coach').querySelector('.tx.gm');
  if(tx&&game){tx.querySelector('.say p').innerHTML=t;tx.querySelector('.row').innerHTML=btns;const sy=tx.querySelector('.say');sy.scrollTop=sy.scrollHeight;return}
  $('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx gm"><div class="say"><p></p></div><div class="row">${btns}</div></div>`;
  $('coach').querySelector('.say p').innerHTML=t} // aparte: un recuadro (div) escrito dentro del <p> de golpe se saldría de él
function showPlaySetup(){
  if(game&&!game.lesson&&!game.over)saveLive();
  let lv=800;try{lv=+localStorage.getItem('elo')||800}catch(e){}
  const fen=hereFen(),here=fen!==new Chess().fen(),col=LS.get('gcol','w'),cur=LS.get('coach','peon');
  game=null;gs=null;prac=null;trySt=null;view={fen:new Chess().fen(),hl:null,marks:{},arrows:'',preview:true};flipped=col==='b';barNeutra();draw();
  const vk=velKey(),sty=LS.get('gstyle',''),fav=LS.get('gfav',''),vr=LS.get('gvar','');
  gameSay(`<span class="gsu${sty||fav||vr?' more':''}"><span class="gsu-h"><b class="gsu-t">Partida nueva con el entrenador</b>${window.abrirAmigos?'<button type="button" class="small" data-c="gamigo">Contra un amigo</button>':''}</span><span class="gsu-s">Después de cada jugada te digo si está bien o mal y por qué.</span>${nivelSetup()}
    <span class="gfg"><span class="gl">Rival</span><span class="gtw"><select id="glevel" aria-label="Nivel del rival">${ELOS.map(e=>`<option value="${e}"${e===lv?' selected':''}>${e>=3200?'Máximo (Stockfish)':'Elo '+e+' · '+eloName(e)}</option>`).join('')}</select></span>
    <span class="gl">Juegas con</span><span class="seg colpick"><input type="hidden" id="gcolor" value="${col}">${[['w','Blancas',`<img src="${PIECES.wK}" alt="">`],['r','Al azar','<span class="cq">?</span>'],['b','Negras',`<img src="${PIECES.bK}" alt="">`]].map(([v,n,ic])=>`<button type="button" class="cpb cp-${v}${col===v?' on':''}" data-col="${v}" title="${n}" aria-pressed="${col===v}">${ic}${n}</button>`).join('')}</span>
    <span class="gl">Tiempo</span>${tcSetup()}
    <span class="gl">Velocidad</span><span class="seg" id="gvseg" title="Cuánto espera el rival antes de jugar, para que leas el comentario"><input type="hidden" id="gvel" value="${vk}">${Object.keys(VEL).map(k=>`<button type="button" data-v="${k}" class="${k===vk?'on':''}" aria-pressed="${k===vk}" title="${VEL[k][0]?(VEL[k][0]/1000+' s').replace('.',','):'El rival espera a que pulses Seguir'}">${k==='manual'?'Yo pulso':VELC[k]}</button>`).join('')}</span>
    <span class="gl">Entrenador</span><span class="gtw"><select id="gcoach" aria-label="Entrenador">${Object.entries(COACHES).map(([k,c])=>`<option value="${k}"${k===cur?' selected':''}>${c.n}</option>`).join('')}</select>${sinpBtn('Sin parar en los errores')}</span>
    <span class="gl">Ayuda</span><span class="gtw">${pzBtn()}</span>
    <span class="gl gx">Estilo</span><span class="gtw gx">${optSel('gstyle',STY,sty).replace('<select','<select aria-label="Estilo del rival"')}</span>
    <span class="gl gx">Apertura</span><span class="gtw gx">${optSel('gfav',FAVS,fav).replace('<select','<select aria-label="Apertura favorita del rival"')}</span>
    <span class="gl gx">Modalidad</span><span class="gtw gx">${optSel('gvar',VARS,vr).replace('<select','<select aria-label="Modalidad"')}</span>
    <span class="gl gx">Consejo</span><span class="gtw gx"><select id="gacon" aria-label="Consejo de apertura"><option value="1"${acOn()?' selected':''}>Me aconseja una apertura</option><option value="0"${acOn()?'':' selected'}>Sin consejo de apertura</option></select></span></span></span>`,
    `<div class="gch">${liveSaved()?`<button class="pri big" data-c="gresume" title="Sigue la partida que dejaste a medias">${GI.play} Seguir mi partida (${esc(game0Txt(liveSaved().o))}, jugada ${Math.ceil(liveSaved().sans.length/2)})</button>`:''}<button class="pri big" data-c="gnew">${GI.play} Empezar partida</button>${here?'<button data-c="ghere" title="Seguir jugando desde la posición que tenías en el tablero">Desde la posición anterior</button>':''}<span class="sp"></span><button type="button" class="gh gmore">${sty||fav||vr?'Menos opciones':'Más opciones'}</button>${botHistBtn()}<button class="gh" data-c="pback">Cancelar</button></div>`);
  {const su=$('coach').querySelector('.gsu'),mb=$('coach').querySelector('.gmore');if(mb)mb.onclick=e=>{e.stopPropagation();const m=su.classList.toggle('more');mb.textContent=m?'Menos opciones':'Más opciones';if(m){const sy=su.closest('.say');if(sy)sy.scrollTo({top:sy.scrollHeight,behavior:'smooth'})}}}
  $('coach').querySelectorAll('#gvseg button').forEach(bt=>bt.onclick=e=>{e.stopPropagation();$('gvel').value=bt.dataset.v;LS.set('gvel',bt.dataset.v);
    $('coach').querySelectorAll('#gvseg button').forEach(x=>{x.classList.toggle('on',x===bt);x.setAttribute('aria-pressed',x===bt)})});
  {const ca=$('gacon');if(ca)ca.onchange=()=>LS.set('consejoAp',ca.value==='1')}
  const cs=$('gcoach');if(cs)cs.onchange=()=>{setCoach(cs.value);const a=$('coach').querySelector('.av');if(a)a.innerHTML=AV};
  $('coach').querySelectorAll('.cpb').forEach(bt=>bt.onclick=e=>{e.stopPropagation();const v=bt.dataset.col;$('gcolor').value=v;LS.set('gcol',v);
    $('coach').querySelectorAll('.cpb').forEach(x=>{x.classList.toggle('on',x===bt);x.setAttribute('aria-pressed',x===bt)});flipped=v==='b';draw()});
  view.here=here?fen:null;tcWire();
  syncGamePanel();$('top').innerHTML='<span>Rival</span><span></span>';$('bot').innerHTML='<span>Tú</span><span></span>';clkPaint();
}
function startGame(o){PRE=null;PREQ=[];PZN='';{const n=document.getElementById('livenote');if(n)n.remove()}
  prac=null;exStack=[];
  game={t0:Date.now(),opts:o,style:o.style||'',fav:o.fav||'',variant:o.variant||'',fen0:o.fen,fen:o.fen,color:o.color,level:o.level||8,elo:o.elo||0,lesson:o.lesson||null,retry:o.retry||null,sans:[],stack:[],ev:null,busy:false,hints:0,errs:0,cnt:{inac:0,mist:0,blun:0},clk:o.lesson||o.retry?null:clkNew(o.tc)};
  flipped=o.color==='b';
  trySt={fen:o.fen,best:'',sel:null,fails:0,game:true};
  view={fen:o.fen,hl:null,trying:true,marks:{},arrows:''};draw();
  const g=new Chess(o.fen);
  if(o.lesson){const L=g.turn()===o.color?refreshAid():'';gameSay(`<b>${esc(o.lesson.name)}</b><br>${o.lesson.intro}${L}`,gameBtns())}
  else if(o.retry)gameSay(retryIntro(o),gameBtns());
  else gameSay(`¡A jugar! Rival: ${game.elo?eloTxt(game.elo):'nivel '+LVN[game.level-1]}${styleTag(game)}. Juegas con ${o.color==='w'?'blancas':'negras'}.${g.turn()===o.color?' Te toca.':''}${game.clk?`<span class="line">Partida a <b>${tcTxt(o.tc)}</b>. El reloj arranca después de la primera jugada de cada uno y se detiene cuando te corrijo un error.</span>`:''}${acTurno(game)}`,gameBtns());acFlecha(game);
  if(!o.lesson&&!o.retry)play('start');
  if(g.turn()!==o.color)setTimeout(engineMove,600);else userTurn('');
}
function gameBtns(end){const G=game,L=G&&G.lesson;if(G&&G.online)return onBtns(G,end);
  if(end)return `<div class="gch"><button class="pri big" data-c="gagain">${GI.again} ${L?'Otra vez':'Volver a jugar'}</button>${!L&&G&&!G.retry?sugBtn('gsugb',G.elo):''}${G&&G.retry&&G.retry.back!=null?`<button class="big" data-c="rback">⟵ Volver a mi partida</button>`:G&&!L&&G.sans.length>1?`<button class="big" data-c="gana">${GI.search} Analizar juntos</button>`:''}${L?'<button class="big" data-c="lessons">Otros finales</button>':''}<span class="sp"></span>${L?'':botHistBtn()}<button class="gh" data-c="cpgn" title="Copia la partida en formato PGN">📋 PGN</button><button class="gh" data-c="pback">${GI.exit} Salir</button></div>`;
  return `<div class="gtiles">${L&&L.aid?`<button data-c="gaid" title="Dibuja sobre el tablero lo que hay que ver">${GI.eye}<span>${aidOn?'Ocultar ayuda':'Ver ayuda'}</span></button>`:''}<button data-c="ghint" title="Te marco la mejor jugada con una flecha${G&&!L?'. Si la usas, la partida no cuenta para tu Elo ni tus logros':''}">${GI.bulb}<span>Pista</span></button>${G&&!L?`<button data-c="gmate" title="¿Cómo le doy mate? Te explico el plan antes de decirte la jugada. Si hay un mate y te lo enseño, la partida no cuenta para tu Elo ni tus logros">${GI.crown}<span>Mate</span></button>${G.variant?'':`<button data-c="gplan" title="¿Y ahora qué hago? Te explico un plan para tu posición: tu ruptura, tu peor pieza, su punto débil… No te digo la jugada y no cuenta como pista">${GI.map}<span>Plan</span></button>`}`:''}<button data-c="gundo" title="Vuelve atrás tu última jugada para probar otra">${GI.rew}<span>Rebobinar</span></button>${G&&!L?velBtn():''}${G&&!L&&G.sans.length>=8?`<button data-c="gana" title="Termina aquí y analizamos juntos la partida">${GI.search}<span>Analizar</span></button>`:''}${G&&!L&&G.sans.length>=2?`<button class="warn" data-c="gresign" title="Rendirse">${GI.flag}<span>Rendirse</span></button>`:''}</div><div class="gfoot">${G&&!L?sinpBtn('Seguir sin parar en los errores'):'<span></span>'}<span style="display:flex;gap:6px"><button class="gh" data-c="cpgn" title="Copia la partida tal como va, en formato PGN">📋 PGN</button><button class="gh" data-c="pback" title="Salir de la partida">${GI.exit} Salir</button></span></div>`}
async function evalPos(fen,depth,ms){const es_=await getEngines();const x=await es_[0].eval(fen,depth,ms);const wtm=new Chess(fen).turn()==='w';
  return {cp:toCp(x.sc,wtm),sc:x.sc&&{t:x.sc.t,v:wtm?x.sc.v:-x.sc.v},best:x.best&&x.best!=='(none)'?x.best:null,pv:x.pv}}
function usaPista(G){if(G.hintFen!==G.fen){G.hints++;G.hintFen=G.fen}
  return G.lesson||G.retry||G.hints>1?'':'<span class="line">Como pediste ayuda, esta partida ya no cuenta para tu Elo ni tus logros.</span>'}
// 💡 Pista: flecha verde + por qué esa jugada es buena aquí (antes de que la juegues)
async function gameHint(){const G=game;if(!G||G.over||G.online)return;
  const fen=G.fen;let ev=G.evFen===fen?G.ev:null;
  if(!ev&&G.evFen===fen&&G.evP){try{ev=await G.evP}catch(e){}}
  if(game!==G||G.fen!==fen||!ev||!ev.best)return;
  const u=ev.best;view.arrows=arrow(u,'#5b9e3a');view.marks={[u.slice(0,2)]:'sel'};draw();
  const av=usaPista(G);
  if(G.lesson)return;
  const mv=new Chess(fen).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!mv)return;
  const pvA=String(ev.pv||'').split(' ').filter(Boolean),next=(pvA[0]===u?pvA.slice(1):[]).join(' ');
  const prev=G.lastR&&G.lastR.fen&&G.lastR.n===G.sans.length?(()=>{try{return new Chess(G.lastR.fen).move(G.lastR.san)}catch(e){return null}})():null;
  let why='';try{why=explainMove(fen,u,'me',G.color,next,prev,ev.cp)}catch(e){}
  if(!why){const t=moveIdea(fen,u).txt;why=t?t[0].toUpperCase()+t.slice(1)+'.':''}
  if(G.mtP&&G.mtP.fen===fen&&mtUci(G.mtP.ms[0])===u)why=mtTras(G.mtP);
  const base=(G.say&&G.say[0]||'').replace(/<div class="ghint">[\s\S]*?<\/div>/g,'');
  gameSay(`${base}<div class="ghint">💡 <b>Pista:</b> juega <b>${esc(es(mv.san))}</b> (la flecha verde).${why?` <b>¿Por qué?</b> ${why}`:''}${av}</div>`,gameBtns())} // APRS por posición: así también sirve si se llega con otro orden de jugadas
function acResp(n,fen){if(!ACP){ACP={};for(const k in APRS){const [a,b]=k.includes('|')?k.split('|'):['',k],g=new Chess();for(const x of b.split(' '))g.move(x);ACP[a+'|'+fkey(g.fen())]=APRS[k]}}
  const r=ACP[n+'|'+fkey(fen)]||ACP['|'+fkey(fen)];return r?{u:lvUci(fen,r[0]),san:r[0],por:r[1]}:null}
function acLinea(n){if(ACL[n])return ACL[n];const g=new Chess(),K=[fkey(g.fen())];for(const u of ltip(n)){g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});K.push(fkey(g.fen()))}return ACL[n]=K}
// aperturas que todavía pueden salir en esta partida, de más a menos aconsejable para ti
function acLista(G,H,key){const no=LS.get('apNo',{}),F=FAV(),k=H.length;let R=[];try{R=aprCalc().R}catch(e){}
  const ini=new Chess(),fv=G.fav&&ocFind((OPENINGS.find(o=>o[1].includes(FAVS[G.fav][1]))||[])[1]),FP=fv?fv[2].split(' '):null,out=[];
  // la apertura favorita del rival puede impedir la tuya (la Italiana no sale si él juega la Siciliana)
  const choca=P=>{if(!FP)return false;const j=P.findIndex((u,i)=>FP[i]!==u);return j>=0&&j<FP.length&&(j%2===0)!==(G.color==='w')};
  OCAT.forEach(([,c,L],i)=>{if(c!==G.color)return;const S=R[i]||{},tot=S.tot||0;
    L.forEach((n,ord)=>{const o=ocFind(n);if(!o||n in no||acLinea(n)[k]!==key||k>=ltip(n).length)return;
      const fav=F[n]===G.color,X=(S.X||[]).find(x=>x.n===n),jug=X?X.jug:0,niv=APCU[n][2];
      if(!fav&&jug<3&&niv===3)return; // las arriesgadas, solo si ya son tuyas
      if(choca(o[2].split(' ')))return;
      const cerca=X&&tot>=APR_MIN&&X.prev&&X.cerca>=3;
      out.push({n,p:(fav?8:0)+(tot>=APR_MIN&&jug>=3?2+6*jug/tot:0)+(cerca?2*X.pts:0)+(niv===1?2:niv===2?1:0)-ord*.02,
        por:fav?'la tienes en tus favoritas':tot>=APR_MIN&&jug>=3?`ya la jugaste en ${jug} de tus ${tot} partidas ${G.color==='w'?'con blancas':'contra 1.'+S.m0}`
          :cerca?`en ${X.cerca} de tus ${tot} partidas empezaste igual y solo cambia una jugada tuya`:niv===1?'es de las más fáciles de aprender':'encaja con lo que se ha jugado hasta ahora'})})});
  return out.sort((a,b)=>b.p-a.p)}
// el recuadro del consejo para tu turno ('' si no toca). Deja en G.acU la jugada aconsejada y en G.acF si lleva flecha
function acTurno(G){G.acU='';G.acF=false;
  if(!G||G.lesson||G.retry||G.online||G.over||G.busy||G.variant||!acOn()||G.fen0!==new Chess().fen()||G.sans.length>24)return '';
  const g=new Chess(),K=[fkey(g.fen())],H=[];for(const x of G.sans){const m=g.move(x);if(!m)return '';H.push(m.from+m.to+(m.promotion||''));K.push(fkey(g.fen()))}
  if(g.turn()!==G.color)return '';
  const A=G.ac=G.ac||{},k=H.length,key=K[k];if(A.st==='no')return '';
  if(A.st!=='si'){
    if(A.at!=null&&k>A.at){if(H[A.at]===A.u)A.st='si';else return ''} // jugó la aconsejada sin pulsar nada: la sigue. Si jugó otra, no insiste
    else{if(A.at==null&&k>2)return '';A.at=k;return acOferta(G,H,key)}}
  if(A.fin!=null&&k>A.fin)return '';A.fin=null;
  const nm=esc(tiAp(A.n)),L=ltip(A.n),KL=acLinea(A.n),j=KL.indexOf(key);
  if(A.n&&j>=0&&j<L.length){const P=apPasos(A.n)[j],mv=acMove(G.fen,L[j]);let w=P.por;
    if(!w){let x='';try{x=explainMove(G.fen,L[j],'me',G.color)}catch(e){}w=x||moveIdea(G.fen,L[j]).txt}
    const mias=x=>Math.floor((x+(G.color==='w'?1:0))/2);
    return acPaso(G,L[j],mv,w,`${nm}, paso ${Math.floor(j/2)+1} de ${mias(L.length)}`)}
  const cierra=t=>{A.fin=k;return `<div class="acon"><b class="acon-t">${nm}</b><p>${t}</p></div>`};
  let ult=-1;K.forEach((x,i)=>{if(KL.includes(x))ult=i}); // hasta dónde se siguió la línea
  if(ult>=0&&KL.indexOf(K[ult])===L.length)return cierra(`¡Completaste la apertura! Desde aquí juegas tú. ${esc(APID[A.n][2])}`);
  const last=G.sans[k-1],rv=`El rival jugó <b>${esc(es(last))}</b>`;
  const tras=A.rp===k-2,yo=tras?H[k-2]!==A.ru:(ult%2===0)===(G.color==='w'); // tras: el turno anterior ya fue una respuesta fuera de la línea; yo: te saliste tú
  const r=acResp(A.n,G.fen),libre='Desde aquí juegas tú: saca los caballos y alfiles que falten, enroca y no muevas dos veces la misma pieza sin motivo.';
  if(A.ad&&!r)return acEspera(G,nm);
  if(yo)return cierra(`Te saliste del consejo con <b>${esc(es(G.sans[tras?k-2:ult]))}</b>. No pasa nada, no era obligatoria. ${libre}`);
  if(r){A.rp=k;A.ru=r.u;A.ad=true;return acPaso(G,r.u,acMove(G.fen,r.u),r.por,tras?rv:`${rv} y se salió de la línea`)}
  A.ad=true;return acEspera(G,nm)} // el rival se salió: se sigue aconsejando, adaptado a la posición
// Cuando el rival se sale de la línea, el plan se adapta: tus jugadas que faltan, si aquí siguen siendo buenas
const AC_MARGEN=60; // centipeones que puede costar la jugada del plan frente a la mejor
function acPendientes(G,H){const yo=G.color==='w'?0:1,hechas=H.filter((u,i)=>i%2===yo);
  return ltip(G.ac.n).filter((u,i)=>i%2===yo&&!hechas.includes(u)&&lvLegal(G.fen,u))}
function lvLegal(fen,u){return !!new Chess(fen).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})}
function acEspera(G,nm){const fen=G.fen;setTimeout(()=>acAdapta(G,fen,nm),0);
  return `<div class="acon"><b class="acon-t">${nm}, adaptada</b><p>El rival cambió el orden. Estoy viendo cómo seguir…</p></div>`}
// lo que falta por desarrollar, en palabras: sin dictar una jugada exacta
function acFalta(fen,col){const g=new Chess(fen),f=col==='w'?'1':'8',F=[];
  for(const [sq,t,n] of [['b','n','el caballo de b'],['g','n','el caballo de g'],['c','b','el alfil de c'],['f','b','el alfil de f']]){const p=g.get(sq+f);if(p&&p.type===t&&p.color===col)F.push(`sacar ${n}${f}`)}
  const k=g.get('e'+f);if(k&&k.type==='k'&&k.color===col)F.push('poner el rey a salvo (enrocar)');
  return F}
async function acAdapta(G,fen,nm){const vale=()=>game===G&&G.fen===fen&&!G.busy&&!G.over&&G.ac&&G.ac.st!=='no';
  if(!vale())return;let u='';const falta=acFalta(fen,G.color);
  // aquí solo se aconsejan jugadas de tu plan: para la mejor jugada de cada posición está el botón Pista
  if(falta.length)try{const H=[],g=new Chess();for(const x of G.sans){const m=g.move(x);H.push(m.from+m.to+(m.promotion||''))}
    const P=acPendientes(G,H),s=G.color==='w'?1:-1;
    const base=G.evFen===fen&&G.evP?await G.evP:await evalPos(fen,12,600);
    for(const c of P.slice(0,4)){if(!vale())return;const h=new Chess(fen);h.move({from:c.slice(0,2),to:c.slice(2,4),promotion:c[4]||'q'});
      const e=h.game_over()?null:await evalPos(h.fen(),12,400);
      if(e&&s*(base.cp-e.cp)<=AC_MARGEN){u=c;break}}
  }catch(e){}
  const el=$('coach').querySelector('.acon');if(!vale()||!el)return;
  if(u){el.outerHTML=acPaso(G,u,acMove(fen,u),'sigue tu plan y aquí es segura',`${nm}, adaptada`);acFlecha(G)}
  else{const lista=falta.length>1?falta.slice(0,-1).join(', ')+' y '+falta[falta.length-1]:falta[0];
    if(!falta.length)G.ac.fin=G.sans.length;
    el.innerHTML=falta.length?`<b class="acon-t">${nm}, adaptada</b><p>Ahora no hay una jugada fija del plan. Te falta ${lista}. Elige tú, revisando que no dejes piezas sin defensa.</p>`
      :`<b class="acon-t">Apertura lista</b><p>Ya sacaste tus caballos y alfiles y tu rey se movió de su casilla. Desde aquí juegas tú; si quieres ayuda, usa <b>Pista</b>.</p>`}
  const p=$('coach').querySelector('.say p');if(G.say&&p)G.say[0]=p.innerHTML;saveLive()}
function acPaso(G,u,mv,w,tit){G.acU=u;G.acF=true;w=String(w||'').replace(/\.\s*$/,'');
  return `<div class="acon"><b class="acon-t">${tit}</b><p>Te aconsejo <b>${esc(es(mv.san))}</b>${w?`: ${w[0]==='<'?w:w[0].toLowerCase()+w.slice(1)}`:''}.</p><button type="button" class="small" data-c="acno">Dejar de seguirla</button></div>`}
function acOferta(G,H,key,pre){const A=G.ac,X=acLista(G,H,key);
  if(!X.length){const r=H.length===1&&acResp('',G.fen);A.st='no';if(!r)return '';
    return `<div class="acon"><b class="acon-t">Consejo de apertura</b><p>Contra <b>1.${esc(es(G.sans[0]))}</b> una buena respuesta es <b>${esc(es(r.san))}</b>: ${esc(r.por)}. Después saca tus piezas y enroca.</p></div>`}
  A.i=(A.i||0)%X.length;const o=X[A.i],C=APCU[o.n],u=ltip(o.n)[H.length],mv=acMove(G.fen,u);A.n=o.n;A.u=u;G.acU=u;
  // los botones van arriba: en pantallas bajas el cuadro solo enseña unas líneas y el resto se lee bajando
  return `<div class="acon">${pre?`<p>${pre}</p>`:''}<b class="acon-t">Te aconsejo: ${esc(tiAp(o.n))}</b>
    <span class="acb"><button type="button" class="small pri" data-c="acsi">Seguirla</button>${X.length>1?'<button type="button" class="small" data-c="acotra">Ver otra</button>':''}<button type="button" class="small" data-c="acno">No, gracias</button></span>
    <p><b class="acs">Úsala si</b> ${esc(C[0])}.</p><p><b class="acn">Mejor otra si</b> ${esc(C[1])}.</p><p><b>Empieza con ${esc(es(mv.san))}.</b> ${esc(APID[o.n][0])}</p><p>Te la propongo porque ${esc(o.por)}. Tú decides: seguirla no cuenta como pista.</p></div>`}
// deja a la vista el recuadro desde su título
function acVer(){const sy=$('coach').querySelector('.say'),e=sy&&sy.querySelector('.acon .acb');if(e)sy.scrollTop+=e.parentNode.getBoundingClientRect().top-sy.getBoundingClientRect().top-2}
// la flecha del paso que toca (sin redibujar, para no cortar la animación de la jugada del rival)
function acFlecha(G){acVer();if(game!==G||!G.acF||!G.acU||!view||!view.trying)return;view.arrows=arrow(G.acU,'#5b9e3a');$('arrows').innerHTML=view.arrows}
function acClic(c){const G=game,el=$('coach').querySelector('.acon');if(!G||!el||!G.ac||G.over)return;
  if(c==='acno'){G.ac.st='no';G.acU='';if(G.acF){G.acF=false;view.arrows='';$('arrows').innerHTML=''}el.remove()}
  else{if(c==='acsi')G.ac.st='si';else G.ac.i=(G.ac.i||0)+1;
    const h=acTurno(G);if(h)el.outerHTML=h;else el.remove();acFlecha(G)}
  const p=$('coach').querySelector('.say p');if(G.say&&p)G.say[0]=p.innerHTML;saveLive()}

// evalúa la posición en tu turno (sirve para comentar tu siguiente jugada y para la pista)
async function userTurn(pre){if(game&&game.online)return;
  const fen=game.fen,G=game;if(gameOver())return;
  G.ev=null;G.evFen=fen;G.evP=evalPos(fen,14,1000).catch(()=>null);G.ev=await G.evP;
  if(game!==G||G.fen!==fen)return;
  barSave(G,G.ev);
  if(pre!=null&&pre!=='')gameSay(pre,gameBtns());
}