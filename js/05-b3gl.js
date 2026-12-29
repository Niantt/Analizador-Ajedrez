
// ---------- tablero 3D de verdad (three.js) ----------
// Se dibuja con WebGL detrás del tablero normal, que queda transparente encima: así los clics, flechas,
// marcas e insignias siguen funcionando igual. La cámara copia exactamente la inclinación CSS del modo 3D.
(function(){
'use strict';
const board=document.getElementById('board'),bwrap=document.getElementById('bwrap');if(!board||!bwrap)return;
const RAD=Math.PI/180,ANG=36*RAD;
const TH={
  madera:{lt:'#f3d9ab',dk:'#a96f3c',pat:'wood',fr:{c:0x5a3019,r:.55},w:{c:0xf3e2c0,r:.38},b:{c:0x3a2415,r:.38}},
  marmol:{lt:'#f1eee8',dk:'#5d726d',pat:'marble',fr:{c:0xd9b54a,r:.35,m:.35},w:{c:0xf7f4ef,r:.12},b:{c:0x1f2b29,r:.14}},
  hielo:{lt:'#eef9ff',dk:'#7db8de',pat:'ice',fr:{c:0xcdeefe,r:.08,m:.1},w:{c:0xffffff,r:.04,op:.8},b:{c:0x3f86b8,r:.05,op:.86}},
  ojitos:{lt:'#fff3dc',dk:'#f49cc0',pat:'candy',fr:{c:0xff5e8e,r:.4,stripe:1},w:{c:0xfff6e6,r:.42},b:{c:0x6b3a7a,r:.42}},
  galaxia:{lt:'#9aa3f0',dk:'#3c3f92',pat:'stars',fr:{c:0x1a1248,r:.3,e:0x0b2236},w:{c:0xe9ecff,r:.22,e:0x1a1a33},b:{c:0x2a2463,r:.22,e:0x2b1660}}};
// colores de piezas (si no, los del tablero)
const COLS={marfil:{w:{c:0xf2e6cc,r:.3},b:{c:0x2a1f19,r:.3}},madera:{w:{c:0xe8c48e,r:.55},b:{c:0x5b3418,r:.55}},
  cristal:{w:{c:0xf4fbff,r:.04,op:.78},b:{c:0x3f86b8,r:.05,op:.84}},metal:{w:{c:0xd9dde3,r:.28,m:.6},b:{c:0xa8822e,r:.3,m:.65}}};
const MODELS=['clasicas','ojitos','modernas','facetadas','gorditas','recortes'];
let model='clasicas',colName='tablero',texC=new Map();
let THREE=null,R,scene,cam,G,cv,light,boardMesh,frameMesh,mats={},geo=null,thName='',failed=false,loading=false,active=false;
let P=new Map(),flying=[],flip=false,held=null,ptr={x:0,y:0},raf=0,lastT=0,eyesOn=false;
const want=()=>document.body.classList.contains('b3d')&&!document.body.classList.contains('b3css');
function load(cb){if(window.THREE)return cb();if(loading||failed)return;loading=true;const s=document.createElement('script');
  s.src='three.min.js';s.onload=()=>{loading=false;cb()};s.onerror=()=>{loading=false;failed=true};document.head.appendChild(s)}
// ---- piezas: perfiles de torno (radio, altura) en "casillas" ----
const PROF={
  P:[[0,0],[.34,0],[.34,.06],[.3,.09],[.3,.12],[.22,.16],[.14,.3],[.11,.42],[.17,.45],[.17,.48],[.1,.5],[0,.5]],
  R:[[0,0],[.36,0],[.36,.07],[.31,.1],[.31,.13],[.24,.18],[.21,.58],[.28,.62],[.28,.76],[.2,.76],[.2,.7],[0,.7]],
  B:[[0,0],[.34,0],[.34,.07],[.29,.1],[.29,.13],[.2,.18],[.12,.47],[.19,.5],[.19,.53],[.11,.55],[0,.55]],
  Q:[[0,0],[.37,0],[.37,.07],[.31,.1],[.31,.14],[.22,.2],[.12,.64],[.2,.68],[.2,.71],[.12,.73],[.17,.9],[.2,.94],[0,.92]],
  K:[[0,0],[.38,0],[.38,.07],[.32,.1],[.32,.14],[.23,.2],[.13,.7],[.21,.74],[.21,.77],[.13,.79],[.18,.97],[.11,1.02],[0,1.02]],
  N:[[0,0],[.35,0],[.35,.07],[.3,.1],[.3,.14],[.24,.18],[.2,.22],[0,.22]]};
// ojos: [x, z, radio de la pieza a esa altura]
const EYE={P:[.065,.63,.15],R:[.085,.5,.22],B:[.065,.72,.155],Q:[.07,.52,.155],K:[.075,.58,.17],N:null};
function mkGeo(){const V=(a)=>a.map(p=>new THREE.Vector2(p[0],p[1]));const g={};
  for(const k in PROF){const l=new THREE.LatheGeometry(V(PROF[k]),30);l.rotateX(Math.PI/2);l.computeVertexNormals();g[k]=l}
  const sph=new THREE.SphereGeometry(1,24,16);g.sph=sph;g.box=new THREE.BoxGeometry(1,1,1);
  // cabeza del caballo: silueta extruida
  const s=new THREE.Shape(),pts=[[.25,.18],[.22,.45],[.27,.63],[.2,.83],[.13,.97],[.07,.87],[-.05,.87],[-.22,.72],[-.31,.6],[-.29,.5],[-.14,.51],[-.05,.48],[-.12,.34],[-.2,.18]];
  s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.closePath();
  const ex=new THREE.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelThickness:.04,bevelSize:.035,bevelSegments:3,curveSegments:8});
  ex.translate(0,0,-.1);ex.rotateX(Math.PI/2);ex.computeVertexNormals();g.nh=ex;
  // facetadas: el mismo torno con 7 caras y sin redondeos
  for(const k in PROF){const l=new THREE.LatheGeometry(V(PROF[k]),7);l.rotateX(Math.PI/2);g['f'+k]=l.toNonIndexed();g['f'+k].computeVertexNormals()}
  g.ico=new THREE.IcosahedronGeometry(1,0);const exf=new THREE.ExtrudeGeometry(s,{depth:.24,bevelEnabled:false});exf.translate(0,0,-.12);exf.rotateX(Math.PI/2);g.nhf=exf;
  // modernas y gorditas: piezas simples (cilindro de pie: radio arriba, radio abajo, alto)
  g.cyl=(a,b,h,n)=>{const key='c'+a+'_'+b+'_'+h+'_'+(n||28);if(!g[key]){const c=new THREE.CylinderGeometry(a,b,h,n||28);c.rotateX(Math.PI/2);c.translate(0,0,h/2);g[key]=c}return g[key]};
  g.tor=new THREE.TorusGeometry(1,.28,10,28);g.cone=new THREE.ConeGeometry(1,1,24);g.cone.rotateX(Math.PI/2);
  g.plane=new THREE.PlaneGeometry(1,1);g.plane.rotateX(Math.PI/2);return g}
