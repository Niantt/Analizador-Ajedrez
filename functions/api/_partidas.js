// Partidas en línea entre amigos (retos + jugadas). Este archivo no es una ruta: lo usa [accion].js.
// No hay WebSockets porque Pages Functions no puede crear Durable Objects por sí solo. En su lugar el navegador deja una
// petición abierta y el servidor mira la base cada poco: seguido cuando le toca al rival, más lento cuando nadie está por mover.
// Límites gratis que mandan aquí: 50 consultas a D1 por petición, 100.000 peticiones y 100.000 filas escritas al día.
// El servidor es el árbitro: comprueba cada jugada y lleva los relojes.
import { Chess } from '../../chess.min.js';
import { enlazar, retoDeTorneo, enMiTorneo } from './_torneos.js';

const MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA;
const ESPERA = 23_000, VUELTAS = 42;           // cuánto se deja abierta una petición (lo que se cumpla primero)
const PAUSA_RIVAL = 200, PAUSA_MIA = 500, PAUSA_LENTA = 900; // espera de jugadas; la lenta, si llevan 3 min sin mover
const PAUSA_AVISOS = 1550, PAUSA_RETADO = 600; // espera de retos; la corta, mientras espero que me acepten
// La base puede estar en otro continente: cada consulta en fila suma un viaje. Por eso lo que se puede va en paralelo.
const PARTIDA = `SELECT p.*, (SELECT visto FROM presencia WHERE cuenta = p.blancas) AS pres_b,
  (SELECT visto FROM presencia WHERE cuenta = p.negras) AS pres_n,
  (SELECT que || ' ' || fecha FROM mensajes WHERE partida = p.id AND color = 'w') AS dice_b,
  (SELECT que || ' ' || fecha FROM mensajes WHERE partida = p.id AND color = 'b') AS dice_n,
  (SELECT group_concat(c.nombre, ' ') FROM miradas m JOIN cuentas c ON c.id = m.cuenta WHERE m.partida = p.id AND m.visto > unixepoch() * 1000 - 45000) AS miran
  FROM partidas p WHERE p.id = ?`;
export const SIN_PREPARAR = new Set(['partida-ver', 'partida-mover', 'revisar-ver', 'revisar-mover']); // si hay partida, las tablas ya existen (si falta una nueva, [accion].js las crea)
const PAUSA_MIRA = 700;                        // quien mira no necesita tanta prisa
// Mensajes rápidos: solo estas claves, nunca texto libre. El texto de cada una está en index.html (ONDI)
const DICHOS = new Set(['suerte', 'buena', 'uf', 'ups', 'jaja', 'pienso', 'gracias', 'partida']);
const ENTRE_DICHOS = 1500, MAX_DICHOS = 100;   // por jugador y partida
// Revisar juntos: cada uno "está" mientras siga preguntando; si cierra la página, a los 45 s cuenta como que se fue
const PRESENTE = 45_000, PAUSA_JUNTOS = 350, PAUSA_SOLO = 1500;
const LINEA = /^([a-h][1-8][a-h][1-8][qrbn]?( |$)){0,60}$/, MARCAS = /^([a-h][1-8]([a-h][1-8])?[ogrb]( |$)){0,40}$/;
const MAX_ACTIVAS = 30, MAX_JUGADAS = 600;
const GRACIA = 1200;  // lo que tarda la red no se descuenta del reloj (como mucho esto por jugada)

