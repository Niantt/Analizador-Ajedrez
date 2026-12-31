function favBtn(n,c,cls){const on=n in FAV();return `<button type="button" class="${cls||'ocst'}${on?' on':''}" data-fav="${esc(n)}" data-col="${c||'w'}" aria-pressed="${on}" title="${on?'Quitar de favoritas':'Marcar como favorita'}">${on?'★':'☆'}</button>`}
function favToggle(n,c){const F=FAV();if(n in F)delete F[n];else F[n]=c==='b'?'b':'w';LS.set('apFav',F);return n in F}
function favHtml(){const F=FAV(),L=Object.keys(F).map(n=>[ocFind(n),F[n]]).filter(x=>x[0]).sort((a,b)=>esName(a[0][1]).localeCompare(esName(b[0][1]),'es'));
  return `<div id="ocfav"><h3 class="ocfh">⭐ Mis favoritas</h3>${L.length?L.map(([o,c])=>ocItem(o,c)).join(''):'<p class="msg" style="margin:0;font-size:13px">Toca la ☆ de cualquier apertura para guardarla aquí.</p>'}</div>`}
function ocItem(o,color){if(!o)return '';const path=o[2].split(' ');let t=OT;for(const u of path){t=t&&t.ch[u]}if(!t)return '';
  const L=ltip(o[1])||path,id=apIdea(o[1],color);let f=new Chess().fen();const pv=[];for(const [k,u] of L.slice(0,6).entries()){const [san,nf]=sanOf(f,u);if(!san)break;pv.push((k%2?'':(k/2+1)+'.')+es(san));f=nf}
  return `<div class="ocit">${favBtn(o[1],color)}<div><b>${esc(esName(o[1]))}</b><small>${esc(pv.join(' '))}${L.length>6?' …':''}</small></div><span><button type="button" class="small pri" data-oc="l" data-n="${esc(o[1])}" data-col="${color}" title="Te enseño cada jugada con una flecha">Aprender</button><button type="button" class="small" data-oc="t" data-n="${esc(o[1])}" data-col="${color}" title="Juegas tú, sin flechas">Probar</button></span>${id?`<div class="apx"><p>${esc(id)}</p>${apIdeaHtml(o[1])}</div>`:''}</div>`}
// buscador: sin importar tildes ni mayúsculas, todas las palabras en cualquier orden; primero las favoritas y los nombres más cortos (la apertura principal)
function ocBusca(txt){const q=ocNorm(txt).split(/\s+/).filter(Boolean);if(q.join('').length<2)return null;
  const F=FAV(),seen=new Set(),out=[];
  for(const o of OPENINGS){if(seen.has(o[1]))continue;seen.add(o[1]);const es1=ocNorm(esName(o[1])),en=ocNorm(o[1]),txt=es1+' '+en+' '+o[0].toLowerCase();
    if(!q.every(w=>txt.includes(w)))continue;
    const fam=ocNorm(esName(o[1]).split(' · ')[0]+' '+o[1].split(':')[0]),r=(o[1] in F?0:4)+(q.every(w=>fam.includes(w))?0:2)+(o[1].includes(':')?1:0);out.push([r,o[1].length,o])}
  return out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2])}
function ocResults(){const out=ocBusca(ocQ);if(!out)return '';const F=FAV(),n=out.length;
  return n?out.slice(0,40).map(x=>ocItem(x,F[x[1]]||ocC)).join('')+(n>40?`<p class="msg ocmore">Muestro 40 de ${n.toLocaleString('es')}. Escribe más palabras para afinar (por ejemplo "siciliana dragon").</p>`:''):'<p class="msg">No encontré aperturas con ese nombre. Prueba con otra palabra, en español o en inglés.</p>'}
function ocHtml(){return `<div class="ocat"><p style="margin:4px 0 6px">Elige una apertura y practícala: con <b>Aprender</b> te guío jugada a jugada; con <b>Probar</b> juegas tú solo.</p>
  <p class="msg" style="margin:0 0 10px;font-size:13px">Todas vienen guardadas en la app y funcionan sin internet. Al aprender te muestro también qué se juega más en cada posición.</p>
  <div class="ocs"><input id="ocq" placeholder="Buscar entre ${new Set(OPENINGS.map(o=>o[1])).size.toLocaleString('es')} aperturas…" value="${esc(ocQ)}" autocomplete="off"><span class="ocsw" role="group" aria-label="Color para la búsqueda"><button type="button" data-occ="w" class="${ocC==='w'?'on':''}" title="Practicar con blancas">⚪</button><button type="button" data-occ="b" class="${ocC==='b'?'on':''}" title="Practicar con negras">⚫</button></span></div>
  <div id="ocr">${ocResults()}</div>
  ${favHtml()}
  ${OCAT.map(([t,c,L])=>`<h3>${t}</h3>${L.map(n=>ocItem(ocFind(n),c)).join('')}`).join('')}</div>`}
function ocTrain(){return !game&&!!(prac||(trySt&&(trySt.puzzle||trySt.lp||trySt.thr||trySt.vis||trySt.practice)))}
function openCat(){const P=$('opan');if(!P)return;const S=OSRC(),has=S.h.length>0&&!ocTrain();
  const h=P.querySelector('h2');if(h&&!$('opnew'))h.insertAdjacentHTML('afterend','<button type="button" class="pri" id="opnew">📖 Ver todas las aperturas</button>');
  if(has)return;
  if(S.odd&&S.h.length)return;
  const rb=P.querySelector('.repbox');[...P.children].forEach(c=>{if(c.tagName!=='H2'&&c.id!=='oexb'&&c.id!=='opnew')c.remove()});
  if(prac&&prac.name)P.insertAdjacentHTML('beforeend',`<div class="dev">🎯 Estás practicando: <b>${esc(esName(prac.name))}</b> con ${prac.myC==='b'?'negras':'blancas'}.${ocFind(prac.name)?' '+favBtn(prac.name,prac.myC,'ostar'):''}</div>`);
  P.insertAdjacentHTML('beforeend','<div class="ocat" data-pend style="min-height:40px"><p class="msg">Cargando aperturas…</p></div>');if(rb)P.append(rb);ocLuego(P.querySelector('.ocat[data-pend]'))}
// el catálogo completo tarda en armarse: solo se hace cuando de verdad se ve en pantalla
let ocVis=null;
function ocLuego(el){if(ocVis)ocVis.disconnect();if(!el)return;
  if(!window.IntersectionObserver){el.outerHTML=ocHtml();return}
  ocVis=new IntersectionObserver(v=>{if(!v.some(x=>x.isIntersecting))return;ocVis.disconnect();if(el.isConnected)el.outerHTML=ocHtml()});ocVis.observe(el)}
// posición de la apertura y sus jugadas en texto
function apPos(o){if(apFen[o[1]])return apFen[o[1]];let f=new Chess().fen();const pv=[],P=o[2].split(' ');P.forEach((u,k)=>{const [san,nf]=sanOf(f,u);if(k<8)pv.push((k%2?'':(k/2+1)+'.')+es(san));f=nf});return apFen[o[1]]={fen:f,pv:pv.join(' ')+(P.length>8?' …':''),last:P[P.length-1]}}
function apCard(n){const o=ocFind(n);if(!o)return '';const p=apPos(o),c=apCol(n),id=apIdea(n,c),d=`data-n="${esc(n)}"`;
  return `<div class="apC" ${d}>${miniBoard(p.fen,p.last,c)}<div class="apx"><div class="apn"><b>${esc(tiAp(n))}</b>${favBtn(n,c)}</div>${id?`<p>${esc(id)}</p>`:n.includes(':')?`<small>${esc(esName(n))}</small>`:''}<small>${esc(p.pv)}</small>${id?apIdeaHtml(n):''}<div class="row"><button type="button" class="pri" data-apm="l" ${d} title="Te enseño cada jugada con una flecha">Aprender</button><button type="button" data-apm="t" ${d} title="Juegas tú, sin flechas">Probar</button></div></div></div>`}
function apPinta(arriba){const q=$('apq').value,R=ocBusca(q),t=R?'':apTab;
  $('aper').querySelector('.apg').innerHTML=APT.map(([k,x])=>`<button type="button" data-apt="${k}" class="${k===t?'on':''}" aria-pressed="${k===t}">${x}</button>`).join('');
  let h;
  if(R)h=R.length?`<h3>${R.length===1?'1 apertura':`${R.length.toLocaleString('es')} aperturas`}</h3>${apGrid(R.slice(0,24).map(o=>o[1]))}${R.length>24?'<p class="msg">Muestro las 24 primeras. Escribe más palabras para afinar, por ejemplo "siciliana dragon".</p>':''}`:'<p class="msg">No encontré aperturas con ese nombre. Prueba con otra palabra, en español o en inglés.</p>';
  else if(apTab==='ti')h=aprHtml();
  else if(apTab==='fav'){const F=Object.keys(FAV()).filter(ocFind).sort((a,b)=>tiAp(a).localeCompare(tiAp(b),'es'));h=F.length?'<h3>Mis favoritas</h3>'+apGrid(F):'<p class="msg">Toca la ☆ de cualquier apertura para guardarla aquí.</p>'}
  else h=OCAT.map(([x,,L],i)=>apTab==='todas'||apTab===String(i)?`<h3>${x}</h3>${apGrid(L)}`:'').join('');
  $('apbody').innerHTML=h;if(arriba)$('apbody').scrollTop=0}
function showAper(tab){apBack=document.activeElement;apTab=tab||'todas';$('apq').value='';$('apq').placeholder=`Buscar entre ${new Set(OPENINGS.map(o=>o[1])).size.toLocaleString('es')} aperturas…`;
  $('stats').classList.add('hid');if(!$('odrawer').classList.contains('pinned'))$('odrawer').classList.remove('open');$('aper').classList.remove('hid');apPinta(true);$('apclose').focus({preventScroll:true})}
function hideAper(){if($('aper').classList.contains('hid'))return;$('aper').classList.add('hid');$('apbody').innerHTML='';if(apBack&&apBack.isConnected)apBack.focus({preventScroll:true});apBack=null}
// lo que hay que ver en la posición, ya encontrado: dibujo y explicación
function plVe(k,fen,z){const b=parseFen(fen),W=fen.split(' ')[1]==='w';
  if(k==='peor'){const L=plLlega(b,z),o=plMenores(b,W).filter(s=>s!==z);
    return {svg:ring(z,'#d0473c',.43)+L.map(q=>dot(q,'#d0473c',.13)).join(''),t:`${plMay(plTu(b,z))} solo llega a ${plN(L.length)}${L.length?' (puntos rojos)':''}. ${plMay(mtY(o.map(s=>`${plTu(b,s)} llega a ${plLlega(b,s).length}`)))}.`}}
  if(k==='columna')return {svg:plCol(z).map(s=>shade(s,'#2f9e4f',.35)).join(''),t:`La columna <b>${z}</b> no tiene peones: está <b>abierta</b> (en verde).`};
  if(k==='fuerte'){const c=plCuida(b,z,W);return {svg:shade(z,'#2f9e4f',.45)+c.map(s=>arrow(s+z,'#2f9e4f')).join(''),t:`<b>${z}</b> es una casilla fuerte: la cuida ${mtY(c.map(s=>plTu(b,s)))} (flecha verde) y ningún peón rival puede llegar a atacarla.`}}
  if(k==='debil'){const c=mtAtac(b,!W,z);return {svg:ring(z,'#d0473c',.43),t:`${plMay(plSu(b,z))} es débil: ya no le queda ningún peón que lo cuide${c.length?`, así que depende de ${mtY(c.map(s=>plSu(b,s)))}`:''}.`}}
  return {svg:'',t:''}}