function mat(o){const m=new THREE.MeshStandardMaterial({color:o.c,roughness:o.r??.4,metalness:o.m||0});
  if(o.op){m.transparent=true;m.opacity=o.op}if(o.e){m.emissive=new THREE.Color(o.e)}return m}
function part(g,m,x,y,z,sx,sy,sz){const me=new THREE.Mesh(g,m);me.position.set(x,y,z);if(sx)me.scale.set(sx,sy??sx,sz??sx);me.castShadow=true;me.receiveShadow=true;return me}
function buildModern(body,col,t,m){const C=geo.cyl,f=col==='w'?-1:1;body.add(part(C(.31,.33,.1),m,0,0,0));
  if(t==='P'){body.add(part(C(.15,.22,.3),m,0,0,.1));body.add(part(geo.sph,m,0,0,.5,.15))}
  if(t==='R'){body.add(part(geo.box,m,0,0,.42,.44,.44,.64));body.add(part(geo.box,m,0,0,.78,.54,.54,.1))}
  if(t==='B'){body.add(part(geo.cone,m,0,0,.1+.36,.22,.22,.72));body.add(part(geo.sph,m,0,0,.88,.07))}
  if(t==='N'){const h=new THREE.Group();h.add(part(geo.box,m,0,.08,.44,.2,.3,.68));const hd=part(geo.box,m,0,-.1,.66,.2,.46,.2);hd.rotation.x=-.35;h.add(hd);h.add(part(geo.cone,m,0,.15,.86,.06,.06,.14));
    h.rotation.z=(col==='w'?-1:1)*1.05+(col==='w'?0:Math.PI);body.add(h)}
  if(t==='Q'){body.add(part(C(.12,.2,.66),m,0,0,.1));const r=part(geo.tor,m,0,0,.8,.17);body.add(r);body.add(part(geo.sph,m,0,0,.9,.1))}
  if(t==='K'){body.add(part(C(.14,.21,.74),m,0,0,.1));body.add(part(geo.box,m,0,0,.92,.3,.3,.18));body.add(part(geo.box,m,0,0,1.1,.06,.06,.22));body.add(part(geo.box,m,0,0,1.1,.18,.06,.06))}}
