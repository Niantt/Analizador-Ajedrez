function anKey(d,F,H){return 'an2:'+d+':'+F.join('|').length+':'+H.map(m=>m.from+m.to).join('')}
function gameFH(pgn){try{const g=new Chess();if(!g.load_pgn(pgn.replace(/\{[^}]*\}/g,'').replace(/\r/g,'').trim(),{sloppy:true}))return null;
  const h=g.header(),H=g.history({verbose:true}),r=new Chess(h.FEN||undefined),F=[r.fen()];for(const m of H){r.move(m.san,{sloppy:true});F.push(r.fen())}return {h,H,F}}catch(e){return null}}
function autoDepth(){return +$('depth').value||16}
function autoCached(pgn){const x=gameFH(pgn);if(!x)return false;try{const p=JSON.parse(localStorage.getItem(anKey(autoDepth(),x.F,x.H)));return !!(p&&p.length===x.F.length)}catch(e){return false}}
function autoMine(g){const N=myNamesAll();return N.has(g.white.username.toLowerCase())||N.has(g.black.username.toLowerCase())}
function autoState(url){if(!AUTO)return null;
  if(AUTO.cur&&AUTO.cur.url===url)return ['aw',`⏳ Analizándola sola… ${AUTO.pct}%`,'Stockfish la está analizando en segundo plano; te aviso cuando esté lista'];
  if(AUTO.q.some(g=>g.url===url))return ['aw','⏳ En cola para analizar','Se analizará sola en un momento'];
  if(LS.get('autoListas',{})[url])return ['ar','✨ Lista para revisar','Ya está analizada: ábrela y la revisión sale al instante'];
  return null}
// partidas nuevas tuyas (de los últimos 3 días) que todavía no están analizadas
function autoQueue(){if(!autoOn()||!games.length||!myNamesAll().size)return;const E=LS.get('estadoP',{}),now=Date.now()/1000,L=LS.get('autoListas',{});
  for(const g of games){if(!newUrls.has(g.url)||E[g.url]==='a'||L[g.url]||!autoMine(g)||now-(g.end_time||0)>3*86400)continue;
    if(AUTO.q.some(x=>x.url===g.url)||(AUTO.cur&&AUTO.cur.url===g.url))continue;
    if(autoCached(g.pgn)){L[g.url]=Date.now();LS.set('autoListas',L);continue}
    AUTO.q.push(g)}
  AUTO.q=AUTO.q.slice(0,5);markGames();autoRun()}
// espera mientras el motor se usa para otra cosa (tu análisis, jugar contra el bot, explorar)
async function autoWait(){while($('analyze').disabled||(game&&!game.over)||(typeof trySt!=='undefined'&&trySt&&trySt.explore))await autoSleep(1500)}
async function autoRun(){if(AUTO.busy)return;AUTO.busy=true;
  try{while(AUTO.q.length&&autoOn()){const g=AUTO.q.shift();
    const x=gameFH(g.pgn);if(!x||x.H.length<2)continue;
    AUTO.cur=g;AUTO.pct=0;markGames();
    const d=autoDepth(),ms={12:500,16:1500,20:4000}[d]||1500,key=anKey(d,x.F,x.H);
    let ok=false;try{const p=JSON.parse(localStorage.getItem(key));ok=p&&p.length===x.F.length}catch(e){}
    if(!ok){await autoWait();const es_=await getEngines(),F=x.F,pos=new Array(F.length);let next=0,done=0;
      const work=async e=>{while(next<F.length){await autoWait();const i=next++;
        const c=new Chess(F[i]),wtm=c.turn()==='w';let r;
        if(c.in_checkmate())r={cp:wtm?-10000:10000,sc:{t:'mate',v:0},best:null};
        else if(c.game_over())r={cp:0,sc:null,best:null};
        else{const y=await e.eval(F[i],d,ms);r={cp:toCp(y.sc,wtm),sc:y.sc&&{t:y.sc.t,v:wtm?y.sc.v:-y.sc.v},best:y.best,pv:y.pv,cp2:y.sc2?toCp(y.sc2,wtm):null}}
        pos[i]=r;done++;const p=Math.floor(done*20/F.length)*5;if(p!==AUTO.pct){AUTO.pct=p;markGames()}}};
      await Promise.all(es_.map(work));
      try{localStorage.setItem(key,JSON.stringify(pos))}catch(e){}}
    const L=LS.get('autoListas',{});L[g.url]=Date.now();for(const k of Object.keys(L))if(Date.now()-L[k]>30*86400000)delete L[k];LS.set('autoListas',L);
    AUTO.cur=null;markGames();autoReady(g)}}
  catch(e){}finally{AUTO.busy=false;AUTO.cur=null;try{markGames()}catch(e){}}}
