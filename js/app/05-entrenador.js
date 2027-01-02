function pawnFlaws(fen,me){const b=parseFen(fen),F={};for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=b[r][c];if(p&&p.toLowerCase()==='p'&&sideOf(p)===me)F[c]=(F[c]||0)+1}
  let iso=[],dbl=[];for(const c in F){const cc=+c;if(F[c]>1)dbl.push('abcdefgh'[cc]);if(!F[cc-1]&&!F[cc+1])iso.push('abcdefgh'[cc])}return {iso,dbl}}
function kingSq(fen,c){const b=parseFen(fen);for(let r=0;r<8;r++)for(let k=0;k<8;k++)if(b[r][k]===(c==='w'?'K':'k'))return SQN(r,k);return null}
// ¿posición tranquila? sin jaque ni capturas que ganen algo: solo ahí se puede contar el material sin quedarse a mitad de un cambio
function quietPos(fen){const g=new Chess(fen);return !g.in_check()&&!g.moves({verbose:true}).some(m=>m.promotion||m.captured&&seeGain(fen,m)>0)}
// línea del motor jugada a jugada. L[k].d = material ganado (+) o perdido (-) por "me"; e = última posición tranquila (-1 si no hay)
function lineMat(fen,pv,me){const g=new Chess(fen),s=me==='w'?1:-1,m0=matNow(fen),L=[];let mate=-1;
  for(const u of String(pv||'').split(' ').filter(Boolean).slice(0,14)){const m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)break;
    L.push({m,d:s*(matNow(g.fen())-m0),fen:g.fen()});if(g.in_checkmate()){mate=L.length-1;break}}
  let e=mate>=0?mate:L.length-1;if(mate<0)while(e>=0&&!quietPos(L[e].fen))e--;
  return {L,e,mate,d:e>=0?L[e].d:0}}
// jugada en que el balance pasa a cumplir ok(d) y ya no deja de cumplirlo (lo que baja y sube a mitad de un cambio posterior no cuenta)
function lineFrom(A,ok){let at=A.e;for(let j=A.e-1;j>=0;j--){if(ok(A.L[j].d))at=j;else if(quietPos(A.L[j].fen))break}return at}
// qué pierde un bando y qué se lleva a cambio (los cambios iguales se anulan): [perdido, ganado] en palabras
function lineSwap(ms,me){const A=ms.filter(m=>m.captured&&m.color!==me).map(m=>m.captured),B=ms.filter(m=>m.captured&&m.color===me).map(m=>m.captured);
  for(const t of A.slice()){const j=B.indexOf(t);if(j>=0){B.splice(j,1);A.splice(A.indexOf(t),1)}}
  const N=['','un','dos','tres','cuatro'],PL={p:'peones',n:'caballos',b:'alfiles',r:'torres',q:'damas'};
  return [A,B].map(a=>{const c={};for(const t of a)c[t]=(c[t]||0)+1;return Object.entries(c).sort((x,y)=>VAL[y[0]]-VAL[x[0]]).map(([t,n])=>n>1?`${N[n]||n} ${PL[t]}`:(t==='q'||t==='r'?'una ':'un ')+NAME[t]).join(', ').replace(/, ([^,]*)$/,' y $1')})}
// ¿tu jugada pierde material DE VERDAD y por culpa suya? Cuenta también lo que te comiste con ella, exige que dure hasta una posición
// tranquila, que pase pronto (en 3 jugadas del rival) y que la mejor jugada no perdiera lo mismo. null si no
function realLoss(fenB,mv,fenA,pvA,pvB,me){const A=lineMat(fenA,pvA,me);if(A.mate>=0)return null;if(A.e<0)return null;
  const c0=mv.captured?VAL[mv.captured]:0,net=c0+A.d;if(net>-1)return null;
  if(pvB){const B=lineMat(fenB,pvB,me);if(B.mate<0&&B.e>=0&&B.d<=net)return null}
  const at=lineFrom(A,d=>c0+d<=-1);if(at>5||!A.L[at].m.captured||A.L[at].m.color===me)return null;
  let q=at;while(q<A.e&&!quietPos(A.L[q].fen))q++;
  const m=A.L[at].m,ms=A.L.slice(0,q+1).map(x=>x.m),[lost,won]=lineSwap([mv,...ms],me),n=c0+A.L[q].d;
  return {at,net:n,m,free:!c0&&ms.filter(x=>x.captured).length===1&&VAL[m.captured]===-n,
    tot:lost?`contando todos los cambios, pierdes ${lost}${won?` a cambio de ${won}`:''}`:`al terminar los cambios te falta ${matWord(-n)}`}}
// true si la línea acaba (en posición tranquila) sin que pierdas nada con tu jugada
function noLoss(mv,fenA,pv,me){const A=lineMat(fenA,pv,me);return A.mate<0&&A.e>=0&&(mv.captured?VAL[mv.captured]:0)+A.d>=0}
// línea concreta: "si juegas X, él responde Y, tú Z, y con W se come tu peón de b4"
function concreteLine(fenB,mySan,fenA,pv,me,pvB){const mv=new Chess(fenB).move(mySan);if(!mv||!pv)return '';
  const M=lineMat(fenA,pv,me),mate=M.mate>=0&&M.L[M.mate].m.color!==me,R=mate?null:realLoss(fenB,mv,fenA,pv,pvB,me);if(!mate&&(!R||!R.at))return ''; // si se la come en la siguiente, ya lo cuenta liveWhy
  const at=mate?M.mate:R.at,L=M.L.slice(0,at+1).map(x=>x.m),rivN=L.filter(m=>m.color!==me).length,U=[lvUci(fenB,mySan),...L.map(m=>m.from+m.to+(m.promotion||''))];
  const part=(m,k)=>`${m.color===me?'tú':(k===0?'él responde':'él')} ${lvMove(fenB,U.slice(0,k+2),es(m.san))}`;
  const pre=`🔎 Si juegas ${lvMove(fenB,U.slice(0,1),es(mySan))}, `;
  if(mate)return `<span class="cline">${pre}${L.map(part).join(', ')}… y te da <b>jaque mate</b>${rivN>1?` en ${rivN} jugadas`:''}.</span>`;
  const f='qr'.includes(R.m.captured),en=R.m.flags.includes('e')?R.m.to[0]+R.m.from[1]:R.m.to;
  const cap=lvMove(fenB,U,es(R.m.san)),vic=`se come tu ${NAME[R.m.captured]} de ${en}`;
  return `<span class="cline">${pre}${L.slice(0,-1).map(part).join(', ')} y con ${cap} ${vic}`
    +(R.free?` y no ${f?'la':'lo'} recuperas`:`: ${R.tot}`)+'.</span>'}
// qué tiene de malo TU jugada aunque no pierda material: solo cosas que se comprueban en el tablero
function moveFlaws(fenB,fenA,mv,me,best){const Bb=XB(fenB),Ba=XB(fenA),R=[],weak=[],hm=me==='w'?'1':'8',nMove=+fenB.split(' ')[5]||1;
  const fem=t=>t==='q'||t==='r',can=(f,a,b)=>legalFor(f,me).some(m=>m.from===a&&m.to===b),bm=best&&new Chess(fenB).move({from:best.slice(0,2),to:best.slice(2,4),promotion:'q'});
  const cr=f=>{const c=f.split(' ')[2];return me==='w'?/[KQ]/.test(c):/[kq]/.test(c)};
  if(!/[kq]/.test(mv.flags)&&cr(fenB)&&!cr(fenA)&&'kr'.includes(mv.piece))R.push(['king',`al mover ${mv.piece==='k'?'el rey':'esa torre'} ya no puedes enrocar, y tu rey se queda en el centro`]);
  // le quitas al caballo su casilla natural
  for(const [a,b] of [['b','c'],['g','f']]){const h=a+hm,t=b+(me==='w'?'3':'6'),n=Ba[h];
    if(mv.to===t&&n&&n.type==='n'&&n.color===me&&can(fenB,h,t)){const o=(a==='b'?'d':'e')+(me==='w'?'2':'7'),ok=can(fenA,h,o); // el caballo casi siempre puede salir por d2/e2: no exagerar
      weak.push(['block',`tu ${NAME[mv.piece]} ocupa ${t}, la casilla más natural para tu caballo de ${h}: `+(ok?`todavía puede salir por ${o}`:'ahora le costará más salir')])}}
  // le tapas el camino a una pieza tuya
  const blk=Object.keys(Ba).filter(q=>q!==mv.to&&Ba[q].color===me&&'bqr'.includes(Ba[q].type)&&Bb[q]).map(q=>[q,xAtt(Bb,q).length,xAtt(Ba,q).length]).filter(x=>x[1]-x[2]>=3).sort((a,b)=>(b[1]-b[2])-(a[1]-a[2]))[0];
  if(blk)R.push(['block',`tu ${NAME[mv.piece]} le tapa el camino a tu ${NAME[Ba[blk[0]].type]} de ${blk[0]}, que antes llegaba a ${blk[1]} casillas y ahora solo a ${blk[2]}`]);
  if('nbrq'.includes(mv.piece)&&!mv.captured){const a=xAtt(Bb,mv.from).length,b=xAtt(Ba,mv.to).length;
    if(a-b>=3)R.push(['passive',`tu ${NAME[mv.piece]} queda peor en ${mv.to}: ahí controla ${b} casilla${b===1?'':'s'} y en ${mv.from} controlaba ${a}`])}
  // no sacas ninguna pieza y la mejor jugada sí lo hacía
  const dev=m=>m&&('nb'.includes(m.piece)&&m.from[1]===hm||/[kq]/.test(m.flags));
  if(nMove<=14&&!mv.captured&&!dev(mv)&&dev(bm)){const q=['b','c','f','g'].map(c=>c+hm).filter(x=>Ba[x]&&Ba[x].color===me&&'nb'.includes(Ba[x].type)).map(x=>`tu ${NAME[Ba[x].type]} de ${x}`);
    if(q.length)R.push(['dev',`esta jugada no saca ninguna pieza, y todavía tienes sin mover ${q.length>1?q.slice(0,-1).join(', ')+' y '+q[q.length-1]:q[0]}`])}
  return [...R,...weak].slice(0,2)}
// lo que te dejaba ganar el rival y no ganaste (en palabras: "un caballo"); '' si no había nada claro. pvA: la línea tras tu jugada ('' si no se sabe)
function missGain(fenB,mv,fenA,pvB,pvA,me){const B=lineMat(fenB,pvB,me);if(B.mate>=0||B.e<0||B.d<1)return '';
  let net=mv.captured?VAL[mv.captured]:0;if(pvA){const A=lineMat(fenA,pvA,me);if(A.mate>=0||A.e<0)return '';net+=A.d}
  if(B.d-net<1)return '';const at=lineFrom(B,d=>d>=1);if(at>4)return '';
  let q=at;while(q<B.e&&!quietPos(B.L[q].fen))q++;
  const [won,lost]=lineSwap(B.L.slice(0,q+1).map(x=>x.m),me==='w'?'b':'w');return won?won+(lost?` a cambio de ${lost}`:''):''}
// la mejor jugada, ¿ya no se puede hacer (o pierde algo) después de la respuesta del rival? {san, rival, n: lo que perdería, by: quién la ataca, occ: el rival ocupa la casilla}
function lateMove(fenB,mv,fenA,best,reply,me){if(!best||!reply)return null;const U=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
  const g=new Chess(fenB),b=g.move(U(best));if(!b||b.piece!=='p'||b.captured||b.san.includes('+')||b.from===mv.from)return null; // solo avances de peón: ahí es donde cuenta llegar antes
  // pérdida en esa casilla si el rival captura ahí
  const cost=f=>Math.max(0,...new Chess(f).moves({verbose:true}).filter(m=>m.to===b.to&&m.captured).map(m=>seeGain(f,m)));
  if(cost(g.fen())>0)return null;
  const h=new Chess(fenA),r=h.move(U(reply));if(!r||h.in_check())return null;
  if(r.to===b.to)return {san:b.san,rival:r.san,occ:true};
  // también tenía que ser buena después de tu jugada: si no, lo que falló no fue el momento
  const x=h.move(U(best));if(!x)return null;const n=cost(h.fen());if(n<1)return null;
  const B=XB(h.fen()),by=xInfo(B,b.to).A.map(q=>`su ${NAME[B[q].type]} de ${q}`);return {san:b.san,rival:r.san,n,by}}
function lateTxt(L){const S=`<b>${esc(es(L.san))}</b>`;
  return `dejas pasar el momento de jugar ${S}: `+(L.occ?`el rival se adelanta y ocupa esa casilla con <b>${esc(es(L.rival))}</b>`:`si el rival juega <b>${esc(es(L.rival))}</b>, ${S} ya perdería ${L.n===1?'ese peón':matWord(L.n)}, porque lo atacaría${L.by.length>1?'n':''} ${L.by.length>1?L.by.slice(0,-1).join(', ')+' y '+L.by[L.by.length-1]:L.by[0]}`)}
// tipo de una jugada mala que no pierde material: ¿qué fue lo que falló? ('' si no hay una causa clara)
function calmKind(fenB,mv,fenA,before,after,me){const s=me==='w'?1:-1,mt=x=>x&&x.sc&&x.sc.t==='mate'&&Math.sign(x.sc.v)===s;
  if(mt(before)&&!mt(after)&&!/#/.test(mv.san))return 'mateMiss';
  if(before&&before.pv&&missGain(fenB,mv,fenA,before.pv,after&&after.pv,me))return 'missWin';
  if(before&&after&&lateMove(fenB,mv,fenA,before.best,after.best,me))return 'late';
  const F=moveFlaws(fenB,fenA,mv,me,before&&before.best);return F.length?F[0][0]:''}
// por qué la otra jugada era mejor: lo que gana, lo que prepara o lo que hace en el tablero (empieza en minúscula, sin punto final)
function bestIdea(fenB,best,pvB,me,prev,lossMine){const U=String(pvB||'').split(' ').filter(Boolean),g=new Chess(fenB),b=g.move({from:best.slice(0,2),to:best.slice(2,4),promotion:best[4]||'q'});if(!b)return '';
  const out=[],low=t=>t.replace(/^\s*Además /,'').replace(/^(<b>)?([A-ZÁÉÍÓÚ])/,(m,a,c)=>(a||'')+c.toLowerCase()).replace(/\.\s*$/,'');
  const B=U[0]===best?lineMat(fenB,pvB,me):null;
  if(B&&B.mate>=0&&B.L[B.mate].m.color===me){const n=B.mate/2+1;return n===1?'es jaque mate':`lleva a jaque mate en ${n} jugadas`}
  // gana material unas jugadas después
  let t='';try{t=explainMove(fenB,best,'me',me,'',prev||null,null,lossMine?1:2)}catch(e){}
  if(B&&B.e>0&&B.d>=1&&!b.captured){const at=lineFrom(B,d=>d>=1),m=B.L[at].m;
    if(at>0&&at<=4&&m.color===me&&m.captured){const [won,lost]=lineSwap(B.L.slice(0,B.e+1).map(x=>x.m),me==='w'?'b':'w');
      if(won)out.push(`si el rival contesta ${B.L.slice(1,at).map((x,k)=>`${k%2?'tú juegas ':k?'él ':''}${lvMove(fenB,U.slice(0,k+2),es(x.m.san))}`).join(', ')}, juegas ${lvMove(fenB,U.slice(0,at+1),es(m.san))} y te comes su ${NAME[m.captured]}: acabas ganando ${won}${lost?` a cambio de ${lost}`:''}`)}}
  // prepara una jugada que antes no se podía hacer
  if(!out.length&&B&&!/^(Salvas|Proteges|Pones a salvo|Atacas|Amenazas|Das jaque|Sales|Sacas a tu rey|Enrocas|Te comes|Recuperas|Cambias|De paso)/.test(t)){const nul=legalFor(g.fen(),me),was=legalFor(fenB,me);
    for(const k of [2,4]){const x=B.L[k]&&B.L[k].m;if(!x||x.from===b.to||x.captured||!'nbrqk'.includes(x.piece))continue;const eq=m=>m.from===x.from&&m.to===x.to;
      if(was.some(eq)||!nul.some(eq))continue;
      if(/[kq]/.test(x.flags)){out.push(`deja libre el camino para enrocar (${lvMove(fenB,[best,x.from+x.to],es(x.san))} en la siguiente)`);break}
      const f=g.fen().split(' ');f[1]=me;f[3]='-';const h=new Chess();if(!h.load(f.join(' '))||!h.move({from:x.from,to:x.to}))continue;const H=XB(h.fen()),n0=xAtt(XB(fenB),x.from).length,n1=xAtt(H,x.to).length;
      const tg=xAtt(H,x.to).filter(q=>H[q]&&H[q].color!==me&&H[q].type!=='k')[0],P=`tu ${NAME[x.piece]} de ${x.from}`;
      if(n1-n0<2&&!tg)continue;
      out.push(`prepara <b>${esc(es(x.san))}</b> para la jugada siguiente. ${P[0].toUpperCase()+P.slice(1)} ${n0<=2?'está encerrad'+('qr'.includes(x.piece)?'a':'o'):`ahora controla ${n0} casillas`} y desde ${x.to} controlaría ${n1}${tg?`, apuntando a su ${NAME[H[tg].type]} de ${tg}`:''}`);break}}
  if(!out.length&&t&&!/^Recolocas/.test(t))out.push(low(t));
  if(lossMine&&B&&B.e>=0&&B.d>=0&&!/gan/.test(out.join()))out.push(out.length?'Así no pierdes material':'así no pierdes material');
  return out.join('. ')}
// detectores extra sobre tu jugada mala; devuelve {notes:[{k,t}], line}
function coachX(fenB,fenA,mv,after,me,pvB){const N=[],opp=me==='w'?'b':'w',s=me==='w'?1:-1;
  const add=(k,t)=>{if(!N.some(x=>x.k===k))N.push({k,t})};
  let r=null;if(after&&after.best){r=new Chess(fenA).move({from:after.best.slice(0,2),to:after.best.slice(2,4),promotion:after.best[4]||'q'})}
  // mate del pasillo
  if(after&&after.sc&&after.sc.t==='mate'&&Math.sign(after.sc.v)!==s&&after.pv){const g=new Chess(fenA);let last=null;
    for(const u of after.pv.split(' ')){const m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)break;last=m;if(g.in_checkmate())break}
    const ks=kingSq(g.fen(),me),home=me==='w'?'1':'8';
    if(last&&g.in_checkmate()&&ks&&ks[1]===home&&'rq'.includes(last.piece)&&last.to[1]===home)
      add('backRank',T('Es el <b>mate del pasillo</b>: tu rey está encerrado detrás de sus propios peones y una torre o dama le da mate en la última fila. Abrir una "ventana" (mover un peón delante del rey) lo evita.',`${G('Mate del pasillo','pasillo')}: el rey no tiene ${G('casilla de escape','escape')} en la primera fila; hacía falta abrir una ventana.`))}
  if(r){const g=new Chess(fenA);g.move({from:r.from,to:r.to,promotion:r.promotion||'q'});const b=parseFen(g.fen()),white=opp==='w';
    // pincho: su pieza de largo alcance ataca una tuya valiosa y detrás hay otra
    if('brq'.includes(r.piece)){const [r0,c0]=rcOf(r.to),D=[];if(r.piece!=='b')D.push([1,0],[-1,0],[0,1],[0,-1]);if(r.piece!=='r')D.push([1,1],[1,-1],[-1,1],[-1,-1]);
      for(const [a,d] of D){let rr=r0+a,cc=c0+d,p1=null;while(onB(rr,cc)){const p=b[rr][cc];if(p){if(sideOf(p)!==me)break;if(!p1){p1={t:p.toLowerCase(),sq:SQN(rr,cc)};if(!(p1.t==='k'||VAL[p1.t]>=5))break}
        else{const t2=p.toLowerCase();if(t2!=='k'&&VAL[t2]<(p1.t==='k'?99:VAL[p1.t])&&VAL[t2]>=3)add('skewer',T(`El rival juega <b>${esc(es(r.san))}</b> y hace un <b>pincho</b>: ataca ${p1.t==='k'?'a tu rey':pz(p1.t,p1.sq)} y, cuando se aparte, se come ${pz(t2,SQN(rr,cc))}, que está detrás.`,`${G('Pincho','pincho')}: tras ${esc(es(r.san))}, ${p1.t==='k'?'el rey':pz(p1.t)} debe apartarse y cae ${pz(t2,SQN(rr,cc))}.`));break}}rr+=a;cc+=d}}}
    // clavada / ataque descubierto / horquilla (mismas reglas que "La idea, paso a paso")
    try{const st=narrate(fenA,after.pv||after.best,me).steps[0];if(st&&!st.mine){
      if(/clavada/.test(st.text))add('pin',T(`Con <b>${esc(es(r.san))}</b> el rival te hace una <b>clavada</b>: una pieza tuya ya no se puede mover sin dejar algo más valioso detrás.`,`${G('Clavada','clavada')} tras ${esc(es(r.san))}.`));
      if(/descubierto/.test(st.text))add('disc',T(`Ojo al <b>ataque descubierto</b>: al moverse su pieza, otra que estaba detrás queda atacando.`,`${G('Ataque descubierto','descubierto')} tras ${esc(es(r.san))}.`));}}catch(e){}
    // mal cambio: comiste con una pieza más valiosa y te la recapturan
    if(mv.captured&&r.to===mv.to&&r.captured&&VAL[mv.piece]>VAL[mv.captured]+1&&!new Chess(fenA).in_check())
      add('badTrade',T(`Cambias ${pz(mv.piece)} por ${pz(mv.captured)}: es un <b>mal cambio</b>, porque el rival te ${'qr'.includes(mv.piece)?'la':'lo'} recupera con <b>${esc(es(r.san))}</b> y pierdes valor.`,`${G('Mal cambio','cambio')}: ${NAME[mv.piece]} (${VAL[mv.piece]}) por ${NAME[mv.captured]} (${VAL[mv.captured]}).`))}
  // rey desprotegido: adelantas un peón del enroque
  const ks=kingSq(fenB,me);if(ks&&mv.piece==='p'&&Math.abs('abcdefgh'.indexOf(mv.from[0])-'abcdefgh'.indexOf(ks[0]))<=1&&mv.from[1]===(me==='w'?'2':'7')&&ks[1]===(me==='w'?'1':'8')&&'abcfgh'.includes(ks[0]))
    add('kingSafe',T(`Adelantas un peón que protegía a tu rey: ahora tu rey queda <b>más expuesto</b> a ataques.`,`Debilitas el ${G('enroque','enroque')}: la ${G('seguridad del rey')} empeora.`));
  // peones débiles
  const P0=pawnFlaws(fenB,me),P1=pawnFlaws(fenA,me),ni=P1.iso.filter(x=>!P0.iso.includes(x)),nd=P1.dbl.filter(x=>!P0.dbl.includes(x));
  if(ni.length)add('weakPawn',T(`Te queda un <b>peón aislado</b> en la columna ${ni[0]}: no tiene peones vecinos que lo defiendan.`,`Creas un ${G('peón aislado','aislado')} en la columna ${ni[0]}.`));
  else if(nd.length)add('weakPawn',T(`Te quedan dos <b>peones doblados</b> en la columna ${nd[0]}: se estorban y son más fáciles de atacar.`,`Creas ${G('peones doblados','doblados')} en la columna ${nd[0]}.`));
  return {notes:N,line:after?concreteLine(fenB,mv.san,fenA,after.pv||after.best,me,pvB):''}}