function buildChubby(body,col,t,m){const C=geo.cyl,S=geo.sph;body.add(part(C(.3,.32,.07),m,0,0,0));
  const bod=(w,h)=>body.add(part(S,m,0,0,.07+h*.82,w,w,h));
  if(t==='P'){bod(.27,.2);body.add(part(S,m,0,0,.48,.17))}
  if(t==='R'){bod(.31,.24);body.add(part(C(.25,.27,.26),m,0,0,.36));for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;body.add(part(geo.box,m,Math.cos(a)*.18,Math.sin(a)*.18,.66,.13,.13,.12))}}
  if(t==='B'){bod(.29,.23);body.add(part(S,m,0,0,.6,.18,.18,.25));body.add(part(S,m,0,0,.88,.06))}
  if(t==='N'){bod(.3,.23);const h=new THREE.Group();h.add(part(S,m,0,0,.58,.21));h.add(part(S,m,0,-.17,.52,.13,.16,.11));
    for(const x of[-.1,.1]){const e=part(geo.cone,m,x,.04,.8,.06,.06,.14);h.add(e)}h.rotation.z=(col==='w'?-1:1)*.8+(col==='w'?0:Math.PI);body.add(h)}
  if(t==='Q'){bod(.31,.25);body.add(part(S,m,0,0,.62,.2));for(let i=0;i<5;i++){const a=i*Math.PI*2/5;body.add(part(S,m,Math.cos(a)*.14,Math.sin(a)*.14,.82,.05))}body.add(part(S,m,0,0,.88,.06))}
  if(t==='K'){bod(.32,.26);body.add(part(S,m,0,0,.64,.21));body.add(part(geo.box,m,0,0,.94,.06,.06,.2));body.add(part(geo.box,m,0,0,.95,.17,.06,.06))}}
function buildCut(body,col,t,m,src){body.add(part(geo.cyl(.3,.32,.07),m,0,0,0));body.add(part(geo.box,m,0,.03,.1,.12,.06,.07));
  const tm=texMat(src);if(!tm)return;const pl=part(geo.plane,tm.m,0,0,.52,.92,1,.92);pl.customDepthMaterial=tm.d;body.add(pl)}
function texMat(src){if(!src)return null;if(texC.has(src))return texC.get(src);const c=document.createElement('canvas');c.width=c.height=256;
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const m=new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,side:THREE.DoubleSide,roughness:.8});
  const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.4});const o={m,d};texC.set(src,o);
  const im=new Image();im.onload=()=>{const x=c.getContext('2d');x.clearRect(0,0,256,256);x.drawImage(im,0,0,256,256);t.needsUpdate=true;kick()};im.src=src;return o}
function makePiece(k,sq,src){const col=k[0],t=k[1],m=mats[col],root=new THREE.Group(),body=new THREE.Group();root.add(body);
  if(model==='modernas'||model==='gorditas'||model==='recortes'){(model==='modernas'?buildModern:model==='gorditas'?buildChubby:buildCut)(body,col,t,m,src);
    const o={k,sq,src,root,body,anim:null,pos:new THREE.Vector3(),vel:new THREE.Vector3(),tilt:{x:0,y:0,vx:0,vy:0},tipA:0,sel:0,tip:false,squash:null,eyes:null,ph:Math.random()*6};
    const h=home(sq);o.pos.set(h.x,h.y,0);root.position.copy(o.pos);G.add(root);return o}
  const fc=model==='facetadas',S=fc?geo.ico:geo.sph;
  body.add(part(fc?geo['f'+t]:geo[t],m,0,0,0));
  if(t==='P')body.add(part(S,m,0,0,.63,.155));
  if(t==='R')for(let i=0;i<6;i++){const a=i*Math.PI/3;const b=part(geo.box,m,Math.cos(a)*.24,Math.sin(a)*.24,.8,.1,.1,.1);b.rotation.z=a;body.add(b)}
  if(t==='B'){body.add(part(S,m,0,0,.73,.155,.155,.22));body.add(part(S,m,0,0,.98,.05))}
  if(t==='Q'){for(let i=0;i<8;i++){const a=i*Math.PI/4;body.add(part(S,m,Math.cos(a)*.19,Math.sin(a)*.19,.95,.045))}body.add(part(S,m,0,0,1,.07))}
  if(t==='K'){body.add(part(geo.box,m,0,0,1.13,.06,.06,.24));body.add(part(geo.box,m,0,0,1.15,.19,.06,.06))}
  if(t==='N'){const h=part(fc?geo.nhf:geo.nh,m,0,0,0);h.rotation.z=(col==='w'?-1:1)*0.45+(col==='w'?0:Math.PI);body.add(h);root.userData.nh=h}
  const o={k,sq,src,root,body,anim:null,pos:new THREE.Vector3(),vel:new THREE.Vector3(),tilt:{x:0,y:0,vx:0,vy:0},tipA:0,sel:0,tip:false,squash:null,eyes:null,ph:Math.random()*6};
  if(eyesOn)addEyes(o);const h=home(sq);o.pos.set(h.x,h.y,0);root.position.copy(o.pos);G.add(root);return o}
