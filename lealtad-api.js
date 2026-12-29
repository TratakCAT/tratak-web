// Programa de lealtad "Nueve Vidas" de TRATAK CAT.
// Los datos de las personas NO viven en este repositorio (es público): se guardan
// en un Durable Object de Cloudflare. La caja se protege con el secreto LEALTAD_PASSWORD.
import BASE from './lealtad-config.json';
import { googleListo, googleGuardar, googleActualizar, googleAviso, appleListo, appleAvisa, applePase, applePaquete, appleAvisar } from './lealtad-wallet.js';

const DIA = 864e5;
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uTxt = (s) => b64u(enc.encode(s));
const deB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const ALFA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const azar = (n) => { let o = ''; while (o.length < n) for (const x of crypto.getRandomValues(new Uint8Array(n * 2))) if (x < 248 && o.length < n) o += ALFA[x % 31]; return o; };
const diaMX = (t) => new Date(t - 6 * 36e5).toISOString().slice(0, 10);
const falla = (msg, status = 400, extra) => Object.assign(new Error(msg), { status, extra });
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const telefono = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length === 10 ? '52' + d : d.length === 13 && d.startsWith('521') ? '52' + d.slice(3) : d.length >= 11 && d.length <= 15 ? d : ''; };

const hmac = (s) => crypto.subtle.importKey('raw', enc.encode('tratak-lealtad:' + s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
async function crearToken(nombre, secreto) {
  const p = b64uTxt(JSON.stringify({ n: nombre, exp: Date.now() + 30 * DIA }));
  return p + '.' + b64u(await crypto.subtle.sign('HMAC', await hmac(secreto), enc.encode(p)));
}
async function leerToken(t, secreto) {
  try {
    const [p, f] = t.split('.');
    if (!(await crypto.subtle.verify('HMAC', await hmac(secreto), deB64u(f), enc.encode(p)))) return null;
    const d = JSON.parse(new TextDecoder().decode(deB64u(p)));
    return d.exp > Date.now() ? d : null;
  } catch (e) { return null; }
}
async function iguales(a, b) {
  const [x, y] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(String(s))))));
  let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i];
  return d === 0;
}

// ---------- reglas (puras, sin red) ----------
export function agregarHuella(m, h, cfg, ahora = Date.now()) {
  if (m.huellas.filter((x) => x.v === m.vuelta).length >= cfg.meta) m.vuelta++;
  const nueva = { id: azar(8), f: new Date(ahora).toISOString(), v: m.vuelta, ...h };
  m.huellas.push(nueva);
  const n = m.huellas.filter((x) => x.v === m.vuelta).length;
  const p = cfg.premios.find((x) => x.n === n);
  if (p) m.premios.push({ id: azar(8), h: nueva.id, n, v: m.vuelta, titulo: p.titulo, detalle: p.detalle, ganado: nueva.f, vence: new Date(ahora + cfg.vigencia_premio_dias * DIA).toISOString() });
  return p || null;
}
// La Camada: personas que alguien trajo. Se anotan al registrarse y cuentan cuando pagan su primer curso.
export function premiarCamada(m, cfg, ahora = Date.now()) {
  const c = cfg.camada, completas = Math.floor((m.camada || []).filter((x) => x.vino).length / c.meta);
  const dados = m.premios.filter((p) => p.tipo === 'camada');
  if (completas > dados.length) m.premios.push({ id: azar(8), tipo: 'camada', n: c.meta, titulo: c.titulo, detalle: c.detalle, ganado: new Date(ahora).toISOString(), vence: new Date(ahora + cfg.vigencia_premio_dias * DIA).toISOString() });
  else if (completas < dados.length && !dados[dados.length - 1].canjeado) m.premios.splice(m.premios.indexOf(dados[dados.length - 1]), 1);
}
function vistaCamada(m, cfg, ahora) {
  const c = cfg.camada, lista = m.camada || [], total = lista.filter((x) => x.vino).length, resto = total % c.meta;
  const listo = m.premios.some((p) => p.tipo === 'camada' && !p.canjeado && Date.parse(p.vence) > ahora);
  return { nombre: c.nombre, meta: c.meta, titulo: c.titulo, detalle: c.detalle, total, lleva: total && !resto && listo ? c.meta : resto, porVenir: lista.length - total, manual: lista.filter((x) => x.por).length };
}
export function vista(m, cfg, ahora = Date.now()) {
  const huellas = m.huellas.filter((x) => x.v === m.vuelta).map((x) => ({ f: x.f, tipo: x.tipo, topico: x.topico || '' }));
  const prox = cfg.premios.find((p) => p.n > huellas.length);
  return {
    programa: cfg.programa, meta: cfg.meta, huellas, premios: cfg.premios, camada: vistaCamada(m, cfg, ahora),
    porCanjear: m.premios.filter((p) => !p.canjeado && Date.parse(p.vence) > ahora),
    siguiente: prox ? prox.titulo + ' (te falta' + (prox.n - huellas.length === 1 ? ' 1 huella)' : 'n ' + (prox.n - huellas.length) + ' huellas)') : 'Tarjeta completa. Tu próxima visita abre una nueva.',
  };
}
const visitas = (m) => m.huellas.filter((x) => x.tipo !== 'regalo');