// por qué la jugada es la buena
function plHecho(k,fen,mv,fA,z){const b=parseFen(fen),B=parseFen(fA),W=mv.color==='w',S=`<b>${esc(es(mv.san))}</b>`,a=mv.to;
  if(k==='peor'){const n=plLlega(b,mv.from).length,L=plLlega(B,a);return {svg:L.map(q=>dot(q,'#2f9e4f',.15)).join(''),t:`${S}: en ${a} tu ${NAME[mv.piece]} llega a ${plN(L.length)} (puntos verdes). Antes llegaba a ${n}. Así ayuda mucho más.`}}
  if(k==='columna'){const L=plLlega(B,a).filter(q=>q[0]===a[0]),fin=L.filter(q=>plFila(q,W)>plFila(a,W)).sort((p,q)=>plFila(q,W)-plFila(p,W))[0],r=[...findP(B,W?'r':'R'),...findP(B,W?'q':'Q')].filter(q=>q[0]===a[0]);
    return {svg:L.map(q=>shade(q,'#2f9e4f',.35)).join('')+(fin?arrow(a+fin,'#2f9e4f'):''),t:`${S}: tu torre ya no choca con peones.${fin?` Por la columna ${a[0]} llega hasta ${fin}.`:''} ${r.length?`Allí está ${mtY(r.map(q=>plSu(B,q)))}, y ahora le disputas la columna.`:'El rival todavía no tiene ahí ni torre ni dama, así que la columna es tuya.'}`}}
  if(k==='fuerte'){const L=plLlega(B,a),c=plCuida(B,a,W);return {svg:L.map(q=>dot(q,'#2f9e4f',.15)).join('')+c.map(s=>arrow(s+a,'#2f9e4f')).join(''),t:`${S}: desde ${a} tu caballo llega a ${plN(L.length)} (puntos verdes), lo cuida ${mtY(c.map(s=>plTu(B,s)))} y ningún peón lo puede echar. Para quitártelo, el rival tendrá que cambiarlo por una pieza suya.`}}
  if(k==='debil'){const p=mtAtac(B,W,z),c=mtAtac(B,!W,z);return {svg:ring(z,'#d0473c',.43)+p.map(s=>arrow(s+z,'#2f9e4f')).join('')+c.map(s=>arrow(s+z,'#d0473c')).join(''),
    t:`${S}: ahora ${p.length>1?'atacan':'ataca'} el peón de ${z} ${mtY(p.map(s=>plTu(B,s)))} (${p.length>1?'flechas verdes':'flecha verde'}). ${c.length?`Lo ${c.length>1?'cuidan':'cuida'} ${mtY(c.map(s=>plSu(B,s)))} (en rojo), y ${c.length>1?'esas piezas quedan atadas':'esa pieza queda atada'} a cuidarlo. Mientras tanto, tú puedes sumar más atacantes.`:'No lo cuida nadie, así que amenazas comértelo.'}`}}
  if(k==='palanca'){const c=plChoca(B,a,W),t=[...findP(B,W?'R':'r')],f=mv.from[0];return {svg:c.map(s=>arrow(a+s,'#2f9e4f')).join('')+plCol(f).map(s=>shade(s,'#2f9e4f',.2)).join(''),
    t:`${S}: tu peón choca con ${mtY(c.map(s=>plSu(B,s)))} (${c.length>1?'flechas verdes':'flecha verde'}). Si se cambian, puede abrirse la columna ${f} (en verde), y por ahí entra${t.length>1?'n tus torres':' tu torre'}.`}}
  return {svg:'',t:''}}
// por qué lo que tocaste no es
function plNo(k,fen,s,z){const b=parseFen(fen),W=fen.split(' ')[1]==='w',p=mtEn(b,s),t=p?p.toLowerCase():'';
  if(k==='peor')return !p||!plMio(b,s,W)||!'nb'.includes(t)?'Toca uno de <b>tus</b> caballos o alfiles.':`${plMay(plTu(b,s))} llega a ${plN(plLlega(b,s).length)}. Tienes otro que llega a menos.`;
  if(k==='columna'){const c=[...plPeones(b,true),...plPeones(b,false)].filter(q=>q[0]===s[0]);return `En la columna ${s[0]} hay peones (${mtY(c)}): tu torre chocaría con ellos.`}
  if(k==='fuerte'){const e=plEcha(b,s,W);
    if(plMio(b,s,W))return 'Ahí ya hay una pieza tuya. Busca una casilla a la que pueda saltar un caballo.';
    if(!mtAtac(b,W,s).some(q=>mtEn(b,q).toLowerCase()==='n'))return `A ${s} no llega ningún caballo tuyo en una jugada.`;
    if(e.length)return `En ${s} lo puede echar ${mtY(e.map(q=>plSu(b,q)))}.`;
    if(!plCuida(b,s,W).length)return `En ${s} no lo cuida ningún peón tuyo.`;
    return `${s} está demasiado lejos del rival: ahí el caballo no molesta.`}
  if(k==='debil'){if(t!=='p'||plMio(b,s,W))return 'Toca un <b>peón del rival</b>.';const a=plApoyo(b,s,!W),at=a.filter(q=>q[1]!==s[1]);
    return at.length?`A ese lo puede cuidar ${mtY(at.map(q=>plSu(b,q)))}.`:`Ese tiene al lado ${mtY(a.map(q=>plSu(b,q)))}: si uno avanza, el otro lo cuida.`}
  return ''}
// qué le falta a una jugada que no pierde nada, pero no cumple la idea. Vacío: la cumple, y entonces responde el motor
function plRefuta(k,fen,mv,fA,x){const b=parseFen(fen),B=parseFen(fA),W=mv.color==='w',z=x[2];
  if(k==='peor'){if(mv.from!==z)return `${plTu(b,z)} se queda donde estaba, llegando a ${plN(plLlega(b,z).length)}. Mueve esa pieza.`;const n=plLlega(B,mv.to).length,a=plLlega(b,z).length;return n<a+2?`en ${mv.to} llega a ${plN(n)}, y antes llegaba a ${a}. Busca un sitio donde trabaje más.`:''}
  if(k==='columna')return mv.piece==='r'&&mv.to[0]===z?'':`ninguna torre queda en la columna ${z}, la única sin peones.`;
  if(k==='fuerte')return mv.to===z&&mv.piece==='n'?'':`tu caballo no llega a ${z}, la casilla fuerte.`;
  if(k==='debil'){if(!mtAtac(B,W,z).includes(mv.to))return `en ${mv.to} tu ${NAME[mv.piece]} no ataca el peón de ${z}.`;return ''}
  if(k==='palanca')return mv.piece!=='p'?'esa no es una jugada de peón, y todo sigue igual de cerrado.':mv.captured?'ahí ya te comes algo. Busca un avance que choque con un peón suyo.':plChoca(B,mv.to,W).length?'':'ese peón no choca con ninguno del rival.';
  return ''}
// tocar en el tablero lo que pide la primera pregunta
function plToca(s){const st=trySt,k=EJ&&EJ.k;if(!EJ||!st||!st.toca)return;const x=EJX[k][EJ.i];
  if(st.toca.includes(s)){st.toca=null;st.pn=0;const V=plVe(k,st.fen,x[2]);st.svg=V.svg;st.q=EJT[k].q2;view.arrows=V.svg;view.marks={};draw();setTimeout(()=>sfx('ok'),60);
    ejSay(`${V.t} ${EJT[k].q2}`,'<button data-c="ejpista">Pista</button>');senal(true,'','¡Eso es!');return}
  st.fails++;EJ.mal=true;sfx('bad');flash(s);ejSay(`${plNo(k,st.fen,s,x[2])} Prueba otra vez.<span class="line">${EJT[k].i}</span>`,'<button data-c="ejpista">Pista</button>');senal(false,'','Ahí no es')}
// pista dibujada: primero el método y, si la pides otra vez, la respuesta (la pone ejPista)
function plPista(k,st,x){const b=parseFen(st.fen),W=st.fen.split(' ')[1]==='w',z=x[2];
  if(st.toca){
    if(st.pn>1){const V=plVe(k,st.fen,z);st.toca=null;st.pn=0;st.q=EJT[k].q2;return {h:V.svg,t:`${V.t} ${EJT[k].q2}`,b:'Pista'}}
    if(k==='peor'){const L=plMenores(b,W);return {h:L.map(s=>ring(s,'#2d7fd0')).join(''),t:`Estos son tus caballos y alfiles (círculos azules): ${mtY(L.map(s=>mtNom(b,s)))}. Para cada uno, cuenta las casillas a las que puede ir.`}}
    if(k==='columna'){const P=[...plPeones(b,true),...plPeones(b,false)];return {h:P.map(s=>ring(s,'#d0473c')).join(''),t:'Marqué todos los peones. Busca la columna sin ningún círculo.'}}
    if(k==='fuerte'){const N=[...new Set(findP(b,W?'N':'n').flatMap(s=>plLlega(b,s)))].filter(s=>!mtEn(b,s));return {h:N.map(s=>dot(s,'#2d7fd0',.15)).join(''),t:'Los puntos azules son las casillas a las que saltan tus caballos. ¿Cuál cuida un peón tuyo?'}}
    const P=plPeones(b,!W);return {h:P.map(s=>ring(s,'#2d7fd0')).join(''),t:'Estos son sus peones. Para cada uno, mira las dos columnas de al lado: ¿tiene un compañero a su altura o más atrás?'}}
  if(k==='mezcla'){const [i,q]=plIdea(x),V=plVe(i,st.fen,q);return {h:V.svg,t:i==='palanca'?PLT.palanca.q:`Idea: <b>${PLT[i].n.toLowerCase()}</b>. ${V.t}`}}
  const S=[...new Set(st.ok.map(u=>k==='palanca'?u.slice(0,2):u.slice(2,4)))];
  return {h:st.svg+S.map(s=>ring(s,'#2d7fd0')).join(''),t:k==='palanca'?`${S.length>1?'Puede ser uno de los peones':'Es el peón'} del círculo azul.`:`Llévala al círculo azul.`.replace('Llévala',k==='columna'?'Lleva una torre':k==='debil'?`Lleva ${mtY([...new Set(st.ok.map(u=>u.slice(0,2)))].map(s=>plTu(b,s))).replace(/ y /g,' o ')}`:'Llévalo')}}
// respuesta de "¿cambio piezas o no?"
function plCambio(fen,u,por){const b=parseFen(fen),a=u.slice(0,2),c=u.slice(2,4),W=fen.split(' ')[1]==='w',A=plLlega(b,a).length,E=plLlega(b,c).length,p=NAME[mtEn(b,a).toLowerCase()],e=NAME[mtEn(b,c).toLowerCase()];
  const v=w=>b.flat().filter(q=>q&&q.toLowerCase()!=='k'&&(q===q.toUpperCase())===w).reduce((s,q)=>s+VAL[q.toLowerCase()],0),d=Math.abs(v(W)-v(!W)),pt=`${d} punto${d===1?'':'s'}`;
  return {gana:`<b>Sí te conviene.</b> Vas ganando por ${pt}. Con menos piezas en el tablero, al rival le queda menos con qué atacarte y tu ventaja pesa más. (Si vas perdiendo es al revés: guarda tus piezas.)`,
    pasiva:`<b>Sí te conviene.</b> Tu ${p} solo llega a ${plN(A)} y su ${e} llega a ${plN(E)}. Cambias una pieza que trabaja poco por una que trabaja mucho.`,
    activa:`<b>No te conviene.</b> Tu ${p} llega a ${plN(A)} y su ${e} solo a ${plN(E)}. Le quitarías de encima una pieza que casi no le sirve, a cambio de una de las tuyas buenas.`}[por]}