function addEyes(o){const t=o.k[1],white=mats.eye,blk=mats.pupil,eg=new THREE.Group(),L=[];
  let spots;if(t==='N'){const f=o.k[0]==='w'?1:-1;spots=[[-.06*f,-.17,.78],[-.17*f,-.15,.72]]}else{const [x,z,r]=EYE[t];spots=[[-x,-r-.01,z],[x,-r-.01,z]]}
  for(const [x,y,z] of spots){const e=new THREE.Group();e.position.set(x,y,z);const w=part(geo.sph,white,0,0,0,.075);w.castShadow=false;e.add(w);
    const pu=new THREE.Group();pu.add(part(geo.sph,blk,0,-.05,0,.042));pu.add(part(geo.sph,white,-.012,-.085,.014,.011));e.add(pu);eg.add(e);L.push({e,pu})}
  o.body.add(eg);o.eyes={g:eg,L,blink:2+Math.random()*3,bt:0}}
function home(sq){const f=sq.charCodeAt(0)-97,n=+sq[1];const c=flip?7-f:f,r=flip?n-1:8-n;return {x:c-3.5,y:3.5-r}}
// ---- tablero ----
function boardTex(th){const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),q=128;
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let r=0;r<8;r++)for(let k=0;k<8;k++){const L=(r+k)%2===0;x.fillStyle=L?th.lt:th.dk;x.fillRect(k*q,r*q,q,q);
    x.save();x.beginPath();x.rect(k*q,r*q,q,q);x.clip();
    if(th.pat==='wood'){x.strokeStyle=L?'rgba(150,100,40,.13)':'rgba(50,25,5,.2)';for(let i=0;i<14;i++){x.lineWidth=1+rnd()*2;x.beginPath();const y0=r*q+rnd()*q;x.moveTo(k*q,y0);x.bezierCurveTo(k*q+40,y0+rnd()*10-5,k*q+90,y0+rnd()*10-5,k*q+q,y0+rnd()*8-4);x.stroke()}}
    if(th.pat==='marble'){x.strokeStyle=L?'rgba(110,110,125,.28)':'rgba(255,255,255,.2)';for(let i=0;i<3;i++){x.lineWidth=.8+rnd()*1.6;x.beginPath();let px=k*q+rnd()*q,py=r*q;x.moveTo(px,py);for(let j=0;j<6;j++){px+=rnd()*40-20;py+=q/6;x.lineTo(px,py)}x.stroke()}}
    if(th.pat==='ice'){const g=x.createLinearGradient(k*q,r*q,k*q+q,r*q+q);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(k*q,r*q,q,q);x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=1.2;x.beginPath();x.moveTo(k*q+rnd()*q,r*q);x.lineTo(k*q+rnd()*q,r*q+q);x.stroke()}
    if(th.pat==='candy'&&!L){x.fillStyle='rgba(255,255,255,.4)';x.beginPath();x.arc(k*q+38,r*q+38,10,0,7);x.fill()}
    if(th.pat==='candy'&&L){const cs=['#ff7aa8','#7dd3c0','#ffd166','#a78bfa'];for(let i=0;i<4;i++){x.fillStyle=cs[i];x.save();x.translate(k*q+15+rnd()*98,r*q+15+rnd()*98);x.rotate(rnd()*3);x.fillRect(-7,-2,14,4);x.restore()}}
    if(th.pat==='stars'){for(let i=0;i<5;i++){x.fillStyle=`rgba(255,255,255,${.4+rnd()*.6})`;x.beginPath();x.arc(k*q+rnd()*q,r*q+rnd()*q,1+rnd()*2.2,0,7);x.fill()}}
    x.restore()}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=R.capabilities.getMaxAnisotropy();return t}
function stripeTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,64,64);x.fillStyle='#ff5e8e';
  for(let i=-64;i<128;i+=32){x.beginPath();x.moveTo(i,0);x.lineTo(i+16,0);x.lineTo(i+16+64,64);x.lineTo(i+64,64);x.fill()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(14,14);t.encoding=THREE.sRGBEncoding;return t}
function setTheme(name){const th=TH[name]||TH.madera;thName=name;const pc=COLS[colName]||th;
  for(const k in mats)mats[k].dispose&&mats[k].dispose();
  mats={w:mat(pc.w),b:mat(pc.b),eye:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.25}),pupil:new THREE.MeshStandardMaterial({color:0x111111,roughness:.2})};
  if(model==='facetadas'){mats.w.flatShading=mats.b.flatShading=true;mats.w.needsUpdate=mats.b.needsUpdate=true}
  if(boardMesh){boardMesh.material.map&&boardMesh.material.map.dispose();boardMesh.material.dispose();G.remove(boardMesh)}
  boardMesh=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshStandardMaterial({map:boardTex(th),roughness:th.pat==='ice'?.15:th.pat==='marble'?.25:.6}));boardMesh.receiveShadow=true;G.add(boardMesh);
  if(frameMesh){frameMesh.material.dispose();G.remove(frameMesh)}
  const fm=mat(th.fr);if(th.fr.stripe){fm.map=stripeTex();fm.color.set(0xffffff)}
  frameMesh=new THREE.Mesh(new THREE.BoxGeometry(8.8,8.8,.38),fm);frameMesh.position.z=-.192;frameMesh.receiveShadow=true;G.add(frameMesh);
  rebuild()}
function clearPieces(){for(const o of P.values())G.remove(o.root);P.clear();for(const f of flying)G.remove(f.o.root);flying=[]}
function rebuild(){clearPieces();held=null;const d=readDom();if(!d)return;flip=d.flip;for(const sq in d.m){const o=makePiece(d.m[sq].k,sq,d.m[sq].src);o.tip=d.m[sq].tip;o.tipA=o.tip?1.35:0;P.set(sq,o)}kick()}
// ---- leer el tablero normal ----
function readDom(){const sqs=board.querySelectorAll(':scope>.sq');if(sqs.length!==64)return null;const m={};let sel=null;
  for(const el of sqs){const im=el.querySelector('img.pc');if(el.classList.contains('sel'))sel=el.dataset.sq;
    if(im){const a=im.alt||'';m[el.dataset.sq]={src:im.getAttribute('src'),k:(a===a.toUpperCase()?'w':'b')+a.toUpperCase(),tip:im.classList.contains('tip')||im.classList.contains('tipped'),drag:im.style.opacity==='0.35'}}}
  return {m,sel,flip:sqs[0].dataset.sq==='h1'}}
const dist=(a,b)=>Math.hypot(a.charCodeAt(0)-b.charCodeAt(0),a[1]-b[1]);
function sync(){if(!active)return;const d=readDom();if(!d)return;layout();
  if(d.flip!==flip){rebuild();return}
  if(model==='recortes')for(const sq in d.m){const o=P.get(sq);if(o&&o.k===d.m[sq].k&&o.src!==d.m[sq].src){rebuild();return}}
  const old=new Map(P),nw=d.m,next=new Map();
  for(const [sq,o] of old)if(nw[sq]&&nw[sq].k===o.k){next.set(sq,o);old.delete(sq)}
  const add=Object.keys(nw).filter(sq=>!next.has(sq));const big=add.length>4||old.size>4;const moves=[];let popped=false;
  for(const sq of add){const k=nw[sq].k;let best=null,bd=99;
    if(!big)for(const [s2,o] of old)if(o.k===k){const dd=dist(s2,sq);if(dd<bd){bd=dd;best=s2}}
    let o;if(best){o=old.get(best);old.delete(best);moves.push([best,sq]);o.sq=sq;goTo(o,o===held?.12:.55)}
    else{o=makePiece(k,sq,nw[sq].src);if(!big){popped=true;if(velK()){o.body.scale.setScalar(.01);o.pop=0}}}
    next.set(sq,o)}
  for(const [sq,o] of old){if(big||!velK()){G.remove(o.root);continue}
    const mv=moves.find(m=>m[1]===sq);let dir=mv?new THREE.Vector2(...['x','y'].map((c,i)=>home(mv[1])[c]-home(mv[0])[c])):new THREE.Vector2(o.pos.x,o.pos.y);
    if(dir.length()<.01)dir.set(0,-1);dir.normalize();if(popped&&o.k[1]==='P'&&!mv){G.remove(o.root);continue}
    flying.push({o,v:new THREE.Vector3(dir.x*3,dir.y*3,6.5),w:new THREE.Vector3(Math.random()*8-4,Math.random()*8-4,Math.random()*6-3),t:0,delay:!mv?0:movCfg().suave?movCfg().dur*movCfg().toque:.16*velK()})}
  if(big)for(const o of next.values()){const h=home(o.sq);o.anim=null;o.pos.set(h.x,h.y,0)}
  P=next;for(const [sq,o] of P){o.sq=sq;o.tip=nw[sq].tip;o.isSel=d.sel===sq}
  kick()}