// tus errores repetidos (partidas analizadas + partidas con el entrenador)
// ¿es una partida tuya? (tu perfil guardado juega, o es una partida tuya contra el entrenador)
function myName(){return (localStorage.getItem('miPerfil')||'').replace(/^"|"$/g,'').replace(/^li:/,'').trim().toLowerCase()}
// todos tus nombres: el perfil principal y uno por sitio (LS 'perfiles' {cc,li})
function myNamesAll(){const S=new Set(),n=myName();if(n)S.add(n);try{const P=JSON.parse(localStorage.getItem('perfiles')||'{}')||{};for(const k in P)if(P[k])S.add(String(P[k]).trim().toLowerCase())}catch(e){}return S}
function myWhite(){if(SHSIDE)return SHSIDE==='w';const N=myNamesAll(),W=(meta.White||'').trim().toLowerCase(),B=(meta.Black||'').trim().toLowerCase();if(W==='yo')return true;if(B==='yo')return false;if(N.has(W))return true;if(N.has(B))return false;return !flipped}
function isMyGame(){if(SHSIDE)return true;if(meta.Event===EVMIRA)return false;const W=(meta.White||'').trim().toLowerCase(),B=(meta.Black||'').trim().toLowerCase();if(W==='yo'||B==='yo')return true;const N=myNamesAll();if(!N.size)return true;return N.has(W)||N.has(B)}
function myKinds(skip){const C={...LS.get('errKinds',{})};for(const [key,g] of Object.entries(LS.get('historial',{})))if(key!==skip)for(const [k,n] of Object.entries(g.kinds||{}))C[k]=(C[k]||0)+n;return C}
function noteKind(k){if(!k)return;const C=LS.get('errKinds',{});C[k]=(C[k]||0)+1;LS.set('errKinds',C)}
function repeatNote(k,skip){if(!k||!KINDS[k]||KVAGO.includes(k))return '';const n=myKinds(skip)[k]||0;return n>=2?`<span class="line">🔁 Este tipo de error ya te ha pasado ${n} veces: «${KINDS[k][0].toLowerCase()}». ${KINDS[k][1]}${ejLink(k)}</span>`:''}
// aviso antes de mover, según lo que sueles fallar
function riskWarn(G){const me=G.color,opp=me==='w'?'b':'w',fen=G.fen,C=myKinds(),top=Object.entries(C).filter(([k,n])=>n>=2).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,4);
  if(!top.length)return '';G.warned=G.warned||{};const b=parseFen(fen),meW=me==='w',def=attackSet(b,meW,null),att=attackSet(b,!meW,null);
  const say=(k,t)=>{if(G.warned[k]===t)return '';G.warned[k]=t;return `<span class="line warnl">💡 ${t}</span>`};
  for(const k of top){
    // solo si es verdad (jugadas legales: clavadas, rey que no puede recapturar) y si la dejaste así TÚ con tu jugada anterior:
    // si la ataca la jugada que acaba de hacer el rival (una horquilla, por ejemplo), eso ya se explica arriba y no es culpa tuya
    if(['hang','capture','matLoss'].includes(k)){const XA=XB(fen),pre=G.lastR&&G.lastR.n===G.sans.length&&G.lastR.fen;
      const loose=(B,sq)=>{const I=xInfo(B,sq);return I.A.length&&!I.D.length};
      for(const sq of Object.keys(XA)){const p=XA[sq];if(p.color!==me||'pk'.includes(p.type)||!loose(XA,sq))continue;
        if(!pre)continue;const XP=XB(pre);if(!XP[sq]||XP[sq].color!==me||XP[sq].type!==p.type||!loose(XP,sq))continue;
        const f='qr'.includes(p.type);return say(k,`Ojo: ${own(p.type,sq,true)} está atacad${f?'a':'o'} y ninguna pieza tuya ${f?'la':'lo'} defiende (ya estaba así después de tu jugada anterior y el rival todavía no ${f?'se la':'se lo'} ha comido). Te pasa a menudo: antes de mover, mira qué piezas tuyas quedan sin defensa.`)}}
    if(k==='fork'){const ff=fen.split(' ');ff[1]=opp;ff[3]='-';const fo=ff.join(' ');for(const m of legalFor(fen,opp)){if(!'np'.includes(m.piece))continue;const g=new Chess(fo);const mm=g.move({from:m.from,to:m.to,promotion:'q'});if(!mm)continue;
      const f=forkTargets(g.fen(),m.to,opp).filter(t=>t==='k'||VAL[t]>=3);if(f.length>=2&&!def.has(m.to))return say(k,`Ojo, sueles caer en horquillas: el rival amenaza <b>${esc(es(mm.san))}</b>, que atacaría a la vez ${f.map(t=>own(t,'',true)).join(' y ')}.`)}}
    if(k==='mateAllow'||k==='backRank'){const ks=kingSq(fen,me),home=meW?'1':'8',fr=meW?'2':'7';
      if(ks&&ks[1]===home&&/[rq]/i.test(fen.split(' ')[0].replace(meW?/[A-Z]/g:/[a-z]/g,''))){const c='abcdefgh'.indexOf(ks[0]);
        const shut=[c-1,c,c+1].filter(x=>x>=0&&x<8).every(x=>{const q=b[8-+fr][x];return q&&sideOf(q)===me&&q.toLowerCase()==='p'});
        if(shut)return say('backRank','Ojo, a veces te dan mate en la última fila: tu rey no tiene ninguna salida. Cuando tengas tiempo, abre una "ventana" moviendo un peón delante del rey.')}}}
  return ''}
function liveWhy(fenB,fenA,after,me,mv,before){
  const s=me==='w'?1:-1;
  if(after.sc&&after.sc.t==='mate'&&after.sc.v!==0&&Math.sign(after.sc.v)!==s)return Math.abs(after.sc.v)===1?'Dejas a tu rey sin defensa: el rival te da jaque mate en la siguiente.':`Ahora el rival tiene un jaque mate en ${Math.abs(after.sc.v)} jugadas.`;
  if(!after.best)return '';
  const pv=after.pv||after.best,r=new Chess(fenA).move({from:after.best.slice(0,2),to:after.best.slice(2,4),promotion:after.best[4]||'q'});if(!r)return '';
  const R=`<b>${esc(es(r.san))}</b>`,loss=realLoss(fenB,mv,fenA,pv,before&&before.pv,me);
  let N=null;try{N=narrate(fenA,pv,me)}catch(e){}
  const st=N&&N.steps[0];
  const tot=loss&&loss.at===0?(loss.free?'':` ${loss.tot[0].toUpperCase()+loss.tot.slice(1)}.`):'',ok=!loss&&noLoss(mv,fenA,pv,me),up=t=>t[0].toUpperCase()+t.slice(1);
  // se la come ya: por qué no estaba bien defendida
  if(r.captured&&loss&&loss.at===0&&!(st&&st.tac)){const L=lossWhy(fenB,fenA,r,mv);if(L)return lossTxt(L,R)+tot}
  const F=loss||st&&st.tac?[]:slowFlaws(fenB,fenA,mv,me,before&&before.best);
  if(st&&!st.mine&&/: /.test(st.text)){
    let t=st.text.replace(/^Tu rival responde /,'El rival responde ').replace(/^Si tu rival responde /,'El rival responde ');
    if(loss&&loss.at===0)t+=loss.free?` No ${'qr'.includes(r.captured)?'la':'lo'} recuperas.`:tot;
    // un cambio no es una pérdida: que se vea que la recuperas y qué viene después
    const b=N.steps[1]&&N.steps[1].mv,c=N.steps[2];
    if(!loss&&r.captured&&b&&b.to===r.to&&b.captured){t+=` ${'qr'.includes(r.captured)?'La':'Lo'} recuperas con <b>${esc(es(b.san))}</b>`;
      let y='';if(c)try{y=explainMove(c.fen,c.u,'riv',me,'',b,null,1)}catch(e){}
      t+=y?`, pero después llega <b>${esc(es(c.mv.san))}</b>. ${y}`:'.'}
    else if(ok&&r.captured){const A=lineMat(fenA,pv,me),k=A.L.findIndex((z,n)=>n%2&&z.m.captured&&z.d+(mv.captured?VAL[mv.captured]:0)>=0);
      if(k>0)t+=` Más adelante recuperas ese material con <b>${esc(es(A.L[k].m.san))}</b>.`}
    return F.map(x=>up(x)+'. ').join('')+t}
  let x='';try{x=explainMove(fenA,after.best,'riv',me,'',mv,null,F.length?1:2)}catch(e){}
  if(/^Recoloca/.test(x))x='';
  // "rvx": si el rival juega justo esto, el texto de su jugada ya lo cuenta y aquí se quita (engineMove)
  x=x?`<span class="rvx"> ${x}</span>`:'';
  const mg=!loss&&ok&&before&&before.pv?missGain(fenB,mv,fenA,before.pv,pv,me):'';if(mg)F.length=0; // lo que se escapó pesa más que lo demás
  const lt=!mg&&!loss&&ok&&before?lateMove(fenB,mv,fenA,before.best,after.best,me):null;
  if(lt)return `No pierdes piezas, pero ${lateTxt(lt).replace(`<b>${esc(es(lt.rival))}</b>`,R)}.${x}`;
  if(loss)return `El problema es que el rival responde ${R}.${x}`;
  const pre=F.length?(ok?`No pierdes piezas, pero ${F.join('. Además, ')}. `:F.map(y=>up(y)+'. ').join('')):mg?`No pierdes piezas, pero podías ganar ${mg} y no lo hiciste. `:ok&&!/Ojo|jaque/.test(x)?'No pierdes piezas, pero dejas pasar algo más fuerte. ':'';
  return `${pre}El rival ${F.length?'aprovecha para jugar':'responde'} ${R}.${x}`;
}
function matOf(fen,c){return fen.split(' ')[0].split('').filter(x=>c==='w'?/[PNBRQ]/.test(x):/[pnbrq]/.test(x))}
// tarjeta de fin de partida en el entrenador: resultado, contra quién, buenas/errores/pistas/tiempo
function endCardG(G,g,t,win){const draw_=!win&&(g.in_draw()||g.in_stalemate()||!!G.tdraw),c=G.cnt,err=c.mist+c.blun,
    w0=new Chess(G.fen0).turn(),mine=G.sans.filter((x,i)=>(i%2===0?w0:(w0==='w'?'b':'w'))===G.color).length,ok=Math.max(0,mine-err-c.inac),
    kind=win?'win':draw_?'draw':'lose',mate=g.in_checkmate(),
    tit=win?'¡Ganaste!':draw_?'Tablas':G.flag?'Se te acabó el tiempo':G.resigned?'Te rendiste':mate?'Jaque mate':'Perdiste',
    ic=win?(mate?GI.hash:GI.crown):draw_?'½':G.flag?GI.clock:GI.flag,
    sec=G.t0?Math.round((Date.now()-G.t0)/1000):0,dur=sec?`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`:'',
    sub=[G.elo?eloTxt(G.elo)+(G.elo<3200?' · '+eloName(G.elo):''):'Rival',`${Math.ceil(G.sans.length/2)} jugada${Math.ceil(G.sans.length/2)===1?'':'s'}`,G.color==='w'?'con blancas':'con negras',G.clk?tcTxt(G.opts.tc):''].filter(Boolean).join(' · '),
    txt=t.replace(/^(¡Jaque mate! 🎉 Ganaste\.|Te rendiste\.|Te dieron jaque mate\.)\s*/,'').trim();
  const chips=G.sans.length>1?`<span class="gres-c"><span class="ok"><b>${ok}</b> buena${ok===1?'':'s'}</span>${c.inac?`<span class="er"><b>${c.inac}</b> imprecisi${c.inac===1?'ón':'ones'}</span>`:''}<span class="${err?'bad':''}"><b>${err}</b> error${err===1?'':'es'}</span><span><b>${G.hints}</b> pista${G.hints===1?'':'s'}</span>${dur?`<span title="Duración de la partida">${GI.clock}<b>${dur}</b></span>`:''}</span>`:'';
  const tail=[txt,!err&&!c.inac&&G.sans.length>1?'¡Sin errores en toda la partida!':'',!draw_&&G.sans.length>=6?'En unos segundos la analizamos juntos…':''].filter(Boolean).join(' ');
  let niv='';if(G.elo&&!G.retry&&!conPistas(G))try{const N=nivelJugador();niv=N.need?`📈 Juega ${plur(N.need,'partida','partidas')} más sin pistas y te digo tu nivel y qué rival te conviene.`:`📈 <b>Tu nivel: ~${N.est}.</b> ${N.sug===G.elo?`${eloTxt(G.elo)} sigue siendo el rival justo para ti.`:`Para seguir mejorando te sugiero <b>${eloTxt(N.sug)}</b>${N.dir==='down'?' por ahora':''}.`}`}catch(e){}
  return `<span class="gres"><span class="gres-h"><span class="gres-i ${kind}">${ic}</span><span><b class="gres-t">${tit}</b><span class="gres-s">${esc(sub)}</span></span></span>${chips}${G.retry?'':avisoPistas(G.hints)}${tail?`<span class="gres-x">${tail}</span>`:''}${niv?`<span class="gres-x gres-n">${niv}</span>`:''}</span>`}