// el ejemplo resuelto
function plEjemplo(k){const x=PLE[k],fen=x[0]+' 0 1',me=x[0].split(' ')[1],u=x[1].split(' ')[0];solTok++;game=null;gs=null;prac=null;MT=null;TL=null;PZN='Tu rival';trySt=null;SEN=null;flipped=me==='b';EJ.ejem=true;
  const g=new Chess(fen),mv=mtMv(g,u),V=k==='cambio'||k==='palanca'||k==='romper'?null:plVe(k,fen,x[2]);let t;
  if(k==='mezcla')t=`<b>Cuando no sepas qué hacer:</b><br>1. Primero, el peligro: ¿hay jaques, capturas o amenazas, tuyas o del rival?<br>2. Si no hay nada, elige una idea:${['peor','columna','fuerte','debil','palanca'].map(i=>`<br>• ${PLT[i].n}`).join('')}<br>Ahora te toca elegir a ti, sin que te diga cuál es.`;
  else if(k==='cambio')t=`<b>Ejemplo.</b> Tus piezas y las del rival valen lo mismo en este cambio (flecha verde). ${plCambio(fen,u,x[2])}`;
  else if(k==='romper')t=`La <b>ruptura</b> es el avance de peón que choca con uno del rival y abre el juego. Antes de hacerla, pregúntate:<br>1. ¿Quién puede comerse mi peón, y puedo recuperar?<br>2. ¿Dejo algo sin cuidar?<br>3. ¿Qué se abre, y a quién le sirve?<br><b>Ejemplo:</b> ${plRomperT(fen,x).t}`;
  else t=`<b>Ejemplo.</b> ${V?V.t:PLT[k].i} ${plHecho(k,fen,mv,g.fen(),x[2]).t.replace(/ \((puntos|flechas?|en) (verdes?|rojo)\)/g,'')}`;
  view={fen,hl:null,trying:false,preg:true,marks:{},arrows:k==='mezcla'?'':(V?V.svg:'')+arrow(u,'#5b9e3a')};draw();
  puzSay(`<b>${PLT[k].n}</b><br>${t}`,`<button class="pri" data-c="ejya">${k==='mezcla'?'Empezar':'Entendido, ahora yo'}</button>${EJB}`)}
// qué pasa si avanza el peón: si pierde algo (cae) y, si se cambian los peones, qué columnas se abren y qué piezas ganan alcance
function plRompe(fen,u,pv){const g=new Chess(fen),m=mtMv(g,u);if(!m)return null;const fA=g.fen(),me=m.color,W=me==='w',b=parseFen(fen),B=parseFen(fA),t=m.to,ch=plChoca(B,t,W),cae=ejCae(fA)[0]||null;
  const R={u,m,fA,t,ch,cae,abre:[],mia:[],alc:[]};
  const V=String(pv||'').split(' '),c=g.moves({verbose:true}).filter(x=>x.piece==='p'&&x.to===t&&x.captured).sort((x,y)=>(mtUci(y)===V[0])-(mtUci(x)===V[0]))[0];let f=null;
  // pv: lo que dice el motor tras el avance. Sin él, se recupera con la pieza que menos vale
  if(c){g.move({from:c.from,to:c.to});const r=g.moves({verbose:true}).filter(x=>x.to===t&&x.captured).sort((x,y)=>(mtUci(c)===V[0]?(mtUci(y)===V[1])-(mtUci(x)===V[1]):0)||VAL[x.piece]-VAL[y.piece])[0];if(r){R.come=c;R.rec=g.move({from:r.from,to:r.to,promotion:'q'});f=g.fen()}}
  if(f){R.tras=f;const F=parseFen(f),cols=(M,w)=>new Set(plPeones(M,w).map(s=>s[0]));const a1=cols(b,true),a2=cols(b,false),z1=cols(F,true),z2=cols(F,false);
    for(const k of 'abcdefgh'){const an=a1.has(k)||a2.has(k),de=z1.has(k)||z2.has(k),mA=(W?a1:a2).has(k),mD=(W?z1:z2).has(k);if(an&&!de)R.abre.push(k);else if(mA&&!mD)R.mia.push(k)}
    for(const s of [...findP(F,W?'B':'b'),...findP(F,W?'Q':'q'),...findP(F,W?'R':'r')]){if(mtEn(b,s)!==mtEn(F,s))continue;const x=plLlega(b,s).length,y=plLlega(F,s).length;if(y>=x+3)R.alc.push([s,x,y])}}
  return R}
function plCambia(R){const o=[];if(!R.come)return '';
  if(R.abre.length)o.push(`se ${R.abre.length>1?'abren las columnas':'abre la columna'} <b>${mtY(R.abre)}</b>, sin peones de nadie`);
  if(R.mia.length)o.push(`en la columna <b>${mtY(R.mia)}</b> ya no te estorba ningún peón tuyo`);
  if(R.alc.length){const [s,x,y]=R.alc.sort((p,q)=>(q[2]-q[1])-(p[2]-p[1]))[0];o.push(`tu ${mtNom(parseFen(R.fA),s)} pasa de llegar a ${plN(x)} a llegar a ${y}`)}
  return `<b>Qué cambia:</b> si se come tu peón y recuperas con ${pz(R.rec.piece).replace(/^(el|la)/,'tu')}, ${o.length?mtY(o):'se cambian los peones y el centro queda más libre'}.`}
// por qué todavía no se puede romper
function plNoRompe(fen,R){const c=R.cae;if(!c)return '';const L=lossWhy(fen,R.fA,c[1],R.m),S=`<b>${esc(es(c[1].san))}</b>`;return L?lossTxt(L,S):`el rival juega ${S} y se come ${pz(c[1].captured).replace(/^(el|la)/,'tu')} de ${c[1].to}.`}
// ejercicio "¿rompo ya o todavía no?"
function plRomperT(fen,x){const R=plRompe(fen,x[1],x[2]?x[3]:''),b=parseFen(fen),me=R.m.color,W=me==='w',S=`<b>${esc(es(R.m.san))}</b>`;
  if(x[2])return {R,t:`<b>Sí, ya puedes.</b> Tu peón choca con ${mtY(R.ch.map(s=>plSu(b,s)))} y no pierdes nada. ${plCambia(R)}`,svg:plSvgR(R)};
  const c=R.cae[1];return {R,t:`<b>Todavía no.</b> Si juegas ${S}, ${plNoRompe(fen,R).replace(/^[A-ZÁÉÍÓÚ]/,q=>q.toLowerCase())} Antes hay que prepararla: aquí era mejor <b>${esc(es(uciToSan(fen,x[3])))}</b> (flecha verde).`,svg:arrow(x[3],'#5b9e3a')+arrow(mtUci(c),'#d0473c')}}
function nvStart(k){const P=NVX[k];if(!P)return;solTok++;game=null;gs=null;prac=null;MT=null;TL=null;EJ=null;SEN=null;PZN='Tu rival';flipped=P.c==='b';NV={k,i:-1,v:0,fen:nvBase(P),ayuda:false};nvVer(0)}
// antes de jugar: qué se busca, cuál es la ruptura y cuándo se hace
function nvVer(v){const P=NVX[NV.k],n=P.ver.length;NV.v=v;NV.i=-1;trySt=null;view={fen:NV.fen,hl:null,trying:false,marks:{},arrows:nvSvg(P.ver[v][1])};draw();
  nvSay(`${v?'':`Juegas con ${P.c==='w'?'blancas':'negras'} y la apertura acaba de terminar. `}${P.ver[v][0]}`,`<button class="pri" data-c="nvsig">${v<n-1?'Siguiente':'Jugar el plan'}</button>${v?'<button data-c="nvant">Anterior</button>':''}`)}
function nvTurno(pre,hl){const p=NVX[NV.k].p[NV.i],m=new Chess(NV.fen).move(p[0]);trySt={fen:NV.fen,best:mtUci(m),sel:null,fails:0,pn:0,nv:1,svg:''};
  view={fen:NV.fen,hl:hl||null,trying:true,marks:{},arrows:''};draw();if(hl)animate(hl.from,hl.to,hl);nvSay(`${pre||''}${p[1]}`,'<button data-c="nvpista">Pista</button>')}
function nvPista(){const st=trySt;if(!st||!st.nv||st.busy)return;senalFuera();NV.ayuda=true;const t=pistaVer(st,st.best);nvSay(`${NVX[NV.k].p[NV.i][1]}<span class="line">${st.pn>1?'💡 ':''}${t}</span>`,`<button data-c="nvpista">${st.pn>1?'Pista':'Ver la jugada'}</button>`)}
function nvMove(from,to){const st=trySt;if(!NV||st.busy)return;const P=NVX[NV.k],p=P.p[NV.i],g=new Chess(st.fen),mv=g.move({from,to,promotion:'q'});if(!mv){st.sel=null;view.marks={};draw();return}
  st.sel=null;const bien=mtUci(mv)===st.best,S=`<b>${esc(es(mv.san))}</b>`;
  if(bien){NV.fen=g.fen();trySt=null;view={fen:NV.fen,hl:mv,trying:false,marks:{},arrows:'',badge:sello(mv,true)};draw();animate(from,to,mv);setTimeout(()=>sfx('ok'),150);
    const fin=NV.i===P.p.length-1&&!p[3];nvSay(`${S}: ${p[2]}`,`<button class="pri" data-c="${fin?'nvfin':'nvresp'}">${fin?'Qué cambió':'Que responda el rival'}</button>`);senal(true,mv.san);return}
  st.fails++;st.busy=true;NV.ayuda=true;sfx('bad');view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:'',badge:sello(mv)};draw();animate(from,to,mv);flash(to);
  const n=st.fails,q=t=>nvSay(`${t} <br>${p[1]}`,'<button data-c="nvpista">Pista</button>');q(`${S} no es la jugada de este plan.`);senal(false,mv.san);
  setTimeout(()=>{if(trySt!==st)return;view={fen:st.fen,hl:null,trying:true,marks:{},arrows:st.svg||''};draw();animate(to,from,null);st.busy=false},1200);
  pzFallo(st.fen,mv.san,mv.color,st.best,st.best).then(t=>{if(!t||trySt!==st||st.fails!==n||st.pn)return;q(/no es mala/.test(t)?`${S} también se puede jugar, pero no es la de este plan.`:`${S}: ${t}`)}).catch(()=>{})}
function nvResp(){if(!NV||trySt)return;const P=NVX[NV.k],p=P.p[NV.i];if(!p[3])return;const g=new Chess(NV.fen),m=g.move(p[3]);SEN=null;NV.fen=g.fen();const t=`El rival juega <b>${esc(es(m.san))}</b>. ${p[4]}<br>`;
  if(NV.i===P.p.length-1){view={fen:NV.fen,hl:m,trying:false,marks:{},arrows:''};draw();animate(m.from,m.to,m);nvSay(t,'<button class="pri" data-c="nvfin">Qué cambió</button>');return}
  NV.i++;nvTurno(t,m)}
function nvFin(){if(!NV)return;const P=NVX[NV.k],D=LS.get('ejercicios',{}),l=D.plan=D.plan||[];SEN=null;if(!l.includes(NV.k)){l.push(NV.k);LS.set('ejercicios',D);if(!NV.ayuda)dg('puz')}
  trySt=null;view={fen:NV.fen,hl:null,trying:false,marks:{},arrows:nvSvg(P.fin[1])};draw();const s=NVK[NVK.indexOf(NV.k)+1];
  puzSay(`🏁 <b>${P.n}</b><br>${P.fin[0]}`,`<button class="pri" data-c="nvjugar" title="Sigue tú la partida contra el entrenador desde esta posición">Seguir jugando desde aquí</button>${s?`<button data-c="ejir" data-id="p:${s}">Siguiente plan</button>`:''}<button data-c="nvrep">Repetir</button>${EJB}`)}
function nvJugar(){if(!NV)return;const P=NVX[NV.k],f=NV.fen;NV=null;startGame({fen:f,color:P.c,elo:+localStorage.getItem('elo')||800})}
function ejLink(k){return EJK[k]?` <button type="button" class="small" data-ej="${EJK[k]}" title="Se abre en otra pestaña: tu partida se queda como está">Practicar esto</button>`:''}
function ejInfo(id){const t=id[0],k=id.slice(2);
  const sale=(f,mv)=>{const g=new Chess(f);mtMv(g,mv.split(' ')[0]);return g.fen()};
  if(t==='e'){const T=EJT[k];if(!T)return null;return {n:T.n,d:T.d,hay:(LS.get('ejercicios',{})[k]||[]).length,de:EJX[k].length,fen:EJX[k][0][0]+(T.t==='e'?' w - - 0 1':' 0 1')}}
  if(t==='t'){if(!LPT[k])return null;const p=ejMini[k]=ejMini[k]||LP.filter(p=>p[4].split(' ').includes(k)).sort((a,b)=>a[3]-b[3])[0];return {n:LPT[k][0],d:LPT[k][2],hay:LS.get('tacticas',{})[k]?1:0,de:1,fen:p&&sale(p[1],p[2])}}
  if(t==='m'){const l=MATES.find(x=>x.k===k),p=l&&MTEX[k][0];return l?{n:l.n,d:l.d,hay:(LS.get('mates',{})[k]||[]).length,de:MTEX[k].length,fen:sale(p[1],p[2])}:null}
  if(t==='p'){const P=NVX[k];return P?{n:P.n,d:P.d,hay:(LS.get('ejercicios',{}).plan||[]).includes(k)?1:0,de:1,fen:nvBase(P)}:null}
  const l=LESSONS.find(x=>x.id===k);return l?{n:l.name,d:l.tips[0],hay:LS.get('finales',{})[k]?1:0,de:1,fen:l.fen}:null}