// deja el 3D igual que el tablero normal, sin animar (antes de una jugada que debe salir desde su casilla)
window.b3snap=()=>{if(!active)return;sync();for(const f of flying)G.remove(f.o.root);flying=[];for(const o of P.values()){const h=home(o.sq);o.anim=null;o.pos.set(h.x,h.y,0);if(o.pop!=null){o.pop=null}}};
// velocidad y estilo elegidos en Ajustes (k: 0 = instantánea, 1 = normal)
const movCfg=()=>window.movCfg?window.movCfg():{k:1,suave:false};
const velK=()=>movCfg().k;
function goTo(o,hop){const h=home(o.sq),c=movCfg(),k=c.k,big=hop>.3;
  if(!k){o.anim=null;o.pos.set(h.x,h.y,0);o.vel.set(0,0,0);return}
  o.anim={from:o.pos.clone(),to:new THREE.Vector3(h.x,h.y,0),t:0,dur:!big?.2:c.suave?c.dur:.32*k,hop:big&&c.suave?.3:hop,suave:c.suave}}
// ---- agarrar con física ----
function pointerLocal(z){const r=cv.getBoundingClientRect();const v=new THREE.Vector2((ptr.x-r.left)/r.width*2-1,-(ptr.y-r.top)/r.height*2+1);
  const rc=new THREE.Raycaster();rc.setFromCamera(v,cam);G.updateMatrixWorld();
  const n=new THREE.Vector3(0,0,1).transformDirection(G.matrixWorld),p0=new THREE.Vector3(0,0,z).applyMatrix4(G.matrixWorld);
  const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n,p0),hit=new THREE.Vector3();if(!rc.ray.intersectPlane(pl,hit))return null;return G.worldToLocal(hit)}
addEventListener('pointermove',e=>{ptr.x=e.clientX;ptr.y=e.clientY;if(held)kick()},{passive:true});
addEventListener('pointerdown',e=>{ptr.x=e.clientX;ptr.y=e.clientY},{capture:true,passive:true});
new MutationObserver(ms=>{if(!active)return;for(const m of ms){
  for(const n of m.addedNodes)if(n.classList&&n.classList.contains('ghost')){const d=readDom();if(!d)continue;const sq=Object.keys(d.m).find(s=>d.m[s].drag)||d.sel;const o=sq&&P.get(sq);if(o){held=o;o.anim=null;kick()}}
  for(const n of m.removedNodes)if(n.classList&&n.classList.contains('ghost')&&held){const o=held;held=null;setTimeout(()=>{if(P.get(o.sq)===o&&!o.anim)goTo(o,.12)},90)}}}).observe(document.body,{childList:true});
// ---- aviso de jaque: el 3D copia el tamaño y el giro de la casilla roja del tablero normal (.jaq), pero debajo del rey ----
let jqM=null,jqSq='',jqA=0;window.b3Jaque=()=>kick();
function jaque3D(){const e=board.querySelector('.jaq');if(!e){jqSq='';if(jqM)jqM.visible=false;return false}
  if(!jqM){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.shadowColor='rgba(255,30,20,.9)';x.shadowBlur=44;x.fillStyle='#e8140c';for(let i=0;i<2;i++)x.fillRect(53,53,150,150);
    x.shadowBlur=0;const g=x.createRadialGradient(128,128,20,128,128,106);g.addColorStop(0,'#ff3a2e');g.addColorStop(1,'#d8100a');x.fillStyle=g;x.fillRect(53,53,150,150);
    const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;jqM=new THREE.Mesh(new THREE.PlaneGeometry(256/150,256/150),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));G.add(jqM)}
  const m=new DOMMatrix(getComputedStyle(e).transform),h=home(e.parentNode.dataset.sq);jqM.visible=true;jqM.position.set(h.x,h.y,.012);
  jqM.scale.setScalar(Math.max(.001,Math.hypot(m.a,m.b)));jqM.rotation.z=-Math.atan2(m.b,m.a);jqSq=e.parentNode.dataset.sq;jqA=Math.atan2(m.b,m.a)*7/4;return true}