function autoWho(g){const b=gSide(g,searched)==='b',op=b?g.white:g.black,me=b?g.black:g.white;
  const res=me.result==='win'?'ganada':['agreed','repetition','stalemate','insufficient','50move','timevsinsufficient'].includes(me.result)?'tablas':'perdida';return {op:op.username,res}}
// aviso: tarjeta abajo a la derecha (y notificación del sistema si la página está en segundo plano y lo activaste)
function autoReady(g){if(CURPGN&&g.pgn===CURPGN&&an)return;const w=autoWho(g);
  let n=$('autoready');if(!n){n=document.createElement('div');n.id='autoready';document.body.append(n)}
  n.innerHTML=`<span>✨ <b>Tu partida está lista.</b> Contra ${esc(w.op)} (${w.res}), ya analizada.</span><button type="button" class="small" data-ar="ver">Revisarla</button><button type="button" class="small" data-ar="x" title="Cerrar">✕</button>`;
  n.onclick=e=>{const b=e.target.closest('[data-ar]');if(!b)return;n.remove();if(b.dataset.ar==='ver')autoOpen(g)};
  try{play('logro')}catch(e){}tiAviso('Tu partida contra '+w.op+' está lista','lista');
  if(document.visibilityState!=='visible'&&LS.get('autoAviso',false)&&typeof Notification!=='undefined'&&Notification.permission==='granted'){
    const t='Tu partida está lista',o={body:`Contra ${w.op} (${w.res}). Ábrela para ver la revisión.`,icon:'icono-192.png',tag:'partida-lista'};
    try{const x=new Notification(t,o);x.onclick=()=>{window.focus();x.close();const c=$('autoready');if(c)c.remove();autoOpen(g)}}
    catch(e){try{navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>r.showNotification(t,o))}catch(e2){}}}}
function autoOpen(g){const i=games.findIndex(x=>x.url===g.url);const b=i>=0&&$('games').querySelector(`button[data-g="${i}"]`);
  if(b)return window.uxPick?window.uxPick(String(i)):b.click();flipped=gSide(g,searched)==='b';if(load(g.pgn))autoOpened(g)}
// al abrir una partida que ya tiene sus evaluaciones guardadas, se muestra la revisión sin pulsar nada
function autoOpened(g){const c=$('autoready');if(c&&g)c.remove();if(!hist.length||game)return;
  try{if(JSON.parse(localStorage.getItem(anKey(+$('depth').value,fens,hist)))?.length===fens.length)setTimeout(()=>{if(!an&&!$('analyze').disabled)$('analyze').click()},0)}catch(e){}}


// diseño E: mueve los paneles existentes (mismos id) a un solo panel derecho, como Chess.com
function buildE(){if($('rtabs'))return;const side=$('side'),mc=$('movc');
  const tabs=document.createElement('div');tabs.className='rtabs';tabs.id='rtabs';tabs.setAttribute('role','tablist');
  tabs.innerHTML='<button type="button" class="act" data-rt="">♟ Jugadas</button><button type="button" data-rt="tabR">📊 Resumen</button><button type="button" data-rt="tabI">ℹ Información</button>';
  side.prepend(tabs);
  mc.insertAdjacentHTML('beforeend','<div id="rinfo"></div>');
  const wr=document.createElement('div');wr.id='rctl';mc.after(wr);const big=document.createElement('div');big.id='rbig';wr.append(big);big.append($('analyze'));wr.append($('ctl'));
  const nav=document.querySelector('main>section:first-child .nav');if(nav)side.append(nav);
  tabs.insertAdjacentHTML('beforeend','<button type="button" class="rbigc" title="Agrandar el cuadro del entrenador (las jugadas quedan en una franja pequeña abajo del panel)">⤢ Ampliar</button>');
  tabs.querySelector('.rbigc').onclick=()=>bigCoach(!document.body.classList.contains('coachBig'));
  if(LS.get('coachBig',false))bigCoach(true);
  tabs.addEventListener('click',e=>{const b=e.target.closest('[data-rt]');if(!b)return;tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('act',x===b));
    mc.classList.remove('tabR','tabI');if(b.dataset.rt)mc.classList.add(b.dataset.rt);side.classList.toggle('tabX',!!b.dataset.rt);if(b.dataset.rt==='tabI')infoE()});
}
function bigCoach(on){const mc=$('movc'),side=$('side');document.body.classList.toggle('coachBig',on);LS.set('coachBig',on);
  if(on)side.append(mc);else $('rctl').before(mc);
  const b=document.querySelector('#rtabs .rbigc');if(b)b.textContent=on?'⤡ Reducir':'⤢ Ampliar';
  setTimeout(()=>{const o=document.querySelector('#moves button.on');if(o)o.scrollIntoView({block:'nearest'});try{draw()}catch(e){}},50)}