export class LealtadDB {
  constructor(state, env) { this.st = state.storage; this.env = env; this.state = state; }

  async cfg() { const g = (await this.st.get('config')) || {}; return { ...BASE, abierto: 'abierto' in g ? g.abierto : BASE.abierto === true, camada: { ...BASE.camada, ...(g.camada || {}) }, premios: BASE.premios.map((p) => ({ ...p, ...((g.premios || {})[p.n] || {}) })) }; }
  async por(indice, valor) { const id = valor && (await this.st.get(indice + ':' + valor)); return id ? this.st.get('m:' + id) : null; }
  async guarda(m) { m.act = Date.now(); await this.st.put('m:' + m.id, m); }
  async todos() { return [...(await this.st.list({ prefix: 'm:' })).values()]; }

  async fetch(req) {
    try { return await this.ruta(req); }
    catch (e) { return json({ error: e.status ? e.message : 'Algo falló. Intenta de nuevo.', ...(e.extra || {}) }, e.status || 500); }
  }

  async ruta(req) {
    const url = new URL(req.url), p = url.pathname.replace(/^\/api\/lealtad\/?/, ''), es = (m, r) => req.method === m && p === r;
    const secreto = this.env.LEALTAD_PASSWORD, cfg = await this.cfg();
    const cuerpo = async () => { try { return (await req.json()) || {}; } catch (e) { throw falla('Solicitud inválida.'); } };

    if (es('GET', 'config')) {
      const abierto = !!secreto && cfg.abierto;
      return json(abierto ? { abierto, ...cfg, wallets: { google: googleListo(this.env), apple: appleListo(this.env) } } : { abierto: false, programa: cfg.programa });
    }
    if (!secreto) throw falla('Falta configurar el secreto LEALTAD_PASSWORD en Cloudflare.', 503);
    if (p.startsWith('apple/v1/')) return this.apple(req, url, p.slice(9), cfg);

    if (es('POST', 'alta')) return json(await this.alta(await cuerpo(), cfg, req.headers.get('cf-connecting-ip') || 'local'));
    if (es('POST', 'tarjeta')) { const m = await this.por('k', str((await cuerpo()).k, 40)); if (!m) throw falla('No encontramos esa tarjeta.', 404); return json(this.publica(m, cfg)); }
    if (es('POST', 'google')) {
      const m = await this.por('k', str((await cuerpo()).k, 40)); if (!m) throw falla('No encontramos esa tarjeta.', 404);
      if (!googleListo(this.env)) throw falla('Google Wallet aún no está activado.', 503);
      let u; try { u = await googleGuardar(this.env, m, vista(m, cfg)); } catch (e) { throw falla(e.message, 502); }
      m.google = 1; await this.guarda(m); return json({ url: u });
    }
    if (es('GET', 'tarjetas.pkpasses')) {
      const m = await this.por('k', str(url.searchParams.get('k'), 40)); if (!m) throw falla('No encontramos esa tarjeta.', 404);
      if (!appleListo(this.env)) throw falla('Apple Wallet aún no está activado.', 503);
      return this.pase(m, cfg, 'ambas');
    }
    if (es('POST', 'login')) return this.login(await cuerpo(), secreto);

    const quien = await leerToken((req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''), secreto);
    if (!quien) throw falla('Tu sesión expiró. Vuelve a entrar.', 401);
    if (es('GET', 'panel')) return json(await this.panel(cfg));
    if (es('POST', 'op')) return json(await this.op(await cuerpo(), quien.n, cfg));
    throw falla('No encontrado', 404);
  }