// ---- animación ----
function step(now){raf=0;if(!active)return;const dt=Math.min(.05,(now-(lastT||now))/1000)||.016;lastT=now;let busy=!!held||eyesOn||flying.length>0;const t=now/1000;if(jaque3D())busy=true;
  for(const o of P.values()){
    if(o===held){const p=pointerLocal(.55);if(p){const k=60,dmp=.82;o.vel.x=(o.vel.x+(p.x-o.pos.x)*k*dt)*dmp;o.vel.y=(o.vel.y+(p.y-o.pos.y)*k*dt)*dmp;o.pos.x+=o.vel.x;o.pos.y+=o.vel.y}o.pos.z+=(.55-o.pos.z)*.25}
    else if(o.anim){const a=o.anim;a.t+=dt/a.dur;const u=Math.min(1,a.t),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
      o.pos.lerpVectors(a.from,a.to,e);o.pos.z=a.from.z*(1-e)+a.hop*Math.sin(Math.PI*u)*(a.from.z>.05?.3:1);
      o.vel.set((a.to.x-a.from.x)/a.dur*dt*.5,(a.to.y-a.from.y)/a.dur*dt*.5,0);if(u>=1){o.anim=null;o.pos.copy(a.to);o.vel.set(0,0,0);if(!a.suave)o.squash=0}busy=true}
    // inclinación tipo péndulo según la velocidad (resorte que se balancea)
    const tx=Math.max(-.6,Math.min(.6,o.vel.y*9)),ty=Math.max(-.6,Math.min(.6,-o.vel.x*9));const T0=o.tilt;
    T0.vx+=(tx-T0.x)*.25;T0.vy+=(ty-T0.y)*.25;T0.vx*=.78;T0.vy*=.78;T0.x+=T0.vx;T0.y+=T0.vy;if(Math.abs(T0.x)+Math.abs(T0.y)+Math.abs(T0.vx)+Math.abs(T0.vy)>.002)busy=true;
    const selT=o.isSel&&o!==held?1:0;o.sel+=(selT-o.sel)*.2;if(o.sel>.01)busy=true;
    const tipT=o.tip?1.35:0;if(Math.abs(o.tipA-tipT)>.002){o.tipA+=(tipT-o.tipA)*.08;busy=true}
    o.root.position.set(o.pos.x,o.pos.y,o.pos.z+o.sel*.14);
    o.body.rotation.set(T0.x+(o.sel?Math.sin(t*9)*.09*o.sel:0),T0.y+o.tipA+(o.sq===jqSq?jqA:0),o.sel?Math.sin(t*7)*.12*o.sel:0);
    let sz=1;if(o.squash!=null){o.squash+=dt/.45;const u=o.squash;sz=1-.3*Math.exp(-6*u)*Math.cos(16*u);if(u>=1)o.squash=null;busy=true}
    if(eyesOn&&o.squash==null)sz*=1+.025*Math.sin(t*2.4+o.ph);
    if(o.pop!=null){o.pop+=dt/.3;const s=Math.min(1,o.pop);o.body.scale.setScalar(s*(1+.2*Math.sin(Math.PI*s)));if(s>=1)o.pop=null;busy=true}
    else{const sx=1/Math.sqrt(sz);o.body.scale.set(sx,sx,sz)}
    if(o.eyes)eyes(o,t,dt)}
  for(let i=flying.length-1;i>=0;i--){const f=flying[i];if(f.delay>0){f.delay-=dt;continue}f.t+=dt;f.v.z-=13*dt;f.o.root.position.addScaledVector(f.v,dt);
    f.o.body.rotation.x+=f.w.x*dt;f.o.body.rotation.y+=f.w.y*dt;f.o.body.rotation.z+=f.w.z*dt;
    if(f.t>1.2)f.o.body.scale.multiplyScalar(.9);if(f.t>1.8){G.remove(f.o.root);flying.splice(i,1)}}
  R.render(scene,cam);if(busy)kick()}
