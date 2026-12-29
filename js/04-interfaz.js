
// ---------- pantalla más simple: barra de íconos, inicio, modo simple/completo, guía y "Más ▾" del entrenador ----------
(function(){
const $=id=>document.getElementById(id),B=document.body,ls=localStorage;
const get=(k,d)=>{try{return ls.getItem(k)??d}catch(e){return d}},put=(k,v)=>{try{ls.setItem(k,v)}catch(e){}};
const J=(k,d)=>{try{return JSON.parse(ls.getItem(k))||d}catch(e){return d}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const desk=()=>matchMedia('(min-width:900px)').matches;
const knight=()=>{const i=document.querySelector('#board img[alt="N"]');return i?i.src:''};
let exited=false;

// --- menú flotante (Practicar, ☰ del celular y "Más ▾" del entrenador)
const M=document.createElement('div');M.id='mkmenu';M.className='hid';M.setAttribute('role','menu');document.body.append(M);
let mAnchor=null;
function menu(anchor,items,side){
  if(mAnchor===anchor&&!M.classList.contains('hid')){closeMenu();return}
  mAnchor=anchor;M.innerHTML='';
  for(const it of items){if(it.h){const h=document.createElement('h4');h.textContent=it.h;M.append(h);continue}
    const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.innerHTML=`<span>${it.i?TI[it.i]:''}${it.t}</span>${it.s?`<small>${esc(it.s)}</small>`:''}`;if(it.title)b.title=it.title;
    b.onclick=e=>{e.stopPropagation();closeMenu();it.f()};M.append(b)}
  M.classList.remove('hid');const r=anchor.getBoundingClientRect(),w=M.offsetWidth,h=M.offsetHeight;
  if(side){M.style.left=(r.right+8)+'px';M.style.top=Math.max(8,Math.min(r.top,innerHeight-h-8))+'px'}
  else{M.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';const below=r.bottom+6;M.style.top=(below+h<innerHeight-8?below:Math.max(8,r.top-h-6))+'px'}
  const f=M.querySelector('button');if(f&&!anchor.closest('#coach'))f.focus({preventScroll:true})}
function closeMenu(){M.classList.add('hid');mAnchor=null}
document.addEventListener('click',e=>{if(!e.target.closest('#mkmenu')&&!(mAnchor&&mAnchor.contains(e.target)))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();if(B.classList.contains('home-on'))hideHome()}});

// --- acciones (usan los botones de siempre, así todo sigue funcionando igual)
const click=id=>{const b=$(id);if(b)b.click()};
const lbl=id=>{const b=$(id);return b?b.textContent.replace(/\s+/g,' ').trim():''};
// ventana angosta: un panel fijado no va al lado sino encima, así que se abre y se cierra como los demás
const encima=()=>matchMedia('(min-width:900px) and (max-width:1150px)').matches;
function drawer(id,on){const d=$(id);if(!d)return;if(d.classList.contains('pinned')&&!encima())return;const o=on??!d.classList.contains('open');
  const other=$(id==='drawer'?'odrawer':'drawer');if(o&&other&&(!other.classList.contains('pinned')||encima()))other.classList.remove('open');d.classList.toggle('open',o)}
const openGames=()=>{hideHome();desk()?drawer('drawer',true):($('drawer').classList.add('open'))};
function themeMenu(tab,anchor){hideHome();setTimeout(()=>{const m=$('themes');if(m.classList.contains('hid'))$('theme').click();
  m.dataset.modo=tab==='aj'?'aj':'estilo'; // Estilo y Ajustes son menús separados
  if(tab){const t=m.querySelector(`[data-tab="${tab}"]`);if(t)t.click()}
  if(desk()){const r=(anchor||$('rail')).getBoundingClientRect();m.style.left=(desk()&&anchor?r.right+8:84)+'px';m.style.bottom='auto';m.style.top='8px'; // medir con todo el alto, si no se achica en cada clic
    m.style.top=Math.max(8,Math.min(r.top,innerHeight-m.offsetHeight-8))+'px'}},0)}
const go=f=>()=>{window.entFuera();hideHome();exitEmpty();f()};
const A={
  inicio:()=>showHome(),
  partidas:()=>openGames(),
  jugar:go(()=>click('playbtn')),
  puzzles:go(()=>click('puzbtn')),entrenar:go(()=>click('trainbtn')),finales:go(()=>click('finbtn')),mates:go(()=>window.showMates()),maestros:go(()=>click('mastbtn')),
  explorar:go(()=>click('explore')),
  aperturas:()=>window.showAper(),
  entreno:go(()=>window.entAbre()),ejercicios:()=>window.showEjer(),plan:()=>window.showEjer('¿Y ahora qué hago?'),
  progreso:go(()=>click('statbtn')),logros:()=>window.showLogros(),amigos:()=>window.showAmigos&&window.showAmigos(),
  modo:()=>setModo(B.classList.contains('simple')?'completo':'simple'),
  guia:()=>{put('guia','0');hideHome();state()}
};
const dueN=()=>{const m=lbl('puzbtn').match(/\((\d+)\)/);return m?+m[1]:0};
const strk=()=>{const m=lbl('trainbtn').match(/🔥\s*(\d+)/);return m?+m[1]:0};
// Íconos del menú: se pintan con los colores del tema (ver --ra / --rm en setSkin) y su trazo cambia con body[data-ico].
// Cada uno: dibujo normal, y contorno + relleno en píxeles para Arcade y Terminal
const TI=(d=>Object.fromEntries(Object.entries(d).map(([k,[v,p,q]])=>[k,`<svg class="ti" viewBox="0 0 24 24" aria-hidden="true"><g class="tv">${v}</g><g class="tp"><path d="${p}"/><path class="q" d="${q}"/></g></svg>`])))({
  inicio:['<path class="a" d="M5 10.5V20h14v-9.5L12 4.5z"/><path class="l" d="M2.5 12.5 12 4l9.5 8.5"/><path class="d" d="M10 20v-5.5h4V20"/>','M10 0h4v2h-4zM8 2h2v2h-2zM14 2h2v2h-2zM6 4h2v2h-2zM16 4h2v2h-2zM4 6h2v2h-2zM18 6h2v2h-2zM2 8h2v2h-2zM20 8h2v2h-2zM0 10h24v2h-24zM2 12h2v2h-2zM20 12h2v2h-2zM2 14h2v2h-2zM8 14h8v2h-8zM20 14h2v2h-2zM2 16h2v2h-2zM8 16h2v2h-2zM14 16h2v2h-2zM20 16h2v2h-2zM2 18h2v2h-2zM8 18h2v2h-2zM14 18h2v2h-2zM20 18h2v2h-2zM2 20h8v2h-8zM14 20h8v2h-8z','M10 2h4v2h-4zM8 4h8v2h-8zM6 6h12v2h-12zM4 8h16v2h-16zM4 12h16v2h-16zM4 14h4v2h-4zM16 14h4v2h-4zM4 16h4v2h-4zM16 16h4v2h-4zM4 18h4v2h-4zM16 18h4v2h-4z'],
  partidas:['<path class="a" d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path class="d" d="M3.5 11.5h17"/>','M2 2h8v2h-8zM0 4h2v2h-2zM10 4h2v2h-2zM0 6h2v2h-2zM12 6h10v2h-10zM0 8h2v2h-2zM20 8h2v2h-2zM0 10h24v2h-24zM0 12h2v2h-2zM22 12h2v2h-2zM0 14h2v2h-2zM22 14h2v2h-2zM0 16h2v2h-2zM22 16h2v2h-2zM0 18h2v2h-2zM22 18h2v2h-2zM0 20h24v2h-24z','M2 4h8v2h-8zM2 6h10v2h-10zM2 8h18v2h-18zM2 12h20v2h-20zM2 14h20v2h-20zM2 16h20v2h-20zM2 18h20v2h-20z'],
  jugar:['<path class="a" d="M12 4.5 2 9.5l10 5 10-5z"/><path class="l" d="M6 12.5V17c0 1 2.5 2.5 6 2.5s6-1.5 6-2.5v-4.5M22 9.5V16"/>','M10 2h4v2h-4zM6 4h4v2h-4zM14 4h4v2h-4zM2 6h4v2h-4zM18 6h4v2h-4zM0 8h2v2h-2zM22 8h2v2h-2zM2 10h4v2h-4zM18 10h6v2h-6zM4 12h6v2h-6zM14 12h6v2h-6zM22 12h2v2h-2zM4 14h2v2h-2zM10 14h4v2h-4zM18 14h2v2h-2zM22 14h2v2h-2zM4 16h2v2h-2zM18 16h2v2h-2zM22 16h2v2h-2zM6 18h12v2h-12z','M10 4h4v2h-4zM6 6h12v2h-12zM2 8h20v2h-20zM6 10h12v2h-12zM10 12h4v2h-4zM6 14h4v2h-4zM14 14h4v2h-4zM6 16h12v2h-12z'],
  practicar:['<path class="a" d="M3.5 7.5H8a2.5 2.5 0 1 1 5 0h4.5V12a2.5 2.5 0 1 1 0 5v4h-14z"/>','M6 0h6v2h-6zM4 2h2v2h-2zM12 2h2v2h-2zM4 4h2v2h-2zM12 4h2v2h-2zM0 6h6v2h-6zM12 6h8v2h-8zM0 8h2v2h-2zM18 8h2v2h-2zM0 10h2v2h-2zM18 10h4v2h-4zM0 12h2v2h-2zM20 12h4v2h-4zM0 14h2v2h-2zM20 14h4v2h-4zM0 16h2v2h-2zM18 16h4v2h-4zM0 18h2v2h-2zM18 18h2v2h-2zM0 20h20v2h-20z','M6 2h6v2h-6zM6 4h6v2h-6zM6 6h6v2h-6zM2 8h16v2h-16zM2 10h16v2h-16zM2 12h18v2h-18zM2 14h18v2h-18zM2 16h16v2h-16zM2 18h16v2h-16z'],
  progreso:['<path class="a" d="M3.5 13h4v7h-4zM10 8.5h4V20h-4zM16.5 4h4v16h-4z"/>','M16 0h8v2h-8zM16 2h2v2h-2zM22 2h2v2h-2zM8 4h8v2h-8zM22 4h2v2h-2zM8 6h2v2h-2zM14 6h4v2h-4zM22 6h2v2h-2zM8 8h2v2h-2zM14 8h4v2h-4zM22 8h2v2h-2zM0 10h8v2h-8zM14 10h4v2h-4zM22 10h2v2h-2zM0 12h2v2h-2zM6 12h4v2h-4zM14 12h4v2h-4zM22 12h2v2h-2zM0 14h2v2h-2zM6 14h4v2h-4zM14 14h4v2h-4zM22 14h2v2h-2zM0 16h2v2h-2zM6 16h4v2h-4zM14 16h4v2h-4zM22 16h2v2h-2zM0 18h2v2h-2zM6 18h4v2h-4zM14 18h4v2h-4zM22 18h2v2h-2zM0 20h24v2h-24z','M18 2h4v2h-4zM18 4h4v2h-4zM10 6h4v2h-4zM18 6h4v2h-4zM10 8h4v2h-4zM18 8h4v2h-4zM10 10h4v2h-4zM18 10h4v2h-4zM2 12h4v2h-4zM10 12h4v2h-4zM18 12h4v2h-4zM2 14h4v2h-4zM10 14h4v2h-4zM18 14h4v2h-4zM2 16h4v2h-4zM10 16h4v2h-4zM18 16h4v2h-4zM2 18h4v2h-4zM10 18h4v2h-4zM18 18h4v2h-4z'],
  simple:['<circle class="a" cx="12" cy="12" r="9"/><path class="d" d="M8 14.2c1 1.6 2.4 2.3 4 2.3s3-.7 4-2.3"/><path class="d p" d="M9 9.5v.01M15 9.5v.01"/>','M6 0h12v2h-12zM4 2h2v2h-2zM18 2h2v2h-2zM2 4h2v2h-2zM20 4h2v2h-2zM0 6h2v2h-2zM8 6h2v2h-2zM14 6h2v2h-2zM22 6h2v2h-2zM0 8h2v2h-2zM8 8h2v2h-2zM14 8h2v2h-2zM22 8h2v2h-2zM0 10h2v2h-2zM22 10h2v2h-2zM0 12h2v2h-2zM6 12h2v2h-2zM16 12h2v2h-2zM22 12h2v2h-2zM0 14h2v2h-2zM8 14h8v2h-8zM22 14h2v2h-2zM2 16h2v2h-2zM20 16h2v2h-2zM4 18h2v2h-2zM18 18h2v2h-2zM6 20h12v2h-12z','M6 2h12v2h-12zM4 4h16v2h-16zM2 6h6v2h-6zM10 6h4v2h-4zM16 6h6v2h-6zM2 8h6v2h-6zM10 8h4v2h-4zM16 8h6v2h-6zM2 10h20v2h-20zM2 12h4v2h-4zM8 12h8v2h-8zM18 12h4v2h-4zM2 14h6v2h-6zM16 14h6v2h-6zM4 16h16v2h-16zM6 18h12v2h-12z'],
  completo:['<path class="a" d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z"/>','M0 0h10v2h-10zM12 0h10v2h-10zM0 2h2v2h-2zM8 2h2v2h-2zM12 2h2v2h-2zM20 2h2v2h-2zM0 4h2v2h-2zM8 4h2v2h-2zM12 4h2v2h-2zM20 4h2v2h-2zM0 6h2v2h-2zM8 6h2v2h-2zM12 6h2v2h-2zM20 6h2v2h-2zM0 8h10v2h-10zM12 8h10v2h-10zM0 12h10v2h-10zM12 12h10v2h-10zM0 14h2v2h-2zM8 14h2v2h-2zM12 14h2v2h-2zM20 14h2v2h-2zM0 16h2v2h-2zM8 16h2v2h-2zM12 16h2v2h-2zM20 16h2v2h-2zM0 18h2v2h-2zM8 18h2v2h-2zM12 18h2v2h-2zM20 18h2v2h-2zM0 20h10v2h-10zM12 20h10v2h-10z','M2 2h6v2h-6zM14 2h6v2h-6zM2 4h6v2h-6zM14 4h6v2h-6zM2 6h6v2h-6zM14 6h6v2h-6zM2 14h6v2h-6zM14 14h6v2h-6zM2 16h6v2h-6zM14 16h6v2h-6zM2 18h6v2h-6zM14 18h6v2h-6z'],
  estilo:['<path class="a" d="M12 3a9 9 0 1 0 0 18c1.5 0 2.2-1.1 1.7-2.3-.6-1.5.4-2.7 2-2.7H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><path class="d p" d="M7.3 12v.01M9.8 7.8v.01M14.8 7.6v.01"/>','M6 0h12v2h-12zM4 2h2v2h-2zM18 2h2v2h-2zM2 4h2v2h-2zM8 4h4v2h-4zM16 4h2v2h-2zM20 4h2v2h-2zM0 6h2v2h-2zM8 6h4v2h-4zM22 6h2v2h-2zM0 8h2v2h-2zM22 8h2v2h-2zM0 10h2v2h-2zM4 10h4v2h-4zM22 10h2v2h-2zM0 12h2v2h-2zM4 12h4v2h-4zM16 12h6v2h-6zM0 14h2v2h-2zM16 14h2v2h-2zM2 16h2v2h-2zM16 16h2v2h-2zM4 18h2v2h-2zM16 18h2v2h-2zM6 20h10v2h-10z','M6 2h12v2h-12zM4 4h4v2h-4zM12 4h4v2h-4zM18 4h2v2h-2zM2 6h6v2h-6zM12 6h10v2h-10zM2 8h20v2h-20zM2 10h2v2h-2zM8 10h14v2h-14zM2 12h2v2h-2zM8 12h8v2h-8zM2 14h14v2h-14zM4 16h12v2h-12zM6 18h10v2h-10z'],
  ajustes:['<path class="a" d="M10.2 5.2L10.5 2.3L13.5 2.3L13.8 5.2L15.5 5.9L17.8 4.1L19.9 6.2L18.1 8.5L18.8 10.2L21.7 10.5L21.7 13.5L18.8 13.8L18.1 15.5L19.9 17.8L17.8 19.9L15.5 18.1L13.8 18.8L13.5 21.7L10.5 21.7L10.2 18.8L8.5 18.1L6.2 19.9L4.1 17.8L5.9 15.5L5.2 13.8L2.3 13.5L2.3 10.5L5.2 10.2L5.9 8.5L4.1 6.2L6.2 4.1L8.5 5.9z"/><circle class="d" cx="12" cy="12" r="2.8"/>','M8 0h8v2h-8zM2 2h4v2h-4zM8 2h2v2h-2zM14 2h2v2h-2zM18 2h4v2h-4zM2 4h2v2h-2zM6 4h4v2h-4zM14 4h4v2h-4zM20 4h2v2h-2zM4 6h2v2h-2zM18 6h2v2h-2zM0 8h6v2h-6zM10 8h4v2h-4zM18 8h6v2h-6zM0 10h2v2h-2zM8 10h2v2h-2zM14 10h2v2h-2zM22 10h2v2h-2zM0 12h2v2h-2zM8 12h2v2h-2zM14 12h2v2h-2zM22 12h2v2h-2zM0 14h6v2h-6zM10 14h4v2h-4zM18 14h6v2h-6zM4 16h2v2h-2zM18 16h2v2h-2zM2 18h2v2h-2zM6 18h4v2h-4zM14 18h4v2h-4zM20 18h2v2h-2zM2 20h4v2h-4zM8 20h2v2h-2zM14 20h2v2h-2zM18 20h4v2h-4zM8 22h8v2h-8z','M10 2h4v2h-4zM4 4h2v2h-2zM10 4h4v2h-4zM18 4h2v2h-2zM6 6h12v2h-12zM6 8h4v2h-4zM14 8h4v2h-4zM2 10h6v2h-6zM16 10h6v2h-6zM2 12h6v2h-6zM16 12h6v2h-6zM6 14h4v2h-4zM14 14h4v2h-4zM6 16h12v2h-12zM4 18h2v2h-2zM10 18h4v2h-4zM18 18h2v2h-2zM10 20h4v2h-4z'],
  fuego:['<path class="a" d="M12 2.5c1 4.2 6.5 6.3 6.5 11.7a6.5 6.5 0 0 1-13 0c0-2.7 1.4-4.3 2.6-5.4.3 1.6 1 2.4 2.1 2.6-.7-3.2 0-6.3 1.8-8.9z"/><path class="d" d="M12 20.5c-1.7 0-2.6-1.2-2.6-2.5 0-1.6 1.5-2.3 2.6-3.8 1.1 1.5 2.6 2.2 2.6 3.8 0 1.3-.9 2.5-2.6 2.5"/>','M10 0h2v2h-2zM10 2h4v2h-4zM8 4h2v2h-2zM12 4h2v2h-2zM8 6h2v2h-2zM14 6h4v2h-4zM2 8h2v2h-2zM6 8h2v2h-2zM16 8h2v2h-2zM2 10h4v2h-4zM16 10h4v2h-4zM2 12h2v2h-2zM18 12h2v2h-2zM2 14h2v2h-2zM12 14h2v2h-2zM18 14h2v2h-2zM2 16h2v2h-2zM10 16h4v2h-4zM18 16h2v2h-2zM4 18h2v2h-2zM10 18h4v2h-4zM16 18h2v2h-2zM6 20h10v2h-10z','M10 4h2v2h-2zM10 6h4v2h-4zM8 8h8v2h-8zM6 10h10v2h-10zM4 12h14v2h-14zM4 14h8v2h-8zM14 14h4v2h-4zM4 16h6v2h-6zM14 16h4v2h-4zM6 18h4v2h-4zM14 18h2v2h-2z'],
  bandera:['<path class="a" d="M5 4h14.5l-3 4.8 3 4.7H5z"/><path class="l" d="M5 3v18"/>','M0 0h2v2h-2zM0 2h20v2h-20zM0 4h2v2h-2zM18 4h2v2h-2zM0 6h2v2h-2zM16 6h2v2h-2zM0 8h2v2h-2zM14 8h2v2h-2zM0 10h2v2h-2zM16 10h2v2h-2zM0 12h2v2h-2zM18 12h2v2h-2zM0 14h20v2h-20zM0 16h2v2h-2zM0 18h2v2h-2zM0 20h2v2h-2z','M2 4h16v2h-16zM2 6h14v2h-14zM2 8h12v2h-12zM2 10h14v2h-14zM2 12h16v2h-16z'],
  corona:['<path class="a" d="M3 7.5l4.5 4L12 5l4.5 6.5 4.5-4L19 18H5z"/><path class="l" d="M5 21h14"/>','M10 2h4v2h-4zM0 4h2v2h-2zM10 4h4v2h-4zM22 4h2v2h-2zM0 6h4v2h-4zM8 6h2v2h-2zM14 6h2v2h-2zM20 6h4v2h-4zM0 8h2v2h-2zM4 8h2v2h-2zM8 8h2v2h-2zM14 8h2v2h-2zM18 8h2v2h-2zM22 8h2v2h-2zM0 10h2v2h-2zM6 10h2v2h-2zM16 10h2v2h-2zM22 10h2v2h-2zM0 12h2v2h-2zM22 12h2v2h-2zM2 14h2v2h-2zM20 14h2v2h-2zM2 16h20v2h-20zM2 20h20v2h-20z','M10 6h4v2h-4zM2 8h2v2h-2zM10 8h4v2h-4zM20 8h2v2h-2zM2 10h4v2h-4zM8 10h8v2h-8zM18 10h4v2h-4zM2 12h20v2h-20zM4 14h16v2h-16z'],
  cuenta:['<circle class="a" cx="12" cy="8" r="4.2"/><path class="a" d="M4 20.5c.6-4.4 3.9-6.5 8-6.5s7.4 2.1 8 6.5z"/>','M8 2h8v2h-8zM6 4h2v2h-2zM16 4h2v2h-2zM6 6h2v2h-2zM16 6h2v2h-2zM6 8h2v2h-2zM16 8h2v2h-2zM8 10h8v2h-8zM4 12h16v2h-16zM2 14h2v2h-2zM20 14h2v2h-2zM0 16h2v2h-2zM22 16h2v2h-2zM0 18h2v2h-2zM22 18h2v2h-2zM0 20h24v2h-24z','M8 4h8v2h-8zM8 6h8v2h-8zM8 8h8v2h-8zM4 14h16v2h-16zM2 16h20v2h-20zM2 18h20v2h-20z'],
  amigos:['<circle class="a" cx="9" cy="8.5" r="3.7"/><path class="a" d="M2.5 20c.5-4 3-5.8 6.5-5.8s6 1.8 6.5 5.8z"/><path class="l" d="M15.5 5.2a3.4 3.4 0 0 1 0 6.6M18 14.8c2 .8 3.200 2.500 3.500 5.200"/>','M8 2h4v2h-4zM6 4h2v2h-2zM12 4h2v2h-2zM16 4h4v2h-4zM6 6h2v2h-2zM12 6h4v2h-4zM20 6h2v2h-2zM6 8h2v2h-2zM12 8h4v2h-4zM20 8h2v2h-2zM8 10h4v2h-4zM16 10h4v2h-4zM4 12h12v2h-12zM18 12h4v2h-4zM2 14h2v2h-2zM16 14h2v2h-2zM22 14h2v2h-2zM0 16h2v2h-2zM18 16h2v2h-2zM22 16h2v2h-2zM0 18h2v2h-2zM18 18h2v2h-2zM22 18h2v2h-2zM0 20h24v2h-24z','M8 4h4v2h-4zM8 6h4v2h-4zM16 6h4v2h-4zM8 8h4v2h-4zM16 8h4v2h-4zM4 14h12v2h-12zM18 14h4v2h-4zM2 16h16v2h-16zM20 16h2v2h-2zM2 18h16v2h-16zM20 18h2v2h-2z'],
  lupa:['<circle class="a" cx="10.5" cy="10.5" r="6.5"/><path class="l" d="m15.5 15.5 5 5"/>','M6 0h8v2h-8zM4 2h2v2h-2zM14 2h2v2h-2zM2 4h2v2h-2zM16 4h2v2h-2zM2 6h2v2h-2zM16 6h2v2h-2zM2 8h2v2h-2zM16 8h2v2h-2zM2 10h2v2h-2zM16 10h2v2h-2zM4 12h2v2h-2zM14 12h2v2h-2zM6 14h12v2h-12zM14 16h6v2h-6zM16 18h6v2h-6zM18 20h4v2h-4z','M6 2h8v2h-8zM4 4h12v2h-12zM4 6h12v2h-12zM4 8h12v2h-12zM4 10h12v2h-12zM6 12h8v2h-8z'],
  logros:['<path class="a" d="M7 4h10v6a5 5 0 0 1-10 0z"/><path class="l" d="M7 6H3.5v1.5A3.5 3.5 0 0 0 7 11M17 6h3.5v1.5A3.5 3.5 0 0 1 17 11M12 15v5M8 20.5h8"/>','M8 2h8v2h-8zM4 4h16v2h-16zM2 6h6v2h-6zM16 6h6v2h-6zM2 8h6v2h-6zM16 8h6v2h-6zM4 10h4v2h-4zM16 10h4v2h-4zM6 12h4v2h-4zM14 12h4v2h-4zM8 14h8v2h-8zM10 16h4v2h-4zM10 18h4v2h-4zM8 20h8v2h-8z','M8 6h8v2h-8zM8 8h8v2h-8zM8 10h8v2h-8zM10 12h4v2h-4z'],
  diana:['<circle class="a" cx="12" cy="12" r="9"/><circle class="d" cx="12" cy="12" r="4.6"/><path class="d p" d="M12 12v.01"/>','M8 2h8v2h-8zM4 4h4v2h-4zM16 4h4v2h-4zM4 6h2v2h-2zM10 6h4v2h-4zM18 6h2v2h-2zM2 8h2v2h-2zM8 8h2v2h-2zM14 8h2v2h-2zM20 8h2v2h-2zM2 10h2v2h-2zM6 10h2v2h-2zM16 10h2v2h-2zM20 10h2v2h-2zM2 12h2v2h-2zM6 12h2v2h-2zM16 12h2v2h-2zM20 12h2v2h-2zM2 14h2v2h-2zM8 14h2v2h-2zM14 14h2v2h-2zM20 14h2v2h-2zM4 16h2v2h-2zM10 16h4v2h-4zM18 16h2v2h-2zM4 18h4v2h-4zM16 18h4v2h-4zM8 20h8v2h-8z','M8 4h8v2h-8zM6 6h4v2h-4zM14 6h4v2h-4zM4 8h4v2h-4zM10 8h4v2h-4zM16 8h4v2h-4zM4 10h2v2h-2zM8 10h8v2h-8zM18 10h2v2h-2zM4 12h2v2h-2zM8 12h8v2h-8zM18 12h2v2h-2zM4 14h4v2h-4zM10 14h4v2h-4zM16 14h4v2h-4zM6 16h4v2h-4zM14 16h4v2h-4zM8 18h8v2h-8z'],
  gema:['<path class="a" d="M7 4h10l4.5 6L12 21 2.5 10z"/><path class="d" d="M3.5 10h17M12 20 8 10l4-5.5 4 5.5z"/>','M4 2h16v2h-16zM2 4h2v2h-2zM8 4h2v2h-2zM14 4h2v2h-2zM20 4h2v2h-2zM0 6h2v2h-2zM6 6h2v2h-2zM16 6h2v2h-2zM22 6h2v2h-2zM0 8h24v2h-24zM2 10h2v2h-2zM8 10h2v2h-2zM14 10h2v2h-2zM20 10h2v2h-2zM4 12h2v2h-2zM8 12h2v2h-2zM14 12h2v2h-2zM18 12h2v2h-2zM6 14h2v2h-2zM10 14h4v2h-4zM16 14h2v2h-2zM8 16h2v2h-2zM14 16h2v2h-2zM10 18h4v2h-4z','M4 4h4v2h-4zM10 4h4v2h-4zM16 4h4v2h-4zM2 6h4v2h-4zM8 6h8v2h-8zM18 6h4v2h-4zM4 10h4v2h-4zM10 10h4v2h-4zM16 10h4v2h-4zM6 12h2v2h-2zM10 12h4v2h-4zM16 12h2v2h-2zM8 14h2v2h-2zM14 14h2v2h-2zM10 16h4v2h-4z'],
  reloj:['<circle class="a" cx="12" cy="13.5" r="7.5"/><path class="l" d="M9.5 2.5h5M12 2.5V6M18 6.5l1.5 1.5"/><path class="d" d="M12 9.5v4l2.5 2"/>','M8 2h8v2h-8zM10 4h4v2h-4zM6 6h14v2h-14zM4 8h4v2h-4zM16 8h4v2h-4zM4 10h2v2h-2zM10 10h4v2h-4zM18 10h2v2h-2zM4 12h2v2h-2zM10 12h4v2h-4zM18 12h2v2h-2zM4 14h2v2h-2zM12 14h4v2h-4zM18 14h2v2h-2zM4 16h2v2h-2zM18 16h2v2h-2zM6 18h2v2h-2zM16 18h2v2h-2zM8 20h8v2h-8z','M8 8h8v2h-8zM6 10h4v2h-4zM14 10h4v2h-4zM6 12h4v2h-4zM14 12h4v2h-4zM6 14h6v2h-6zM16 14h2v2h-2zM6 16h12v2h-12zM8 18h8v2h-8z'],
  calendario:['<path class="a" d="M4 6h16v14H4z"/><path class="l" d="M8 3v5M16 3v5"/><path class="d" d="M4.5 10.5h15M9 15l2.2 2.2L15.5 13"/>','M4 4h16v2h-16zM2 6h20v2h-20zM2 8h4v2h-4zM18 8h4v2h-4zM2 10h20v2h-20zM2 12h4v2h-4zM14 12h2v2h-2zM18 12h4v2h-4zM2 14h4v2h-4zM8 14h2v2h-2zM12 14h2v2h-2zM18 14h4v2h-4zM2 16h4v2h-4zM10 16h2v2h-2zM18 16h4v2h-4zM2 18h20v2h-20zM4 20h16v2h-16z','M6 8h12v2h-12zM6 12h8v2h-8zM16 12h2v2h-2zM6 14h2v2h-2zM10 14h2v2h-2zM14 14h4v2h-4zM6 16h4v2h-4zM12 16h6v2h-6z'],
  espadas:['<path class="a" d="M4 3.5h3L16.5 14 14 16.5 4 6.500zM20 3.500h-3L7.5 14 10 16.5 20 6.500z"/><path class="l" d="m12.5 18 5.5-5.500M17 17l3.5 3.500M11.5 18 6 12.500M7 17l-3.5 3.5"/>','M4 2h4v2h-4zM16 2h4v2h-4zM2 4h8v2h-8zM14 4h8v2h-8zM4 6h2v2h-2zM8 6h8v2h-8zM18 6h2v2h-2zM6 8h2v2h-2zM10 8h4v2h-4zM16 8h2v2h-2zM6 10h12v2h-12zM6 12h12v2h-12zM8 14h8v2h-8zM6 16h2v2h-2zM10 16h4v2h-4zM16 16h2v2h-2zM4 18h2v2h-2zM18 18h2v2h-2zM2 20h2v2h-2zM20 20h2v2h-2z','M6 6h2v2h-2zM16 6h2v2h-2zM8 8h2v2h-2zM14 8h2v2h-2z'],
  libro:['<path class="a" d="M12 6.500C10 5 7 4.5 3 4.500V18c4 0 7 .5 9 2 2-1.5 5-2 9-2V4.500c-4 0-7 .5-9 2z"/><path class="d" d="M12 7v12.5"/>','M2 4h20v2h-20zM2 6h2v2h-2zM10 6h4v2h-4zM20 6h2v2h-2zM2 8h2v2h-2zM10 8h4v2h-4zM20 8h2v2h-2zM2 10h2v2h-2zM10 10h4v2h-4zM20 10h2v2h-2zM2 12h2v2h-2zM10 12h4v2h-4zM20 12h2v2h-2zM2 14h2v2h-2zM10 14h4v2h-4zM20 14h2v2h-2zM2 16h2v2h-2zM10 16h4v2h-4zM20 16h2v2h-2zM2 18h20v2h-20z','M4 6h6v2h-6zM14 6h6v2h-6zM4 8h6v2h-6zM14 8h6v2h-6zM4 10h6v2h-6zM14 10h6v2h-6zM4 12h6v2h-6zM14 12h6v2h-6zM4 14h6v2h-6zM14 14h6v2h-6zM4 16h6v2h-6zM14 16h6v2h-6z'],
  mapa:['<path class="a" d="M12 21.500c-4-4.5-6.5-7.8-6.5-11.300a6.5 6.5 0 0 1 13 0c0 3.5-2.5 6.8-6.5 11.300z"/><circle class="d" cx="12" cy="10" r="2.4"/>','M10 2h4v2h-4zM6 4h4v2h-4zM14 4h4v2h-4zM6 6h2v2h-2zM10 6h4v2h-4zM16 6h2v2h-2zM4 8h2v2h-2zM8 8h8v2h-8zM18 8h2v2h-2zM4 10h2v2h-2zM8 10h8v2h-8zM18 10h2v2h-2zM4 12h4v2h-4zM10 12h4v2h-4zM16 12h4v2h-4zM6 14h2v2h-2zM16 14h2v2h-2zM8 16h2v2h-2zM14 16h2v2h-2zM8 18h8v2h-8zM10 20h4v2h-4z','M10 4h4v2h-4zM8 6h2v2h-2zM14 6h2v2h-2zM6 8h2v2h-2zM16 8h2v2h-2zM6 10h2v2h-2zM16 10h2v2h-2zM8 12h2v2h-2zM14 12h2v2h-2zM8 14h8v2h-8zM10 16h4v2h-4z'],
  robot:['<path class="a" d="M4.5 8.500h15V20h-15z"/><path class="l" d="M12 8.500V4M2 12.500v3.500M22 12.500v3.5"/><path class="d p" d="M9 13v.01M15 13v.01M12 3.500v.01"/><path class="d" d="M9.5 17h5"/>','M10 2h4v2h-4zM10 4h4v2h-4zM10 6h4v2h-4zM4 8h16v2h-16zM4 10h2v2h-2zM18 10h2v2h-2zM0 12h6v2h-6zM8 12h2v2h-2zM14 12h2v2h-2zM18 12h6v2h-6zM0 14h6v2h-6zM18 14h6v2h-6zM4 16h2v2h-2zM8 16h8v2h-8zM18 16h2v2h-2zM4 18h16v2h-16zM4 20h16v2h-16z','M6 10h12v2h-12zM6 12h2v2h-2zM10 12h4v2h-4zM16 12h2v2h-2zM6 14h12v2h-12zM6 16h2v2h-2zM16 16h2v2h-2z'],
  escudo:['<path class="a" d="M12 3l8 2.500V12c0 4.5-3.5 7.5-8 9.5-4.5-2-8-5-8-9.500V5.500z"/><path class="d" d="m8.5 12 2.5 2.5 4.5-5"/>','M8 2h8v2h-8zM4 4h6v2h-6zM14 4h6v2h-6zM2 6h4v2h-4zM18 6h4v2h-4zM2 8h4v2h-4zM14 8h2v2h-2zM18 8h4v2h-4zM2 10h4v2h-4zM12 10h4v2h-4zM18 10h4v2h-4zM4 12h2v2h-2zM8 12h6v2h-6zM18 12h2v2h-2zM4 14h2v2h-2zM10 14h2v2h-2zM18 14h2v2h-2zM4 16h4v2h-4zM16 16h4v2h-4zM6 18h4v2h-4zM14 18h4v2h-4zM8 20h8v2h-8z','M10 4h4v2h-4zM6 6h12v2h-12zM6 8h8v2h-8zM16 8h2v2h-2zM6 10h6v2h-6zM16 10h2v2h-2zM6 12h2v2h-2zM14 12h4v2h-4zM6 14h4v2h-4zM12 14h6v2h-6zM8 16h8v2h-8zM10 18h4v2h-4z'],
  estrella:['<path class="a" d="m12 3 2.7 5.9 6.3.7-4.7 4.3 1.3 6.300L12 17l-5.6 3.2 1.3-6.300L3 9.600l6.3-.7z"/>','M10 2h4v2h-4zM10 4h4v2h-4zM10 6h4v2h-4zM2 8h8v2h-8zM14 8h8v2h-8zM4 10h2v2h-2zM18 10h2v2h-2zM6 12h2v2h-2zM16 12h2v2h-2zM6 14h2v2h-2zM16 14h2v2h-2zM6 16h2v2h-2zM10 16h4v2h-4zM16 16h2v2h-2zM6 18h4v2h-4zM14 18h4v2h-4zM6 20h2v2h-2zM16 20h2v2h-2z','M10 8h4v2h-4zM6 10h12v2h-12zM8 12h8v2h-8zM8 14h8v2h-8zM8 16h2v2h-2zM14 16h2v2h-2z'],
  candado:['<path class="a" d="M5 11h14v9.500H5z"/><path class="l" d="M8 11V7.500a4 4 0 0 1 8 0V11"/><path class="d" d="M12 14.500v2.5"/>','M10 2h4v2h-4zM8 4h2v2h-2zM14 4h2v2h-2zM8 6h2v2h-2zM14 6h2v2h-2zM6 8h4v2h-4zM14 8h4v2h-4zM4 10h16v2h-16zM4 12h2v2h-2zM18 12h2v2h-2zM4 14h2v2h-2zM10 14h4v2h-4zM18 14h2v2h-2zM4 16h2v2h-2zM18 16h2v2h-2zM4 18h2v2h-2zM18 18h2v2h-2zM4 20h16v2h-16z','M6 12h12v2h-12zM6 14h4v2h-4zM14 14h4v2h-4zM6 16h12v2h-12zM6 18h12v2h-12z']});
window.TI=TI;
const practItems=()=>[{h:'Practicar'},
  {i:'reloj',t:'Entrenamiento de 10 minutos',s:window.entFalta(),f:A.entreno},
  {i:'estrella',t:'Ejercicios',s:'por secciones',f:A.ejercicios},
  {i:'libro',t:'Aperturas',s:'ver y probar',f:A.aperturas},
  {i:'mapa',t:'¿Y ahora qué hago?',s:'tras la apertura',f:A.plan},
  {i:'practicar',t:'Puzzles de mis errores',s:dueN()?`${dueN()} para hoy`:'',f:A.puzzles},
  {i:'fuego',t:'Más prácticas',s:strk()?`racha ${strk()}`:'',f:A.entrenar,title:$('trainbtn')&&$('trainbtn').title},
  {i:'diana',t:'Prepara el mate',s:'lecciones',f:A.mates},
  {i:'bandera',t:'Finales',f:A.finales},{i:'corona',t:'Maestros',f:A.maestros},{i:'lupa',t:'Explorar posición',f:A.explorar}];

// --- barra de íconos (computadora)
window.TI=TI;
const R=document.getElementById('rail');R.setAttribute('aria-label','Menú');
const RI=[['inicio','Inicio'],['partidas','Partidas'],['jugar','Jugar'],['amigos','Amigos'],['practicar','Practicar'],['progreso','Progreso'],['logros','Logros'],['cuenta','Cuenta'],null,['modo',''],['estilo','Estilo'],['ajustes','Ajustes']];
R.innerHTML=`<div class="lg" title="Jaque y Mate"><img alt="Jaque y Mate" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgcng9IjIyIiBmaWxsPSIjMGIwYjBjIi8+PHBhdGggZD0iTTI0IDcwVjMybDEzIDIwIDEzLTI2IDEzIDI2IDEzLTIwdjM4eiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjgiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz48ZyBmaWxsPSIjZmZmIj48Y2lyY2xlIGN4PSIyNCIgY3k9IjI3IiByPSI1Ii8+PGNpcmNsZSBjeD0iNTAiIGN5PSIyMCIgcj0iNSIvPjxjaXJjbGUgY3g9Ijc2IiBjeT0iMjciIHI9IjUiLz48L2c+PHBhdGggZD0iTTIyIDgwaDU2IiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9zdmc+"></div>`+RI.map(x=>x?`<button type="button" class="ri" data-rail="${x[0]}"><b>${TI[x[0]]||''}</b><span>${x[1]}</span><i></i></button>`:'<div class="sp"></div>').join('');
document.body.append(R);
document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ti-mano" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter></svg>');
R.addEventListener('click',e=>{const b=e.target.closest('[data-rail]');if(!b)return;e.stopPropagation();const k=b.dataset.rail;
  if(k==='practicar'){hideHome();menu(b,practItems(),true);return}
  if(k==='estilo'){themeMenu('tema',b);return}if(k==='ajustes'){themeMenu('aj',b);return}
  if(k==='cuenta'){closeMenu();if(window.cuentaMenu)window.cuentaMenu();return}
  closeMenu();A[k]()});
function railTitles(){const s=B.classList.contains('simple');const m=R.querySelector('[data-rail="modo"]');
  m.querySelector('b').innerHTML=TI[s?'simple':'completo'];m.querySelector('span').textContent=s?'Simple':'Completo';
  m.title=s?'Modo simple: solo lo necesario. Pulsa para ver todos los botones (modo completo).':'Modo completo: todos los botones. Pulsa para volver al modo simple.';
  const t={inicio:'Pantalla de inicio',partidas:'Tus partidas de Chess.com / Lichess o pegar un PGN',jugar:lbl('playbtn')?'Jugar contra la máquina con el entrenador':'',amigos:'Tus amigos: quién está en línea, su Elo y sus logros',practicar:'Ejercicios, aperturas, puzzles, entrenamiento de 10 minutos, finales y maestros',aperturas:'Aperturas de la partida y tu repertorio',progreso:'Estadísticas y progreso',logros:'Tus logros guardados y los que te faltan',cuenta:'Tu cuenta, para no perder el progreso',estilo:'Colores, tablero y piezas',ajustes:'Ajustes y sonidos'};
  for(const [k,v] of Object.entries(t)){const b=R.querySelector(`[data-rail="${k}"]`);if(b&&v)b.title=v}}
function badges(){const n=R.querySelector('[data-rail="partidas"] i'),p=R.querySelector('[data-rail="practicar"] i');
  const nw=(lbl('dtab').match(/(\d+)\s*nueva/)||[])[1]||'';if(n.textContent!==nw)n.textContent=nw;
  const d=dueN()?String(dueN()):'';if(p.textContent!==d)p.textContent=d;
  const l=R.querySelector('[data-rail="logros"] i'),ln=String(window.achNew()||'');if(l.textContent!==ln)l.textContent=ln;
  const on=document.getElementById('amigos')?'amigos':!$('logros').classList.contains('hid')?'logros':B.classList.contains('home-on')?'inicio':$('drawer').classList.contains('open')?'partidas':$('odrawer').classList.contains('open')?'aperturas':'';
  R.querySelectorAll('.ri').forEach(b=>b.classList.toggle('on',b.dataset.rail===on))}

// --- celular: botón ☰ en la franja de arriba
const H=document.createElement('button');H.type='button';H.id='mkham';H.innerHTML='☰ Menú';
document.querySelector('header').append(H);
H.onclick=e=>{e.stopPropagation();const s=B.classList.contains('simple');menu(H,[
  {i:'inicio',t:'Inicio',f:A.inicio},{i:'partidas',t:'Mis partidas',f:A.partidas},{i:'jugar',t:'Jugar contra la máquina',f:A.jugar},{i:'amigos',t:'Amigos',f:A.amigos},
  ...practItems(),{h:'Mi progreso'},{i:'progreso',t:'Estadísticas',f:A.progreso},{i:'logros',t:'Mis logros',s:window.achNew()?`${window.achNew()} ${window.achNew()>1?'nuevos':'nuevo'}`:'',f:A.logros},...(window.cuentaMenu?[{i:'cuenta',t:'Mi cuenta',f:()=>window.cuentaMenu()}]:[]),
  {h:'Ajustes'},{i:'estilo',t:'Colores, tablero y piezas',f:()=>themeMenu('tema')},{i:'ajustes',t:'Ajustes y sonidos',f:()=>themeMenu('aj')},
  {i:s?'completo':'simple',t:s?'Pasar a modo completo':'Pasar a modo simple',s:s?'ver todos los botones':'solo lo necesario',f:A.modo}])};

// --- modo simple / completo
function setModo(m){put('modo',m);B.classList.toggle('simple',m==='simple');railTitles();fixCoach(true);place()}

// --- "Más ▾" en el entrenador: deja 2 botones a la vista y el resto en un menú
function fixCoach(redo){document.querySelectorAll('#coach .row').forEach(row=>{
  if(redo&&row.dataset.mk){row.querySelectorAll('.mkx').forEach(b=>b.classList.remove('mkx'));const m=row.querySelector('.mkmore');if(m)m.remove();delete row.dataset.mk}
  if(row.dataset.mk)return;const bs=[...row.children].filter(b=>b.tagName==='BUTTON'&&!b.classList.contains('mkmore'));
  let keep=B.classList.contains('simple')?2:4;if(bs.length<=keep+1)keep=bs.length;
  // si no caben en una línea (panel fijado, ventana chica), los últimos también pasan a "Más ▾": nunca se corta el texto de un botón
  const cs=getComputedStyle(row);if(desk()&&row.clientWidth&&cs.flexDirection==='row'&&cs.flexWrap==='nowrap'&&bs.length>1){
    const g=parseFloat(cs.columnGap)||0,w=bs.map(b=>b.offsetWidth+g),fijo=[...row.children].filter(c=>!bs.includes(c)&&!c.classList.contains('mkmore')).reduce((t,c)=>t+c.offsetWidth+g,0),
      cabe=n=>fijo+w.slice(0,n).reduce((a,b)=>a+b,0)+(n<bs.length?68:-g)<=row.clientWidth+1;while(keep>1&&!cabe(keep))keep--}
  if(keep>=bs.length)return;row.dataset.mk='1';
  const extra=bs.slice(keep);extra.forEach(b=>b.classList.add('mkx'));
  const m=document.createElement('button');m.type='button';m.className='mkmore';m.textContent='Más ▾';m.title='Más opciones';
  m.onclick=e=>{e.stopPropagation();menu(m,extra.map(b=>({t:esc(b.textContent),title:b.title,f:()=>b.click()})))};row.append(m)})}
new MutationObserver(()=>fixCoach()).observe($('coach'),{childList:true,subtree:true});
{let w=0,t=0;new ResizeObserver(()=>requestAnimationFrame(()=>{const n=$('coach').clientWidth;B.classList.toggle('angosto',desk()&&n>0&&n<345);if(n===w)return;w=n;clearTimeout(t);t=setTimeout(()=>fixCoach(true),120)})).observe($('coach'))}

// --- sin partida cargada: una sola tarjeta para empezar
const S=document.createElement('div');S.id='startc';$('side').prepend(S);
function gameBtns(max){return [...document.querySelectorAll('#games button[data-g]')].slice(0,max)}
function pick(i){const b=document.querySelector(`#games button[data-g="${i}"]`);if(!b)return;hideHome();b.click();exited=true;
  let n=0;const t=setInterval(()=>{n++;const has=document.querySelector('#moves button[data-i]');
    if(has||n>40){clearInterval(t);if(has&&!$('movc').classList.contains('done')){const a=$('analyze');if(a&&!a.disabled)a.click()}}},150)}
function startCard(){
  const me=get('miPerfil','').replace(/^li:/,''),gs=gameBtns(5),msg=$('ccmsg')?$('ccmsg').textContent:'';
  const list=gs.length?`<div class="gl">${gs.map(b=>`<button type="button" data-pk="${b.dataset.g}">${b.innerHTML.replace(/<span class="nb">[^<]*<\/span>/,'🆕')}</button>`).join('')}</div>`:(msg?`<p class="msg">${esc(msg)}</p>`:'');
  const head=me?`<b class="big">¿Qué partida revisamos?</b><p>Elige una y la analizo. Luego te explico cada jugada.</p>`
    :`<b class="big">¡Hola! Soy tu entrenador.</b><p>Tráeme una partida tuya y te explico cada jugada: qué hiciste bien, qué no y qué era mejor.</p>`;
  const form=me&&gs.length?'':`<form id="stf"><select id="sts" aria-label="Sitio"><option value="cc">Chess.com</option><option value="li">Lichess</option></select><input id="stu" autocomplete="off" placeholder="Tu usuario" value="${esc(me)}"><button class="pri go">Buscar mis partidas</button></form>`;
  const step=B.classList.contains('st-empty')?1:B.classList.contains('st-loaded')?2:3;
  S.innerHTML=`<div class="hi"><div class="av"><img alt="" src="${knight()}"></div><div>${head}</div></div>${form}${list}
   <p class="alt">${me&&gs.length?'<a data-st="otra">Buscar otra partida</a> · ':''}¿Tienes el PGN? <a data-st="pgn">Pégalo aquí</a> · ¿Solo quieres jugar? <a data-st="jugar">Juega contra mí</a> · ¿Probar una apertura? <a data-st="ap">Ver todas</a></p>
   <div class="steps"><span class="${step===1?'on':''}">① Elegir partida</span><span class="${step===2?'on':''}">② Analizar</span><span class="${step===3?'on':''}">③ Aprender</span></div>`;
  const f=$('stf');if(f){$('sts').value=$('site').value;f.onsubmit=e=>{e.preventDefault();const u=$('stu').value.trim();if(!u)return;
    $('site').value=$('sts').value;$('site').dispatchEvent(new Event('change'));$('user').value=u;
    $('ccf').requestSubmit();watchGames(true)}}
}
S.addEventListener('click',e=>{const p=e.target.closest('[data-pk]');if(p){pick(p.dataset.pk);return}
  const a=e.target.closest('[data-st]');if(!a)return;const k=a.dataset.st;
  if(k==='pgn'){openGames();const t=document.querySelector('#drawer [data-t="pgn"]');if(t)t.click()}
  else if(k==='otra')openGames();else if(k==='ap')A.aperturas();else if(k==='jugar')A.jugar()});
let saveMe=false;
function watchGames(save){if(save)saveMe=true}
new MutationObserver(()=>{if(saveMe&&gameBtns(1).length){saveMe=false;if(!get('miPerfil',''))click('setme')}
  if(B.classList.contains('st-empty'))startCard();if(B.classList.contains('home-on'))fillHome()}).observe($('games'),{childList:true});
if($('ccmsg'))new MutationObserver(()=>{if(B.classList.contains('st-empty')&&!gameBtns(1).length){const p=S.querySelector('.msg');const t=$('ccmsg').textContent;if(p)p.textContent=t;else startCard()}}).observe($('ccmsg'),{childList:true,characterData:true,subtree:true});
function exitEmpty(){if(!exited){exited=true;state()}}window.uxExit=()=>{window.entFuera();exitEmpty()};
document.addEventListener('click',e=>{if(e.target.closest('#livenote [data-ln="go"]')){hideHome();exitEmpty()}},true);
// el análisis automático actualiza el estado de las partidas copiadas aquí y abre la partida lista
window.uxHideHome=hideHome;window.uxPick=pick;window.uxRefreshHome=()=>{if(B.classList.contains('home-on'))fillHome();else if(B.classList.contains('st-empty')&&!$('stf'))startCard()};
document.addEventListener('click',e=>{if(!B.classList.contains('st-empty'))return;
  if(e.target.closest('[data-oc],#oexb')){exitEmpty();return}if(e.target.closest('#startc,#drawer,#odrawer,#mktip,#home,#themes,#mkmenu,#rail,#mkham,#mkami,#stats,#logros,#aper,#ejer,#amigos,#cuentam,#toast,#livenote,#avisos,#retom,#dbg,#dbgb'))return;
  if(e.target.closest('button,#board'))exitEmpty()},true);

// --- estado: sin partida / cargada / analizada
let lastSt='';
function state(){const has=!!document.querySelector('#moves button[data-i]'),done=has&&$('movc').classList.contains('done');
  if(has)exited=true;
  const st=!has&&!exited?'st-empty':!has?'':done?'st-done':'st-loaded';
  if(st!==lastSt){['st-empty','st-loaded','st-done'].forEach(c=>B.classList.toggle(c,c===st));lastSt=st;if(st==='st-empty')startCard()}
  guide()}
new MutationObserver(state).observe($('moves'),{childList:true});
new MutationObserver(state).observe($('movc'),{attributes:true,attributeFilter:['class']});

// --- guía de 3 pasos (solo la primera vez, o si la pides desde el inicio)
const SP=document.createElement('div');SP.id='mkspot';const TP=document.createElement('div');TP.id='mktip';TP.setAttribute('role','dialog');document.body.append(SP,TP);
let gStep=0,gEl=null;
function guide(){const g=get('guia','hecha');let n=0,el=null,txt='',ok='';
  if(g!=='hecha'&&!B.classList.contains('home-on')){
    if(B.classList.contains('st-empty')){n=1;el=S;txt='Empieza aquí. Escribe tu usuario de Chess.com o Lichess y elige una partida. Los demás botones irán apareciendo cuando los necesites.';ok='Entendido'}
    else if(B.classList.contains('st-loaded')){n=2;el=$('analyze');txt=($('aprog')&&!$('aprog').classList.contains('inv'))?'Estoy revisando tu partida con Stockfish. Tarda unos segundos…':'Pulsa <b>Analizar partida</b>. Stockfish revisa cada jugada en unos segundos.';ok='Entendido'}
    else if(B.classList.contains('st-done')){n=3;el=$('coach');txt='Aquí te explico cada jugada. Avanza con <b>▶</b> o con las flechas del teclado. El símbolo sobre la casilla te dice si la jugada fue buena o mala. '+(desk()?'Y el menú de la izquierda tiene puzzles, partidas contra la máquina y más.':'Y el botón ☰ Menú de arriba tiene puzzles, partidas contra la máquina y más.');ok='¡Listo!'}
    if(n&&g==='skip'+n)n=0}
  if(!n||!el||!el.offsetWidth){B.classList.remove('guia-on');gStep=0;gEl=null;return}
  if(n!==gStep){gStep=n;TP.innerHTML=`<div class="k">Paso ${n} de 3</div><div class="tt">${txt}</div><div class="b"><button type="button" class="skip">Saltar guía</button><button type="button" class="ok">${ok}</button></div>`;
    TP.querySelector('.skip').onclick=()=>{put('guia','hecha');guide()};
    TP.querySelector('.ok').onclick=()=>{put('guia',n===3?'hecha':'skip'+n);guide()};
    if(!desk())el.scrollIntoView({block:'center',behavior:'smooth'})}
  gEl=el;B.classList.add('guia-on');place()}
function place(){if(!gEl||!B.classList.contains('guia-on'))return;const r=gEl.getBoundingClientRect(),pad=6;
  Object.assign(SP.style,{left:r.left-pad+'px',top:r.top-pad+'px',width:r.width+pad*2+'px',height:r.height+pad*2+'px'});
  const w=TP.offsetWidth,h=TP.offsetHeight;let x,y;
  if(r.left-w-24>=0){x=r.left-w-20;y=Math.min(Math.max(8,r.top+Math.min(90,r.height/3)),innerHeight-h-8)}
  else if(r.bottom+h+20<innerHeight){x=Math.min(Math.max(8,r.left),innerWidth-w-8);y=r.bottom+14}
  else{x=Math.min(Math.max(8,r.left),innerWidth-w-8);y=Math.max(8,r.top-h-14)}
  TP.style.left=x+'px';TP.style.top=y+'px'}
addEventListener('resize',place);addEventListener('scroll',place,true);
setInterval(()=>{badges();if(B.classList.contains('guia-on')){if(gStep===2){const busy=$('aprog')&&!$('aprog').classList.contains('inv');const t=TP.querySelector('.tt');
  if(t&&busy&&!t.dataset.busy){t.dataset.busy=1;t.textContent='Estoy revisando tu partida con Stockfish. Tarda unos segundos…'}}place()}},700);

// --- pantalla de inicio
const HM=document.getElementById('home');HM.setAttribute('role','dialog');HM.setAttribute('aria-label','Inicio');document.body.append(HM);
// saludo: cambia cada vez que abres el inicio, sin repetir el anterior, y no se mueve mientras lo miras.
// Mitad de las veces habla de algo tuyo (si hay algo que decir); el resto, una pregunta o un consejo corto
let SAL=null;
const FRASES=['¿Qué hacemos hoy?','¿Jugamos una?','¿Qué te gustaría mejorar hoy?','Antes de mover, mira qué quiere hacer tu rival.','Si ves una buena jugada, busca una mejor.','Saca tus piezas antes de atacar.','Enroca pronto y juega con calma.',
  'Repasar una partida enseña más que jugar diez.','Mira primero los jaques y las capturas.','Un peón de hoy puede ser la dama de mañana.','De cada derrota sale una buena lección.'];
function saludoTuyo(){const o={},ya=Date.now();
  try{const a=((window.amigosLista&&window.amigosLista())||[]).find(x=>x.enLinea);if(a)o.amigo=`${a.nombre} está en línea. ¿Una partida?`}catch(e){}
  try{const N=window.eloEstimado&&window.eloEstimado();if(N&&!N.need&&N.d>0&&N.dq==='esta semana')o.elo=`Subiste ${N.d} de Elo esta semana.`}catch(e){}
  const v=J('partidaViva',null),u=(J('partidasBot',[])||[]).find(x=>x&&x.res!=='aband'),n=dueN();
  if(v)o.media='Tienes una partida a medias.';
  else if(u&&ya-u.t<2*864e5&&!u.am){if(u.res==='win')o.gano='Ganaste tu última partida. ¿Vamos por otra?';else if(u.res==='lose')o.perdio='¿Buscamos la revancha de la última partida?'}
  if(n)o.puz=n===1?'Tienes un puzzle para hoy.':`Tienes ${n} puzzles para hoy.`;
  return o}
function saludo(nombre){const T=saludoTuyo(),de=l=>l[Math.floor(Math.random()*l.length)];
  if(!SAL||!SAL.k.startsWith('f')&&!T[SAL.k.slice(1)]){const ult=get('saludoUlt',''),t=Object.keys(T).map(k=>'t'+k).filter(k=>k!==ult),f=FRASES.map((x,i)=>'f'+i).filter(k=>k!==ult);
    const h=new Date().getHours(),hora=h>=5&&h<12?'Buenos días':h>=12&&h<19?'Buenas tardes':'Buenas noches';
    SAL={h:SAL?SAL.h:de([hora,hora,'Hola']),k:de(t.length&&Math.random()<.5?t:f)};put('saludoUlt',SAL.k)}
  return `${SAL.h}${nombre?', '+nombre:''}. ${SAL.k[0]==='f'?FRASES[+SAL.k.slice(1)]:T[SAL.k.slice(1)]}`}
function fillHome(){
  const me=get('miPerfil','').replace(/^li:/,''),hi=(J('cuenta',null)||{}).u||me,g0=gameBtns(1)[0],live=J('partidaViva',null);
  const r=J('racha',{}),today=new Date().toLocaleDateString('sv'),yd=new Date(Date.now()-864e5).toLocaleDateString('sv');
  const sk=r.last===today||r.last===yd?r.n||0:0,d=J('diario',{}),dd=d.d===today?d:{puz:0,game:0};
  const loaded=document.querySelector('#moves button[data-i]')?($('title')||{}).textContent:'';
  const sv=(d,c='hi')=>`<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC={rev:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5l2 2 3.5-4"/>',play:'<path d="M9 20h8M10 20l1-6h2l1 6M9 8a3 3 0 106 0 3 3 0 00-6 0M8.5 14h7"/>',puz:'<path d="M4 9h4a2 2 0 114 0h4v4a2 2 0 110 4v3H4v-4a2 2 0 100-4z"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',chev:'<path d="M9 6l6 6-6 6"/>'};
  const crown=`<svg class="crown" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="22" fill="#0b0b0c"/><path d="M24 70V32l13 20 13-26 13 26 13-20v38z" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><g fill="#fff"><circle cx="24" cy="27" r="5"/><circle cx="50" cy="20" r="5"/><circle cx="76" cy="27" r="5"/></g><path d="M22 80h56" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>`;
  const mini=g0&&window.gameMini?window.gameMini(g0.dataset.g):'';
  const gInfo=g0?`<div class="g2">${mini}<div class="gm">${g0.innerHTML.replace(/<span class="nb">[^<]*<\/span>\s*/,'<span class="nw">Nueva</span><br>')}</div></div>`:'';
  const revBody=g0?gInfo:loaded?`<div class="gm"><small>Tu última partida</small><br><b>${esc(loaded)}</b></div>`:`<p>Te explico cada jugada: qué estuvo bien, qué estuvo mal y qué era mejor.</p>${me?`<div class="gm"><small>${esc(($('ccmsg')||{}).textContent||'Buscando tus partidas…')}</small></div>`:'<ol class="how"><li>Agrega tu cuenta de Chess.com o Lichess (o pega el PGN).</li><li>Elige una partida y pulsa Analizar.</li><li>Te muestro con flechas y símbolos qué estuvo bien, qué estuvo mal y qué era mejor.</li></ol>'}`;
  const revBt=g0?'<button type="button" class="pri" data-h="rev">Revisar esta partida</button><button type="button" class="lnk" data-h="otra">Elegir otra partida</button>':loaded?'<button type="button" class="pri" data-h="rev2">Revisar esta partida</button><button type="button" class="lnk" data-h="otra">Elegir otra partida</button>':'<button type="button" class="pri" data-h="empezar">Empezar</button>';
  const due=dueN(),nBot=(J('partidasBot',[])||[]).filter(x=>x&&x.res!=='aband').length||0;
  HM.innerHTML=`<div class="hero"><button type="button" class="x" data-h="close" title="Tablero vacío, sin ninguna partida cargada"><span class="xt">Ir al tablero vacío</span>${sv(IC.x)}</button>${crown}<h1>Jaque y Mate</h1><p class="hsal">${esc(saludo(hi))}</p><span class="hver" title="Versión de la app">${esc((document.getElementById('ver')||{}).textContent||'')}</span></div>
  <div class="wrap">${(()=>{try{return window.eloBox?window.eloBox():''}catch(e){return ''}})()}${window.amigosBox?window.amigosBox():''}${(()=>{try{return window.entBox?window.entBox():''}catch(e){return ''}})()}<div class="tri">
   <div class="t on"><span class="i">${sv(IC.rev)}</span><h3>Revisar mi partida</h3>${revBody}<span class="sp"></span>${revBt}</div>
   <div class="t"><span class="i">${sv(IC.play)}</span><h3>Jugar con entrenador</h3><p>Contra la máquina a tu nivel. Te aviso al momento si una jugada es mala.</p>${(()=>{try{const N=window.nivelJugador&&window.nivelJugador();return N&&!N.need?`<p class="hniv">📈 Rival sugerido: <b>Elo ${N.sug}</b></p>`:''}catch(e){return ''}})()}<span class="sp"></span>${live?'<button type="button" class="pri" data-h="seguir">Seguir mi partida a medias</button><button type="button" class="lnk" data-h="jugar">Empezar una nueva</button>':'<button type="button" class="pri2" data-h="jugar">Jugar</button>'}${nBot?`<button type="button" class="lnk" data-h="bhist">📜 Mis partidas anteriores (${nBot})</button>`:''}</div>
   <div class="t"><span class="i">${sv(IC.puz)}</span><h3>Practicar</h3><p>Ejercicios hechos con tus propios errores.</p><div class="lk"><button type="button" data-h="ejercicios">Ejercicios <small>· lo básico, por secciones</small></button><button type="button" data-h="aperturas">Aperturas <small>· ver y probar</small></button><button type="button" data-h="puzzles">Puzzles${due?` <small>· ${due} para hoy</small>`:''}</button><button type="button" data-h="entrenar">Más prácticas <small>· rush, duelo, camino</small></button><button type="button" data-h="mates">Prepara el mate <small>· lecciones</small></button><button type="button" data-h="finales">Finales</button><button type="button" data-h="maestros">Maestros</button></div></div>
  </div>
  ${(()=>{try{return window.aperBox?window.aperBox():''}catch(e){return ''}})()}
  ${window.cuentaBox?window.cuentaBox():''}
  <div class="strip">${window.acctBox?window.acctBox():''}<div class="st"><div><small>Racha</small><b>${sk} ${sk===1?'día':'días'}</b></div><div><small>Hoy</small><b>${Math.min(dd.puz||0,5)}/5 puzzles · ${Math.min(dd.game||0,1)}/1 partida</b></div><button type="button" class="lnk" data-h="progreso">Mi progreso ${sv(IC.chev)}</button><button type="button" class="lnk" data-h="logros">Mis logros ${sv(IC.chev)}</button><button type="button" class="lnk" data-h="guia">Ver la guía ${sv(IC.chev)}</button><label><input type="checkbox" data-h="show"${get('inicio','si')!=='no'?' checked':''}> Mostrar esta pantalla al abrir</label></div></div></div>`}
HM.addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;const k=b.dataset.h;
  if(k==='show'){put('inicio',b.checked?'si':'no');return}
  if(k==='close'){try{window.uxClearGame&&window.uxClearGame()}catch(e){}exited=false;hideHome();state();return}
  if(k==='rev2'){hideHome();return}
  if(k==='apl'){window.aperAprende(b.dataset.n);return}
  if(k==='rev'){pick('0');return}
  if(k==='otra')return openGames();
  if(k==='empezar'){hideHome();exited=false;state();return}
  if(k==='bhist'){window.entFuera();hideHome();exitEmpty();window.showBotHistory&&window.showBotHistory();return}
  if(k==='seguir'){window.entFuera();hideHome();exitEmpty();const n=document.querySelector('[data-ln="go"]');if(n)n.click();else{const g=document.querySelector('#top .backg[data-live]');if(g)g.click();else click('playbtn')}return}
  if(A[k])A[k]()});
function showHome(){closeMenu();['drawer','odrawer'].forEach(id=>{const d=$(id);if(d&&!d.classList.contains('pinned'))d.classList.remove('open')});SAL=null;fillHome();B.classList.add('home-on');badges();guide()}
function hideHome(){if(!B.classList.contains('home-on'))return;B.classList.remove('home-on');badges();guide()}

// cerrar los paneles al hacer clic fuera (ya no hay pestañas a los lados en la computadora)
document.addEventListener('pointerdown',e=>{if(!desk())return;if(e.target.closest('#drawer,#odrawer,#rail,#mkmenu,#themes,#startc,#home,#stats,#logros,#aper,#ejer,#amigos,#cuentam'))return;
  ['drawer','odrawer'].forEach(id=>{const d=$(id);if(d&&d.classList.contains('open')&&(!d.classList.contains('pinned')||encima()))d.classList.remove('open')})});

railTitles();if(B.classList.contains('home-on'))fillHome();state();fixCoach();badges();
setTimeout(()=>{const lg=R.querySelector('.lg img');if(lg&&!lg.getAttribute('src'))lg.src=knight();railTitles()},500);
})();
