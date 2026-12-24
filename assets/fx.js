/* TRATAK · fx.js — tilt 3D, brillo especular, parallax y revelados.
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
    ['.plan-item',4],['.producto',8],['.evento-pasado-card',6],['.blog-card',6],['.stat',5],['.personaje-card',5],['.media-item',4],['.gk-tarjeta',5],
    ['.ex',7],['.tier',7],['.fondo-c',6],['.pil',6],['.cifra',6],['.tc',6],['.valores div',5],['.mapa-card',3],['.badges span',8],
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
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('fx-in'); io.unobserve(e.target); try{ d.dispatchEvent(new CustomEvent('fx-aparece')); }catch(_){} } }); },{threshold:.12,rootMargin:'0px 0px -6% 0px'}):null;
  function revelar(el,i){ if(reducir||!io||el.__rv) return; el.__rv=1; var r=el.getBoundingClientRect(); if(r.top<innerHeight*.92&&r.bottom>0) return; // ya visible: no se oculta
    el.classList.add('fx-reveal'); el.style.setProperty('--fx-d',Math.min(i%6,5)*.07+'s'); io.observe(el); }

  /* ---- cifras de impacto: cuentan hasta su valor al entrar en pantalla ---- */
  var ioN=('IntersectionObserver' in window)?new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; var el=e.target; ioN.unobserve(el);
    var fin=parseFloat(el.getAttribute('data-fin')), dec=parseInt(el.getAttribute('data-dec')||'0',10), t0=performance.now(), dur=1600;
    (function f(now){ var p=Math.min(1,(now-t0)/dur), v=1-Math.pow(1-p,3); el.textContent=(fin*v).toFixed(dec); if(p<1) raf(f); else el.textContent=fin.toFixed(dec); })(t0); }); },{threshold:.5}):null;
  function contar(){ if(reducir||!ioN) return; $$('.n-cifra[data-fin]').forEach(function(el){ if(el.__n) return; el.__n=1; el.textContent=(0).toFixed(parseInt(el.getAttribute('data-dec')||'0',10)); ioN.observe(el); }); }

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
      } }
    raf(scrollLoop);
  }

  /* ---- pieza hero LDM + trāṭaka (componente aparte, carga bajo demanda) ---- */
  var ldmCola=[], ldmCargando=false;
  function conLDM(fn){ if(window.TratakLDM) return fn(); ldmCola.push(fn); if(ldmCargando) return; ldmCargando=true;
    var sc=d.createElement('script'); sc.src='assets/fx-ldm.js?v=3'; sc.onload=function(){ ldmCola.splice(0).forEach(function(f){ f(); }); }; d.body.appendChild(sc); }

  /* ---- escaneo (el contenido de la landing se pinta tras un fetch) ---- */
  var t=0;
  function escanear(){
    TARJETAS.forEach(function(p){ $$(p[0]).forEach(function(el){ if(el.closest('details.pilar')&&el.tagName==='DETAILS') return; marcar(el,p[1]); }); });
    $$('.fx-card, .seccion-bloque, .seccion-bloque h2, .app h2, .app .tag, .seccion-bloque .eyebrow, .hy .cab, .hy .piloto, .hy .modos, .hy .ic-hero, .hy .ic-sec h3, .hy .ic-pasos li, .hy .ic-l, .hy .galeria, .hy .que > *').forEach(function(el,i){ revelar(el,i); });
    $$('.seccion-bloque img, .hero-image, .media-item img, .galeria img, .app img, .hy img, main img').forEach(function(im,i){   // cada imagen aparece difuminada
      if(im.closest('nav, #site-top, #shishi, .hk, .sh-box, .hero-fondo, .fx-reveal, .hk-burbuja, .lb, .ldm-pieza')) return;
      var r=im.getBoundingClientRect(); if(r.width<110&&im.naturalWidth<110) return; revelar(im,i); });
    parallax(); contar();
    var hh=$$('header.hero-fondo'); if(hh.length) conLDM(function(){ hh.forEach(function(h){ window.TratakLDM.montar(h); }); });
  }
  function programar(){ clearTimeout(t); t=setTimeout(escanear,120); }
  escanear(); raf(scrollLoop);
  if('MutationObserver' in window){ new MutationObserver(programar).observe(d.body,{childList:true,subtree:true}); }
  [800,2000,5000].forEach(function(ms){ setTimeout(escanear,ms); });
})();