function ejCard(id,por){const o=ejInfo(id);if(!o)return '';const h=Math.min(o.hay,o.de),fin=h>=o.de;
  return `<div class="apC ejC${fin?' fin':''}">${o.fen?miniBoard(o.fen,'',o.fen.split(' ')[1]):''}<div class="apx"><b>${fin?'✅ ':''}${esc(o.n)}</b><p>${esc(o.d)}</p>${por?`<small>${por}</small>`:''}<div class="row"><button type="button" class="${fin?'':'pri'}" data-eja="${id}">${fin?'Repasar':h?'Seguir':'Empezar'}</button>${o.de>1?`<small>${h} de ${o.de}</small>`:''}</div></div></div>`}
// los errores que más repites y que tienen un ejercicio
function ejParaTi(){const S=[],o=[];for(const [k,n] of Object.entries(myKinds()).filter(([k,n])=>n>=2&&EJK[k]&&KINDS[k]).sort((a,b)=>b[1]-a[1])){if(S.includes(EJK[k]))continue;S.push(EJK[k]);o.push([EJK[k],`${n} veces en tus partidas: ${KINDS[k][0].toLowerCase()}`]);if(o.length===3)break}return o}
function ejPinta(arriba){const P=ejParaTi(),G=L=>`<div class="apG">${L.join('')}</div>`;
  $('ejer').querySelector('.apg').innerHTML=[['','Todas'],...EJSEC.map((s,i)=>[String(i),s[0]])].map(([k,n])=>`<button type="button" data-ejt="${k}" class="${k===ejTab?'on':''}" aria-pressed="${k===ejTab}">${n}</button>`).join('');
  $('ejbody').innerHTML=(ejTab===''&&P.length?`<h3>Para ti: lo que más se te repite</h3>${G(P.map(([id,p])=>ejCard(id,p)))}`:'')
    +EJSEC.map(([n,L],i)=>{if(ejTab!==''&&ejTab!==String(i))return '';const I=L.map(ejInfo).filter(Boolean),h=I.filter(o=>o.hay>=o.de).length;return `<h3>${n} <small>${h} de ${I.length}</small></h3>${G(L.map(id=>ejCard(id)))}`}).join('');
  if(arriba)$('ejbody').scrollTop=0}
function showEjer(sec){ejBack=document.activeElement;ejTab=typeof sec==='string'?String(EJSEC.findIndex(s=>s[0]===sec)):'';$('stats').classList.add('hid');if(!$('odrawer').classList.contains('pinned'))$('odrawer').classList.remove('open');$('ejer').classList.remove('hid');ejPinta(true);$('ejclose').focus({preventScroll:true})}
function hideEjer(){if($('ejer').classList.contains('hid'))return;$('ejer').classList.add('hid');$('ejbody').innerHTML='';if(ejBack&&ejBack.isConnected)ejBack.focus({preventScroll:true});ejBack=null}
function ejAbre(id){const t=id[0],k=id.slice(2);if(!ejInfo(id))return;hideEjer();try{window.uxHideHome&&window.uxHideHome();window.uxExit&&window.uxExit()}catch(e){}
  if(t==='e')ejStart(k);else if(t==='p')nvStart(k);else if(t==='t')tactStart(k);else if(t==='m')mtStart(k);else startLesson(LESSONS.findIndex(l=>l.id===k))}
// los que resuelves sin ayuda se tachan; los demás vuelven al final de la lista
function ejStart(k){const D=LS.get('ejercicios',{})[k]||[],T=EJX[k].map((_,i)=>i),P=T.filter(i=>!D.includes(String(i)));EJ={k,cola:P.length?P:T,rep:!P.length};if(PLE[k]&&!D.length)plEjemplo(k);else ejPone()}
function ejPone(){const k=EJ.k,T=EJT[k],i=EJ.i=EJ.cola[0],x=EJX[k][i];solTok++;game=null;gs=null;prac=null;MT=null;TL=null;PZN=T.t==='e'?'':'Tu rival';EJ.mal=false;EJ.ejem=false;
  if(T.t==='e'){flipped=false;const S=x[1].split(' '),fen=x[0]+' w - - 0 1';trySt={fen,best:'',sel:null,fails:0,ej:1,S,n:0};view={fen,hl:null,trying:true,marks:{},arrows:S.map(s=>star(s,'#e0a020')).join('')};draw();
    ejSay(`${T.d} <b>Recoge todas las estrellas</b> en ${x[2]} jugadas o menos si puedes.${k==='peon'?' El peón blanco sube hacia la fila 8; en su primera jugada puede avanzar dos casillas.':''}`,'<button data-c="ejotra">Empezar otra vez</button>');return}
  const fen=x[0]+' 0 1',me=x[0].split(' ')[1],yo=k==='fin'?(me==='w'?'b':'w'):me;flipped=yo==='b';const J=`Juegas con ${yo==='w'?'blancas':'negras'}. `;
  if(T.t==='q'){trySt=null;const c=k==='fin'?null:new Chess(fen).move({from:x[1].slice(0,2),to:x[1].slice(2,4),promotion:'q'});
    view={fen,hl:k==='fin'?{from:x[1].slice(0,2),to:x[1].slice(2,4)}:null,trying:false,preg:true,marks:{},arrows:k==='fin'?'':arrow(x[1],'#2d7fd0')};draw();
    const p=new Chess(fen).get(x[1].slice(0,2)),B=k==='fin'?[['mate','Es mate'],['jaque','Solo es jaque'],['ahogado','Está ahogado']]:[['1','Sí'],['0','No']];
    EJ.q=[k==='fin'?`Acabas de hacer la jugada marcada y le toca al rival. <b>¿Qué pasa con su rey?</b><span class="line">${T.i}</span>`
      :k==='segura'?`${J}Quieres jugar <b>${esc(es(c.san))}</b> (flecha azul). <b>¿Es segura, o el rival podrá ganarte algo?</b><span class="line">${T.i}</span>`
      :k==='cuenta'?`${J}Puedes comerte ${pz(c.captured,c.to)} con tu ${NAME[c.piece]} (flecha azul). ${ejTu(c.captured)==='la'?'La':'Lo'} ${(L=>`cuida${L.length>1?'n':''} ${mtY(L.map(s=>'su '+mtNom(parseFen(fen),s)))}`)(mtAtac(parseFen(fen),me!=='w',c.to))}. <b>¿Te conviene comer?</b><span class="line">${T.i}</span>`
      :k==='cambio'?`${J}Puedes cambiar tu ${mtNom(parseFen(fen),c.from)} por su ${mtNom(parseFen(fen),c.to)} (flecha azul). <b>¿Te conviene?</b><span class="line">${T.i}</span>`
      :k==='romper'?`${J}Tu ruptura sería <b>${esc(es(c.san))}</b> (flecha azul). <b>¿Rompes ya o todavía no?</b><span class="line">${T.i}</span>`
      :`${J}Ni tu rey ni tu torre se han movido todavía. <b>¿Puedes enrocar ahora hacia el lado de la flecha?</b><span class="line">${T.i}</span>`,
      B.map(([v,n])=>`<button class="pri" data-c="ejr" data-v="${v}">${k==='segura'?(v==='1'?'Es segura':'No es segura'):k==='cuenta'||k==='cambio'?(v==='1'?'Sí, me conviene':'No me conviene'):k==='romper'?(v==='1'?'Rompo ya':'Todavía no'):n}</button>`).join('')+(k==='enroque'||k==='fin'?'':'<button data-c="ejpista">Pista</button>')+'<i class="ejbr"></i>'];ejSay(...EJ.q);return}
  const st=trySt={fen,best:x[1].split(' ')[0]||'',sel:null,fails:0,ej:1,pn:0,ok:x[1].split(' ').filter(Boolean),svg:'',toca:PLK.includes(k)&&k!=='mezcla'?plToque(k,x):null};
  let q=T.q;
  if(k==='paso'){const f0=x[2]+' 0 1',g=new Chess(f0),m=mtMv(g,x[3]);st.busy=true;view={fen:f0,hl:null,trying:true,marks:{},arrows:''};draw();
    setTimeout(()=>{if(trySt!==st)return;view={fen,hl:m,trying:true,marks:{},arrows:''};draw();animate(m.from,m.to,m);st.busy=false},500);
    q=`El rival acaba de avanzar su peón dos casillas, de ${m.from} a ${m.to}, y quedó al lado del tuyo. <b>Cómetelo al paso</b>: tu peón va en diagonal a la casilla que el suyo se saltó.`}
  else{view={fen,hl:null,trying:true,marks:{},arrows:''};draw()}
  ejSay(`${J}${q}<span class="line">${T.i}</span>`,'<button data-c="ejpista">Pista</button>'+(PLE[k]?'<button data-c="ejejem">Ejemplo</button>':''))}
