// Cuentas de Jaque y Mate: Cloudflare Pages Functions + base de datos D1 (binding "DB").
// No se piden correos ni nombres. La contraseña nunca llega aquí: el navegador la convierte antes
// en una clave derivada (PBKDF2, 300 000 vueltas) y de esa clave solo se guarda un hash con sal.
// El progreso es un texto opaco (JSON comprimido en base64) con un número de versión.

import { TABLAS, BORRAR, ANOTAR, SIN_PREPARAR, accionesPartidas } from './_partidas.js';
import { TABLAS_TORNEO, BORRAR_TORNEO, accionesTorneos } from './_torneos.js';

const MAX_DATOS = 1_900_000;   // D1 admite hasta 2 MB por valor
const MAX_CUENTAS = 500;       // el sitio es público: así nadie llena la base gratis
const DIAS_SESION = 180;
const MAX_AMIGOS = 100;       // amigos + solicitudes por cuenta
const MIN = 60_000, DIA = 86_400_000;
const EN_LINEA = 3 * MIN;     // cuánto dura el puntito verde sin noticias del navegador

const CORS = {
  'Access-Control-Allow-Origin': '*', // sin cookies: cada petición lleva su propio token
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
class Falla extends Error {
  constructor(status, error) { super(error); this.status = status; }
}

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const azar = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
function igual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Los límites van por conexión. Con IPv6 cada casa tiene un bloque /64 entero y puede cambiar de dirección cuando quiera,
// así que cuentan los primeros 4 grupos; con IPv4, la dirección completa.
function red(ip) {
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [a, b] = ip.toLowerCase().split('::'), izq = a ? a.split(':') : [], der = b ? b.split(':') : [];
  const g = b === undefined ? izq : [...izq, ...Array(Math.max(0, 8 - izq.length - der.length)).fill('0'), ...der];
  return g.slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

let tablas = null;
function preparar(db) {
  tablas ??= db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS cuentas (id INTEGER PRIMARY KEY AUTOINCREMENT, usuario TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL,
      sal TEXT NOT NULL, clave TEXT NOT NULL, recup TEXT NOT NULL, creada INTEGER NOT NULL)`),
    db.prepare('CREATE TABLE IF NOT EXISTS sesiones (token TEXT PRIMARY KEY, cuenta INTEGER NOT NULL, vence INTEGER NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS sesiones_cuenta ON sesiones (cuenta)'),
    db.prepare('CREATE TABLE IF NOT EXISTS progreso (cuenta INTEGER PRIMARY KEY, rev INTEGER NOT NULL, datos TEXT NOT NULL, fecha INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS intentos (quien TEXT PRIMARY KEY, n INTEGER NOT NULL, vence INTEGER NOT NULL)'),
    // Una fila por pareja, con x < y. "pidio" es quien mandó la solicitud; hasta que la otra persona acepta no se ve nada
    db.prepare(`CREATE TABLE IF NOT EXISTS amistades (x INTEGER NOT NULL, y INTEGER NOT NULL, pidio INTEGER NOT NULL,
      aceptada INTEGER NOT NULL, fecha INTEGER NOT NULL, PRIMARY KEY (x, y))`),
    db.prepare('CREATE INDEX IF NOT EXISTS amistades_y ON amistades (y)'),
    // Lo único que ven los amigos: Elo estimado y logros (los calcula el navegador de cada uno)
    db.prepare('CREATE TABLE IF NOT EXISTS fichas (cuenta INTEGER PRIMARY KEY, elo INTEGER, logros TEXT NOT NULL, fecha INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS presencia (cuenta INTEGER PRIMARY KEY, visto INTEGER NOT NULL)'),
    ...[...TABLAS, ...TABLAS_TORNEO].map(q => db.prepare(q)),
  ]).catch(e => { tablas = null; throw e; });
  return tablas;
}

// Suma un intento y corta si se pasó del límite. Se cuenta antes de comprobar la clave,
// así varias peticiones a la vez no se saltan el límite.
async function limite(db, quien, max, ventana) {
  const ahora = Date.now();
  const r = await db.prepare(`INSERT INTO intentos (quien, n, vence) VALUES (?1, 1, ?2)
    ON CONFLICT (quien) DO UPDATE SET n = CASE WHEN vence < ?3 THEN 1 ELSE n + 1 END, vence = CASE WHEN vence < ?3 THEN ?2 ELSE vence END
    RETURNING n`).bind(quien, ahora + ventana, ahora).first();
  if (r.n > max) throw new Falla(429, 'muchos-intentos');
}

function leerUsuario(v) {
  const nombre = String(v ?? '').normalize('NFC').trim();
  if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(nombre)) throw new Falla(400, 'usuario-invalido');
  return { nombre, usuario: nombre.toLowerCase() };
}
function leerClave(v) {
  if (typeof v !== 'string' || !/^[0-9a-f]{64}$/.test(v)) throw new Falla(400, 'datos-invalidos');
  return v;
}
async function cuerpo(request) {
  const t = await request.text();
  if (t.length > 2000) throw new Falla(413, 'datos-invalidos');
  try {
    const o = JSON.parse(t);
    if (o && typeof o === 'object') return o;
  } catch { /* cae abajo */ }
  throw new Falla(400, 'datos-invalidos');
}

async function abrirSesion(db, cuenta) {
  const token = azar(32), ahora = Date.now();
  await db.batch([
    db.prepare('DELETE FROM sesiones WHERE vence < ?').bind(ahora),
    db.prepare('DELETE FROM intentos WHERE vence < ?').bind(ahora),
    db.prepare('INSERT INTO sesiones (token, cuenta, vence) VALUES (?, ?, ?)').bind(await sha(token), cuenta, ahora + DIAS_SESION * DIA),
  ]);
  return token;
}
async function sesion(db, request, env = {}) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('Authorization') || '');
  const token = m && await sha(m[1]);
  const s = token && await db.prepare(`SELECT s.cuenta, s.vence, c.usuario FROM sesiones s JOIN cuentas c ON c.id = s.cuenta
    WHERE s.token = ? AND s.vence > ?`).bind(token, Date.now()).first();
  if (!s) throw new Falla(401, 'sin-sesion');
  // se renueva sola mientras se use, como mucho una vez por semana
  if (s.vence < Date.now() + (DIAS_SESION - 7) * DIA)
    await db.prepare('UPDATE sesiones SET vence = ? WHERE token = ?').bind(Date.now() + DIAS_SESION * DIA, token).run();
  // El dueño es la cuenta escrita en la variable DUENO del proyecto en Cloudflare. Sin esa variable, nadie lo es.
  const jefe = String(env.DUENO || '').normalize('NFC').trim().toLowerCase();
  return { cuenta: s.cuenta, token, dueno: jefe !== '' && s.usuario === jefe };
}
// Comprueba usuario + clave (o código de recuperación) con límite de intentos
async function comprobar(db, ip, usuario, valor, campo) {
  await limite(db, `u:${campo}:${usuario}:${ip}`, 10, 15 * MIN);
  await limite(db, `t:${campo}:${usuario}`, 100, 15 * MIN);
  await limite(db, `i:${ip}`, 60, 15 * MIN);
  const c = await db.prepare('SELECT id, nombre, sal, clave, recup FROM cuentas WHERE usuario = ?').bind(usuario).first();
  const h = await sha((c ? c.sal : 'x') + valor);
  if (!c || !igual(h, c[campo])) throw new Falla(401, campo === 'recup' ? 'codigo-incorrecto' : 'clave-incorrecta');
  return c;
}

// --- amigos
const pareja = (a, b) => a < b ? [a, b] : [b, a];
async function sonAmigos(db, a, b) {
  return !!await db.prepare('SELECT 1 AS si FROM amistades WHERE x = ? AND y = ? AND aceptada = 1').bind(...pareja(a, b)).first();
}
// "En línea": escribe como mucho una vez por minuto y cuenta, para no gastar las escrituras gratis
async function marcarVisto(db, cuenta) {
  const ahora = Date.now();
  await db.prepare(`INSERT INTO presencia (cuenta, visto) VALUES (?1, ?2)
    ON CONFLICT (cuenta) DO UPDATE SET visto = ?2 WHERE visto < ?3`).bind(cuenta, ahora, ahora - MIN).run();
}
async function buscarOtro(db, request, yo) {
  const { usuario } = leerUsuario((await cuerpo(request)).usuario);
  const c = await db.prepare('SELECT id, nombre FROM cuentas WHERE usuario = ?').bind(usuario).first();
  if (!c) throw new Falla(404, 'usuario-no-existe');
  if (c.id === yo) throw new Falla(400, 'eres-tu');
  return c;
}

const ACCIONES = {
  async crear({ db, request, ip }) {
    const o = await cuerpo(request), { nombre, usuario } = leerUsuario(o.usuario), clave = leerClave(o.clave), recup = leerClave(o.recup);
    await limite(db, `c:${ip}`, 10, DIA);
    const { n } = await db.prepare('SELECT COUNT(*) AS n FROM cuentas').first();
    if (n >= MAX_CUENTAS) throw new Falla(403, 'cupo-lleno');
    const sal = azar(16);
    const r = await db.prepare(`INSERT INTO cuentas (usuario, nombre, sal, clave, recup, creada) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (usuario) DO NOTHING RETURNING id`).bind(usuario, nombre, sal, await sha(sal + clave), await sha(sal + recup), Date.now()).first();
    if (!r) throw new Falla(409, 'usuario-ocupado');
    return json({ nombre, token: await abrirSesion(db, r.id) });
  },

  async entrar({ db, request, ip }) {
    const o = await cuerpo(request), { usuario } = leerUsuario(o.usuario);
    const c = await comprobar(db, ip, usuario, leerClave(o.clave), 'clave');
    return json({ nombre: c.nombre, token: await abrirSesion(db, c.id) });
  },

  // Olvidó la contraseña: con el código pone una nueva, recibe otro código y se cierran las demás sesiones
  async recuperar({ db, request, ip }) {
    const o = await cuerpo(request), { usuario } = leerUsuario(o.usuario), clave = leerClave(o.clave), nuevo = leerClave(o.recupNuevo);
    const c = await comprobar(db, ip, usuario, leerClave(o.recup), 'recup');
    const sal = azar(16);
    await db.batch([
      db.prepare('UPDATE cuentas SET sal = ?, clave = ?, recup = ? WHERE id = ?').bind(sal, await sha(sal + clave), await sha(sal + nuevo), c.id),
      db.prepare('DELETE FROM sesiones WHERE cuenta = ?').bind(c.id),
    ]);
    return json({ nombre: c.nombre, token: await abrirSesion(db, c.id) });
  },

  async salir({ db, request }) {
    const s = await sesion(db, request);
    await db.prepare('DELETE FROM sesiones WHERE token = ?').bind(s.token).run();
    return json({ ok: true });
  },

  // Borra la cuenta y todo su progreso del servidor (pide la contraseña otra vez)
  async borrar({ db, request, ip }) {
    const s = await sesion(db, request), o = await cuerpo(request), { usuario } = leerUsuario(o.usuario);
    const c = await comprobar(db, ip, usuario, leerClave(o.clave), 'clave');
    if (c.id !== s.cuenta) throw new Falla(403, 'datos-invalidos');
    await db.batch([...BORRAR, ...BORRAR_TORNEO, 'DELETE FROM amistades WHERE x = ?1 OR y = ?1', 'DELETE FROM fichas WHERE cuenta = ?', 'DELETE FROM presencia WHERE cuenta = ?',
      'DELETE FROM progreso WHERE cuenta = ?', 'DELETE FROM sesiones WHERE cuenta = ?', 'DELETE FROM cuentas WHERE id = ?']
      .map(q => db.prepare(q).bind(c.id)));
    return json({ ok: true });
  },

  // Solo el dueño: pone un código de recuperación nuevo a quien olvidó su contraseña. Pide otra vez la clave del dueño.
  // No cambia la contraseña ni cierra sesiones: eso pasa cuando la persona usa el código.
  async codigo({ db, request, ip, env }) {
    const s = await sesion(db, request, env);
    if (!s.dueno) throw new Falla(403, 'no-eres-dueno');
    const o = await cuerpo(request), recup = leerClave(o.recup), amigo = leerUsuario(o.amigo).usuario;
    const yo = await comprobar(db, ip, leerUsuario(o.usuario).usuario, leerClave(o.clave), 'clave');
    if (yo.id !== s.cuenta) throw new Falla(403, 'no-eres-dueno');
    const c = await db.prepare('SELECT id, nombre, sal FROM cuentas WHERE usuario = ?').bind(amigo).first();
    if (!c) throw new Falla(404, 'usuario-no-existe');
    const r = await db.prepare('UPDATE cuentas SET recup = ? WHERE id = ? AND sal = ? RETURNING id').bind(await sha(c.sal + recup), c.id, c.sal).first();
    if (!r) throw new Falla(409, 'servidor'); // justo cambió su contraseña
    return json({ nombre: c.nombre });
  },

  // Solo el dueño: deja abrir el modo debug y da números del sitio, sin nombres de nadie
  async debug({ db, request, env }) {
    const s = await sesion(db, request, env);
    if (!s.dueno) throw new Falla(403, 'no-eres-dueno');
    const ahora = Date.now();
    const n = await db.prepare(`SELECT (SELECT COUNT(*) FROM cuentas) AS cuentas, (SELECT COUNT(*) FROM cuentas WHERE creada > ?1) AS nuevas,
      (SELECT COUNT(*) FROM presencia WHERE visto > ?2) AS enLinea, (SELECT COUNT(*) FROM partidas WHERE activa = 1 AND desde > ?3) AS jugando`)
      .bind(ahora - 7 * DIA, ahora - EN_LINEA, ahora - 5 * MIN).first();
    return json({ ...n, cupo: MAX_CUENTAS });
  },

  // Devuelve el progreso, o solo {rev} si el equipo ya tiene esa versión
  async leer({ db, request, url, env }) {
    const s = await sesion(db, request, env), tengo = Number(url.searchParams.get('rev')) || 0;
    const p = await db.prepare('SELECT rev, CASE WHEN rev = ?2 THEN NULL ELSE datos END AS datos FROM progreso WHERE cuenta = ?1').bind(s.cuenta, tengo).first();
    return json({ rev: p ? p.rev : 0, datos: p ? p.datos : null, ...(s.dueno && { dueno: true }) });
  },

  // Guarda solo si nadie guardó antes desde otro equipo; si no, 409 y el navegador junta los dos y reintenta
  async guardar({ db, request, url }) {
    if (Number(request.headers.get('Content-Length')) > MAX_DATOS) throw new Falla(413, 'muy-grande');
    const s = await sesion(db, request), base = Number(url.searchParams.get('rev')) || 0;
    const datos = await request.text();
    if (!datos || datos.length > MAX_DATOS) throw new Falla(413, 'muy-grande');
    await limite(db, `g:${s.cuenta}`, 300, 60 * MIN);
    const r = base === 0
      ? await db.prepare('INSERT INTO progreso (cuenta, rev, datos, fecha) VALUES (?, 1, ?, ?) ON CONFLICT (cuenta) DO NOTHING RETURNING rev')
        .bind(s.cuenta, datos, Date.now()).first()
      : await db.prepare('UPDATE progreso SET rev = rev + 1, datos = ?, fecha = ? WHERE cuenta = ? AND rev = ? RETURNING rev')
        .bind(datos, Date.now(), s.cuenta, base).first();
    if (!r) throw new Falla(409, 'hay-cambios');
    return json({ rev: r.rev });
  },

  // Mis amigos y solicitudes. Si llega mi ficha {elo, logros}, la guarda (solo si cambió)
  async amigos({ db, request }) {
    const s = await sesion(db, request), { ficha: f } = await cuerpo(request), ahora = Date.now();
    await marcarVisto(db, s.cuenta);
    if (f && typeof f === 'object') {
      const elo = Number.isInteger(f.elo) && f.elo >= 100 && f.elo <= 3200 ? f.elo : null;
      const logros = Array.isArray(f.logros) ? [...new Set(f.logros.filter(x => typeof x === 'string' && /^\w{1,12}$/.test(x)))].sort().slice(0, 200) : [];
      await db.prepare(`INSERT INTO fichas (cuenta, elo, logros, fecha) VALUES (?, ?, ?, ?)
        ON CONFLICT (cuenta) DO UPDATE SET elo = excluded.elo, logros = excluded.logros, fecha = excluded.fecha
        WHERE elo IS NOT excluded.elo OR logros IS NOT excluded.logros`).bind(s.cuenta, elo, JSON.stringify(logros), ahora).run();
    }
    // vs: marcador entre los dos, contado desde mi lado. jugando: tiene una partida en marcha con otra persona
    const [, { results }, { results: marcador }] = await db.batch([db.prepare(ANOTAR).bind(s.cuenta), db.prepare(`SELECT a.otro, c.nombre, a.aceptada, a.pidio = ?1 AS mia, f.elo, f.logros, p.visto,
      EXISTS (SELECT 1 FROM partidas WHERE blancas = a.otro AND negras <> ?1 AND activa = 1 AND desde > ?2)
        OR EXISTS (SELECT 1 FROM partidas WHERE negras = a.otro AND blancas <> ?1 AND activa = 1 AND desde > ?2) AS jugando
      FROM (SELECT y AS otro, pidio, aceptada FROM amistades WHERE x = ?1 UNION ALL SELECT x, pidio, aceptada FROM amistades WHERE y = ?1) a
      JOIN cuentas c ON c.id = a.otro LEFT JOIN fichas f ON f.cuenta = a.otro LEFT JOIN presencia p ON p.cuenta = a.otro
      ORDER BY c.usuario`).bind(s.cuenta, ahora - 5 * MIN),
    db.prepare(`SELECT otro, SUM(res = gano) AS g, SUM(res = perdio) AS p, SUM(res = '1/2-1/2') AS t FROM (
      SELECT negras AS otro, res, '1-0' AS gano, '0-1' AS perdio FROM resultados WHERE blancas = ?1
      UNION ALL SELECT blancas, res, '0-1', '1-0' FROM resultados WHERE negras = ?1) GROUP BY otro`).bind(s.cuenta)]);
    const vs = new Map(marcador.map(({ otro, ...m }) => [otro, m]));
    const sin = mia => results.filter(r => !r.aceptada && !!r.mia === mia).map(r => r.nombre);
    return json({
      amigos: results.filter(r => r.aceptada).map(r => ({
        nombre: r.nombre, elo: r.elo, logros: r.logros ? JSON.parse(r.logros) : [], enLinea: !!r.visto && r.visto > ahora - EN_LINEA, visto: r.visto,
        jugando: !!r.jugando && r.visto > ahora - EN_LINEA, vs: vs.get(r.otro) || null,
      })),
      recibidas: sin(false), enviadas: sin(true), torneos: await torneos.listar(db, s.cuenta),
    });
  },

  // Manda una solicitud. Si la otra persona ya me había mandado una, quedamos como amigos de una vez
  async 'amigo-pedir'({ db, request }) {
    const s = await sesion(db, request);
    await limite(db, `a:${s.cuenta}`, 40, 60 * MIN); // antes de buscar, para que no sirva para adivinar usuarios
    const c = await buscarOtro(db, request, s.cuenta), par = pareja(s.cuenta, c.id);
    const v = await db.prepare('SELECT pidio, aceptada FROM amistades WHERE x = ? AND y = ?').bind(...par).first();
    if (!v) {
      const { mias, suyas } = await db.prepare(`SELECT (SELECT COUNT(*) FROM amistades WHERE x = ?1 OR y = ?1) AS mias,
        (SELECT COUNT(*) FROM amistades WHERE x = ?2 OR y = ?2) AS suyas`).bind(s.cuenta, c.id).first();
      if (mias >= MAX_AMIGOS || suyas >= MAX_AMIGOS) throw new Falla(403, 'lista-llena');
    }
    const r = await db.prepare(`INSERT INTO amistades (x, y, pidio, aceptada, fecha) VALUES (?1, ?2, ?3, 0, ?4)
      ON CONFLICT (x, y) DO UPDATE SET aceptada = CASE WHEN pidio = ?3 THEN aceptada ELSE 1 END
      RETURNING aceptada`).bind(...par, s.cuenta, Date.now()).first();
    return json({ nombre: c.nombre, aceptada: !!r.aceptada, ya: !!(v && v.aceptada) });
  },

  async 'amigo-aceptar'({ db, request }) {
    const s = await sesion(db, request), c = await buscarOtro(db, request, s.cuenta);
    const r = await db.prepare('UPDATE amistades SET aceptada = 1 WHERE x = ? AND y = ? AND pidio = ? RETURNING x').bind(...pareja(s.cuenta, c.id), c.id).first();
    if (!r) throw new Falla(404, 'sin-solicitud'); // la canceló antes
    return json({ nombre: c.nombre });
  },

  // Sirve para quitar a un amigo, rechazar una solicitud o cancelar la mía
  async 'amigo-quitar'({ db, request }) {
    const s = await sesion(db, request), c = await buscarOtro(db, request, s.cuenta);
    await db.prepare('DELETE FROM amistades WHERE x = ? AND y = ?').bind(...pareja(s.cuenta, c.id)).run();
    return json({ nombre: c.nombre });
  },
};

const UTILES = { Falla, json, cuerpo, sesion, limite, leerUsuario, sonAmigos, marcarVisto, EN_LINEA };
const torneos = accionesTorneos(UTILES);
Object.assign(ACCIONES, torneos.acciones, accionesPartidas({ ...UTILES, torneos }));

export async function onRequest({ request, env, params }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  // GET /api/estado: para comprobar desde el navegador que la base de datos está conectada
  if (request.method === 'GET' && params.accion === 'estado') {
    try { await preparar(env.DB); return json({ cuentas: 'activadas' }); } catch { return json({ cuentas: env.DB ? 'error' : 'sin-configurar' }, 503); }
  }
  const f = Object.hasOwn(ACCIONES, params.accion) ? ACCIONES[params.accion] : null;
  if (!f) return json({ error: 'no-existe' }, 404);
  if (request.method !== 'POST') return json({ error: 'usa-post' }, 405);
  if (!env.DB) return json({ error: 'sin-configurar' }, 503);
  try {
    if (!SIN_PREPARAR.has(params.accion)) await preparar(env.DB);
    return await f({ db: env.DB, env, request, url: new URL(request.url), ip: red(request.headers.get('CF-Connecting-IP') || 'local') });
  } catch (e) {
    if (e instanceof Falla) return json({ error: e.message }, e.status);
    console.error(e);
    // recién publicada una tabla nueva, estas rutas pueden llegar antes que nadie: se crea y el navegador reintenta
    if (SIN_PREPARAR.has(params.accion) && /no such table/.test(e.message)) await preparar(env.DB).catch(() => {});
    return json({ error: 'servidor' }, 500);
  }
}
