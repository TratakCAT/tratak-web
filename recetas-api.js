// Recetas de TRATAK CAT, protegidas en el servidor.
// Este repositorio es PÚBLICO: nunca escribas aquí fórmulas ni claves. Viven en un
// Durable Object de Cloudflare y solo salen, de una en una, con la clave correcta.
// El panel (recetas-admin.html) se activa con el secreto RECETAS_PASSWORD.

// Carga inicial: la primera vez que arranca vacío, copia las recetas de la última
// versión pública anterior a este cambio. Después ya no se usa.
const ORIGEN = 'https://raw.githubusercontent.com/TratakCAT/tratak-web/22e7d9e96f7ab0cd75ae54b138b57a7cf012ff5d/recetas.html';
const VENTANA = 15 * 60e3, MAX_IP = 20, MAX_RECETA = 60, MAX_ADMIN = 10;
const enc = new TextEncoder();
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const falla = (msg, status = 400) => Object.assign(new Error(msg), { status });
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(String(s))));
const igual = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const norm = (t) => String(t == null ? '' : t).slice(0, 200).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
// Huella de las claves originales; se conserva solo hasta que cambies cada clave.
function cyrb53(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const nuevaHuella = async (clave) => { const sal = hex(crypto.getRandomValues(new Uint8Array(16))); return { sal, h: await sha(sal + ':' + norm(clave)) }; };
async function claveOk(r, clave) {
  const c = norm(clave);
  if (!c) return false;
  return r.clave ? igual(r.clave.h, await sha(r.clave.sal + ':' + c)) : !!r.hash && igual(r.hash, cyrb53(c));
}

// Deja pasar solo recetas con la forma esperada.
export function limpiar(lista) {
  if (!Array.isArray(lista) || !lista.length || lista.length > 300) throw falla('El archivo no trae una lista de recetas.');
  const txt = (v, m) => String(v == null ? '' : v).slice(0, m), textos = (v) => (Array.isArray(v) ? v : []).slice(0, 60).map((x) => txt(x, 3000));
  const vistos = new Set();
  return lista.map((r) => {
    const n = Number(r && r.n);
    if (!Number.isInteger(n) || n < 1 || n > 9999 || vistos.has(n)) throw falla('Hay una receta sin número válido o con número repetido.');
    vistos.add(n);
    if (!['b', 's', 'c'].includes(r.g)) throw falla('La receta ' + n + ' no tiene un grupo válido (b, s o c).');
    const ing = (Array.isArray(r.ing) ? r.ing : []).slice(0, 60).map((i) => {
      if (!Array.isArray(i) || !Number.isFinite(i[1]) || i[1] < 0) throw falla('La receta ' + n + ' tiene un ingrediente sin cantidad.');
      return [txt(i[0], 200), i[1], txt(i[2], 12)];
    });
    const o = { n, g: r.g, nombre: txt(r.nombre, 200), ing, desc: txt(r.desc, 3000), notas: textos(r.notas), pasos: textos(r.pasos), fuente: txt(r.fuente, 3000), texto: textos(r.texto) };
    if (r.clave && /^[0-9a-f]{64}$/.test(r.clave.h) && /^[0-9a-f]{32}$/.test(r.clave.sal)) o.clave = { sal: r.clave.sal, h: r.clave.h };
    else if (/^[0-9a-z]{4,14}$/.test(r.hash || '')) o.hash = r.hash;
    return o;
  });
}

export class RecetasDB {
  constructor(state, env) { this.st = state.storage; this.env = env; this.state = state; }

  async fetch(req) {
    try { return await this.ruta(req); }
    catch (e) { if (!e.status) console.error(e); return json({ error: e.status ? e.message : 'Algo falló. Intenta de nuevo.' }, e.status || 500); }
  }

  async lista() {
    let l = [...(await this.st.list({ prefix: 'r:' })).values()];
    if (!l.length) {
      this.siembra = this.siembra || this.sembrar().finally(() => { this.siembra = null; });
      await this.siembra;
      l = [...(await this.st.list({ prefix: 'r:' })).values()];
    }
    return l.sort((a, b) => a.n - b.n);
  }
  async sembrar() {
    const r = await fetch(ORIGEN);
    if (!r.ok) throw falla('Las recetas aún no están cargadas. Intenta en unos minutos.', 503);
    const m = (await r.text()).match(/var RECETAS = (\[.*\]);\s*$/m);
    if (!m) throw falla('Las recetas aún no están cargadas.', 503);
    await this.guardar(limpiar(JSON.parse(m[1])));
  }
  async guardar(l) { for (let i = 0; i < l.length; i += 100) await this.st.put(Object.fromEntries(l.slice(i, i + 100).map((r) => ['r:' + r.n, r]))); }

  // Cuenta el intento ANTES de comprobar la clave, para que no se puedan mandar muchos a la vez.
  async freno(clave, max) {
    return this.st.transaction(async (t) => {
      const ahora = Date.now(), x = (await t.get(clave)) || { n: 0, hasta: 0 };
      if (x.hasta <= ahora) { x.n = 0; x.hasta = ahora + VENTANA; }
      if (x.n >= max) return false;
      x.n++; await t.put(clave, x); return true;
    });
  }
  async devolver(clave) { const x = await this.st.get(clave); if (x && x.n > 0) { x.n--; await this.st.put(clave, x); } }
  async alarm() { const ahora = Date.now(), v = [...(await this.st.list({ prefix: 'f:' }))].filter(([, x]) => x.hasta <= ahora).map(([k]) => k); for (let i = 0; i < v.length; i += 100) await this.st.delete(v.slice(i, i + 100)); }

  async ruta(req) {
    const p = new URL(req.url).pathname.replace(/^\/api\/recetas\/?/, '');
    if (req.method === 'GET' && !p) return json({ recetas: (await this.lista()).map((r) => ({ n: r.n, g: r.g })) });
    if (req.method !== 'POST') throw falla('No encontrado', 404);
    const texto = await req.text();
    if (texto.length > 1e6) throw falla('El archivo es demasiado grande.', 413);
    let b; try { b = JSON.parse(texto) || {}; } catch (e) { throw falla('Solicitud inválida.'); }
    const ip = (await sha('tk:' + (req.headers.get('cf-connecting-ip') || 'local'))).slice(0, 16);
    if (!(await this.st.getAlarm())) await this.st.setAlarm(Date.now() + 36e5);

    if (p === 'abrir') {
      const kIp = 'f:ip:' + ip, kR = 'f:r:' + Number(b.n), espera = 'Demasiados intentos. Espera 15 minutos.';
      const r = Number.isInteger(b.n) && (await this.lista()).find((x) => x.n === b.n);
      if (!r) throw falla('Esa receta no existe.', 404);
      if (!(await this.freno(kIp, MAX_IP))) throw falla(espera, 429);
      if (!(await this.freno(kR, MAX_RECETA))) throw falla(espera, 429);
      if (!(await claveOk(r, b.clave))) throw falla('Esa no es la clave de esta receta.', 401);
      await this.devolver(kIp); await this.devolver(kR);
      const { clave, hash, ...publica } = r;
      return json(publica);
    }
    if (p.startsWith('admin/')) return this.admin(p.slice(6), b, ip);
    throw falla('No encontrado', 404);
  }

  async admin(op, b, ip) {
    const secreto = this.env.RECETAS_PASSWORD, k = 'f:adm:' + ip;
    if (!secreto) throw falla('Falta configurar el secreto RECETAS_PASSWORD en Cloudflare.', 503);
    if (!(await this.freno(k, MAX_ADMIN))) throw falla('Demasiados intentos. Espera 15 minutos.', 429);
    if (!igual(await sha(b.password || ''), await sha(secreto))) throw falla('Contraseña incorrecta.', 401);
    await this.devolver(k);
    const l = await this.lista();
    if (op === 'lista') return json({ recetas: l.map((r) => ({ n: r.n, g: r.g, nombre: r.nombre, nueva: !!r.clave, sin: !r.clave && !r.hash })) });
    if (op === 'respaldo') return json({ recetas: l });
    if (op === 'claves') {
      const c = Object.entries(b.claves || {}).filter(([, v]) => norm(v));
      if (!c.length) throw falla('Escribe al menos una clave nueva.');
      const cambios = [];
      for (const [n, v] of c) {
        const r = l.find((x) => x.n === Number(n));
        if (!r) throw falla('La receta ' + Number(n) + ' no existe.');
        if (norm(v).length < 6) throw falla('La clave de la receta ' + r.n + ' es muy corta: usa 6 caracteres o más.');
        const { hash, ...resto } = r; cambios.push({ ...resto, clave: await nuevaHuella(v) });
      }
      await this.guardar(cambios);
      return json({ ok: true, cambiadas: cambios.length });
    }
    if (op === 'cargar') {
      const n = limpiar(b.recetas), quedan = new Set(n.map((r) => 'r:' + r.n));
      // Si el archivo no trae la clave de una receta que ya existía, se conserva la actual.
      n.forEach((r) => { const v = l.find((x) => x.n === r.n); if (v && !r.clave && !r.hash) { if (v.clave) r.clave = v.clave; else if (v.hash) r.hash = v.hash; } });
      await this.guardar(n);
      const sobran = l.map((r) => 'r:' + r.n).filter((x) => !quedan.has(x));
      for (let i = 0; i < sobran.length; i += 100) await this.st.delete(sobran.slice(i, i + 100));
      return json({ ok: true, total: n.length });
    }
    throw falla('No encontrado', 404);
  }
}

export async function handleRecetas(req, env) {
  if (!env.RECETAS) return json({ error: 'Falta el Durable Object RECETAS en la configuración.' }, 503);
  return env.RECETAS.get(env.RECETAS.idFromName('recetas')).fetch(req);
}