// ---------- Mates que se te escaparon ----------
function mate1(fen){return new Chess(fen).moves({verbose:true}).find(m=>/#$/.test(m.san))||null}
// ¿tenías mate antes de jugar mv? El mate en 1 se busca directo; los más largos (hasta 5) los dice Stockfish
function mateTenias(fenB,mv,before){if(/#$/.test(mv.san))return null;
  const m=mate1(fenB);if(m)return {n:1,u:m.from+m.to+(m.promotion||''),san:m.san,fen:fenB};
  const s=mv.color==='w'?1:-1,x=before&&before.sc;
  if(before&&before.best&&x&&x.t==='mate'&&Math.sign(x.v)===s&&Math.abs(x.v)<=5)return {n:Math.abs(x.v),u:before.best,san:uciToSan(fenB,before.best),fen:fenB};
  return null}
// resumen para cuando la partida termina en tablas: en qué jugada tenías el mate
function mateResumen(G){const c=new Chess(G.fen0),L=[];
  G.sans.forEach((san,i)=>{const fen=c.fen(),mio=c.turn()===G.color,mv=c.move(san,{sloppy:true});if(!mv||!mio)return;
    const M=(G.mates&&G.mates[i+1])||mateTenias(fen,mv,null);if(M&&M.fen===fen)L.push({M,san:mv.san,num:fen.split(' ')[5]})});
  if(!L.length)return '<span class="line">No vi ningún mate que se te escapara.</span>';
  return L.slice(-3).map(x=>`<span class="line">En la jugada <b>${x.num}</b> tenías ${mateTxt(x.M)} con ${lvMove(x.M.fen,[x.M.u],es(x.M.san))} (jugaste ${esc(es(x.san))}). Toca la jugada para verla en el tablero.</span>`).join('')}
function gameOver(){
  const G=game,g=new Chess(G.fen);let t='',win=false;
  if(G.lesson&&G.lesson.goal==='promote'&&G.sans.some(x=>x.includes('=')))t='¡Coronaste! 🎉 Con la dama nueva la partida está ganada.',win=true;
  else if(G.lesson&&G.lesson.goal==='stop'&&!matOf(G.fen,G.color==='w'?'b':'w').includes(G.color==='w'?'p':'P'))t='¡Atrapaste el peón! 🎉 Es tablas: lo has salvado.',win=true;
  else if(G.lesson&&G.lesson.goal==='stop'&&G.sans.some(x=>x.includes('=')))t='El peón coronó. Recuerda la regla del cuadrado: tu rey tiene que entrar en el cuadrado del peón. Inténtalo otra vez.';
  else if(g.in_checkmate())t=g.turn()===G.color?'Te dieron jaque mate. ¡A la próxima!':'¡Jaque mate! 🎉 Ganaste.',win=g.turn()!==G.color;
  else if(g.in_stalemate())t=G.lesson?'¡Ahogado! El rey rival no tiene jugadas pero no está en jaque: eso es tablas. Deja siempre una casilla libre hasta que puedas dar mate.':'Ahogado: tablas.';
  else if(g.in_draw())t=G.lesson&&G.lesson.goal!=='stop'?'Tablas: se te escapó la victoria. Inténtalo otra vez.':g.in_threefold_repetition()?'Tablas por repetición de jugadas.':g.insufficient_material()?'Tablas: no queda material para dar mate.':'Tablas.';
  else if(G.resigned)t='Te rendiste. ¡La próxima será!';
  else if(G.flag){win=G.flag!==G.color;G.tdraw=!canMate(G.fen,G.flag==='w'?'b':'w'); // si al otro no le quedan piezas para dar mate, son tablas
    if(G.tdraw){t=win?'Tablas: al rival se le acabó el tiempo, pero no te quedan piezas para dar mate.':'Tablas: se te acabó el tiempo, pero al rival no le quedan piezas para dar mate.';win=false}
    else t=win?'Al rival se le acabó el tiempo.':'Intenta repartir mejor tu tiempo: gástalo en las jugadas difíciles.'}
  if(!t&&G.variant){const wv=variantWinner(G,g,G.sans);if(wv){win=wv===G.color;t=(win?'¡Ganaste! ':'Perdiste: ')+(G.variant==='koth'?(win?'tu rey llegó al centro. 👑':'el rey rival llegó al centro.'):(win?'diste tres jaques. ⚡':'te dieron tres jaques.'))}}
  if(!t)return false;
  if(g.in_draw()||g.in_stalemate()||G.tdraw)barSave(G,{cp:0,sc:{t:'cp',v:0}});
  else if(g.in_checkmate()||!G.lesson){const w=(win?G.color:G.color==='w'?'b':'w')==='w';barSave(G,{cp:w?10000:-10000,sc:{t:'mate',v:0}})}
  G.over=true;try{localStorage.removeItem('partidaViva')}catch(e){}saveBotGame(G,win?'win':g.in_draw()||g.in_stalemate()||G.tdraw?'draw':'lose');if(!G.lesson&&G.opts)LASTG=G.opts;
  trySt=null;view.trying=false;view.arrows='';if(G.resigned)view.endres={kind:'resign',lose:G.color};else if(G.flag&&!G.tdraw)view.endres={kind:'time',lose:G.flag};if(g.in_draw()||G.tdraw)view.enddraw=1;draw();setTimeout(()=>play(win?'win':g.in_checkmate()||G.resigned||G.flag&&!G.tdraw?'lose':'draw'),250);
  if(!G.lesson&&!conPistas(G)&&G.sans.length>=10)dg('game');
  if(!G.lesson&&!G.retry&&!conPistas(G)&&win&&G.elo){const B=LS.get('bots',{best:0,n:0});B.n++;B.best=Math.max(B.best,G.elo);LS.set('bots',B)}
  if(G.lesson&&win){const F=LS.get('finales',{});F[G.lesson.id]=Math.max(F[G.lesson.id]||0,1);LS.set('finales',F)}
  const c=G.cnt,tot=c.inac+c.mist+c.blun,res=!G.lesson&&G.sans.length>1?`<span class="line">${tot?`Tus fallos: ${[c.blun&&`${c.blun} ${c.blun>1?'errores graves':'error grave'}`,c.mist&&`${c.mist} ${c.mist>1?'errores':'error'}`,c.inac&&`${c.inac} ${c.inac>1?'imprecisiones':'imprecisión'}`].filter(Boolean).join(', ')}.`:'¡Sin errores en toda la partida!'}${G.hints?` Pistas usadas: ${G.hints}.`:''}</span>`:'';
  if(G.lesson)gameSay(t+(win&&G.errs===0&&G.hints===0?' ¡Y sin ayuda!':'')+res,gameBtns(true));
  else{const tablas=g.in_draw()||g.in_stalemate()||!!G.tdraw;
    gameSay(endCardG(G,g,t,win)+(tablas?mateResumen(G):''),gameBtns(true));if(tablas)return true} // en tablas no se analiza sola
  if(!G.lesson&&!G.retry&&G.sans.length>=6){clearTimeout(reviewT);reviewT=setTimeout(()=>{if(game===G)reviewGame()},3500)}
  return true;
}
function lvUci(fen,san){const m=new Chess(fen).move(san,{sloppy:true});return m?m.from+m.to+(m.promotion||''):''}
function lvMove(fen,us,txt){return game&&us.every(Boolean)?`<b data-lv="${esc(fen+'|'+us.join(' '))}" title="Míralo en el tablero (clic: dejarlo fijo)">${esc(txt)}</b>`:`<b>${esc(txt)}</b>`}
function lvShow(el){const G=game;if(!G||!view)return;if(LV&&LV.v!==view)lvDrop();if(LV&&LV.el===el)return;
  const [fen,us,cat,bad,best]=el.dataset.lv.split('|'),g=new Chess(fen);let m=null;
  for(const u of us.split(' '))if(!(m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})))return;
  const saved=LV?LV.saved:view;if(LV)LV.el.classList.remove('cur');
  view={fen:g.fen(),hl:m,marks:{},preview:true,badge:cat?{sq:m.to,cat}:null,
    arrows:cat?(bad?arrow(bad,'#d03a2f'):'')+(best?arrow(best,'rgba(70,120,220,.55)'):''):arrow(m.from+m.to,m.color===G.color?'#5b9e3a':'#d0473c')};
  LV={el,box:el.closest('.lvb'),saved,v:view,pin:false};el.classList.add('cur');draw();animate(m.from,m.to,m)}
// quita la vista sin redibujar (true si el tablero la estaba enseñando); si la partida ya cambió el tablero, no lo toca
function lvDrop(){const L=LV;if(!L)return false;LV=null;L.el.classList.remove('cur');if(L.box)L.box.classList.remove('lvpin');
  document.querySelectorAll('#coach .lvback').forEach(b=>b.remove());if(view!==L.v)return false;view=L.saved;return true}
function lvBack(){if(lvDrop()){SLIDES.length=0;draw()}}
async function gameMove(from,to){lvDrop();if(game&&game.online)return onMueve(game,from,to);
  const G=game;if(!G||G.busy||G.wait||G.over||G.paused)return;clkTick();if(G.over)return;
  const g=new Chess(G.fen);if(g.turn()!==G.color)return;
  const mv=g.move({from,to,promotion:PROMO});if(!mv){trySt.sel=null;view.marks={};draw();return}
  G.busy=true;G.stack.push(G.fen);let before=G.ev;const fenB=G.fen,gen=G.gen=(G.gen||0)+1,acon=G.acU===mv.from+mv.to+(mv.promotion||'');G.acU='';
  if(!before&&G.evP&&G.evFen===fenB){gameSay(`Tu jugada <b>${esc(es(mv.san))}</b>… <span class="line">mirando qué tal fue</span>`,gameBtns());before=await G.evP;if(game!==G||G.gen!==gen)return}
  G.pk=null;G.liveV=G.liveT=null;G.fen=g.fen();G.sans.push(mv.san);clkMoved(G,mv.color);G.rev=true;trySt={fen:G.fen,best:'',sel:null,fails:0,game:true};
  view={fen:G.fen,hl:mv,trying:true,marks:{},arrows:''};draw();animate(mv.from,mv.to,mv);
  G.mates=G.mates||{};delete G.mates[G.sans.length];
  if(!G.lesson){const M=mateTenias(fenB,mv,before);if(M)G.mates[G.sans.length]=M}
  if(gameOver()){G.busy=false;return}
  gameSay(`Tu jugada <b>${esc(es(mv.san))}</b>… <span class="line">mirando qué tal fue</span>`,gameBtns());
  let after=null;try{after=await evalPos(G.fen,14,1000)}catch(e){}
  if(game!==G||G.gen!==gen)return; // rebobinaste mientras lo miraba
  G.rev=false;
  // ¿qué tal fue tu jugada?
  let msg='',cat='',duda=null;
  if(before&&after){const s=G.color==='w'?1:-1,loss=Math.max(0,winPct(s*before.cp)-winPct(s*after.cp));
    const isB=/#$/.test(mv.san)||before.best&&before.best.slice(0,4)===mv.from+mv.to;
    cat=isB?'best':loss<=2?'exc':loss<=5?'good':loss<=10?'inac':loss<=20?'mist':'blun';
    {const cl=v=>Math.max(-1000,Math.min(1000,v)),n=G.sans.length;G.cpl=G.cpl||{};if(G.cpl[n]==null&&!G.lesson)G.cpl[n]=Math.round(Math.max(0,cl(s*before.cp)-cl(s*after.cp)))}
    if(!isB)cat=refineCat(cat,before,after,s);
    if(acon&&['inac','mist'].includes(cat))cat='good'; // la aconsejó el entrenador (teoría): no la corrige después
    let missed=false;
    if(['inac','mist','blun'].includes(cat)&&G.preRival&&!G.lesson){const w0=winPct(s*G.preRival.cp),wb=winPct(s*before.cp),wa=winPct(s*after.cp),gain=wb-w0;if(gain>=10&&wa-w0<=gain*.4)missed=true}
    const bs=before.best&&!isB?`<b>${esc(es(uciToSan(fenB,before.best)))}</b>`:'';
    let why='';
    if(after.best&&['mist','blun'].includes(cat)){const r=new Chess(G.fen).move({from:after.best.slice(0,2),to:after.best.slice(2,4),promotion:'q'});
      if(r&&r.captured)why=` El rival puede comerte ${pz(r.captured,r.to)} con <b>${esc(es(r.san))}</b>.`;
      else if(after.sc&&after.sc.t==='mate'&&Math.sign(after.sc.v)!==s)why=' Ahora el rival tiene un jaque mate.'}
    if(G.lesson&&G.lesson.goal==='mate'&&before.sc&&before.sc.t==='mate'){
      const m0=Math.abs(before.sc.v),m1=after.sc&&after.sc.t==='mate'&&Math.sign(after.sc.v)===s?Math.abs(after.sc.v):0;
      cat=!m1?'blun':m1<m0+1?'best':m1<=m0+3?'good':'inac';
      msg=!m1?`Cuidado: así se escapa el mate.${bs?` Era mejor ${bs}.`:''} Pulsa Deshacer y prueba otra cosa.`:m1<m0+1?['¡Bien! Así se va cerrando la caja.','¡Eso es! El rey rival tiene menos espacio.','¡Perfecto!'][G.sans.length%3]+` Mate en ${m1}.`:`Sirve, pero hay un camino más corto${bs?`: ${bs}`:''}.`;
    }else if(['inac','mist','blun'].includes(cat)){
      const W=liveWhy(fenB,G.fen,after,G.color,mv,before),head=CO().s[cat];
      let X={notes:[],line:''};try{X=coachX(fenB,G.fen,mv,after,G.color,before.pv)}catch(e){}
      G.lastWhy=W+(X.line?' '+X.line.replace(/<\/?span[^>]*>/g,'').replace(/<b [^>]*>/g,'<b>'):'');
      let BI='';if(bs)try{BI=bestIdea(fenB,before.best,before.pv,G.color,G.lastR&&G.lastR.fen&&G.lastR.n===G.sans.length-1?new Chess(G.lastR.fen).move(G.lastR.san):null,!!X.line||/ pierdes (un|dos|tres|cuatro|material)|gratis|No l[ao] recuperas/.test(W))}catch(e){}
      const xs=X.notes.filter(x=>!(x.k==='pin'&&/clavada/.test(W))&&!(x.k==='disc'&&/descubierto/.test(W))).slice(0,2).map(x=>x.t).join(' ');
      const LK=(()=>{try{const b=after.best;return b?lossWhy(fenB,G.fen,new Chess(G.fen).move({from:b.slice(0,2),to:b.slice(2,4),promotion:b[4]||'q'}),mv):null}catch(e){return null}})();
      // primero lo que cuesta la partida (mate, tácticas, material); después lo que dejaste pasar; al final lo posicional
      const tk=X.notes.find(x=>['backRank','skewer','pin','disc','badTrade'].includes(x.k)),lossK=(()=>{try{return after.best&&realLoss(fenB,mv,G.fen,after.pv||after.best,before.pv,G.color)}catch(e){return null}})();
      const kind=tk&&tk.k==='backRank'?'backRank':after.sc&&after.sc.t==='mate'&&Math.sign(after.sc.v)===-s?'mateAllow':/horquilla/.test(W)?'fork':tk?tk.k:lossK?(lossK.at===0&&LK&&LK.k==='free'?'hang':'matLoss')
        :(()=>{let c='';try{c=calmKind(fenB,mv,G.fen,before,after,G.color)}catch(e){}return ['mateMiss','missWin'].includes(c)?c:X.notes.length?X.notes[0].k:c||(cat==='inac'?'slow':'worse')})();
      const rp=cat!=='inac'?repeatNote(kind):'';if(['mist','blun'].includes(cat))noteKind(kind);if(kind){G.kin=G.kin||{};G.kin[kind]=(G.kin[kind]||0)+1;G.lastKind=kind}
      // al pasar el ratón por esta parte, el tablero enseña el error (lvShow); con clic se queda fijo
      const uM=mv.from+mv.to+(mv.promotion||''),rS=after.best?es(uciToSan(G.fen,after.best)||''):'';
      const lvW=t=>rS?t.replace(`<b>${esc(rS)}</b>`,()=>lvMove(fenB,[uM,after.best],rS)):t;
      msg=`<span class="lvb"><span data-lv="${esc([fenB,uM,missed?'miss':cat,after.best||'',before.best&&!isB?before.best:''].join('|'))}" title="Mira el error en el tablero (clic: dejarlo fijo)">Tu jugada <b>${esc(es(mv.san))}</b>: <b class="cw-${cat}">${head}</b> ${missed?`<b class="cw-mist">✗ Oportunidad perdida:</b> tu rival acababa de equivocarse con <b>${esc(es(G.sans[G.sans.length-2]||''))}</b> y no lo aprovechas. `:''}${lvW(W)||(cat==='inac'?'Tu jugada es un poco lenta.':'Tu posición empeora bastante.')}${xs?' '+xs:''}</span>${X.line}${bs?`<span class="cline">Era mejor ${lvMove(fenB,[before.best],es(uciToSan(fenB,before.best)))}${BI?`: ${BI}`:''}.</span>`:''}</span>${rp}`;
    }else{let I='';if(!G.lesson){try{I=explainMove(fenB,mv.from+mv.to+(mv.promotion||''),'me',G.color,after.pv,G.lastR&&G.lastR.fen&&G.lastR.n===G.sans.length-1?(()=>{try{return new Chess(G.lastR.fen).move(G.lastR.san)}catch(e){return null}})():null,after.cp)}catch(e){}if(!I){const t=moveIdea(fenB,mv.from+mv.to+(mv.promotion||'')).txt;I=t?t[0].toUpperCase()+t.slice(1)+'.':''}}
      msg=`Tu jugada <b>${esc(es(mv.san))}</b>: <b class="cw-ok">${CO().s[cat]}</b>${I?` ${I}`:''}`}
    if(G.retry&&G.retry.san&&G.sans.length===1)msg=retryNote(G.retry,mv,cat)+msg;
    if(['mist','blun'].includes(cat))G.errs++;
    let M=G.mates[G.sans.length];
    // si tu jugada igual lleva al mate en los mismos pasos, no se te escapó
    if(M&&M.n>1&&after.sc&&after.sc.t==='mate'&&Math.sign(after.sc.v)===s&&Math.abs(after.sc.v)<M.n){delete G.mates[G.sans.length];M=null}
    if(M)msg=`<span class="lvb"><b class="cw-mist">¡Tenías ${mateTxt(M)}!</b> Era ${lvMove(M.fen,[M.u],es(M.san))} y jugaste <b>${esc(es(mv.san))}</b>.</span>`;
    G.last={n:G.sans.length,san:mv.san,cat,fenB,best:before.best&&!isB?before.best:'',pv:before.pv||'',why:['inac','mist','blun'].includes(cat)?(G.lastWhy||''):'',kind:['inac','mist','blun'].includes(cat)?(G.lastKind||''):''};
    if(G.cnt[cat]!=null)G.cnt[cat]++;
    const stop=(['inac','mist','blun'].includes(cat)||missed)&&!G.lesson; // con "Sin parar" apagado, la partida se pausa también en las imprecisiones
    // flechas: roja = cómo te castiga el rival, azul tenue = lo que era mejor
    const pinta=()=>{barSave(G,after);view.badge={sq:mv.to,cat:missed?'miss':cat};
      if(stop){view.arrows=(after.best&&cat!=='inac'?arrow(after.best,'#d03a2f'):'')+(before.best&&!isB?arrow(before.best,'rgba(70,120,220,.55)'):'');if(cat!=='inac')setTimeout(()=>play('blun'),250)}
      if(M)view.arrows=arrow(M.u,'#5b9e3a');
      draw()};
    if(stop&&pzOn())try{duda=pzPierde(fenB,mv,G.fen,after,before,G.color)}catch(e){}
    if(duda){G.wait=after;G.busy=false;G.pz={mv,after,msg,duda,pinta,fen:G.fen,fails:0};pzPon(G);return}
    pinta();
    // en un error, el rival espera: puedes deshacer o dejar que te castigue
    if(M||(stop&&!LS.get('sinParar',false))){G.wait=after;G.busy=false;
      gameSay(msg,`<div class="gch"><button class="pri" data-c="gundo">${GI.rew} Rebobinar y probar otra</button><button data-c="gcont">Seguir así</button><span class="sp"></span>${sinpBtn('No parar más')}</div>`);return}
  }else barSave(G,after);
  sigueRival(G,after,msg);
}
// tu jugada quedó hecha: le toca al rival (con la espera elegida, o cuando pulses Seguir)
function sigueRival(G,after,msg){const gen=G.gen,vk=velKey();
  if(vk==='manual'&&!G.lesson){G.wait=after;G.busy=false;gameSay(msg||'Hecho.',`<div class="gch"><button class="pri" data-c="gcont">Seguir ${GI.next}</button><button data-c="gundo">${GI.rew} Rebobinar</button>${velBtn()}<span class="sp"></span><button class="gh ic" data-c="pback" title="Salir de la partida">${GI.exit}</button></div>`);return}
  gameSay(msg?msg+' Ahora mueve el rival…':'Ahora mueve el rival…',gameBtns());
  clearTimeout(G.engT);G.engT=setTimeout(()=>{if(game===G&&G.gen===gen)engineMove(after)},G.lesson?650:clkWait(G,VEL[vk][0],30));
}
function pzToggle(){const on=!pzOn();LS.set('piensaAntes',on);document.querySelectorAll('[data-c="gpz"]').forEach(b=>{b.classList.toggle('on',on);b.setAttribute('aria-checked',on)})}
// ¿qué se pierde? {mate} o lo que devuelve realLoss si se va al menos una pieza; null si no hace falta preguntar
function pzPierde(fenB,mv,fenA,after,before,me){const s=me==='w'?1:-1,contra=x=>!!(x.sc&&x.sc.t==='mate'&&Math.sign(x.sc.v)===-s);
  if(!after.best)return null;if(contra(after))return !contra(before)&&Math.abs(after.sc.v)<=3?{mate:Math.abs(after.sc.v)}:null;
  const R=realLoss(fenB,mv,fenA,after.pv||after.best,before.pv,me);return R&&R.net<=-2&&R.m.captured!=='p'?R:null}
// si estás mirando una jugada anterior, se cambia lo que verás al volver
function pzVista(G,v,t){lvDrop();if(G.pk!=null){G.liveV=v;G.liveT=t}else{view=v;trySt=t;draw()}}
// la pregunta se lee desde el principio aunque el cuadro sea bajo
function pzDi(t,b){gameSay(t,b);const y=$('coach').querySelector('.say');if(y)y.scrollTop=0}
function pzPon(G){const Z=G.pz;if(Z.visto){pzVista(G,Z.visto.v,null);pzDi(Z.visto.t,pzBtns());return}
  pzVista(G,pzBase(G),pzTurno(G));pzDi(pzTxt(G,''),pzBtns())}
function pzTxt(G,x){const Z=G.pz,D=Z.duda,san=`<b>${esc(es(Z.mv.san))}</b>`;
  const pista=Z.fails>=2?`<span class="line">${GI.bulb} ${D.mate?'Fíjate en tu rey: ¿qué jaques tiene tu rival?':`Fíjate en ${own(D.m.captured,'',true)}: ¿cómo podría perderse?`}</span>`:'';
  return `<b>${GI.eye} Espera. Si juegas ${san}, ¿qué puede hacer tu rival?</b><span class="line">${x||'Todavía no la doy por jugada. Mira sus jaques, sus capturas y lo que amenaza: hay una respuesta que te hace daño.'}</span>${pista}<span class="line">Si la encuentras, muévela tú en el tablero, como si fueras él.</span>`}
// contestas moviendo la pieza del rival: vale la mejor respuesta o cualquiera que te haga casi el mismo daño
async function pzMueve(from,to){const G=game,Z=G&&G.pz;if(!Z||Z.busy)return;const g=new Chess(Z.fen),r=g.move({from,to,promotion:PROMO});
  if(!r){trySt.sel=null;view.marks={};draw();return}
  const u=r.from+r.to+(r.promotion||''),s=G.color==='w'?1:-1,vale=()=>game===G&&G.pz===Z;Z.busy=true;
  view=pzBase(G,{fen:g.fen(),hl:r,trying:false,preview:true,badge:null});trySt=null;draw();animate(r.from,r.to,r);
  let ok=u===Z.after.best||g.in_checkmate();
  if(!ok){let x=null;try{x=g.game_over()?null:await evalPos(g.fen(),12,500)}catch(e){}
    if(!vale())return;const c=v=>Math.max(-2500,Math.min(2500,s*v));ok=!!x&&(Z.duda.mate?!!(x.sc&&x.sc.t==='mate'&&Math.sign(x.sc.v)===-s):c(x.cp)-c(Z.after.cp)<=100)}
  Z.busy=false;const R=`<b>${esc(es(r.san))}</b>`;
  if(ok){const D=Z.duda,mate=g.in_checkmate(),cap=r.captured?`se come ${own(r.captured,r.flags.includes('e')?'':r.to,true)}`:'';
    const que=mate?`Con ${R} te da jaque mate.`:D.mate?`Con ${R} ya no puedes evitar el jaque mate.`
      :cap&&D.free&&r.to===D.m.to&&D.at===0?`Con ${R} ${cap} y no l${'qr'.includes(r.captured)?'a':'o'} recuperas.`
      :`Con ${R} ${cap?cap+' y ':''}acabas perdiendo material${D.free?'':`: ${D.tot}`}.`;
    Z.visto={v:pzBase(G,{fen:g.fen(),hl:r,trying:false,preview:true,badge:{sq:r.to,cat:'best',c:CATS.best}}),t:`<b class="cw-ok">¡Eso es, lo viste!</b> ${que}<span class="line">Ahora decide: ¿cambias de jugada o juegas <b>${esc(es(Z.mv.san))}</b> igual?</span>`};
    setTimeout(()=>sfx('ok'),150);pzPon(G);return}
  Z.fails++;setTimeout(()=>{if(!vale())return;pzVista(G,pzBase(G),pzTurno(G))},650);sfx('bad');
  pzDi(pzTxt(G,`Con ${R} no te hace tanto daño. Tiene algo mejor: busca otra jugada suya.`),pzBtns())}
// "Jugarla igual": ahora sí se acepta, te explico qué tenía de malo y el rival contesta
function pzAcepta(){const G=game,Z=G&&G.pz;if(!Z)return;G.pz=null;G.wait=null;G.busy=true;lvDrop();G.pk=null;G.liveV=G.liveT=null;
  trySt={fen:G.fen,best:'',sel:null,fails:0,game:true};view={fen:G.fen,hl:Z.mv,trying:true,marks:{},arrows:''};Z.pinta();sigueRival(G,Z.after,Z.msg)}
async function engineMove(pre){if(game&&game.online)return;if(game)game.preRival=pre||null;
  const G=game;if(!G||G.over)return;G.busy=true;G.rev=false;const gen=G.gen=(G.gen||0)+1;
  const [d,rnd,ms]=LEVELS[G.level-1],g=new Chess(G.fen),legal=g.moves({verbose:true});if(!legal.length){G.busy=false;gameOver();return}
  let u=null;const t0=Date.now();
  if(G.elo){u=favMove(G)||await eloPick(G,legal);const left=clkWait(G,700,40)-(Date.now()-t0);if(left>0)await new Promise(r=>setTimeout(r,left))}
  else if(Math.random()<rnd){const m=legal[Math.floor(Math.random()*legal.length)];u=m.from+m.to+(m.promotion||'')}
  else if(G.level>=7&&pre&&pre.best)u=pre.best;
  else{try{u=(await evalPos(G.fen,d,ms)).best}catch(e){}}
  await clkEspera(G,gen);
  if(game!==G||G.gen!==gen)return; // rebobinaste mientras el rival pensaba
  clkTick();if(G.over)return;
  if(!u){const m=legal[0];u=m.from+m.to}
  u=variantGuard(G,legal,u);
  const fenR=G.fen,mv=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
  if(lvDrop()||G.pk!=null){if(G.pk!=null){view=G.liveV||view;G.pk=null}SLIDES.length=0;draw();if(window.b3snap)b3snap()}
  G.pk=null;G.liveV=G.liveT=null;G.fen=g.fen();G.sans.push(mv.san);clkMoved(G,mv.color);G.lastR={fen:fenR,san:mv.san,n:G.sans.length};trySt={fen:G.fen,best:'',sel:null,fails:0,game:true};
  view={fen:G.fen,hl:mv,trying:true,marks:{},arrows:'',badge:view&&view.badge};VERIV=G.fen;draw();animate(mv.from,mv.to,mv);LVT=performance.now()+900;
  G.busy=false;
  if(gameOver()){PRE=null;PREQ=[];drawUser();return}
  runPremove(G);
  const say=$('coach').querySelector('.say p');const prev=say?say.innerHTML.replace(/<div class="aidl">[\s\S]*$/,'').replace(' Ahora mueve el rival…',''):'';
  const tip=G.lesson&&G.lesson.tips?` <span class="line">${G.lesson.tips[(G.sans.length>>1)%G.lesson.tips.length]}</span>`:'';
  const L=refreshAid();userTurn('');
  gameSay(`${prev&&!/mirando qué tal fue/.test(prev)?(pre&&pre.best===u?prev.replace(/<span class="rvx">[\s\S]*?<\/span>/,''):prev).replace(/<div class="aidl">[\s\S]*$/,''):''}<span class="rivl">♟ El rival juega <b>${esc(es(mv.san))}</b>${(()=>{if(G.lesson)return '.';let t='';try{t=explainMove(fenR,u,'riv',G.color,'',G.last&&G.last.fenB&&G.last.n===G.sans.length-1?(()=>{try{return new Chess(G.last.fenB).move(G.last.san)}catch(e){return null}})():null)}catch(e){}
      // si tu jugada anterior fue buena, el motor ya contaba con esta amenaza: hay respuesta (no fue un descuido tuyo)
      if(t&&/Ojo: (ataca a la vez|amenaza)/.test(t)&&G.last&&G.last.n===G.sans.length-1&&['book','brill','great','best','exc','good'].includes(G.last.cat))t+=' Tranquilo: tu jugada anterior fue buena, así que esto tiene una buena respuesta. Antes de salvar la pieza, mira también si puedes atacar algo suyo o dar jaque.';
      if(t)return '. '+t;const g2=new Chess(G.fen);t=third(moveIdea(fenR,u).txt||'');t=t?`: ${t}.`:'.';if(g2.in_check())return t+' Te da jaque: protege a tu rey.';
    const at=legalFor(G.fen,G.color==='w'?'b':'w').filter(m=>m.from===mv.to&&m.captured&&m.captured!=='p');return at.length?t+` Ojo: ataca ${pz(at[0].captured,at[0].to)}.`:t})()} Te toca.</span>${G.lesson?'':riskWarn(G)}${variantStatus(G)}${acTurno(G)||plAviso(G)}${tip}${L}`,gameBtns());acFlecha(G);
  // 🍀 solo cuando el motor confirma que la jugada del rival fue claramente peor que la captura que dejó pasar
  const ln=G.lesson?'':luckyNote(fenR,mv,pre,G.color),fenN=G.fen;
  if(ln&&G.evP)G.evP.then(ev=>{if(game!==G||G.fen!==fenN||!ev||ev.cp==null||pre.cp==null)return;const s=G.color==='w'?1:-1;
    if(winPct(s*ev.cp)-winPct(s*pre.cp)<8)return;const el=$('coach').querySelector('.say .rivl');if(el)el.insertAdjacentHTML('beforeend',ln)}).catch(()=>{});
}
function gameUndo(){const G=game;if(!G||G.online||!G.stack.length)return;const Z=G.pz;G.pz=null;
  // funciona al instante: cancela lo que estuviera pendiente (la revisión de tu jugada o la jugada del rival)
  G.gen=(G.gen||0)+1;clearTimeout(G.engT);G.busy=false;PRE=null;PREQ=[];G.wait=null;G.preRival=null;G.over=false;G.rev=false;G.flag='';G.tdraw=false;clearTimeout(reviewT);
  G.undos=(G.undos||0)+1; // cuenta como ayuda para la precisión
  const to=G.stack.pop(),g=new Chess(G.fen0),key=f=>f.split(' ').slice(0,4).join(' ');let n=0;
  if(key(g.fen())!==key(to))for(const x of G.sans){if(!g.move(x,{sloppy:true}))break;n++;if(key(g.fen())===key(to))break}
  // guarda la jugada que deshiciste (si era mala): se ve en la lista y, si fue un error, queda como puzzle
  const L=G.last;let note='';
  if(L&&L.n>n&&['inac','mist','blun'].includes(L.cat)){(G.tried=G.tried||[]).push(probada(L));
    if(['mist','blun'].includes(L.cat)&&L.best&&!G.lesson)try{const P=LS.get('puzzles',{});
      if(!P[L.fenB]){const r=new Chess(G.fen0);let pf=null,pu=null;for(let k=0;k<L.n-1;k++){if(k===L.n-2)pf=r.fen();const m=r.move(G.sans[k],{sloppy:true});if(!m)break;if(k===L.n-2)pu=m.from+m.to+(m.promotion||'')}
        const pm=new Chess(L.fenB).move(L.san,{sloppy:true});
        P[L.fenB]={fen:L.fenB,best:L.best,pv:L.pv,played:L.san,date:new Date().toLocaleDateString('sv'),vs:'Entrenador ('+game0Txt(G.opts||{})+')',solved:0,tries:0,box:0,due:0,kind:L.kind||'',prevFen:pf,prev:pu,playedU:pm?pm.from+pm.to+(pm.promotion||''):null};
        LS.set('puzzles',P);updPuzBtn();note=' Guardé tu jugada <b>'+esc(es(L.san))+'</b> en la lista y como puzzle para repasarla.'}
      else note=' Tu jugada <b>'+esc(es(L.san))+'</b> queda anotada en la lista.'}catch(e){}
    else note=' Tu jugada <b>'+esc(es(L.san))+'</b> queda anotada en la lista.'}
  G.last=null;G.sans.splice(n);if(G.bar)G.bar.length=Math.min(G.bar.length,n+1);clkBack(G,n);G.fen=to;G.pk=null;G.liveV=G.liveT=null;saveLive();
  trySt={fen:G.fen,best:'',sel:null,fails:0,game:true};view={fen:G.fen,hl:null,trying:true,marks:{},arrows:''};draw();
  const A=refreshAid();userTurn('');gameSay((Z?`👍 Bien pensado: no juegas <b>${esc(es(Z.mv.san))}</b>. Busca otra jugada y, antes de moverla, mira otra vez qué puede hacer tu rival.`:'⏪ Rebobinado. Prueba otra jugada.')+note+acTurno(G)+A,gameBtns());acFlecha(G)}
function tcSetup(){const t=tcCfg(),v=t.b/60+'+'+t.i,lista=TCS.some(g=>g[1].some(x=>x.join('+')===v)),otro=t.otro||!lista;
  return `<span class="gtmp"><span class="seg" id="gtseg">${[[0,'Sin tiempo'],[1,'Con tiempo']].map(([k,n])=>`<button type="button" data-v="${k}" class="${!!k===t.on?'on':''}" aria-pressed="${!!k===t.on}">${n}</button>`).join('')}</span>
    <select id="gtc" aria-label="Tiempo para cada uno"${t.on?'':' hidden'}>${TCS.map(([n,L])=>`<optgroup label="${n}">${L.map(([m,i])=>`<option value="${m}+${i}"${!otro&&v===m+'+'+i?' selected':''}>${tcTxt({b:m*60,i})}</option>`).join('')}</optgroup>`).join('')}<option value="otro"${otro?' selected':''}>Otro tiempo…</option></select>
    <span class="gtot" id="gtot"${t.on&&otro?'':' hidden'}><input type="number" id="gtm" min="0.5" max="180" step="0.5" value="${t.b/60}" aria-label="Minutos para cada uno"> min + <input type="number" id="gti" min="0" max="60" step="1" value="${t.i}" aria-label="Segundos que se suman por jugada"> s por jugada</span></span>`}
function tcWire(){const q=$('gtseg');if(!q)return;
  const pon=(o,fix)=>{const t=tcNorm(Object.assign(tcCfg(),o));LS.set('gtiempo',t);q.querySelectorAll('button').forEach(b=>{const on=!!+b.dataset.v===t.on;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    $('gtc').hidden=!t.on;$('gtot').hidden=!t.on||$('gtc').value!=='otro';if(fix){$('gtm').value=t.b/60;$('gti').value=t.i}clkPaint()};
  q.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();pon({on:!!+b.dataset.v});if(+b.dataset.v)$('gtot').hidden?$('gtc').scrollIntoView({block:'nearest'}):$('gtot').scrollIntoView({block:'nearest'})});
  $('gtc').onchange=()=>{const v=$('gtc').value;if(v==='otro'){pon({otro:true});$('gtm').focus();return}const [m,i]=v.split('+');pon({b:m*60,i:+i,otro:false},true)};
  const otro=fix=>{const m=parseFloat($('gtm').value),i=parseFloat($('gti').value);pon({...(m>0?{b:m*60}:{}),...(i>=0?{i}:{}),otro:true},fix)};
  for(const id of ['gtm','gti']){$(id).oninput=()=>otro(false);$(id).onchange=()=>otro(true)}}
function clkNew(tc,S,n){if(!tc||!(tc.b>0))return null;const b=tc.b*1000,C={w:b,b,i:(tc.i||0)*1000,sn:[[b,b]],t:0,s:'',av:{}};
  if(S&&S.sn&&S.sn.length===(n||0)+1){C.w=S.w;C.b=S.b;C.sn=S.sn}return C}
// ¿de quién corre el reloj ahora? '' = detenido (corrección del entrenador, partida en pausa, pestaña oculta…)
function clkSide(G){if(G&&G.online)return onLado(G);if(!G||!G.clk||G.over||G.paused||G.sans.length<2||document.hidden||document.body.classList.contains('home-on'))return '';
  if(G.pk==null&&!(trySt&&trySt.game))return '';const s=G.fen.split(' ')[1];return s===G.color?(G.busy?'':s):(G.wait||G.rev?'':s)}
function clkTick(){const G=game,C=G&&G.clk;if(!C)return;if(G.online){if(!G.over)onTic(G);return}const now=performance.now(),dt=now-C.t,s=clkSide(G);
  // un salto largo es el equipo suspendido, no tiempo pensado
  if(s&&s===C.s&&dt<5000)C[s]=Math.max(0,C[s]-dt);
  C.t=now;C.s=s;
  if(s&&s===G.color&&!C.av[s]&&C[s]<=clkLow(G)){C.av[s]=1;play('lowtime')}
  if(s&&C[s]<=0){clkFlag(G,s);return}
  clkPaint();if(s&&now-(C.g||0)>3000){C.g=now;saveLive()}}
function clkMoved(G,c){const C=G.clk;if(!C)return;if(G.sans.length>2)C[c]+=C.i;C.s='';if(C[c]>clkLow(G)*1.5)C.av[c]=0;C.sn.length=G.sans.length;C.sn.push([Math.round(C.w),Math.round(C.b)])}
// al rebobinar vuelves también al tiempo que tenías en esa jugada
function clkBack(G,n){const C=G.clk;if(!C)return;C.sn.length=Math.min(C.sn.length,n+1);const x=C.sn[C.sn.length-1];C.w=x[0];C.b=x[1];C.s='';C.av={}}
function canMate(fen,c){const L=matOf(fen,c).map(x=>x.toLowerCase());return L.some(x=>'pqr'.includes(x))||L.filter(x=>x==='b').length>1||L.includes('b')&&L.includes('n')||L.filter(x=>x==='n').length>2}
// ⏸ pausa: para los dos relojes, tapa el tablero y el rival espera
function clkPausa(on){const G=game;if(!G||G.online||!G.clk||G.over||!!G.paused===on)return;clkTick();if(G.over)return;if(on)lvDrop();G.paused=on;saveLive();if(on)draw();else clkPaint();
  const b=on?document.querySelector('#pausa button'):null;if(b)b.focus({preventScroll:true})}
function clkFlag(G,s){lvDrop();G.gen=(G.gen||0)+1;clearTimeout(G.engT);G.busy=false;G.wait=null;PRE=null;PREQ=[];G.flag=s;
  if(G.pk!=null){view=G.liveV;trySt=G.liveT;G.pk=null;G.liveV=G.liveT=null}gameOver();drawUser()}
function clkPgn(g,tc,L){if(!tc||!L||!L.length)return g.pgn();g.header('TimeControl',tc.b+(tc.i?'+'+tc.i:''));
  const t=g.pgn(),k=t.lastIndexOf(']\n'),H=t.slice(0,k+2),S=g.history(),R=g.header().Result||'*',f=new Chess(g.header().FEN||undefined),B=f.turn()==='b',n0=+f.fen().split(' ')[5];
  const c=x=>`{[%clk ${Math.floor(x/3600)}:${String(Math.floor(x/60)%60).padStart(2,'0')}:${(x%60<10?'0':'')+(x%60).toFixed(1).replace('.0','')}]}`;
  return H+'\n'+S.map((m,i)=>{const p=i+(B?1:0),n=n0+(p>>1);return `${p%2?(i?'':n+'... '):n+'. '}${m} ${c(L[i]||0)}`}).join(' ')+' '+R}
function clkFmt(ms){const s=ms/1000;if(s<20){const d=Math.floor(s*10+1e-6);return `0:${String(Math.floor(d/10)).padStart(2,'0')}.${d%10}`}
  const x=Math.floor(s+1e-3),h=Math.floor(x/3600),m=Math.floor(x/60)%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x%60).padStart(2,'0')}