// quién ataca (rojo) y quién cuida (verde) una casilla
function ejPelea(fen,sq,me){const b=parseFen(fen),W=me==='w';return mtAtac(b,!W,sq).filter(s=>s!==sq).map(s=>arrow(s+sq,'#d0473c')).join('')+mtAtac(b,W,sq).filter(s=>s!==sq).map(s=>arrow(s+sq,'#2f9e4f')).join('')+ring(sq,'#e0a020')}
function ejPista(){if(!EJ)return;const k=EJ.k,x=EJX[k][EJ.i],st=trySt,fen=x[0]+' 0 1',me=x[0].split(' ')[1],op=me==='w'?'b':'w';EJ.mal=true;let h='',t='';
  if(EJT[k].t==='q'){if(EJ.resp)return;const sq=x[1].slice(2,4);
    if(k==='cambio'){const b=parseFen(fen),a=x[1].slice(0,2),A=plLlega(b,a),E=plLlega(b,sq);h=arrow(x[1],'#2d7fd0')+A.map(s=>dot(s,'#2f9e4f',.17)).join('')+E.map(s=>dot(s,'#d0473c',.1)).join('');t=`Puntos <b>verdes</b>: a dónde llega tu ${NAME[mtEn(b,a).toLowerCase()]}. <b>Rojos</b>: a dónde llega su ${NAME[mtEn(b,sq).toLowerCase()]}. Y cuenta las piezas de los dos: ¿alguien va ganando?`}
    else if(k==='cuenta'){h=arrow(x[1],'#2d7fd0')+ejPelea(fen,sq,me);t='Flechas <b>rojas</b>: las piezas rivales que pueden recuperar en esa casilla. <b>Verdes</b>: las tuyas que llegan a ella.'}
    else if(k==='romper'){h=arrow(x[1],'#2d7fd0')+ejPelea(fen,sq,me);t='Flechas <b>rojas</b>: lo que podrá comerse tu peón cuando avance. <b>Verdes</b>: lo tuyo que cuida esa casilla. Mira también si al avanzar dejas otra pieza sin cuidar.'}
    else{const g=new Chess(fen);mtMv(g,x[1]);view.fen=g.fen();const b=parseFen(view.fen),W=me==='w',Q=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=b[r][c],s=SQN(r,c);if(p&&(p===p.toUpperCase())===W&&p.toLowerCase()!=='k')for(const a of mtAtac(b,!W,s))Q.push(a+s)}
      h=Q.map(u=>arrow(u,'#d0473c')).join('');t='Así queda el tablero. Las flechas <b>rojas</b> son todo lo que el rival te ataca. Para cada una: ¿quién cuida esa pieza?'}
    view.arrows=h;draw();ejSay(`${EJ.q[0]}<span class="line">💡 ${t}</span>`,EJ.q[1]);return}
  if(!st||!st.ej||st.busy)return;senalFuera();st.pn++;
  if(PLK.includes(k)&&(st.toca||st.pn===1)){const P=plPista(k,st,x);st.svg=P.h;view.arrows=P.h;view.marks={};draw();ejSay(P.t,`<button data-c="ejpista">${P.b||(st.toca?'Enséñame cuál es':'Ver la jugada')}</button>`);return}
  const b=parseFen(fen),u=st.ok[0]||(()=>{const m=new Chess(fen).moves({verbose:true}).find(m=>m.san.includes('#'));return m?mtUci(m):''})(),K=kingSq(fen,me);
  if(st.pn>1){view.arrows=arrow(u,'#5b9e3a');view.marks={[u.slice(0,2)]:'sel'};draw();ejSay(`La jugada es <b>${esc(es(uciToSan(fen,u)||''))}</b> (flecha verde). Hazla y te explico por qué.`);return}
  if(k==='suelta'||k==='valor'){const Q=[...new Set(new Chess(fen).moves({verbose:true}).filter(m=>m.captured).map(m=>m.to))];h=Q.map(s=>ring(s,'#e0a020')).join('');t=k==='valor'?`En círculos, todo lo que puedes comer: ${mtY(Q.map(s=>mtNom(b,s)))}. ¿Cuál deja más ganancia?`:`En círculos, lo que puedes comer: ${mtY(Q.map(s=>mtNom(b,s)))}. ¿Cuál no cuida nadie?`}
  else if(k==='salva'){const m=legalFor(fen,op).filter(m=>m.captured).map(m=>[(()=>{const f=fen.split(' ');f[1]=op;f[3]='-';return seeGain(f.join(' '),m)})(),m]).sort((x,y)=>y[0]-x[0])[0][1];h=arrow(m.from+m.to,'#d0473c')+ring(m.to,'#e0a020');t=`El peligro está en ${m.to}: su ${NAME[m.piece]} de ${m.from} se quiere comer tu ${NAME[m.captured]}.`}
  else if(k==='salir'){h=mtAtac(b,op==='w',K).map(s=>arrow(s+K,'#d0473c')).join('');t={mueve:'Aquí lo mejor es <b>mover el rey</b>. Busca una casilla que nadie ataque.',tapa:'Aquí lo mejor es <b>tapar</b>: pon una pieza en medio de la flecha roja.',come:'Aquí lo mejor es <b>comerte la pieza</b> que da el jaque.'}[x[2]]}
  else if(k==='mate1'){const A=AIDS.escape(fen,me==='w');h=A.svg;t=A.txt}
  else if(k==='para'){const m=ejMate(fen,op);h=arrow(mtUci(m),'#d0473c')+ring(K,'#c0392b');t=`La amenaza es <b>${esc(es(m.san.replace('#','')))}</b> (flecha roja). Puedes quitarle esa casilla, comerte la pieza, tapar o darle una salida a tu rey.`}
  else if(k==='paso'){h=star(u.slice(2,4),'#e0a020')+ring(u.slice(0,2),'#2d7fd0');t='Mueve el peón del círculo a la estrella.'}
  else if(k==='corona'){h=ring(u.slice(0,2),'#2d7fd0');t='Es el peón del círculo azul.'}
  else if(k==='sacar'){h=[...new Set(st.ok.map(m=>m.slice(0,2)))].map(s=>ring(s,'#2d7fd0')).join('');t='En círculos azules, las piezas que puedes sacar ahora sin perder nada.'}
  st.svg=h;view.arrows=h;view.marks={};draw();ejSay(`${t}`,'<button data-c="ejpista">Ver la jugada</button>')}
function ejMove(from,to){const st=trySt,k=EJ&&EJ.k;if(!EJ||st.busy||st.toca)return;const g=new Chess(st.fen),mv=g.move({from,to,promotion:'q'});if(!mv){st.sel=null;view.marks={};draw();return}
  if(EJT[k].t==='e')return ejEstrella(st,g,mv);
  const x=EJX[k][EJ.i],bien=st.ok.includes(mtUci(mv))||g.in_checkmate(),me=mv.color;st.sel=null;
  view={fen:g.fen(),hl:mv,trying:false,marks:{},arrows:''};
  view.badge=sello(mv,bien);senal(bien,mv.san);if(bien){setTimeout(()=>sfx('ok'),150);let t='';
    const S=`<b>${esc(es(mv.san))}</b>`;
    if(g.in_checkmate()){const F=mtFinal(g.fen(),mv.to);view.arrows=F.cub[0].q.length||F.own.length?mtFinSvg(F):'';t=`${S} es <b>jaque mate</b>. ¿Por qué no se salva?${mtFinTxt(F)}`}
    else if(PLK.includes(k)){const [i,z]=k==='mezcla'?plIdea(x):[k,x[2]],H=plHecho(i,st.fen,mv,view.fen,z);view.arrows=H.svg;t=(k==='mezcla'?`<b>${PLT[i].n}.</b> `:'')+H.t}
    else if(k==='paso')t=`${S}: tu peón acaba en ${mv.to}, detrás del suyo, y el peón rival desaparece. Solo podías hacerlo en este momento: una jugada después ya no vale.`;
    else if(k==='corona')t=`${S}: tu peón llegó a la última fila y ahora es una <b>dama</b>.${mv.captured?` Y de paso te comes ${pz(mv.captured)}.`:''} Pasas de tener 1 punto ahí a tener 9.`;
    else t=`${S}. ${k==='salva'?ejSalvada(st.fen,mv,g.fen()):k==='para'?ejParado(st.fen,mv,g.fen(),ejMate(st.fen,me==='w'?'b':'w')):explainMove(st.fen,mtUci(mv),'me',me,'',null,null,2)}`;
    draw();animate(from,to,mv);trySt=null;ejBien(t,!st.fails&&!st.pn&&!EJ.mal);return}
  st.fails++;st.busy=true;EJ.mal=true;sfx('bad');const R=ejRefuta(st.fen,mv,g.fen(),me);if(R.u)view.arrows=arrow(R.u,'#d0473c');draw();animate(from,to,mv);
  const di=t=>ejSay(`${CO().s.no} ${t.replace(/^[a-zé]/,c=>c.toUpperCase())}`,'<button class="pri" data-c="ejvuelve">Probar otra</button><button data-c="ejpista2">Pista</button>');
  di(R.t);
  if(R.vago){const fA=g.fen(),n=st.fails;evalPos(fA,12,700).then(a=>{if(trySt!==st||st.fails!==n||!st.busy||!a||!a.pv)return;
    const l=concreteLine(st.fen,mv.san,fA,a.pv,me,st.ok.join(' ').split(' ')[0]);if(l){const u=a.pv.split(' ')[0];view.arrows=arrow(u,'#d0473c');draw();di(l)}}).catch(()=>{})}}
// qué falla en una jugada equivocada: primero lo que castiga el rival y, si no hay castigo, lo que pedía el ejercicio
function ejRefuta(fen,mv,fA,me){const k=EJ.k,g=new Chess(fA);
  if(g.in_stalemate())return {t:'dejas al rival sin jugadas y sin jaque. Es <b>ahogado</b>: empate.'};
  if(k==='mate1')return {t:mtNoMate(fA)};
  const m=g.moves({verbose:true}).find(x=>x.san.includes('#'));if(m)return {u:mtUci(m),t:`el rival juega <b>${esc(es(m.san.replace('#','')))}</b> y es <b>jaque mate</b>.`};
  if(k==='paso')return {t:'eso no es comer al paso. Tu peón tiene que ir en diagonal a la casilla vacía que el peón rival se saltó.'};
  const c=ejCae(fA)[0];if(c&&c[0]>=2){const L=lossWhy(fen,fA,c[1],mv),R=`<b>${esc(es(c[1].san))}</b>`;return {u:mtUci(c[1]),t:L?lossTxt(L,R):`el rival juega ${R} y se come ${pz(c[1].captured).replace(/^(el|la)/,'tu')}.`}}
  if(PLK.includes(k)&&k!=='mezcla'){const t=plRefuta(k,fen,mv,fA,EJX[k][EJ.i]);if(t)return {t}}
  if(k==='suelta'||k==='valor')return {t:mv.captured?`te comes ${pz(mv.captured)} (${VAL[mv.captured]}), pero hay algo mejor para comer.`:k==='valor'?'con eso no te comes nada, y hay piezas rivales para comer.':'con eso no te comes nada, y hay una pieza rival que puedes ganar gratis.'};
  if(k==='corona')return {t:'así no corona. Lleva el peón a la última fila.'};
  if(k==='sacar'&&!('nb'.includes(mv.piece)&&mv.from[1]===(me==='w'?'1':'8')))return {t:mv.piece==='p'?'mueves un peón, pero no sale ninguna pieza nueva.':mv.piece==='k'?'mueves el rey y pierdes el enroque, sin sacar ninguna pieza nueva.':mv.piece==='q'?'la dama puede esperar: si sale pronto, el rival la ataca y pierdes tiempo moviéndola.':'esa pieza ya había salido. Mueve una que siga en su casilla de inicio.'};
  return {vago:1,t:k==='salir'?'sales del jaque, pero hay una manera mejor.':k==='salva'?'así no quedas bien del todo. Hay una manera mejor de salvarla.':k==='para'?'paras ese mate, pero te cuesta demasiado. Hay una defensa mejor.':'no pierdes nada al momento, pero el rival queda mejor. Hay otra mejor.'}}
function ejVuelve(){const st=trySt;if(!st||!st.ej||!st.busy)return;SEN=null;st.busy=false;view={fen:st.fen,hl:null,trying:true,marks:{},arrows:st.svg||''};draw();const T=EJT[EJ.k];ejSay(`${st.q||T.q||'Cómetelo al paso.'}${st.q?'':`<span class="line">${T.i}</span>`}`,'<button data-c="ejpista">Pista</button>')}
function ejEstrella(st,g,mv){st.n++;st.sel=null;const f=g.fen().split(' ');f[1]='w';f[3]='-';st.fen=f.join(' ');const antes=st.S.length;st.S=st.S.filter(s=>s!==mv.to);const x=EJX[EJ.k][EJ.i];
  view={fen:st.fen,hl:mv,trying:!!st.S.length,marks:{},arrows:st.S.map(s=>star(s,'#e0a020')).join(''),badge:st.S.length<antes?sello(mv,true):null};draw();animate(mv.from,mv.to,mv);if(st.S.length<antes)setTimeout(()=>sfx('ok'),120);
  if(!st.S.length){trySt=null;senal(true,'','¡Todas las estrellas!');ejBien(st.n<=x[2]?`Todas las estrellas en ${st.n} jugadas: no se puede hacer en menos.`:`Todas las estrellas en ${st.n} jugadas. Se puede en ${x[2]}: si quieres, inténtalo otra vez.`,true);return}
  if(EJ.k==='peon'&&st.S.some(s=>+s[1]<=+mv.to[1])||!new Chess(st.fen).moves().length){view.trying=false;st.busy=true;sfx('bad');senal(false,'','Ya no llega');ejSay('El peón nunca vuelve atrás, así que ya no alcanza las estrellas que faltan. Recuerda: avanza recto y come en diagonal.','<button class="pri" data-c="ejotra">Empezar otra vez</button>')}}
// un cambio de piezas en una casilla, contado captura a captura (cada uno sigue solo si le conviene)
function ejCambio(fen,u){const g=new Chess(fen),L=[];let m=mtMv(g,u),t=VAL[m.captured],s=-1;L.push(m);
  for(;;){const c=g.moves({verbose:true}).filter(x=>x.to===m.to&&x.captured).sort((a,b)=>VAL[a.piece]-VAL[b.piece])[0];if(!c||seeGain(g.fen(),c)<0)return {L,t,c,g};const r=g.move({from:c.from,to:c.to,promotion:'q'});t+=s*VAL[r.captured];s=-s;L.push(r)}}
