/* ==========================================================================
   TRATAK · pieza hero "LDM + Trāṭaka"
   Una vasija de arcilla se imprime capa por capa (LDM: Liquid Deposition Modeling);
   al terminar aparece una llama quieta con un halo que respira: el punto de
   fijación del trāṭaka. Canvas 2D con proyección 3D propia (sin librerías).
   - Cursor: mueve la luz (brillo especular) y la cámara.
   - Scroll: gira la vasija.
   - prefers-reduced-motion: un solo cuadro estático (vasija completa + llama).
   - Se pausa fuera de pantalla y con la pestaña oculta. Sin canvas: no hace nada.
   API: TratakLDM.montar(elementoContenedor)
   ========================================================================== */
(function(){
  'use strict';
  var TAU=Math.PI*2;

  /* ---- [AJUSTABLE] ---- */
  var CFG={
    capas:58,            // número de capas de la vasija
    segmentos:46,        // resolución de cada anillo
    tImprime:15,         // s imprimiendo
    tLlama:8,            // s con la llama (trāṭaka)
    tFade:3,             // s de desvanecido antes de reiniciar
    respiracion:6,       // s por ciclo (3 inhala + 3 exhala)
    arcilla:[181,98,58], // color base de la arcilla
    fps:60
  };
  var TOTAL=CFG.tImprime+CFG.tLlama+CFG.tFade;

  /* ---- geometría: perfil de la vasija (t=0 base ... 1 boca) y rugosidad ---- */
  function radio(t,th){
    var panza=Math.sin(Math.PI*Math.pow(t,.8));
    var r=.17+.2*panza*(1-.25*t)-.05*t*t*t;
    r+=.012*Math.sin(t*CFG.capas*.55);                    // ondulación entre capas
    r+=.022*Math.cos(5*th+t*7);                           // lóbulos en espiral (textura de cuerda)
    return r;
  }
  function perfilDeriv(t){ var a=radio(t+.01,0),b=radio(t-.01,0); return (a-b)/.02; }

  function montar(host){
    if(!host||host.__ldm) return; host.__ldm=1;
    var cv=document.createElement('canvas'); if(!cv.getContext) return;
    var ctx=cv.getContext('2d'); if(!ctx) return;
    cv.setAttribute('aria-hidden','true'); cv.style.cssText='width:100%;height:100%;display:block';
    var caja=document.createElement('div'); caja.className='ldm-pieza'; caja.setAttribute('aria-hidden','true'); caja.appendChild(cv); host.appendChild(caja);

    var reducir=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fino=window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches;
    var W=0,H=0,dpr=1;
    function medir(){ var r=caja.getBoundingClientRect(); dpr=Math.min(2,window.devicePixelRatio||1); W=Math.max(2,Math.round(r.width)); H=Math.max(2,Math.round(r.height)); cv.width=W*dpr; cv.height=H*dpr; }
    medir(); window.addEventListener('resize',medir);

    /* estado de cámara / luz */
    var px=0,py=0,lx=-.5,ly=.6, yaw=0.6, pitch=.42, desde=performance.now(), visible=true, ultimo=0, salto=0, fijo=null;
    if(fino&&!reducir) window.addEventListener('pointermove',function(e){ px=e.clientX/innerWidth-.5; py=e.clientY/innerHeight-.5; },{passive:true});
    if('IntersectionObserver' in window) new IntersectionObserver(function(es){ visible=es[0].isIntersecting; },{threshold:0}).observe(caja);

    function proy(x,y,z,cy,cp,S){                          // yaw → pitch → perspectiva
      var cyw=Math.cos(cy),syw=Math.sin(cy),x1=x*cyw+z*syw,z1=-x*syw+z*cyw;
      var cpt=Math.cos(cp),spt=Math.sin(cp),y2=y*cpt-z1*spt,z2=z1*cpt+y*spt, k=S/(3.4-z2);
      return {X:W/2+x1*k, Y:H*.66-y2*k, k:k, z:z2, x1:x1, z1:z1};
    }

    function cuadro(seg){
      var ciclo=seg%TOTAL, imp=Math.min(1,ciclo/CFG.tImprime);
      var enLlama=ciclo>CFG.tImprime, tl=ciclo-CFG.tImprime;
      var fundido=ciclo>CFG.tImprime+CFG.tLlama? 1-(ciclo-CFG.tImprime-CFG.tLlama)/CFG.tFade : 1;
      var aparece=Math.min(1,ciclo/.8);
      var llamaA=enLlama? Math.min(1,tl/2)*Math.max(0,Math.min(1,fundido*1.6)) : 0;
      var calma=enLlama? Math.min(1,tl/2.5):0;               // durante la llama la cámara se aquieta (fijación)

      /* cámara */
      var dt=Math.min(.05,(seg-(cuadro.t||seg))); cuadro.t=seg;
      yaw+=dt*(.38*(1-calma)+.04*calma);
      var scroll=(window.pageYOffset||0)*.004;
      var objPitch=(.42-.3*calma)+(-py*.35)*(1-calma*.7);
      pitch+=(objPitch-pitch)*.06;
      var cy=yaw+scroll+px*.9*(1-calma*.8), cp=pitch;
      lx+=((px*1.6-.2)-lx)*.08; ly+=((-py*1.6+.5)-ly)*.08;
      var Lm=Math.sqrt(lx*lx+ly*ly+.8*.8), Lx=lx/Lm, Ly=ly/Lm, Lz=.8/Lm;
      var Hx=Lx, Hy=Ly, Hz=Lz+1, Hm=Math.sqrt(Hx*Hx+Hy*Hy+Hz*Hz); Hx/=Hm; Hy/=Hm; Hz/=Hm;

      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
      var S=Math.min(W,H)*1.45, N=CFG.capas, M=CFG.segmentos, hCapa=1/N;
      var yBase=-.5;

      /* halo suave detrás de todo */
      var halo=ctx.createRadialGradient(W/2,H*.52,0,W/2,H*.52,W*.5); halo.addColorStop(0,'rgba(201,166,238,'+(.32*aparece*fundido)+')'); halo.addColorStop(1,'rgba(201,166,238,0)');
      ctx.fillStyle=halo; ctx.fillRect(0,0,W,H);
      ctx.globalAlpha=aparece*(ciclo>CFG.tImprime+CFG.tLlama? Math.max(0,fundido):1);

      /* plataforma de impresión */
      var P=[],i; for(i=0;i<=60;i++){ var a=i/60*TAU; P.push(proy(Math.cos(a)*.62,yBase-hCapa,Math.sin(a)*.62,cy,cp,S)); }
      ctx.beginPath(); for(i=0;i<P.length;i++){ if(i)ctx.lineTo(P[i].X,P[i].Y); else ctx.moveTo(P[i].X,P[i].Y); }
      ctx.closePath(); ctx.fillStyle='rgba(40,26,70,.38)'; ctx.fill(); ctx.strokeStyle='rgba(255,255,255,.45)'; ctx.lineWidth=1.2; ctx.stroke();
      var Q=[]; for(i=0;i<=60;i++){ var b=i/60*TAU; Q.push(proy(Math.cos(b)*.5,yBase-hCapa,Math.sin(b)*.5,cy,cp,S)); }
      ctx.beginPath(); for(i=0;i<Q.length;i++){ if(i)ctx.lineTo(Q[i].X,Q[i].Y); else ctx.moveTo(Q[i].X,Q[i].Y); }
      ctx.setLineDash([2,6]); ctx.strokeStyle='rgba(255,255,255,.28)'; ctx.stroke(); ctx.setLineDash([]);

      /* capas (de abajo hacia arriba) */
      var capaAct=imp*N, nCompletas=Math.floor(capaAct), frac=capaAct-nCompletas, base=CFG.arcilla, punta=null;
      var total=imp>=1? N : nCompletas+1;
      ctx.lineCap='round'; ctx.lineJoin='round';
      for(var k=0;k<total&&k<N;k++){
        var t=(k+.5)/N, yy=yBase+k*hCapa+hCapa*.5, segMax=(k<nCompletas||imp>=1)? M : Math.max(1,Math.floor(frac*M));
        var prev=null, lw;
        for(var s=0;s<=segMax;s++){
          var th=s/M*TAU+k*.11, r=radio(t,th), p=proy(Math.cos(th)*r,yy,Math.sin(th)*r,cy,cp,S);
          if(prev){
            /* normal en el espacio de cámara */
            var nrx=Math.cos(th), nrz=Math.sin(th), pd=-perfilDeriv(t)*.9;
            var cyw=Math.cos(cy),syw=Math.sin(cy), nx1=nrx*cyw+nrz*syw, nz1=-nrx*syw+nrz*cyw, ny1=pd;
            var cpt=Math.cos(cp),spt=Math.sin(cp), ny2=ny1*cpt-nz1*spt, nz2=nz1*cpt+ny1*spt;
            var nm=Math.sqrt(nx1*nx1+ny2*ny2+nz2*nz2)||1; nx1/=nm; ny2/=nm; nz2/=nm;
            var interior=nz2<0; if(interior&&k<total-15) { prev=p; if(s===segMax) punta={p:p,k:k}; continue; } if(interior){ nx1=-nx1; ny2=-ny2; nz2=-nz2; }
            var dif=Math.max(0,nx1*Lx+ny2*Ly+nz2*Lz), esp=Math.pow(Math.max(0,nx1*Hx+ny2*Hy+nz2*Hz),26);
            var tex=1+.07*Math.sin(th*5+k*.6), amb=interior?.16:.3, lum=(amb+(interior?.45:.85)*dif)*tex;
            var cR=Math.min(255,base[0]*lum+esp*(interior?0:120)), cG=Math.min(255,base[1]*lum+esp*(interior?0:110)), cB=Math.min(255,base[2]*lum+esp*(interior?0:100));
            ctx.strokeStyle='rgb('+(cR|0)+','+(cG|0)+','+(cB|0)+')';
            lw=hCapa*S/(3.4-p.z)*1.55*Math.cos(cp*.6)+1.2; ctx.lineWidth=lw;
            ctx.beginPath(); ctx.moveTo(prev.X,prev.Y); ctx.lineTo(p.X,p.Y); ctx.stroke();
          }
          prev=p; if(s===segMax) punta={p:p,k:k};
        }
      }

      /* boquilla (se retira al terminar) */
      var alt=Math.max(0,Math.min(1,(ciclo-CFG.tImprime)/1.6));
      if(punta&&alt<1){
        var np=punta.p, sube=alt*70, bx=np.X, by=np.Y-sube, g=ctx.createLinearGradient(bx-8,0,bx+8,0);
        g.addColorStop(0,'#5d5a66'); g.addColorStop(.45,'#f2f0f7'); g.addColorStop(1,'#4b4856');
        ctx.globalAlpha*=1-alt;
        ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(bx,by-12); ctx.lineTo(bx,by-H); ctx.stroke();   // brazo
        ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(bx-9,by-30); ctx.lineTo(bx+9,by-30); ctx.lineTo(bx+9,by-12); ctx.lineTo(bx+2.5,by-1); ctx.lineTo(bx-2.5,by-1); ctx.lineTo(bx-9,by-12); ctx.closePath(); ctx.fill();
        var gl=ctx.createRadialGradient(bx,np.Y,0,bx,np.Y,16); gl.addColorStop(0,'rgba(255,214,170,.95)'); gl.addColorStop(1,'rgba(255,214,170,0)'); ctx.fillStyle=gl; ctx.fillRect(bx-18,np.Y-18,36,36);
        ctx.globalAlpha/= (1-alt)||1;
      }

      /* llama quieta + halo que respira (trāṭaka) */
      if(llamaA>0){
        var boca=proy(0,yBase+N*hCapa+.2,0,cy,cp,S), respira=.5-.5*Math.cos(seg/CFG.respiracion*TAU), sw=Math.sin(seg*1.3)*1.6;
        ctx.globalAlpha=llamaA;
        for(var c=0;c<3;c++){ var f=((respira+c/3)%1), rr=(28+f*92)*boca.k/(S/3.4)*1.0; ctx.beginPath(); ctx.arc(boca.X,boca.Y-6,rr,0,TAU); ctx.strokeStyle='rgba(255,255,255,'+(.42*(1-f)).toFixed(3)+')'; ctx.lineWidth=1.4; ctx.stroke(); }
        var rg=86+respira*26, gl2=ctx.createRadialGradient(boca.X,boca.Y-6,0,boca.X,boca.Y-6,rg); gl2.addColorStop(0,'rgba(255,205,110,.65)'); gl2.addColorStop(.4,'rgba(255,160,70,.22)'); gl2.addColorStop(1,'rgba(255,140,60,0)');
        ctx.fillStyle=gl2; ctx.fillRect(boca.X-rg,boca.Y-6-rg,rg*2,rg*2);
        var fh=48+respira*5, fw=17, fx=boca.X, fy=boca.Y;
        var fg=ctx.createLinearGradient(0,fy-fh,0,fy+6); fg.addColorStop(0,'rgba(255,224,120,0)'); fg.addColorStop(.25,'rgba(255,196,80,.95)'); fg.addColorStop(.7,'rgba(255,130,40,.95)'); fg.addColorStop(1,'rgba(120,60,20,.7)');
        ctx.beginPath(); ctx.moveTo(fx+sw,fy-fh); ctx.bezierCurveTo(fx+fw*1.1,fy-fh*.45,fx+fw,fy-4,fx,fy+4); ctx.bezierCurveTo(fx-fw,fy-4,fx-fw*1.1,fy-fh*.45,fx+sw,fy-fh); ctx.fillStyle=fg; ctx.fill();
        var cg=ctx.createRadialGradient(fx,fy-8,0,fx,fy-8,16); cg.addColorStop(0,'rgba(255,255,255,.98)'); cg.addColorStop(1,'rgba(255,240,190,0)'); ctx.fillStyle=cg; ctx.beginPath(); ctx.ellipse(fx,fy-10,6,15,0,0,TAU); ctx.fill();
      }
      ctx.globalAlpha=1;
    }

    function bucle(now){
      requestAnimationFrame(bucle);
      if(!visible||document.hidden) return;
      if(now-ultimo<1000/CFG.fps-1) return; ultimo=now;
      cuadro(fijo!==null? fijo : (now-desde)/1000+salto);
    }
    host.__ldm={ seek:function(s){ fijo=s; cuadro(s); } };   // seek: fija un instante (útil para pruebas)
    if(reducir){ cuadro(CFG.tImprime+3.2); return; }          // cuadro estático: vasija completa + llama
    requestAnimationFrame(bucle);
  }
  window.TratakLDM={ montar:montar, config:CFG };
})();
