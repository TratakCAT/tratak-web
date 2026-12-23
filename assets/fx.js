/* TRATAK · fx.js — tilt 3D, brillo especular, parallax, revelados, pieza focal y cursor.
   Sin dependencias. Desactivado en páginas interactivas y con prefers-reduced-motion. */
(function(){
  'use strict';
  var NO=['armar-plan','ruleta','clase','vc','forma-amorfa'];            // páginas con drag/canvas: sin efectos
  var base=(location.pathname.split('/').pop()||'index').replace(/\.html$/,'');
  if(NO.indexOf(base)>-1||document.documentElement.getAttribute('data-fx')==='off') return;
  var reducir=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fino=window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches;
  var d=document, raf=window.requestAnimationFrame.bind(window);
  function $$(s,c){ return Array.prototype.slice.call((c||d).querySelectorAll(s)); }

  /* ---- grano ---- */
  if(!reducir&&!d.getElementById('fx-grain')){ var g=d.createElement('div'); g.id='fx-grain'; g.setAttribute('aria-hidden','true'); d.body.appendChild(g); }

  /* ---- tarjetas: selector => inclinación máxima en grados [AJUSTABLE] ---- */
  var TARJETAS=[
    ['.plan-item',6],['.producto',8],['.evento-pasado-card',6],['.blog-card',6],['.personaje-card',6],['.stat',7],['.media-item',4],['.gk-tarjeta',5],
    ['.ex',7],['.tc',6],['.valores div',5],['.mapa-card',3],['.badges span',8],
    ['.app .card',0]                                                    // tarjetas grandes: sin inclinación, solo luz y aparición
  ];
  var activos=[], corriendo=false;
  function marcar(el,max){
    if(el.__fx) return; el.__fx={max:max,cx:0,cy:0,tx:0,ty:0,on:false,r:null};
    el.classList.add('fx-card'); if(!max) el.classList.add('fx-big');
    var cs=getComputedStyle(el); if(cs.position==='static') el.style.position='relative';
    if(cs.boxShadow==='none'&&max) el.classList.add('fx-shadow');
    var s=d.createElement('i'); s.className='fx-spec'; s.setAttribute('aria-hidden','true'); el.appendChild(s);
    if(!fino||reducir) return;
    el.addEventListener('pointerenter',function(e){ if(e.pointerType==='touch') return; var o=el.__fx; o.r=el.getBoundingClientRect(); o.on=true; el.classList.add('fx-on'); el.style.transition='box-shadow .35s, opacity .6s'; if(activos.indexOf(el)<0) activos.push(el); arrancar(); });
    el.addEventListener('pointermove',function(e){ var o=el.__fx; if(!o.on) return; if(!o.r) o.r=el.getBoundingClientRect(); var nx=(e.clientX-o.r.left)/o.r.width, ny=(e.clientY-o.r.top)/o.r.height;
      o.ty=(nx-.5)*2*o.max; o.tx=-(ny-.5)*2*o.max; el.style.setProperty('--mx',(nx*100)+'%'); el.style.setProperty('--my',(ny*100)+'%'); });
    el.addEventListener('pointerleave',function(){ var o=el.__fx; o.on=false; o.tx=0; o.ty=0; el.classList.remove('fx-on'); });
  }
  function arrancar(){ if(!corriendo){ corriendo=true; raf(paso); } }
  function paso(){
    for(var i=activos.length-1;i>=0;i--){ var el=activos[i], o=el.__fx;
      o.cx+=(o.tx-o.cx)*.12; o.cy+=(o.ty-o.cy)*.12;                      // lerp suave
      if(!o.on&&Math.abs(o.cx)<.03&&Math.abs(o.cy)<.03){ el.style.transform=''; el.style.transition=''; o.cx=o.cy=0; activos.splice(i,1); continue; }
      el.style.transform='perspective(900px) rotateX('+o.cx.toFixed(2)+'deg) rotateY('+o.cy.toFixed(2)+'deg) scale('+(o.on?1.02:1)+')'; }
    if(activos.length) raf(paso); else corriendo=false;
  }

  /* ---- aparición al hacer scroll ---- */
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('fx-in'); io.unobserve(e.target); } }); },{threshold:.12,rootMargin:'0px 0px -6% 0px'}):null;
  function revelar(el,i){ if(reducir||!io||el.__rv) return; el.__rv=1; var r=el.getBoundingClientRect(); if(r.top<innerHeight*.92&&r.bottom>0) return; // ya visible: no se oculta
    el.classList.add('fx-reveal'); el.style.setProperty('--fx-d',Math.min(i%6,5)*.07+'s'); io.observe(el); }

  /* ---- parallax de fondos ---- */
  var pars=[];
  function parallax(){
    $$('.hero-fondo-media').forEach(function(el){ if(!el.__par){ el.__par=1; pars.push({el:el,k:.12,esc:1.14}); el.classList.add('fx-par'); } });
    $$('.bloque-media-el').forEach(function(el){ if(!el.__par){ el.__par=1; pars.push({el:el,k:.10,esc:1.16}); el.classList.add('fx-par'); } });
  }
  var py=-1;
  function scrollLoop(){
    var y=window.pageYOffset; if(y!==py){ py=y; if(!reducir){ var h=innerHeight;
      pars.forEach(function(p){ var r=p.el.parentNode.getBoundingClientRect(); if(r.bottom<-100||r.top>h+100) return; var c=(r.top+r.height/2-h/2); p.el.style.transform='translate3d(0,'+(-c*p.k).toFixed(1)+'px,0) scale('+p.esc+')'; });
      if(focal&&focalR){ var rr=focalR.getBoundingClientRect(); fy=(rr.top+rr.height/2-h/2)*-.06; } } }
    raf(scrollLoop);
  }

  /* ---- pieza focal 3D: gankyil procedural en SVG/CSS 3D ---- */
  var focal=null, focalR=null, fy=0, px=0, py2=0, fcx=0, fcy=0;
  function brazo(k,r0,r1,w0,w1,vueltas){
    var N=64,L=[],R=[],i;
    for(i=0;i<=N;i++){ var t=i/N, th=t*vueltas*Math.PI+ (k*2*Math.PI/3), r=r0+(r1-r0)*Math.pow(t,.85), w=(w0+(w1-w0)*t)/2;
      var x=Math.cos(th)*r, y=Math.sin(th)*r, nx=Math.cos(th), ny=Math.sin(th);
      L.push((x+nx*w).toFixed(1)+','+(y+ny*w).toFixed(1)); R.push((x-nx*w).toFixed(1)+','+(y-ny*w).toFixed(1)); }
    return 'M'+L.join(' L')+' L'+R.reverse().join(' L')+'Z';
  }
  function crearFocal(host){
    if(host.__focal) return; host.__focal=1;
    var col=['#c9a6ee','#8fc4ea','#7de772'], g='', a='', l='', i;
    for(i=0;i<3;i++){ a+='<path d="'+brazo(i,10,92,30,4,1.05)+'" fill="url(#fxg'+i+')"/>'; l+='<path d="'+brazo(i,14,88,7,1.5,1.05)+'" fill="rgba(255,255,255,.7)"/>';
      g+='<linearGradient id="fxg'+i+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+col[i]+'"/><stop offset="1" stop-color="'+col[(i+1)%3]+'" stop-opacity=".55"/></linearGradient>'; }
    var h=d.createElement('div'); h.className='fx-focal'; h.setAttribute('aria-hidden','true');
    h.innerHTML='<div class="escena">'+
      '<div class="capa c-fondo"><svg viewBox="-100 -100 200 200"><circle r="96" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/><circle r="78" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="1" stroke-dasharray="2 5"/><circle r="60" fill="rgba(255,255,255,.07)"/></svg></div>'+
      '<div class="capa c-brazos"><svg viewBox="-100 -100 200 200"><defs>'+g+'</defs>'+a+'</svg></div>'+
      '<div class="capa c-luz"><svg viewBox="-100 -100 200 200">'+l+'</svg></div>'+
      '<div class="capa c-nucleo"><svg viewBox="-100 -100 200 200"><defs><radialGradient id="fxn" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#d9f8d3"/><stop offset="1" stop-color="#5fc467"/></radialGradient></defs><circle r="17" fill="url(#fxn)"/><ellipse cx="-6" cy="-7" rx="6" ry="3.5" fill="rgba(255,255,255,.9)" transform="rotate(-30 -6 -7)"/></svg></div></div>';
    host.appendChild(h); focal=h.querySelector('.escena'); focalR=h;
    if(fino&&!reducir){ addEventListener('pointermove',function(e){ px=e.clientX/innerWidth-.5; py2=e.clientY/innerHeight-.5; },{passive:true}); }
    (function f(){ if(!reducir){ fcx+=((-py2*16)-fcx)*.06; fcy+=((px*22)-fcy)*.06; focal.style.transform='translate3d(0,'+fy.toFixed(1)+'px,0) rotateX('+fcx.toFixed(2)+'deg) rotateY('+fcy.toFixed(2)+'deg)'; } raf(f); })();
  }

  /* ---- cursor contextual ---- */
  function cursor(){
    if(!fino||reducir||d.getElementById('fx-cursor')) return;
    var c=d.createElement('div'); c.id='fx-cursor'; c.setAttribute('aria-hidden','true'); d.body.appendChild(c);
    var x=0,y=0,tx=0,ty=0;
    addEventListener('pointermove',function(e){ tx=e.clientX; ty=e.clientY; c.classList.add('on'); var s=e.target.closest&&e.target.closest('a,button,summary,.btn,[role=button],input,select,.fx-card'); c.classList.toggle('sobre',!!s&&!e.target.closest('input,select')); },{passive:true});
    addEventListener('pointerdown',function(){ c.classList.add('click'); }); addEventListener('pointerup',function(){ c.classList.remove('click'); });
    d.addEventListener('mouseleave',function(){ c.classList.remove('on'); });
    (function f(){ x+=(tx-x)*.2; y+=(ty-y)*.2; c.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)'; raf(f); })();
  }

  /* ---- escaneo (el contenido de la landing se pinta tras un fetch) ---- */
  var t=0;
  function escanear(){
    TARJETAS.forEach(function(p){ $$(p[0]).forEach(function(el){ if(el.closest('details.pilar')&&el.tagName==='DETAILS') return; marcar(el,p[1]); }); });
    $$('.fx-card, .seccion-bloque h2, .app h2, .app .tag, .seccion-bloque .eyebrow').forEach(function(el,i){ revelar(el,i); });
    parallax();
    $$('header.hero-fondo, [data-fx-focal]').forEach(crearFocal);
  }
  function programar(){ clearTimeout(t); t=setTimeout(escanear,120); }
  escanear(); cursor(); raf(scrollLoop);
  if('MutationObserver' in window){ new MutationObserver(programar).observe(d.body,{childList:true,subtree:true}); }
  [800,2000,5000].forEach(function(ms){ setTimeout(escanear,ms); });
})();