  publica(m, cfg) { return { nombre: m.nombre, id: m.id, ref: m.ref, vuelta: m.vuelta, visitas: visitas(m).length, ...vista(m, cfg) }; }
  privada(m, cfg) { return { ...this.publica(m, cfg), tel: m.tel, avisos: m.avisos, topico: m.topico, alta: m.alta, ultima: (visitas(m).slice(-1)[0] || {}).f || null, k: m.k, wallet: [m.google && 'Google', (m.apple || m.appleC) && 'Apple'].filter(Boolean), historia: m.huellas.slice(-30).reverse(), todosPremios: m.premios }; }

  async alta(b, cfg, ip, staff) {
    if (!cfg.abierto && !staff) throw falla('Las inscripciones aún no están abiertas.', 403);
    const nombre = str(b.nombre, 40), tel = telefono(b.tel);
    if (nombre.length < 2) throw falla('Escribe tu nombre.');
    if (!tel) throw falla('Escribe tu WhatsApp a 10 dígitos.');
    if (!staff) {
      if (b.privacidad !== true) throw falla('Necesitamos que aceptes el aviso de privacidad.');
      const ahora = Date.now(), rl = ((await this.st.get('rl')) || []).filter((x) => x.t > ahora - 36e5);
      if (rl.filter((x) => x.ip === ip).length >= 40) throw falla('Demasiados registros desde esta red. Intenta en una hora.', 429);
      await this.st.put('rl', rl.concat({ ip, t: ahora }).slice(-1000));
    }
    if (await this.st.get('tel:' + tel)) throw falla('Ese WhatsApp ya tiene tarjeta. Pídenos tu enlace por WhatsApp y te lo mandamos.', 409, { existe: true });
    const m = { id: azar(8), k: azar(24), tok: azar(24), ref: azar(6), nombre, tel, avisos: b.avisos === true, topico: cfg.topicos.some((t) => t.id === b.topico) ? b.topico : '', alta: new Date().toISOString(), privacidad: staff ? 'en caja' : new Date().toISOString(), vuelta: 1, huellas: [], premios: []};
    await this.st.put({ ['tel:' + tel]: m.id, ['k:' + m.k]: m.id, ['ref:' + m.ref]: m.id });
    await this.invitar(m, await this.por('ref', str(b.ref, 12).toUpperCase()), cfg);
    await this.guarda(m);
    return staff ? this.privada(m, cfg) : { k: m.k, ...this.publica(m, cfg) };
  }

  async invitar(m, amigo, cfg) {
    if (!amigo || amigo.id === m.id) return;
    m.invito = amigo.id;
    for (let i = 0; i < cfg.camada.regalo_invitado; i++) agregarHuella(m, { tipo: 'regalo' }, cfg);
    amigo.camada = (amigo.camada || []).concat({ de: m.id, f: new Date().toISOString() });
    await this.guarda(amigo); this.empuja(amigo, cfg);
  }
  async camada(m, cfg, vino) {
    const am = m.invito && (await this.st.get('m:' + m.invito)), x = am && (am.camada || []).find((c) => c.de === m.id);
    if (!x || !!x.vino === vino) return;
    if (vino) x.vino = new Date().toISOString(); else delete x.vino;
    premiarCamada(am, cfg); await this.guarda(am); this.empuja(am, cfg);
  }

