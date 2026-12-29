// Tarjetas "Nueve Vidas" para Google Wallet y Apple Wallet.
// Todo se firma aquí con las llaves guardadas como secretos en Cloudflare
// (nunca en el repositorio, que es público). Si faltan, la tarjeta web sigue funcionando.

const enc = new TextEncoder();
const SITIO = 'https://tratakcat.com';
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
const b64u = (u8) => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const pemDer = (pem) => {
  const m = String(pem).replace(/\\n/g, '\n').match(/-----BEGIN [^-]+-----([\s\S]+?)-----END/);
  return Uint8Array.from(atob((m ? m[1] : pem).replace(/\s+/g, '')), (c) => c.charCodeAt(0));
};
const llaveRSA = (pem) => crypto.subtle.importKey('pkcs8', pemDer(pem), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);

// ---------- Google Wallet ----------
export const googleListo = (env) => !!(env.GOOGLE_WALLET_ISSUER && env.GOOGLE_WALLET_CUENTA);
let gToken = null;

async function jwtGoogle(cuenta, claims) {
  const h = b64u(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: cuenta.private_key_id })));
  const p = b64u(enc.encode(JSON.stringify(claims)));
  const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await llaveRSA(cuenta.private_key), enc.encode(h + '.' + p));
  return h + '.' + p + '.' + b64u(new Uint8Array(firma));
}
async function google(env, metodo, ruta, cuerpo) {
  const cuenta = JSON.parse(env.GOOGLE_WALLET_CUENTA);
  const ahora = Math.floor(Date.now() / 1000);
  if (!gToken || gToken.exp < ahora + 60) {
    const aserto = await jwtGoogle(cuenta, { iss: cuenta.client_email, scope: 'https://www.googleapis.com/auth/wallet_object.issuer', aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3600 });
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + aserto });
    const d = await r.json();
    if (!d.access_token) throw new Error('Google no aceptó la cuenta de servicio.');
    gToken = { t: d.access_token, exp: ahora + (d.expires_in || 3600) };
  }
  return fetch('https://walletobjects.googleapis.com/walletobjects/v1/' + ruta, { method: metodo, headers: { authorization: 'Bearer ' + gToken.t, 'content-type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
}
const gClase = (env) => env.GOOGLE_WALLET_ISSUER + '.nueve_vidas';
const gId = (env, m) => env.GOOGLE_WALLET_ISSUER + '.sv_' + m.id;
const txt = (es) => ({ defaultValue: { language: 'es-MX', value: es } });
const img = (ruta, desc) => ({ sourceUri: { uri: SITIO + ruta }, contentDescription: txt(desc) });

function objetoGoogle(env, m, v) {
  return {
    id: gId(env, m), classId: gClase(env), state: 'ACTIVE',
    accountId: m.id, accountName: m.nombre,
    loyaltyPoints: { label: 'Huellas', balance: { string: v.huellas.length + ' de ' + v.meta } },
    secondaryLoyaltyPoints: { label: 'Vuelta', balance: { string: String(m.vuelta) } },
    barcode: { type: 'QR_CODE', value: SITIO + '/caja#' + m.id, alternateText: m.id },
    heroImage: img('/images/lealtad/google-' + v.huellas.length + '.png', v.huellas.length + ' de ' + v.meta + ' huellas'),
    textModulesData: [
      { id: 'premio', header: v.porCanjear.length ? 'Premio listo' : 'Siguiente premio', body: v.porCanjear.length ? v.porCanjear.map((p) => p.titulo).join(' · ') : v.siguiente },
    ],
    linksModuleData: { uris: [{ id: 'tarjeta', uri: SITIO + '/nueve-vidas#k=' + m.k, description: 'Ver mi tarjeta completa' }, { id: 'exp', uri: SITIO + '/experiencias', description: 'Próximas experiencias' }] },
  };
}
// La Camada es un segundo pase: su QR sirve para invitar.
const gClaseC = (env) => env.GOOGLE_WALLET_ISSUER + '.la_camada';
const invita = (m) => SITIO + '/nueve-vidas?r=' + m.ref;
const estadoCamada = (c) => { const f = c.meta - c.lleva; return f ? 'Te falta' + (f === 1 ? ' 1 persona' : 'n ' + f + ' personas') : 'Premio listo'; };
function objetoCamada(env, m, v) {
  const c = v.camada;
  return {
    id: env.GOOGLE_WALLET_ISSUER + '.lc_' + m.id, classId: gClaseC(env), state: 'ACTIVE', accountId: m.id, accountName: m.nombre,
    loyaltyPoints: { label: 'Personas', balance: { string: c.lleva + ' de ' + c.meta } },
    barcode: { type: 'QR_CODE', value: invita(m), alternateText: 'QR para invitar' },
    heroImage: img('/images/lealtad/google-c' + c.lleva + '.png', c.lleva + ' de ' + c.meta + ' personas'),
    textModulesData: [{ id: 'premio', header: estadoCamada(c), body: c.titulo + '. ' + c.detalle }],
    linksModuleData: { uris: [{ id: 'invitar', uri: invita(m), description: 'Mi enlace para invitar' }, { id: 'tarjeta', uri: SITIO + '/nueve-vidas#k=' + m.k, description: 'Ver mis tarjetas' }] },
  };
}
async function googleClase(env, id, nombre, color) {
  const clase = {
    id, issuerName: 'TRATAK CAT', programName: nombre, countryCode: 'MX', reviewStatus: 'UNDER_REVIEW',
    hexBackgroundColor: color, programLogo: img('/images/lealtad/logo-google.png', 'TRATAK CAT'),
    multipleDevicesAndHoldersAllowedStatus: 'ONE_USER_ALL_DEVICES',
  };
  let r = await google(env, 'GET', 'loyaltyClass/' + id);
  if (r.status === 404) r = await google(env, 'POST', 'loyaltyClass', clase);
  if (!r.ok) throw new Error('Google Wallet no pudo crear el programa (' + r.status + ').');
}
export async function googleGuardar(env, m, v) { // un solo toque guarda las dos tarjetas
  await googleClase(env, gClase(env), v.programa, '#1f1a2b');
  await googleClase(env, gClaseC(env), v.camada.nombre, '#4a2f86');
  const objetos = [objetoGoogle(env, m, v), objetoCamada(env, m, v)];
  for (const o of objetos) {
    let r = await google(env, 'POST', 'loyaltyObject', o);
    if (r.status === 409) r = await google(env, 'PUT', 'loyaltyObject/' + o.id, o);
    if (!r.ok) throw new Error('Google Wallet no pudo crear tu tarjeta (' + r.status + ').');
  }
  const cuenta = JSON.parse(env.GOOGLE_WALLET_CUENTA);
  const jwt = await jwtGoogle(cuenta, { iss: cuenta.client_email, aud: 'google', typ: 'savetowallet', iat: Math.floor(Date.now() / 1000), origins: [SITIO], payload: { loyaltyObjects: objetos.map((o) => ({ id: o.id, classId: o.classId })) } });
  return 'https://pay.google.com/gp/v/save/' + jwt;
}
export async function googleActualizar(env, m, v) {
  for (const o of [objetoGoogle(env, m, v), objetoCamada(env, m, v)]) {
    const r = await google(env, 'PATCH', 'loyaltyObject/' + o.id, { ...o, notifyPreference: 'NOTIFY_ON_UPDATE' });
    if (!r.ok && r.status !== 404) throw new Error('Google Wallet ' + r.status);
  }
}
export async function googleAviso(env, titulo, texto) {
  const r = await google(env, 'POST', 'loyaltyClass/' + gClase(env) + '/addMessage', { message: { id: 'a' + Date.now(), header: titulo, body: texto, messageType: 'TEXT_AND_NOTIFY' } });
  if (!r.ok) throw new Error('Google Wallet no envió el aviso (' + r.status + ').');
}

// ---------- Apple Wallet ----------
export const appleListo = (env) => !!(env.APPLE_PASS_TYPE_ID && env.APPLE_TEAM_ID && env.APPLE_CERT && env.APPLE_KEY && env.APPLE_WWDR);
export const appleAvisa = (env) => appleListo(env) && !!(env.APPLE_PUSH_KEY && env.APPLE_PUSH_KEY_ID);

// DER mínimo para armar la firma PKCS#7 separada que pide Apple.
const junta = (...a) => { const t = a.reduce((n, x) => n + x.length, 0), o = new Uint8Array(t); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const tlv = (tag, ...c) => { const v = junta(...c), n = v.length; const L = n < 128 ? [n] : n < 256 ? [0x81, n] : n < 65536 ? [0x82, n >> 8, n & 255] : [0x83, n >> 16, (n >> 8) & 255, n & 255]; return junta(Uint8Array.from([tag, ...L]), v); };
const oid = (s) => { const p = s.split('.').map(Number), o = [p[0] * 40 + p[1]]; for (const n of p.slice(2)) { const b = [n & 127]; let x = Math.floor(n / 128); while (x) { b.unshift((x & 127) | 128); x = Math.floor(x / 128); } o.push(...b); } return tlv(6, Uint8Array.from(o)); };
const NULO = Uint8Array.from([5, 0]);
function leer(b, i) { // devuelve {ini, val, fin} del elemento DER en i
  let n = b[i + 1], j = i + 2;
  if (n & 128) { let k = n & 127; n = 0; while (k--) n = n * 256 + b[j++]; }
  return { ini: i, val: j, fin: j + n };
}
function emisorYSerie(cert) {
  const tbs = leer(cert, leer(cert, 0).val);
  let e = leer(cert, tbs.val);
  if (cert[e.ini] === 0xa0) e = leer(cert, e.fin);
  const serie = cert.slice(e.ini, e.fin), alg = leer(cert, e.fin), em = leer(cert, alg.fin);
  return tlv(0x30, cert.slice(em.ini, em.fin), serie);
}
export async function firmaPKCS7(datos, certPem, llavePem, wwdrPem) {
  const cert = pemDer(certPem), wwdr = pemDer(wwdrPem);
  const sha256 = tlv(0x30, oid('2.16.840.1.101.3.4.2.1'), NULO);
  const huella = new Uint8Array(await crypto.subtle.digest('SHA-256', datos));
  const hora = new Date().toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z';
  const attr = (o, v) => tlv(0x30, oid(o), tlv(0x31, v));
  const attrs = junta(attr('1.2.840.113549.1.9.3', oid('1.2.840.113549.1.7.1')), attr('1.2.840.113549.1.9.5', tlv(0x17, enc.encode(hora))), attr('1.2.840.113549.1.9.4', tlv(4, huella)));
  const firma = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await llaveRSA(llavePem), tlv(0x31, attrs)));
  const uno = Uint8Array.from([2, 1, 1]);
  const firmante = tlv(0x30, uno, emisorYSerie(cert), sha256, tlv(0xa0, attrs), tlv(0x30, oid('1.2.840.113549.1.1.1'), NULO), tlv(4, firma));
  return tlv(0x30, oid('1.2.840.113549.1.7.2'), tlv(0xa0, tlv(0x30, uno, tlv(0x31, sha256), tlv(0x30, oid('1.2.840.113549.1.7.1')), tlv(0xa0, cert, wwdr), tlv(0x31, firmante))));
}
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u) => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zip(archivos) { // sin compresión: basta para un .pkpass
  const partes = [], central = []; let pos = 0;
  for (const [nombre, dat] of archivos) {
    const n = enc.encode(nombre), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), crc = crc32(dat);
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(12, 33, true); h.setUint32(14, crc, true); h.setUint32(18, dat.length, true); h.setUint32(22, dat.length, true); h.setUint16(26, n.length, true);
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(14, 33, true); c.setUint32(16, crc, true); c.setUint32(20, dat.length, true); c.setUint32(24, dat.length, true); c.setUint16(28, n.length, true); c.setUint32(42, pos, true);
    partes.push(new Uint8Array(h.buffer), n, dat); central.push(new Uint8Array(c.buffer), n); pos += 30 + n.length + dat.length;
  }
  const cd = junta(...central), f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, archivos.length, true); f.setUint16(10, archivos.length, true); f.setUint32(12, cd.length, true); f.setUint32(16, pos, true);
  return junta(...partes, cd, new Uint8Array(f.buffer));
}
export async function applePase(env, m, v, aviso, cual = 'vidas') {
  const camada = cual === 'camada', c = v.camada, n = camada ? 'c' + c.lleva : v.huellas.length;
  const premio = v.porCanjear.length ? { key: 'premio', label: 'PREMIO LISTO', value: v.porCanjear[0].titulo } : { key: 'premio', label: 'SIGUIENTE PREMIO', value: v.siguiente };
  const nombre = { key: 'nombre', label: 'NOMBRE', value: m.nombre }, liga = { key: 'liga', label: 'Mis tarjetas y reglas', value: SITIO + '/nueve-vidas#k=' + m.k };
  const pase = {
    formatVersion: 1, passTypeIdentifier: env.APPLE_PASS_TYPE_ID, teamIdentifier: env.APPLE_TEAM_ID, serialNumber: m.id + (camada ? 'C' : ''),
    webServiceURL: SITIO + '/api/lealtad/apple/', authenticationToken: m.tok,
    organizationName: 'TRATAK CAT', description: 'Tarjeta ' + (camada ? c.nombre : v.programa) + ' de TRATAK CAT', logoText: camada ? c.nombre : v.programa,
    foregroundColor: 'rgb(246,239,224)', labelColor: camada ? 'rgb(217,200,255)' : 'rgb(190,168,240)', backgroundColor: camada ? 'rgb(74,47,134)' : 'rgb(31,26,43)',
    barcodes: [{ format: 'PKBarcodeFormatQR', message: camada ? invita(m) : SITIO + '/caja#' + m.id, messageEncoding: 'iso-8859-1', altText: camada ? 'QR para invitar' : m.id }],
    storeCard: camada ? {
      headerFields: [{ key: 'personas', label: 'PERSONAS', value: c.lleva + ' de ' + c.meta, changeMessage: 'Tu camada va en %@' }],
      secondaryFields: [nombre, { key: 'premio', label: estadoCamada(c).toUpperCase(), value: c.titulo }],
      backFields: [{ key: 'detalle', label: 'Trae a ' + c.meta + ' personas', value: c.titulo + '. ' + c.detalle }, { key: 'invitar', label: 'Mi enlace para invitar', value: invita(m) }, liga],
    } : {
      headerFields: [{ key: 'huellas', label: 'HUELLAS', value: n + ' de ' + v.meta, changeMessage: 'Tu tarjeta va en %@ huellas' }],
      secondaryFields: [nombre, premio],
      backFields: [
        ...(aviso ? [{ key: 'aviso', label: 'Aviso', value: aviso, changeMessage: '%@' }] : []),
        ...v.premios.map((p) => ({ key: 'p' + p.n, label: p.n + ' huellas', value: p.titulo + '. ' + p.detalle })), liga,
      ],
    },
  };
  const archivos = [['pass.json', enc.encode(JSON.stringify(pase))]];
  const imgs = [['icon.png', 'icon.png'], ['icon@2x.png', 'icon-2x.png'], ['icon@3x.png', 'icon-3x.png'], ['logo.png', 'logo.png'], ['logo@2x.png', 'logo-2x.png'], ['logo@3x.png', 'logo-3x.png'], ['strip.png', 'apple-' + n + '.png'], ['strip@2x.png', 'apple-' + n + '-2x.png'], ['strip@3x.png', 'apple-' + n + '-3x.png']];
  for (const [en, ruta] of imgs) {
    const r = await env.ASSETS.fetch(new Request(SITIO + '/images/lealtad/' + ruta));
    if (!r.ok) throw new Error('Falta la imagen ' + ruta);
    archivos.push([en, new Uint8Array(await r.arrayBuffer())]);
  }
  const man = {};
  for (const [nombre, dat] of archivos) man[nombre] = [...new Uint8Array(await crypto.subtle.digest('SHA-1', dat))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const manifiesto = enc.encode(JSON.stringify(man));
  archivos.push(['manifest.json', manifiesto], ['signature', await firmaPKCS7(manifiesto, env.APPLE_CERT, env.APPLE_KEY, env.APPLE_WWDR)]);
  return zip(archivos);
}
// Los dos pases en un solo archivo: el iPhone ofrece agregarlos juntos.
export const applePaquete = async (env, m, v, aviso) => zip([['nueve-vidas.pkpass', await applePase(env, m, v, aviso)], ['la-camada.pkpass', await applePase(env, m, v, aviso, 'camada')]]);
let aToken = null;
export async function appleAvisar(env, dispositivo) { // toque silencioso: el iPhone vuelve a pedir la tarjeta
  const ahora = Math.floor(Date.now() / 1000);
  if (!aToken || aToken.iat < ahora - 2400) {
    const llave = await crypto.subtle.importKey('pkcs8', pemDer(env.APPLE_PUSH_KEY), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const b = b64u(enc.encode(JSON.stringify({ alg: 'ES256', kid: env.APPLE_PUSH_KEY_ID }))) + '.' + b64u(enc.encode(JSON.stringify({ iss: env.APPLE_TEAM_ID, iat: ahora })));
    const f = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, llave, enc.encode(b));
    aToken = { iat: ahora, t: b + '.' + b64u(new Uint8Array(f)) };
  }
  const r = await fetch('https://api.push.apple.com/3/device/' + dispositivo, { method: 'POST', headers: { authorization: 'bearer ' + aToken.t, 'apns-topic': env.APPLE_PASS_TYPE_ID }, body: '{}' });
  return r.status;
}