function clkPaint(){const G=game,tc=G?(G.clk&&G.opts.tc):inSetup()?tcGet():null,top=flipped?'w':'b',run=G&&G.clk?clkSide(G):'';
  for(const [id,c] of [['top',top],['bot',top==='w'?'b':'w']]){const P=$(id);let e=P.querySelector('.rlj');if(!tc){if(e)e.remove();continue}
    const tipo=(RELOJ[curSkin]||['aguja'])[0],mio=!!G&&!G.over&&c===G.color;
    if(!e||e.dataset.k!==tipo){if(e)e.remove();P.insertAdjacentHTML('beforeend',`<span class="rlj" role="timer" data-k="${tipo}"><svg viewBox="0 0 24 24" aria-hidden="true">${RJI[tipo]}</svg><b class="rjn"></b></span>`);e=P.lastElementChild}
    const ms=G?G.clk[c]:tc.b*1000,t=clkFmt(ms),turno=!!G&&!G.over&&G.fen.split(' ')[1]===c;
    if(e.dataset.t!==t){e.dataset.t=t;e.querySelector('.rjn').innerHTML=t.replace(/./g,x=>/\d/.test(x)?`<i>${x}</i>`:`<u>${x}</u>`);e.style.setProperty('--f',Math.min(1,ms/(tc.b*1000)).toFixed(3))}
    {const q=e.querySelector('.rljp'),k=G&&G.paused?'0':'1';if(!mio||G.online){if(q)q.remove()}else if(!q||q.dataset.pausa!==k){if(q)q.remove();
      e.insertAdjacentHTML('afterbegin',`<button type="button" class="rljp" data-pausa="${k}" title="${k==='1'?'Pausar la partida':'Seguir la partida'}" aria-label="${k==='1'?'Pausar la partida':'Seguir la partida'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="fl" d="${k==='1'?'M6 4h4.500v16H6zM13.500 4H18v16h-4.500z':'M7 4l13 8-13 8z'}"/></svg></button>`)}}
    e.classList.toggle('on',turno);e.classList.toggle('low',!!G&&ms<=clkLow(G));e.classList.toggle('pz',turno&&!run&&G.sans.length>=2&&!G.rev&&!G.busy);
    const yo=G?c===G.color:id==='bot',mi=G&&G.online&&G.online.mira,tt=`${mi?'Reloj de '+mi[c]:yo?'Tu reloj':'Reloj del rival'}${e.classList.contains('pz')?' (en pausa)':''}`;if(e.title!==tt){e.title=tt;e.setAttribute('aria-label',tt)}}
  const pa=!!(G&&G.clk&&G.paused&&!G.over),v=$('pausa');if(!pa){if(v)v.remove()}else if(!v)$('bwrap').insertAdjacentHTML('beforeend',`<div id="pausa" role="dialog" aria-label="Partida en pausa"><b>Partida en pausa</b><span>Los relojes están detenidos.</span><button type="button" class="pri big" data-pausa="0">${GI.play} Seguir jugando</button></div>`)} // la que miraste: no cuenta como tuya