  async login(b, secreto) {
    const ahora = Date.now(), l = (await this.st.get('lock')) || { f: [], hasta: 0 };
    if (l.hasta > ahora) throw falla('Demasiados intentos. Espera unos minutos.', 429);
    const nombre = str(b.nombre, 40); if (!nombre) throw falla('Escribe tu nombre.');
    if (!(await iguales(b.clave || '', secreto))) {
      l.f = l.f.filter((t) => t > ahora - 9e5).concat(ahora);
      if (l.f.length >= 10) { l.hasta = ahora + 9e5; l.f = []; }
      await this.st.put('lock', l); throw falla('Contraseña incorrecta.', 401);
    }
    await this.st.delete('lock');
    return json({ token: await crearToken(nombre, secreto), nombre });
  }

  async panel(cfg) {
    const ms = await this.todos(), ahora = Date.now();
    const con = ms.filter((m) => visitas(m).length), rep = con.filter((m) => new Set(visitas(m).map((h) => diaMX(Date.parse(h.f)))).size > 1);
    const huecos = []; let mes = 0;
    for (const m of con) { const d = [...new Set(visitas(m).map((h) => diaMX(Date.parse(h.f))))].map((x) => Date.parse(x)).sort(); for (let i = 1; i < d.length; i++) huecos.push((d[i] - d[i - 1]) / DIA); mes += visitas(m).filter((h) => Date.parse(h.f) > ahora - 30 * DIA).length; }
    const nombres = Object.fromEntries(ms.map((m) => [m.id, m.nombre]));
    const prem = ms.flatMap((m) => m.premios);
    return {
      cfg: { ...cfg, wallets: { google: googleListo(this.env), apple: appleListo(this.env), appleAvisa: appleAvisa(this.env) } },
      miembros: ms.map((m) => ({ ...this.privada(m, cfg), invitadoPor: m.invito ? nombres[m.invito] || 'alguien que ya no está' : '' })).sort((a, b) => (b.ultima || b.alta).localeCompare(a.ultima || a.alta)),
      numeros: { miembros: ms.length, asistieron: con.length, regresaron: rep.length, huellas30: mes, dias: huecos.length ? Math.round(huecos.reduce((a, b) => a + b, 0) / huecos.length) : null, ganados: prem.length, canjeados: prem.filter((p) => p.canjeado).length, invitados: ms.filter((m) => m.invito && visitas(m).length).length },
    };
  }

  // Avisa a las wallets sin hacer esperar a la caja; si falla, la tarjeta web ya quedó bien.
  empuja(m, cfg) {
    const t = [];
    if (m.google && googleListo(this.env)) t.push(googleActualizar(this.env, m, vista(m, cfg)));
    if (appleAvisa(this.env)) for (const d of new Set(Object.values({ ...m.apple, ...m.appleC }))) t.push(appleAvisar(this.env, d));
    if (t.length) this.state.waitUntil(Promise.allSettled(t).then((rs) => rs.forEach((r) => { if (r.status === 'rejected') console.warn('wallet', String(r.reason)); })));
  }