// por qué el cambio se para ahí (C.c: la captura que el otro prefiere no hacer)
function ejPorque(C){const l=C.L[C.L.length-1],f=C.g.fen(),b=parseFen(f),riv=C.L.length%2===1,W=C.g.turn()==='w';if(!riv)return '';
  if(C.c)return ` El rival no sigue: si se come tu ${NAME[C.c.captured]} con su ${NAME[C.c.piece]}, tú recuperas y él pierde más.`;
  const D=mtAtac(b,W,l.to);if(!D.length)return ' Y ya nadie puede recuperar en esa casilla.';
  return D.every(s=>mtEn(b,s).toLowerCase()==='k')?` Su rey no puede recuperar, porque esa casilla la cuida tu ${mtY(mtAtac(b,!W,l.to).filter(s=>s!==l.to).map(s=>mtNom(b,s)))}.`:` Su ${mtY(D.map(s=>mtNom(b,s)))} no puede recuperar: ${C.g.in_check()?'le diste jaque y primero tiene que salvar a su rey':'si se mueve, deja a su rey en jaque'}.`}
// cómo se salvó la pieza atacada
function ejSalvada(fen,mv,fA){const f=fen.split(' '),me=mv.color,op=me==='w'?'b':'w';f[1]=op;f[3]='-';const F=f.join(' '),a=legalFor(fen,op).filter(m=>m.captured).map(m=>[seeGain(F,m),m]).sort((x,y)=>y[0]-x[0])[0][1],P=`tu ${NAME[a.captured]}`,A=`su ${NAME[a.piece]} de ${a.from}`,l=ejTu(a.captured);
  if(mv.from===a.to)return `${P.replace(/^t/,'T')} estaba en peligro en ${a.to}, atacad${l==='la'?'a':'o'} por ${A}. En ${mv.to} ya no te ${l} pueden ganar.${mv.captured?` Y además te comes ${pz(mv.captured)}.`:''}${/\+/.test(mv.san)?' Encima das jaque.':''}`;
  if(mv.to===a.from)return `Te comes justo la pieza que atacaba a ${P} de ${a.to}.`;
  const B=parseFen(fA),W=me==='w';if(!mtAtac(B,!W,a.to).includes(a.from))return `Te pones en medio: ${A} ya no llega a ${P} de ${a.to}.`;
  if(mtAtac(B,W,a.to).includes(mv.to))return `Ahora tu ${mtNom(B,mv.to)} cuida a ${P} de ${a.to}: si ${A} se ${l} come, tú le devuelves el golpe.`;
  return `${P.replace(/^t/,'T')} de ${a.to} ya no se puede ganar: si ${A} se ${l} come, tú recuperas.`}
// cómo se evitó el mate m
function ejParado(fen,mv,fA,m){const S=`<b>${esc(es(m.san.replace(/[#+]/g,'')))}</b>`,g=new Chess(fA),r=g.moves({verbose:true}).find(x=>x.from===m.from&&x.to===m.to);let t=`El rival quería ${S} mate. `;
  if(!r)return t+(mv.to===m.from?'Te comiste la pieza que lo iba a dar.':g.in_check()?'Le das jaque, así que primero tiene que salvar a su rey y no le da tiempo.':'Ahora ya no puede hacer esa jugada.');
  if(!r.san.includes('+'))return t+'Ahora esa jugada ya ni siquiera es jaque.';
  g.move(r);const M=g.moves({verbose:true}),c=M.find(x=>x.to===r.to),k=M.filter(x=>x.piece==='k').map(x=>x.to);
  return t+(c?`Ahora, si la juega, te la comes con ${pz(c.piece).replace(/^(el|la)/,'tu')}.`:k.length?`Ahora, si la juega, tu rey tiene una salida: ${mtY([...new Set(k)])}.`:`Ahora, si la juega, puedes tapar con ${pz(M[0].piece).replace(/^(el|la)/,'tu')}.`)}
function ejResp(v){if(!EJ||EJ.resp||EJT[EJ.k].t!=='q')return;const k=EJ.k,x=EJX[k][EJ.i],fen=x[0]+' 0 1',me=x[0].split(' ')[1],W=me==='w',u=x[1];let bien,t='';
  view.preg=false;
  if(k==='fin'){bien=v===x[2];const S=u.slice(2,4);
    if(x[2]==='mate'){const F=mtFinal(fen,S);view.arrows=mtFinSvg(F);t=`Es <b>jaque mate</b>: está en jaque y no tiene salida.${mtFinTxt(F)}`}
    else if(x[2]==='jaque'){const M=new Chess(fen).moves({verbose:true});view.arrows=M.map(m=>arrow(mtUci(m),'#5b9e3a')).join('');t=`<b>Solo es jaque.</b> ${mtNoMate(fen).replace('Es jaque, pero ','').replace(/^./,c=>c.toUpperCase())} Le queda${M.length>1?'n '+M.length+' jugadas':' una jugada'} (flecha${M.length>1?'s':''} verde${M.length>1?'s':''}).`}
    else{const A=AIDS.escape(fen,!W);view.arrows=A?A.svg:'';t='<b>Está ahogado</b>: su rey no está en jaque, pero no tiene ninguna jugada legal. Es <b>empate</b>, aunque tengas mucha más ventaja. Antes de cada jugada en un final, mira que al rival le quede alguna.'}
    draw()}
  else if(k==='enroque'){const si=['si','torre','b1'].includes(x[2]),b=parseFen(fen),K=u.slice(0,2),Z=u.slice(2,4),corto=Z[0]==='g',f=K[1],P=(corto?'f':'d')+f,tor=(corto?'h':'a')+f,ata=q=>mtAtac(b,!W,q),qn=q=>mtY(ata(q).map(s=>'su '+mtNom(b,s))),fl=q=>ata(q).map(s=>arrow(s+q,'#d0473c')).join('')+shade(q,'#d0473c',.35);bien=v===(si?'1':'0');
    if(x[2]==='si')t='<b>Sí puedes.</b> No hay nada entre el rey y la torre, no estás en jaque y ninguna casilla por la que pasa el rey está atacada.';
    if(x[2]==='torre'){t=`<b>Sí puedes.</b> La torre de ${tor} está atacada por ${qn(tor)}, pero eso no importa: las casillas atacadas solo le importan al rey.`;view.arrows=fl(tor)}
    if(x[2]==='b1'){t=`<b>Sí puedes.</b> La casilla b${f} está atacada por ${qn('b'+f)}, pero por ahí pasa la torre, no el rey.`;view.arrows=fl('b'+f)}
    if(x[2]==='jaque'){t=`<b>No puedes.</b> Estás en jaque por ${qn(K)}. El enroque no sirve para salir del jaque.`;view.arrows=fl(K)}
    if(x[2]==='pasa'){t=`<b>No puedes.</b> El rey tendría que pasar por ${P}, y esa casilla la ataca ${qn(P)}.`;view.arrows=fl(P)}
    if(x[2]==='llega'){t=`<b>No puedes.</b> El rey acabaría en ${Z}, y esa casilla la ataca ${qn(Z)}: quedaría en jaque.`;view.arrows=fl(Z)}
    if(x[2]==='medio'){const q=(corto?['f','g']:['b','c','d']).map(c=>c+f).find(s=>mtEn(b,s));t=`<b>No puedes.</b> Entre el rey y la torre está ${mtEn(b,q)===mtEn(b,q).toUpperCase()===W?'tu':'su'} ${mtNom(b,q)}. El camino tiene que estar vacío.`;view.arrows=shade(q,'#d0473c',.35)+ring(q,'#d0473c')}
    if(si){const g=new Chess(fen),m=mtMv(g,u),a=view.arrows;view={fen:g.fen(),hl:m,trying:false,marks:{},arrows:x[2]==='si'||x[2]==='torre'?'':a};draw();animate(m.from,m.to,m)}else draw()}
  else if(k==='cuenta'){bien=v===String(x[2]);const C=ejCambio(fen,u),g=new Chess(fen),tok=++solTok;let i=0;
    t=`<b>${x[2]?'Sí te conviene':'No te conviene'}.</b> Mira el cambio completo:<ol class="thrl">${C.L.map((m,j)=>`<li>${j%2?`Él se come tu ${NAME[m.captured]} con su ${NAME[m.piece]} (−${VAL[m.captured]})`:`${j?'Tú te comes':'Te comes'} su ${NAME[m.captured]} con tu ${NAME[m.piece]} (+${VAL[m.captured]})`}.</li>`).join('')}</ol>Al final ${C.t>0?`<b>ganas ${C.t}</b>`:`<b>pierdes ${-C.t}</b>`}${C.t===1||C.t===-1?' punto':' puntos'}.${x[2]?ejPorque(C):''}`;
    const paso=()=>{if(tok!==solTok||!EJ||trySt||i>=C.L.length)return;const m=C.L[i++],r=g.move({from:m.from,to:m.to,promotion:'q'});view={fen:g.fen(),hl:r,trying:true,marks:{},arrows:''};draw();animate(r.from,r.to,r);setTimeout(paso,1100)};setTimeout(paso,150)}
  else if(k==='cambio'){const si=plSi(x[2]);bien=v===(si?'1':'0');t=plCambio(fen,u,x[2]);const g=new Chess(fen),m=mtMv(g,u);
    if(si){view={fen:g.fen(),hl:m,trying:false,marks:{},arrows:''};draw();animate(m.from,m.to,m)}else draw()}
  else if(k==='romper'){bien=v===String(x[2]);const o=plRomperT(fen,x);t=o.t;if(x[2]){view={fen:o.R.fA,hl:o.R.m,trying:false,marks:{},arrows:o.svg};draw();animate(o.R.m.from,o.R.m.to,o.R.m)}else{view.arrows=o.svg;draw()}}
  else{bien=v===String(x[2]);const g=new Chess(fen),m=mtMv(g,u),fA=g.fen(),S=`<b>${esc(es(m.san))}</b>`;let ar='';
    if(x[2]){const A=g.moves({verbose:true}).filter(y=>y.to===m.to&&y.captured).sort((a,b)=>VAL[a.piece]-VAL[b.piece])[0],h=new Chess(fA);mtMv(h,mtUci(A));const D=h.moves({verbose:true}).filter(y=>y.to===m.to).sort((a,b)=>VAL[a.piece]-VAL[b.piece])[0],l=ejTu(m.piece);
      ar=arrow(A.from+A.to,'#d0473c')+(D?arrow(D.from+D.to,'#2f9e4f'):'');t=`<b>Es segura.</b> Su ${NAME[A.piece]} de ${A.from} puede comerse tu ${NAME[m.piece]}, pero ${l} cuida tu ${D?NAME[D.piece]+' de '+D.from:'otra pieza'}: si se ${l} come, tú te comes su ${NAME[A.piece]} y ${VAL[A.piece]>VAL[m.piece]?'sales ganando':'el cambio queda igual'}.`}
    else{const c=ejCae(fA)[0][1],L=lossWhy(fen,fA,c,m),R=`<b>${esc(es(c.san))}</b>`;ar=arrow(mtUci(c),'#d0473c');t=`<b>No es segura.</b> ${L?lossTxt(L,R):`El rival juega ${R} y se come tu ${NAME[c.captured]} de ${c.to}.`}`}
    view={fen:fA,hl:m,trying:false,marks:{},arrows:ar};draw();animate(m.from,m.to,m)}
  EJ.resp=true;sfx(bien?'ok':'bad');senal(bien,'',bien?'¡Correcto!':'No es eso');ejBien(t,bien&&!EJ.mal,!bien)}
function ejBien(t,limpio,mal){const k=EJ.k,D=LS.get('ejercicios',{}),l=D[k]=D[k]||[],i=EJ.cola.shift(),id=String(i);
  if(limpio){if(!l.includes(id)){l.push(id);LS.set('ejercicios',D);if(EJT[k].t!=='e')dg('puz')}}else EJ.cola.push(i);
  const fin=!EJ.cola.length&&!ENT;entRes(limpio);
  ejSay(`${mal?CO().s.no:CO().s.ok} ${t}${limpio||ENT?'':`<span class="line">${EJ.cola.length>1?'Te lo repito más adelante para que lo hagas sin ayuda.':'Prueba a hacerlo ahora sin ayuda.'}</span>`}${fin?`<br>🏁 <b>Terminaste «${EJT[k].n}».</b>`:''}`,fin?ejFinB(k):`<button class="pri" data-c="ejsig">${limpio||EJ.cola.length>1?'Siguiente':'Repetir'}</button>`)}