function reviewGame(){const G=game;if(!G)return;const pg=gamePgn(),col=G.color,mi=G.online&&G.online.mira;if(!G.over&&!G.lesson){saveLive();LIVEREV=true}else LIVEREV=false;clearTimeout(reviewT);game=null;trySt=null;view=null;
  const keepG=G.over&&!G.lesson&&!mi?G.opts:null;if(!load(pg))return;
  try{if(G.tried&&G.tried.length){const R=LS.get('rebobinados',{});R[gameKey()]=G.tried;const ks=Object.keys(R);if(ks.length>40)delete R[ks[0]];LS.set('rebobinados',R)}}catch(e){}LASTG=keepG;flipped=col==='b';if(G.online&&!mi&&G.over)juPon(G.online.id,G.online.rival);draw();
  $('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>🔍 ${mi?`Analicemos la partida de ${esc(mi.w)} contra ${esc(mi.b)}.`:'¡Analicemos juntos tu partida!'} Dame unos segundos mientras Stockfish la revisa…${LIVEREV?' Tu partida sigue guardada: cuando quieras, pulsa <b>⏯ Seguir tu partida</b> arriba del tablero.':''}</p></div><div class="row"></div></div>`;
  $('analyze').click()}
function sinpToggle(){const on=!LS.get('sinParar',false);LS.set('sinParar',on);document.querySelectorAll('[data-c="gsinp"]').forEach(b=>{b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});
  const G=game;if(on&&G&&G.wait&&!G.pz&&!G.lesson&&velKey()!=='manual'){const a=G.wait;G.wait=null;gameSay('Seguimos. Ahora mueve el rival…',gameBtns());clearTimeout(G.engT);const gen=G.gen;G.engT=setTimeout(()=>{if(game===G&&G.gen===gen)engineMove(a)},400)}}function playAgain(){const src=(game&&game.opts)||LASTG;if(!src)return;if(src.online){onRevancha(src);return}const o=Object.assign({},src);
  if(o.variant==='c960')try{o.fen=fen960()}catch(e){}
  if(o.fen===new Chess().fen()&&LS.get('gcol','w')==='r')o.color=Math.random()<.5?'w':'b'; // "al azar" vuelve a sortear el color
  if(typeof hideHome==='function')hideHome();startGame(o)}
function gamePgn(){const G=game,init=G.fen0===new Chess().fen();
  const g=new Chess(G.fen0);for(const x of G.sans)g.move(x);
  const res=G.online?G.online.S.res:g.in_checkmate()?(g.turn()==='w'?'0-1':'1-0'):g.in_draw()||G.tdraw?'1/2-1/2':G.resigned?(G.color==='w'?'0-1':'1-0'):G.flag?(G.flag==='w'?'0-1':'1-0'):'*';
  const mi=G.online&&G.online.mira,me=mi?mi[G.color]:'Yo',sf=mi?mi[G.color==='w'?'b':'w']:G.online?G.online.rival:G.elo?`Rival ${eloTxt(G.elo)}`:`Stockfish (nivel ${G.level})`;
  g.header('Event',mi?EVMIRA:G.online?'Partida con un amigo':'Partida contra el entrenador','Site','Jaque y Mate','White',G.color==='w'?me:sf,'Black',G.color==='b'?me:sf,'Result',res,'Date',new Date().toLocaleDateString('sv').replace(/-/g,'.'));
  if(!init)g.header('SetUp','1','FEN',G.fen0);
  if(conPistas(G)&&!G.online)g.header('Pistas',String(G.hints)); // así el análisis sabe que no cuenta
  if(G.undos&&!G.online)g.header('Rebobinadas',String(G.undos));
  return clkPgn(g,G.clk&&G.opts.tc,clkList(G))}
function botGames(){const L=LS.get('partidasBot',[]);if(!Array.isArray(L))return [];const F=L.filter(x=>x&&x.res!=='aband');if(F.length<L.length)LS.set('partidasBot',F);return F}
function saveBotGame(G,res){try{if(!G||G.lesson||G.retry||!G.opts||!G.sans||G.sans.length<2||!['win','lose','draw'].includes(res))return;
  const g=new Chess(G.fen0);for(const x of G.sans)g.move(x);const mate=g.in_checkmate();
  const fin=res==='win'?(mate?'Ganaste por jaque mate':G.flag?'Ganaste por tiempo':'Ganaste'):res==='lose'?(G.resigned?'Te rendiste':mate?'Te dieron jaque mate':G.flag?'Perdiste por tiempo':'Perdiste'):res==='draw'?(g.in_stalemate()?'Tablas por ahogado':g.in_threefold_repetition()?'Tablas por repetición':G.tdraw?'Tablas por tiempo':'Tablas'):'Sin terminar';
  const t=Date.now(),id=G.t0||t,R={id,t,o:G.opts,fen0:G.fen0,sans:G.sans.slice(),color:G.color,elo:G.elo||0,level:G.level||8,res,fin,cnt:Object.assign({inac:0,mist:0,blun:0},G.cnt),hints:G.hints||0,undos:G.undos||0,dur:G.t0?Math.round((t-G.t0)/1000):0,tried:(G.tried||[]).slice(-30)};
  {const v=Object.values(G.cpl||{});if(v.length){R.acpl=Math.round(v.reduce((a,b)=>a+b,0)/v.length);R.nm=v.length}}
  if(G.cpl)R.kinds=G.kin||{};
  if(G.clk)R.ck=clkList(G);
  if(G.online){R.am=G.online.rival;R.on=G.online.id;R.fin=G.online.fin;if(!G.clk)R.dur=0} // am = partida en línea con ese amigo
  // la misma partida (o la versión a medias que guardaste antes) se reemplaza, no se repite
  const L=botGames().filter(x=>x.id!==id&&!(x.res==='aband'&&x.fen0===R.fen0&&x.color===R.color&&x.sans.length<=R.sans.length&&x.sans.every((m,i)=>m===R.sans[i])));
  L.unshift(R);LS.set('partidasBot',L.slice(0,BOTH_MAX))}catch(e){}}
function botPgn(r){const g=new Chess(r.fen0),init=r.fen0===new Chess().fen();for(const x of r.sans)g.move(x);
  const me='Yo',sf=r.am||(r.elo?`Rival ${eloTxt(r.elo)}`:`Stockfish (nivel ${r.level})`),W=r.color==='w';
  const res=r.res==='win'?(W?'1-0':'0-1'):r.res==='lose'?(W?'0-1':'1-0'):r.res==='draw'?'1/2-1/2':'*';
  g.header('Event',r.am?'Partida con un amigo':'Partida contra el entrenador','Site','Jaque y Mate','White',W?me:sf,'Black',W?sf:me,'Result',res,'Date',new Date(r.t).toLocaleDateString('sv').replace(/-/g,'.'));
  if(!init)g.header('SetUp','1','FEN',r.fen0);
  if(conPistas(r))g.header('Pistas',String(r.hints));
  if(r.undos)g.header('Rebobinadas',String(r.undos));
  return clkPgn(g,r.o&&r.o.tc,r.ck)}
// clave con la que el análisis guarda la partida en 'historial' (para mostrar la precisión si ya la analizaste)
// repetir la partida con chess.js es lento: se hace una sola vez por partida y el resultado queda guardado
let BOTK=null,botKT=0;
function botKey(r){try{
  if(!BOTK)BOTK=LS.get('clavesBot',{});
  const id=[r.t,r.fen0||'',r.sans.length,r.sans.slice(-6).join('')].join('|');let k=BOTK[id];
  if(k===undefined){const g=new Chess(r.fen0);k='';for(const x of r.sans){const m=g.move(x);if(!m)break;k+=m.from+m.to}
    k=BOTK[id]=k.slice(0,400);clearTimeout(botKT);
    botKT=setTimeout(()=>LS.set('clavesBot',Object.fromEntries(Object.entries(BOTK).slice(-300))),500)}
  const sf=r.am||(r.elo?`Rival ${eloTxt(r.elo)}`:`Stockfish (nivel ${r.level})`);return k+(r.color==='w'?'Yo'+sf:sf+'Yo')}catch(e){return ''}}
function botWhen(t){const d=new Date(t),now=new Date(),hm=d.toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'}),
    day=x=>x.toLocaleDateString('sv'),yd=new Date(now-864e5);
  return day(d)===day(now)?`hoy, ${hm}`:day(d)===day(yd)?`ayer, ${hm}`:d.toLocaleDateString('es',{day:'numeric',month:'short',year:d.getFullYear()===now.getFullYear()?undefined:'numeric'})+`, ${hm}`}
function botHistBtn(){const n=botGames().length;return n?`<button class="gh" data-c="bhist" title="Revisa las partidas que jugaste con el entrenador">📜 Mis partidas (${n})</button>`:''}
// D: {bot, real:[{t,r,n,tc,li}], pz:[{t,r,n}], an:[{t,e}]}; hasta: solo cuenta lo que pasó antes de esa fecha
function eloCalc(D,hasta){const T=hasta||Infinity,B=D.bot.filter(r=>r.t<=T).slice(0,40),A=D.an.filter(x=>x.t<=T).slice(0,12);
  // de cada tipo de partida (rápida, blitz…) vale el último rating que tenías en esa fecha
  const RL={};for(const x of D.real)if(x.t<=T){const k=(x.li?'li':'cc')+x.tc,o=RL[k];RL[k]={...x,n:x.n+(o?o.n:0)}}
  const R=Object.values(RL).filter(x=>x.n>=3),pz=D.pz.filter(x=>x.t<=T).pop();
  if(B.length<3&&!R.length)return {need:3-B.length};
  const last=Math.max(0,...B.map(r=>r.t),...R.map(r=>r.t),...A.map(r=>r.t)),old=t=>Math.pow(.5,Math.max(0,last-t)/(60*864e5));
  const L=NIVG.map(([e])=>-((e-700)**2)/(2*700**2)),norm=(m,sd)=>NIVG.forEach(([e],i)=>{L[i]-=(e-m)**2/(2*sd*sd)});
  B.forEach((r,k)=>{const w=Math.pow(.93,k)*old(r.t),hp=(r.tried||[]).length*.7,
      wr=.8*w/(r.res==='lose'?1:1+hp),nm=r.nm||0,wq=r.acpl!=null&&nm>=6?.7*w*Math.min(1,nm/20):0,q=Math.log(Math.max(3,r.acpl||0)),bl=(r.cnt||{}).blun||0;
    NIVG.forEach(([e,la,lb],i)=>{const p=1/(1+Math.pow(10,(r.elo-e)/500));L[i]+=wr*(r.res==='win'?Math.log(p):r.res==='lose'?Math.log(1-p):(Math.log(p)+Math.log(1-p))/2)-wq*((q-la)**2/(2*.62*.62)-.6*(bl*Math.log(lb)-lb*nm))})});
  // el rating real es lo más fiable, sobre todo en partidas largas y con muchas partidas
  for(const x of R)norm(x.li?li2cc(x.r):x.r,((TCSD[x.tc]||200)+200/Math.sqrt(x.n)+(x.li?60:0))/Math.sqrt(old(x.t)));
  // la precisión de una sola partida dice poco, y en un puzzle ya sabes que hay algo que encontrar: pesan poco
  A.forEach((x,k)=>norm(x.e,800/Math.sqrt(Math.pow(.9,k)*old(x.t))));
  if(pz&&pz.n>=20)norm(li2cc(pz.r-250),500);
  const mx=Math.max(...L),P=L.map(x=>Math.exp(x-mx)),S=P.reduce((a,b)=>a+b,0),m=NIVG.reduce((a,[e],i)=>a+e*P[i],0)/S,sd=Math.sqrt(NIVG.reduce((a,[e],i)=>a+(e-m)**2*P[i],0)/S);
  // techo 1: con los errores graves que cometes no puedes tener un Elo donde casi nadie falla tanto
  let est=m,techo=null;const Q=B.filter(r=>(r.nm||0)>=6).slice(0,12),nq=Q.reduce((a,r)=>a+r.nm,0),bl=Q.reduce((a,r)=>a+((r.cnt||{}).blun||0),0);
  if(Q.length>=3){let c=Math.max(100,...R.map(x=>x.li?li2cc(x.r):x.r));for(const [e,,b] of NIVG)if(bl/nq<=b+2.2*Math.sqrt(1.6*b/nq))c=Math.max(c,e);if(c<est){est=c+(est-c)*Math.exp((c-est)/150);techo='err'}}
  // techo 2: nunca muy por encima de lo mejor que has demostrado: 125 puntos con una sola victoria, hasta 300 con ocho
  // (una victoria rebobinando demuestra menos; con pistas ni siquiera llega aquí)
  const win=B.filter(r=>r.res!=='lose').map(r=>r.elo-Math.min(300,80*(r.tried||[]).length)),real=R.map(x=>x.li?li2cc(x.r):x.r),
    top=Math.max(0,...win,...real),cap=top?Math.max(...real.map(x=>x+300),...win.map(e=>e+Math.min(300,100+25*win.filter(x=>x>=e).length))):Math.max(...B.map(r=>r.elo));
  if(cap<est){est=cap;techo='top'}
  return {est:Math.max(100,est),sd,last,techo,top,nBot:B.length,R,pz:pz&&pz.n>=20?pz:null,nAn:A.length,blg:Q.length>=3?bl/Q.length:null}}
// Una sola partida no te cambia de nivel: se recorre todo en orden y cada partida mueve tu Elo 40 puntos como mucho
function eloCurva(D){const ev=[...D.bot.map(r=>({t:r.t,m:40,r})),...D.real.map(x=>({t:x.t,m:120})),...D.an.map(x=>({t:x.t,m:15})),...D.pz.map(x=>({t:x.t,m:15}))].sort((a,b)=>a.t-b.t),P=[];let e=null;
  ev.forEach((x,i)=>{const N=eloCalc(D,x.t);if(N.need)return;const o=e;if(i===ev.length-1||ev[i+1].t!==x.t||x.r){e=e==null?N.est:e+Math.max(-x.m,Math.min(x.m,N.est-e));P.push({t:x.t,e:Math.round(e/5)*5,d:o==null?0:Math.round(e/5)*5-Math.round(o/5)*5,r:x.r,N})}});return P}
// rating real por día: LS 'ratingReal' {'cc|usuario|rapid':{'2026-12-21':[rating al final del día, partidas]}}
function ratSave(list){try{const o=LS.get('ratingReal',{}),n={};
  for(const g of [...list].sort((a,b)=>a.t-b.t)){if(!(+g.r>0)||!g.t)continue;const k=`${g.li?'li':'cc'}|${g.u}|${g.tc||'?'}`,d=new Date(g.t*1000).toLocaleDateString('sv'),K=n[k]=n[k]||{};K[d]=[+g.r,(K[d]?K[d][1]:0)+1]}
  for(const k in n){const K=o[k]=o[k]||{};for(const d in n[k])if(!K[d]||n[k][d][1]>=K[d][1])K[d]=n[k][d];for(const d of Object.keys(K).sort().slice(0,-150))delete K[d]}
  const a=JSON.stringify(o);if(a!==localStorage.getItem('ratingReal')){localStorage.setItem('ratingReal',a);return true}}catch(e){}return false}
// partidas de la lista de Chess.com / Lichess, solo las de tus propias cuentas
function ratGames(list){const PF=LS.get('perfiles',{})||{};return ratSave(list.map(g=>{const li=/lichess\.org/i.test(g.url||''),u=String(PF[li?'li':'cc']||'').toLowerCase(),
    P=u&&[g.white,g.black].find(p=>String(p.username).toLowerCase()===u);return P?{li,u,t:g.end_time,r:P.rating,tc:g.time_class}:{}}))}
function ratTodas(){const T=LS.get('todas',null),PF=LS.get('perfiles',{})||{};if(!T||!T.g)return;
  ratSave(Object.entries(T.g).map(([k,g])=>{const li=k.startsWith('li'),u=String(PF[li?'li':'cc']||'').toLowerCase();return u?{li,u,t:g.t,r:g.me,tc:g.tc}:{}}))}
function eloData(){const PF=LS.get('perfiles',{})||{},day=d=>new Date(d+'T23:59:59').getTime(),byT=(a,b)=>a.t-b.t;
  if(!localStorage.getItem('ratingReal')){ratTodas();const c=LS.get('listaPartidas',null);if(c&&Array.isArray(c.g))ratGames(c.g)}
  const real=[];for(const [k,K] of Object.entries(LS.get('ratingReal',{}))){const [s,u,tc]=k.split('|');if(String(PF[s]||'').toLowerCase()!==u)continue;
    for(const d in K)real.push({t:Math.min(Date.now(),day(d)),r:K[d][0],n:K[d][1],tc,li:s==='li'})}
  const h=Object.entries(LS.get('lprH',{})).map(([d,x])=>({t:Math.min(Date.now(),day(d)),r:x[0],n:x[1]})).sort(byT),nd=LS.get('lpdone',[]).length,
    pz=h.length?h:nd&&LS.get('lpr',0)?[{t:0,r:LS.get('lpr',0),n:nd}]:[];
  const an=Object.entries(LS.get('historial',{})).filter(([k,x])=>x&&x.elo&&x.date&&!/YoRival|Rival (Elo \d+|Stockfish.*)Yo$|YoStockfish|Stockfish.*Yo$/.test(k)).map(([k,x])=>({t:Math.min(Date.now(),day(x.date)),e:x.src==='Lichess'?li2cc(x.elo):x.elo})).sort((a,b)=>b.t-a.t);
  return {bot:botGames().filter(nivOk).sort((a,b)=>b.t-a.t),real:real.sort(byT),pz,an}}
function eloEstimado(){const sig=['partidasBot','ratingReal','lprH','perfiles','historial','listaPartidas'].map(k=>{const v=localStorage.getItem(k)||'';return v.length+v.slice(0,60)+v.slice(-60)}).join('~')+new Date().toDateString();
  if(ELOC&&ELOC.sig===sig)return ELOC.v;
  const D=eloData(),C=eloCurva(D),U=C[C.length-1],N=U?{...U.N,est:U.e}:eloCalc(D);
  if(U){const now=Date.now(),h=Math.max(40,N.sd),wk=C.filter(p=>p.t<new Date().setHours(0,0,0,0)-6*864e5).pop(),P=C.filter(p=>p.t>now-90*864e5),k=Math.ceil(P.length/40),b=C.filter(p=>p.r).pop();
    N.lo=Math.max(100,Math.round((N.est-h)/25)*25);N.hi=Math.round((N.est+h)/25)*25;
    N.pts=P.filter((p,i)=>i%k===0||i===P.length-1);
    if(wk){N.d=N.est-wk.e;N.dq='esta semana'}else if(C.length>1){N.d=N.est-C[0].e;N.dq='desde que empezaste'}
    if(b&&b.t>=U.t-864e5&&b!==C[0])N.ult={d:b.d,r:b.r}} // lo que movió la última partida con el entrenador
  ELOC={sig,v:N};return N}
// tarjeta del inicio
function eloBox(){const N=eloEstimado(),n1=x=>String(Math.round(x*10)/10).replace('.',',');
  if(N.need)return `<div class="elob"><div class="el-n"><small>Tu Elo estimado</small><b>?</b></div><div class="el-t"><p>Juega ${plur(N.need,'partida','partidas')} más con el entrenador (sin pistas y de al menos 7 jugadas) o agrega tu cuenta de Chess.com o Lichess, y te digo en qué Elo estás.</p></div></div>`;
  const d=N.d,cls=d>0?'up':d<0?'dn':'eq',tr=d==null?'':`<p class="el-d ${cls}">${eloFlecha(d)} <b>${d>0?`Subiste ${d}`:d<0?`Bajaste ${-d}`:'Sigues igual'}</b> ${d?N.dq:N.dq==='esta semana'?'que hace una semana':''}</p>`;
  const u=N.ult,c=u&&u.r.cnt||{},eb=c.blun||0,ut=u?`<p class="el-u">Última partida${conPistas(botGames()[0])?' sin pistas':''}: <b class="${u.d>0?'up':u.d<0?'dn':''}">${u.d>0?'+':u.d<0?'−':''}${Math.abs(u.d)}</b> · ${u.r.res==='win'?'ganaste':u.r.res==='lose'?'perdiste':'empataste'} contra ${eloTxt(u.r.elo)}, ${eb?plur(eb,'error grave','errores graves'):'sin errores graves'}</p>`:'';
  let g='';if(N.pts.length>=3){const X=N.pts,lo=Math.min(...X.map(p=>p.e)),hi=Math.max(...X.map(p=>p.e)),mid=(lo+hi)/2,sp=Math.max(80,hi-lo),xy=X.map((p,i)=>[4+i*212/(X.length-1),30-(p.e-mid)/sp*44]);
    g=`<svg class="el-g" viewBox="0 0 220 60" role="img" aria-label="Tu Elo estimado: de ${X[0].e} a ${N.est}"><title>De ${X[0].e} a ${N.est}</title><polyline points="${xy.map(p=>p.map(v=>v.toFixed(1)).join()).join(' ')}"/><circle cx="${xy[xy.length-1][0]}" cy="${xy[xy.length-1][1].toFixed(1)}" r="3.5"/></svg>`}
  const TC={rapid:'rápidas',blitz:'blitz',bullet:'bala',daily:'por correspondencia',classical:'clásicas',correspondence:'por correspondencia'},li=[];
  for(const x of N.R)li.push(`<b>Tu rating real:</b> ${x.r} en ${x.li?'Lichess':'Chess.com'} (${TC[x.tc]||esc(x.tc)})${x.li?`, que en Chess.com serían unos ${li2cc(x.r)}`:''}.${x===N.R[0]?' Es lo que más pesa.':''}`);
  if(N.nBot)li.push(`<b>Entrenador:</b> ${plur(N.nBot,'partida','partidas')}. Cuenta contra quién ganas o pierdes y cuánto pierdes en cada jugada. Si rebobinas, la victoria vale menos. Las partidas con pistas no cuentan.`);
  if(N.blg!=null)li.push(`<b>Errores graves:</b> ${n1(N.blg)} por partida.${N.techo==='err'?' Ahora mismo son lo que te frena: con menos errores, tu Elo sube.':' Si cometes muchos, tu Elo no puede subir aunque ganes.'}`);
  if(N.techo==='top')li.push(`<b>Límite:</b> ${N.top?`no te pongo muy por encima de lo mejor que has demostrado hasta ahora (${N.top}). Gana a un rival más fuerte, sin ayudas, y sube.`:'todavía no le has ganado a nadie; en cuanto ganes una, sube.'}`);
  if(N.nAn)li.push(`<b>Partidas analizadas:</b> ${N.nAn}. Pesan poco, porque la precisión de una partida cambia mucho.`);
  if(N.pz)li.push(`<b>Puzzles:</b> nivel ${N.pz.r}. Pesan poco, porque en un puzzle ya sabes que hay algo que encontrar.`);
  return `<div class="elob"><div class="el-n"><small>Tu Elo estimado</small><b>${N.est}</b><span title="Lo más probable es que estés en este rango">entre ${N.lo} y ${N.hi}</span></div><div class="el-t">${tr}${ut}<button type="button" class="lnk el-w" data-h="progreso">Ver tu semana</button><details${eloAb?' open':''}><summary>¿Cómo se calcula?</summary><ul>${li.map(x=>`<li>${x}</li>`).join('')}<li>Lo reciente pesa más. Usa la escala de Chess.com y es una estimación, no un rating oficial.</li></ul></details></div>${g}</div>`}
function nivelJugador(){
  const L=botGames().filter(nivOk).slice(0,10);
  if(L.length<NIV_MIN)return {need:NIV_MIN-L.length,n:L.length};
  const est=eloEstimado().est,cur=L[0].elo,EL=ELOS.filter(e=>e<3200);
  const snap=x=>EL.reduce((a,e)=>Math.abs(e-x)<Math.abs(a-x)?e:a,EL[0]);
  let sug=snap(Math.max(cur-300,Math.min(cur+200,est+100))); // se sube de a poco
  // lo que pasó contra tu rival de ahora manda: si le ganas las últimas 3 subes, si pierdes las 3 bajas
  const vsCur=L.filter(r=>r.elo===cur).slice(0,3),allW=vsCur.length===3&&vsCur.every(r=>r.res==='win'),allL=vsCur.length===3&&vsCur.every(r=>r.res==='lose');
  const vs5=L.filter(r=>r.elo===cur).slice(0,5),w5=vs5.filter(r=>r.res==='win').length,l5=vs5.filter(r=>r.res==='lose').length;
  if(sug>cur&&w5<=l5)sug=cur;if(sug<cur&&w5>l5)sug=cur; // no te sube si le pierdes más de lo que le ganas (ni te baja si le ganas)
  if(allW&&sug<=cur)sug=EL.find(e=>e>cur)||cur;
  if(allL&&sug>=cur)sug=[...EL].reverse().find(e=>e<cur)||cur;
  const R5=L.slice(0,5),W=R5.filter(r=>r.res==='win').length,P=R5.filter(r=>r.res==='lose').length,D=R5.length-W-P,
    err=R5.reduce((a,r)=>a+((r.cnt||{}).mist||0)+((r.cnt||{}).blun||0),0)/R5.length,
    help=R5.reduce((a,r)=>a+(r.tried||[]).length,0);
  return {est,sug,cur,n:L.length,dir:sug>cur?'up':sug<cur?'down':'same',W,P,D,R:R5.length,err,help}}
// el porqué, en palabras simples
function nivelPorque(N){const n1=x=>String(Math.round(x*10)/10).replace('.',',');
  const res=`En tus últimas ${N.R} partidas ganaste ${N.W}, perdiste ${N.P}${N.D?` y empataste ${N.D}`:''}`,
    er=N.err<.5?'casi sin errores':`con unos ${n1(N.err)} errores por partida`,hp=N.help?` y rebobinaste ${plur(N.help,'vez','veces')}`:'';
  const dec=N.dir==='up'?(N.W>N.P?`Ya le ganas seguido a ${eloTxt(N.cur)}, así que te conviene un rival un poco más fuerte para seguir mejorando.`:`Juegas mejor que ${eloTxt(N.cur)}, así que te conviene un rival un poco más fuerte para seguir mejorando.`)
    :N.dir==='down'?`${eloTxt(N.cur)} todavía te cuesta. Baja un poco para afianzar lo que sabes, y cuando le ganes seguido vuelves a subir.`
    :`${eloTxt(N.cur)} es el rival justo para ti ahora: a veces ganas y a veces no. Sigue con él hasta ganarle seguido.`;
  return `${res}, ${er}${hp}. ${dec}`}
// línea para la pantalla de partida nueva
function nivelSetup(){const N=nivelJugador();
  if(N.need)return `<span class="gniv"><span class="gniv-h">📈 Juega ${plur(N.need,'partida','partidas')} más contra el entrenador (sin pistas y de al menos 7 jugadas) y te digo tu nivel y qué rival te conviene.</span></span>`;
  return `<span class="gniv"><span class="gniv-h">📈 <b>Tu nivel: ~${N.est}</b> · Te sugiero <button type="button" class="gniv-b" data-c="gsugsel" data-e="${N.sug}" title="Elegir este rival">${eloTxt(N.sug)}</button> <button type="button" class="gniv-q" data-c="gnivq" aria-expanded="false">¿Por qué?</button></span><span class="gniv-w" hidden>${nivelPorque(N)}</span></span>`}
// botón para jugar ya contra el rival sugerido (mismos ajustes, otro Elo)
function playSug(e){const src=(game&&game.opts)||LASTG;if(!src||!e)return;try{localStorage.setItem('elo',e)}catch(x){}
  const o=Object.assign({},src,{elo:e});if(o.variant==='c960')try{o.fen=fen960()}catch(x){}
  if(o.fen===new Chess().fen()&&LS.get('gcol','w')==='r')o.color=Math.random()<.5?'w':'b';
  if(typeof hideHome==='function')hideHome();startGame(o)}
function sugBtn(cls,elo){const N=nivelJugador();if(N.need||!elo||N.sug===elo)return '';
  return `<button type="button" class="${cls}" data-c="gsug" data-e="${N.sug}" title="Tu nivel estimado es ~${N.est}: este rival te ayuda a seguir mejorando">${nivelIco(N)} <span class="sgv">${N.dir==='up'?'Subir':'Bajar'} a </span>Elo ${N.sug}</button>`}
function showBotHistory(){const L=botGames();if(typeof hideHome==='function')hideHome();
  if(game&&!game.over&&!game.lesson)saveLive();
  PRE=null;PREQ=[];game=null;gs=null;prac=null;trySt=null;clearTimeout(reviewT);
  {const ec=$('ecard');if(ec)ec.classList.add('hid')}if(hist.length&&window.uxClearGame)window.uxClearGame(); // la lista empieza con el tablero limpio
  const prevFen=r=>{try{const g=new Chess(r.fen0);for(const x of r.sans)g.move(x);return g.fen()}catch(e){return new Chess().fen()}};
  view={fen:L.length?prevFen(L[0]):new Chess().fen(),hl:null,marks:{},arrows:'',preview:true};if(L.length)flipped=L[0].color==='b';draw();
  const H=LS.get('historial',{}),ic={win:GI.crown,lose:GI.flag,draw:'½',aband:'…'};
  const rows=L.map(r=>{const c=r.cnt||{},err=(c.mist||0)+(c.blun||0),n=Math.ceil(r.sans.length/2),h=H[botKey(r)],
      dur=r.dur?`${Math.floor(r.dur/60)}:${String(r.dur%60).padStart(2,'0')}`:'',
      bits=[r.color==='w'?'con blancas':'con negras',r.o&&r.o.tc?tcTxt(r.o.tc):'',`${n} jugada${n===1?'':'s'}`,r.am?'en línea':err?`${err} error${err===1?'':'es'}`:'sin errores',c.inac?`${c.inac} imprecisi${c.inac===1?'ón':'ones'}`:'',dur?'⏱ '+dur:''].filter(Boolean).join(' · ');
    return `<button type="button" class="bh-r" data-bh="${r.id}"><span class="gres-i ${r.res==='aband'?'draw':r.res}">${ic[r.res]||'…'}</span><span class="bh-m"><b>${esc(r.fin)}</b> <span class="bh-v">contra ${esc(r.am?r.am:r.elo?eloTxt(r.elo)+(r.elo<3200?' · '+eloName(r.elo):''):'nivel '+LVN[(r.level||8)-1])}</span><small>${esc(botWhen(r.t))} · ${esc(bits)}</small>${r.hints?`<small class="bh-p" title="Pediste ayuda, así que no suma en tu Elo, metas, logros ni estadísticas">${GI.bulb} ${plur(r.hints,'pista','pistas')} · no cuenta</small>`:''}</span>${h&&h.acc!=null?`<span class="bh-a" title="Tu precisión cuando la analizamos">${String(Math.round(h.acc))}%</span>`:''}<span class="bh-go">Revisar ›</span></button>`}).join('');
  $('coach').className='';
  $('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p><b>Tus partidas con el entrenador y con amigos</b><br>${L.length?'Toca una para repasarla jugada por jugada: te explico qué estuvo bien, qué estuvo mal y dónde rebobinaste.':'Todavía no hay ninguna. Cuando termines una partida con el entrenador, aparecerá aquí para que la revises cuando quieras.'}</p>${L.length?`<div class="bh-l">${rows}</div>`:''}</div><div class="row"><button class="pri" data-c="bhnew">${GI.play} Jugar otra</button><span class="sp"></span><button data-c="pback">${GI.exit} Salir</button></div></div>`;
  $('top').innerHTML='<span>Rival</span><span></span>';$('bot').innerHTML='<span>Tú</span><span></span>';
  $('coach').querySelectorAll('[data-bh]').forEach(b=>{b.onclick=e=>{e.stopPropagation();openBotGame(+b.dataset.bh)};
    b.onmouseenter=b.onfocus=()=>{const r=botGames().find(x=>x.id===+b.dataset.bh);if(!r||game||!view||!view.preview)return;flipped=r.color==='b';view.fen=prevFen(r);draw()}})}
function openBotGame(id,r=botGames().find(x=>x.id===id)){if(!r)return;
  LIVEREV=!!liveSaved();clearTimeout(reviewT);game=null;trySt=null;view=null;
  if(!load(botPgn(r)))return;
  try{if(r.tried&&r.tried.length){const R=LS.get('rebobinados',{});R[gameKey()]=r.tried;const ks=Object.keys(R);if(ks.length>40)delete R[ks[0]];LS.set('rebobinados',R)}}catch(e){}
  LASTG=r.o;flipped=r.color==='b';if(r.on&&Date.now()-r.t<30*864e5)juPon(r.on,r.am);draw(); // el servidor borra las partidas a los 30 días
  $('coach').className='';$('coach').innerHTML=`<div class="av">${AV}</div><div class="tx"><div class="say"><p>📜 Repasemos tu partida de ${esc(botWhen(r.t))} contra ${esc(r.am?r.am:r.elo?eloTxt(r.elo):'nivel '+LVN[(r.level||8)-1])}. Dame unos segundos mientras Stockfish la revisa…</p></div><div class="row"></div></div>`;
  $('analyze').click()}
// contorno de una zona (solo los bordes exteriores)
function outline(set,f){let h='';const has=(r,c)=>onB(r,c)&&set.has(SQN(r,c));
  for(const sq of set){const [r,c]=rcOf(sq),[x,y]=dXY(sq);
    const E=[[r-1,c,[0,0,1,0]],[r+1,c,[0,1,1,1]],[r,c-1,[0,0,0,1]],[r,c+1,[1,0,1,1]]];
    for(const [rr,cc,e] of E)if(!has(rr,cc)){let [a,b2,c2,d]=e;if(flipped){a=1-a;b2=1-b2;c2=1-c2;d=1-d}
      h+=`<line x1="${x+a}" y1="${y+b2}" x2="${x+c2}" y2="${y+d}" stroke="${f}" stroke-width=".07" stroke-linecap="round"/>`}}
  return h}
// casillas atacadas por un bando (xr: casilla que los rayos atraviesan, p. ej. el rey rival)
function attackSet(b,white,xr,only){const S=new Set();
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=b[r][c];if(!p||(p===p.toUpperCase())!==white)continue;if(only&&SQN(r,c)!==only)continue;const t=p.toLowerCase();
    const add=(rr,cc)=>{if(onB(rr,cc))S.add(SQN(rr,cc))};
    if(t==='p'){const d=white?-1:1;add(r+d,c-1);add(r+d,c+1)}
    else if(t==='n')for(const [a,b2] of [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]])add(r+a,c+b2);
    else if(t==='k'){for(let a=-1;a<=1;a++)for(let b2=-1;b2<=1;b2++)if(a||b2)add(r+a,c+b2)}
    else{const D=[];if(t!=='b')D.push([1,0],[-1,0],[0,1],[0,-1]);if(t!=='r')D.push([1,1],[1,-1],[-1,1],[-1,-1]);
      for(const [a,b2] of D){let rr=r+a,cc=c+b2;while(onB(rr,cc)){S.add(SQN(rr,cc));if(b[rr][cc]&&SQN(rr,cc)!==xr)break;rr+=a;cc+=b2}}}}
  return S}