function openE(){document.body.classList.toggle('fl',!!flipped);const o=$('ropen');if(!o)return;let t='';
  const ab=!MQE.matches,k=$('coach');if((ab?o.nextElementSibling:o.previousElementSibling)!==k)k[ab?'before':'after'](o);
  try{const S=OSRC();if(S.live)t=S.odd?'':openingSidesHtml(S)||'<div class="opq"><div>📖 Aquí verás qué apertura juega cada uno</div><div>&nbsp;</div></div>';else if(S.h.length&&detectOpening(S).named)t=openingSidesHtml(S)}catch(e){}
  if(o._t!==t){o._t=t;o.innerHTML=t}}
function infoE(){const m=meta||{},row=(k,v)=>v?`<tr><td>${k}</td><td>${esc(String(v))}</td></tr>`:'';let ap='';try{const d=detectOpening(),n=d.named&&d.named.name;ap=n?esName(n):''}catch(e){}
  const aq=(()=>{try{return ap?openingSides():[]}catch(e){return []}})();
  $('rinfo').innerHTML=hist.length?`<table>${row('Blancas',(m.White||'?')+(m.WhiteElo?' ('+m.WhiteElo+')':''))}${row('Negras',(m.Black||'?')+(m.BlackElo?' ('+m.BlackElo+')':''))}${row('Resultado',m.Result&&m.Result!=='*'?m.Result:'')}${row('Terminación',m.Termination)}${row('Jugada el',gameWhen(m))}${TIME?row('Tiempo usado',(()=>{const t=[0,0];TIME.spent.forEach((x,i)=>{if(x!=null)t[i%2]+=x});return `Blancas ${fmtS(t[0])} · Negras ${fmtS(t[1])}`})()):''}${row('Ritmo',m.TimeControl)}${row('Apertura',ap)}${row('Apertura de las blancas',aq[0]&&aq[0].t)}${row('Apertura de las negras',aq[1]&&aq[1].t)}${row('Jugadas',Math.ceil(hist.length/2))}${row('Sitio',m.Site)}</table>`:'<p class="msg">Carga una partida para ver su información.</p>'}
// el panel tipo Chess.com solo va en ventanas anchas: al achicar o agrandar la ventana, cada pieza vuelve a su lugar
function anchoE(k){const on=k==='E'&&MQE.matches,nav=document.querySelector('main .nav'),side=$('side'),mc=$('movc');
  if(on&&!$('rtabs'))buildE();
  else if($('rtabs')){mc.classList.remove('tabR','tabI');side.classList.remove('tabX');
    document.querySelectorAll('#rtabs [data-rt],#movc .vtabs button').forEach(b=>b.classList.toggle('act',!(b.dataset.rt||+b.dataset.vt)));
    if(on){side.append(mc,$('rctl'),nav);if(document.body.classList.contains('coachBig'))side.append(mc)}
    else{$('coach').after($('rctl'));side.append(mc);$('themes').before(nav)}}
  document.body.classList.toggle('lay-E',on)}
function setPanel(k){if(!PEST.some(p=>p[0]===k))k='E';const was=LS.get('panelV2','E');LS.set('panelV2',k);if((was==='E')!==(k==='E')&&document.body.dataset.lay){location.reload();return}
  document.body.dataset.lay='1';anchoE(k);PEST.forEach(p=>document.body.classList.toggle('pl-'+p[0],p[0]===k||(k==='E'&&p[0]==='A')));
  setTimeout(()=>{const on=document.querySelector('#moves button.on');if(on)on.scrollIntoView({block:'nearest'})},0)}
async function zip(str,inflate){const CS=inflate?window.DecompressionStream:window.CompressionStream;
  const data=inflate?str:new TextEncoder().encode(str);if(!CS)return null;
  const s=new Blob([data]).stream().pipeThrough(new CS('deflate-raw'));const u=new Uint8Array(await new Response(s).arrayBuffer());return inflate?new TextDecoder().decode(u):u}