  async op(b, quien, cfg) {
    if (b.op === 'alta') return { ok: true, miembro: await this.alta(b, cfg, '', true) };
    if (b.op === 'config') {
      const g = (await this.st.get('config')) || {};
      if ('abierto' in b) g.abierto = b.abierto === true;
      if (b.premios) { g.premios = {}; for (const p of BASE.premios) { const x = b.premios[p.n] || {}; g.premios[p.n] = { titulo: str(x.titulo, 60) || p.titulo, detalle: str(x.detalle, 240) || p.detalle }; } }
      if (b.camada) g.camada = { titulo: str(b.camada.titulo, 60) || BASE.camada.titulo, detalle: str(b.camada.detalle, 240) || BASE.camada.detalle };
      await this.st.put('config', g); return { ok: true, cfg: await this.cfg() };
    }
    if (b.op === 'aviso') {
      const titulo = str(b.titulo, 50), texto = str(b.texto, 240); if (!titulo || !texto) throw falla('Escribe título y mensaje.');
      const ms = await this.todos(), env = this.env, g = ms.filter((m) => m.google).length, a = ms.filter((m) => m.apple && Object.keys(m.apple).length);
      if (!(g && googleListo(env)) && !(a.length && appleAvisa(env))) throw falla('Todavía nadie tiene la tarjeta en su wallet. Usa los mensajes de WhatsApp de "Por regresar".', 409);
      if (g && googleListo(env)) { try { await googleAviso(env, titulo, texto); } catch (e) { throw falla(e.message, 502); } }
      if (a.length && appleAvisa(env)) { await this.st.put('aviso', titulo + ': ' + texto); for (const m of a) { await this.guarda(m); this.empuja({ ...m, google: 0 }, cfg); } }
      return { ok: true, enviados: { google: g, apple: a.length } };
    }

    const m = await this.st.get('m:' + str(b.id, 12).toUpperCase());
    if (!m) throw falla('No encontramos esa tarjeta.', 404);
    let gano = null;
    if (b.op === 'huella') {
      const a = cfg.actividades.find((x) => x.id === b.tipo); if (!a) throw falla('Elige a qué vino.');
      const hoy = diaMX(Date.now());
      if (!b.forzar && visitas(m).some((h) => diaMX(Date.parse(h.f)) === hoy)) throw falla(m.nombre + ' ya recibió su huella de hoy.', 409, { repetida: true });
      const primera = !visitas(m).length, topico = cfg.topicos.some((t) => t.id === b.topico) ? b.topico : '';
      const lote = azar(6);
      for (let i = 0; i < a.huellas; i++) gano = agregarHuella(m, { tipo: a.id, topico, por: quien, lote }, cfg) || gano;
      if (primera) await this.camada(m, cfg, true);
    } else if (b.op === 'deshacer') {
      const u = m.huellas[m.huellas.length - 1];
      if (!u || u.tipo === 'regalo') throw falla('No hay huellas que quitar.');
      const quita = m.huellas.filter((h) => (u.lote ? h.lote === u.lote : h.id === u.id)).map((h) => h.id);
      if (m.premios.some((p) => quita.includes(p.h) && p.canjeado)) throw falla('Esa huella ya dio un premio que se entregó.', 409);
      m.huellas = m.huellas.filter((h) => !quita.includes(h.id)); m.premios = m.premios.filter((p) => !quita.includes(p.h));
      m.vuelta = Math.max(1, ...m.huellas.map((h) => h.v));
      if (!visitas(m).length) await this.camada(m, cfg, false); // era su primera visita: deja de contar en la camada
    } else if (b.op === 'canje') {
      const p = m.premios.find((x) => x.id === b.premio); if (!p) throw falla('Ese premio no existe.', 404);
      if (p.canjeado) throw falla('Ese premio ya se entregó.', 409);
      if (Date.parse(p.vence) < Date.now() && !b.forzar) throw falla('Ese premio ya venció.', 409, { vencido: true });
      p.canjeado = new Date().toISOString(); p.por = quien;
    } else if (b.op === 'camada') { // sumar o quitar a mano a alguien que vino sin registrarse
      const lista = m.camada || [];
      if (b.quitar) { const i = lista.map((c) => !!c.por).lastIndexOf(true); if (i < 0) throw falla('No hay personas sumadas a mano que quitar.'); m.camada = lista.filter((_, j) => j !== i); }
      else m.camada = lista.concat({ de: 'mano-' + azar(6), f: new Date().toISOString(), vino: new Date().toISOString(), por: quien });
      const antes = m.premios.length; premiarCamada(m, cfg); if (m.premios.length > antes) gano = m.premios[m.premios.length - 1];
    } else if (b.op === 'invito') {
      if (m.invito) throw falla('Ya tiene registrado quién le invitó.', 409);
      if (visitas(m).length) throw falla('Solo se puede anotar antes de su primera visita.', 409);
      const am = await this.por('ref', str(b.ref, 12).toUpperCase());
      if (!am || am.id === m.id) throw falla('No encontramos a quien le invitó.', 404);
      await this.invitar(m, am, cfg);
    } else if (b.op === 'borrar') {
      const am = m.invito && (await this.st.get('m:' + m.invito));
      if (am && (am.camada || []).some((c) => c.de === m.id && !c.vino)) { am.camada = am.camada.filter((c) => c.de !== m.id); await this.guarda(am); this.empuja(am, cfg); }
      await this.st.delete(['m:' + m.id, 'tel:' + m.tel, 'k:' + m.k, 'ref:' + m.ref]); return { ok: true, borrado: m.id };
    } else throw falla('Operación desconocida.');
    await this.guarda(m); this.empuja(m, cfg);
    return { ok: true, gano, miembro: this.privada(m, cfg) };
  }