function eyes(o,t,dt){const E=o.eyes;E.bt+=dt;let open=1;if(E.bt>E.blink){const u=(E.bt-E.blink)/.16;open=Math.abs(1-2*Math.min(1,u))*.92+.08;if(u>=1){E.bt=0;E.blink=1.5+Math.random()*4}}
  const sur=o===held||o.sel>.5;let lx=Math.sin(t*.7+o.ph)*.022,lz=Math.sin(t*.43+o.ph*2)*.012;
  if(held&&held!==o){const dx=held.pos.x-o.pos.x,dy=held.pos.y-o.pos.y,l=Math.hypot(dx,dy)||1;lx=dx/l*.026;lz=dy/l*.014+.008}
  const s=sur?1.3:1,ps=sur?.7:1;for(const L of E.L){L.e.scale.set(s,s,s*open);L.pu.position.set(lx,0,lz);L.pu.scale.set(ps,1,ps)}}
function kick(){if(!raf&&active)raf=requestAnimationFrame(step)}
// la cámara copia la transformación CSS del tablero (perspective + translateY(-3%) + rotateX(36°) + scale)
function layout(){const W=board.clientWidth;if(!W||!R)return;const m=.25,sz=Math.round(W*(1+2*m));
  if(cv.dataset.w!=sz+''){cv.dataset.w=sz;cv.style.left=cv.style.top=(-m*W)+'px';cv.style.width=cv.style.height=sz+'px';R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setSize(sz,sz,false)}
  const Pp=parseFloat(bwrap.style.getPropertyValue('--b3p'))||Math.max(600,W*2.4);const s=parseFloat(getComputedStyle(board).getPropertyValue('--b3s'))||.84;
  cam.fov=2*Math.atan(sz/2/Pp)/RAD;cam.aspect=1;cam.near=Pp*.3;cam.far=Pp*3;cam.position.set(0,0,Pp);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  G.scale.setScalar(s*W/8);G.position.set(0,.03*board.clientHeight,0);G.rotation.set(-ANG,0,0)}
function init(){THREE=window.THREE;if(THREE.ColorManagement)THREE.ColorManagement.legacyMode=false;cv=document.createElement('canvas');cv.id='b3gl';bwrap.insertBefore(cv,board);
  try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});if(!R.getContext())throw 0}catch(e){failed=true;cv.remove();document.body.classList.add('b3css');return false}
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.outputEncoding=THREE.sRGBEncoding;
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(30,1,1,10000);G=new THREE.Group();scene.add(G);
  scene.add(new THREE.HemisphereLight(0xffffff,0x554433,.45));
  light=new THREE.DirectionalLight(0xffffff,.75);light.position.set(-4,-6,12);light.castShadow=true;light.shadow.mapSize.set(1024,1024);
  Object.assign(light.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:30});light.shadow.bias=-.0015;light.shadow.normalBias=.02;G.add(light);G.add(light.target);
  const fill=new THREE.DirectionalLight(0xffffff,.18);fill.position.set(5,-3,6);G.add(fill);G.add(fill.target);
  geo=mkGeo();new ResizeObserver(()=>{if(active){layout();kick()}}).observe(board);
  new MutationObserver(()=>sync()).observe(board,{childList:true});return true}
function update(){const on=want();
  if(on&&!active){if(failed)return document.body.classList.add('b3css');load(()=>{if(!want()||active)return;if(!R&&!init())return;active=true;cv.style.display='';document.body.classList.add('b3gl');
      readLook();setTheme(thTheme());layout();kick()})}
  else if(!on&&active){active=false;document.body.classList.remove('b3gl');if(cv)cv.style.display='none';clearPieces()}
  else if(on&&active){const m0=model,c0=colName;readLook();if(thTheme()!==thName||m0!==model||c0!==colName)setTheme(thTheme())}}
function readLook(){const d=document.body.dataset;model=MODELS.includes(d.b3pz)?d.b3pz:'clasicas';colName=COLS[d.b3col]?d.b3col:'tablero';eyesOn=model==='ojitos'}
const thTheme=()=>TH[document.body.dataset.b3]?document.body.dataset.b3:'madera';
new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['data-b3','data-b3pz','data-b3col','class']});update();
// para pruebas
window.__b3=()=>({mueve:s=>{const o=P.get(s);return !!(o&&o.anim)},active,failed,n:P.size,held:held&&held.sq,model,colName,thName,eyesOn});
})();