export const TABLAS = [
  // base = segundos por jugador (0 = sin tiempo); color = el que quiere quien reta (w, b o r al azar)
  `CREATE TABLE IF NOT EXISTS retos (de INTEGER NOT NULL, para INTEGER NOT NULL, de_nombre TEXT NOT NULL, para_nombre TEXT NOT NULL,
    color TEXT NOT NULL, base INTEGER NOT NULL, inc INTEGER NOT NULL, fecha INTEGER NOT NULL, vence INTEGER NOT NULL, PRIMARY KEY (de, para))`,
  'CREATE INDEX IF NOT EXISTS retos_para ON retos (para)',
  // rev sube con cada cambio; reloj_* = ms que quedaban al empezar el turno (desde); relojes = los del que movió, en décimas; pos = para la triple repetición
  `CREATE TABLE IF NOT EXISTS partidas (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, blancas INTEGER NOT NULL, negras INTEGER NOT NULL,
    nombre_b TEXT NOT NULL, nombre_n TEXT NOT NULL, base INTEGER NOT NULL, inc INTEGER NOT NULL, jugadas TEXT NOT NULL, n INTEGER NOT NULL,
    fen TEXT NOT NULL, pos TEXT NOT NULL, relojes TEXT NOT NULL, reloj_b INTEGER NOT NULL, reloj_n INTEGER NOT NULL, desde INTEGER NOT NULL,
    activa INTEGER NOT NULL, res TEXT NOT NULL, motivo TEXT NOT NULL, tablas TEXT NOT NULL, visto_b INTEGER NOT NULL, visto_n INTEGER NOT NULL, creada INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS partidas_b ON partidas (blancas)',
  'CREATE INDEX IF NOT EXISTS partidas_n ON partidas (negras)',
  // para saber quién está jugando ahora sin recorrer las terminadas
  'CREATE INDEX IF NOT EXISTS partidas_vb ON partidas (blancas) WHERE activa = 1',
  'CREATE INDEX IF NOT EXISTS partidas_vn ON partidas (negras) WHERE activa = 1',
  // el último mensaje rápido de cada jugador
  'CREATE TABLE IF NOT EXISTS mensajes (partida TEXT NOT NULL, color TEXT NOT NULL, que TEXT NOT NULL, fecha INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (partida, color))',
  // quién está mirando cada partida; los jugadores lo ven
  'CREATE TABLE IF NOT EXISTS miradas (partida TEXT NOT NULL, cuenta INTEGER NOT NULL, visto INTEGER NOT NULL, PRIMARY KEY (partida, cuenta))',
  // Revisar juntos una partida terminada: i = jugada que se ve, v = variante probada desde ahí, marcas_* = flechas de cada uno,
  // visto_* = última vez que estuvo (0 = salió), no = quien dijo "ahora no" o salió (ya no se le avisa)
  `CREATE TABLE IF NOT EXISTS revisiones (partida TEXT PRIMARY KEY, rev INTEGER NOT NULL, blancas INTEGER NOT NULL, negras INTEGER NOT NULL,
    nombre_b TEXT NOT NULL, nombre_n TEXT NOT NULL, n INTEGER NOT NULL, i INTEGER NOT NULL, v TEXT NOT NULL, marcas_b TEXT NOT NULL, marcas_n TEXT NOT NULL,
    visto_b INTEGER NOT NULL, visto_n INTEGER NOT NULL, desde INTEGER NOT NULL, no TEXT NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS revisiones_b ON revisiones (blancas)',
  'CREATE INDEX IF NOT EXISTS revisiones_n ON revisiones (negras)',
  // Historial entre amigos: una fila por partida terminada. Queda aunque la partida se borre a los 30 días
  'CREATE TABLE IF NOT EXISTS resultados (partida TEXT PRIMARY KEY, blancas INTEGER NOT NULL, negras INTEGER NOT NULL, res TEXT NOT NULL, fecha INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS resultados_b ON resultados (blancas)',
  'CREATE INDEX IF NOT EXISTS resultados_n ON resultados (negras)',
];
// Copia al historial las partidas terminadas de una cuenta (?1). Se puede repetir: la que ya está no se cuenta dos veces. Las canceladas ('*') no van
export const ANOTAR = `INSERT OR IGNORE INTO resultados (partida, blancas, negras, res, fecha)
  SELECT id, blancas, negras, res, desde FROM partidas WHERE (blancas = ?1 OR negras = ?1) AND activa = 0 AND res <> '*'`;
export const BORRAR = ['DELETE FROM retos WHERE de = ?1 OR para = ?1', 'DELETE FROM miradas WHERE cuenta = ?1',
  ...['mensajes', 'miradas', 'revisiones'].map(t => `DELETE FROM ${t} WHERE partida IN (SELECT id FROM partidas WHERE blancas = ?1 OR negras = ?1)`),
  'DELETE FROM partidas WHERE blancas = ?1 OR negras = ?1', 'DELETE FROM resultados WHERE blancas = ?1 OR negras = ?1'];

const espera = ms => new Promise(r => setTimeout(r, ms));
const clavePos = fen => fen.split(' ').slice(0, 4).join(' ');
const otro = c => c === 'w' ? 'b' : 'w';

function puedeMatar(fen, c) {
  const L = fen.split(' ')[0].replace(c === 'w' ? /[^PNBRQ]/g : /[^pnbrq]/g, '').toLowerCase(), n = x => L.split(x).length - 1;
  return /[pqr]/.test(L) || n('b') > 1 || (n('b') > 0 && n('n') > 0) || n('n') > 2;
}
// Momento en que se cae la bandera de quien mueve (los relojes arrancan tras la primera jugada de cada uno)
export const turnoDe = p => p.n % 2 ? 'b' : 'w';
const corre = p => p.activa && p.base > 0 && p.n >= 2;
export const bandera = p => corre(p) ? p.desde + (turnoDe(p) === 'w' ? p.reloj_b : p.reloj_n) + GRACIA : Infinity;
export const porTiempo = (fen, pierde) => puedeMatar(fen, otro(pierde)) ? { res: pierde === 'w' ? '0-1' : '1-0', motivo: 'tiempo' } : { res: '1/2-1/2', motivo: 'tiempo-tablas' };

// yo = la cuenta que mira la partida desde su lado
function vista(p, yo) {
  const color = p.blancas === yo ? 'w' : 'b', t = turnoDe(p), usado = corre(p) ? Date.now() - p.desde : 0;
  return {
    id: p.id, rev: p.rev, color, rival: color === 'w' ? p.nombre_n : p.nombre_b, base: p.base, inc: p.inc,
    jugadas: p.jugadas, relojes: p.relojes, w: Math.max(0, p.reloj_b - (t === 'w' ? usado : 0)), b: Math.max(0, p.reloj_n - (t === 'b' ? usado : 0)),
    activa: !!p.activa, res: p.res, motivo: p.motivo, tablas: p.tablas, creada: p.creada,
    dicho: dicho(color === 'w' ? p.dice_n : p.dice_b), miran: p.miran ? p.miran.split(' ') : [],
  };
}
function dicho(x) {
  if (!x) return null;
  const [que, fecha] = x.split(' ');
  return { que, id: +fecha, hace: Date.now() - fecha };
}
// Lo que ve un amigo que mira, desde el lado de "lado". Los mensajes y las ofertas de tablas quedan entre los jugadores
function vistaMira(p, lado) {
  const v = vista(p, lado);
  return { ...v, dicho: null, tablas: '', miran: [], nombres: { w: p.nombre_b, b: p.nombre_n } };
}

// La revisión desde mi lado: "mias" y "suyas" son las flechas de cada uno
const ladoRev = (r, yo) => r.blancas === yo ? ['b', 'n'] : ['n', 'b'];
function vistaRev(r, yo) {
  const [m, o] = ladoRev(r, yo);
  return { id: r.partida, rev: r.rev, i: r.i, v: r.v, mias: r['marcas_' + m], suyas: r['marcas_' + o], otro: r['visto_' + o] > Date.now() - PRESENTE, no: r.no === o };
}

export function accionesPartidas({ Falla, json, cuerpo, sesion, limite, leerUsuario, sonAmigos, marcarVisto, torneos }) {
  // torneo = también vale quien me llama a jugar una partida de un torneo, aunque no seamos amigos
  async function amigo(db, yo, usuario, torneo) {
    const c = await db.prepare('SELECT id, nombre FROM cuentas WHERE usuario = ?').bind(leerUsuario(usuario).usuario).first();
    if (!c) throw new Falla(404, 'usuario-no-existe');
    if (c.id === yo || !(await sonAmigos(db, yo, c.id) || (torneo && await retoDeTorneo(db, c.id, yo)))) throw new Falla(403, 'no-son-amigos');
    return c;
  }
  const activaEntre = (db, a, b) => db.prepare(`SELECT id FROM partidas WHERE blancas = ?1 AND negras = ?2 AND activa = 1
    UNION ALL SELECT id FROM partidas WHERE blancas = ?2 AND negras = ?1 AND activa = 1 LIMIT 1`).bind(a, b).first();
  const traer = (db, id) => typeof id === 'string' ? db.prepare(PARTIDA).bind(id).first() : null;
  const leer = async (db, id, yo) => mia(await traer(db, id), yo);
  function mia(p, yo) {
    if (!p || (p.blancas !== yo && p.negras !== yo)) throw new Falla(404, 'no-hay-partida');
    return p;
  }
  // Guarda los campos nuevos solo si nadie cambió la partida mientras tanto; devuelve la partida cambiada o null
  async function cambiar(db, p, c) {
    const k = Object.keys(c);
    const r = await db.prepare(`UPDATE partidas SET rev = rev + 1, ${k.map(x => x + ' = ?').join(', ')} WHERE id = ? AND rev = ? RETURNING rev`)
      .bind(...k.map(x => c[x]), p.id, p.rev).first();
    return r ? { ...p, ...c, rev: r.rev } : null;
  }
  const fin = (res, motivo, mas) => ({ activa: 0, res, motivo, tablas: '', ...mas });
  // Si a quien le toca se le acabó el tiempo, la partida termina aquí mismo
  async function vigente(db, p, yo) {
    if (Date.now() < bandera(p)) return p;
    const t = turnoDe(p), f = porTiempo(p.fen, t);
    return await cambiar(db, p, fin(f.res, f.motivo, { [t === 'w' ? 'reloj_b' : 'reloj_n']: 0 })) || (yo ? leer(db, p.id, yo) : traer(db, p.id));
  }
  async function nueva(db, r, blancas) {
    const inicio = new Chess().fen(), ahora = Date.now(), id = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
    const w = blancas === r.de, ms = r.base * 1000;
    // una sola partida a la vez por pareja
    const x = await db.prepare(`INSERT INTO partidas (id, rev, blancas, negras, nombre_b, nombre_n, base, inc, jugadas, n, fen, pos, relojes, reloj_b, reloj_n, desde, activa, res, motivo, tablas, visto_b, visto_n, creada)
      SELECT ?1, 1, ?2, ?3, ?4, ?5, ?6, ?7, '', 0, ?8, ?9, '', ?10, ?10, ?11, 1, '*', '', '', 0, 0, ?11
      WHERE NOT EXISTS (SELECT 1 FROM partidas WHERE activa = 1 AND blancas = ?2 AND negras = ?3) AND NOT EXISTS (SELECT 1 FROM partidas WHERE activa = 1 AND blancas = ?3 AND negras = ?2)
      RETURNING id`).bind(id, w ? r.de : r.para, w ? r.para : r.de, w ? r.de_nombre : r.para_nombre, w ? r.para_nombre : r.de_nombre,
      r.base, r.inc, inicio, JSON.stringify([clavePos(inicio)]), ms, ahora).first();
    if (x) await enlazar(db, r, x.id);
    return x ? x.id : (await activaEntre(db, r.de, r.para))?.id;
  }
  // Quita el reto y crea la partida. El DELETE decide quién llegó primero, así dos clics no crean dos partidas
  async function aceptar(db, de, para) {
    const r = await db.prepare('DELETE FROM retos WHERE de = ? AND para = ? AND vence > ? RETURNING *').bind(de, para, Date.now()).first();
    if (!r) return null;
    await db.prepare('DELETE FROM retos WHERE de = ? AND para = ?').bind(para, de).run();
    const deBlancas = r.color === 'w' || (r.color === 'r' && crypto.getRandomValues(new Uint8Array(1))[0] < 128);
    return nueva(db, r, deBlancas ? de : para);
  }
  async function avisos(db, yo) {
    const ahora = Date.now();
    const [R, P] = await db.batch([
      db.prepare(`SELECT r.*, (SELECT t.nombre FROM torneo_juegos j JOIN torneos t ON t.id = j.torneo WHERE j.reto_de = r.de AND j.reto_fecha = r.fecha) AS torneo
        FROM (SELECT *, NULL AS rev_id FROM retos WHERE para = ?1 UNION ALL SELECT *, NULL FROM retos WHERE de = ?1
          -- me esperan para revisar una partida juntos (color 'v')
          UNION ALL SELECT negras, blancas, nombre_n, nombre_b, 'v', 0, 0, desde, 9e15, partida FROM revisiones WHERE blancas = ?1 AND visto_n > ?2 AND visto_b < ?2 AND no <> 'b'
          UNION ALL SELECT blancas, negras, nombre_b, nombre_n, 'v', 0, 0, desde, 9e15, partida FROM revisiones WHERE negras = ?1 AND visto_b > ?2 AND visto_n < ?2 AND no <> 'n') r`).bind(yo, ahora - PRESENTE),
      db.prepare(`SELECT * FROM partidas WHERE blancas = ?1 AND (activa = 1 OR visto_b = 0) UNION ALL
        SELECT * FROM partidas WHERE negras = ?1 AND (activa = 1 OR visto_n = 0)`).bind(yo),
    ]);
    const retos = R.results.filter(r => r.color !== 'v' && r.vence > ahora), dato = r => ({ color: r.color, base: r.base, inc: r.inc, fecha: r.fecha, ...(r.torneo && { torneo: r.torneo }) });
    const o = {
      revisar: R.results.filter(r => r.color === 'v').map(r => ({ id: r.rev_id, nombre: r.de_nombre, fecha: r.fecha })),
      recibidos: retos.filter(r => r.para === yo).map(r => ({ nombre: r.de_nombre, ...dato(r) })),
      enviados: retos.filter(r => r.de === yo).map(r => ({ nombre: r.para_nombre, ...dato(r) })),
      partidas: P.results.map(p => { const v = p.blancas === yo ? 'w' : 'b';
        return { id: p.id, rival: v === 'w' ? p.nombre_n : p.nombre_b, color: v, base: p.base, inc: p.inc, n: p.n, activa: !!p.activa, teToca: !!p.activa && turnoDe(p) === v, creada: p.creada }; }),
    };
    let h = 5381;
    for (const c of JSON.stringify(o)) h = (h * 33 ^ c.charCodeAt(0)) >>> 0;
    return { ...o, firma: h.toString(36) };
  }

  const traerRev = (db, id) => typeof id === 'string' ? db.prepare('SELECT * FROM revisiones WHERE partida = ?').bind(id).first() : null;
  function miaRev(r, yo) {
    if (!r || (r.blancas !== yo && r.negras !== yo)) throw new Falla(404, 'no-hay-partida');
    return r;
  }

  return {
    // --- Revisar juntos. Entrar abre la sala de una partida ya terminada (nunca de una en juego: ahí se ve el análisis) y le avisa al otro
    async 'revisar-entrar'({ db, request }) {
      const s = await sesion(db, request), { id } = await cuerpo(request), yo = s.cuenta, p = await leer(db, id, yo), ahora = Date.now();
      if (p.activa) throw new Falla(409, 'sigue-en-juego');
      const suyo = p.blancas === yo ? p.negras : p.blancas;
      if (!(await sonAmigos(db, yo, suyo) || await enMiTorneo(db, yo, p.id))) throw new Falla(403, 'no-son-amigos');
      await limite(db, `v:${yo}`, 60, HORA);
      await db.prepare(`INSERT OR IGNORE INTO revisiones (partida, rev, blancas, negras, nombre_b, nombre_n, n, i, v, marcas_b, marcas_n, visto_b, visto_n, desde, no)
        VALUES (?, 1, ?, ?, ?, ?, ?, 0, '', '', '', 0, 0, ?, '')`).bind(id, p.blancas, p.negras, p.nombre_b, p.nombre_n, p.n, ahora).run();
      const m = p.blancas === yo ? 'b' : 'n';
      const r = await db.prepare(`UPDATE revisiones SET rev = rev + 1, visto_${m} = ?2, marcas_${m} = '', desde = ?2, no = '' WHERE partida = ?1 RETURNING *`).bind(id, ahora).first();
      return json(vistaRev(r, yo));
    },

    // {id, rev, otro}: espera a que algo cambie, o a que el otro llegue o se vaya. Preguntar es lo que me mantiene presente
    async 'revisar-ver'({ db, request }) {
      const { id, rev, otro: estaba } = await cuerpo(request), hasta = Date.now() + ESPERA;
      const [s, r0] = await Promise.all([sesion(db, request), traerRev(db, id)]), yo = s.cuenta;
      let r = miaRev(r0, yo);
      const m = ladoRev(r, yo)[0], ahora = Date.now(), visto = r['visto_' + m];
      // si me daba por ido (se me cortó internet), volver también le avisa al otro
      if (visto < ahora - 10_000) r = await db.prepare(`UPDATE revisiones SET visto_${m} = ?2, rev = rev + ?3 WHERE partida = ?1 RETURNING *`).bind(id, ahora, visto < ahora - PRESENTE ? 1 : 0).first() || r;
      const marca = marcarVisto(db, yo).catch(() => {});
      let v = vistaRev(r, yo);
      for (let k = 0; k < VUELTAS && Date.now() < hasta && v.rev === rev && v.otro === estaba; k++) {
        await espera(v.otro ? PAUSA_JUNTOS : PAUSA_SOLO);
        v = vistaRev(miaRev(await traerRev(db, id), yo), yo);
      }
      await marca;
      return json(v);
    },

    // {id, i, v, m, pos}: con "pos" cambia la posición para los dos (y borra las flechas del otro, que eran de la anterior);
    // sin "pos" solo cambia mis flechas, y solo si seguimos en esa misma posición. Las jugadas de "v" las comprueba cada navegador
    async 'revisar-mover'({ db, request }) {
      const o = await cuerpo(request), [s, r0] = await Promise.all([sesion(db, request), traerRev(db, o.id)]), yo = s.cuenta, r = miaRev(r0, yo);
      if (!Number.isInteger(o.i) || o.i < 0 || o.i > r.n || typeof o.v !== 'string' || !LINEA.test(o.v) || typeof o.m !== 'string' || !MARCAS.test(o.m)) throw new Falla(400, 'datos-invalidos');
      const [m, x] = ladoRev(r, yo), args = [o.id, o.i, o.v, o.m, Date.now()];
      const q = o.pos ? `SET rev = rev + 1, i = ?2, v = ?3, marcas_${m} = ?4, marcas_${x} = CASE WHEN i = ?2 AND v = ?3 THEN marcas_${x} ELSE '' END, visto_${m} = ?5 WHERE partida = ?1`
        : `SET rev = rev + 1, marcas_${m} = ?4, visto_${m} = ?5 WHERE partida = ?1 AND i = ?2 AND v = ?3`;
      return json(vistaRev(await db.prepare(`UPDATE revisiones ${q} RETURNING *`).bind(...args).first() || miaRev(await traerRev(db, o.id), yo), yo));
    },

    // Salir, o decir "ahora no" a la invitación
    async 'revisar-salir'({ db, request }) {
      const s = await sesion(db, request), { id } = await cuerpo(request), r = miaRev(await traerRev(db, id), s.cuenta), m = ladoRev(r, s.cuenta)[0];
      await db.prepare(`UPDATE revisiones SET rev = rev + 1, visto_${m} = 0, marcas_${m} = '', no = ?2 WHERE partida = ?1`).bind(id, m).run();
      return json({ ok: true });
    },

    // Reta a un amigo. Si ya hay una partida entre los dos, o él ya me había retado igual, devuelve esa partida
    async 'reto-crear'({ db, request }) {
      const s = await sesion(db, request), o = await cuerpo(request), c = await amigo(db, s.cuenta, o.usuario), ahora = Date.now();
      const base = Number(o.base), inc = Number(o.inc);
      if (!['w', 'b', 'r'].includes(o.color) || !Number.isInteger(base) || (base !== 0 && (base < 30 || base > 10800)) || !Number.isInteger(inc) || inc < 0 || inc > 60) throw new Falla(400, 'datos-invalidos');
      await limite(db, `r:${s.cuenta}`, 60, HORA);
      const hay = await activaEntre(db, s.cuenta, c.id);
      if (hay) return json({ partida: hay.id });
      const suyo = await db.prepare('SELECT base, inc, color FROM retos WHERE de = ? AND para = ? AND vence > ?').bind(c.id, s.cuenta, ahora).first();
      if (suyo && suyo.base === base && suyo.inc === inc && (suyo.color === 'r' || o.color === 'r' || suyo.color !== o.color)) {
        const id = await aceptar(db, c.id, s.cuenta);
        if (id) return json({ partida: id });
      }
      const { n } = await db.prepare('SELECT (SELECT COUNT(*) FROM partidas WHERE blancas = ?1 AND activa = 1) + (SELECT COUNT(*) FROM partidas WHERE negras = ?1 AND activa = 1) AS n').bind(s.cuenta).first();
      if (n >= MAX_ACTIVAS) throw new Falla(403, 'muchas-partidas');
      const yo = await db.prepare('SELECT nombre FROM cuentas WHERE id = ?').bind(s.cuenta).first();
      await db.batch([
        db.prepare('DELETE FROM retos WHERE vence < ?').bind(ahora),
        ...['mensajes', 'miradas', 'revisiones'].map(t => db.prepare(`DELETE FROM ${t} WHERE partida IN (SELECT id FROM partidas WHERE (blancas = ?1 OR negras = ?1) AND ((activa = 0 AND desde < ?2) OR desde < ?3))`)
          .bind(s.cuenta, ahora - 30 * DIA, ahora - 60 * DIA)),
        db.prepare(ANOTAR).bind(s.cuenta), // antes de borrarlas
        // las terminadas ya están en el historial de cada uno; las abandonadas no se guardan para siempre
        db.prepare('DELETE FROM partidas WHERE (blancas = ?1 OR negras = ?1) AND ((activa = 0 AND desde < ?2) OR desde < ?3)').bind(s.cuenta, ahora - 30 * DIA, ahora - 60 * DIA),
        db.prepare('INSERT OR REPLACE INTO retos (de, para, de_nombre, para_nombre, color, base, inc, fecha, vence) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(s.cuenta, c.id, yo.nombre, c.nombre, o.color, base, inc, ahora, ahora + (base ? HORA : 7 * DIA)),
      ]);
      return json({ nombre: c.nombre });
    },

    // {id, usuario}: llama al rival a jugar la partida que les falta en ese torneo, con el tiempo y los colores que tocan
    async 'torneo-jugar'({ db, request }) {
      const s = await sesion(db, request), o = await cuerpo(request), ahora = Date.now();
      await limite(db, `r:${s.cuenta}`, 60, HORA);
      const j = await torneos.juego(db, s.cuenta, o.id, o.usuario);
      if (j.partida) return json({ partida: j.partida });
      // si él ya me había llamado para esta misma partida, empieza
      if (j.reto_de === j.rival) {
        const suyo = await db.prepare('SELECT fecha FROM retos WHERE de = ? AND para = ? AND vence > ?').bind(j.rival, s.cuenta, ahora).first();
        const id = suyo && suyo.fecha === j.reto_fecha && await aceptar(db, j.rival, s.cuenta);
        if (id) return json({ partida: id });
      }
      if (await activaEntre(db, s.cuenta, j.rival)) throw new Falla(409, 'otra-partida');
      const yo = await db.prepare('SELECT nombre FROM cuentas WHERE id = ?').bind(s.cuenta).first(), color = j.blancas === s.cuenta ? 'w' : 'b';
      await db.batch([
        torneos.marcar(db, j, s.cuenta, ahora),
        db.prepare('INSERT OR REPLACE INTO retos (de, para, de_nombre, para_nombre, color, base, inc, fecha, vence) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(s.cuenta, j.rival, yo.nombre, j.rival_nombre, color, j.base, j.inc, ahora, ahora + HORA),
      ]);
      return json({ nombre: j.rival_nombre, color, base: j.base, inc: j.inc });
    },

    async 'reto-cancelar'({ db, request }) {
      const s = await sesion(db, request), { usuario } = leerUsuario((await cuerpo(request)).usuario);
      await db.prepare('DELETE FROM retos WHERE de = ? AND para = (SELECT id FROM cuentas WHERE usuario = ?)').bind(s.cuenta, usuario).run();
      return json({ ok: true });
    },

    async 'reto-responder'({ db, request }) {
      const s = await sesion(db, request), o = await cuerpo(request);
      if (!o.si) {
        await db.prepare('DELETE FROM retos WHERE para = ? AND de = (SELECT id FROM cuentas WHERE usuario = ?)').bind(s.cuenta, leerUsuario(o.usuario).usuario).run();
        return json({ ok: true });
      }
      const c = await amigo(db, s.cuenta, o.usuario, true), id = await aceptar(db, c.id, s.cuenta) || (await activaEntre(db, s.cuenta, c.id))?.id;
      if (!id) throw new Falla(404, 'sin-reto');
      return json({ partida: id });
    },

    // Espera de fondo con la app abierta: retos y partidas. Contesta en cuanto algo cambia respecto a "firma"
    async 'partida-avisos'({ db, request }) {
      const s = await sesion(db, request), { firma } = await cuerpo(request);
      await marcarVisto(db, s.cuenta);
      let a = await avisos(db, s.cuenta);
      const hasta = Date.now() + ESPERA;
      for (let i = 0; i < VUELTAS && Date.now() < hasta && a.firma === firma; i++) { await espera(a.enviados.length ? PAUSA_RETADO : PAUSA_AVISOS); a = await avisos(db, s.cuenta); }
      return json(a);
    },

    // Estado de una partida. Con "rev" espera a que haya algo más nuevo; con "charla" también si ya terminó (por los mensajes)
    async 'partida-ver'({ db, request }) {
      const { id, rev, visto, charla } = await cuerpo(request), hasta = Date.now() + ESPERA;
      const [s, p0] = await Promise.all([sesion(db, request), traer(db, id)]);
      mia(p0, s.cuenta);
      const marca = marcarVisto(db, s.cuenta).catch(() => {}), yo = p0.blancas === s.cuenta ? 'w' : 'b';
      let p = await vigente(db, p0, s.cuenta);
      for (let i = 0; i < VUELTAS && Date.now() < hasta && (p.activa || charla) && p.rev === rev; i++) {
        await espera(!p.activa || Date.now() - p.desde > 3 * MIN ? PAUSA_LENTA : turnoDe(p) === yo ? PAUSA_MIA : PAUSA_RIVAL);
        // sin cambios no devuelve nada; con cambios trae la partida entera en la misma consulta
        const q = await db.prepare(PARTIDA + ' AND p.rev <> ?').bind(id, p.rev).first();
        if (q || Date.now() >= bandera(p)) p = await vigente(db, q || p, s.cuenta);
      }
      const mio = yo === 'w' ? 'visto_b' : 'visto_n', v = yo === 'w' ? p.pres_n : p.pres_b;
      // el navegador avisa cuando de verdad mostró el final (si ya se había salido, le llega como aviso)
      if (visto && !p.activa && !p[mio]) await db.prepare(`UPDATE partidas SET ${mio} = 1 WHERE id = ?`).bind(id).run();
      await marca;
      return json({ ...vista(p, s.cuenta), rivalHace: v ? Date.now() - v : null });
    },

    // Mirar en vivo: solo amigos de alguno de los dos, o quien juega el mismo torneo. {usuario} busca la partida de ese amigo; {id, rev} espera novedades
    async 'partida-mirar'({ db, request }) {
      const o = await cuerpo(request), hasta = Date.now() + ESPERA, s = await sesion(db, request), yo = s.cuenta;
      let id = o.id, lado = null;
      if (id === undefined) {
        lado = (await amigo(db, yo, o.usuario)).id;
        const x = await db.prepare(`SELECT id FROM (SELECT id, desde FROM partidas WHERE activa = 1 AND blancas = ?1 AND negras <> ?2
          UNION ALL SELECT id, desde FROM partidas WHERE activa = 1 AND negras = ?1 AND blancas <> ?2) ORDER BY desde DESC LIMIT 1`).bind(lado, yo).first();
        if (!x) throw new Falla(404, 'no-esta-jugando');
        id = x.id;
      }
      let p = await traer(db, id);
      if (!p) throw new Falla(404, 'no-hay-partida');
      if (p.blancas === yo || p.negras === yo) throw new Falla(403, 'es-tu-partida'); // la suya se abre con partida-ver
      if (lado === null) {
        const [b, n, t] = await Promise.all([sonAmigos(db, yo, p.blancas), sonAmigos(db, yo, p.negras), enMiTorneo(db, yo, p.id)]);
        if (!b && !n && !t) throw new Falla(404, 'no-hay-partida');
        lado = b || !n ? p.blancas : p.negras;
      }
      p = await vigente(db, p);
      await marcarVisto(db, yo);
      if (p.activa) await db.prepare(`INSERT INTO miradas (partida, cuenta, visto) VALUES (?1, ?2, ?3)
        ON CONFLICT (partida, cuenta) DO UPDATE SET visto = excluded.visto WHERE visto < excluded.visto - 15000`).bind(id, yo, Date.now()).run();
      for (let i = 0; i < VUELTAS - 8 && Date.now() < hasta && p.activa && p.rev === o.rev; i++) {
        await espera(PAUSA_MIRA);
        const q = await db.prepare(PARTIDA + ' AND p.rev <> ?').bind(id, p.rev).first();
        if (q || Date.now() >= bandera(p)) p = await vigente(db, q || p);
      }
      return json(vistaMira(p, lado));
    },

    // Mensaje rápido al rival: {id, que}. Vale también un rato después de terminar
    async 'partida-decir'({ db, request }) {
      const s = await sesion(db, request), { id, que } = await cuerpo(request), p = await leer(db, id, s.cuenta), ahora = Date.now();
      if (!DICHOS.has(que)) throw new Falla(400, 'datos-invalidos');
      await db.batch([
        db.prepare(`INSERT INTO mensajes (partida, color, que, fecha, n) VALUES (?1, ?2, ?3, ?4, 1)
          ON CONFLICT (partida, color) DO UPDATE SET que = excluded.que, fecha = excluded.fecha, n = n + 1 WHERE fecha < ?4 - ${ENTRE_DICHOS} AND n < ${MAX_DICHOS}`)
          .bind(id, p.blancas === s.cuenta ? 'w' : 'b', que, ahora),
        // subir rev despierta a quien está esperando; si el mensaje no entró, no se toca nada
        db.prepare('UPDATE partidas SET rev = rev + 1 WHERE id = ?1 AND EXISTS (SELECT 1 FROM mensajes WHERE partida = ?1 AND color = ?2 AND fecha = ?3)')
          .bind(id, p.blancas === s.cuenta ? 'w' : 'b', ahora),
      ]);
      return json({ ok: true });
    },

    // {id, n: jugadas que ya había, jugada: "e2e4" o "e7e8q", uso: ms que pensó según su navegador}
    async 'partida-mover'({ db, request }) {
      const ahora = Date.now(), o = await cuerpo(request), [s, p0] = await Promise.all([sesion(db, request), traer(db, o.id)]);
      let p = mia(p0, s.cuenta);
      const yo = p.blancas === s.cuenta ? 'w' : 'b';
      if (typeof o.jugada !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(o.jugada)) throw new Falla(400, 'datos-invalidos');
      // el navegador reintenta si se corta internet: si esa jugada ya está, no es un error
      if (p.n === o.n + 1 && p.jugadas.split(' ').pop() === o.jugada) return json(vista(p, s.cuenta));
      if (!p.activa || p.n !== o.n || turnoDe(p) !== yo) return json(vista(p, s.cuenta));
      const mi = yo === 'w' ? 'reloj_b' : 'reloj_n', c = {};
      let queda = p[mi];
      if (corre(p)) {
        const paso = ahora - p.desde, uso = Number.isFinite(o.uso) ? o.uso : paso;
        queda -= paso - Math.min(GRACIA, Math.max(0, paso - uso));
        if (queda <= 0) { const f = porTiempo(p.fen, yo); p = await cambiar(db, p, fin(f.res, f.motivo, { [mi]: 0 })) || await leer(db, p.id, s.cuenta); return json(vista(p, s.cuenta)); }
      }
      const g = new Chess(p.fen), m = g.move({ from: o.jugada.slice(0, 2), to: o.jugada.slice(2, 4), promotion: o.jugada[4] || 'q' });
      if (!m) throw new Falla(400, 'jugada-ilegal');
      if (p.base && p.n >= 2) queda += p.inc * 1000;
      const fen = g.fen(), pos = m.captured || m.piece === 'p' ? [] : JSON.parse(p.pos);
      pos.push(clavePos(fen));
      Object.assign(c, { jugadas: (p.jugadas ? p.jugadas + ' ' : '') + m.from + m.to + (m.promotion || ''), n: p.n + 1, fen, pos: JSON.stringify(pos), desde: ahora, [mi]: queda, tablas: p.tablas === yo ? yo : '' });
      if (p.base) c.relojes = (p.relojes ? p.relojes + ' ' : '') + Math.round(queda / 100);
      const T = motivo => Object.assign(c, fin('1/2-1/2', motivo));
      if (g.in_checkmate()) Object.assign(c, fin(yo === 'w' ? '1-0' : '0-1', 'mate'));
      else if (g.in_stalemate()) T('ahogado');
      else if (g.insufficient_material()) T('material');
      else if (pos.filter(x => x === clavePos(fen)).length >= 3) T('repeticion');
      else if (+fen.split(' ')[4] >= 100 || c.n >= MAX_JUGADAS) T('50');
      // si justo cambió otra cosa (ofreció tablas), se intenta una vez más sobre lo nuevo
      let r = await cambiar(db, p, c);
      if (!r) { const q = await leer(db, p.id, s.cuenta); r = q.activa && q.n === p.n ? await cambiar(db, q, c) || await leer(db, p.id, s.cuenta) : q; }
      return json(vista(r, s.cuenta));
    },

    // que: rendirse | tablas (ofrecer o aceptar) | no-tablas | cancelar (antes de que los dos hayan movido)
    async 'partida-accion'({ db, request }) {
      const s = await sesion(db, request), o = await cuerpo(request);
      for (let i = 0; i < 3; i++) {
        const p = await vigente(db, await leer(db, o.id, s.cuenta), s.cuenta), yo = p.blancas === s.cuenta ? 'w' : 'b';
        if (!p.activa) return json(vista(p, s.cuenta));
        let c;
        if (o.que === 'rendirse') c = p.n < 2 ? fin('*', 'cancelada') : fin(yo === 'w' ? '0-1' : '1-0', 'rendicion');
        else if (o.que === 'cancelar') { if (p.n >= 2) throw new Falla(409, 'ya-empezo'); c = fin('*', 'cancelada'); }
        else if (o.que === 'tablas') c = p.tablas === otro(yo) ? fin('1/2-1/2', 'acuerdo') : { tablas: yo };
        else if (o.que === 'no-tablas') { if (p.tablas !== otro(yo)) return json(vista(p, s.cuenta)); c = { tablas: '' }; }
        else throw new Falla(400, 'datos-invalidos');
        const r = await cambiar(db, p, c);
        if (r) return json(vista(r, s.cuenta));
      }
      throw new Falla(409, 'servidor');
    },
  };
}