// nombre de quien comparte (su perfil, si la partida es suya)
function shFrom(){try{if(isMyGame()){const n=((myWhite()?meta.White:meta.Black)||'').trim();if(n&&n.toLowerCase()!=='yo')return n;const p=(localStorage.getItem('miPerfil')||'').replace(/^"|"$/g,'').replace(/^li:/,'').trim();return p.toLowerCase()!=='yo'?p:''}}catch(e){}return ''}
// jugada clave: el error que más cambió la partida; si no hay, la última jugada
function shKey(){const k=keyMoments();return k.length?k[0].i+1:hist.length}
// PGN para compartir (sin nombres si así se elige)
function shPgn(names){let p=CURPGN||'';if(names)return p;
  return p.replace(/^\[(White|Black)\s+"[^"]*"\]/gm,(m,s)=>`[${s} "${s==='White'?'Blancas':'Negras'}"]`).replace(/^\[(Link|Site|GameId|WhiteUrl|BlackUrl)\s+"[^"]*"\]\r?\n?/gm,'')}
async function shLink(start,names){
  const P=an.pos.map(p=>p?[p.cp,p.sc?(p.sc.t==='mate'?'m':'c'):0,p.sc?p.sc.v:0,p.best||0,p.pv?p.pv.split(' ').slice(0,10).join(' '):0,p.cp2==null?0:p.cp2,p.cp2==null?0:1]:0);
  const o={v:1,g:shPgn(names),d:an.depth||+$('depth').value||16,p:P,i:start,f:names?shFrom():'',s:(()=>{try{return isMyGame()?(myWhite()?'w':'b'):(flipped?'b':'w')}catch(e){return ''}})()};
  const js=JSON.stringify(o);let z=null;try{z=await zip(js)}catch(e){}
  const largo=z?'#p='+b64u(z):'#pj='+b64u(new TextEncoder().encode(js));
  // link corto: se guarda en el servidor; si falla, se usa el largo
  try{const r=await fetch(SHURL()+'api/s',{method:'POST',body:largo,signal:AbortSignal.timeout(6000)});
    if(r.ok){const id=(await r.text()).trim();if(/^[a-f0-9]{10}$/.test(id))return SHURL()+'?s='+id}}catch(e){}
  return SHURL()+largo}