// la "caja": casillas a las que puede llegar el rey rival sin pasar por casillas controladas
function kingBox(fen,myW){const b=parseFen(fen),k=findP(b,myW?'k':'K')[0];if(!k)return new Set();
  const att=attackSet(b,myW,k),seen=new Set([k]),q=[k];
  while(q.length){const [r,c]=rcOf(q.pop());for(let a=-1;a<=1;a++)for(let b2=-1;b2<=1;b2++){const rr=r+a,cc=c+b2;if(!onB(rr,cc))continue;
    const n=SQN(rr,cc),p=b[rr][cc];if(seen.has(n)||att.has(n)||(p&&(p===p.toUpperCase())!==myW))continue;seen.add(n);q.push(n)}}
  return seen}
function refreshAid(){
  const G=game;if(!G||!G.lesson||!G.lesson.aid||!view)return '';
  const f=AIDS[G.lesson.aid],r=f&&f(G.fen,G.color==='w');
  view.aid=r?`<g class="aid">${r.svg}</g>`:'';draw();
  return r&&aidOn?`<span class="aidl">💡 ${r.txt}</span>`:'';
}
function showLessons(){game=null;trySt=null;view=null;draw();const F=LS.get('finales',{});let grp='',h='';
  LESSONS.forEach((l,i)=>{if(l.grp!==grp){grp=l.grp;h+=`<h4>${esc(grp)}</h4>`}h+=`<button data-c="lesson" data-l="${i}">${F[l.id]?'✅':'♟'} ${esc(l.name)}</button>`});
  gameSay(`Elige un ejercicio. Te explico el plan con dibujos en el tablero (💡), tú juegas y Stockfish defiende lo mejor posible.<div class="lessons">${h}</div>`,'<button data-c="pback">Salir</button>')}
