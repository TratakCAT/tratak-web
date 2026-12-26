/* Shishi, guardián del CAT — mascota viva, guía sin costo, bordes de tinta */
(function (global) {
  'use strict';
  var BOX = { w: 700, h: 570 };
  var NUBES=['M74.7 54.9 L71.2 61.5 L66.2 66.9 L60.2 70.9 L53.4 73.3 L46.4 73.8 L39.6 72.6 L33.4 69.8 L28.1 65.6 L24.2 60.3 L21.8 54.3 L20.9 47.9 L21.7 41.7 L23.9 36.0 L27.4 31.1 L32.0 27.3 L37.2 24.8 L42.9 23.7 L48.5 24.1 L53.7 25.8 L58.2 28.7 L61.8 32.5 L64.3 37.1 L65.5 42.0 L65.4 46.9 L64.2 51.6 L61.8 55.7 L58.6 59.0 L54.7 61.4 L50.5 62.6 L46.2 62.8 L42.2 61.9 L38.5 60.1 L35.6 57.4 L33.4 54.2 L32.2 50.7 L31.9 47.1 L32.5 43.6 L33.9 40.5 L36.0 38.0 L38.6 36.1 L41.4 34.9 L44.4 34.6 L47.2 35.0 L49.8 36.1 L51.9 37.7 L53.4 39.7 L54.4 41.9 L54.7 44.2 L54.4 46.4 L53.6 48.4 L52.4 50.0 L50.9 51.1 L49.3 51.8 L47.6 52.0 L46.1 51.8 L44.7 51.2 L43.7 50.3 L43.0 49.3 L42.6 48.2 L42.6 47.2 M76.0 40.0 L79.8 42.3 L83.7 44.5 L87.5 46.5 L91.3 48.2 L95.2 49.7 L99.0 50.9 L102.8 51.7 L106.7 52.2 L110.5 52.3 L114.3 52.1 L118.2 51.5 L122.0 50.6 L125.8 49.5 L129.7 48.1 L133.5 46.6 L137.3 44.9 L141.2 43.1 L145.0 41.3 L148.8 39.6 L152.7 37.9 L156.5 36.3 L160.3 34.9 L164.2 33.7 L168.0 32.7 L171.8 31.9 L175.7 31.4 L179.5 31.2 L183.3 31.2 L187.2 31.5 L191.0 32.0 M121.2 80.0 L125.3 77.1 L128.6 73.4 L130.9 69.2 L132.2 64.5 L132.4 59.8 L131.5 55.2 L129.6 51.0 L126.8 47.5 L123.4 44.7 L119.5 42.8 L115.3 41.8 L111.1 41.9 L107.0 42.9 L103.4 44.8 L100.4 47.4 L98.1 50.5 L96.6 54.1 L96.0 57.8 L96.2 61.5 L97.3 65.0 L99.1 68.0 L101.5 70.5 L104.3 72.4 L107.5 73.5 L110.7 73.9 L113.8 73.5 L116.8 72.4 L119.3 70.7 L121.3 68.6 L122.7 66.0 L123.5 63.3 L123.7 60.6 L123.2 58.0 L122.1 55.6 L120.6 53.6 L118.7 52.1 L116.6 51.0 L114.3 50.5 L112.1 50.6 L110.0 51.1 L108.2 52.1 L106.7 53.4 L105.6 55.0 L104.9 56.8 L104.7 58.5 L104.8 60.2 L105.4 61.8 L106.3 63.1 L107.4 64.1 L108.6 64.8 L109.9 65.1 L111.2 65.2 L112.4 64.9 L113.4 64.4 L114.2 63.7 L114.7 62.8 L115.0 62.0 L115.1 61.1 L114.9 60.3 L114.6 59.7 M14.0 78.0 L19.0 76.7 L24.0 75.4 L29.0 74.3 L34.0 73.3 L39.0 72.5 L44.0 71.8 L49.0 71.3 L54.0 71.0 L59.0 71.0 L64.0 71.1 L69.0 71.4 L74.0 71.9 L79.0 72.6 L84.0 73.4 L89.0 74.2 L94.0 75.2 L99.0 76.2 L104.0 77.2 L109.0 78.3 L114.0 79.2 L119.0 80.1 L124.0 80.9 L129.0 81.6 L134.0 82.2 L139.0 82.6 L144.0 82.9 L149.0 83.0 L154.0 83.0 L159.0 82.9 L164.0 82.6','M26.0 61.9 L32.2 64.4 L38.8 65.2 L45.3 64.3 L51.2 61.7 L56.2 57.8 L60.0 52.8 L62.2 47.1 L62.9 41.1 L62.1 35.2 L59.7 29.8 L56.1 25.3 L51.6 22.0 L46.4 20.0 L41.0 19.4 L35.7 20.2 L30.9 22.3 L26.9 25.6 L23.9 29.7 L22.1 34.3 L21.6 39.1 L22.4 43.8 L24.4 48.1 L27.3 51.6 L30.9 54.2 L35.0 55.7 L39.2 56.1 L43.3 55.3 L47.0 53.6 L50.1 51.1 L52.3 47.9 L53.5 44.3 L53.8 40.7 L53.1 37.1 L51.6 34.0 L49.4 31.5 L46.6 29.7 L43.6 28.7 L40.5 28.5 L37.6 29.1 L35.1 30.4 L33.0 32.3 L31.6 34.6 L30.9 37.1 L30.8 39.6 L31.4 41.9 L32.5 43.9 L34.0 45.4 L35.8 46.5 L37.8 47.0 L39.7 46.9 L41.4 46.4 L42.8 45.5 L43.9 44.3 L44.6 42.9 L44.8 41.5 L44.6 40.2 L44.2 39.1 L43.5 38.2 L42.6 37.6 L41.7 37.4 M66.0 36.0 L69.3 34.0 L72.7 32.2 L76.0 30.5 L79.3 28.9 L82.7 27.7 L86.0 26.7 L89.3 26.0 L92.7 25.6 L96.0 25.5 L99.3 25.7 L102.7 26.1 L106.0 26.9 L109.3 27.9 L112.7 29.0 L116.0 30.4 L119.3 31.8 L122.7 33.3 L126.0 34.9 L129.3 36.4 L132.7 37.8 L136.0 39.2 L139.3 40.4 L142.7 41.4 L146.0 42.3 L149.3 42.9 L152.7 43.3 L156.0 43.5 L159.3 43.5 L162.7 43.3 L166.0 42.8 M119.6 60.0 L117.9 64.2 L115.3 67.9 L112.0 70.9 L108.2 73.0 L104.0 74.1 L99.8 74.2 L95.7 73.4 L92.0 71.7 L88.8 69.2 L86.3 66.2 L84.6 62.6 L83.8 58.9 L83.8 55.1 L84.7 51.6 L86.4 48.3 L88.7 45.6 L91.6 43.6 L94.7 42.3 L98.1 41.7 L101.3 41.9 L104.4 42.9 L107.2 44.5 L109.4 46.6 L111.0 49.2 L112.0 52.0 L112.3 54.8 L112.0 57.7 L111.0 60.2 L109.5 62.5 L107.6 64.3 L105.3 65.5 L103.0 66.2 L100.5 66.3 L98.2 65.9 L96.1 64.9 L94.4 63.6 L93.0 61.9 L92.1 60.0 L91.7 58.0 L91.7 56.1 L92.2 54.3 L93.1 52.7 L94.3 51.3 L95.7 50.4 L97.2 49.8 L98.7 49.6 L100.2 49.8 L101.5 50.3 L102.7 51.0 L103.5 52.0 L104.1 53.1 L104.4 54.2 L104.4 55.3 L104.1 56.3 L103.7 57.2 L103.1 57.8 L102.4 58.3 L101.6 58.5 L100.9 58.5 L100.3 58.4 M10.0 74.0 L14.0 75.3 L18.0 76.6 L22.0 77.7 L26.0 78.7 L30.0 79.5 L34.0 80.2 L38.0 80.7 L42.0 81.0 L46.0 81.0 L50.0 80.9 L54.0 80.6 L58.0 80.1 L62.0 79.4 L66.0 78.6 L70.0 77.8 L74.0 76.8 L78.0 75.8 L82.0 74.8 L86.0 73.7 L90.0 72.8 L94.0 71.9 L98.0 71.1 L102.0 70.4 L106.0 69.8 L110.0 69.4 L114.0 69.1 L118.0 69.0 L122.0 69.0 L126.0 69.1 L130.0 69.4'];
  var KEY = 'tratak-shishi';
  var cfg = {}, el = null, bordes = null, bubbleTimer = null, ultimaFrase = 0, montado = false;
  var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function R() { return global.TratakRender; }
  function visible() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }
  function setVisible(v) {
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {}
    document.documentElement.classList.toggle('sh-oculto', !v);
    if (!v) cerrarPanel();
    return v;
  }
  function toggle() { return setVisible(!visible()); }

  // ---------- frases por sección ----------
  var FRASES = {
    pilares: ['Tres pilares, un solo giro.', 'Materia, técnica y contemplación.'],
    lista_precios: ['Aquí empieza el camino. Mira la espiral que sostengo.', 'Cada espiral es un tópico. Tócalas.'],
    galeria: ['Todo esto salió de las manos.', 'Mira con calma…'],
    productos: ['Materia que se vuelve objeto.'],
    eventos_pasados: ['Estos talleres pueden volver a vivirse.'],
    evento_proximo: ['¡Hay un evento pronto!'],
    media: ['Mira con atención…'],
    blog: ['Historias para leer despacio.'],
    personajes: ['Gente que inspira el camino.'],
    destacado: ['Este es el taller donde todo se prueba.'],
    carrusel: ['Un vistazo a lo que hacemos.'],
    estadisticas: ['Los números también cuentan una historia.'],
    texto_destacado: ['Respira un momento.'],
    contacto: ['¿Hablamos? Aquí estoy.'],
    _: ['Respira. Mira.', 'Sigo aquí, cuidando el sitio.']
  };

  // ---------- construcción ----------
  function construir() {
    var gk = R() && R().gankyilSVG ? R().gankyilSVG({ id: 'shgk' }) : '';
    var lado = cfg.lado === 'derecha' ? ' lado-der' : '';
    var d = document.createElement('div');
    d.id = 'shishi'; d.className = 'shishi' + lado;
    d.innerHTML =
      '<span class="sh-box">' +
        '<span class="sh-bola">' + gk + '</span>' +
        '<img class="sh-cuerpo" alt="" src="images/shishi/shishi-cuerpo.webp" draggable="false">' +
        '<img class="sh-cola" alt="" src="images/shishi/shishi-cola.webp" draggable="false">' +
        '<svg class="sh-front" viewBox="0 0 ' + BOX.w + ' ' + BOX.h + '" aria-hidden="true">' +
          '<g class="sh-pup" data-ojo="0"><ellipse class="sh-pupila" cx="241.4" cy="124.1" rx="5.8" ry="6"/><circle class="sh-brillo" cx="239.2" cy="121.8" r="1.7"/></g>' +
          '<g class="sh-pup" data-ojo="1"><ellipse class="sh-pupila" cx="300.1" cy="125.4" rx="5.8" ry="6"/><circle class="sh-brillo" cx="297.9" cy="123.1" r="1.7"/></g>' +
        '</svg>' +
        '<button type="button" class="sh-hot" aria-label="Hablar con Shishi, guardián del sitio" aria-expanded="false"></button>' +
      '</span>' +
      '<span class="sh-zzz" aria-hidden="true">z z z</span>' +
      '<div class="sh-bubble" role="status" aria-live="polite"></div>';
    document.body.appendChild(d);
    (function () { var umbral = 140; function ve() { d.classList.toggle('sh-oculto', (window.scrollY || 0) < umbral); } if ((window.scrollY || 0) < umbral) d.classList.add('sh-oculto'); window.addEventListener('scroll', ve, { passive: true }); })();
    el = d;

    var p = document.createElement('section');
    p.className = 'sh-panel'; p.hidden = true; p.setAttribute('aria-label', 'Guía de Shishi');
    p.innerHTML =
      '<header><span class="sh-avatar">' + (R() ? R().gankyilSVG({ id: 'shav' }) : '') + '</span><div><strong>Shishi</strong><small>guardián del CAT</small></div><button type="button" class="sh-cerrar" aria-label="Cerrar">✕</button></header>' +
      '<div class="sh-msgs"></div><div class="sh-chips"></div>' +
      '<form class="sh-form" autocomplete="off"><input type="text" name="q" placeholder="Pregúntame: precios, clases, cómo llegar…" aria-label="Pregúntale a Shishi"><button type="submit" aria-label="Enviar">➤</button></form>';
    document.body.appendChild(p);
  }

  // ---------- vida: mirada, parpadeo, sueño ----------
  function vida() {
    var hot = el.querySelector('.sh-hot');
    var front = el.querySelector('.sh-front');
    var ojos = el.querySelectorAll('.sh-pup');
    var ult = 0;
    document.addEventListener('pointermove', function (e) {
      var now = Date.now(); if (now - ult < 40) return; ult = now;
      if (!visible()) return;
      var r = front.getBoundingClientRect(); if (!r.width) return;
      var sc = r.width / BOX.w;
      var cx = [241.4, 300.1], cy = [124.1, 125.4];
      for (var i = 0; i < 2; i++) {
        var ex = r.left + cx[i] * sc, ey = r.top + cy[i] * sc;
        var vx = e.clientX - ex, vy = e.clientY - ey, dist = Math.sqrt(vx * vx + vy * vy) || 1;
        var k = Math.min(1, dist / 220) * 3.4;
        ojos[i].style.transform = 'translate(' + (vx / dist * k).toFixed(2) + 'px,' + (vy / dist * k).toFixed(2) + 'px)';
      }
      if (cfg.gotas !== false && !reduce && global.matchMedia('(pointer:fine)').matches) gota(e.clientX, e.clientY, now);
    }, { passive: true });

    function parpadeo() {
      if (!reduce) { el.classList.add('parpadea'); setTimeout(function () { el.classList.remove('parpadea'); }, 150); }
      setTimeout(parpadeo, 2600 + Math.random() * 3800);
    }
    setTimeout(parpadeo, 2200);

    hot.addEventListener('mouseenter', function () { el.classList.add('contento'); despertar(); });
    hot.addEventListener('mouseleave', function () { el.classList.remove('contento'); });
    hot.addEventListener('click', function () { var abierto = !panel().hidden; abierto ? cerrarPanel() : abrirPanel(); });

    // modo noche: duerme (se despierta al tocarlo)
    var despierto = 0;
    function actualizarSueno() {
      var noche = document.body.classList.contains('modo-noche');
      el.classList.toggle('dormido', noche && Date.now() > despierto);
    }
    function despertar() { despierto = Date.now() + 9000; actualizarSueno(); setTimeout(actualizarSueno, 9100); }
    new MutationObserver(function () { actualizarSueno(); if (document.body.classList.contains('modo-noche')) decir('Zzz… buenas noches.'); else decir('¡Buen día!'); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    actualizarSueno();
  }

  var gotaN = 0, gotaT = 0;
  function gota(x, y, now) {
    if (now - gotaT < 90 || gotaN > 14) return; gotaT = now;
    var g = document.createElement('i'); g.className = 'sh-gota'; g.style.left = x + 'px'; g.style.top = y + 'px';
    document.body.appendChild(g); gotaN++;
    setTimeout(function () { g.remove(); gotaN--; }, 1350);
  }

  // ---------- burbujas ----------
  function decir(txt, ms) {
    if (!el || !visible()) return;
    var b = el.querySelector('.sh-bubble');
    b.textContent = txt; b.classList.add('on');
    ultimaFrase = Date.now();
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { b.classList.remove('on'); }, ms || 4600);
  }

  function observarSecciones() {
    if (!('IntersectionObserver' in global)) return;
    var vistas = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var sec = en.target, key = sec.id || sec.className;
        if (vistas[key] || Date.now() - ultimaFrase < 9000) return;
        if (document.body.classList.contains('menu-abierto') || !panel().hidden) return;
        vistas[key] = true;
        var tipo = sec.getAttribute('data-tipo') || (sec.id === 'contacto' ? 'contacto' : '_');
        var lista = FRASES[tipo] || FRASES._;
        decir(lista[Math.floor(Math.random() * lista.length)]);
      });
    }, { threshold: 0.5 });
    document.querySelectorAll('section.seccion-bloque, section#contacto, section.agenda, section.mapa, section.explora').forEach(function (s) { io.observe(s); });
  }

  // ---------- panel / guía ----------
  function panel() { return document.querySelector('.sh-panel'); }
  function msgs() { return document.querySelector('.sh-msgs'); }
  function agrega(quien, html) {
    var m = document.createElement('div'); m.className = 'sh-m ' + quien; m.innerHTML = html;
    msgs().appendChild(m); msgs().scrollTop = msgs().scrollHeight; return m;
  }
  function chips(lista) {
    var c = document.querySelector('.sh-chips'); c.innerHTML = '';
    lista.forEach(function (it) {
      var n = document.createElement(it.href ? 'a' : 'button');
      n.className = 'sh-chip'; n.textContent = it.t;
      if (it.href) { n.href = it.href; if (/^https?:/.test(it.href)) { n.target = '_blank'; n.rel = 'noopener'; } }
      else n.addEventListener('click', function () { agrega('yo', esc(it.t)); responder(it.fn); });
      c.appendChild(n);
    });
  }
  function responder(fn) { setTimeout(fn, 380); }
  function abrirPanel() {
    var p = panel(); p.hidden = false;
    el.querySelector('.sh-hot').setAttribute('aria-expanded', 'true');
    if (!msgs().childElementCount) inicio();
    el.querySelector('.sh-bubble').classList.remove('on');
  }
  function cerrarPanel() {
    var p = panel(); if (!p) return; p.hidden = true;
    if (el) el.querySelector('.sh-hot').setAttribute('aria-expanded', 'false');
  }

  function inicioChips() {
    var hayPlan = R() && R().buscarAncla && R().buscarAncla('plan');
    chips([
      { t: 'Experiencias desde $450', fn: function () { contesta(saber('experiencias')); } },
      { t: 'Plan de estudios', fn: function () { contesta(saber('plan')); } },
      { t: '¿Cuánto cuesta?', fn: function () { contesta(saber('precio')); } },
      { t: 'Colaborar', fn: function () { contesta(saber('colaborar')); } },
      { t: 'Voluntariado', fn: function () { contesta(saber('voluntariado')); } },
      { t: '¿Qué es el gankyil?', fn: accionGankyil },
      { t: 'Hablar por WhatsApp', fn: accionContacto }
    ]);
  }
  function inicio() {
    agrega('sh', esc(cfg.saludo || 'Soy Shishi, guardián del CAT. Cuido este sitio y te acompaño en el recorrido. ¿Qué te gustaría ver?'));
    inicioChips();
  }
  function otraCosa(extra) { agrega('sh', extra || '¿Algo más?'); inicioChips(); }

  function waHref() { var a = document.getElementById('whatsapp-flotante'); return a ? a.href : 'https://wa.me/'; }

  function accionPlan() {
    var plan = R() && R().buscarAncla('plan');
    if (!plan) { agrega('sh', 'El plan de estudios está en la página principal.'); chips([{ t: 'Ir al plan →', href: 'index.html#plan' }]); return; }
    cerrarPanel(); R().irA(plan);
    var items = plan.querySelectorAll('.plan-item');
    agrega('sh', 'Te llevo al plan. Hay ' + items.length + ' opciones; toca una espiral para ver qué tópico incluye cada una.');
    var lista = [];
    items.forEach(function (it, i) { if (i < 4) { var h = it.querySelector('h3'); if (h) lista.push({ t: h.textContent.slice(0, 34) + (h.textContent.length > 34 ? '…' : ''), fn: function () { cerrarPanel(); R().irA(it); agrega('sh', 'Aquí está. ¿Te mando por WhatsApp para platicar?'); chips([{ t: 'Escribir por WhatsApp', href: waHref() }, { t: 'Volver al inicio de la guía', fn: function () { otraCosa(); } }]); } }); } });
    lista.push({ t: '¿Qué es el gankyil?', fn: accionGankyil });
    chips(lista);
    setTimeout(abrirPanelSilencioso, 900);
  }
  function abrirPanelSilencioso() { var p = panel(); if (p) p.hidden = false; }
  function accionEvento() {
    var s = document.querySelector('[data-tipo="evento_proximo"]');
    var t = s && s.querySelector('h2') ? s.querySelector('h2').textContent : '';
    agrega('sh', t ? 'Próximo: <strong>' + esc(t) + '</strong>. Ahí están la fecha, la sede y cómo reservar.' : 'Los eventos y talleres están en su propia página, con fecha, sede y cómo reservar.');
    chips([{ t: 'Ver eventos →', href: 'landing.html' }, { t: 'Volver', fn: function () { otraCosa(); } }]);
  }
  function accionGankyil() {
    if (R() && R().abrirGankyil && R().abrirGankyil()) {
      cerrarPanel();
      agrega('sh', 'Te lo muestro: toca cada espiral y mira qué tópico del plan se ilumina. Abajo hay dos lecturas, la STEAM y la Dzogchen.');
      setTimeout(abrirPanelSilencioso, 900);
      chips([{ t: 'Gracias', fn: function () { otraCosa('Con gusto. ¿Algo más?'); } }]);
      return;
    }
    agrega('sh', esc((R() && R().gkTexto ? R().gkTexto('lead') : '') ));
    chips([{ t: 'Verlo en el plan de estudios →', href: 'index.html#plan' }, { t: 'Volver', fn: function () { otraCosa(); } }]);
  }
  function accionContacto() {
    var mail = document.querySelector('#contacto a[href^="mailto:"]');
    agrega('sh', 'Con gusto. Puedes escribirnos por WhatsApp o dejar tu mensaje en el formulario del final de la página.');
    var l = [{ t: 'WhatsApp', href: waHref() }];
    if (mail) l.push({ t: 'Correo', href: mail.href });
    var c = document.getElementById('contacto'); if (c && R()) l.push({ t: 'Ir al formulario', fn: function () { cerrarPanel(); R().irA(c); } });
    chips(l);
  }
  function accionBuscar(q) {
    var t = norm(q), secs = (R() && R().seccionesDeLaPagina) ? R().seccionesDeLaPagina() : [], hall = [];
    secs.forEach(function (sc) {
      if (hall.length >= 4) return;
      var txt = norm(sc.el.textContent);
      if (txt.indexOf(t) !== -1 || norm(sc.titulo).indexOf(t) !== -1) hall.push(sc);
    });
    if (!hall.length) { agrega('sh', 'Mmm, de «' + esc(q) + '» no tengo una respuesta clara. Puedo contarte de experiencias, plan de estudios, precios, productos o cómo colaborar; o si prefieres, una persona te responde por WhatsApp.'); chips([{ t: 'Experiencias', fn: function () { contesta(saber('experiencias')); } }, { t: 'Plan de estudios', fn: function () { contesta(saber('plan')); } }, { t: 'Precios', fn: function () { contesta(saber('precio')); } }, { t: 'Hablar con una persona', href: waLink('Hola, tengo una pregunta: ' + q) }]); return; }
    agrega('sh', 'Encontré esto:');
    chips(hall.map(function (sc) { return { t: sc.titulo.slice(0, 40), fn: function () { cerrarPanel(); R().irA(sc.el); } }; }));
  }
  // ---------- conocimiento: respuestas cortas con datos reales del sitio ----------
  var SABER = [
    { id: 'experiencias', k: 'experiencia experiencias bosque capricho guayabos tarde retiro finde fin de semana naturaleza micro regalo grupo escuela empresa barato empezar probar',
      r: 'Las <strong>experiencias en la naturaleza</strong> son para empezar sin compromiso, en El Capricho × Los Guayabos: <strong>Micro-taller</strong> de 2 h desde $450, <strong>Tarde</strong> de 5 h desde $950 y <strong>Retiro de fin de semana</strong> de 2 días desde $3,800 por persona. Lo que pagas se abona a tu plan de estudios, y hay opción para grupos.',
      c: [{ t: 'Ver experiencias →', href: 'experiencias.html' }, { t: 'Reservar por WhatsApp', wa: 'Hola, quiero reservar una experiencia en la naturaleza' }], rel: ['plan', 'contacto'] },
    { id: 'plan', k: 'plan estudio estudios curso cursos clase clases topico topicos mentoria mentorias programa aprender diplomado ldm vr biomaterial biomateriales inscribir inscripcion modalidad linea presencial',
      r: 'El <strong>plan de estudios</strong> tiene 3 tópicos: <strong>Diseño en Realidad Virtual</strong>, <strong>Cultura Biomaterial</strong> e <strong>Impresión 3D LDM</strong>. Cada uno son 6 sesiones + 3 mentorías (13.5 h), presencial, en línea o híbrido. También hay una asesoría de 1 hora para tu proyecto.',
      c: [{ t: 'Plan clase por clase →', href: 'plan-de-estudios.html' }, { t: 'Arma tu plan y cotiza →', href: 'armar-plan.html' }], rel: ['precio', 'experiencias'] },
    { id: 'precio', k: 'precio precios cuesta costo costos cuanto cotizar cotizacion tarifa pagar pago barato caro',
      r: 'Depende de lo que busques. <strong>Experiencias:</strong> desde $450. <strong>Plan de estudios:</strong> el precio se calcula según tus clases y mentorías; puedes armarlo tú mismo y ver el total al momento. <strong>Productos bajo pedido:</strong> desde $300.',
      c: [{ t: 'Arma tu plan →', href: 'armar-plan.html' }, { t: 'Ver experiencias →', href: 'experiencias.html' }, { t: 'Preguntar por WhatsApp', wa: 'Hola, quiero cotizar' }], rel: ['plan', 'tienda'] },
    { id: 'tienda', k: 'tienda producto productos comprar compra habitat insectos gestos materiales biokit biokits bio kit pedido personalizado artesania neoartesanias escultura decoracion',
      r: 'Las <strong>materializaciones bajo pedido</strong> son: Hábitat de insectos (cerámica) $600, Gestos Materiales (escultura de pared) $300, Bio-Kits $950 y Proyectos Especiales, que se cotizan. Se hacen por encargo, así que escríbenos y lo platicamos.',
      c: [{ t: 'Pedir por WhatsApp', wa: 'Hola, quiero hacer un pedido de materializaciones' }, { t: 'Ver productos', href: 'index.html#tienda%20bajo%20pedido' }], rel: ['precio', 'contacto'] },
    { id: 'voluntariado', k: 'voluntariado voluntario voluntarios voluntaria estancia estancias pernoctar pernocta dormir hospedaje alojamiento quedarme ayudar servicio social practicas intercambio',
      r: 'Puedes hacer <strong>voluntariado</strong> por una jornada de 4 horas, un fin de semana o una estancia de 1 a 4 semanas, en el taller de cerámica LDM, biomateriales o el bosque. <strong>Hay espacios para pernoctar</strong>; las condiciones exactas las confirmamos contigo.',
      c: [{ t: 'Ver voluntariado →', href: 'voluntariado.html' }, { t: 'Postularme', wa: 'Hola, quiero hacer voluntariado en TRATAK CAT' }], rel: ['experiencias', 'colaborar'] },
    { id: 'colaborar', k: 'colaborar colaboracion alianza alianzas beca becas patrocinar patrocinio donar donativo donacion fondo fondos apoyar apoyo organizacion empresa fundacion rse patreon cafe',
      r: 'Puedes <strong>colaborar</strong> patrocinando becas del plan de estudios, financiando proyectos piloto o con una aportación mensual. Los montos de la página están en borrador y se confirman con cada cohorte.',
      c: [{ t: 'Ver cómo colaborar →', href: 'colaborar.html' }, { t: 'Escribirnos', wa: 'Hola, quiero colaborar o patrocinar becas' }], rel: ['cat', 'contacto'] },
    { id: 'heyocat', k: 'heyocat heyokat heyokard heyokards oraculo tarot cartas carta lectura iching ching milenrama hexagrama tirada',
      r: '<strong>Heyocat</strong> es nuestro oráculo de cartas dibujadas a mano. La baraja digital está en <em>piloto</em>: puedes probarla, pero la tirada aún no es fiel. Para una lectura real, escríbenos: Heyokards $333 MXN y lectura de I Ching con milenrama $650 MXN.',
      c: [{ t: 'Ir a Heyocat →', href: 'heyocat.html' }, { t: 'Pedir una lectura', wa: 'Hola, quiero pedir una lectura' }], rel: ['contacto'] },
    { id: 'cat', k: 'cat tratak centro aprendizaje tecno ontologico ontologica quienes somos que es escuela laboratorio valores filosofia materia tecnica contemplacion transpersonal estres',
      r: '<strong>CAT</strong> es una escuela-laboratorio en Guadalajara y en línea donde se aprende haciendo: biomateriales, cerámica, impresión 3D, micelio y realidad virtual. Lo sostienen tres valores: <strong>materia</strong> (el origen), <strong>técnica</strong> (el oficio) y <strong>contemplación</strong> (Tratak, mirar con atención).',
      c: [{ t: 'Ver los valores de CAT', fn: function () { var e = R() && R().buscarAncla('taller'); if (e) { cerrarPanel(); R().irA(e); } else location.href = 'index.html#taller'; } }, { t: 'Conocer el plan', fn: function () { accionPlan(); } }], rel: ['experiencias', 'personajes'] },
    { id: 'personajes', k: 'personaje personajes referente referentes steiner watts curie mckenna haraway grinberg inspiracion autores',
      r: 'Nuestros referentes son Rudolf Steiner, Alan Watts, Marie Curie, Terence McKenna, Donna Haraway y Jacobo Grinberg. Cada uno tiene su página con el porqué de su influencia.',
      c: [{ t: 'Ver personajes', fn: function () { var e = R() && R().buscarAncla('personajes'); if (e) { cerrarPanel(); R().irA(e); } else location.href = 'index.html#personajes'; } }], rel: ['cat'] },
    { id: 'traka', k: 'traka modelado software 3d modelar diseno digital app',
      r: '<strong>Traka</strong> es nuestro taller de modelado 3D: diseñas vasos, jarrones y formas, cambias altura, perfil y textura, y exportas STL u OBJ para imprimir.',
      c: [{ t: 'Abrir Traka →', href: 'traka.html' }], rel: ['plan'] },
    { id: 'eventos', k: 'evento eventos proximo proximos fecha agenda conferencia conferencias replicable replicables',
      r: 'Los talleres y eventos con fecha están en su página. También damos <strong>conferencias y talleres replicables</strong> para tu escuela o equipo (ya hemos hecho más de 50).',
      c: [{ t: 'Ver eventos →', href: 'landing.html' }, { t: 'Invitarnos', wa: 'Hola, quiero invitarlos a dar un taller o conferencia' }], rel: ['contacto'] },
    { id: 'lugar', k: 'donde ubicacion ubicados direccion llegar mapa guadalajara lugar sede estan',
      r: 'Estamos en <strong>Guadalajara</strong> y también damos clases <strong>en línea</strong>. Las experiencias en la naturaleza son en El Capricho × Los Guayabos; en su página está el mapa y cómo llegar.',
      c: [{ t: 'Mapa y cómo llegar →', href: 'experiencias.html#mapa' }, { t: 'Preguntar por WhatsApp', wa: 'Hola, quiero saber cómo llegar' }], rel: ['experiencias'] },
    { id: 'contacto', k: 'contacto contactar whatsapp wasap correo mail escribir escribirles llamar telefono hablar humano persona',
      r: 'Con gusto. Lo más rápido es <strong>WhatsApp</strong>; también puedes dejar tu mensaje en el formulario del final de la página.',
      c: null, fn: function () { accionContacto(); }, rel: [] },
    { id: 'quepuedes', k: 'ayuda ayudar ayudame puedes haces sirves opciones menu que',
      r: 'Te puedo contar de las <strong>experiencias</strong>, el <strong>plan de estudios</strong>, <strong>precios</strong>, la <strong>tienda</strong>, cómo <strong>colaborar</strong>, <strong>Heyocat</strong> o dónde estamos, y llevarte directo a cada lugar. Pregúntame con tus palabras.',
      c: null, fn: null, rel: ['experiencias', 'plan', 'precio', 'colaborar', 'voluntariado'] }
  ];
  var TITULO = { experiencias: 'Experiencias', plan: 'Plan de estudios', precio: 'Precios', tienda: 'Productos', colaborar: 'Colaborar', voluntariado: 'Voluntariado', heyocat: 'Heyocat', cat: '¿Qué es CAT?', personajes: 'Personajes', traka: 'Traka', eventos: 'Eventos', lugar: 'Dónde estamos', contacto: 'Contacto' };
  function saber(id) { for (var i = 0; i < SABER.length; i++) if (SABER[i].id === id) return SABER[i]; }
  function waLink(txt) { return 'https://wa.me/523332480289?text=' + encodeURIComponent(txt); }
  function contesta(t) {
    if (t.fn && !t.c) { t.fn(); return; }
    agrega('sh', t.r);
    var ch = (t.c || []).map(function (c) { return c.wa ? { t: c.t, href: waLink(c.wa) } : c; });
    (t.rel || []).slice(0, 2).forEach(function (id) { var o = saber(id); if (o && TITULO[id]) ch.push({ t: TITULO[id] + '…', fn: function () { contesta(o); } }); });
    ch.push({ t: 'Otra pregunta', fn: function () { otraCosa(); } });
    chips(ch);
  }
  function mejorTema(t) {
    var toks = t.split(/[^a-z0-9]+/).filter(function (x) { return x.length > 2; }), mejor = null, top = 0;
    SABER.forEach(function (tm) {
      var ks = tm.k.split(' '), sc = 0;
      toks.forEach(function (w) { if (ks.some(function (k) { return k === w || (w.length >= 4 && (k.indexOf(w) === 0 || w.indexOf(k) === 0 && k.length >= 4)); })) sc++; });
      if (sc > top) { top = sc; mejor = tm; }
    });
    return top ? mejor : null;
  }
  function intencion(q) {
    var t = norm(q);
    if (/^(hola|buenas|hey|buen dia|buenos dias|buenas tardes|buenas noches|que tal)/.test(t)) { agrega('sh', '¡Hola! Qué gusto verte por aquí. ¿Qué te gustaría saber?'); return inicioChips(); }
    if (/^(gracias|muchas gracias|ok gracias|va gracias)/.test(t)) { agrega('sh', 'Con gusto. Aquí sigo cuidando el sitio.'); return inicioChips(); }
    if (/^(adios|bye|hasta luego|nos vemos)/.test(t)) { agrega('sh', '¡Hasta pronto! Que la atención te acompañe.'); return; }
    if (/gankyil|espiral|dzogchen|shishi|simbolo/.test(t)) return accionGankyil();
    if (/evento|retiro/.test(t) && /proximo|fecha|cuando/.test(t)) return accionEvento();
    var tm = mejorTema(t);
    if (tm) return contesta(tm);
    accionBuscar(q);
  }

  // ---------- bordes de tinta ----------
  function construirBordes() {
    if (cfg.bordes === false) return;
    var c = document.createElement('div'); c.className = 'sh-bordes'; c.setAttribute('aria-hidden', 'true');
    var COL = ['#f3eaff', '#d3ebff', '#dcffd6'];
    var HEB = [
      'M100 900 C 40 800, 170 700, 100 600 S 40 420, 110 320 S 160 150, 90 0',
      'M60 900 C 130 820, 20 720, 80 620 S 160 480, 90 380 S 30 220, 100 100 S 120 20, 110 0',
      'M140 900 C 90 840, 190 760, 130 660 S 70 540, 130 440 S 170 300, 120 200 S 70 90, 120 0'
    ];
    function humo(lado, k) {
      var g = 'shh' + lado + k;
      var hebras = HEB.map(function (d, i) {
        return '<g class="sh-hebra h' + (i + 1) + '"><path d="' + d + '" fill="none" stroke="url(#' + g + ')" stroke-width="13" stroke-linecap="round" filter="url(#' + g + 'b)" opacity=".5" style="stroke:url(#' + g + i + ')"/>' +
          '<path d="' + d + '" fill="none" stroke-width="2.2" stroke-linecap="round" filter="url(#' + g + 's)" style="stroke:url(#' + g + i + ')"/></g>';
      }).join('');
      var grads = COL.map(function (cl, i) {
        return '<linearGradient id="' + g + i + '" gradientUnits="userSpaceOnUse" x1="0" y1="900" x2="0" y2="0"><stop offset="0" stop-color="' + cl + '" stop-opacity="0"/><stop offset=".22" stop-color="' + cl + '" stop-opacity=".8"/><stop offset=".78" stop-color="' + cl + '" stop-opacity=".8"/><stop offset="1" stop-color="' + cl + '" stop-opacity="0"/></linearGradient>';
      }).join('');
      return '<div class="sh-humo ' + lado + '" data-f="' + (0.03 + k * 0.03).toFixed(3) + '"><svg viewBox="0 0 200 900" preserveAspectRatio="xMidYMax meet"><defs>' + grads +
        '<filter id="' + g + 'b" x="-50%" y="-5%" width="200%" height="110%"><feGaussianBlur stdDeviation="7"/></filter>' +
        '<filter id="' + g + 's" x="-50%" y="-5%" width="200%" height="110%"><feGaussianBlur stdDeviation=".7"/></filter></defs>' + hebras + '</svg></div>';
    }
    c.innerHTML = humo('izq', 0) + humo('der', 1) +
      '<button type="button" class="sh-gk-scroll der" aria-label="Ver el gankyil del plan de estudios" title="El gankyil · ver el plan de estudios">' + (R() ? R().gankyilSVG({ id: 'shsc' }) : '') + '</button>';
    document.body.appendChild(c);
    bordes = c;
    var giro = c.querySelector('.sh-gk-scroll .gk-rota'), nubes = c.querySelectorAll('.sh-humo'), tick = false;
    function act() {
      tick = false; var y = global.scrollY || 0;
      if (giro) giro.style.transform = 'rotate(' + (-y * 0.22) + 'deg)';
      nubes.forEach(function (n) { n.style.transform = 'translateY(' + (-y * parseFloat(n.getAttribute('data-f'))).toFixed(1) + 'px)'; });
    }
    global.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(act); } }, { passive: true });
    act();
    c.querySelector('.sh-gk-scroll').addEventListener('click', function () {
      if (R() && R().abrirGankyil && R().abrirGankyil()) return;
      location.href = 'index.html#plan';
    });
  }

  // ---------- montar ----------
  function montar(content) {
    if (montado) return;
    cfg = (content && content.shishi) || {};
    if (R() && R().setShishiCfg) R().setShishiCfg(cfg);
    if (cfg.activo === false) return;
    montado = true;
    construir();
    vida();
    construirBordes();
    document.documentElement.classList.toggle('sh-oculto', !visible());
    var form = document.querySelector('.sh-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = form.q.value.trim(); if (!q) return; form.q.value = '';
      agrega('yo', esc(q)); setTimeout(function () { intencion(q); }, 380);
    });
    document.querySelector('.sh-cerrar').addEventListener('click', cerrarPanel);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarPanel(); });
    setTimeout(observarSecciones, 1200);
    try {
      if (!sessionStorage.getItem('tratak-shishi-saludo') && visible()) {
        setTimeout(function () { decir(cfg.saludo_corto || 'Soy Shishi, guardián del CAT. Tócame y te guío.', 6000); try { sessionStorage.setItem('tratak-shishi-saludo', '1'); } catch (e) {} }, 3200);
      }
    } catch (e) {}
  }

  global.Shishi = { montar: montar, toggle: toggle, visible: visible, decir: decir };
})(window);
