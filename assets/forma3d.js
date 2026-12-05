/* Taller 3D · TRATAK CAT — modelador sin dependencias.
   Pieza = base y boca dibujables que se mezclan a lo largo de la altura, silueta B-spline,
   textura de relieve, ondulación de capas (no plana) y trayectoria en espiral.
   Z hacia arriba, medidas en mm. Exporta STL, OBJ, CSV de puntos y G-code experimental. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var LS = 'tk-forma3d-v2', K = 192, TAU = Math.PI * 2;

  /* ---------- formas (polígono editable) ---------- */
  function poly(n) { var v = []; for (var i = 0; i < n; i++) { var a = Math.PI / 2 + i / n * TAU; v.push([Math.cos(a), Math.sin(a)]); } return v; }
  function alt(n, r2) { var v = []; for (var i = 0; i < n; i++) { var a = Math.PI / 2 + i / n * TAU, r = i % 2 ? r2 : 1; v.push([Math.cos(a) * r, Math.sin(a) * r]); } return v; }
  var FORMAS = {
    circ: ['Círculo', function () { return { v: poly(24), s: true }; }],
    tri: ['Triángulo', function () { return { v: poly(3), s: false }; }],
    cuad: ['Cuadrado', function () { return { v: poly(4), s: false }; }],
    pent: ['Pentágono', function () { return { v: poly(5), s: false }; }],
    hex: ['Hexágono', function () { return { v: poly(6), s: false }; }],
    oct: ['Octágono', function () { return { v: poly(8), s: false }; }],
    est: ['Estrella', function () { return { v: alt(10, 0.45), s: false }; }],
    flor: ['Flor', function () { return { v: alt(16, 0.66), s: true }; }],
    gota: ['Gota', function () { return { v: [[0, 1], [0.35, 0.45], [0.62, -0.05], [0.58, -0.55], [0.3, -0.9], [0, -1], [-0.3, -0.9], [-0.58, -0.55], [-0.62, -0.05], [-0.35, 0.45]], s: true }; }]
  };
  function forma(k) { var f = FORMAS[k][1](); f.n = FORMAS[k][0]; return f; }

  function polilinea(sh) {
    var V = sh.v, n = V.length, out = [], i, q;
    if (!sh.s) return V.slice();
    for (i = 0; i < n; i++) {
      var P0 = V[(i - 1 + n) % n], P1 = V[i], P2 = V[(i + 1) % n], P3 = V[(i + 2) % n];
      for (q = 0; q < 8; q++) {
        var t = q / 8, t2 = t * t, t3 = t2 * t;
        out.push([0.5 * (2 * P1[0] + (-P0[0] + P2[0]) * t + (2 * P0[0] - 5 * P1[0] + 4 * P2[0] - P3[0]) * t2 + (-P0[0] + 3 * P1[0] - 3 * P2[0] + P3[0]) * t3),
                  0.5 * (2 * P1[1] + (-P0[1] + P2[1]) * t + (2 * P0[1] - 5 * P1[1] + 4 * P2[1] - P3[1]) * t2 + (-P0[1] + 3 * P1[1] - 3 * P2[1] + P3[1]) * t3)]);
      }
    }
    return out;
  }
  function radialDe(sh) { // radio por ángulo (K muestras), normalizado a 1
    var L = polilinea(sh), m = L.length, R = new Float32Array(K), mx = 0, k, i;
    for (k = 0; k < K; k++) {
      var a = TAU * k / K, dx = Math.cos(a), dy = Math.sin(a), best = 0;
      for (i = 0; i < m; i++) {
        var A = L[i], B = L[(i + 1) % m], ex = B[0] - A[0], ey = B[1] - A[1], den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        var r = (A[0] * ey - A[1] * ex) / den, s = (A[0] * dy - A[1] * dx) / den;
        if (r > 0 && s >= -1e-6 && s <= 1 + 1e-6 && r > best) best = r;
      }
      R[k] = best || 0.05; if (R[k] > mx) mx = R[k];
    }
    for (k = 0; k < K; k++) R[k] = Math.max(0.05, R[k] / mx);
    return R;
  }
  function refrescar(sh) { sh.R = radialDe(sh); return sh; }
  function dibujoAForma(pts) {
    var B = 24, bins = [], i, mx = 0;
    for (i = 0; i < B; i++) bins.push(0);
    pts.forEach(function (p) { var a = Math.atan2(p[1], p[0]); if (a < 0) a += TAU; var b = Math.floor(a / TAU * B) % B, r = Math.hypot(p[0], p[1]); if (r > bins[b]) bins[b] = r; });
    if (!bins.some(function (v) { return v > 0; })) return null;
    for (i = 0; i < B; i++) if (!bins[i]) {
      var dp = 1, dn = 1; while (!bins[(i - dp + B * 4) % B]) dp++; while (!bins[(i + dn) % B]) dn++;
      bins[i] = (bins[(i - dp + B * 4) % B] * dn + bins[(i + dn) % B] * dp) / (dp + dn);
    }
    bins.forEach(function (v) { if (v > mx) mx = v; });
    if (mx < 0.05) return null;
    return { v: bins.map(function (r, j) { var a = (j + 0.5) / B * TAU, q = Math.max(0.08, r / mx); return [Math.cos(a) * q, Math.sin(a) * q]; }), s: true, n: 'Dibujada a mano' };
  }

  /* ---------- estado ---------- */
  var PRESETS = {
    cilindro: { n: 'Cilindro', v: [100, 100, 100, 100, 100] }, jarron: { n: 'Jarrón', v: [60, 80, 100, 88, 70] },
    copa: { n: 'Copa', v: [100, 80, 45, 35, 70] }, cono: { n: 'Cono (ancho arriba)', v: [100, 85, 70, 55, 40] },
    esfera: { n: 'Esfera / huevo', v: [30, 80, 100, 80, 30] }, reloj: { n: 'Reloj de arena', v: [90, 50, 25, 50, 90] },
    custom: { n: 'Personalizada', v: null }
  };
  var PMIN = 2, PMAX = 26;
  function letra(i, n) { return String.fromCharCode(65 + i) + (i === 0 ? ' · boca' : i === n - 1 ? ' · base' : ''); }
  function remuestrea(v, n) { var o = [], m = v.length; for (var i = 0; i < n; i++) { var x = n === 1 ? 0 : i * (m - 1) / (n - 1), a = Math.floor(x), b = Math.min(m - 1, a + 1), f = x - a; o.push(Math.round((v[a] * (1 - f) + v[b] * f) * 10) / 10); } return o; }
  function porDefecto() {
    return {
      D: 80, H: 100, sx: 100, sy: 100, tw: 0,
      pre: 'jarron', prof: PRESETS.jarron.v.slice(), suave: true,
      sb: refrescar(forma('circ')), st: refrescar(forma('flor')), trans: 'suave',
      hueco: true, pared: 3, base: 3,
      modo: 'vasija', linP: [], linS: [], lsize: 100, lh: 24, lg: 3, lcerr: false, lsuav: 4, lz: 0, lzp: 40, gotas: [], tex: 'coral', amp: 1.6, frec: 3, semilla: 7, picos: '1-1-0-0', picosSuave: true, desf: 0.25,
      pstyle: 'liso', pinv: false, prx: 1, pry: 1, mask: null, img: null, pesc: 100, pasp: 100, pdx: 50, pdy: 50, prot: 0, pskew: 0, pcon: 0, pmir: false,
      ondA: 0, ondN: 3, ondG: 0,
      color: '#c98f6a', capa: 1, dens: 0, nombre: '', they: '',
      verPath: false, avance: 1200, epm: 0, cx: 90, cy: 90, maq: 'moore1', adapt: true, flujo: 100, orient: '0'
    };
  }
  var S = porDefecto();
  function validaForma(f) { return f && Array.isArray(f.v) && f.v.length >= 3 && f.v.every(function (p) { return Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]); }); }
  function fusionar(obj) {
    if (!obj) return;
    for (var k in obj) if (k in S && k !== 'sb' && k !== 'st') S[k] = obj[k];
    ['sb', 'st'].forEach(function (k) { if (validaForma(obj[k])) S[k] = refrescar({ v: obj[k].v, s: !!obj[k].s, n: obj[k].n || 'Personalizada' }); });
    S.gotas = (Array.isArray(S.gotas) ? S.gotas : []).filter(function (g) { return g && isFinite(g.u) && isFinite(g.z) && g.a > 0 && g.b > 0 && isFinite(g.h); }).slice(0, 80).map(function (g) { return { u: +g.u, z: +g.z, a: +g.a, b: +g.b, h: +g.h, g: !!g.g }; });
    S.modo = S.modo === 'linea' ? 'linea' : 'vasija';
    S.linP = (Array.isArray(S.linP) ? S.linP : []).filter(function (q) { return Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]); }).slice(0, 5000).map(function (q) { return [+q[0], +q[1]]; });
    S.linS = (Array.isArray(S.linS) ? S.linS : []).filter(function (q) { return isFinite(q) && q >= 0 && q < S.linP.length; }).map(Number);
    if (typeof S.img !== 'string' || S.img.indexOf('data:image/') !== 0) S.img = null;
    if (!Array.isArray(S.prof) || S.prof.length < PMIN || S.prof.length > PMAX || S.prof.some(function (x) { return !isFinite(x); })) S.prof = PRESETS.jarron.v.slice();
    if (!PRESETS[S.pre]) S.pre = 'custom';
  }
  try { var gs = JSON.parse(localStorage.getItem(LS) || 'null'); if (gs && gs.maq == null) { gs.avance = 1200; gs.cx = 90; gs.cy = 90; } fusionar(gs); } catch (e) {}
  function guardar() { try { localStorage.setItem(LS, JSON.stringify(S, function (k, v) { return k === 'R' ? undefined : v; })); } catch (e) {} }

  /* ---------- utilidades ---------- */
  function frac(x) { return x - Math.floor(x); }
  function sstep(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function ease(t) { switch (S.trans) { case 'lineal': return t; case 'tarde': return t * t; case 'pronto': return Math.sqrt(t); default: return t * t * (3 - 2 * t); } }
  function radioPerfil(t) {
    var v = S.prof.slice().reverse(), n = v.length;
    if (!S.suave) { var s = t * (n - 1), i = Math.min(n - 2, Math.floor(s)), f = s - i; return v[i] * (1 - f) + v[i + 1] * f; }
    var P = [v[0], v[0]].concat(v, [v[n - 1], v[n - 1]]), seg = P.length - 3, s2 = t * seg, j = Math.min(seg - 1, Math.floor(s2)), u = s2 - j, u2 = u * u, u3 = u2 * u;
    return P[j] * (1 - 3 * u + 3 * u2 - u3) / 6 + P[j + 1] * (4 - 6 * u2 + 3 * u3) / 6 + P[j + 2] * (1 + 3 * u + 3 * u2 - 3 * u3) / 6 + P[j + 3] * u3 / 6;
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- mapas de relieve: coral (Gray-Scott), código de picos, patrón propio ---------- */
  var RDP = { coral: { F: 0.0545, k: 0.062 }, manchas: { F: 0.0367, k: 0.0649 }, laberinto: { F: 0.029, k: 0.057 } }, HM = {};
  function rdMap(tipo) {
    var key = tipo + '|' + S.semilla; if (HM[key]) return HM[key];
    var N = 64, P = RDP[tipo], U = new Float32Array(N * N), V = new Float32Array(N * N), U2 = new Float32Array(N * N), V2 = new Float32Array(N * N), rnd = mulberry(S.semilla * 7919 + 1), i, x, y, st;
    U.fill(1);
    for (i = 0; i < 26; i++) { var cx = Math.floor(rnd() * N), cy = Math.floor(rnd() * N); for (var dy = -3; dy <= 3; dy++) for (var dx = -3; dx <= 3; dx++) { var q = ((cy + dy + N) % N) * N + ((cx + dx + N) % N); U[q] = 0.5; V[q] = 0.25 + rnd() * 0.05; } }
    var xm = [], xp = []; for (x = 0; x < N; x++) { xm.push((x - 1 + N) % N); xp.push((x + 1) % N); }
    var Du = 0.16, Dv = 0.08, F = P.F, kk = P.k;
    for (st = 0; st < 4500; st++) {
      for (y = 0; y < N; y++) {
        var ro = y * N, ru = xm[y] * N, rd = xp[y] * N;
        for (x = 0; x < N; x++) {
          var c = ro + x, u = U[c], v = V[c], l = ro + xm[x], r = ro + xp[x];
          var lu = U[l] + U[r] + U[ru + x] + U[rd + x] - 4 * u, lv = V[l] + V[r] + V[ru + x] + V[rd + x] - 4 * v, uvv = u * v * v;
          U2[c] = u + Du * lu - uvv + F * (1 - u); V2[c] = v + Dv * lv + uvv - (F + kk) * v;
        }
      }
      var tu = U; U = U2; U2 = tu; var tv = V; V = V2; V2 = tv;
    }
    var mn = 1e9, mx = -1e9; for (i = 0; i < V.length; i++) { if (V[i] < mn) mn = V[i]; if (V[i] > mx) mx = V[i]; }
    var d = new Float32Array(N * N), rg = (mx - mn) || 1; for (i = 0; i < d.length; i++) d[i] = (V[i] - mn) / rg;
    var keys = Object.keys(HM); if (keys.length > 8) delete HM[keys[0]];
    return (HM[key] = { N: N, d: d });
  }
  function hmSample(m, u, v) {
    var N = m.N, x = frac(u) * N, y = frac(v) * N, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, x1 = (x0 + 1) % N, y1 = (y0 + 1) % N, d = m.d;
    x0 %= N; y0 %= N;
    return (d[y0 * N + x0] * (1 - fx) + d[y0 * N + x1] * fx) * (1 - fy) + (d[y1 * N + x0] * (1 - fx) + d[y1 * N + x1] * fx) * fy;
  }
  var PW = null, PWkey = '';
  function ondaPicos() {
    var key = S.picos + '|' + S.picosSuave; if (PW && PWkey === key) return PW;
    var code = String(S.picos).replace(/[^01]/g, ''); if (code.length < 2) code = '10';
    var n = code.length, P = code.split('').map(Number), T = 256, w = new Float32Array(T), mn = 1e9, mx = -1e9, i;
    for (i = 0; i < T; i++) {
      var s = i / T * n, j = Math.floor(s), f = s - j, val;
      if (S.picosSuave) { var f2 = f * f, f3 = f2 * f; val = P[(j - 1 + n * 2) % n] * (1 - 3 * f + 3 * f2 - f3) / 6 + P[j % n] * (4 - 6 * f2 + 3 * f3) / 6 + P[(j + 1) % n] * (1 + 3 * f + 3 * f2 - 3 * f3) / 6 + P[(j + 2) % n] * f3 / 6; }
      else val = P[j % n] * (1 - f) + P[(j + 1) % n] * f;
      w[i] = val; if (val < mn) mn = val; if (val > mx) mx = val;
    }
    var rg = mx - mn; for (i = 0; i < T; i++) w[i] = rg < 1e-6 ? 0.5 : (w[i] - mn) / rg;
    PWkey = key; return (PW = w);
  }
  function picoWave(x) { var w = ondaPicos(), p = frac(x) * w.length, i = Math.floor(p), f = p - i; return w[i % w.length] * (1 - f) + w[(i + 1) % w.length] * f; }
  var MW = 256, MH = 128, MX = 512, MY = 256, MA = null, maskSucia = true, IMG = null, MCV = null;
  function mascaraCompuesta() {
    var cv = MCV || (MCV = document.createElement('canvas')); cv.width = MX; cv.height = MY; var g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, MX, MY);
    if (IMG && IMG.naturalWidth) {
      var iw = IMG.naturalWidth, ih = IMG.naturalHeight, ph = S.H / S.pry, pw = Math.PI * S.D / S.prx, hmm = ph * S.pesc / 100, wmm = hmm * (iw / ih) * S.pasp / 100, kx = MX / pw, ky = MY / ph;
      for (var ox = -MX; ox <= MX; ox += MX) for (var oy = -MY; oy <= MY; oy += MY) {
        g.save(); g.translate(S.pdx / 100 * MX + ox, S.pdy / 100 * MY + oy); g.scale(kx, ky); g.rotate(S.prot * Math.PI / 180); g.transform(1, 0, Math.tan(S.pskew * Math.PI / 180), 1, 0, 0);
        if (S.pmir) g.scale(-1, 1); g.drawImage(IMG, -wmm / 2, -hmm / 2, wmm, hmm); g.restore();
      }
    }
    var dw = $('pm'); if (dw) { g.globalCompositeOperation = 'multiply'; g.drawImage(dw, 0, 0, MX, MY); g.globalCompositeOperation = 'source-over'; }
    var pv = $('pv'); if (pv && !$('pm-img').hidden) { var pg = pv.getContext('2d'); pg.drawImage(cv, 0, 0, pv.width, pv.height); pg.strokeStyle = 'rgba(109,73,184,.6)'; pg.lineWidth = 2; pg.strokeRect(1, 1, pv.width - 2, pv.height - 2); }
    return cv;
  }
  function maskActualizar() {
    var c = $('pm'); if (!c) return; var d = mascaraCompuesta().getContext('2d').getImageData(0, 0, MX, MY).data, a = new Float32Array(MX * MY), i, kc = 1 + S.pcon / 12;
    for (i = 0; i < a.length; i++) { var l = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; if (kc > 1) l = Math.max(0, Math.min(1, (l - 0.5) * kc + 0.5)); a[i] = S.pinv ? l : 1 - l; }
    for (var pass = 0; pass < 2; pass++) { var b = new Float32Array(a.length); for (var y = 0; y < MY; y++) for (var x = 0; x < MX; x++) { var s = 0, n = 0; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var yy = y + dy; if (yy < 0 || yy >= MY) continue; s += a[yy * MX + (x + dx + MX) % MX]; n++; } b[y * MX + x] = s / n; } a = b; }
    MA = a; maskSucia = false;
  }
  function maskAt(u, v) {
    if (!MA) return 0; var x = frac(u) * MX, y = Math.min(MY - 1.001, frac(v) * MY), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, x1 = (x0 + 1) % MX;
    return (MA[y0 * MX + x0] * (1 - fx) + MA[y0 * MX + x1] * fx) * (1 - fy) + (MA[(y0 + 1) * MX + x0] * (1 - fx) + MA[(y0 + 1) * MX + x1] * fx) * fy;
  }
  function cuenta(gu, gv) {
    var odd = ((Math.floor(gv) % 2) + 2) % 2, du = frac(gu + 0.5 * odd) - 0.5, dv = frac(gv) - 0.5, d = Math.sqrt(du * du + dv * dv) * 2;
    return d >= 1 ? 0 : Math.pow(Math.cos(d * Math.PI / 2), 2);
  }

  /* ---------- ruido periódico y celdas (texturas nuevas) ---------- */
  function h2(i, j, sd) { var n = Math.sin(i * 127.1 + j * 311.7 + sd * 74.7) * 43758.5453; return n - Math.floor(n); }
  function vnoise(x, y, per, sd) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var i0 = ((x0 % per) + per) % per, i1 = (i0 + 1) % per;
    return (h2(i0, y0, sd) * (1 - fx) + h2(i1, y0, sd) * fx) * (1 - fy) + (h2(i0, y0 + 1, sd) * (1 - fx) + h2(i1, y0 + 1, sd) * fx) * fy;
  }
  function fbm(x, y, per, sd, oct) { var v = 0, a = 0.5, tot = 0; for (var o = 0; o < oct; o++) { v += a * vnoise(x * (1 << o), y * (1 << o), per * (1 << o), sd + o * 5); tot += a; a *= 0.5; } return v / tot; }
  function celular(x, y, per, sd) {
    var ix = Math.floor(x), iy = Math.floor(y), f1 = 9, f2 = 9;
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var cx = ix + dx, cy = iy + dy, wx = ((cx % per) + per) % per, px = cx + 0.15 + 0.7 * h2(wx, cy, sd), py = cy + 0.15 + 0.7 * h2(wx, cy, sd + 17), d = Math.hypot(x - px, y - py);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    return [f1, f2];
  }
  function hexCel(x, y) {
    var RH = 0.8660254, r0 = Math.round(y / RH), d1 = 9, d2 = 9;
    for (var r = r0 - 1; r <= r0 + 1; r++) { var off = (((r % 2) + 2) % 2) * 0.5, c0 = Math.round(x - off); for (var c = c0 - 1; c <= c0 + 1; c++) { var d = Math.hypot(x - (c + off), y - r * RH); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } }
    return [d1, d2];
  }
  function sat(x) { return Math.max(0, Math.min(1, x)); }
  function capa(e) { return e * (1.5 - 0.5 * e); }
  function gotasD(u, z, t) {
    var G = S.gotas; if (!G || !G.length) return 0;
    var per = Math.PI * S.D * radioPerfil(t) / 100, d = 0;
    for (var i = 0; i < G.length; i++) {
      var g = G[i], du = u - g.u; du -= Math.round(du); var sx = du * per, dz = z - g.z, v = 0;
      if (Math.abs(sx) > g.a || dz > g.b || dz < -g.b) continue;
      if (g.g && dz > 0) { var q = 1 - dz / g.b, w = g.a * q, e1 = 1 - (sx / w) * (sx / w); if (q <= 0 || e1 <= 0) continue; v = g.h * capa(e1) * q; }
      else { var e = 1 - (sx / g.a) * (sx / g.a) - (dz / g.b) * (dz / g.b); if (e <= 0) continue; v = g.h * capa(e); }
      if (v > d) d = v;
    }
    return d;
  }

  /* ---------- textura (mm) y ondulación de capas ---------- */
  function textura(u, t, z) { return texBase(u, t, z) + (S.gotas.length ? gotasD(u, z, t) : 0); }
  function texBase(u, t, z) {
    var a = S.amp, f = S.frec, th = u * TAU, tx = S.tex;
    if (tx === 'lisa' || !a) return 0;
    var um = u * f, vm = z * f / (Math.PI * S.D), m;
    switch (tx) {
      case 'estrias': return a * Math.sin(f * th);
      case 'ondas': return a * Math.sin(TAU * f * t);
      case 'espiral': return a * Math.sin(f * th + TAU * f * 0.5 * t);
      case 'rombos': return a * Math.sin(f * th + TAU * f * 0.5 * t) * Math.sin(f * th - TAU * f * 0.5 * t);
      case 'rugosa': return a * 0.5 * (Math.sin(th * 7 + 1.3) * Math.sin(t * 61 + th * 3) + Math.sin(th * 17 + t * 37) * Math.cos(t * 23 - 2));
      case 'capas': return a * 0.5 * Math.sin(TAU * z / S.capa);
      case 'coral': case 'manchas': case 'laberinto': return a * (hmSample(rdMap(tx), um, vm) * 2 - 1);
      case 'cuentas': return a * (cuenta(um, vm * 2) - 0.4);
      case 'escamas': var odd = ((Math.floor(vm * 1.5) % 2) + 2) % 2, du = frac(um + 0.5 * odd) - 0.5, h = frac(vm * 1.5) * (1 - 4 * du * du); return a * (Math.max(0, h) - 0.35);
      case 'picos': return a * (picoWave(um + S.desf * z / S.capa) - 0.35);
      case 'celdas': var pc = Math.max(1, Math.round(f)), c1 = celular(um, vm, pc, S.semilla)[0]; return a * (2 * Math.sqrt(Math.max(0, 1 - Math.pow(c1 / 0.72, 2))) - 1);
      case 'grietas': var pg = Math.max(1, Math.round(f)), cc = celular(um, vm, pg, S.semilla); return a * (2 * sstep(0, 0.2, cc[1] - cc[0]) - 1);
      case 'panal': var hc = hexCel(um, vm), eh = hc[1] - hc[0]; return a * (2 * (1 - sstep(0, 0.22, eh)) - 1);
      case 'malla': var r1 = Math.pow(0.5 + 0.5 * Math.cos(TAU * (um + vm)), 1.6), r2 = Math.pow(0.5 + 0.5 * Math.cos(TAU * (um - vm)), 1.6); return a * (2 * Math.max(r1, r2) - 1);
      case 'cesta':
        var fe = Math.max(2, 2 * Math.round(f / 2)), ue = u * fe, ve = z * fe / (Math.PI * S.D), ci = Math.floor(ue), cj = Math.floor(ve), fx = ue - ci, fy = ve - cj, par = (((ci + cj) % 2) + 2) % 2;
        var hb = par ? Math.pow(Math.sin(Math.PI * fx), 0.55) * (0.62 + 0.38 * Math.sin(Math.PI * fy)) : Math.pow(Math.sin(Math.PI * fy), 0.55) * (0.62 + 0.38 * Math.sin(Math.PI * fx)); return a * (2 * hb - 1);
      case 'dunas': var pd = Math.max(1, Math.round(f)), ph = vm * 1.0 + 1.4 * (fbm(um, vm * 0.5, pd, S.semilla, 3) - 0.5), sn = Math.sin(TAU * ph); return a * (0.8 * sn + 0.35 * Math.sin(2 * TAU * ph + 1.2)) * 0.9;
      case 'corteza': var pk = Math.max(1, Math.round(f)), nk = fbm(um, vm * 1.4, pk, S.semilla, 4), rk = 1 - Math.abs(2 * nk - 1); return a * (2 * Math.pow(rk, 2.2) - 1);
      case 'lagrimas':
        var fl = Math.max(2, 2 * Math.round(f / 2)), ul = u * fl, vl = z * fl / (Math.PI * S.D) * 0.5, cl = Math.floor(ul), oddl = (((cl % 2) + 2) % 2) * 0.5, dul = ul - cl - 0.5, dvl = frac(vl + oddl) - 0.5;
        var hw = 0.44 * (0.38 + 0.62 * sat(0.5 - dvl)), el = 1 - (dul / hw) * (dul / hw) - (dvl / 0.47) * (dvl / 0.47); return a * (2 * (el > 0 ? Math.sqrt(el) : 0) - 1);
      case 'plisado': var tr = 1 - Math.abs(2 * frac(um) - 1); return a * (2 * tr - 1);
      case 'espinas':
        var oe = ((Math.floor(vm * 2) % 2) + 2) % 2, de = Math.hypot(frac(um + 0.5 * oe) - 0.5, frac(vm * 2) - 0.5) * 2; return a * (2 * (de >= 1 ? 0 : Math.pow(1 - de, 1.4)) - 1) * 1.1;
      case 'diamantes': var p1 = um + vm, q1 = um - vm, dm = Math.max(Math.abs(frac(p1) - 0.5), Math.abs(frac(q1) - 0.5)) * 2; return a * (2 * (1 - dm) - 1);
      case 'patron':
        if (maskSucia) maskActualizar();
        m = maskAt(u * S.prx, (1 - t) * S.pry);
        return S.pstyle === 'cuentas' ? a * (cuenta(um, vm * 2) * m - 0.2) : a * m;
    }
    return 0;
  }
  function zonda(th, t) { return S.ondA ? S.ondA * sstep(0, 0.2, t) * Math.sin(S.ondN * th + S.ondG * TAU * t) : 0; }

  /* ---------- geometría ---------- */
  var M = null;
  function pt(k, t, modo) { // modo 0 exterior, 1 interior, 2 eje de la pared (trayectoria)
    var sil = radioPerfil(t) / 100 * S.D / 2, e = ease(t), k0 = k % K, rb = S.sb.R[k0], rt = S.st.R[k0], Rr = (rb * (1 - e) + rt * e) * sil, u = k / K, th = u * TAU, z0 = t * S.H, r;
    if (modo === 1) r = Math.max(0.6, Rr - S.pared);
    else if (modo === 2) r = Math.max(0.5, Rr + textura(u, t, z0) - S.pared / 2);
    else r = Math.max(0.3, Rr + textura(u, t, z0));
    var x = r * Math.cos(th) * S.sx / 100, y = r * Math.sin(th) * S.sy / 100, tw = S.tw * t * Math.PI / 180, c = Math.cos(tw), s = Math.sin(tw);
    return [x * c - y * s, x * s + y * c, z0 + zonda(th, t)];
  }
  function filas() {
    var tx = S.tex, r = 120;
    if (tx === 'lisa') r = 70;
    else if (tx === 'capas' || tx === 'picos') r = Math.min(400, Math.max(60, Math.round(2 * S.H / S.capa)));
    else if (['coral', 'manchas', 'laberinto', 'cuentas', 'escamas', 'patron', 'celdas', 'grietas', 'panal', 'malla', 'cesta', 'dunas', 'corteza', 'lagrimas', 'espinas', 'diamantes'].indexOf(tx) >= 0) r = Math.max(100, Math.min(240, Math.round(S.H * S.frec / (Math.PI * S.D) * 24)));
    if (S.ondA) r = Math.max(r, 110);
    if (S.gotas.length) r = Math.max(r, Math.min(400, Math.round(S.H / 0.8)));
    return r;
  }
  function rmaxT(t) { var sc = Math.max(S.sx, S.sy) / 100, e = ease(t), m2 = 0; for (var q3 = 0; q3 < K; q3 += 4) { var v = S.sb.R[q3] * (1 - e) + S.st.R[q3] * e; if (v > m2) m2 = v; } return m2 * radioPerfil(t) / 100 * S.D / 2 * sc; }
  function anillo(t, modo) { var o = []; for (var k = 0; k < K; k++) o.push(pt(k, t, modo)); return o; }
  function zmedia(r) { var s = 0; r.forEach(function (p) { s += p[2]; }); return s / r.length; }

  function trayectoria() {
    if (!S.hueco) return null;
    var cap = S.capa, H = S.H, nb = Math.max(1, Math.round(S.base / cap)), P = [], i, k, j, m;
    var R0 = anillo(0, 0), rm = 0; R0.forEach(function (p) { rm += Math.hypot(p[0], p[1]); }); rm /= K;
    var lw = Math.max(0.5, S.pared), sc0 = 1 - (lw / 2) / rm;
    for (m = 0; m < nb; m++) {
      var z = (m + 1) * cap;
      for (j = 0; ; j++) { var s = sc0 - j * lw / rm; if (s < 0.08) break; for (k = 0; k <= K; k++) { var p = R0[k % K]; P.push([p[0] * s, p[1] * s, z]); } }
    }
    var sp = P.length, rev = Math.max(1, Math.floor((H - nb * cap) / cap));
    for (i = 0; i < rev; i++) for (k = 0; k < K; k++) { var t = Math.min(1, (nb * cap + (i + k / K) * cap) / H); P.push(pt(k, t, 2)); }
    var len = 0, tilt = 0, paso = 2 * Math.PI * rm / K;
    for (i = 1; i < P.length; i++) {
      var dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], dz = P[i][2] - P[i - 1][2], ds = Math.hypot(dx, dy);
      len += Math.hypot(ds, dz);
      if (i > sp && ds > 0.3 && ds < 6 * paso) { var an = Math.abs(Math.atan2(dz, ds)) * 180 / Math.PI; if (an > tilt) tilt = an; }
    }
    /* extrusión adaptativa: espesor local de capa = separación vertical con la vuelta de arriba × cos(inclinación del tramo) */
    var esc = new Array(P.length), emin = 1, emax = 1;
    for (i = 0; i < P.length; i++) {
      var f1 = 1;
      if (i > sp && i + 1 < P.length) {
        var ia = i - sp, ia2 = ia + K, ib = sp + (ia2 < rev * K ? ia2 : ia - K), dzv = Math.abs(P[ib][2] - P[i][2]), nx = P[Math.min(P.length - 1, i + 1)], dd = Math.hypot(nx[0] - P[i][0], nx[1] - P[i][1]), gm = Math.atan2(Math.abs(nx[2] - P[i][2]), Math.max(dd, 1e-6));
        if (ib >= sp && ib !== i && dd > 0.05 && dd < 6 * paso) { f1 = Math.max(0.3, Math.min(1.6, (dzv / cap) * Math.cos(gm))); }
        if (f1 < emin) emin = f1; if (f1 > emax) emax = f1;
      }
      esc[i] = f1;
    }
    return { pts: P, len: len, tilt: tilt, nb: nb, rev: rev, esc: esc, emin: emin, emax: emax };
  }

  /* ---------- modo unilínea: un trazo continuo extruido ---------- */
  var LIN = { len: 0 };
  function lineaMM() {
    var P = S.linP.length >= 2 ? S.linP : [[0.2, 0.5], [0.8, 0.5]], mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9, i, q;
    P.forEach(function (a) { if (a[0] < mnx) mnx = a[0]; if (a[0] > mxx) mxx = a[0]; if (a[1] < mny) mny = a[1]; if (a[1] > mxy) mxy = a[1]; });
    var m = Math.max(mxx - mnx, mxy - mny, 1e-4), sc = S.lsize / m, cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, closed = !!S.lcerr, pts = P.map(function (a) { return [(a[0] - cx) * sc, -(a[1] - cy) * sc]; });
    if (closed) pts.push(pts[0].slice());
    var cum = [0]; for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var tot = cum[cum.length - 1], step = Math.max(0.6, Math.min(2, S.lg / 3)), N = Math.max(8, Math.min(1400, Math.round(tot / step))), out = [], seg = 1, nn = closed ? N : N + 1;
    for (i = 0; i < nn; i++) { var d = tot * i / N; while (seg < cum.length - 1 && cum[seg] < d) seg++; var l = cum[seg] - cum[seg - 1] || 1, f = Math.max(0, Math.min(1, (d - cum[seg - 1]) / l)); out.push([pts[seg - 1][0] * (1 - f) + pts[seg][0] * f, pts[seg - 1][1] * (1 - f) + pts[seg][1] * f]); }
    var pas = S.lsuav * 2, n = out.length;
    for (var ps = 0; ps < pas; ps++) { var o2 = []; for (i = 0; i < n; i++) { if (!closed && (i === 0 || i === n - 1)) { o2.push(out[i]); continue; } var a = out[(i + n - 1) % n], b = out[i], c = out[(i + 1) % n]; o2.push([(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]); } out = o2; }
    var len = 0, sacc = [0]; for (i = 1; i < n + (closed ? 1 : 0); i++) { var u = out[i % n], v = out[i - 1]; len += Math.hypot(u[0] - v[0], u[1] - v[1]); sacc.push(len); }
    LIN.len = len; return { pts: out, closed: closed, sc: sc, cx: cx, cy: cy, len: len, s: sacc };
  }
  function lzOff(s, f) { return S.lz ? S.lz * (1 + Math.sin(TAU * s / Math.max(5, S.lzp))) * (f == null ? 1 : f) : 0; }
  function lineaMalla() {
    var L = lineaMM(), P = L.pts, r = S.lg / 2, ns = 14, T = [], i, k, H = S.lh, cs = [], sn = [];
    for (k = 0; k <= ns; k++) { cs.push(Math.cos(TAU * k / ns)); sn.push(Math.sin(TAU * k / ns)); }
    for (i = 0; i < P.length; i++) {
      var x = P[i][0], y = P[i][1], z0 = 0, z1 = H + lzOff(L.s[i]);
      for (k = 0; k < ns; k++) {
        var ax = x + r * cs[k], ay = y + r * sn[k], bx = x + r * cs[k + 1], by = y + r * sn[k + 1];
        T.push(ax, ay, z0, bx, by, z0, bx, by, z1, ax, ay, z0, bx, by, z1, ax, ay, z1);
        T.push(x, y, z1, ax, ay, z1, bx, by, z1);
        T.push(x, y, z0, bx, by, z0, ax, ay, z0);
      }
    }
    return T;
  }
  function trayectoriaLinea() {
    var L = lineaMM(), P = L.pts, n = P.length, c = S.capa, nl = Math.max(1, Math.round(S.lh / c)), out = [], j, i, len = 0, tilt = 0;
    if (L.closed) {
      for (j = 0; j < nl - 1; j++) for (i = 0; i < n; i++) { var zi = c * (1 + j + i / n); out.push([P[i][0], P[i][1], zi + lzOff(L.s[i], zi / (c * nl))]); }
      for (i = 0; i <= n; i++) out.push([P[i % n][0], P[i % n][1], c * nl + lzOff(L.s[Math.min(i, n)] || 0, 1)]);
    } else {
      for (j = 0; j < nl; j++) for (i = 0; i < n; i++) { var ii = j % 2 ? n - 1 - i : i; var zj = c * (j + 1); out.push([P[ii][0], P[ii][1], zj + lzOff(L.s[ii], zj / (c * nl))]); }
    }
    for (i = 1; i < out.length; i++) { var dx = out[i][0] - out[i - 1][0], dy = out[i][1] - out[i - 1][1], dz = out[i][2] - out[i - 1][2], ds = Math.hypot(dx, dy); len += Math.hypot(dx, dy, dz); if (ds > 0.3 && ds < 6 * 2) tilt = Math.max(tilt, Math.atan2(Math.abs(dz), ds) * 180 / Math.PI); }
    var e = out.map(function () { return 1; });
    return { pts: out, len: len, tilt: tilt, nb: 0, rev: nl, esc: e, emin: 1, emax: 1, lin: true };
  }

  function construir() {
    if (S.tex === 'patron') maskSucia = true;
    var lin = S.modo === 'linea';
    var t0 = performance.now(), rows = lin ? 0 : filas(), H = lin ? S.lh + 2 * S.lz : S.H, T = [], j, k, i, O = [];
    function tri(a, b, c) { T.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
    if (lin) T = lineaMalla(); else {
    for (j = 0; j <= rows; j++) O.push(anillo(j / rows, 0));
    for (j = 0; j < rows; j++) for (k = 0; k < K; k++) { var k2 = (k + 1) % K; tri(O[j][k], O[j][k2], O[j + 1][k2]); tri(O[j][k], O[j + 1][k2], O[j + 1][k]); }
    var c0 = [0, 0, zmedia(O[0])];
    for (k = 0; k < K; k++) tri(c0, O[0][(k + 1) % K], O[0][k]);
    if (!S.hueco) {
      var topC = [0, 0, zmedia(O[rows])];
      for (k = 0; k < K; k++) tri(topC, O[rows][k], O[rows][(k + 1) % K]);
    } else {
      var tb = Math.min(0.9, S.base / H), nI = Math.max(8, Math.round(rows * (1 - tb))), I = [];
      for (j = 0; j <= nI; j++) I.push(anillo(tb + (1 - tb) * j / nI, 1));
      for (j = 0; j < nI; j++) for (k = 0; k < K; k++) { var q = (k + 1) % K; tri(I[j][k], I[j + 1][q], I[j][q]); tri(I[j][k], I[j + 1][k], I[j + 1][q]); }
      for (k = 0; k < K; k++) { var w = (k + 1) % K; tri(O[rows][k], O[rows][w], I[nI][w]); tri(O[rows][k], I[nI][w], I[nI][k]); }
      var fl = [0, 0, zmedia(I[0])];
      for (k = 0; k < K; k++) tri(fl, I[0][k], I[0][(k + 1) % K]);
    }
    }
    var ori0 = +S.orient || 0;
    if (ori0) {
      var ca = Math.cos(ori0 * Math.PI / 180), sa = Math.sin(ori0 * Math.PI / 180), mnz = 1e9, mnx = 1e9, mxx = -1e9;
      for (i = 0; i < T.length; i += 3) { var xx = T[i], zz = T[i + 2]; T[i] = xx * ca + zz * sa; T[i + 2] = -xx * sa + zz * ca; if (T[i + 2] < mnz) mnz = T[i + 2]; if (T[i] < mnx) mnx = T[i]; if (T[i] > mxx) mxx = T[i]; }
      for (i = 0; i < T.length; i += 3) { T[i] -= (mnx + mxx) / 2; T[i + 2] -= mnz; }
    }
    var n = T.length / 9, vol = 0;
    for (i = 0; i < n; i++) {
      var o = i * 9;
      vol += (T[o] * (T[o + 4] * T[o + 8] - T[o + 5] * T[o + 7]) - T[o + 1] * (T[o + 3] * T[o + 8] - T[o + 5] * T[o + 6]) + T[o + 2] * (T[o + 3] * T[o + 7] - T[o + 4] * T[o + 6])) / 6;
    }
    var flip = vol < 0; vol = Math.abs(vol);
    var pos = new Float32Array(n * 9), nor = new Float32Array(n * 9), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (i = 0; i < n; i++) {
      var b = i * 9, ax = T[b], ay = T[b + 1], az = T[b + 2], bx = T[b + (flip ? 6 : 3)], by = T[b + (flip ? 7 : 4)], bz = T[b + (flip ? 8 : 5)], cx = T[b + (flip ? 3 : 6)], cy = T[b + (flip ? 4 : 7)], cz = T[b + (flip ? 5 : 8)];
      var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      var vs = [ax, ay, az, bx, by, bz, cx, cy, cz];
      for (var q2 = 0; q2 < 9; q2++) {
        pos[b + q2] = vs[q2]; nor[b + q2] = (q2 % 3 === 0 ? nx : q2 % 3 === 1 ? ny : nz) / l;
        var d = q2 % 3; if (vs[q2] < mn[d]) mn[d] = vs[q2]; if (vs[q2] > mx[d]) mx[d] = vs[q2];
      }
    }
    var maxo = 0, N = 100, ori = +S.orient || 0;
    for (j = 0; j < (lin ? 0 : N); j++) { var ta = ori === 180 ? 1 - (j + 1) / N : (j + 1) / N, tb2 = ori === 180 ? 1 - j / N : j / N, dr = rmaxT(ta) - rmaxT(tb2), ang = Math.atan2(S.hueco ? Math.abs(dr) : Math.max(0, dr), H / N) * 180 / Math.PI; if (ang > maxo) maxo = ang; }
    if (ori === 90) maxo = NaN;
    M = { pos: pos, nor: nor, n: n, bbox: [mn, mx], volcm3: lin ? Math.max(LIN.len * S.lg * S.lh / 1000, 0.001) : vol / 1000, voladizo: maxo, capasN: Math.round((lin ? S.lh : H) / S.capa), path: null, ms: performance.now() - t0 };
    if (lin) { if (!ori0 && (S.verPath || BLD.on)) M.path = trayectoriaLinea(); } else if (!ori0 && (S.verPath || S.ondA || BLD.on)) M.path = trayectoria();
  }

  /* ---------- exportadores ---------- */
  function bajar(blob, nombre) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function slug() { return (S.nombre || 'pieza').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pieza'; }
  function stlBlob() {
    var n = M.n, buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf), o = 84, i, q, h = 'Traka - TRATAK CAT';
    for (i = 0; i < h.length; i++) dv.setUint8(i, h.charCodeAt(i));
    dv.setUint32(80, n, true);
    for (i = 0; i < n; i++) { for (q = 0; q < 3; q++) dv.setFloat32(o + q * 4, M.nor[i * 9 + q], true); for (q = 0; q < 9; q++) dv.setFloat32(o + 12 + q * 4, M.pos[i * 9 + q], true); dv.setUint16(o + 48, 0, true); o += 50; }
    return new Blob([buf], { type: 'model/stl' });
  }
  function objBlob() {
    var map = {}, vs = [], fs = [], i, q;
    for (i = 0; i < M.n; i++) {
      var idx = [];
      for (q = 0; q < 3; q++) {
        var x = M.pos[i * 9 + q * 3], y = M.pos[i * 9 + q * 3 + 1], z = M.pos[i * 9 + q * 3 + 2], key = x.toFixed(4) + ',' + y.toFixed(4) + ',' + z.toFixed(4);
        if (map[key] == null) { map[key] = vs.length + 1; vs.push('v ' + x.toFixed(4) + ' ' + y.toFixed(4) + ' ' + z.toFixed(4)); }
        idx.push(map[key]);
      }
      if (idx[0] !== idx[1] && idx[1] !== idx[2] && idx[0] !== idx[2]) fs.push('f ' + idx.join(' '));
    }
    return new Blob(['# Traka · TRATAK CAT (mm, Z arriba)\no ' + slug() + '\n' + vs.join('\n') + '\n' + fs.join('\n') + '\n'], { type: 'text/plain' });
  }
  function rutaOk() { if (+S.orient) { alert('La trayectoria se genera con la pieza orientada como se modeló. Pon la orientación en «Como se modeló» o exporta el STL y lamínalo en Cura.'); return null; } var p = S.modo === 'linea' ? trayectoriaLinea() : trayectoria(); if (!p) { alert('La trayectoria en espiral solo aplica a piezas huecas. Activa «Pieza hueca» en Pared y base.'); return null; } return p; }
  function csvBlob() { var p = rutaOk(); if (!p) return null; return new Blob(['x,y,z\n' + p.pts.map(function (q) { return q[0].toFixed(3) + ',' + q[1].toFixed(3) + ',' + q[2].toFixed(3); }).join('\n') + '\n'], { type: 'text/csv' }); }
  var MOORE = { vol: 180, boq: 1.5, mat: 3.0, pared: 20, viaje: 40 };
  function cordonW() { return S.modo === 'linea' ? S.lg : S.pared; }
  function factorE() { return S.maq === 'moore1' ? (cordonW() * S.capa) / (Math.PI * Math.pow(MOORE.mat / 2, 2)) * (S.flujo / 100) : S.epm; }
  function gcodeBlob() {
    var p = rutaOk(); if (!p) return null;
    var mo = S.maq === 'moore1', k = factorE(), f = function (v) { return v.toFixed(3); }, L = [], zmax = 0, out = false;
    p.pts.forEach(function (q) { if (q[2] > zmax) zmax = q[2]; var X = q[0] + S.cx, Y = q[1] + S.cy; if (mo && (X < 0 || X > MOORE.vol || Y < 0 || Y > MOORE.vol || q[2] > MOORE.vol)) out = true; });
    L.push(S.modo === 'linea' ? '; Traka · TRATAK CAT · unilínea: un solo trazo continuo (' + (p.pts.length > 0 && S.lcerr ? 'cerrado, espiral' : 'abierto, capas de ida y vuelta') + ')' : '; Traka · TRATAK CAT · trayectoria en espiral de una pared (modo vaso)', '; Pieza: ' + (S.nombre || 'sin nombre') + ' · capa ' + S.capa + ' mm · cordón ' + cordonW() + ' mm');
    if (S.adapt && p.emax - p.emin > 0.01) L.push('; Extrusión adaptativa: E por punto × espesor local de capa (' + Math.round(p.emin * 100) + ' % a ' + Math.round(p.emax * 100) + ' % del nominal). Apágala en el panel para flujo constante.');
    if (out) L.push('; ¡ATENCIÓN! Hay puntos fuera del volumen de 180×180×180 mm. No imprimir sin corregir.');
    if (mo) {
      L.push('; Máquina: Tronxy Moore 1. Datos del manual (Slicing software settings): volumen 180×180×180 mm, origen en la esquina, Marlin, boquilla 1.5 mm, material 3.0 mm.',
        '; Inicio y fin de G-code copiados del manual. Extrusión absoluta (M82). Factor E = cordón × capa / (π·1.5²) × flujo = ' + k.toFixed(4) + ' mm de E por mm de recorrido.',
        '; Velocidades del perfil del manual: pared ' + MOORE.pared + ' mm/s, viaje ' + MOORE.viaje + ' mm/s. Sin retracción. Sin ventilador (M106) en este archivo.',
        ';FLAVOR:Marlin', 'M82 ;absolute extrusion mode', 'G21 ;mm', 'G90 ;absolute positioning',
        'G28 ;Home', 'G1 Z15.0 F6000 ;Move the platform down', ';Prime the extruder', 'G92 E0', 'G1 F200 E3', 'G92 E0');
    } else {
      L.push(k > 0 ? '; Extrusión: ' + k + ' mm de E por mm de recorrido (valor tuyo, E relativo)' : '; E = 0: recorrido en vacío. Pon tu factor de extrusión para imprimir.',
        '; REVISA con una prueba en vacío: inicio, fin, altura de seguridad y límites de tu máquina.', 'G21 ; mm', 'G90 ; absoluto', 'M83 ; E relativo');
    }
    var Fw = ' F' + Math.round(S.avance), Fv = ' F' + (mo ? MOORE.viaje * 60 : Math.round(S.avance)), prev = null, e = 0, first = p.pts[0];
    L.push('G0 X' + f(first[0] + S.cx) + ' Y' + f(first[1] + S.cy) + Fv, 'G0 Z' + f(first[2]) + Fv);
    p.pts.forEach(function (q, i) {
      var es = '';
      if (prev && k > 0) { var dE = Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]) * k * (S.adapt ? p.esc[i] : 1); if (mo) { e += dE; es = ' E' + e.toFixed(4); } else es = ' E' + dE.toFixed(4); }
      L.push('G1 X' + f(q[0] + S.cx) + ' Y' + f(q[1] + S.cy) + ' Z' + f(q[2]) + es + (i === 0 ? Fw : '')); prev = q;
    });
    if (mo) L.push('M104 S0', 'M140 S0', ';Retract the filament', 'G92 E1', 'G1 E-1 F300', 'G1 Z' + f(Math.min(MOORE.vol, zmax + 20)) + ' F6000 ;separar la plataforma antes de volver a casa', 'G28 X0 Y0');
    else L.push('G0 Z' + f(zmax + 20) + Fv, '; fin');
    return new Blob([L.join('\n') + '\n'], { type: 'text/plain' });
  }

  /* ---------- visor WebGL ---------- */
  var cv, gl, prog, lprog, bufP, bufN, bufG, bufL, nGrid = 0, nPath = 0, cam = { yaw: -50 * Math.PI / 180, pitch: 28 * Math.PI / 180, zoom: 1 }, auto = false, pend = false, bufX, BLD = { on: false, t: 0, play: false, sp: 1 }, lastT = 0;
  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
  function mk(vs, fs) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); return p; }
  function hex(c) { return [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255]; }
  function mul(a, b) { var r = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; }
  function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2), r = new Float32Array(16); r[0] = t / asp; r[5] = t; r[10] = (f + n) / (n - f); r[11] = -1; r[14] = 2 * f * n / (n - f); return r; }
  function look(e, c, u) {
    var z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(z[0], z[1], z[2]); z = z.map(function (v) { return v / l; });
    var x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; l = Math.hypot(x[0], x[1], x[2]); x = x.map(function (v) { return v / l; });
    var y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]);
  }
  function iniciarGL() {
    cv = $('cv'); gl = cv.getContext('webgl', { antialias: true, preserveDrawingBuffer: true }) || cv.getContext('experimental-webgl', { preserveDrawingBuffer: true });
    if (!gl) { cv.insertAdjacentHTML('afterend', '<div class="aviso">Tu navegador no pudo iniciar WebGL. Prueba con Chrome o Safari actualizado.</div>'); return false; }
    prog = mk('attribute vec3 p;attribute vec3 n;uniform mat4 m;varying vec3 vn;varying float vz;void main(){vn=n;vz=p.z;gl_Position=m*vec4(p,1.);}',
      '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec3 vn;varying float vz;uniform vec3 c;uniform vec3 L;uniform float zc;uniform float g;uniform float ly;void main(){if(g<.5&&vz>zc)discard;if(g>.5&&vz<=zc)discard;if(g>.5){gl_FragColor=vec4(.52,.46,.68,.30);return;}float d=abs(dot(normalize(vn),normalize(L)));float h=.5+.5*normalize(vn).z;vec3 col=c*(.28+.55*d+.17*h);if(ly>0.){col*=.84+.16*smoothstep(0.,.45,abs(fract(vz/ly)-.5)*2.);}gl_FragColor=vec4(col,1.);}');
    lprog = mk('attribute vec3 p;uniform mat4 m;void main(){gl_Position=m*vec4(p,1.);}', 'precision mediump float;uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}');
    bufP = gl.createBuffer(); bufN = gl.createBuffer(); bufG = gl.createBuffer(); bufL = gl.createBuffer(); bufX = gl.createBuffer();
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    var ptrs = {};
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointerup', function (e) { delete ptrs[e.pointerId]; cv.style.cursor = 'grab'; });
    cv.addEventListener('pointercancel', function (e) { delete ptrs[e.pointerId]; });
    cv.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId]; if (!p) return; var ids = Object.keys(ptrs);
      if (ids.length === 1) { cam.yaw -= (e.clientX - p.x) * 0.008; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch + (e.clientY - p.y) * 0.008)); }
      else if (ids.length === 2) { var o = ptrs[ids[0] == e.pointerId ? ids[1] : ids[0]], d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (d0 > 0) cam.zoom = Math.max(0.3, Math.min(4, cam.zoom * d1 / d0)); }
      p.x = e.clientX; p.y = e.clientY; dibujar();
    });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); cam.zoom = Math.max(0.3, Math.min(4, cam.zoom * (e.deltaY > 0 ? 0.92 : 1.09))); dibujar(); }, { passive: false });
    window.addEventListener('resize', dibujar);
    return true;
  }
  /* para la vista de construcción: triángulos ordenados por z, así lo ya construido y el fantasma se dibujan por rangos */
  function ordenaZ() {
    var n = M.n, zm = new Float32Array(n), hm = 0, i, q, idx = new Uint32Array(n), P = M.pos;
    for (i = 0; i < n; i++) { var a = P[i * 9 + 2], b = P[i * 9 + 5], c = P[i * 9 + 8], lo = Math.min(a, b, c), hi = Math.max(a, b, c); zm[i] = lo; if (hi - lo > hm) hm = hi - lo; idx[i] = i; }
    idx.sort(function (x, y) { return zm[x] - zm[y]; });
    var ps = new Float32Array(n * 9), ns = new Float32Array(n * 9), zs = new Float32Array(n);
    for (i = 0; i < n; i++) { var o = idx[i] * 9; for (q = 0; q < 9; q++) { ps[i * 9 + q] = P[o + q]; ns[i * 9 + q] = M.nor[o + q]; } zs[i] = zm[idx[i]]; }
    return { pos: ps, nor: ns, zmin: zs, hmax: hm };
  }
  function cota(A, v) { var lo = 0, hi = A.length; while (lo < hi) { var m = (lo + hi) >> 1; if (A[m] <= v) lo = m + 1; else hi = m; } return lo; }
  function subir() {
    var srt = (BLD.on && M.path) ? ordenaZ() : null; BLD.srt = srt;
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, srt ? srt.pos : M.pos, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufN); gl.bufferData(gl.ARRAY_BUFFER, srt ? srt.nor : M.nor, gl.STATIC_DRAW);
    var half = Math.max(M.bbox[1][0] - M.bbox[0][0], M.bbox[1][1] - M.bbox[0][1], 80) * 0.9, g = [], i, st = half / 5;
    for (i = -5; i <= 5; i++) g.push(i * st, -half, 0, i * st, half, 0, -half, i * st, 0, half, i * st, 0);
    nGrid = g.length / 3; gl.bindBuffer(gl.ARRAY_BUFFER, bufG); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW);
    nPath = 0;
    if ((S.verPath || BLD.on) && M.path) {
      var a = new Float32Array(M.path.pts.length * 3); M.path.pts.forEach(function (p, i2) { a[i2 * 3] = p[0]; a[i2 * 3 + 1] = p[1]; a[i2 * 3 + 2] = p[2]; });
      gl.bindBuffer(gl.ARRAY_BUFFER, bufL); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); nPath = M.path.pts.length;
    }
  }
  function dibujar() {
    if (!gl || !M) return;
    var dpr = Math.min(BLD.on ? 1.5 : 2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var ext = Math.max(M.bbox[1][0] - M.bbox[0][0], M.bbox[1][1] - M.bbox[0][1], M.bbox[1][2]), d = ext * 2.3 / cam.zoom, tgt = [0, 0, M.bbox[1][2] / 2];
    var eye = [tgt[0] + d * Math.cos(cam.pitch) * Math.cos(cam.yaw), tgt[1] + d * Math.cos(cam.pitch) * Math.sin(cam.yaw), tgt[2] + d * Math.sin(cam.pitch)];
    var mat = mul(persp(0.7, w / h, d / 20, d * 6), look(eye, tgt, [0, 0, 1])), a;
    gl.useProgram(lprog); a = gl.getAttribLocation(lprog, 'p');
    gl.uniformMatrix4fv(gl.getUniformLocation(lprog, 'm'), false, mat); gl.uniform3f(gl.getUniformLocation(lprog, 'c'), 0.62, 0.56, 0.78);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufG); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.LINES, 0, nGrid);
    gl.useProgram(prog);
    var pa = gl.getAttribLocation(prog, 'p'), na = gl.getAttribLocation(prog, 'n'), c = hex(S.color);
    gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'm'), false, mat); gl.uniform3f(gl.getUniformLocation(prog, 'c'), c[0], c[1], c[2]);
    gl.uniform3f(gl.getUniformLocation(prog, 'L'), eye[0] - tgt[0], eye[1] - tgt[1], eye[2] - tgt[2] + d * 0.6);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.enableVertexAttribArray(pa); gl.vertexAttribPointer(pa, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufN); gl.enableVertexAttribArray(na); gl.vertexAttribPointer(na, 3, gl.FLOAT, false, 0, 0);
    var bp = BLD.on && M.path && M.path.pts.length > 1 ? M.path : null, bk = 0, bz = 1e9;
    if (bp) { bk = Math.min(bp.pts.length - 1, Math.round(BLD.t * (bp.pts.length - 1))); bz = zSuave(bp)[bk] + 0.002; }
    var uZ = gl.getUniformLocation(prog, 'zc'), uG = gl.getUniformLocation(prog, 'g'), uL = gl.getUniformLocation(prog, 'ly');
    var sr = bp && BLD.srt, rA = 0, rB = M.n;
    if (sr) { rA = cota(sr.zmin, bz - sr.hmax - 0.01); rB = cota(sr.zmin, bz); }
    gl.uniform1f(uG, 0); gl.uniform1f(uL, bp ? Math.max(0.1, S.capa) : 0);
    if (sr) { gl.uniform1f(uZ, 1e9); gl.drawArrays(gl.TRIANGLES, 0, rA * 3); gl.uniform1f(uZ, bz); gl.drawArrays(gl.TRIANGLES, rA * 3, (rB - rA) * 3); }
    else { gl.uniform1f(uZ, bz); gl.drawArrays(gl.TRIANGLES, 0, M.n * 3); }
    if (bp) {
      gl.uniform1f(uZ, bz); gl.uniform1f(uG, 1); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, rA * 3, (M.n - rA) * 3); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.uniform1f(uG, 0);
      var win = bp.len / Math.max(1, bp.rev || 1), acc = 0, j0 = bk, q = bp.pts, nn = bk;
      while (j0 > 0 && acc < win) { acc += Math.hypot(q[j0][0] - q[j0 - 1][0], q[j0][1] - q[j0 - 1][1], q[j0][2] - q[j0 - 1][2]); j0--; }
      gl.useProgram(lprog); a = gl.getAttribLocation(lprog, 'p'); gl.uniformMatrix4fv(gl.getUniformLocation(lprog, 'm'), false, mat);
      gl.disable(gl.DEPTH_TEST);
      gl.uniform3f(gl.getUniformLocation(lprog, 'c'), 1, 0.2, 0.3); gl.bindBuffer(gl.ARRAY_BUFFER, bufL); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.LINE_STRIP, j0, Math.max(2, nn - j0 + 1));
      var tip = q[bk], nz = new Float32Array([tip[0], tip[1], tip[2], tip[0], tip[1], tip[2] + Math.max(6, ext * 0.08)]);
      gl.uniform3f(gl.getUniformLocation(lprog, 'c'), 1, 0.85, 0.2); gl.bindBuffer(gl.ARRAY_BUFFER, bufX); gl.bufferData(gl.ARRAY_BUFFER, nz, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.LINES, 0, 2);
      gl.enable(gl.DEPTH_TEST);
    } else if (nPath) {
      gl.useProgram(lprog); a = gl.getAttribLocation(lprog, 'p'); gl.uniformMatrix4fv(gl.getUniformLocation(lprog, 'm'), false, mat); gl.uniform3f(gl.getUniformLocation(lprog, 'c'), 1, 0.2, 0.42);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufL); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.LINE_STRIP, 0, nPath); gl.enable(gl.DEPTH_TEST);
    }
  }
  function bucle(ts) {
    var dirty = false; ts = ts || 0;
    if (auto) { cam.yaw += 0.01; dirty = true; }
    if (BLD.on && BLD.play && M && M.path) {
      var dt = Math.min(0.1, Math.max(0, (ts - lastT) / 1000)); BLD.t = Math.min(1, BLD.t + dt * BLD.sp / 14);
      if (BLD.t >= 1) BLD.play = false;
      bldTick(); dirty = true;
    }
    lastT = ts; if (dirty) dibujar(); requestAnimationFrame(bucle);
  }
  /* altura de corte suave: promedia la z sobre una vuelta (la onda non-planar no hace saltar el corte) y nunca baja */
  function zSuave(bp) {
    if (bp.zs && bp.zs.length === bp.pts.length) return bp.zs;
    var q = bp.pts, n = q.length, w = Math.max(3, Math.round(n / Math.max(1, bp.rev || 1))), pre = new Float64Array(n + 1), i, out = new Float32Array(n), mx = -1e9;
    for (i = 0; i < n; i++) pre[i + 1] = pre[i] + q[i][2];
    for (i = 0; i < n; i++) { var a = Math.max(0, i - (w >> 1)), b = Math.min(n, i + (w >> 1) + 1), v = (pre[b] - pre[a]) / (b - a); if (v > mx) mx = v; out[i] = mx; }
    bp.zs = out; return out;
  }
  function bldTick() {
    var nl = Math.max(1, (M && M.capasN) || 1), tv = Math.round(BLD.t * 1000), ms = 'Capa ' + Math.max(1, Math.ceil(BLD.t * nl - 1e-9)) + ' de ' + nl;
    if (+$('bld-t').value !== tv) $('bld-t').value = tv;
    if ($('bld-msg').textContent !== ms) $('bld-msg').textContent = ms;
    if (BLD.t >= 1) bldUI();
  }
  function bldUI() {
    var row = $('bld'); if (!row) return; row.hidden = !BLD.on; $('bld-btn').classList.toggle('on', BLD.on); $('bld-btn').setAttribute('aria-pressed', BLD.on ? 'true' : 'false');
    if (!BLD.on) return;
    var ok = !!(M && M.path), nl = Math.max(1, (M && M.capasN) || 1);
    var ic = BLD.play ? '⏸' : (BLD.t >= 1 ? '↺' : '▶'); if ($('bld-play').textContent !== ic) $('bld-play').textContent = ic;
    var tv = Math.round(BLD.t * 1000); if (+$('bld-t').value !== tv) $('bld-t').value = tv;
    var msg = ok ? 'Capa ' + Math.max(1, Math.ceil(BLD.t * nl - 1e-9)) + ' de ' + nl : (+S.orient ? 'La construcción solo se muestra con la orientación «como se modeló».' : (S.modo === 'linea' ? 'No hay trazo que construir.' : 'Necesita pieza hueca para trazar la espiral.')); if ($('bld-msg').textContent !== msg) $('bld-msg').textContent = msg;
    Array.prototype.forEach.call(document.querySelectorAll('[data-bsp]'), function (b) { b.classList.toggle('on', +b.getAttribute('data-bsp') === BLD.sp); });
  }
  function montarBld() {
    $('bld-btn').onclick = function () { BLD.on = !BLD.on; BLD.play = BLD.on; BLD.t = 0; if (BLD.on) { auto = false; $('auto').classList.remove('on'); $('auto').setAttribute('aria-pressed', 'false'); } pedir(); bldUI(); setTimeout(function () { bldUI(); dibujar(); }, 60); };
    $('bld-play').onclick = function () { if (BLD.t >= 1) BLD.t = 0; BLD.play = !BLD.play; bldUI(); };
    $('bld-t').oninput = function () { BLD.play = false; BLD.t = (+this.value) / 1000; bldUI(); dibujar(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-bsp]'), function (b) { b.onclick = function () { BLD.sp = +b.getAttribute('data-bsp'); bldUI(); }; });
  }

  /* ---------- registro amable antes de descargar el modelo ---------- */
  var LEAD = { wa: '523332480698', correo: 'tratakceramics@gmail.com', ls: 'tk-traka-lead', origen: 'traka-3d' };
  var WA_MSG = 'Hola, probé el software de modelado Traka y me gustó, quiero aprender a imprimir mi creación';
  var leadPend = null;
  function leadGuardado() { try { return JSON.parse(localStorage.getItem(LEAD.ls) || 'null'); } catch (e) { return null; } }
  function conLead(fn, que) { if (leadGuardado()) { fn(); return; } leadPend = { fn: fn, que: que || '' }; abrirLead(); }
  function abrirLead() {
    var m = $('lead'); $('lead-form').hidden = false; $('lead-ok').hidden = true; $('lead-err').textContent = ''; m.hidden = false; document.body.style.overflow = 'hidden';
    setTimeout(function () { $('l-nombre').focus(); }, 50);
  }
  function cerrarLead() { $('lead').hidden = true; document.body.style.overflow = ''; leadPend = null; }
  function enviarLead(d) {
    var datos = { _subject: 'Traka · nuevo registro · ' + d.nombre, _template: 'table', _captcha: 'false', nombre: d.nombre, whatsapp: d.tel, interes: d.interes, descarga: d.que, origen: LEAD.origen, fecha: new Date().toLocaleString('es-MX') };
    try { fetch('https://formsubmit.co/ajax/' + LEAD.correo, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(datos) }).catch(function () {}); } catch (e) {}
  }
  function montarLead() {
    var wa = 'https://wa.me/' + LEAD.wa + '?text=' + encodeURIComponent(WA_MSG);
    $('lead-wa').href = wa; $('cta-wa').href = wa;
    $('lead-x').onclick = cerrarLead; $('lead-cerrar').onclick = cerrarLead;
    $('lead').addEventListener('click', function (e) { if (e.target === $('lead')) cerrarLead(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('lead').hidden) cerrarLead(); });
    $('lead-form').onsubmit = function (e) {
      e.preventDefault(); var err = $('lead-err');
      if ($('l-web').value) return;
      var nombre = $('l-nombre').value.trim(), tel = $('l-tel').value.replace(/[^\d+]/g, '');
      if (nombre.length < 2) { err.textContent = 'Dinos cómo te llamas.'; $('l-nombre').focus(); return; }
      if (tel.replace(/\D/g, '').length < 10) { err.textContent = 'Déjanos tu WhatsApp con 10 dígitos para mandarte la descarga y novedades.'; $('l-tel').focus(); return; }
      var d = { nombre: nombre, tel: tel, interes: $('l-interes').value, que: leadPend ? leadPend.que : '' };
      try { localStorage.setItem(LEAD.ls, JSON.stringify({ nombre: nombre, t: Date.now() })); } catch (x) {}
      enviarLead(d);
      var fn = leadPend && leadPend.fn; leadPend = null;
      $('lead-form').hidden = true; $('lead-ok').hidden = false; $('lead-nom').textContent = nombre.split(' ')[0];
      if (fn) setTimeout(fn, 200);
    };
  }

  /* ---------- UI: sliders y enlaces ---------- */
  var sync = [];
  function slider(parent, key, label, min, max, step, unit) {
    var d = document.createElement('div'); d.className = 'ctl'; var idx = null;
    if (/^prof\d+$/.test(key)) { idx = +key.slice(4); key = 'prof'; }
    d.innerHTML = '<label>' + label + '<output></output></label><input type="range" min="' + min + '" max="' + max + '" step="' + step + '">';
    var inp = d.querySelector('input'), out = d.querySelector('output');
    function pon() { if (idx != null && S.prof[idx] == null) return; var v = idx == null ? S[key] : S.prof[idx]; inp.value = v; out.textContent = v + unit; }
    inp.addEventListener('input', function () {
      var v = parseFloat(inp.value); out.textContent = v + unit;
      if (idx == null) S[key] = v; else { S.prof[idx] = v; S.pre = 'custom'; $('pre').value = 'custom'; }
      if (key === 'prx' || key === 'pry') maskSucia = true;
      pedir();
    });
    if (idx != null) pon.prof = true;
    parent.appendChild(d); sync.push(pon); pon();
  }
  function enlazar(id, key, tipo) {
    var el = $(id); if (!el) return;
    function pon() { if (tipo === 'chk') el.checked = !!S[key]; else el.value = (S[key] == null || (S[key] === 0 && tipo === 'numv')) ? '' : S[key]; }
    el.addEventListener(tipo === 'sel' || tipo === 'chk' ? 'change' : 'input', function () {
      if (tipo === 'chk') S[key] = el.checked;
      else if (tipo === 'num') S[key] = parseFloat(el.value) || 0;
      else if (tipo === 'numv') S[key] = Math.max(0, parseFloat(el.value) || 0);
      else S[key] = el.value;
      if (key === 'capa') S.capa = Math.max(0.1, S.capa || 1);
      if (key === 'pinv') maskSucia = true;
      if (key === 'picos' || key === 'picosSuave') PW = null;
      pedir();
    });
    sync.push(pon); pon();
  }

  /* ---------- editores de forma (base y boca) ---------- */
  var EDS = {};
  function montarEditor(host, key, titulo, otro) {
    var w = document.createElement('div'); w.className = 'ed';
    w.innerHTML = '<b class="edt">' + titulo + '</b><canvas width="300" height="300" class="edc"></canvas>' +
      '<div class="vbar"><button type="button" class="b on" data-m="mov">✋ Mover</button><button type="button" class="b" data-m="dib">✏️ Dibujar</button><button type="button" class="b" data-a="mas">＋ punto</button><button type="button" class="b" data-a="menos">－ punto</button><button type="button" class="b" data-a="suave"></button><button type="button" class="b" data-a="igual">= ' + otro[1] + '</button></div>' +
      '<div class="vbar pre"></div>';
    host.appendChild(w);
    var ed = { key: key, cv: w.querySelector('canvas'), sel: 0, modo: 'mov', stroke: null, w: w, drag: null }; ed.ctx = ed.cv.getContext('2d'); EDS[key] = ed;
    var pre = w.querySelector('.pre');
    Object.keys(FORMAS).forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.className = 'b ch'; b.textContent = FORMAS[k][0]; b.onclick = function () { S[key] = refrescar(forma(k)); ed.sel = 0; todo(); }; pre.appendChild(b); });
    var CX = 150, R = 118;
    function xy(e) { var r = ed.cv.getBoundingClientRect(), px = (e.clientX - r.left) * 300 / r.width, py = (e.clientY - r.top) * 300 / r.height; return [px, py, (px - CX) / R, (CX - py) / R]; }
    ed.cv.addEventListener('pointerdown', function (e) {
      ed.cv.setPointerCapture(e.pointerId); var p = xy(e), sh = S[key];
      if (ed.modo === 'dib') { ed.stroke = [[p[2], p[3]]]; ed.drag = -2; }
      else {
        var best = -1, bd = 24; sh.v.forEach(function (v, i) { var d = Math.hypot(CX + v[0] * R - p[0], CX - v[1] * R - p[1]); if (d < bd) { bd = d; best = i; } });
        if (best >= 0) { ed.sel = best; ed.drag = best; } else ed.drag = -1;
      }
      dibujaEd(ed);
    });
    ed.cv.addEventListener('pointermove', function (e) {
      if (ed.drag == null || ed.drag === -1) return; var p = xy(e);
      if (ed.drag === -2) { ed.stroke.push([p[2], p[3]]); dibujaEd(ed); return; }
      var sh = S[key]; sh.v[ed.drag] = [Math.max(-1.2, Math.min(1.2, p[2])), Math.max(-1.2, Math.min(1.2, p[3]))]; sh.n = 'Personalizada'; refrescar(sh); dibujaEd(ed); pedir();
    });
    function fin() {
      if (ed.drag == null) return;
      if (ed.drag === -2 && ed.stroke && ed.stroke.length > 6) { var f = dibujoAForma(ed.stroke); if (f) { S[key] = refrescar(f); ed.sel = 0; } }
      ed.stroke = null; ed.drag = null; dibujaEd(ed); pedir();
    }
    ed.cv.addEventListener('pointerup', fin); ed.cv.addEventListener('pointercancel', fin);
    w.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var m = b.getAttribute('data-m'), a = b.getAttribute('data-a'), sh = S[key];
      if (m) { ed.modo = m; Array.prototype.forEach.call(w.querySelectorAll('[data-m]'), function (x) { x.classList.toggle('on', x === b); }); return; }
      if (a === 'suave') { sh.s = !sh.s; sh.n = 'Personalizada'; }
      else if (a === 'mas') { var i = ed.sel % sh.v.length, A = sh.v[i], B = sh.v[(i + 1) % sh.v.length]; sh.v.splice(i + 1, 0, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]); ed.sel = i + 1; sh.n = 'Personalizada'; }
      else if (a === 'menos') { if (sh.v.length > 3) { sh.v.splice(ed.sel % sh.v.length, 1); ed.sel = 0; sh.n = 'Personalizada'; } }
      else if (a === 'igual') { S[key] = refrescar({ v: S[otro[0]].v.map(function (p) { return p.slice(); }), s: S[otro[0]].s, n: S[otro[0]].n }); }
      refrescar(S[key]); todo();
    });
  }
  function dibujaEd(ed) {
    var x = ed.ctx, CX = 150, R = 118, sh = S[ed.key], L = polilinea(sh);
    x.fillStyle = '#f4f0fb'; x.fillRect(0, 0, 300, 300); x.strokeStyle = 'rgba(109,73,184,.22)'; x.lineWidth = 1;
    [1, 0.66, 0.33].forEach(function (r) { x.beginPath(); x.arc(CX, CX, R * r, 0, 7); x.stroke(); });
    x.beginPath(); x.moveTo(CX, 10); x.lineTo(CX, 290); x.moveTo(10, CX); x.lineTo(290, CX); x.stroke();
    x.beginPath(); L.forEach(function (p, i) { var X = CX + p[0] * R, Y = CX - p[1] * R; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.closePath();
    x.fillStyle = 'rgba(109,73,184,.18)'; x.fill(); x.strokeStyle = '#6d49b8'; x.lineWidth = 2.5; x.stroke();
    sh.v.forEach(function (p, i) { x.beginPath(); x.arc(CX + p[0] * R, CX - p[1] * R, 8, 0, 7); x.fillStyle = i === ed.sel ? '#ff5a7a' : '#fff'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#6d49b8'; x.stroke(); });
    if (ed.stroke && ed.stroke.length) { x.beginPath(); ed.stroke.forEach(function (p, i) { var X = CX + p[0] * R, Y = CX - p[1] * R; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.strokeStyle = '#ff5a7a'; x.lineWidth = 3; x.stroke(); }
    ed.w.querySelector('[data-a=suave]').textContent = 'Esquinas: ' + (sh.s ? 'suaves' : 'vivas');
    ed.w.querySelector('.edt').textContent = (ed.key === 'sb' ? 'Base (abajo)' : 'Boca (arriba)') + ' · ' + (sh.n || 'Personalizada');
  }
  function mini(x, sh, cx, cy, r) {
    var L = polilinea(sh); x.beginPath(); L.forEach(function (p, i) { var X = cx + p[0] * r, Y = cy - p[1] * r; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.closePath(); x.fillStyle = 'rgba(109,73,184,.2)'; x.fill(); x.strokeStyle = '#6d49b8'; x.lineWidth = 4; x.stroke();
  }

  /* ---------- lienzo del patrón propio ---------- */
  function montarMask() {
    var c = $('pm'); if (!c) return; var x = c.getContext('2d'), goma = false, dib = false, last = null;
    x.fillStyle = '#fff'; x.fillRect(0, 0, MW, MH);
    function cargar(src) { var im = new Image(); im.onload = function () { x.fillStyle = '#fff'; x.fillRect(0, 0, MW, MH); x.drawImage(im, 0, 0, MW, MH); maskSucia = true; pedir(); }; im.src = src; }
    if (S.mask) cargar(S.mask);
    function xy(e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) * MW / r.width, (e.clientY - r.top) * MH / r.height]; }
    c.addEventListener('pointerdown', function (e) { c.setPointerCapture(e.pointerId); dib = true; last = xy(e); trazo(last, last); });
    c.addEventListener('pointermove', function (e) { if (!dib) return; var p = xy(e); trazo(last, p); last = p; });
    function fin() { if (!dib) return; dib = false; S.mask = c.toDataURL('image/png'); maskSucia = true; pedir(); }
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
    function trazo(a, b) { x.strokeStyle = goma ? '#fff' : '#000'; x.lineWidth = parseFloat($('pm-br').value) || 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); maskSucia = true; }
    $('pm-goma').onclick = function () { goma = !goma; this.classList.toggle('on', goma); };
    $('pm-borrar').onclick = function () { x.fillStyle = '#fff'; x.fillRect(0, 0, MW, MH); S.mask = null; maskSucia = true; pedir(); };
    function cargarImg(src, cb) { if (!src) { IMG = null; return; } var im = new Image(); im._src = src; im.onload = function () { IMG = im; maskSucia = true; if (cb) cb(); pedir(); }; im.src = src; }
    function ajustar() {
      if (!IMG) return; var ph = S.H / S.pry, pw = Math.PI * S.D / S.prx, ar = IMG.naturalWidth / IMG.naturalHeight;
      S.pesc = Math.max(5, Math.round(100 * Math.min(1, pw / (ph * ar)))); S.pasp = 100; S.pdx = 50; S.pdy = 50; S.prot = 0; S.pskew = 0; S.pmir = false; sync.forEach(function (f) { f(); }); maskSucia = true; pedir();
    }
    $('pm-file').onchange = function () {
      var f = this.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () { var im = new Image(); im.onload = function () {
        var sc = Math.min(1, 640 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * sc), h = Math.round(im.naturalHeight * sc), cc = document.createElement('canvas'); cc.width = w; cc.height = h;
        var g = cc.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); S.img = cc.toDataURL('image/jpeg', 0.85); IMG = null; $('pm-img').hidden = false; cargarImg(S.img, ajustar);
      }; im.src = r.result; }; r.readAsDataURL(f); this.value = '';
    };
    $('pi-fit').onclick = ajustar; $('pi-cen').onclick = function () { S.pdx = 50; S.pdy = 50; sync.forEach(function (f) { f(); }); maskSucia = true; pedir(); };
    $('pi-quitar').onclick = function () { S.img = null; IMG = null; $('pm-img').hidden = true; maskSucia = true; pedir(); };
    var pv = $('pv'), arr = null;
    pv.addEventListener('pointerdown', function (e) { if (!IMG) return; pv.setPointerCapture(e.pointerId); arr = [e.clientX, e.clientY]; });
    pv.addEventListener('pointermove', function (e) { if (!arr) return; var r = pv.getBoundingClientRect(); S.pdx = Math.max(0, Math.min(100, S.pdx + (e.clientX - arr[0]) / r.width * 100)); S.pdy = Math.max(0, Math.min(100, S.pdy + (e.clientY - arr[1]) / r.height * 100)); arr = [e.clientX, e.clientY]; sync.forEach(function (f) { f(); }); maskSucia = true; pedir(); });
    pv.addEventListener('pointerup', function () { arr = null; }); pv.addEventListener('pointercancel', function () { arr = null; });
    if (S.img) cargarImg(S.img);
    sync.push(function () { $('pm-img').hidden = !S.img; if (S.img) { if (!IMG || IMG._src !== S.img) cargarImg(S.img); } else IMG = null; maskSucia = true; });
    sync.push(function () { if (S.mask) cargar(S.mask); else { x.fillStyle = '#fff'; x.fillRect(0, 0, MW, MH); maskSucia = true; } });
  }

  /* ---------- modo unilínea: lienzo de dibujo ---------- */

  /* ---------- curvas matemáticas de un solo trazo ---------- */
  function lsys(ax, rules, it, ang, h0) {
    var t = ax, i, x = 0, y = 0, h = h0 || 0, P = [[0, 0]];
    for (i = 0; i < it; i++) t = t.replace(/./g, function (c) { return rules[c] || c; });
    for (i = 0; i < t.length; i++) { var c = t[i]; if (c === 'F' || c === 'A' || c === 'B') { x += Math.cos(h); y += Math.sin(h); P.push([x, y]); } else if (c === '+') h += ang; else if (c === '-') h -= ang; }
    return P;
  }
  function mcd(a, b) { return b ? mcd(b, a % b) : a; }
  var MATH = {
    rosa: ['Rosa polar (mandala de pétalos)', [['Pétalos (n)', 1, 12, 5], ['Divisor (d)', 1, 7, 1]], function (a, b) {
      var P = [], N = 1400, k = a / b, t; for (t = 0; t <= N; t++) { var th = TAU * b * t / N, r = Math.cos(k * th); P.push([r * Math.cos(th), r * Math.sin(th)]); } return { p: P, c: true };
    }],
    lissajous: ['Lissajous (nudos de onda)', [['Frecuencia en X', 1, 9, 3], ['Frecuencia en Y', 1, 9, 2], ['Fase (°)', 0, 90, 30]], function (a, b, c) {
      var P = [], N = 1400, t, f = c * Math.PI / 180; for (t = 0; t <= N; t++) { var th = TAU * t / N; P.push([Math.sin(a * th + f), Math.sin(b * th)]); } return { p: P, c: true };
    }],
    spiro: ['Spirógrafo (hipotrocoide)', [['Dientes del aro (R)', 3, 12, 8], ['Dientes de la rueda (r)', 1, 11, 3], ['Brazo del lápiz (%)', 10, 150, 80]], function (a, b, c) {
      var R = a, r = Math.min(b, R - 1), d = r * c / 100, P = [], N = 2400, g = mcd(R, r), T = TAU * r / g, t;
      for (t = 0; t <= N; t++) { var th = T * t / N; P.push([(R - r) * Math.cos(th) + d * Math.cos((R - r) / r * th), (R - r) * Math.sin(th) - d * Math.sin((R - r) / r * th)]); } return { p: P, c: true };
    }],
    espiral: ['Espiral (de Arquímedes a logarítmica)', [['Vueltas', 1, 10, 4], ['Crecimiento (0 = pareja)', 0, 40, 0]], function (a, b) {
      var P = [], N = 160 * a, g = b / 8, t; for (t = 0; t <= N; t++) { var u = t / N, r = g < 0.05 ? u : (Math.exp(g * u * 4) - 1) / (Math.exp(g * 4) - 1); P.push([r * Math.cos(TAU * a * u), r * Math.sin(TAU * a * u)]); } return { p: P, c: false };
    }],
    aurea: ['Espiral áurea (Fibonacci)', [['Cuartos de vuelta', 3, 12, 9]], function (a) {
      var P = [[0, 0]], f = [1, 1], i, h = 0, x = 0, y = 0, k; for (i = 2; i < a; i++) f.push(f[i - 1] + f[i - 2]);
      for (i = 0; i < a; i++) { var R = f[i], cx = x + R * Math.cos(h + Math.PI / 2), cy = y + R * Math.sin(h + Math.PI / 2); for (k = 1; k <= 24; k++) { var ph = h - Math.PI / 2 + (Math.PI / 2) * k / 24; P.push([cx + R * Math.cos(ph), cy + R * Math.sin(ph)]); } x = P[P.length - 1][0]; y = P[P.length - 1][1]; h += Math.PI / 2; }
      return { p: P, c: false };
    }],
    estrella: ['Estrella {n/k} (polígono estrellado)', [['Puntas (n)', 3, 16, 7], ['Salto (k)', 1, 7, 3]], function (a, b) {
      var k = Math.max(1, Math.min(b, Math.floor((a - 1) / 2))), g = mcd(a, k), m = a / g, P = [], j; for (j = 0; j <= m; j++) { var th = -Math.PI / 2 + TAU * j * k / a; P.push([Math.cos(th), Math.sin(th)]); } return { p: P, c: true };
    }],
    koch: ['Copo de Koch (fractal)', [['Iteraciones', 0, 4, 3]], function (a) { return { p: lsys('F--F--F', { F: 'F+F--F+F' }, a, Math.PI / 3), c: true }; }],
    hilbert: ['Curva de Hilbert (rellena el plano)', [['Orden', 1, 5, 3]], function (a) { return { p: lsys('A', { A: '-BF+AFA+FB-', B: '+AF-BFB-FA+' }, a, Math.PI / 2), c: false }; }],
    dragon: ['Curva del dragón (fractal)', [['Iteraciones', 4, 12, 9]], function (a) { return { p: lsys('FX', { X: 'X+YF+', Y: '-FX-Y' }, a, Math.PI / 2), c: false }; }],
    sierpinski: ['Triángulo de Sierpinski (flecha)', [['Iteraciones', 1, 7, 5]], function (a) { return { p: lsys('A', { A: 'B-A-B', B: 'A+B+A' }, a, Math.PI / 3), c: false }; }]
  };
  function rdpN(P, eps) {
    if (P.length < 3) return P.slice();
    function r(a, b, out) {
      var A = P[a], B = P[b], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-9, mi = -1, md = 0, i;
      for (i = a + 1; i < b; i++) { var d = Math.abs(dx * (P[i][1] - A[1]) - dy * (P[i][0] - A[0])) / L; if (d > md) { md = d; mi = i; } }
      if (md > eps && mi > 0) { r(a, mi, out); r(mi, b, out); } else out.push(P[a]);
    }
    var out = []; r(0, P.length - 1, out); out.push(P[P.length - 1]); return out;
  }
  function trazosLin() {
    var out = [], st = S.linS.length ? S.linS : [0], i; for (i = 0; i < st.length; i++) { var a = st[i], b = i + 1 < st.length ? st[i + 1] : S.linP.length; if (b > a) out.push(S.linP.slice(a, b)); } return out;
  }
  function fijaTrazos(L) {
    var P = [], St = [], i; L.forEach(function (t) { if (t.length) { St.push(P.length); t.forEach(function (q) { P.push(q); }); } });
    S.linP = P.map(function (q) { return [+Math.max(0, Math.min(1, q[0])).toFixed(4), +Math.max(0, Math.min(1, q[1])).toFixed(4)]; }); S.linS = St.length ? St : [];
  }
  function montarLinea() {
    var c = $('ln'), W = 360, dib = false, modoLn = 'dib', sel = -1, arr = false, ultTap = 0, ultIdx = -1, mt = { live: false }, ultimo = null;
    c.width = W; c.height = W;
    function dibuja() {
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.strokeStyle = 'rgba(36,31,24,.08)'; x.lineWidth = 1;
      for (var i = 1; i < 10; i++) { x.beginPath(); x.moveTo(i * W / 10, 0); x.lineTo(i * W / 10, W); x.stroke(); x.beginPath(); x.moveTo(0, i * W / 10); x.lineTo(W, i * W / 10); x.stroke(); }
      x.strokeStyle = 'rgba(109,73,184,.22)'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, W); x.moveTo(0, W / 2); x.lineTo(W, W / 2); x.stroke(); x.setLineDash([]);
      if (S.linP.length < 2) { x.fillStyle = 'rgba(36,31,24,.45)'; x.font = '16px system-ui'; x.textAlign = 'center'; x.fillText('Dibuja aquí con el dedo o el mouse', W / 2, W / 2); x.textAlign = 'left'; }
      x.lineCap = 'round'; x.lineJoin = 'round';
      if (S.linP.length > 1) {
        x.strokeStyle = 'rgba(36,31,24,.25)'; x.lineWidth = 1.2; x.beginPath(); S.linP.forEach(function (q, k) { if (k) x.lineTo(q[0] * W, q[1] * W); else x.moveTo(q[0] * W, q[1] * W); }); x.stroke();
        var L = lineaMM(), pw = Math.max(2, S.lg / L.sc * W);
        function px(q) { return [(q[0] / L.sc + L.cx) * W, (-q[1] / L.sc + L.cy) * W]; }
        x.strokeStyle = 'rgba(109,73,184,.55)'; x.lineWidth = pw; x.beginPath(); L.pts.forEach(function (q, k) { var a = px(q); if (k) x.lineTo(a[0], a[1]); else x.moveTo(a[0], a[1]); }); if (L.closed) x.closePath(); x.stroke();
        x.strokeStyle = '#6d49b8'; x.lineWidth = 1.5; x.beginPath(); L.pts.forEach(function (q, k) { var a = px(q); if (k) x.lineTo(a[0], a[1]); else x.moveTo(a[0], a[1]); }); if (L.closed) x.closePath(); x.stroke();
        var a0 = px(L.pts[0]), a1 = px(L.pts[L.pts.length - 1]);
        x.fillStyle = '#1fa855'; x.beginPath(); x.arc(a0[0], a0[1], 5, 0, TAU); x.fill(); if (!L.closed) { x.fillStyle = '#d33'; x.beginPath(); x.arc(a1[0], a1[1], 5, 0, TAU); x.fill(); }
      }
      if (modoLn === 'nod') {
        x.strokeStyle = 'rgba(36,31,24,.55)'; x.lineWidth = 1.2; x.beginPath(); S.linP.forEach(function (q, k) { if (k && S.linS.indexOf(k) < 0) x.lineTo(q[0] * W, q[1] * W); else x.moveTo(q[0] * W, q[1] * W); }); x.stroke();
        S.linP.forEach(function (q, k) { x.fillStyle = k === sel ? '#ff8a00' : '#fff'; x.strokeStyle = k === sel ? '#b35c00' : '#241f18'; x.lineWidth = 1.5; x.beginPath(); x.arc(q[0] * W, q[1] * W, k === sel ? 7 : 4.5, 0, TAU); x.fill(); x.stroke(); });
      }
    }
    function pos(e) { var r = c.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; }
    c.addEventListener('pointerdown', function (e) { mt.live = false; if (modoLn === 'nod') { nodDown(e); return; } c.setPointerCapture(e.pointerId); dib = true; S.linS.push(S.linP.length); S.linP.push(pos(e)); dibuja(); });
    c.addEventListener('pointermove', function (e) { if (modoLn === 'nod') { nodMove(e); return; } if (!dib || S.linP.length > 4900) return; var p = pos(e), l = S.linP[S.linP.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 0.005) return; S.linP.push(p); dibuja(); pedir(); });
    function fin() { if (modoLn === 'nod') { nodUp(); return; } if (!dib) return; dib = false; S.linP = S.linP.map(function (q) { return [+q[0].toFixed(4), +q[1].toFixed(4)]; }); dibuja(); pedir(); }
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);

    function snapP(p) { if (!$('ln-snap') || !$('ln-snap').checked) return p; return [Math.round(p[0] * 20) / 20, Math.round(p[1] * 20) / 20]; }
    function esInicio(k) { return S.linS.indexOf(k) >= 0; }
    function nodDown(e) {
      var p = pos(e), th = 16 / c.getBoundingClientRect().width, best = -1, bd = 9, k, now = Date.now();
      for (k = 0; k < S.linP.length; k++) { var d = Math.hypot(S.linP[k][0] - p[0], S.linP[k][1] - p[1]); if (d < th && d < bd) { bd = d; best = k; } }
      if (best >= 0) {
        if (best === ultIdx && now - ultTap < 380) { borraNodo(best); sel = -1; ultIdx = -1; dibuja(); pedir(); return; }
        ultIdx = best; ultTap = now; sel = best; arr = true; c.setPointerCapture(e.pointerId); dibuja(); return;
      }
      var bs = -1, bq = null; bd = 12 / c.getBoundingClientRect().width;
      for (k = 0; k + 1 < S.linP.length; k++) {
        if (esInicio(k + 1)) continue;
        var a = S.linP[k], b = S.linP[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)), q = [a[0] + t * dx, a[1] + t * dy], dd = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (dd < bd) { bd = dd; bs = k; bq = q; }
      }
      if (bs >= 0) { insertaNodo(bs + 1, snapP(bq)); sel = bs + 1; arr = true; c.setPointerCapture(e.pointerId); dibuja(); pedir(); } else { sel = -1; dibuja(); }
    }
    function nodMove(e) { if (!arr || sel < 0) return; S.linP[sel] = snapP(pos(e)); dibuja(); pedir(); }
    function nodUp() { if (!arr) return; arr = false; if (sel >= 0) S.linP[sel] = [+S.linP[sel][0].toFixed(4), +S.linP[sel][1].toFixed(4)]; dibuja(); pedir(); }
    function insertaNodo(i, q) { S.linP.splice(i, 0, q); S.linS = S.linS.map(function (v) { return v >= i ? v + 1 : v; }); }
    function borraNodo(i) { if (S.linP.length <= 2) return; S.linP.splice(i, 1); S.linS = S.linS.map(function (v) { return v > i ? v - 1 : v; }).filter(function (v, k, A) { return v < S.linP.length && A.indexOf(v) === k; }); if (S.linS.length && S.linS[0] !== 0) S.linS.unshift(0); }
    function entraNodos() { fijaTrazos(trazosLin().map(function (t) { return t.length > 90 ? rdpN(t, 0.004) : t; })); sel = -1; pedir(); }
    function modoEd(m) {
      modoLn = m; sel = -1; arr = false; $('ed-dib').classList.toggle('on', m === 'dib'); $('ed-nod').classList.toggle('on', m === 'nod'); $('ed-dib').setAttribute('aria-pressed', m === 'dib'); $('ed-nod').setAttribute('aria-pressed', m === 'nod');
      $('ed-nodtools').hidden = m !== 'nod'; c.style.cursor = m === 'nod' ? 'default' : 'crosshair';
      if (m === 'nod') entraNodos(); dibuja();
    }
    $('ed-dib').onclick = function () { modoEd('dib'); }; $('ed-nod').onclick = function () { modoEd('nod'); };
    $('ed-del').onclick = function () { if (sel >= 0) { borraNodo(sel); sel = -1; dibuja(); pedir(); } };
    $('ed-sub').onclick = function () {
      var out = trazosLin().map(function (t) { var o = [], k; for (k = 0; k < t.length; k++) { o.push(t[k]); if (k + 1 < t.length) o.push([(t[k][0] + t[k + 1][0]) / 2, (t[k][1] + t[k + 1][1]) / 2]); } return o; });
      if (out.reduce(function (n, t) { return n + t.length; }, 0) > 4900) return; fijaTrazos(out); sel = -1; dibuja(); pedir();
    };
    $('ed-simp').onclick = function () { fijaTrazos(trazosLin().map(function (t) { return rdpN(t, 0.008); })); sel = -1; dibuja(); pedir(); };
    $('ln-undo').onclick = function () { if (!S.linS.length) return; var st = S.linS.pop(); S.linP.length = st; dibuja(); pedir(); };
    $('ln-clear').onclick = function () { S.linP = []; S.linS = []; dibuja(); pedir(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-gen]'), function (b) { b.onclick = function () { mt.live = false; sel = -1; cargarGen(b.getAttribute('data-gen'), { nombre: undefined }); }; });
    [['lsize', 'Tamaño: largo máximo (mm)', 20, 170, 1, ' mm'], ['lh', 'Alto de la pieza (mm)', 1, 150, 1, ' mm'], ['lg', 'Grosor del cordón (mm)', 1, 12, 0.5, ' mm'], ['lsuav', 'Suavizado del trazo', 0, 12, 1, ''], ['lz', 'Fondo ondulado: altura de la onda (0 = plano)', 0, 15, 0.5, ' mm'], ['lzp', 'Fondo ondulado: largo de cada onda', 10, 150, 1, ' mm']].forEach(function (q) { slider($('c-lin'), q[0], q[1], q[2], q[3], q[4], q[5]); });

    function respaldo() { ultimo = { P: S.linP.map(function (q) { return q.slice(); }), S: S.linS.slice(), c: S.lcerr }; $('sy-undo').disabled = false; }
    function baseSim() { var A = []; trazosLin().forEach(function (t) { A = A.concat(t); }); return rdpN(A, 0.0015); }
    function rotar(P, a) { var ca = Math.cos(a), sa = Math.sin(a); return P.map(function (q) { var x = q[0] - 0.5, y = q[1] - 0.5; return [0.5 + x * ca - y * sa, 0.5 + x * sa + y * ca]; }); }
    function espX(P) { return P.map(function (q) { return [1 - q[0], q[1]]; }); }
    function espY(P) { return P.map(function (q) { return [q[0], 1 - q[1]]; }); }
    function aplicaSim(tipo) {
      if (S.linP.length < 2) return; respaldo();
      var B = baseSim(), n = +$('sy-n').value, R = [], k, cerr = S.lcerr;
      if (tipo === 'vx') R = B.concat(espX(B).reverse());
      else if (tipo === 'vy') R = B.concat(espY(B).reverse());
      else if (tipo === 'rot') { for (k = 0; k < n; k++) R = R.concat(rotar(B, TAU * k / n)); cerr = true; }
      else { for (k = 0; k < n; k++) { R = R.concat(rotar(B, TAU * k / n), rotar(espX(B).reverse(), TAU * k / n)); } cerr = true; }
      var eps = 0.0015; while (R.length > 4800 && eps < 0.05) { eps *= 1.6; R = rdpN(R, eps); }
      fijaTrazos([R]); S.lcerr = cerr; mt.live = false; sel = -1; sync.forEach(function (f) { f(); }); pedir();
    }
    $('sy-vx').onclick = function () { aplicaSim('vx'); }; $('sy-vy').onclick = function () { aplicaSim('vy'); };
    $('sy-rot').onclick = function () { aplicaSim('rot'); }; $('sy-pet').onclick = function () { aplicaSim('pet'); };
    $('sy-n').oninput = function () { $('sy-no').textContent = this.value; };
    $('sy-undo').disabled = true;
    $('sy-undo').onclick = function () { if (!ultimo) return; S.linP = ultimo.P; S.linS = ultimo.S; S.lcerr = ultimo.c; ultimo = null; this.disabled = true; sync.forEach(function (f) { f(); }); pedir(); };
    var mtS = $('mt-tipo'), mtP = $('mt-ps');
    Object.keys(MATH).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = MATH[k][0]; mtS.appendChild(o); });
    function mtPon() {
      var d = MATH[mtS.value]; mtP.innerHTML = '';
      d[1].forEach(function (q, i) {
        var w = document.createElement('div'); w.className = 'ctl'; w.innerHTML = '<label>' + q[0] + '<output>' + q[3] + '</output></label><input type="range" min="' + q[1] + '" max="' + q[2] + '" step="1" value="' + q[3] + '" data-i="' + i + '">';
        w.querySelector('input').oninput = function () { w.querySelector('output').textContent = this.value; if (mt.live) mtGen(); };
        mtP.appendChild(w);
      });
    }
    function mtGen() {
      var d = MATH[mtS.value], v = Array.prototype.map.call(mtP.querySelectorAll('input'), function (i) { return +i.value; }), g = d[2].apply(null, v);
      if (g.p.length > 4800) g.p = rdpN(g.p, 0.0008 * Math.max(1, g.p.length / 4000));
      S.linP = ajusta01(g.p); S.linS = [0]; S.lcerr = g.c; if (!S.lsuav || S.lsuav > 3) S.lsuav = 2; sel = -1; mt.live = true; sync.forEach(function (f) { f(); }); pedir();
    }
    mtS.onchange = function () { mtPon(); mt.live = false; };
    $('mt-go').onclick = function () { if (modoLn === 'nod') modoEd('dib'); mtGen(); };
    mtPon();
    enlazar('lcerr', 'lcerr', 'chk');
    $('modo-v').onclick = function () { S.modo = 'vasija'; sync.forEach(function (f) { f(); }); pedir(); };
    $('modo-l').onclick = function () { S.modo = 'linea'; if (S.linP.length < 2) { var g = GEN.logo[1](Math.random); S.linP = ajusta01(g.p); S.linS = [0]; S.lcerr = g.c; S.lsuav = g.s || 5; } sync.forEach(function (f) { f(); }); pedir(); };
    sync.push(dibuja); sync.push(function () { dibuja(); }); dibuja();
    window.__dibujaLn = dibuja;
  }

  /* ---------- método THEY (Cuevas y Pugliese, 2020, p. 23) ---------- */
  function theyAnalisis() {
    var N = 40, w = [], i, H = S.H;
    for (i = 0; i <= N; i++) w.push(rmaxT(i / N));
    var base = w[0], top = w[N], mx = Math.max.apply(null, w), im = w.indexOf(mx), grow = 0;
    for (i = 0; i < N; i++) { var dr = w[i + 1] - w[i]; if (dr > 0) { var an = Math.atan2(dr, H / N) * 180 / Math.PI; if (an > grow) grow = an; } }
    if (grow < 1) return { t: 'Sin voladizo', o: 0, txt: 'Tu pieza no se ensancha hacia arriba: no hay voladizos que resolver. Imprímela como se modeló.' };
    if (top >= base * 1.03 && im >= N * 0.9) {
      if (grow <= 30) return { t: 'Tipo Y', o: 0, txt: 'Se ensancha hacia arriba de forma suave (≈ inclinación máxima de ' + f1(grow) + '°). Según THEY, la forma Y es la más inclinada que se imprime sin soportes: puedes imprimirla como está o girarla 180° para tener mejor contacto con la cama.' };
      return { t: 'Tipo T', o: 180, txt: 'Se ensancha hacia arriba con ' + f1(grow) + '° de voladizo (≈ forma T): necesita soportes. Según THEY se resuelve girándola 180° en el plano XZ.' };
    }
    return { t: 'Tipo E', o: 90, txt: 'Tiene un abultamiento intermedio con ' + f1(grow) + '° de voladizo (≈ forma E): pide soportes intermedios. Según THEY se resuelve girándola 90° en el plano XZ. En arcilla comprueba que la parte baja aguante su peso.' };
  }

  /* ---------- panel, alertas, ficha ---------- */
  var TRANS = { lineal: 'Lineal', suave: 'Suave', tarde: 'Tardía', pronto: 'Temprana' };
  var TEXS = { lisa: 'Lisa', estrias: 'Estrías verticales', ondas: 'Ondas horizontales', espiral: 'Espiral', rombos: 'Rombos', rugosa: 'Rugosa', capas: 'Capas visibles', coral: 'Coral', manchas: 'Manchas', laberinto: 'Laberinto', cuentas: 'Cuentas', escamas: 'Escamas', picos: 'Picos', patron: 'Patrón propio', celdas: 'Celdas (burbujas)', grietas: 'Barro agrietado', panal: 'Panal', malla: 'Malla de cuerdas', cesta: 'Cestería', dunas: 'Dunas', corteza: 'Corteza', lagrimas: 'Lágrimas', plisado: 'Plisado', espinas: 'Espinas', diamantes: 'Diamantes' };
  function f1(x) { return (Math.round(x * 10) / 10).toString(); }
  function datosLinea() {
    var W = M.bbox[1][0] - M.bbox[0][0], Dp = M.bbox[1][1] - M.bbox[0][1], g = S.dens ? M.volcm3 * S.dens : 0, Lm = lineaMM();
    var L = [
      ['Tipo de modelo', 'Unilínea: un solo trazo continuo (no es vasija)'],
      ['Medidas', f1(W) + ' × ' + f1(Dp) + ' × ' + f1(M.bbox[1][2]) + ' mm (ancho × fondo × alto)'],
      ['Trazo', (Lm.closed ? 'cerrado' : 'abierto') + ' · largo ' + f1(Lm.len / 10) + ' cm · suavizado ' + S.lsuav + ' de 12'],
      ['Cordón y alto', 'cordón de ' + f1(S.lg) + ' mm · ' + f1(S.lh) + ' mm de alto' + (S.lz ? ' · fondo ondulado ' + f1(S.lz) + ' mm cada ' + f1(S.lzp) + ' mm (no plana)' : '')],
      ['Capas', M.capasN + ' capas de ' + f1(S.capa) + ' mm' + (Lm.closed ? ' (espiral continua)' : ' (ida y vuelta, sin cortes)')],
      ['Volumen de material', '≈ ' + f1(M.volcm3) + ' cm³' + (g ? ' · ≈ ' + f1(g) + ' g de pasta' : '')]
    ];
    if (M.path) L.push(['Trayectoria', f1(M.path.len / 1000) + ' m de recorrido']);
    return L;
  }
  function datos() {
    if (S.modo === 'linea') return datosLinea();
    var W = M.bbox[1][0] - M.bbox[0][0], Dp = M.bbox[1][1] - M.bbox[0][1], g = S.dens ? M.volcm3 * S.dens : 0, tx = TEXS[S.tex];
    if (S.tex === 'picos') tx += ' ' + S.picos + (S.picosSuave ? ' (curvos)' : ' (rectos)') + ', desfase ' + S.desf;
    if (S.tex === 'patron') tx += ' (' + (S.pstyle === 'cuentas' ? 'con cuentas' : 'liso') + ')';
    var L = [
      ['Base → boca', (S.sb.n || 'Personalizada') + ' → ' + (S.st.n || 'Personalizada') + ' · transición ' + TRANS[S.trans].toLowerCase()],
      ['Medidas', f1(W) + ' × ' + f1(Dp) + ' × ' + f1(M.bbox[1][2]) + ' mm (ancho × fondo × alto)'],
      ['Silueta', PRESETS[S.pre].n + ' · A–' + String.fromCharCode(64 + S.prof.length) + ': ' + S.prof.join(' / ') + ' %' + (S.suave ? ' (B-spline)' : '')],
      ['Escala X / Y', S.sx + ' % / ' + S.sy + ' %' + (S.tw ? ' · torsión ' + S.tw + '°' : '')],
      ['Pared y base', S.hueco ? f1(S.pared) + ' mm de pared · ' + f1(S.base) + ' mm de base' : 'Pieza maciza'],
      ['Textura', tx + (S.gotas.length ? ' + ' + S.gotas.length + (S.gotas.length === 1 ? ' gota' : ' gotas') + ' (exp.)' : '') + (S.tex === 'lisa' ? '' : ' · relieve ' + f1(S.amp) + ' mm · frecuencia ' + S.frec)]
    ];
    if (S.ondA) L.push(['Capas onduladas', f1(S.ondA) + ' mm × ' + S.ondN + ' ondas' + (S.ondG ? ' · giro ' + S.ondG : '') + ' (impresión no plana)']);
    L.push(['Capas', M.capasN + ' capas de ' + f1(S.capa) + ' mm'], ['Volumen de material', f1(M.volcm3) + ' cm³' + (g ? ' · ≈ ' + f1(g) + ' g de pasta' : '')], ['Voladizo máximo', isNaN(M.voladizo) ? 'n/d (pieza girada 90°; revísalo en tu laminador)' : f1(M.voladizo) + '° desde la vertical']);
    var an = theyAnalisis(), ori = +S.orient || 0;
    L.push(['Método THEY (p. 23)', an.t + ' · orientación: ' + (ori === 0 ? 'como se modeló' : 'girada ' + ori + '° en XZ')]);
    if (M.path) L.push(['Trayectoria', f1(M.path.len / 1000) + ' m en espiral · inclinación máx. ' + f1(M.path.tilt) + '°']);
    return L;
  }
  function panel() {
    var lin = S.modo === 'linea';
    Array.prototype.forEach.call(document.querySelectorAll('[data-m]'), function (el) { el.hidden = el.getAttribute('data-m') !== (lin ? 'l' : 'v'); });
    var nPn = 0; Array.prototype.forEach.call(document.querySelectorAll('details.pn'), function (d) { if (d.hidden) return; var sm = d.querySelector('summary'); if (!sm.getAttribute('data-t')) sm.setAttribute('data-t', sm.textContent.replace(/^\s*\d+b?\s*·\s*/, '')); sm.textContent = nPn + ' · ' + sm.getAttribute('data-t'); nPn++; });
    $('modo-v').classList.toggle('on', !lin); $('modo-l').classList.toggle('on', lin); $('modo-v').setAttribute('aria-pressed', lin ? 'false' : 'true'); $('modo-l').setAttribute('aria-pressed', lin ? 'true' : 'false');
    if (lin && window.__dibujaLn) window.__dibujaLn();
    var L = datos();
    $('fichab').innerHTML = L.map(function (r) { return '<div><b>' + r[0] + ':</b> ' + r[1] + '</div>'; }).join('');
    $('stats').innerHTML = '<b>' + f1(M.bbox[1][0] - M.bbox[0][0]) + ' × ' + f1(M.bbox[1][1] - M.bbox[0][1]) + ' × ' + f1(M.bbox[1][2]) + ' mm</b> · ' + f1(M.volcm3) + ' cm³ · ' + M.n.toLocaleString('es-MX') + ' triángulos';
    var al = [];
    if (lin) {
      var bw0 = M.bbox[1][0] - M.bbox[0][0], bd0 = M.bbox[1][1] - M.bbox[0][1], bh0 = M.bbox[1][2], rel = S.lh / S.lg;
      al.push('Unilínea: ' + (S.lcerr ? 'trazo cerrado, se imprime en espiral continua.' : 'trazo abierto, las capas van y vienen sin cortar la extrusión.') + ' Largo del recorrido: ' + f1(lineaMM().len / 10) + ' cm.');
      if (rel > 8) al.push('La pared es esbelta: ' + f1(S.lh) + ' mm de alto con un cordón de ' + f1(S.lg) + ' mm (' + f1(rel) + ' veces). Con pasta blanda puede torcerse o caer: prueba un cordón más grueso o menos alto.');
      if (S.maq === 'moore1' && (bw0 > MOORE.vol || bd0 > MOORE.vol || bh0 > MOORE.vol)) al.push('Tu pieza mide ' + f1(bw0) + ' × ' + f1(bd0) + ' × ' + f1(bh0) + ' mm y la Moore 1 imprime hasta 180 × 180 × 180 mm (manual). Redúcela.');
      if (+S.orient && S.verPath) al.push('La trayectoria solo se genera con la orientación «como se modeló».');
    } else {
    if (isNaN(M.voladizo)) al.push('Con la pieza girada 90° no calculo el voladizo: revísalo en tu laminador.');
    else if (M.voladizo > 30) al.push('El perfil tiene un voladizo de ' + f1(M.voladizo) + '°. En LDM se suele limitar a cerca de 30° respecto a la vertical (fuente 3); prueba con tu pasta o reduce la inclinación.');
    else al.push('Voladizo máximo ' + f1(M.voladizo) + '°, dentro del límite orientativo de ~30° (fuente 3).');
    if (S.hueco && S.amp > S.pared * 0.6 && S.tex !== 'lisa') al.push('El relieve (' + f1(S.amp) + ' mm) es grande frente a la pared (' + f1(S.pared) + ' mm). Sube la pared o baja el relieve.');
    var bw = M.bbox[1][0] - M.bbox[0][0], bd = M.bbox[1][1] - M.bbox[0][1], bh = M.bbox[1][2];
    if (S.maq === 'moore1' && (bw > MOORE.vol || bd > MOORE.vol || bh > MOORE.vol)) al.push('Tu pieza mide ' + f1(bw) + ' × ' + f1(bd) + ' × ' + f1(bh) + ' mm y la Moore 1 imprime hasta 180 × 180 × 180 mm (manual). Redúcela.');
    if (+S.orient && (S.verPath || S.ondA)) al.push('La trayectoria solo se genera con la orientación «como se modeló».');
    if (S.ondA && !+S.orient) al.push('Con ondas de capa de ' + f1(S.ondA) + ' mm necesitas un laminador o trayectoria no plana. La inclinación máxima de la trayectoria es ' + f1(M.path ? M.path.tilt : 0) + '°; compárala con el ángulo libre de tu boquilla.' + (M.path && S.adapt ? ' Extrusión adaptativa: el flujo varía entre ' + Math.round(M.path.emin * 100) + ' % y ' + Math.round(M.path.emax * 100) + ' % del nominal según el espesor local de capa.' : ' Extrusión adaptativa apagada: el flujo es constante.'));
    }
    $('alertas').innerHTML = al.map(function (t, i) { return '<div class="aviso' + (i === 0 && M.voladizo <= 30 ? ' ok' : '') + '">' + t + '</div>'; }).join('');
    var s = $('svgp'), pts = [], i, ctl = '';
    for (i = 0; i <= 40; i++) { var t = i / 40, hw = radioPerfil(t) / 150 * 80; pts.push([100 + hw, 110 - t * 100]); }
    var L2 = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }), R2 = pts.map(function (p) { return (200 - p[0]).toFixed(1) + ',' + p[1].toFixed(1); }).reverse();
    var np = S.prof.length; for (i = 0; i < np; i++) { var tt = 1 - i / (np - 1), hx = 100 + S.prof[i] / 150 * 80, hy = 110 - tt * 100; ctl += '<circle cx="' + hx + '" cy="' + hy + '" r="' + (np > 12 ? 2.2 : 3.5) + '" fill="#6d49b8"/>' + (np > 12 && i % 5 && i !== np - 1 ? '' : '<text x="' + (hx + 6) + '" y="' + (hy + 4) + '" font-size="9" fill="#241f18">' + String.fromCharCode(65 + i) + '</text>'); }
    s.innerHTML = '<line x1="100" y1="6" x2="100" y2="112" stroke="#999" stroke-dasharray="3 3"/><polygon points="' + L2.concat(R2).join(' ') + '" fill="rgba(109,73,184,.12)" stroke="#6d49b8" stroke-width="1.6"/>' + ctl;
    var an2 = theyAnalisis(); $('they-an').innerHTML = '<div class="aviso ok"><b>' + an2.t + '.</b> ' + an2.txt + '</div>'; $('they-aplicar').disabled = String(an2.o) === String(+S.orient || 0);
    $('maq-info').innerHTML = S.maq === 'moore1' ? 'Moore 1 (manual): volumen 180×180×180 mm, boquilla 1.5 mm, material 3.0 mm, Marlin, origen en la esquina. Extrusión automática: <b>' + factorE().toFixed(4) + '</b> mm de E por mm (cordón × capa ÷ (π·1.5²) × flujo). El manual usa cordón 1.5 y capa 0.5' + (Math.abs(cordonW() - 1.5) > 0.3 || Math.abs(S.capa - 0.5) > 0.05 ? '; tu pieza usa cordón ' + f1(cordonW()) + ' y capa ' + f1(S.capa) + '.' : '.') : 'Perfil genérico: tú pones el factor de extrusión (E relativo).';
    $('g-gen').hidden = S.maq === 'moore1'; $('g-adapt').hidden = lin || !(S.ondA > 0); $('g-flujo').hidden = S.maq !== 'moore1';
    $('tx-coral').hidden = ['coral', 'manchas', 'laberinto'].indexOf(S.tex) < 0; $('tx-sem').hidden = ['celdas', 'grietas', 'corteza', 'dunas'].indexOf(S.tex) < 0; $('tx-picos').hidden = S.tex !== 'picos'; $('tx-patron').hidden = S.tex !== 'patron'; $('pm-img').hidden = !S.img;
  }
  function envolver(ctx, txt, x, y, maxW, lh) {
    var pal = String(txt).split(/\s+/), linea = '', yy = y;
    pal.forEach(function (p) { var t = linea ? linea + ' ' + p : p; if (ctx.measureText(t).width > maxW && linea) { ctx.fillText(linea, x, yy); yy += lh; linea = p; } else linea = t; });
    if (linea) { ctx.fillText(linea, x, yy); yy += lh; }
    return yy;
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function ficha() {
    var np = nPath; nPath = 0; dibujar();
    var W = 1080, c = document.createElement('canvas'), L = datos(), HT = 3600; c.width = W; c.height = HT; var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, W, HT); g.addColorStop(0, '#c9a6ee'); g.addColorStop(0.55, '#a9d2f0'); g.addColorStop(1, '#c3f0b9');
    x.fillStyle = g; x.fillRect(0, 0, W, HT); x.fillStyle = 'rgba(255,255,255,.92)'; rr(x, 40, 40, W - 80, HT - 80, 40); x.fill();
    x.fillStyle = '#241f18'; x.font = '700 26px system-ui,sans-serif'; x.fillText('TRAKA · TALLER 3D', 90, 110);
    x.font = '400 64px Georgia,serif'; var y = envolver(x, S.nombre || 'Mi pieza', 90, 190, W - 180, 70);
    var sz = 900, ix = (W - sz) / 2; x.fillStyle = '#efeaf8'; rr(x, ix, y + 10, sz, sz, 30); x.fill(); x.drawImage(cv, ix, y + 10, sz, sz); nPath = np; dibujar(); y += sz + 50;
    var ms = 200, lin = S.modo === 'linea';
    if (lin) {
      var Lm = lineaMM(), bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9, bs = 460, ka;
      Lm.pts.forEach(function (q) { bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); by0 = Math.min(by0, q[1]); by1 = Math.max(by1, q[1]); });
      ka = (bs - 60) / Math.max(bx1 - bx0, by1 - by0, 1e-3); x.fillStyle = '#efeaf8'; rr(x, 90, y, bs, bs, 24); x.fill();
      x.strokeStyle = '#6d49b8'; x.lineWidth = Math.max(3, S.lg * ka); x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
      Lm.pts.forEach(function (q, ii) { var px = 90 + bs / 2 + (q[0] - (bx0 + bx1) / 2) * ka, py = y + bs / 2 - (q[1] - (by0 + by1) / 2) * ka; if (ii) x.lineTo(px, py); else x.moveTo(px, py); }); if (Lm.closed) x.closePath(); x.stroke();
      x.fillStyle = '#241f18'; x.font = '600 26px system-ui,sans-serif'; x.fillText('Trazo (vista superior)', 90 + bs + 30, y + 50);
      x.font = '400 26px system-ui,sans-serif'; x.fillStyle = 'rgba(36,31,24,.75)'; envolver(x, 'Una sola línea continua de ' + f1(S.lg) + ' mm de cordón, ' + f1(S.lh) + ' mm de alto.', 90 + bs + 30, y + 90, W - 180 - bs - 30, 34);
      y += bs + 50;
    } else {
    x.fillStyle = '#efeaf8'; rr(x, 90, y, ms + 40, ms + 70, 24); x.fill(); rr(x, 90 + ms + 70, y, ms + 40, ms + 70, 24); x.fill();
    mini(x, S.sb, 90 + 20 + ms / 2, y + 20 + ms / 2, ms / 2 - 10); mini(x, S.st, 90 + ms + 70 + 20 + ms / 2, y + 20 + ms / 2, ms / 2 - 10);
    x.fillStyle = '#241f18'; x.font = '600 26px system-ui,sans-serif'; x.fillText('Base', 90 + 20, y + ms + 55); x.fillText('Boca', 90 + ms + 70 + 20, y + ms + 55);
    x.font = '400 26px system-ui,sans-serif'; x.fillStyle = 'rgba(36,31,24,.75)'; envolver(x, 'Transición ' + TRANS[S.trans].toLowerCase() + ' de abajo hacia arriba.', 90 + 2 * (ms + 70) - 10, y + 50, W - 180 - 2 * (ms + 70) + 10, 34);
    y += ms + 130;
    }
    L.forEach(function (r) { x.font = '700 30px system-ui,sans-serif'; x.fillStyle = '#6d49b8'; x.fillText(r[0], 90, y); x.font = '400 30px system-ui,sans-serif'; x.fillStyle = '#241f18'; y = envolver(x, r[1], 90, y + 40, W - 180, 38) + 18; });
    if (!lin) {
    y += 10; x.font = '700 30px system-ui,sans-serif'; x.fillStyle = '#6d49b8'; x.fillText('Método THEY (Cuevas y Pugliese, 2020)', 90, y);
    x.font = '400 28px system-ui,sans-serif'; x.fillStyle = '#241f18';
    y = envolver(x, S.they ? S.they : 'Sin notas: revisa el libro «Advanced 3D Printing with Grasshopper: Clay and FDM» para orientar tu pieza.', 90, y + 40, W - 180, 36) + 30;
    } else y += 20;
    x.font = '400 24px system-ui,sans-serif'; x.fillStyle = 'rgba(36,31,24,.7)'; x.fillText('Traka · Taller 3D · tratakcat.com/traka', 90, y + 10);
    var H2 = y + 100, o = document.createElement('canvas'); o.width = W; o.height = H2; var oc = o.getContext('2d');
    var g2 = oc.createLinearGradient(0, 0, W, H2); g2.addColorStop(0, '#c9a6ee'); g2.addColorStop(0.55, '#a9d2f0'); g2.addColorStop(1, '#c3f0b9'); oc.fillStyle = g2; oc.fillRect(0, 0, W, H2);
    oc.fillStyle = 'rgba(255,255,255,.92)'; rr(oc, 40, 40, W - 80, H2 - 80, 40); oc.fill(); oc.drawImage(c, 0, 90, W, H2 - 180, 0, 90, W, H2 - 180);
    return o;
  }

  /* ---------- diseños: aleatorio, galería, guardar y cargar ---------- */
  var DISENOS = {
    coral: function () { return { D: 90, H: 110, pre: 'jarron', prof: [55, 80, 100, 90, 70], sb: forma('circ'), st: forma('flor'), trans: 'suave', tex: 'coral', amp: 1.8, frec: 3, semilla: 7, pared: 3.5, tw: 0, ondA: 0 }; },
    cuentas: function () { return { D: 80, H: 100, pre: 'cilindro', prof: [100, 100, 100, 100, 100], sb: forma('circ'), st: forma('circ'), tex: 'cuentas', amp: 1.8, frec: 18, pared: 3, tw: 0, ondA: 0 }; },
    ola: function () { return { D: 80, H: 90, pre: 'cilindro', prof: [100, 100, 100, 100, 100], sb: forma('circ'), st: forma('circ'), tex: 'picos', picos: '1-1-0-0', picosSuave: true, amp: 1.6, frec: 16, desf: 0.25, pared: 3, ondA: 6, ondN: 3, ondG: 0, tw: 0 }; },
    flor: function () { return { D: 90, H: 110, pre: 'copa', prof: [100, 85, 55, 45, 75], sb: forma('cuad'), st: forma('flor'), trans: 'suave', tex: 'estrias', amp: 0.8, frec: 16, tw: 90, pared: 3, ondA: 0 }; },
    panal: function () { return { D: 80, H: 100, pre: 'jarron', prof: [60, 80, 100, 88, 70], sb: forma('hex'), st: forma('circ'), trans: 'suave', tex: 'panal', amp: 1.6, frec: 10, pared: 3, tw: 0, ondA: 0 }; },
    chorreado: function () { var g = []; for (var i = 0; i < 7; i++) g.push({ u: i / 7 + 0.04 * (i % 2), z: 78 - 12 * (i % 3), a: 5, b: 16 + 6 * (i % 2), h: 4, g: true }); return { D: 80, H: 100, pre: 'cilindro', prof: [100, 100, 100, 100, 100], sb: forma('circ'), st: forma('circ'), tex: 'lisa', pared: 3, tw: 0, ondA: 0, gotas: g }; },
    escamas: function () { return { D: 80, H: 100, pre: 'cono', prof: [100, 85, 70, 55, 40], sb: forma('circ'), st: forma('circ'), tex: 'escamas', amp: 2, frec: 14, pared: 3, tw: 0, ondA: 0 }; }
  };
  function aplicar(o) { var d = porDefecto(); for (var k in o) d[k] = o[k]; var nom = S.nombre, th = S.they, mk2 = S.mask; fusionar(d); S.nombre = nom; S.they = th; if (!S.mask) S.mask = mk2; PW = null; todo(true); }
  /* generadores de trazos continuos (coordenadas 0..1, y hacia abajo) */
  function ajusta01(P) {
    var mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9; P.forEach(function (a) { mnx = Math.min(mnx, a[0]); mxx = Math.max(mxx, a[0]); mny = Math.min(mny, a[1]); mxy = Math.max(mxy, a[1]); });
    var m = Math.max(mxx - mnx, mxy - mny, 1e-6), k = 0.8 / m, cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2;
    return P.map(function (a) { return [+(0.5 + (a[0] - cx) * k).toFixed(4), +(0.5 + (a[1] - cy) * k).toFixed(4)]; });
  }
  /* curvas auxiliares: Catmull-Rom por puntos de control y espejo en X */
  function cr(C, closed, per) {
    var n = C.length, P = [], i, j, segs = closed ? n : n - 1; per = per || 10;
    function g(k) { return closed ? C[((k % n) + n) % n] : C[Math.max(0, Math.min(n - 1, k))]; }
    for (i = 0; i < segs; i++) {
      var p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      for (j = 0; j < per; j++) {
        var t = j / per, t2 = t * t, t3 = t2 * t;
        P.push([0, 1].map(function (d) { return 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3); }));
      }
    }
    if (!closed) P.push(C[n - 1].slice()); return P;
  }
  function mir(A) { return A.map(function (p) { return [-p[0], p[1]]; }); }
  /* el trazo de la T-flor del logo de TRATAK (vectorizado de logo-tratak.png, 0..1000) */
  var LOGO_T = [[15,291],[16,287],[13,280],[9,253],[9,226],[11,210],[21,175],[31,157],[42,143],[60,127],[73,120],[87,115],[98,113],[112,113],[155,121],[174,116],[178,97],[184,77],[194,57],[207,37],[227,17],[239,9],[253,3],[268,0],[300,1],[311,6],[325,15],[344,33],[359,54],[368,69],[385,70],[396,66],[402,59],[424,37],[441,25],[463,16],[486,12],[503,12],[522,16],[540,23],[551,31],[562,42],[574,60],[581,79],[587,111],[585,137],[585,171],[598,179],[626,179],[651,176],[671,180],[681,183],[696,191],[712,207],[720,219],[726,231],[730,244],[734,270],[734,291],[730,321],[725,338],[714,360],[702,379],[684,400],[666,417],[639,438],[566,488],[501,524],[431,556],[396,562],[384,555],[380,537],[372,522],[358,504],[321,469],[292,450],[271,439],[232,424],[209,419],[163,412],[142,411],[114,411],[85,414],[60,420],[36,429],[22,439],[10,454],[4,466],[2,481],[0,484],[3,506],[9,524],[20,540],[38,556],[54,566],[85,580],[123,590],[144,594],[208,600],[274,597],[308,592],[346,583],[373,580],[377,580],[385,587],[383,621],[380,642],[364,713],[346,777],[316,872],[286,955],[267,1000]];
  function scal(x0,y0,y1,n,amp,sg){var P=[],i,k,m=14;for(i=0;i<n;i++){for(k=0;k<=m;k++){var s=k/m,y=y0+(y1-y0)*((i+s)/n);P.push([sg*(x0+amp*Math.pow(Math.sin(Math.PI*s),0.65)),y])}}return P}
  function rizos(arc,n,amp){var P=[],N=arc.length,i;for(i=0;i<N;i++){var a=arc[Math.max(0,i-1)],b=arc[Math.min(N-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,u=i/(N-1),w=Math.pow(Math.abs(Math.sin(Math.PI*u*n)),0.6)*amp*Math.sin(Math.PI*u)*0.9;P.push([arc[i][0]+dy/L*w*-1,arc[i][1]+dx/L*w])}return P}
  
  var GEN = {
    logo: ['Logo Tratak', function () { return { p: LOGO_T.map(function (a) { return [a[0] / 1000, a[1] / 1000]; }), c: false, s: 6 }; }],
    gankyil: ['Gankyil', function(r){var P=[],k,t,N=90,sw=(25+r()*35)*Math.PI/180,hr=0.14+r()*0.12;
 for(k=0;k<3;k++){var th=-Math.PI/2+k*TAU/3;for(t=0;t<=N;t++){var u=t/N,rr=1-(1-hr)*Math.pow(Math.sin(Math.PI*u),0.85),ph=th+TAU/3*u+sw*Math.sin(Math.PI*u);P.push([rr*Math.cos(ph),rr*Math.sin(ph)])}}
 var a0=-Math.PI/2;for(t=0;t<=3*80;t++){var ph=a0+TAU*t/240;P.push([Math.cos(ph),Math.sin(ph)])}
 return {p:P,c:false,s:1}}],
    buda: ['Cara de Buda', function(r){
 var dome=cr([[-.66,-.18],[-.69,-.46],[-.60,-.72],[-.42,-.89],[-.29,-.97]],false,10);
 var ush=cr([[-.29,-.97],[-.26,-1.1],[-.14,-1.21],[0,-1.25],[.14,-1.21],[.26,-1.1],[.29,-.97]],false,10);
 var domeL=rizos(dome,7,.05),domeR=mir(domeL).reverse();
 var top=domeL.concat(ush.slice(1),domeR.slice(1));
 var rEar=[[.66,-.18],[.67,-.04],[.74,-.08],[.83,.1],[.86,.4],[.84,.8],[.79,.97],[.73,.8],[.71,.47],[.68,.3],[.63,.52],[.52,.8],[.3,.97],[0,1.05]];
 var bot=cr(rEar.concat(mir(rEar).reverse().slice(1)),false,8);
 var br=cr([[-.66,-.2],[-.5,-.33],[-.3,-.38],[-.12,-.3],[0,-.2]],false,8),eye=cr([[-.3,-.38],[-.48,-.28],[-.3,-.21],[-.14,-.285]],true,6);eye.push(eye[0].slice());
 var half=br.slice(0,16).concat(eye,br.slice(17));
 var noseL=cr([[0,-.2],[-.05,.06],[-.11,.3],[-.13,.42],[-.07,.47],[0,.48]],false,8),mouth=cr([[0,.48],[-.2,.57],[0,.66],[.2,.57]],true,6);mouth.push(mouth[0].slice());
 var urna=cr([[0,-.2],[-.035,-.25],[0,-.3],[.035,-.25]],true,5);urna.push(urna[0].slice());
 var nose=noseL.concat(mouth,mir(noseL).reverse());
 var mid=half.concat(urna.slice(0,1)); 
 return {p:top.concat(bot,half,nose,mir(half).reverse()),c:false}}],
    shishi: ['Shishi', function(r){
 var L=[[0,-.78],[-.22,-.8],[-.42,-.75],[-.5,-.72]];
 var earL=cr([[-.5,-.72],[-.6,-.9],[-.74,-1.14],[-.82,-.86],[-.8,-.62]],false,8);
 var maneL=scal(.8,-.6,.78,7,.16,-1);
 var botL=[[-.8,.78],[-.55,.9],[-.25,.95],[0,.96]];
 var left=cr(L,false,8).concat(earL,maneL,cr(botL,false,8));
 var right=mir(left).reverse();
 var outline=left.concat(right.slice(1)),bi=0,bd=9,q;for(q=0;q<outline.length;q++){var dd=Math.hypot(outline[q][0]+.86,outline[q][1]+.18);if(dd<bd){bd=dd;bi=q}}
 outline=outline.slice(bi).concat(outline.slice(0,bi),[outline[bi].slice()]);var TLp=outline[0];
 var br=cr([TLp,[-.64,-.3],[-.38,-.24],[-.16,-.06],[0,.02]],false,8),eye=cr([[-.38,-.24],[-.5,-.12],[-.38,-.01],[-.25,-.12]],true,6);eye.push(eye[0].slice());
 var half=br.slice(0,24).concat(eye,br.slice(25));
 var noseL=cr([[0,.02],[-.07,.12],[-.15,.25],[-.17,.36],[-.08,.42],[0,.41]],false,8),mouth=cr([[0,.41],[-.2,.5],[-.4,.45],[-.31,.62],[0,.71],[.31,.62],[.4,.45],[.2,.5]],true,6);mouth.push(mouth[0].slice());
 return {p:outline.concat(half,noseL,mouth,mir(noseL).reverse(),mir(half).reverse()),c:false}}],
    hongo: ['Hongo', function(r){var h=0.62+r()*0.25,s=0.2+r()*0.12,sh=1.0+r()*0.35,fl=1.25+r()*0.35,P=[],i;
 var cap=[];for(i=0;i<=24;i++){var a=Math.PI-Math.PI*i/24;cap.push([Math.cos(a)*1.0,-Math.sin(a)*h*(1+0.04*Math.cos(a*3))])}
 var rim=cap[cap.length-1];
 var under=[[1,0],[0.72,0.14],[s*1.6,0.1],[s*1.05,0.16]];
 var right=[[s*1.05,0.16],[s,0.5*sh],[s*1.08,0.9*sh],[s*fl,1.18*sh]];
 var base=[[s*fl,1.18*sh],[s*fl*0.55,1.24*sh],[0,1.25*sh],[-s*fl*0.55,1.24*sh],[-s*fl,1.18*sh]];
 var left=mir(right).reverse(),und2=mir(under).reverse();
 P=cap.slice(0,-1).concat(cr(under,false,8).slice(0,-1),cr(right,false,8).slice(0,-1),cr(base,false,8).slice(0,-1),cr(left,false,8).slice(0,-1),cr(und2,false,8));
 return {p:P,c:true}}],
    loto: ['Flor de loto', function(r){var k=Math.round(5+r()*4),a=0.42+r()*0.14,P=[],N=900,t,p=0.85+r()*0.5;for(t=0;t<N;t++){var th=TAU*t/N,q=a+(1-a)*Math.pow(Math.abs(Math.cos(k*th/2)),p);P.push([q*Math.cos(th),q*Math.sin(th)])}return {p:P,c:true}}],
    enso: ['Ensō', function(r){var P=[],N=360,t,a0=r()*TAU,sw=TAU*(0.9+r()*0.08),w=0.02+r()*0.03,ph=r()*TAU;for(t=0;t<=N;t++){var u=t/N,a=a0+sw*u,rr=1.0-0.2*u*u+w*Math.sin(u*TAU*3+ph);P.push([rr*Math.cos(a),rr*Math.sin(a)])}return {p:P,c:false}}],
    espiral: ['Espiral', function (r) { var tu = 2 + r() * 3.5, P = [], N = 600, t; for (t = 0; t <= N; t++) { var u = t / N, a = TAU * tu * u + r() * 0; P.push([(0.08 + u) * Math.cos(a), (0.08 + u) * Math.sin(a)]); } return { p: P, c: false }; }],
    spiro: ['Spirógrafo', function (r) { var R = 5, rr0 = pickN([2, 3, 4], r), d = 1 + r() * 3.5, P = [], N = 1000, t, ff = (R - rr0) / rr0; for (t = 0; t < N; t++) { var u = TAU * rr0 * t / N; P.push([(R - rr0) * Math.cos(u) + d * Math.cos(ff * u), (R - rr0) * Math.sin(u) - d * Math.sin(ff * u)]); } return { p: P, c: true }; }],
    serpentina: ['Serpentina', function (r) { var n = 3 + Math.floor(r() * 5), P = [], i, a, w = 1, gap = 1 / (n - 1), wob = 0.02 + r() * 0.05, ph = r() * 6; for (i = 0; i < n; i++) { var y = i * gap, dir = i % 2 ? -1 : 1, x; for (x = 0; x <= 1; x += 0.02) P.push([(dir > 0 ? x : 1 - x) * w, y + wob * Math.sin(x * TAU * 2 + ph + i)]); if (i < n - 1) for (a = 0; a <= 1; a += 0.1) P.push([(dir > 0 ? 1 : 0) + dir * 0.5 * gap * Math.sin(a * Math.PI), y + gap * (0.5 - 0.5 * Math.cos(a * Math.PI))]); } return { p: P, c: false }; }],
    garabato: ['Garabato', function (r) { var H = 3 + Math.floor(r() * 2), fx = [], fy = [], P = [], N = 900, h, t; for (h = 0; h < H; h++) { fx.push([1 + Math.floor(r() * 5), r() * TAU, 0.3 + r() * 0.7]); fy.push([1 + Math.floor(r() * 5), r() * TAU, 0.3 + r() * 0.7]); } for (t = 0; t < N; t++) { var u = TAU * t / N, x = 0, y = 0; for (h = 0; h < H; h++) { x += fx[h][2] * Math.sin(fx[h][0] * u + fx[h][1]); y += fy[h][2] * Math.sin(fy[h][0] * u + fy[h][1]); } P.push([x, y]); } return { p: P, c: true }; }],
    contorno: ['Contorno ondulado', function (r) { var P = [], N = 500, t, a = [], ph = [], k; for (k = 2; k <= 7; k++) { a.push(r() < 0.6 ? (0.05 + r() * 0.22) / (k * 0.55) : 0); ph.push(r() * TAU); } for (t = 0; t < N; t++) { var u = TAU * t / N, q = 1; for (k = 0; k < a.length; k++) q += a[k] * Math.cos((k + 2) * u + ph[k]); P.push([q * Math.cos(u), q * Math.sin(u)]); } return { p: P, c: true }; }]
  };
  function pickN(a, r) { return a[Math.floor(r() * a.length)]; }
  function cargarGen(k, extra) {
    var g = GEN[k][1](Math.random), o = { modo: 'linea', linP: ajusta01(g.p), linS: [0], lcerr: g.c, lsize: 100, lh: 24, lg: 3, lsuav: g.s || (g.p.length > 500 ? 3 : 5) };
    for (var q in (extra || {})) o[q] = extra[q];
    aplicar(o); return o;
  }
  function aleatorio() {
    var r = Math.random, pick = function (a) { return a[Math.floor(r() * a.length)]; }, rn = function (a, b, d) { var v = a + r() * (b - a); return d == null ? v : Math.round(v * d) / d; }, cols = ['#c98f6a', '#e8dcc8', '#9a7b5a', '#7fb77e', '#8fb3d9', '#b78fd6', '#d98f8f'];
    if (S.modo === 'linea') {
      var TK = ['logo', 'gankyil', 'buda', 'shishi', 'hongo', 'loto', 'enso'], k = r() < 0.65 ? pick(TK) : pick(Object.keys(GEN)), ex = { lsize: rn(60, 150, 1), lh: pick([6, 10, 16, 24, 36, 50, 70]), lg: rn(2, 7, 2), lsuav: Math.round(rn(2, 8)), lz: r() < 0.4 ? rn(2, 9, 2) : 0, lzp: rn(20, 80, 1), color: pick(cols) };
      cargarGen(k, ex); return;
    }
    var fk = Object.keys(FORMAS);
    function azForma() {
      if (r() < 0.45) return refrescar(forma(pick(fk)));
      var n = 3 + Math.floor(r() * 7), v = [], i, rot = r() * TAU, sm = r() < 0.55, spiky = r() < 0.4;
      for (i = 0; i < n; i++) { var a = rot + i / n * TAU + (r() - 0.5) * 0.35, q = spiky ? (i % 2 ? 0.35 + r() * 0.3 : 0.8 + r() * 0.2) : 0.55 + r() * 0.45; v.push([Math.cos(a) * q, Math.sin(a) * q]); }
      var f = { v: v, s: sm, n: 'Azar' }; return refrescar(f);
    }
    var np = 3 + Math.floor(r() * 9), A1 = rn(0.1, 0.5), A2 = rn(0.05, 0.35), f1_ = rn(0.5, 2.5), f2_ = rn(1, 4), p1 = r() * TAU, p2 = r() * TAU, base = rn(60, 100), prof = [], ii;
    for (ii = 0; ii < np; ii++) { var tt = ii / (np - 1); prof.push(Math.round(Math.max(25, Math.min(145, base * (1 + A1 * Math.sin(TAU * f1_ * tt + p1) + A2 * Math.sin(TAU * f2_ * tt + p2) + (r() - 0.5) * 0.12))))); }
    var tx = Object.keys(TEXDEF).filter(function (q) { return q !== 'patron' && q !== 'lisa'; }); if (r() < 0.08) tx.push('lisa');
    var tex = pick(tx), df = TEXDEF[tex] || [0, 8], organica = ['coral', 'manchas', 'laberinto', 'celdas', 'grietas', 'corteza', 'dunas'].indexOf(tex) >= 0, pared = rn(2.4, 5, 2);
    var amp = tex === 'lisa' ? 0 : Math.min(pared * 0.55, Math.max(0.5, df[0] * rn(0.6, 1.6))), frec = Math.max(1, Math.round(df[1] * rn(0.5, 1.7)));
    var H = Math.round(rn(55, 170)), D = Math.round(rn(50, 130)), gt = [];
    if (r() < 0.3) { var ng = 1 + Math.floor(r() * 9), gz = rn(0.25, 0.85), garo = r() < 0.5; for (ii = 0; ii < ng; ii++) gt.push({ u: garo ? (ii / ng + (r() - 0.5) * 0.04) % 1 : r(), z: garo ? H * gz + (r() - 0.5) * 8 : rn(0.15, 0.95) * H, a: rn(3, 9, 2), b: rn(8, 26, 2), h: rn(2, 6, 2), g: r() < 0.7 }); }
    var o = { D: D, H: H, sx: r() < 0.5 ? 100 : Math.round(rn(70, 130)), sy: r() < 0.5 ? 100 : Math.round(rn(70, 130)), tw: pick([0, 0, 0, 30, 60, 90, 120, -60, -90, 180]),
      pre: 'custom', prof: prof, suave: r() < 0.88, sb: azForma(), st: azForma(), trans: pick(['lineal', 'suave', 'tarde', 'pronto']),
      pared: pared, base: pick([2, 3, 4]), tex: tex, amp: Math.round(amp * 10) / 10, frec: frec, semilla: 1 + Math.floor(r() * 98), picos: pick(['1-0', '1-1-0', '1-1-1-0', '1-1-0-0', '1-0-1-1-0-0', '1-1-0-1-0-0', '1-0-0']), picosSuave: r() < 0.6, desf: Math.round(r() * 100) / 100,
      ondA: r() < 0.4 ? rn(2, 9, 2) : 0, ondN: 2 + Math.floor(r() * 6), ondG: r() < 0.5 ? 0 : rn(-1.5, 1.5, 4), gotas: gt, color: pick(cols) };
    aplicar(o);
  }
  function exportarDiseno() { bajar(new Blob([JSON.stringify(S, function (k, v) { return k === 'R' ? undefined : v; }, 1)], { type: 'application/json' }), slug() + '-diseno.json'); }
  function importarDiseno(file) { var rd = new FileReader(); rd.onload = function () { try { fusionar(JSON.parse(rd.result)); PW = null; todo(true); } catch (e) { alert('No pude leer ese archivo de diseño.'); } }; rd.readAsText(file); }

  /* ---------- botones visuales de textura ---------- */
  var TEXGRUPOS = [['Básicas', ['lisa', 'estrias', 'ondas', 'espiral', 'rombos', 'rugosa', 'capas', 'plisado', 'diamantes']], ['Orgánicas', ['coral', 'laberinto', 'manchas', 'celdas', 'grietas', 'corteza', 'dunas']], ['Cordón y patrones', ['cuentas', 'escamas', 'espinas', 'lagrimas', 'panal', 'malla', 'cesta', 'picos', 'patron']]];
  var TEXDEF = { lisa: [0, 8], estrias: [0.8, 16], ondas: [1.2, 10], espiral: [1, 10], rombos: [1, 10], rugosa: [1, 10], capas: [1, 10], plisado: [1.2, 14], diamantes: [1.6, 10], coral: [1.8, 3], laberinto: [1.6, 3], manchas: [1.6, 3], celdas: [1.6, 6], grietas: [1.2, 6], corteza: [1.8, 5], dunas: [1.4, 6], cuentas: [1.8, 14], escamas: [2, 12], espinas: [2.2, 12], lagrimas: [2, 8], panal: [1.5, 10], malla: [1.2, 8], cesta: [1.4, 10], picos: [1.6, 12], patron: [1.6, 8] };
  function dibujaMiniTex(id, cv) {
    var N = 72, c = cv.getContext('2d'), im = c.createImageData(N, N), d = im.data, h = new Float32Array(N * N), x, y;
    if (id === 'patron') { c.fillStyle = '#efeaf8'; c.fillRect(0, 0, N, N); c.fillStyle = '#6d49b8'; c.font = '34px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✏️', N / 2, N / 2 + 2); return; }
    var sv = { tex: S.tex, amp: S.amp, frec: S.frec, D: S.D, H: S.H, capa: S.capa, desf: S.desf, picos: S.picos, picosSuave: S.picosSuave, gotas: S.gotas, ondA: S.ondA }, pwSave = PW, pwk = PWkey;
    S.tex = id; S.amp = 1; S.frec = Math.min(TEXDEF[id][1], 7); S.D = 80; S.H = 251; S.capa = 25; S.gotas = []; S.ondA = 0; if (id === 'picos') { S.picos = '1-1-0-0'; S.picosSuave = true; PW = null; PWkey = ''; }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) { var z = (1 - y / N) * 251; h[y * N + x] = id === 'lisa' ? 0 : textura(x / N, z / 251, z); }
    for (var k in sv) S[k] = sv[k]; PW = pwSave; PWkey = pwk;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var i = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[Math.min(N - 1, y + 1) * N + x] - h[Math.max(0, y - 1) * N + x];
      var sh = Math.max(0.25, Math.min(1.25, 0.66 + 0.2 * h[i] - 0.42 * dx - 0.42 * dy));
      d[i * 4] = Math.min(255, 201 * sh); d[i * 4 + 1] = Math.min(255, 143 * sh); d[i * 4 + 2] = Math.min(255, 106 * sh); d[i * 4 + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  }
  function elegirTex(id) { S.tex = id; if (id !== 'lisa') { S.amp = TEXDEF[id][0]; S.frec = TEXDEF[id][1]; } PW = null; maskSucia = true; sync.forEach(function (f) { f(); }); pedir(); }
  function montarTexGrid() {
    var cont = $('texgrid'), q = [], btns = {}; cont.innerHTML = '';
    TEXGRUPOS.forEach(function (g) {
      var t = document.createElement('div'); t.className = 'tgrp'; t.textContent = g[0]; cont.appendChild(t);
      g[1].forEach(function (id) {
        var b = document.createElement('button'), cv = document.createElement('canvas'), sp = document.createElement('span');
        b.type = 'button'; b.className = 'tbtn'; b.title = TEXS[id]; cv.width = 72; cv.height = 72; sp.textContent = TEXS[id]; b.appendChild(cv); b.appendChild(sp);
        b.onclick = function () { elegirTex(id); }; cont.appendChild(b); btns[id] = b; q.push([id, cv]);
      });
    });
    function sig() { var e = q.shift(); if (!e) return; try { dibujaMiniTex(e[0], e[1]); } catch (x) {} setTimeout(sig, 0); }
    setTimeout(sig, 30);
    sync.push(function () { Object.keys(btns).forEach(function (id) { var on = id === S.tex; btns[id].classList.toggle('on', on); btns[id].setAttribute('aria-pressed', on ? 'true' : 'false'); }); });
    sync[sync.length - 1]();
    Array.prototype.forEach.call(document.querySelectorAll('[data-pico]'), function (b) { b.onclick = function () { S.picos = b.getAttribute('data-pico'); PW = null; $('picos').value = S.picos; pedir(); }; });
  }

  /* ---------- gotas: semielipsoides alargados (experimental) ---------- */
  var gSel = -1, gDrag = false;
  function montarGotas() {
    var c = $('gm'), W = 320;
    function asp() { return Math.max(0.45, Math.min(1.7, S.H / (Math.PI * S.D))); }
    function sel() { return gSel >= 0 && S.gotas[gSel] ? S.gotas[gSel] : null; }
    function dibuja() {
      var Hc = Math.round(W * asp()); if (c.height !== Hc) c.height = Hc; c.width = W; var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, Hc); x.strokeStyle = 'rgba(36,31,24,.1)'; x.lineWidth = 1;
      for (var i = 1; i < 10; i++) { x.beginPath(); x.moveTo(i * W / 10, 0); x.lineTo(i * W / 10, Hc); x.stroke(); x.beginPath(); x.moveTo(0, i * Hc / 10); x.lineTo(W, i * Hc / 10); x.stroke(); }
      var per = Math.PI * S.D;
      S.gotas.forEach(function (g, gi) {
        var cx0 = g.u * W, cy = (1 - g.z / S.H) * Hc, rx = g.a / per * W, ry = g.b / S.H * Hc;
        [-W, 0, W].forEach(function (o) {
          var cx = cx0 + o; if (cx + rx < 0 || cx - rx > W) return;
          x.beginPath();
          if (g.g) { x.moveTo(cx, cy - ry); x.lineTo(cx + rx, cy); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, false); x.lineTo(cx - rx, cy); x.closePath(); } else x.ellipse(cx, cy, rx, ry, 0, 0, TAU);
          x.fillStyle = gi === gSel ? 'rgba(109,73,184,.45)' : 'rgba(109,73,184,.22)'; x.fill(); x.strokeStyle = gi === gSel ? '#241f18' : '#6d49b8'; x.lineWidth = gi === gSel ? 2.2 : 1.2; x.stroke();
        });
      });
      x.fillStyle = 'rgba(36,31,24,.55)'; x.font = '11px system-ui'; x.fillText('boca ↑', 6, 14); x.fillText('base ↓', 6, Hc - 6); x.fillText('vuelta completa →', W - 100, Hc - 6);
    }
    function refrescaUI() {
      var g = sel(); $('g-ctl').hidden = !g; $('g-n').textContent = S.gotas.length + (S.gotas.length === 1 ? ' gota' : ' gotas');
      if (g) { $('g-a').value = g.a; $('g-b').value = g.b; $('g-h').value = g.h; $('g-g').checked = g.g; $('g-av').textContent = g.a.toFixed(1) + ' mm'; $('g-bv').textContent = g.b.toFixed(1) + ' mm'; $('g-hv').textContent = g.h.toFixed(1) + ' mm'; }
      dibuja();
    }
    function cambio() { refrescaUI(); pedir(); }
    function pos(e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
    function golpe(p) {
      var per = Math.PI * S.D;
      for (var i = S.gotas.length - 1; i >= 0; i--) { var g = S.gotas[i], du = p[0] - g.u; du -= Math.round(du); var ex = du * per / g.a, ey = ((1 - p[1]) * S.H - g.z) / g.b; if (ex * ex + ey * ey <= 1.15) return i; }
      return -1;
    }
    c.addEventListener('pointerdown', function (e) {
      c.setPointerCapture(e.pointerId); var p = pos(e), i = golpe(p);
      if (i < 0) { if (S.gotas.length >= 80) return; var g0 = sel(); S.gotas.push({ u: p[0], z: Math.max(0, Math.min(S.H, (1 - p[1]) * S.H)), a: g0 ? g0.a : 5, b: g0 ? g0.b : 14, h: g0 ? g0.h : 4, g: g0 ? g0.g : true }); i = S.gotas.length - 1; }
      gSel = i; gDrag = true; cambio();
    });
    c.addEventListener('pointermove', function (e) { if (!gDrag || !sel()) return; var p = pos(e), g = sel(); g.u = ((p[0] % 1) + 1) % 1; g.z = Math.max(0, Math.min(S.H, (1 - p[1]) * S.H)); cambio(); });
    c.addEventListener('pointerup', function () { gDrag = false; });
    [['g-a', 'a'], ['g-b', 'b'], ['g-h', 'h']].forEach(function (q) { $(q[0]).addEventListener('input', function () { var g = sel(); if (!g) return; g[q[1]] = parseFloat($(q[0]).value); cambio(); }); });
    $('g-g').addEventListener('change', function () { var g = sel(); if (!g) return; g.g = $('g-g').checked; cambio(); });
    $('g-del').onclick = function () { if (sel()) { S.gotas.splice(gSel, 1); gSel = -1; cambio(); } };
    $('g-clear').onclick = function () { S.gotas = []; gSel = -1; cambio(); };
    $('g-anillo').onclick = function () {
      var n = Math.max(2, Math.min(24, parseInt($('g-nn').value, 10) || 6)), g0 = sel() || { u: 0, z: S.H * 0.7, a: 5, b: 14, h: 4, g: true }, k;
      if (S.gotas.length + n > 80) return;
      for (k = 0; k < n; k++) S.gotas.push({ u: ((g0.u + k / n) % 1 + 1) % 1, z: g0.z, a: g0.a, b: g0.b, h: g0.h, g: g0.g });
      if (sel()) S.gotas.splice(gSel, 1); gSel = S.gotas.length - 1; cambio();
    };
    sync.push(function () { if (gSel >= S.gotas.length) gSel = -1; refrescaUI(); });
    refrescaUI();
  }

  /* ---------- ciclo ---------- */
  function actualizar() { pend = false; construir(); if (gl) { subir(); dibujar(); } panel(); guardar(); bldUI(); }
  function pedir() { if (!pend) { pend = true; requestAnimationFrame(actualizar); } }
  var rehacerPerfil = null;
  function todo(sincro) { if (sincro && rehacerPerfil && $('c-perfil').children.length !== S.prof.length) rehacerPerfil(); if (sincro) sync.forEach(function (f) { f(); }); Object.keys(EDS).forEach(function (k) { dibujaEd(EDS[k]); }); pedir(); }
  function vista(v) { cam.zoom = 1; if (v === 'f') { cam.yaw = -Math.PI / 2; cam.pitch = 0.03; } else if (v === 'a') { cam.yaw = -Math.PI / 2; cam.pitch = 1.5; } else { cam.yaw = -50 * Math.PI / 180; cam.pitch = 28 * Math.PI / 180; } dibujar(); }

  function init() {
    var f = $('c-forma');
    slider(f, 'D', 'Diámetro máximo', 20, 300, 1, ' mm'); slider(f, 'H', 'Altura de la pieza', 20, 400, 1, ' mm');
    slider(f, 'sx', 'Escala X', 50, 200, 1, ' %'); slider(f, 'sy', 'Escala Y', 50, 200, 1, ' %'); slider(f, 'tw', 'Torsión total', -360, 360, 5, '°');
    montarEditor($('ed-base'), 'sb', 'Base', ['st', 'boca']); montarEditor($('ed-boca'), 'st', 'Boca', ['sb', 'base']);
    var pre = $('pre'); Object.keys(PRESETS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = PRESETS[k].n; pre.appendChild(o); });
    function montarPerfil() {
      var p = $('c-perfil'), n = S.prof.length; p.innerHTML = ''; sync = sync.filter(function (fn) { return !fn.prof; });
      p.style.cssText = n > 8 ? 'display:grid;grid-template-columns:1fr 1fr;gap:0 14px' : '';
      for (var i = 0; i < n; i++) slider(p, 'prof' + i, letra(i, n), 10, 150, 1, ' %');
      $('prof-n').textContent = n + ' controles (A–' + String.fromCharCode(64 + n) + ')';
      $('prof-mas').disabled = n >= PMAX; $('prof-menos').disabled = n <= PMIN;
    }
    montarPerfil(); rehacerPerfil = montarPerfil;
    function cambiaN(d) { var n = S.prof.length + d; if (n < PMIN || n > PMAX) return; S.prof = remuestrea(S.prof, n); S.pre = 'custom'; $('pre').value = 'custom'; montarPerfil(); pedir(); }
    $('prof-mas').onclick = function () { cambiaN(1); }; $('prof-menos').onclick = function () { cambiaN(-1); };
    pre.value = S.pre; sync.push(function () { pre.value = S.pre; });
    pre.onchange = function () { S.pre = pre.value; if (PRESETS[S.pre].v) { S.prof = remuestrea(PRESETS[S.pre].v, S.prof.length); sync.forEach(function (fn) { fn(); }); } pedir(); };
    enlazar('suave', 'suave', 'chk'); enlazar('trans', 'trans', 'sel'); enlazar('hueco', 'hueco', 'chk');
    slider($('c-pared'), 'pared', 'Grosor de pared', 0.8, 12, 0.1, ' mm'); slider($('c-pared'), 'base', 'Grosor de base', 1, 20, 0.5, ' mm');
    montarTexGrid(); montarGotas(); slider($('c-sem'), 'semilla', 'Semilla (cambia el dibujo)', 1, 99, 1, '');
    slider($('c-tex'), 'amp', 'Relieve (profundidad)', 0, 5, 0.1, ' mm'); slider($('c-tex'), 'frec', 'Frecuencia / repeticiones', 1, 40, 1, '');
    slider($('c-coral'), 'semilla', 'Semilla (cambia el dibujo)', 1, 99, 1, '');
    enlazar('picos', 'picos', 'txt'); enlazar('picosSuave', 'picosSuave', 'chk'); slider($('c-picos'), 'desf', 'Desfase por capa', -1, 1, 0.05, '');
    enlazar('pstyle', 'pstyle', 'sel'); enlazar('pinv', 'pinv', 'chk'); slider($('c-patron'), 'prx', 'Repeticiones alrededor', 1, 8, 1, ''); [['pesc', 'Tamaño de la imagen', 5, 400, 1, ' %'], ['pasp', 'Distorsión: ancho respecto al alto', 20, 400, 1, ' %'], ['pdx', 'Posición horizontal', 0, 100, 1, ' %'], ['pdy', 'Posición vertical (0 = arriba)', 0, 100, 1, ' %'], ['prot', 'Rotación', -180, 180, 1, '°'], ['pskew', 'Inclinación (sesgo)', -60, 60, 1, '°'], ['pcon', 'Contraste', 0, 100, 1, '']].forEach(function (q) { slider($('c-img'), q[0], q[1], q[2], q[3], q[4], q[5]); }); enlazar('pmir', 'pmir', 'chk'); slider($('c-patron'), 'pry', 'Repeticiones en altura', 1, 8, 1, '');
    slider($('c-nop'), 'ondA', 'Amplitud de la onda (Z)', 0, 20, 0.5, ' mm'); slider($('c-nop'), 'ondN', 'Número de ondas', 1, 12, 1, ''); slider($('c-nop'), 'ondG', 'Giro de la onda con la altura', -2, 2, 0.1, '');
    enlazar('maq', 'maq', 'sel'); enlazar('flujo', 'flujo', 'numv'); enlazar('adapt', 'adapt', 'chk'); enlazar('orient', 'orient', 'sel'); enlazar('verPath', 'verPath', 'chk'); enlazar('avance', 'avance', 'numv'); enlazar('epm', 'epm', 'numv'); enlazar('cx', 'cx', 'num'); enlazar('cy', 'cy', 'num');
    enlazar('color', 'color', 'sel'); enlazar('capa', 'capa', 'numv'); enlazar('dens', 'dens', 'numv'); enlazar('nombre', 'nombre', 'txt');
    $('they').value = S.they; $('they').oninput = function () { S.they = this.value; guardar(); }; sync.push(function () { $('they').value = S.they; });
    montarMask();
    iniciarGL();
    Array.prototype.forEach.call(document.querySelectorAll('[data-v]'), function (b) { b.onclick = function () { vista(b.getAttribute('data-v')); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-dis]'), function (b) { b.onclick = function () { aplicar(DISENOS[b.getAttribute('data-dis')]()); }; });
    $('auto').onclick = function () { auto = !auto; this.classList.toggle('on', auto); this.setAttribute('aria-pressed', auto); };
    montarLead(); montarLinea(); montarBld();
    $('vmini').onclick = function () { var m = $('visor').classList.toggle('mini'); this.setAttribute('aria-pressed', m ? 'true' : 'false'); setTimeout(pedir, 30); };
    $('x-stl').onclick = function () { conLead(function () { bajar(stlBlob(), slug() + '.stl'); }, 'STL'); }; $('x-obj').onclick = function () { conLead(function () { bajar(objBlob(), slug() + '.obj'); }, 'OBJ'); };
    $('x-png').onclick = function () { dibujar(); cv.toBlob(function (b) { bajar(b, slug() + '-captura.png'); }); };
    $('x-ficha').onclick = function () { ficha().toBlob(function (b) { bajar(b, slug() + '-ficha.png'); }); };
    $('x-csv').onclick = function () { var b = csvBlob(); if (b) conLead(function () { bajar(b, slug() + '-trayectoria.csv'); }, 'CSV'); }; $('x-gcode').onclick = function () { var b = gcodeBlob(); if (b) conLead(function () { bajar(b, slug() + '-trayectoria.gcode'); }, 'G-code'); };
    $('x-azar').onclick = aleatorio; $('x-json').onclick = exportarDiseno; $('x-load').onchange = function () { if (this.files[0]) importarDiseno(this.files[0]); this.value = ''; };
    $('they-aplicar').onclick = function () { S.orient = String(theyAnalisis().o); sync.forEach(function (fn) { fn(); }); pedir(); };
    $('maq-aplicar').onclick = function () { S.maq = 'moore1'; S.capa = 0.5; S.pared = 1.5; S.lg = 1.5; S.cx = 90; S.cy = 90; S.avance = MOORE.pared * 60; S.flujo = 100; sync.forEach(function (fn) { fn(); }); pedir(); };
    $('x-reset').onclick = function () { aplicar(porDefecto()); };
    Object.keys(EDS).forEach(function (k) { dibujaEd(EDS[k]); });
    construir(); if (gl) subir(); panel(); dibujar(); bucle();
    window.__forma3d = { S: S, mesh: function () { return M; }, stl: stlBlob, obj: objBlob, ficha: ficha, gcode: gcodeBlob, csv: csvBlob, aplicar: aplicar, DISENOS: DISENOS, todo: todo, rd: rdMap, dibujoAForma: dibujoAForma, forma: forma, refrescar: refrescar };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
