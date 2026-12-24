/* Siete Vidas: huellas, tarjeta y QR. Lo usan siete-vidas.html y caja.html */
(function (g) {
  'use strict';
  // colores de cada tópico, aclarados para verse sobre la tarjeta oscura
  var COL = { ldm: '#ef8a5c', vr: '#b494ff', bio: '#6fd08a', nat: '#f3bd4a', '': '#f6efe0' };
  var FORMA = '<path d="M50 49c15 0 29 14 29 28 0 11-10 14-18 11-7-2-15-2-22 0-8 3-18 0-18-11 0-14 14-28 29-28z"/><ellipse cx="20" cy="46" rx="9" ry="13" transform="rotate(-24 20 46)"/><ellipse cx="38" cy="26" rx="9" ry="14" transform="rotate(-7 38 26)"/><ellipse cx="62" cy="26" rx="9" ry="14" transform="rotate(7 62 26)"/><ellipse cx="80" cy="46" rx="9" ry="13" transform="rotate(24 80 46)"/>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function huella(color) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"' + (color ? ' fill="' + color + '"' : ' fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="5 4.5"') + '>' + FORMA + '</svg>';
  }
  function rastro(v, nuevas) { // v = {huellas, meta, premios}
    var h = '';
    for (var i = 0; i < v.meta; i++) {
      var x = v.huellas[i], premio = v.premios.some(function (p) { return p.n === i + 1; });
      h += '<li class="' + (x ? 'si' : 'no') + (nuevas && x && i >= v.huellas.length - nuevas ? ' nueva' : '') + '">' + huella(x ? COL[x.topico] || COL[''] : '') + (premio ? '<b>' + (i + 1) + '</b>' : '') + '</li>';
    }
    return '<ol class="sv-rastro" aria-label="' + v.huellas.length + ' de ' + v.meta + ' huellas">' + h + '</ol>';
  }
  function qr(texto) {
    var q = g.qrcode(0, 'M'); q.addData(texto); q.make();
    var n = q.getModuleCount(), d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    return '<svg class="sv-qr" viewBox="-3 -3 ' + (n + 6) + ' ' + (n + 6) + '" role="img" aria-label="Código QR" shape-rendering="crispEdges"><path fill="#fff" d="M-3-3h' + (n + 6) + 'v' + (n + 6) + 'h-' + (n + 6) + 'z"/><path fill="#1f1a2b" d="' + d + '"/></svg>';
  }
  function tarjeta(t, nuevas) {
    var listo = t.porCanjear && t.porCanjear.length;
    return '<div class="sv-caja"><svg class="sv-orejas" viewBox="0 0 400 46" preserveAspectRatio="none" aria-hidden="true"><path d="M18 46C20 26 24 8 32 2c14 8 34 26 48 44zM382 46c-2-20-6-38-14-44-14 8-34 26-48 44z"/></svg>' +
      '<article class="sv-tarjeta"><img class="sv-shishi" src="images/shishi/shishi-cuerpo.webp" alt=""><img class="sv-shishi" src="images/shishi/shishi-cola.webp" alt="">' +
      '<div class="sv-fila"><div><span>TRATAK CAT</span><strong>' + esc(t.programa) + '</strong></div><div class="sv-num"><b>' + t.huellas.length + '</b> de ' + t.meta + '</div></div>' +
      rastro(t, nuevas) +
      '<div class="sv-fila"><div><span>' + (listo ? 'Premio listo' : 'Siguiente premio') + '</span><p>' + esc(listo ? t.porCanjear.map(function (p) { return p.titulo; }).join(' · ') : t.siguiente) + '</p><span>' + (t.vuelta > 1 ? 'Vuelta ' + t.vuelta : 'A nombre de') + '</span><p>' + esc(t.nombre) + '</p></div>' +
      '<div class="sv-id">' + qr('https://tratakcat.com/caja#' + t.id) + '<small>' + esc(t.id) + '</small></div></div></article></div>';
  }
  g.SieteVidas = { COL: COL, esc: esc, huella: huella, rastro: rastro, qr: qr, tarjeta: tarjeta };
})(window);