function startLesson(i){const l=LESSONS[i];startGame({fen:l.fen,color:'w',level:8,lesson:l})}
function temaOf(p){if(p.tema)return p.tema;let t='pos';
  try{const N=narrate(p.fen,p.pv||p.best,new Chess(p.fen).turn()),my=N.steps.filter(x=>x.mine);
    if(N.steps.some(x=>x.mine&&x.mv.san.includes('#')))t='mate';
    else if(my.some(x=>/horquilla/.test(x.text)))t='fork';
    else if(my.some(x=>/clavada/.test(x.text)))t='pin';
    else if(my.some(x=>/descubierto/.test(x.text)))t='disc';
    else if(my[0]&&my[0].mv.captured&&/ganas/.test(N.summary))t='free';}catch(e){}
  const P=LS.get('puzzles',{});if(P[p.fen]){P[p.fen].tema=t;LS.set('puzzles',P)}p.tema=t;return t}
function grupoOf(p){const t=temaOf(p);if(t!=='pos')for(const g in GRUPOS)if(GRUPOS[g].t.includes(t))return g;
  for(const g in GRUPOS)if(GRUPOS[g].k.includes(p.kind))return g;return 'pos'}
function grupoStats(){const all=Object.values(LS.get('puzzles',{})),C={};
  for(const g in GRUPOS)C[g]={n:0,due:0,ok:0,tr:0,veces:0};
  for(const p of all){const c=C[grupoOf(p)];c.n++;if(isDue(p))c.due++;c.ok+=p.solved||0;c.tr+=p.tries||0}
  // veces que caíste en cada tipo de error en tus partidas analizadas (incluye imprecisiones)
  for(const h of Object.values(LS.get('historial',{})))for(const k in (h.kinds||{}))for(const g in GRUPOS)if(GRUPOS[g].k.includes(k))C[g].veces+=h.kinds[k];
  for(const g in C){const c=C[g];c.veces=Math.max(c.veces,c.n);c.acc=c.tr?Math.round(c.ok/c.tr*100):null}
  return C}
function showPuzMenu(){
  const all=Object.values(LS.get('puzzles',{}));
  game=null;gs=null;prac=null;trySt=null;view=null;puzGrupo='';LPG='';draw();
  const C=grupoStats(),due=all.filter(isDue).length;
  const tac=Object.keys(GRUPOS).filter(g=>g!=='pos');
  // lo que más fallas: más errores, y a igualdad, peor porcentaje de acierto
  const rank=Object.keys(GRUPOS).filter(g=>C[g].veces).sort((a,b)=>(C[b].veces*(1.5-(C[b].acc==null?50:C[b].acc)/100))-(C[a].veces*(1.5-(C[a].acc==null?50:C[a].acc)/100)));
  const weak=rank.find(g=>g!=='pos')||rank[0]||'';
  const rows=[...rank,...tac.filter(g=>!rank.includes(g))].map(g=>{const G=GRUPOS[g],c=C[g];
    const info=c.veces?`${c.veces} ${c.veces>1?'errores':'error'}${c.acc!=null?` · aciertas ${c.acc}%`:''}`:'sin errores aún';
    return `<button class="wt${g===weak?' weak':''}" data-c="zgrp" data-g="${g}" title="${G.d}${c.n?` Tienes ${c.n} ${c.n>1?'puzzles':'puzzle'} con tus errores de este tipo.`:''}${G.lp.length?' Cuando se acaban, sigues con puzzles de Lichess del mismo tema.':''}"><span class="wi">${G.i}</span><span class="wx"><b>${G.n}</b><span class="line">${g===weak?'⚠ ':''}${info}</span></span></button>`}).join('');
  puzSay(`<b title="Toca un tema: primero salen tus propios errores y luego puzzles de Lichess del mismo tema">🎯 Tus errores por tema</b>
  <div class="lessons wtop">${weak&&GRUPOS[weak].lp.length?`<button class="pri" data-c="zgrp" data-g="${weak}" title="Entrena el tema donde más te equivocas">🎯 Lo que más fallo</button>`:''}<button${weak&&GRUPOS[weak].lp.length?'':' class="pri"'} data-c="zday" title="Tus puzzles que toca repasar hoy">🔁 Repaso de hoy (${due})</button></div><div class="wlist">${rows}</div>`,'');
}
// puzzles de Lichess (los que vienen dentro de la app) del mismo tema que un grupo de errores
function lpGrupo(g,pre){const G=GRUPOS[g];if(!G||!G.lp.length){showPuzMenu();return}
  puzGrupo=g;LPG=g;lpTema=G.lp.join(',');lpNext(pre)}
// ---------- Rejugar desde tu error contra el bot ----------
function rivalElo(){const myW=isMyGame()?myWhite():!flipped,e=+((myW?meta.BlackElo:meta.WhiteElo)||0),L=ELOS.filter(x=>x<3200);
  if(!(e>0))return {elo:+localStorage.getItem('elo')||800,src:''};
  return {elo:L.reduce((a,x)=>Math.abs(x-e)<Math.abs(a-e)?x:a,L[0]),src:e}}
function startRetry(fi){if(!an||!(fi>=0)||fi>hist.length-1&&fi!==hist.length)return;
  const fen=fens[fi],col=new Chess(fen).turn(),h=hist[fi],own=h&&h.color===col,m=own?an.moves[fi]:null,E=rivalElo();
  if(new Chess(fen).game_over())return;
  const R={fi,back:idx,flip:flipped,san:own?h.san:'',cat:m?m.cat:'',n:Math.floor(fi/2)+1,vs:(col==='w'?meta.Black:meta.White)||'',src:E.src,rivalErr:!own&&fi>0?hist[fi-1].san:''};
  startGame({fen,color:col,elo:E.elo,retry:R})}
function retryIntro(o){const R=o.retry,lab=R.cat&&CATS[R.cat]?CATS[R.cat][1].toLowerCase():'error';
  const riv=`Rival: ${eloTxt(o.elo)}${R.src?` (como ${esc(R.vs||'tu rival')}, que tenía ${R.src})`:''}.`;
  if(R.fromPuzzle)return `<b>♟ Seguir contra el bot</b><br>Ya encontraste la mejor jugada. Ahora sigue la partida y gánala. ${riv}`;
  if(R.san)return `<b>♟ Rejugar desde tu error</b><br>Volvemos a la jugada ${R.n}, justo antes de <b>${esc(es(R.san))}</b> (${lab}). ${riv} Esta vez busca algo mejor y sigue la partida hasta el final. Te toca.`;
  return `<b>♟ Jugar desde aquí</b><br>Tu rival acaba de equivocarse con <b>${esc(es(R.rivalErr||''))}</b>. ${riv} ¿Sabes aprovecharlo? Te toca.`}
function retryNote(R,mv,cat){const was=`<b><s>${esc(es(R.san))}</s></b>`;
  if(mv.san===R.san)return '🔁 Es la misma jugada que hiciste en la partida. ';
  if(['best','exc','great','brill'].includes(cat))return `✨ ¡Esta vez sí! En la partida jugaste ${was}. `;
  if(cat==='good')return `Mejor que lo que jugaste en la partida (${was}). `;
  return `En la partida jugaste ${was}; esta tampoco es la mejor. `}
function retryBack(){const G=game,R=G&&G.retry;PZN='';prac=null;trySt=null;view=null;game=null;gs=null;try{localStorage.removeItem('partidaViva')}catch(e){}
  if(R&&R.flip!=null)flipped=R.flip;if(R&&R.back!=null)go(R.back);else draw()}
// ---------- Momentos clave ----------
function keyMoments(){if(!an)return [];return an.moves.map((m,i)=>({i,loss:m.loss,m})).filter(x=>x.loss>=8).sort((a,b)=>b.loss-a.loss).slice(0,4).sort((a,b)=>a.i-b.i)}
function showMoments(){const K=keyMoments(),myC=flipped?'b':'w';
  puzSay(`Estas jugadas decidieron la partida. Toca una para revisarla:<div class="lessons">${K.map(({i,loss,m})=>{const h=hist[i],n=Math.floor(i/2)+1+(h.color==='w'?'. ':'... '),c=CATS[dcat(m)];
    return `<button data-c="kgo" data-to="${i+1}">${n}${esc(es(h.san))} <span class="tag ${c[2]}">${c[0]}</span> ${h.color===myC?'Tú':'Tu rival'}: ${loss>=30?'cambió el resultado':'perdió mucha ventaja'} (−${Math.round(loss)}% de probabilidad de ganar)</button>`}).join('')}</div>`,'<button data-c="restart">Ver desde el inicio</button>')}