  async pase(m, cfg, cual) {
    const ambas = cual === 'ambas', v = vista(m, cfg), aviso = await this.st.get('aviso');
    let z; try { z = await (ambas ? applePaquete(this.env, m, v, aviso) : applePase(this.env, m, v, aviso, cual)); } catch (e) { console.warn('pase', String(e)); throw falla('No pudimos crear el pase de Apple. Revisa los certificados.', 502); }
    return new Response(z, { headers: { 'content-type': 'application/vnd.apple.pkpass' + (ambas ? 'es' : ''), 'content-disposition': 'attachment; filename="tratak-cat.pkpass' + (ambas ? 'es' : '') + '"', 'last-modified': new Date(m.act).toUTCString(), 'cache-control': 'no-store' } });
  }
  // Servicio web que Apple Wallet consulta para mantener el pase al día.
  async apple(req, url, ruta, cfg) {
    const s = ruta.split('/').map(decodeURIComponent), vacio = (c) => new Response(null, { status: c });
    if (s[0] === 'log') return vacio(200);
    if (s[0] === 'devices' && s[2] === 'registrations' && s[3] === this.env.APPLE_PASS_TYPE_ID && req.method === 'GET' && !s[4]) {
      const desde = Number(url.searchParams.get('passesUpdatedSince')) || 0;
      const ms = (await this.todos()).filter((m) => (m.apple && m.apple[s[1]]) || (m.appleC && m.appleC[s[1]])), n = ms.filter((m) => m.act > desde);
      if (!n.length) return vacio(ms.length ? 204 : 404);
      return json({ serialNumbers: n.flatMap((m) => [m.apple && m.apple[s[1]] && m.id, m.appleC && m.appleC[s[1]] && m.id + 'C'].filter(Boolean)), lastUpdated: String(Math.max(...n.map((m) => m.act))) });
    }
    const serie = s[0] === 'passes' ? s[2] : s[4], tipo = s[0] === 'passes' ? s[1] : s[3];
    const m = serie && tipo === this.env.APPLE_PASS_TYPE_ID && (await this.st.get('m:' + str(serie, 12).slice(0, 8)));
    const esC = !!serie && serie.length === 9 && serie.endsWith('C'), campo = esC ? 'appleC' : 'apple';
    if (!m || (serie !== m.id && !esC) || !(await iguales(req.headers.get('authorization') || '', 'ApplePass ' + m.tok))) return vacio(401);
    if (s[0] === 'passes' && req.method === 'GET') return Date.parse(req.headers.get('if-modified-since') || 0) >= Math.floor(m.act / 1000) * 1000 ? vacio(304) : this.pase(m, cfg, esC ? 'camada' : 'vidas');
    if (s[0] === 'devices' && req.method === 'POST') {
      const t = str((await req.json().catch(() => ({}))).pushToken, 200); if (!/^[0-9a-fA-F]+$/.test(t)) return vacio(400);
      const ya = m[campo] && m[campo][s[1]]; m[campo] = { ...(m[campo] || {}), [str(s[1], 100)]: t }; await this.st.put('m:' + m.id, m); return vacio(ya ? 200 : 201);
    }
    if (s[0] === 'devices' && req.method === 'DELETE') { if (m[campo]) delete m[campo][s[1]]; await this.st.put('m:' + m.id, m); return vacio(200); }
    return vacio(404);
  }
}

export const handleLealtad = (req, env) => env.LEALTAD.get(env.LEALTAD.idFromName('nueve-vidas')).fetch(req);