function ejFinB(k){const T=EJSEC.flatMap(s=>s[1]),n=T[T.indexOf('e:'+k)+1],o=n&&ejInfo(n);return (o?`<button class="pri" data-c="ejir" data-id="${n}" title="${esc(o.n)}">Siguiente ejercicio</button>`:'')+'<button data-c="ejrep">Repetir</button>'}
// tus dos errores para hoy: cuentan más los de las últimas dos semanas, y lo que ya trabajaste en las tres últimas sesiones deja sitio a otro
function entFoco(){const C=myKinds(),R=semKinds(semGames(diaSem(13))),H=LS.get('entrenos',[]).slice(-3),
    L=Object.keys(C).filter(k=>C[k]>=2&&KINDS[k]&&!KVAGO.includes(k)&&(EJK[k]||entTema(k).length)).map(k=>[k,(C[k]+2*(R[k]||0))*Math.pow(.6,H.filter(x=>x.k===k).length)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const b=L.find(k=>k!==L[0]&&EJK[k]!==EJK[L[0]]);return L.length?b?[L[0],b]:[L[0]]:[]}
function entArma(){const F=entFoco(),L=[],usados=new Set();
  const dr=(F.map(k=>EJK[k]||'').find(x=>x[0]==='e')||(F.length?'e:segura':'e:suelta')).slice(2),hechos=LS.get('ejercicios',{})[dr]||[],T=EJX[dr].map((_,i)=>i),
    P=T.filter(i=>!hechos.includes(String(i))),R=shuffleSeed(T.filter(i=>!P.includes(i)),hashStr(dr+Date.now()));
  for(const i of [...P,...R].slice(0,3))L.push({t:'e',k:dr,i});
  const rk=p=>{const i=F.indexOf(p.kind);return i<0?9:i};
  for(const p of Object.values(LS.get('puzzles',{})).filter(p=>p.fen&&p.best&&isDue(p)).sort((a,b)=>rk(a)-rk(b)||(a.due||0)-(b.due||0)).slice(0,3))L.push({t:'p',id:p.fen});
  const lp=F.map(entTema).find(x=>x.length)||['hangingPiece','fork','mateIn1'];
  while(L.length<ENT_N-1){const p=lpPick(x=>lp.some(k=>x[4].split(' ').includes(k)),lpRating(),usados)||lpPick(()=>true,lpRating(),usados);if(!p)break;usados.add(p[0]);L.push({t:'l',id:p[0],k:lp.find(k=>p[4].split(' ').includes(k))||lpTh(p)})}
  const D=LS.get('mates',{}),sin=(l)=>MTEX[l.k].findIndex(p=>!(D[l.k]||[]).includes(p[0])),m=MATES.find(l=>sin(l)>=0)||MATES[Math.floor(Math.random()*MATES.length)],i=sin(m);
  L.push({t:'m',k:m.k,i:i>=0?i:Math.floor(Math.random()*MTEX[m.k].length)});
  return {d:today(),F,L,i:0,s:0}}
// sigue la sesión de hoy que dejaste a medias, o arma una nueva
function entAbre(){ENT=entHoy()||entArma();ENT.i=ENT.L.findIndex(x=>x.r==null);entAct=Date.now();entPaso()}
function entPaso(){const E=ENT,x=E.L[E.i];if(!x)return entFin();E.fin=false;E.nuevo=true;entGuarda();SEN=null;puzGrupo=puzTema=puzKind=LPG='';
  if(x.t==='e'&&EJX[x.k]&&EJX[x.k][x.i]){EJ={k:x.k,cola:[x.i],rep:false};
    if(PLE[x.k]&&!(LS.get('ejercicios',{})[x.k]||[]).length&&!E.L.slice(0,E.i).some(y=>y.k===x.k))plEjemplo(x.k);else ejPone();return}
  if(x.t==='p'){const p=LS.get('puzzles',{})[x.id];if(p)return puzAbre(p)}
  if(x.t==='l'){const p=LP.find(p=>p[0]===x.id);if(p){const st=lpStart(p,'ent'),T=LPT[x.k];
    LPH.ent.say(`${T?`<span class="line">${T[1]} ${T[0]}: ${T[2]}</span><br>`:''}Juegan ${st.lp.me==='w'?'blancas':'negras'}. Encuentra la mejor jugada.`);return}}
  if(x.t==='m'&&MTEX[x.k]&&MTEX[x.k][x.i])return mtStart(x.k,x.i);
  E.L.splice(E.i,1);entPaso()}
// un paso resuelto: bien = sin fallos ni pistas
function entRes(bien){if(!entMio()||ENT.fin)return;ENT.L[ENT.i].r=bien?1:0;ENT.fin=true;entGuarda()}
function entSig(){const E=ENT;if(!E)return entAbre();if(!E.fin)return;E.i++;
  // a los 10 minutos se salta directo al mate del final
  const q=E.L.length-1;if(!E.rep&&E.s>=ENT_S&&E.i<q){E.L.splice(E.i,q-E.i);E.tope=true}
  entPaso()}
// ¿lo que se va a pintar es de la sesión? Si la pantalla anterior ya no era suya, te fuiste a otra cosa
function entMio(){if(!ENT)return false;if(!ENT.nuevo&&!$('coach').querySelector('.enth'))ENT=null;return !!ENT}
function entCab(){const E=ENT,x=E.L[E.i],n=E.L.length,pr=E.i===0||E.L[E.i-1].t!==x.t,k=E.F[0],m=Math.floor(E.s/60);E.nuevo=false;let t='';
  if(E.tope&&x.t==='m')t='Ya van 10 minutos: terminamos con el mate.';
  else if(!E.rep&&pr&&!E.fin)t=x.t==='e'?(k=>k?`Porque ${entVeces(k)}: ${KINDS[k][0].toLowerCase()}.`:'Para calentar.')(E.F.find(f=>EJK[f]==='e:'+x.k)):x.t==='p'?'Posiciones de tus propias partidas en las que te equivocaste.':x.t==='l'?(k&&entTema(k).includes(x.k)?'Posiciones nuevas para practicar lo mismo.':'Posiciones nuevas, de tu nivel.'):'';
  return `<div class="enth"><div><b>${E.rep?'Otra vez':ENTB[x.t]}</b><span>${E.i+1} de ${n}${m?` · ${m} min`:''}</span></div><div class="entp" role="img" aria-label="Paso ${E.i+1} de ${n}">${E.L.map((y,i)=>`<i class="${y.r===1?'ok':y.r===0?'no':''}${i===E.i?' ya':''}"></i>`).join('')}</div>${t?`<small>${t}</small>`:''}</div>`}
function entBot(b){if(ENT.fin)return `<button class="pri" data-c="entsig">${ENT.i===ENT.L.length-1?'Ver cómo te fue':'Siguiente'}</button>`;
  const d=document.createElement('div');d.innerHTML=b||'';d.querySelectorAll('button').forEach(x=>{if(!ENTOK.has(x.dataset.c))x.remove()});return d.innerHTML}
function entFin(){const E=ENT,n=E.L.length,ok=E.L.filter(x=>x.r===1).length,min=Math.max(1,Math.round(E.s/60)),H=LS.get('entrenos',[]),ant=H[H.length-1];ENT=null;SEN=null;trySt=null;
  if(!n){draw();return}
  entUlt=E.L.filter(x=>x.r===0).map(({r,...x})=>x);if(!E.rep){LS.set('entrenoHoy',null);H.push({id:Date.now(),d:E.d,ok,n,k:E.F[0]||'',s:E.s});LS.set('entrenos',H.slice(-60))}
  const C={};for(const x of entUlt)C[entNom(x)]=(C[entNom(x)]||0)+1;const mal=Object.entries(C).map(([t,c])=>`<br>• ${t}${c>1?` (${c})`:''}`).join('');
  if(view)view.trying=false;draw();sfx('ok');
  puzSay(`🏁 <b>${E.rep?'Repaso terminado':'¡Entrenamiento terminado!'}</b><br>${ok===n?(n>1?`Resolviste los ${n} a la primera`:'Resuelto a la primera'):`Resolviste ${ok} de ${n} a la primera`}${E.rep?'':`, en ${plur(min,'minuto','minutos')}`}.${!E.rep&&ant&&ant.n?` <span class="line">La vez anterior: ${ant.ok} de ${ant.n}.</span>`:''}${mal?`<div class="pzw"><b>Lo que más te costó:</b>${mal}</div>`:''}${E.F[0]?`<div class="pzw"><b>Para tu próxima partida:</b> ${KINDS[E.F[0]][1]}</div>`:''}`,
    `<button class="pri" data-c="tplay">Jugar una partida</button>${entUlt.length?`<button data-c="entrep">Repetir ${entUlt.length>1?`los ${entUlt.length} que costaron`:'el que costó'}</button>`:''}<button data-c="entreno">Otro entrenamiento</button>`)}
// te vas a otra cosa: la sesión queda guardada para seguirla hoy
function entFuera(avisa){const E=ENT;if(!E)return;entGuarda();ENT=null;if(avisa&&!E.rep&&entHoy())toast('Tu entrenamiento quedó guardado. Puedes seguirlo desde Inicio.')} // puntos de probabilidad de ganar que puede costar una idea frente a la mejor jugada
async function plIdeas(fen,me){const W=me==='w',op=W?'b':'w',b=parseFen(fen),es_=await getEngines(),E=es_[0],g=new Chess(fen),v=x=>winPct(toCp(x,true)),X=await E.eval(fen,13,1500,12),C=(X.cands||[]).filter(c=>c&&c.sc);if(!C.length)return null;
  const best=v(C[0].sc),val=new Map(C.map(c=>[c.m,best-v(c.sc)])),legal=g.moves({verbose:true});
    const ok=u=>val.has(u)&&val.get(u)<=GV_MAX,I=[],f=fen.split(' ');f[1]=op;f[3]='-';
  const peligro=g.in_check()?null:(()=>{try{return ejCae(f.join(' '))[0]||null}catch(e){return null}})(),premio=ejCae(fen).find(x=>ok(mtUci(x[1])));
  if(peligro)I.push({n:'Primero, el peligro',t:`El rival amenaza comerse ${pz(peligro[1].captured).replace(/^(el|la)/,'tu')} de ${peligro[1].to} con ${pz(peligro[1].piece).replace(/^(el|la)/,'su')}. Arregla eso antes de pensar en un plan: muévela, protégela o contesta con una amenaza mayor.`,svg:arrow(mtUci(peligro[1]),'#d0473c')+ring(peligro[1].to,'#e0a020')});
  if(premio)I.push({n:'Hay algo que ganar',t:'Antes del plan, mira tus capturas: hay una que te conviene. ¿Qué pieza suya está mal defendida?',svg:''});
  // sacar lo que falta
  const hm=W?'1':'8',casa=[...plMenores(b,W)].filter(s=>s[1]===hm&&(mtEn(b,s).toLowerCase()==='n'?'bg':'cf').includes(s[0])),K=kingSq(fen,me),der=f=>W?/[KQ]/.test(fen.split(' ')[2]):/[kq]/.test(fen.split(' ')[2]);
  if(casa.length||K[0]==='e'&&der())I.push({n:'Termina de sacar tus piezas',t:`${casa.length?`Todavía no ${casa.length>1?'han':'ha'} salido ${mtY(casa.map(s=>plTu(b,s)))}.`:''}${K[0]==='e'&&der()?' Tu rey sigue en el centro: enroca antes de abrir el juego.':''} Un plan funciona mejor con todas las piezas ayudando.`,svg:casa.map(s=>ring(s,'#2d7fd0',.43)).join('')+(K[0]==='e'?ring(K,'#e0a020',.43):'')});
  // tu ruptura. El motor solo devuelve las 12 mejores jugadas, así que cada avance se mira aparte
  const orden=u=>'decfbg'.indexOf(u[2]),QR=plRompen(fen,me).sort((p,q)=>orden(p)-orden(q)).slice(0,4).map(u=>({u})),hh=x=>{const m=new Chess(fen).move({from:x.u.slice(0,2),to:x.u.slice(2,4)}),h=new Chess(fen);h.move(m);return h.fen()};
  for(const x of QR){const y=await E.eval(hh(x),13,450);x.pv=y&&y.pv;x.d=y&&y.sc?best-(100-v(y.sc)):99}
  const Q=QR.map(x=>({...plRompe(fen,x.u,x.pv),d:x.d})).filter(R=>R.m&&!(R.d<=GV_RUP&&R.cae)).sort((p,q)=>p.d-q.d),R=Q[0],def='La <b>ruptura</b> es el avance de peón que choca con los suyos y abre el tablero.';
  // con el centro cerrado: un peón que aún no puede avanzar porque lo tapa una pieza tuya
  const cerrado=[...'cde'].filter(k=>plPeones(b,W).some(s=>s[0]===k&&mtEn(b,k+(+s[1]+(W?1:-1)))===(W?'p':'P'))).length>1;
  const tapa=(()=>{if(!cerrado)return null;for(const k of 'fdce'){const p=k+(W?2:7),q=k+(W?3:6),z=k+(W?4:5);if(mtEn(b,p)!==(W?'P':'p')||!plMio(b,q,W)||mtEn(b,z)||!'nb'.includes(mtEn(b,q).toLowerCase()))continue;
    const ch=(()=>{const B=b.map(l=>l.slice()),ix=s=>[8-s[1],s.charCodeAt(0)-97],[r0,c0]=ix(p),[r1,c1]=ix(z);B[r0][c0]=null;B[r1][c1]=W?'P':'p';return plChoca(B,z,W)})();
    if(ch.length&&legal.some(m=>m.from===q&&ok(mtUci(m))))return {p,q,z,ch}}return null})();
  if(tapa&&!(R&&R.d<=1))I.push({n:'Prepara tu ruptura',t:`${def} La tuya sería llevar el peón de ${tapa.p} a <b>${tapa.z}</b>, donde choca con ${mtY(tapa.ch.map(s=>plSu(b,s)))}. <b>¿Qué falta?</b> ${plMay(plTu(b,tapa.q))} le tapa el camino. Busca una buena casilla para esa pieza y luego avanza el peón.`,svg:arrow(tapa.p+tapa.z,'#e0a020')+ring(tapa.q,'#d0473c',.43)+tapa.ch.map(s=>ring(s,'#d0473c',.43)).join('')});
  else if(R){const p=`${def} La tuya es <b>${esc(es(R.m.san))}</b>: choca con ${mtY(R.ch.map(s=>plSu(b,s)))}.`;
    if(R.d<=GV_RUP)I.push({n:'Tu ruptura: ya puedes',t:`${p} <b>¿Cuándo?</b> Ya está preparada. ${plCambia(R)}`,svg:plSvgR(R)});
    else{let w=R.cae?plNoRompe(fen,R):'';const z=!w&&R.tras&&ejCae(R.tras)[0];if(z)w=`Si se cambian los peones en ${R.t}, el rival se come después ${pz(z[1].captured).replace(/^(el|la)/,'tu')} de ${z[1].to}.`;if(!w){try{w=await pzFallo(fen,R.m.san,me,C[0].m,X.pv)}catch(e){}const sol=es(uciToSan(fen,C[0].m)||'').replace(/[+#]/g,'');if(!w||!/pierdes|horquilla|mate/.test(w)||/^(Esa jugada no es mala|No pierdes nada)/.test(w)||w.replace(/<[^>]+>/g,'').includes(sol))w=''}
      I.push({n:'Tu ruptura: todavía no',t:`${p} <b>¿Cuándo?</b> Todavía no. ${w?`${plMay(w)} Prepárala antes: arregla eso y entonces sí, rompe.`:'No pierdes nada al momento, pero ahora mismo hay jugadas mejores. Mejora antes tus otras piezas y vuelve a mirarla dentro de unas jugadas.'}`,svg:arrow(R.u,'#e0a020')+(R.cae?arrow(mtUci(R.cae[1]),'#d0473c'):'')})}}
  // columna abierta
  const P=[...plPeones(b,true),...plPeones(b,false)].map(s=>s[0]),ab=[...'abcdefgh'].filter(k=>!P.includes(k)&&!findP(b,W?'R':'r').some(s=>s[0]===k)),tc=ab.filter(k=>legal.some(m=>m.piece==='r'&&m.to[0]===k&&ok(mtUci(m))));
  if(tc.length)I.push({n:'Una torre a la columna abierta',t:`La columna <b>${tc[0]}</b> no tiene peones. Una torre ahí llega hasta el otro lado del tablero.`,svg:plCol(tc[0]).map(s=>shade(s,'#2f9e4f',.35)).join('')});
  // casilla fuerte
  const cf=legal.find(m=>m.piece==='n'&&!m.captured&&plFila(m.to,W)>=3&&plFila(m.to,W)<=5&&plCuida(b,m.to,W).filter(q=>q!==m.from).length&&!plEcha(b,m.to,W).length&&ok(mtUci(m)));
  if(cf){const V=plVe('fuerte',fen,cf.to);I.push({n:'Una casilla fuerte',t:`${V.t} Es un gran sitio para tu caballo de ${cf.from}.`,svg:V.svg})}
  // peor pieza
  const M=plMenores(b,W).filter(s=>!casa.includes(s)&&!(mtEn(b,s).toLowerCase()==='n'&&plFila(s,W)>=2&&'cdef'.includes(s[0]))).map(s=>[plLlega(b,s).length,s]).sort((p,q)=>p[0]-q[0]);
  for(const [n,s] of M.slice(0,2)){if(n>4)break;const mj=legal.find(m=>m.from===s&&!m.captured&&ok(mtUci(m))&&(()=>{const h=new Chess(fen);h.move({from:m.from,to:m.to});return plLlega(parseFen(h.fen()),m.to).length>=n+2})());
    if(mj){I.push({n:'Mejora tu peor pieza',t:`${plMay(plTu(b,s))} solo llega a ${plN(n)}. Búscale un sitio donde haga más: tiene una buena jugada ahora mismo.`,svg:ring(s,'#d0473c',.43)+plLlega(b,s).map(q=>dot(q,'#d0473c',.13)).join('')});break}}
  // su peón débil
  const D=plPeones(b,!W).filter(s=>!plApoyo(b,s,!W).length&&plFila(s,!W)<=4&&plFila(s,!W)>=2),dj=D.map(s=>[s,legal.find(m=>m.piece!=='p'&&m.piece!=='k'&&!m.captured&&ok(mtUci(m))&&(()=>{const h=new Chess(fen);h.move({from:m.from,to:m.to});return mtAtac(parseFen(h.fen()),W,s).includes(m.to)})())]).find(x=>x[1]);
  if(dj)I.push({n:'Su punto débil',t:`${plVe('debil',fen,dj[0]).t} Puedes sumar un atacante ahora mismo.`,svg:ring(dj[0],'#d0473c',.43)});
  // la ruptura del rival
  const rv=plRompen(fen,op).map(u=>{const [a,z]=[u.slice(0,2),u.slice(2,4)],m=legalFor(fen,op).find(x=>x.from===a&&x.to===z);return {u,m}}).filter(x=>x.m&&'cdef'.includes(x.u[2])).filter(x=>{const h=new Chess();return h.load(f.join(' '))&&h.move({from:x.u.slice(0,2),to:x.u.slice(2,4)})&&!(ejCae(h.fen())[0])}).sort((p,q)=>orden(p.u)-orden(q.u))[0];
  if(rv)I.push({n:'Su ruptura',t:`El rival también tiene la suya: <b>${esc(es(rv.m.san))}</b> (flecha roja). Si la hace, se abrirá el juego. Antes de cada jugada, mira si ya le conviene, y ten a tu rey seguro.`,svg:arrow(rv.u,'#d0473c')});
  if(!I.length)I.push({n:'Juega tranquilo',t:'Ahora no hay una idea que destaque. Mira qué pieza tuya hace menos y acércala al centro, sin dejar nada sin defensa.',svg:''});
  return I}
// ¿terminó la apertura? Ya no hay teoría, el rey está a salvo (o es tarde) y no queda más de una pieza por salir
function plFinAp(G){if(!G||G.lesson||G.retry||G.online||G.variant||G.over||G.plv||G.fen0!==new Chess().fen()||G.sans.length<14||G.sans.length>44)return false;
  if(G.ac&&G.ac.st==='si'&&G.ac.fin==null)return false;
  let t=OT;const g=new Chess();for(const s of G.sans){const m=g.move(s);if(!m)return false;t=t&&t.ch[mtUci(m)]}if(t&&kids(t).length)return false;if(g.in_check())return false;
  const b=parseFen(G.fen),W=G.color==='w',hm=W?'1':'8',casa=plMenores(b,W).filter(s=>s[1]===hm&&(mtEn(b,s).toLowerCase()==='n'?'bg':'cf').includes(s[0])).length,K=kingSq(G.fen,G.color);
  return G.sans.length>=24||casa<=1&&K[0]!=='e'}
async function planVivo(){const G=game;if(!G||G.over||G.online||G.lesson)return;const fen=G.fen;if(G.busy||new Chess(fen).turn()!==G.color){toast('Espera a que te toque mover');return}
  if(G.plan&&G.plan.fen===fen){plPinta(0);return}
  if(G.evFen===fen&&G.evP){try{await G.evP}catch(e){}}if(game!==G||G.fen!==fen||G.busy)return;
  const base=(G.say&&G.say[0]||'').replace(/<div class="ghint">[\s\S]*?<\/div>/g,'').replace(PL_AV,'');gameSay(`${base}<div class="ghint">Estoy mirando tu posición…</div>`,gameBtns());
  let I=null;try{I=await plIdeas(fen,G.color)}catch(e){}
  if(game!==G||G.fen!==fen||G.busy||G.over)return;if(!I){gameSay(`${base}<div class="ghint">Ahora no pude mirar tu posición. Pulsa «Plan» otra vez.</div>`,gameBtns());return}
  G.plan={fen,I};plPinta(0)}
function plPinta(i){const G=game,P=G&&G.plan;if(!P||P.fen!==G.fen||G.over||G.busy)return;const o=P.I[i],n=P.I.length;if(!o)return;if(LV)lvBack();
  view.arrows=o.svg;view.marks={};draw();const base=(G.say&&G.say[0]||'').replace(/<div class="ghint">[\s\S]*?<\/div>/g,'').replace(PL_AV,'');
  gameSay(`${base}<div class="ghint"><b>${n>1?`Tu plan · ${i+1} de ${n}`:'Tu plan'}</b><span class="acb">${i<n-1?`<button type="button" class="small pri" data-c="gplx" data-i="${i+1}">Siguiente: ${P.I[i+1].n.toLowerCase()}</button>`:''}${i?`<button type="button" class="small" data-c="gplx" data-i="${i-1}">Anterior</button>`:''}</span><b>${o.n}.</b> ${o.t}</div>`,gameBtns());
  const sy=$('coach').querySelector('.say'),bx=sy&&sy.querySelector('.ghint');if(bx)sy.scrollTop+=bx.getBoundingClientRect().top-sy.getBoundingClientRect().top-6}
// resultados del explorador de Lichess guardados en el navegador: sirven sin token o sin internet
function exPGet(k){try{const D=JSON.parse(localStorage.getItem('exGuardado')||'{}');return D[k]?D[k].j:null}catch(e){return null}}
function exPPut(k,j){try{const D=JSON.parse(localStorage.getItem('exGuardado')||'{}');D[k]={t:Date.now(),j:{white:j.white,draws:j.draws,black:j.black,opening:j.opening,moves:(j.moves||[]).slice(0,12).map(m=>({uci:m.uci,san:m.san,white:m.white,draws:m.draws,black:m.black,averageRating:m.averageRating}))}};
  const ks=Object.keys(D);if(ks.length>500)ks.sort((a,b)=>D[a].t-D[b].t).slice(0,ks.length-500).forEach(x=>delete D[x]);localStorage.setItem('exGuardado',JSON.stringify(D))}catch(e){}}