// ---------- Tú contra tu rival ----------
function showVsRival(){if(!an)return;const myW=!flipped;
  const S=w=>{const o={acc:0,n:0,blun:0,mist:0,inac:0,good:0,apertura:0,'medio juego':0,final:0,t:0,tn:0};
    an.moves.forEach((m,i)=>{if(m.white!==w)return;o.n++;o.acc+=m.acc;if(o[m.cat]!=null)o[m.cat]++;if(['brill','great','best'].includes(m.cat))o.good++;
      if(['inac','mist','blun'].includes(m.cat))o[phaseOf(i)]++;if(TIME&&TIME.spent[i]!=null){o.t+=TIME.spent[i];o.tn++}});
    o.acc=sideAcc(w)||0;return o};
  const Y=S(myW),R=S(!myW);
  const rows=[['Precisión',Y.acc.toFixed(1),R.acc.toFixed(1),Y.acc-R.acc],['★ Mejores jugadas',Y.good,R.good,Y.good-R.good],
    ['?? Errores graves',Y.blun,R.blun,R.blun-Y.blun],['? Errores',Y.mist,R.mist,R.mist-Y.mist],['?! Imprecisiones',Y.inac,R.inac,R.inac-Y.inac],
    ['Fallos en la apertura',Y.apertura,R.apertura,R.apertura-Y.apertura],['Fallos en el medio juego',Y['medio juego'],R['medio juego'],R['medio juego']-Y['medio juego']],['Fallos en el final',Y.final,R.final,R.final-Y.final]];
  if(Y.tn&&R.tn)rows.push(['Tiempo medio por jugada',fmtT(Y.t/Y.tn),fmtT(R.t/R.tn),0]);
  const cell=(v,d,me)=>`<td class="n" style="${d&&(me?d>0:d<0)?'color:var(--ok);font-weight:700':''}">${v}</td>`;
  const T=(t,L)=>`<table class="vs"><tr><th>${t}</th><th class="n">Tú</th><th class="n">Rival</th></tr>${L.map(([k,a,b,d])=>`<tr><td>${k}</td>${cell(a,d,1)}${cell(b,d,0)}</tr>`).join('')}</table>`;
  const tb=`<div class="vsw">${T('Calidad',rows.slice(0,5))}${T('Fallos por fase',rows.slice(5).map(r=>[r[0].replace(/^Fallos en (el |la )?/,'').replace(/^Tiempo medio por jugada/,'⏱ Tiempo por jugada').replace(/^./,x=>x.toUpperCase()),r[1],r[2],r[3]]))}</div>`;
  const ph=['apertura','medio juego','final'],worse=ph.filter(f=>Y[f]>R[f]),better=ph.filter(f=>Y[f]<R[f]);
  let v=Y.acc>=R.acc?`Jugaste más preciso que tu rival (${Y.acc.toFixed(1)} contra ${R.acc.toFixed(1)}).`:`Tu rival jugó más preciso (${R.acc.toFixed(1)} contra ${Y.acc.toFixed(1)}).`;
  if(worse.length)v+=` Fallaste más que tu rival en ${worse.join(' y ')}.`;if(better.length)v+=` Fuiste mejor en ${better.join(' y ')}.`;
  puzSay(`<b>⚖ Tú contra tu rival</b> <span class="line">${v} En verde, quién lo hizo mejor.</span>${tb}`,'<button data-c="vsback">Volver al resumen</button>');
}
// ---------- Exportar PGN comentado ----------
// PGN limpio de lo que hay ahora: la partida contra el bot en curso, o la partida cargada
function currentPgn(){if(game&&!game.lesson&&game.sans.length)return gamePgn();if(!hist.length)return '';
  const g=new Chess(fens[0]);for(const h of hist)g.move({from:h.from,to:h.to,promotion:h.promotion});
  const H=Object.assign({},meta);if(fens[0]!==new Chess().fen()){H.SetUp='1';H.FEN=fens[0]}
  for(const [k,v] of Object.entries(H))if(v!=null&&v!=='')g.header(k,String(v));return g.pgn({max_width:80})}
async function copyPgn(){const t=currentPgn();if(!t){toast('No hay ninguna partida para copiar.');return}
  let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
  if(!ok){try{const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.append(a);a.select();ok=document.execCommand('copy');a.remove()}catch(e){}}
  toast(ok?'📋 PGN copiado. Pégalo donde quieras (Ctrl+V).':'No pude copiar el PGN.')}
function exportPgn(){if(!an)return;
  const NAG={brill:' $3',great:' $1',inac:' $6',mist:' $2',blun:' $4'};
  const H=Object.assign({},meta,{Annotator:'Jaque y Mate (Stockfish)'});
  let out=Object.entries(H).map(([k,v])=>`[${k} "${String(v).replace(/"/g,"'")}"]`).join('\n')+'\n\n';
  const startB=fens[0].split(' ')[1]==='b',n0=+fens[0].split(' ')[5]||1;let mv='';
  hist.forEach((h,i)=>{const m=an.moves[i],pos=an.pos[i+1],num=n0+Math.floor((i+(startB?1:0))/2);
    if(h.color==='w')mv+=`${num}. `;else if(i===0)mv+=`${num}... `;
    mv+=h.san+(NAG[m.cat]||'');
    const c=[];const ev=pos.sc&&pos.sc.t==='mate'?`#${pos.sc.v}`:(pos.cp/100).toFixed(2);c.push(`[%eval ${ev}]`);
    if(['inac','mist','blun','brill','great'].includes(m.cat)){let txt=CATS[m.cat][1]+'.';
      try{const ex=explain(i);if(ex.Q[0])txt+=' '+plain(ex.Q[0]);}catch(e){}
      if(m.bestSan&&!m.isBest)txt+=` Mejor era ${es(m.bestSan)}.`;c.push(txt.replace(/[{}]/g,''))}
    {const nt=noteOf(i+1);if(nt)c.push('Nota: '+nt.replace(/[{}]/g,''))}
    mv+=` {${c.join(' ')}} `});
  out+=mv.trim()+' '+(meta.Result||'*')+'\n';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'application/x-chess-pgn'}));
  a.download=`${(meta.White||'blancas')}-vs-${(meta.Black||'negras')}.pgn`.replace(/[^\w.-]+/g,'_');document.body.append(a);a.click();a.remove();
  try{navigator.clipboard&&navigator.clipboard.writeText(out)}catch(e){}
  const p=$('coach').querySelector('.say');if(p)p.insertAdjacentHTML('beforeend','<p class="line">✅ PGN comentado descargado (y copiado). Puedes pegarlo en Chess.com → Analizar, o en Lichess → Estudio.</p>');
}
function spokenSan(t){return t.replace(/O-O-O/g,'enroque largo').replace(/O-O/g,'enroque corto').replace(/\b([RDTAC])?([a-h]?[1-8]?)x([a-h][1-8])(=?[DTAC])?([+#])?/g,(m,p,f,sq,pr,ch)=>`${p?SPK[p]:'peón'} captura en ${sq}${pr?' y corona '+SPK[pr.replace('=','')]:''}${ch==='#'?', jaque mate':ch?', jaque':''}`)
  .replace(/\b([RDTAC])([a-h]?[1-8]?)([a-h][1-8])([+#])?/g,(m,p,f,sq,ch)=>`${SPK[p]} a ${sq}${ch==='#'?', jaque mate':ch?', jaque':''}`)}
function speak(html){if(!voz||!window.speechSynthesis)return;clearTimeout(spkT);spkT=setTimeout(()=>{
  const d=document.createElement('div');d.innerHTML=html;d.querySelectorAll('details,.jtog,button,.line').forEach(x=>x.remove());
  d.querySelectorAll('b').forEach(b=>b.textContent=spokenSan(b.textContent));
  const txt=d.textContent.replace(/[⭐⚡🐢💡🎉👏✓★!?]{2,}/g,'').replace(/\s+/g,' ').trim();if(!txt)return;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang='es-ES';u.rate=1.05;
  const v=speechSynthesis.getVoices().find(v=>/^es/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)},300)}
function speakCur(force){if(!voz)return;const s=$('coach').querySelector('.say');if(!s)return;speak(s.contains(CUR)?CUR.innerHTML:s.innerHTML)}
function showMasters(){game=null;gs=null;prac=null;trySt=null;view=null;draw();const S=LS.get('maestros',{});
  puzSay(`<b>Adivina la jugada.</b> Juegas el bando del ganador: en cada turno propones tu jugada y te digo qué tan cerca estuviste del maestro (10 puntos si es exacta).<div class="lessons">${Object.entries(MASTERS).map(([k,g])=>`<button data-c="mgame" data-g="${k}">${S[k]!=null?'✅':'♟'} <b>${g[0]}</b> · ${g[2]}${S[k]!=null?` · tu mejor: ${S[k]}%`:''}</button>`).join('')}</div>`,'')}
function startGuess(k){const G=MASTERS[k],g=new Chess(),sans=[];for(const t of G[4].replace(/\d+\./g,' ').split(/\s+/).filter(Boolean)){const m=g.move(t,{sloppy:true});if(!m)break;sans.push(m)}
  game=null;prac=null;flipped=G[3]==='b';gs={k,G,moves:sans,ply:0,pts:0,max:0,busy:false};
  view={fen:new Chess().fen(),hl:null,trying:true,marks:{},arrows:''};trySt={fen:view.fen,best:'',sel:null,fails:0,guess:true};draw();
  puzSay(`<b>${G[0]}</b> · ${G[1]} (${G[2]}). ${G[5]}`,'');
  setTimeout(guessNext,700)}
function guessFen(){const g=new Chess();for(const m of gs.moves.slice(0,gs.ply))g.move(m.san);return g.fen()}
function guessNext(){const S=gs;if(!S)return;
  if(S.ply>=S.moves.length){const pc=Math.round(S.pts/Math.max(1,S.max)*100);const L=LS.get('maestros',{});L[S.k]=Math.max(L[S.k]||0,pc);LS.set('maestros',L);
    trySt=null;view.trying=false;draw();setTimeout(()=>sfx('ok'),200);
    puzSay(`🏁 ¡Fin de la partida! Conseguiste <b>${S.pts} de ${S.max}</b> puntos (${pc}%). ${pc>=80?'¡Juegas como un maestro!':pc>=50?'¡Muy bien! Entendiste las ideas principales.':'Las partidas de maestros cuestan: repítela y verás cómo mejoras.'}`,'<button class="pri" data-c="mgame" data-g="'+S.k+'">Otra vez</button><button data-c="mlist">Otras partidas</button>');return}
  const m=S.moves[S.ply];
  if(m.color!==S.G[3]){ // jugada del rival: se hace sola
    S.ply++;view={fen:guessFen(),hl:m,trying:true,marks:{},arrows:''};trySt={fen:view.fen,best:'',sel:null,fails:0,guess:true};draw();animate(m.from,m.to,m);
    setTimeout(guessNext,350);return}
  const n=Math.floor(S.ply/2)+1;
  const L0=S.last||'';S.last='';if(L0&&SEN)SEN.st=trySt;
  puzSay(`${L0?L0+'<span class="line">':''}Puntos: <b>${S.pts}</b> de ${S.max}. ${S.ply?`El rival jugó <b>${esc(es(S.moves[S.ply-1].san))}</b>. `:''}Jugada ${n}: ¿qué jugarías tú?${L0?'</span>':''}`,'<button data-c="mskip">Ver la jugada</button>');
}
async function guessMove(from,to){const S=gs;if(!S||S.busy)return;
  const fen=guessFen(),g=new Chess(fen),mv=g.move({from,to,promotion:'q'});if(!mv){trySt.sel=null;view.marks={};draw();return}
  const real=S.moves[S.ply];S.busy=true;S.max+=10;SEN=null;
  view={fen:g.fen(),hl:mv,trying:true,marks:{},arrows:''};draw();animate(mv.from,mv.to,mv);
  let pts=0,msg='';
  if(mv.from===real.from&&mv.to===real.to){pts=10;msg=`🎯 ¡Exacto! <b>${esc(es(real.san))}</b> es lo que jugó el maestro. +10`;setTimeout(()=>sfx('ok'),150)}
  else{puzSay('Comparando tu jugada con la del maestro…','');
    try{const g2=new Chess(fen);g2.move(real.san);const a=await evalPos(g.fen(),11,450),b=await evalPos(g2.fen(),11,450);
      const s=S.G[3]==='w'?1:-1,loss=Math.max(0,winPct(s*b.cp)-winPct(s*a.cp));
      pts=loss<=2?8:loss<=5?5:loss<=10?3:0;
      msg=`${pts>=8?'👍 ¡Muy cerca!':pts>=5?'Bastante bien.':pts?'Se puede mejorar.':'Lejos de la idea del maestro.'} Tu <b>${esc(es(mv.san))}</b> vale ${pts} de 10. El maestro jugó <b>${esc(es(real.san))}</b> (flecha verde).`}
    catch(e){msg=`El maestro jugó <b>${esc(es(real.san))}</b> (flecha verde).`}}
  if(gs!==S)return;S.pts+=pts;
  view.badge={sq:mv.to,cat:pts===10?'best':pts>=8?'exc':pts>=5?'good':pts?'inac':'mist'};draw();senal(pts>=5,mv.san,pts===10?'¡Exacto!':`${pts} de 10`);
  setTimeout(()=>{if(gs!==S)return;S.ply++;view={fen:guessFen(),hl:real,trying:true,marks:{},arrows:pts===10?'':arrow(real.from+real.to,'#5b9e3a'),badge:pts===10?sello(real,true):null};trySt={fen:view.fen,best:'',sel:null,fails:0,guess:true};draw();
    if(pts!==10)animate(real.from,real.to,real);S.busy=false;
    S.last=pts===10?'':msg;if(SEN)SEN.st=trySt;puzSay(msg+` <span class="line">Puntos: ${S.pts} de ${S.max}.</span>`,'');setTimeout(guessNext,pts===10?900:2200)},pts===10?300:900);
}
function guessSkip(){const S=gs;if(!S||S.busy)return;const real=S.moves[S.ply];S.max+=10;S.ply++;
  view={fen:guessFen(),hl:real,trying:true,marks:{},arrows:arrow(real.from+real.to,'#5b9e3a')};trySt={fen:view.fen,best:'',sel:null,fails:0,guess:true};draw();animate(real.from,real.to,real);
  puzSay(`El maestro jugó <b>${esc(es(real.san))}</b>.`,'');setTimeout(guessNext,1500)}
function set3Dpz(k){if(!B3PZ[k])k='clasicas';LSk.set('b3pz',k);document.body.dataset.b3pz=k;if(LSk.get('b3d','no')==='no')set3D(LSk.get('b3last','madera'));else markMenu()}
function set3Dcol(k){if(!B3COL[k])k='tablero';LSk.set('b3col',k);document.body.dataset.b3col=k;if(LSk.get('b3d','no')==='no')set3D(LSk.get('b3last','madera'));else markMenu()}
function set3D(k,quiet){if(!B3D[k])k='no';LSk.set('b3d',k);if(k!=='no')LSk.set('b3last',k);
  document.body.dataset.b3pz=B3PZ[LSk.get('b3pz','clasicas')]?LSk.get('b3pz','clasicas'):'clasicas';document.body.dataset.b3col=B3COL[LSk.get('b3col','tablero')]?LSk.get('b3col','tablero'):'tablero';
  document.body.classList.toggle('b3d',k!=='no');document.body.dataset.b3=k;
  size3D();markMenu();if(!quiet&&typeof draw==='function')try{draw()}catch(e){}}
// la perspectiva depende del tamaño del tablero (en el celular y en la PC se ve igual)
function size3D(){const b=document.getElementById('board');if(b)b.parentElement.style.setProperty('--b3p',Math.round(Math.max(600,b.clientWidth*2.4))+'px')}
function applyBoard(){const k=LSk.get('tabColor','tema'),b=BOARDS[k],c=SKINS[curSkin].c,r=document.documentElement.style;
  r.setProperty('--lt',b&&b[1]?b[1]:c[7]);r.setProperty('--dk',b&&b[2]?b[2]:c[8]);
  const im=boardImg(k);if(im)r.setProperty('--bimg',`url("${new URL(im,document.baseURI).href}")`);document.body.classList.toggle('tabimg',!!im);markMenu()}
function setCoords(k){if(!COORDS[k])k='in';LSk.set('coords',k);applyCoords()}
function applyCoords(){const k=LSk.get('coords','in');for(const c of ['out','no'])document.body.classList.toggle('co-'+c,k===c);markMenu()}
function setBoard(k){LSk.set('tabColor',BOARDS[k]?k:'tema');applyBoard()}
// piezas "con ojitos": las clásicas con ojos que parpadean y miran a los lados (diseño propio)
function mkOjitos(src,surp){
  const E={P:[[19.9,21],[25.1,21],2.6],R:[[19,23.6],[26,23.6],3.1],B:[[19.9,25],[25.1,25],2.5],N:[[14.4,15.4],[19.8,14.2],2.6],Q:[[19.2,23.2],[25.8,23.2],3],K:[[18.8,25.8],[26.2,25.8],2.9]};
  const out={};let n=0;
  for(const k in src){const t=k[1],[a,b,r]=E[t];n++;
    let svg=src[k];if(svg.startsWith('data:'))svg=svg.includes('base64,')?atob(svg.split(',')[1]):decodeURIComponent(svg.split(',')[1]);
    const R=surp?r*1.18:r,pr=surp?R*.32:R*.5,ph=(n*1.37)%6,bl=(3.6+n*.53).toFixed(2);
    const look=surp?'':`<animateTransform attributeName="transform" type="translate" values="0 0;0 0;${(R*.38).toFixed(2)} 0;${(R*.38).toFixed(2)} 0;${(-R*.38).toFixed(2)} ${(R*.15).toFixed(2)};${(-R*.38).toFixed(2)} ${(R*.15).toFixed(2)};0 0" keyTimes="0;.2;.3;.5;.6;.85;1" dur="7s" begin="-${ph}s" repeatCount="indefinite"/>`;
    const eye=([x,y])=>`<g transform="translate(${x} ${y})"><g>${surp?'':`<animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 .08;1 1" keyTimes="0;.93;.965;1" dur="${bl}s" begin="-${ph}s" repeatCount="indefinite"/>`}<circle r="${R}" fill="#fff" stroke="#111" stroke-width=".9"/><g>${look}<circle r="${pr.toFixed(2)}" fill="#111"/><circle cx="${(-pr*.35).toFixed(2)}" cy="${(-pr*.4).toFixed(2)}" r="${(pr*.32).toFixed(2)}" fill="#fff"/></g></g></g>`;
    const mouth=surp?`<ellipse cx="${(a[0]+b[0])/2}" cy="${a[1]+R+1.9}" rx="1.1" ry="1.4" fill="#111" stroke="#fff" stroke-width=".4"/>`:'';
    out[k]=svg.replace(/<\/svg>\s*$/,`<g class="ojos">${eye(a)}${eye(b)}${mouth}</g></svg>`);
  }
  return out}
function setPieces(k,quiet){if(k!=='cburnett'&&!PSETS[k])k='cburnett';else LSk.set('piezas',k);// si no cargaron, se ven las clásicas pero no se pierde tu elección
  document.body.classList.toggle('pz-oj',k==='ojitos');
  for(const p in PIECES0)PIECES[p]=k==='cburnett'?PIECES0[p]:psrc(PSETS[k].s[p]);markMenu();if(!quiet&&typeof draw==='function')try{draw()}catch(e){}}
function markMenu(){const v={tema:curSkin,tab:LSk.get('tabColor','tema'),pz:LSk.get('piezas','cburnett'),v3:LSk.get('b3d','no'),v3v:LSk.get('b3d','no')==='no'?'no':'si',v3pz:LSk.get('b3pz','clasicas'),v3col:LSk.get('b3col','tablero'),co:LSk.get('coords','in')};
  document.querySelectorAll('#themes button[data-k]').forEach(b=>b.classList.toggle('on',v[b.dataset.g]===b.dataset.k))}