// ¿dónde quedó cada pieza? (para dibujar el tablero en la imagen)
function shBoard(fen){const rows=fen.split(' ')[0].split('/'),b=[];for(const r of rows){const row=[];for(const c of r){if(/\d/.test(c))for(let k=0;k<+c;k++)row.push(null);else row.push((c===c.toUpperCase()?'w':'b')+c.toUpperCase())}b.push(row)}return b}
function shColor(cls,prop){const e=document.createElement('span');e.className=cls;e.style.cssText='position:absolute;visibility:hidden';document.body.append(e);const v=getComputedStyle(e)[prop];e.remove();return v}
function rr(x,c,X,Y,W,H,R){c.beginPath();c.moveTo(X+R,Y);c.arcTo(X+W,Y,X+W,Y+H,R);c.arcTo(X+W,Y+H,X,Y+H,R);c.arcTo(X,Y+H,X,Y,R);c.arcTo(X,Y,X+W,Y,R);c.closePath()}
// imagen 1080x1350 lista para WhatsApp o Instagram
async function shCard(at,names){const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  const g=c.createLinearGradient(0,0,W*.6,H);g.addColorStop(0,'#1f2629');g.addColorStop(1,'#0f1314');c.fillStyle=g;c.fillRect(0,0,W,H);
  const GOLD='#e8c766',F='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',SER='Georgia,"Times New Roman",serif';
  // cabecera
  const lg=await shImg('data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#0b0b0c"/><path d="M24 70V32l13 20 13-26 13 26 13-20v38z" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><g fill="#fff"><circle cx="24" cy="27" r="5"/><circle cx="50" cy="20" r="5"/><circle cx="76" cy="27" r="5"/></g><path d="M22 80h56" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>'));
  if(lg)c.drawImage(lg,54,44,58,58);c.fillStyle=GOLD;c.font=`700 42px ${SER}`;c.textBaseline='middle';c.fillText('Jaque y Mate',128,75);
  const d=(meta.UTCDate||meta.Date||'').replace(/\./g,'-');let sub='';if(/^\d{4}-\d\d-\d\d$/.test(d)){const [y,m,dd]=d.split('-');sub=`${+dd} ${'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ')[+m-1]} ${y}`}
  c.fillStyle='#9aa3a6';c.font=`500 28px ${F}`;c.textAlign='right';c.fillText(sub,W-54,75);c.textAlign='left';
  // jugadores y resultado
  const nW=names?(meta.White||'Blancas'):'Blancas',nB=names?(meta.Black||'Negras'):'Negras',res=meta.Result&&meta.Result!=='*'?meta.Result.replace('1/2-1/2','½-½'):'';
  c.font=`700 36px ${F}`;const rw=res?c.measureText(res).width+36:0,cy=150,mid=W/2;
  const fit=(t,max)=>{let s=t;while(s.length>3&&c.measureText(s).width>max)s=s.slice(0,-2);return s===t?t:s+'…'};
  c.fillStyle='#fff';c.beginPath();c.arc(68,cy,13,0,7);c.fill();c.fillStyle='#eee';c.fillText(fit(nW,mid-rw/2-110),92,cy);
  c.textAlign='right';c.fillStyle='#111';c.beginPath();c.arc(W-68,cy,13,0,7);c.fill();c.strokeStyle='#888';c.lineWidth=2;c.stroke();c.fillStyle='#eee';c.fillText(fit(nB,mid-rw/2-110),W-92,cy);c.textAlign='left';
  if(res){c.fillStyle=GOLD;rr(0,c,mid-rw/2,cy-30,rw,60,12);c.fill();c.fillStyle='#111';c.textAlign='center';c.fillText(res,mid,cy+2);c.textAlign='left'}
  // tablero en la posición elegida
  const BS=852,BX=(W-BS)/2,BY=200,S=BS/8,fl=isMyGame()?!myWhite():false;
  let lt='#ccd0c4',dk='#5f7a6a';try{const v=getComputedStyle($('board'));lt=v.getPropertyValue('--lt').trim()||lt;dk=v.getPropertyValue('--dk').trim()||dk}catch(e){}
  // con un tablero realista se dibuja su foto (abierto como archivo suelto no: el navegador no dejaría guardar la imagen)
  const bk=document.body.classList.contains('b3d')||location.protocol==='file:'?'':boardImg(LSk.get('tabColor','tema')),bim=bk?await shImg(bk):null;
  const mv=at>0?hist[at-1]:null,m=at>0&&an.moves[at-1]?an.moves[at-1]:null;
  const XY=sq=>{let x='abcdefgh'.indexOf(sq[0]),y=8-+sq[1];if(fl){x=7-x;y=7-y}return [BX+x*S,BY+y*S]};
  c.save();rr(0,c,BX,BY,BS,BS,14);c.clip();
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){c.fillStyle=(r+f)%2?dk:lt;c.fillRect(BX+f*S,BY+r*S,S+.5,S+.5)}
  if(bim)c.drawImage(bim,BX,BY,BS,BS);
  if(mv)for(const sq of [mv.from,mv.to]){const [x,y]=XY(sq);c.fillStyle='rgba(255,221,64,.45)';c.fillRect(x,y,S,S)}
  const B=shBoard(fens[at]);const imgs={};for(const k in PIECES)imgs[k]=await shImg(PIECES[k]);
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=B[r][f];if(!p||!imgs[p])continue;const sq='abcdefgh'[f]+(8-r);const [x,y]=XY(sq);c.drawImage(imgs[p],x+S*.04,y+S*.04,S*.92,S*.92)}
  // flecha azul: lo que era mejor
  if(m&&['inac','mist','blun'].includes(m.cat)&&m.best){const [x1,y1]=XY(m.best.slice(0,2)),[x2,y2]=XY(m.best.slice(2,4));const ax=x1+S/2,ay=y1+S/2,bx=x2+S/2,by=y2+S/2,L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L,hx=bx-ux*S*.42,hy=by-uy*S*.42;
    c.globalAlpha=.85;for(const [col,w] of [['#000',S*.24],['#4f8fd6',S*.16]]){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(ax,ay);c.lineTo(hx,hy);c.stroke();
      c.fillStyle=col;const e=col==='#000'?S*.05:0;c.beginPath();c.moveTo(bx+ux*e,by+uy*e);c.lineTo(hx-uy*(S*.3+e),hy+ux*(S*.3+e));c.lineTo(hx+uy*(S*.3+e),hy-ux*(S*.3+e));c.closePath();c.fill()}c.globalAlpha=1}
  c.restore();
  // insignia de la jugada sobre su casilla
  if(m){const k=dcat(m),C=CATS[k];if(C){const [x,y]=XY(mv.to);const bg=shColor('tag '+C[2],'backgroundColor')||'#888';const cx2=Math.min(x+S*.86,BX+BS-24),cy2=Math.max(y+S*.14,BY+24);
    c.fillStyle=bg;c.beginPath();c.arc(cx2,cy2,24,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.fillStyle='#fff';c.font=`800 ${C[0].length>1?22:26}px ${F}`;c.textAlign='center';c.fillText(C[0],cx2,cy2+1);c.textAlign='left'}}
  // etiqueta de la jugada
  if(m&&mv){const C=CATS[dcat(m)]||['','',''],n=Math.ceil(at/2)+(mv.color==='w'?'. ':'... ');const better=['inac','mist','blun'].includes(m.cat)&&m.bestSan?` · mejor ${es(m.bestSan)}`:'';
    const t1=(at===shKey()&&keyMoments().length?'Jugada clave: ':''),t2=n+es(mv.san)+' '+C[0],t3=better;
    c.font=`600 30px ${F}`;const w1=c.measureText(t1).width;c.font=`800 30px ${F}`;const w2=c.measureText(t2).width;c.font=`500 30px ${F}`;const w3=c.measureText(t3).width;
    const tw=w1+w2+w3+36,tx=BX+16,ty=BY+BS-70;c.fillStyle='rgba(0,0,0,.78)';rr(0,c,tx,ty,tw,54,12);c.fill();c.textBaseline='middle';
    c.fillStyle='#fff';c.font=`600 30px ${F}`;c.fillText(t1,tx+18,ty+28);c.fillStyle=['inac','mist','blun'].includes(m.cat)?'#ff7a6b':'#9be27a';c.font=`800 30px ${F}`;c.fillText(t2,tx+18+w1,ty+28);c.fillStyle='#ddd';c.font=`500 30px ${F}`;c.fillText(t3,tx+18+w1+w2,ty+28)}
  // precisión de los dos
  const AX=54,Y2=BY+BS+24,bw=(W-108-18)/2,mw=isMyGame()?myWhite():null;
  [[true,nW],[false,nB]].forEach(([w,n],j)=>{const x=AX+j*(bw+18),a=sideAcc(w),e=gameElo(w);c.fillStyle='rgba(255,255,255,.06)';rr(0,c,x,Y2,bw,108,14);c.fill();
    if(mw===w){c.strokeStyle=GOLD;c.lineWidth=4;rr(0,c,x+2,Y2+2,bw-4,104,13);c.stroke()}
    c.textAlign='center';c.fillStyle='#fff';c.font=`700 48px ${SER}`;c.fillText(a==null?'–':a.toFixed(1),x+bw/2,Y2+40);
    c.fillStyle='#aab';c.font=`500 24px ${F}`;c.fillText(fit('Precisión de '+n,bw-120)+(e?` · ~${e}`:''),x+bw/2,Y2+84);c.textAlign='left'});
  // insignias de toda la partida
  const ks=Object.keys(CATS).filter(k=>an.moves.some(x=>dcat(x)===k)&&k!=='brill'||k==='brill'&&an.moves.some(x=>dcat(x)==='brill'));
  const side=mw==null?null:mw;const cnt=k=>an.moves.filter(x=>dcat(x)===k&&(side==null||x.white===side)).length;
  const items=ks.map(k=>[k,cnt(k)]).filter(x=>x[1]>0);c.font=`700 28px ${F}`;let tot=0;for(const [k,n] of items)tot+=52+c.measureText(String(n)).width+26;tot-=26;
  let x=W/2-tot/2;const Y3=Y2+150;for(const [k,n] of items){const C=CATS[k];c.fillStyle=shColor('tag '+C[2],'backgroundColor')||'#888';c.beginPath();c.arc(x+20,Y3,20,0,7);c.fill();
    c.fillStyle='#fff';c.font=`800 ${C[0].length>1?17:20}px ${F}`;c.textAlign='center';c.fillText(C[0],x+20,Y3+1);c.textAlign='left';c.font=`700 28px ${F}`;c.fillStyle='#ddd';c.fillText(String(n),x+48,Y3+1);x+=52+c.measureText(String(n)).width+26}
  c.fillStyle='#8fcf9a';c.font=`500 28px ${F}`;c.textAlign='center';c.fillText('▶ Mira el análisis completo en '+SHURL().replace(/^https?:\/\//,'').replace(/\/$/,''),W/2,H-50);c.textAlign='left';
  return cv}
function shStartIdx(){return SHSTATE.start==='ini'?0:SHSTATE.start==='here'?idx:shKey()}
function shPicIdx(){const i=shStartIdx();return i>0?i:shKey()}
async function shRefresh(){const o=$('shov');if(!o||!an)return;const st=shStartIdx();
  const url=await shLink(st,SHSTATE.names);SHSTATE.url=url;const inp=o.querySelector('.shl input');if(inp)inp.value=url;
  const cv=await shCard(shPicIdx(),SHSTATE.names);SHSTATE.cv=cv;const im=o.querySelector('.shpv');try{im.src=cv.toDataURL('image/png')}catch(e){im.alt='No pude crear la imagen'}
  SHSTATE.blob=await shBlob(cv);o.querySelectorAll('[data-sx="more"],[data-sx="ig"]').forEach(b=>{if(b.dataset.sx==='ig')b.hidden=!shCanFiles()})}
function shText(){const nW=SHSTATE.names?(meta.White||'Blancas'):'Blancas',nB=SHSTATE.names?(meta.Black||'Negras'):'Negras';const r=meta.Result&&meta.Result!=='*'?` (${meta.Result.replace('1/2-1/2','½-½')})`:'';
  return `♟ ${nW} vs ${nB}${r}, analizada jugada por jugada en Jaque y Mate:`}
function shCanFiles(){try{return !!(SHSTATE.blob&&navigator.canShare&&navigator.canShare({files:[new File([SHSTATE.blob],'partida.png',{type:'image/png'})]}))}catch(e){return false}}
async function shCopy(t,ok){try{await navigator.clipboard.writeText(t);toast(ok)}catch(e){const i=document.createElement('textarea');i.value=t;document.body.append(i);i.select();try{document.execCommand('copy');toast(ok)}catch(e2){toast('No pude copiar: selecciona el texto y cópialo')}i.remove()}}
function shSave(){if(!SHSTATE.cv)return;const a=document.createElement('a');a.download='partida-jaque-y-mate.png';try{a.href=SHSTATE.cv.toDataURL('image/png')}catch(e){toast('No pude crear la imagen');return}document.body.append(a);a.click();a.remove();toast('🖼 Imagen guardada')}
function shareOpen(){if(!an||!hist.length){toast('Primero analiza una partida');return}let o=$('shov');if(o)o.remove();
  const here=idx>0&&hist[idx-1]?`${Math.ceil(idx/2)}${hist[idx-1].color==='w'?'.':'...'} ${es(hist[idx-1].san)}`:'';if(SHSTATE.start==='here'&&!here)SHSTATE.start='key';
  o=document.createElement('div');o.id='shov';o.setAttribute('role','dialog');o.setAttribute('aria-label','Compartir partida');
  const ph=matchMedia('(max-width:760px)').matches;
  o.innerHTML=`<div id="shm" class="${ph?'sheet':''}">${ph?'<div class="grab"></div>':''}<div class="shpvw"><img class="shpv" alt="Imagen de la partida"></div><div class="shr">
  <button type="button" class="shx" data-sx="x" aria-label="Cerrar">✕</button>
  <h2>${SHICO} Compartir partida</h2><p class="mu">Quien abra el link ve la partida ya analizada, con las etiquetas y explicaciones. No necesita instalar nada ni tener cuenta.</p>
  <div class="lbl">Que el link abra en</div>
  <div class="shs" role="radiogroup"><button type="button" data-st="ini">Desde el inicio de la partida</button><button type="button" data-st="key">⭐ ${keyMoments().length?'En la jugada clave':'En el final'}</button>${here?`<button type="button" data-st="here">En esta jugada (${here})</button>`:''}</div>
  <div class="lbl">Link de la partida</div>
  <div class="shl"><input readonly aria-label="Link de la partida" value="Creando el link…"><button type="button" data-sx="copy">Copiar</button></div>
  <div class="shg">
   <button type="button" data-sx="wa"><i style="background:#25d366">✆</i>WhatsApp</button><button type="button" data-sx="tg"><i style="background:#2aa3e0">✈</i>Telegram</button>${ph?'<button type="button" data-sx="ig" hidden><i style="background:#c13584">◎</i>Instagram</button>':''}
   <button type="button" data-sx="copy"><i class="ta">🔗</i>Copiar link</button><button type="button" data-sx="save"><i class="ta">⬇</i>Guardar imagen</button>${ph?'':'<button type="button" data-sx="pgn"><i class="ta">♟</i>Copiar PGN</button>'}
   ${navigator.share?'<button type="button" data-sx="more"><i style="background:#666">⋯</i>Más apps</button>':''}</div>
  <label class="shn"><input type="checkbox" ${SHSTATE.names?'checked':''}> Mostrar los nombres de los jugadores</label></div></div>`;
  document.body.append(o);
  const mark=()=>o.querySelectorAll('[data-st]').forEach(b=>{const on=b.dataset.st===SHSTATE.start;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});mark();
  o.addEventListener('click',async e=>{if(e.target===o){o.remove();return}
    const s=e.target.closest('[data-st]');if(s){SHSTATE.start=s.dataset.st;mark();shRefresh();return}
    const b=e.target.closest('[data-sx]');if(!b)return;const k=b.dataset.sx,url=SHSTATE.url;
    if(k==='x'){o.remove();return}if(!url){toast('Un momento, estoy creando el link…');return}
    if(k==='copy')shCopy(url,'🔗 Link copiado');
    else if(k==='pgn')shCopy(shPgn(SHSTATE.names),'♟ PGN copiado');
    else if(k==='save')shSave();
    else if(k==='wa')window.open('https://wa.me/?text='+encodeURIComponent(shText()+' '+url),'_blank','noopener');
    else if(k==='tg')window.open('https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(shText()),'_blank','noopener');
    else if(k==='ig'){if(shCanFiles())navigator.share({files:[shFile()]}).catch(()=>{});else{shSave();toast('Imagen guardada: súbela desde Instagram')}}
    else if(k==='more'){const d={title:'Jaque y Mate',text:shText(),url};if(shCanFiles())d.files=[shFile()];navigator.share(d).catch(()=>{})}});
  o.querySelector('.shn input').onchange=e=>{SHSTATE.names=e.target.checked;LS.set('shNames',SHSTATE.names);shRefresh()};
  shRefresh()}
// ---------- abrir un link compartido ----------
async function shImport(){
  if(window.SHP){const t=await window.SHP;window.SHP=null;
    if(!/^#pj?=/.test(t)){toast('No se pudo abrir el link compartido.');return}
    history.replaceState(null,'',location.pathname+t)}
  const h=location.hash;let o=null;
  try{if(/^#p=/.test(h))o=JSON.parse(await zip(ub64(h.slice(3)),true));else if(/^#pj=/.test(h))o=JSON.parse(new TextDecoder().decode(ub64(h.slice(4))))}catch(e){}
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(!o||!o.g||!Array.isArray(o.p)){toast('Ese link de partida está incompleto o dañado.');return}
  $('pgn').value=o.g;if(!load(o.g)){toast('No pude abrir la partida del link.');return}
  // el lado de quien comparte: el tablero y las explicaciones se ven desde ese lado
  if(o.s==='w'||o.s==='b'){SHSIDE=o.s;flipped=o.s==='b';draw()}
  const pos=o.p.map(a=>a?{cp:a[0],sc:a[1]?{t:a[1]==='m'?'mate':'cp',v:a[2]}:null,best:a[3]||null,pv:a[4]||undefined,cp2:a[6]?a[5]:null}:null);
  if(pos.length!==fens.length||pos.some(p=>!p)){toast('El análisis del link no coincide con la partida.');return}
  const sel=$('depth'),d=String(o.d||16);if(![...sel.options].some(x=>x.value===d)){const op=document.createElement('option');op.value=d;op.textContent='Profundidad '+d;sel.append(op)}sel.value=d;
  try{localStorage.setItem('an2:'+d+':'+fens.join('|').length+':'+hist.map(m=>m.from+m.to).join(''),JSON.stringify(pos))}catch(e){}
  try{await $('analyze').onclick()}catch(e){}
  $('amsg').textContent='Partida compartida, ya analizada. Recorre las jugadas para ver cada una.';const c=$('ecard');if(c)c.classList.add('hid');const st=Math.max(0,Math.min(hist.length,+o.i||0));go(st);
  const n=document.createElement('div');n.id='shrcv';n.setAttribute('role','status');
  n.innerHTML=`<div class="t"><b>${o.f?esc(o.f)+' te compartió esta partida':'Te compartieron esta partida'}</b><span>Ya está analizada. Toca cualquier jugada para ver por qué fue buena o mala.</span></div><button type="button" class="pri" data-r="go">★ Revisar</button><button type="button" class="x" data-r="x" aria-label="Cerrar">✕</button>`;
  const hd=document.querySelector('header');if(matchMedia('(max-width:760px)').matches&&hd&&hd.offsetParent!==null){n.classList.add('inl');hd.after(n);setTimeout(()=>window.scrollTo(0,0),60)}else document.body.append(n);n.onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;n.remove();if(b.dataset.r==='go')go(st||1)}}
