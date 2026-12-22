// Torneos entre amigos: todos contra todos, una partida por pareja. Este archivo no es una ruta: lo usa [accion].js.
// No hay rondas ni horarios: cada pareja juega la suya cuando los dos pueden, dentro del plazo. Las partidas son las de siempre
// (_partidas.js); aquí solo se anota cuál es de qué torneo. No hay tareas de fondo: los resultados se recogen cuando alguien mira.
import { bandera, porTiempo, turnoDe } from './_partidas.js';

const DIA = 86_400_000, HORA = 3_600_000;
const PLAZO = 7 * DIA;                    // para responder la invitación, y otra vez para jugar todo
const MIN_JUG = 3, MAX_JUG = 8, MAX_ABIERTOS = 5, MAX_LISTA = 12;
const TIEMPOS = ['180+2', '300+0', '600+0', '900+10'];

export const TABLAS_TORNEO = [
  // estado: 0 = esperando respuestas, 1 = en juego, 2 = terminado
  `CREATE TABLE IF NOT EXISTS torneos (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, creador INTEGER NOT NULL, base INTEGER NOT NULL, inc INTEGER NOT NULL,
    estado INTEGER NOT NULL, creada INTEGER NOT NULL, vence INTEGER NOT NULL, fin INTEGER NOT NULL)`,
  // estado: 0 = invitado, 1 = dentro, 2 = dijo que no, 3 = se salió a la mitad. orden = al azar, para repartir los colores
  `CREATE TABLE IF NOT EXISTS torneo_jugadores (torneo TEXT NOT NULL, cuenta INTEGER NOT NULL, nombre TEXT NOT NULL, estado INTEGER NOT NULL,
    orden INTEGER NOT NULL, PRIMARY KEY (torneo, cuenta))`,
  'CREATE INDEX IF NOT EXISTS torneo_jugadores_c ON torneo_jugadores (cuenta)',
  // x < y. partida = '' hasta que empiezan; res = '' hasta que termina. reto_* dicen qué reto es el de este torneo
  `CREATE TABLE IF NOT EXISTS torneo_juegos (torneo TEXT NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, blancas INTEGER NOT NULL, partida TEXT NOT NULL,
    res TEXT NOT NULL, motivo TEXT NOT NULL, reto_de INTEGER NOT NULL, reto_fecha INTEGER NOT NULL, PRIMARY KEY (torneo, x, y))`,
  'CREATE INDEX IF NOT EXISTS torneo_juegos_r ON torneo_juegos (reto_de)',
];
export const BORRAR_TORNEO = [
  'DELETE FROM torneo_jugadores WHERE cuenta = ?1 OR torneo IN (SELECT id FROM torneos WHERE creador = ?1 AND estado = 0)',
  'DELETE FROM torneo_juegos WHERE x = ?1 OR y = ?1',
  'DELETE FROM torneos WHERE creador = ?1 AND estado = 0',
];

// --- lo que usa _partidas.js
// Se acaba de crear una partida a partir del reto r: si ese reto era de un torneo, queda anotada
export const enlazar = (db, r, partida) => db.prepare(`UPDATE torneo_juegos SET partida = ?1 WHERE reto_de = ?2 AND reto_fecha = ?3 AND x = ?4 AND y = ?5
  AND partida = '' AND res = '' AND (SELECT estado FROM torneos WHERE id = torneo) = 1`)
  .bind(partida, r.de, r.fecha, Math.min(r.de, r.para), Math.max(r.de, r.para)).run();
// ¿Me está llamando a jugar una partida de torneo? (dos que juegan el mismo torneo pueden no ser amigos)
export const retoDeTorneo = (db, de, para) => db.prepare(`SELECT 1 AS si FROM retos r JOIN torneo_juegos j ON j.reto_de = r.de AND j.reto_fecha = r.fecha
  WHERE r.de = ?1 AND r.para = ?2 AND j.x = ?3 AND j.y = ?4`).bind(de, para, Math.min(de, para), Math.max(de, para)).first();

// ¿Es una partida de un torneo que también juego yo? Entonces la puedo mirar
export const enMiTorneo = (db, yo, partida) => db.prepare(`SELECT 1 AS si FROM torneo_jugadores m JOIN torneo_juegos j ON j.torneo = m.torneo
  WHERE m.cuenta = ?1 AND m.estado = 1 AND j.partida = ?2`).bind(yo, partida).first();

export function accionesTorneos({ Falla, json, cuerpo, sesion, limite, leerUsuario, marcarVisto, EN_LINEA }) {
  // Mis torneos con jugadores y partidas. De paso guarda los resultados nuevos y cierra lo que ya terminó
  async function listar(db, yo) {
    const ahora = Date.now();
    const { results: T } = await db.prepare(`SELECT t.* FROM torneo_jugadores m JOIN torneos t ON t.id = m.torneo
      WHERE m.cuenta = ?1 AND (m.estado = 1 OR (m.estado = 0 AND t.estado = 0)) AND (t.estado > 0 OR t.vence > ?2)
      ORDER BY t.estado = 2, t.creada DESC LIMIT ${MAX_LISTA}`).bind(yo, ahora).all();
    if (!T.length) return [];
    const ids = JSON.stringify(T.map(t => t.id));
    const [G, P] = await db.batch([
      db.prepare(`SELECT j.*, p.visto FROM torneo_jugadores j LEFT JOIN presencia p ON p.cuenta = j.cuenta
        WHERE j.torneo IN (SELECT value FROM json_each(?)) ORDER BY j.orden, j.cuenta`).bind(ids),
      db.prepare(`SELECT j.*, p.id AS pid, p.rev, p.activa, p.res AS pres, p.motivo AS pmotivo, p.n, p.fen, p.base, p.desde, p.reloj_b, p.reloj_n
        FROM torneo_juegos j LEFT JOIN partidas p ON p.id = j.partida WHERE j.torneo IN (SELECT value FROM json_each(?))`).bind(ids),
    ]);
    const Q = [];
    for (const j of P.results) {
      j.viva = false;
      if (j.res || !j.partida || T.find(t => t.id === j.torneo).estado !== 1) continue;
      // se le acabó el tiempo y nadie tenía la partida abierta
      if (j.pid && ahora >= bandera(j)) {
        const t = turnoDe(j), f = porTiempo(j.fen, t);
        Q.push(db.prepare(`UPDATE partidas SET rev = rev + 1, activa = 0, res = ?, motivo = ?, tablas = '', ${t === 'w' ? 'reloj_b' : 'reloj_n'} = 0 WHERE id = ? AND rev = ?`)
          .bind(f.res, f.motivo, j.pid, j.rev));
        Object.assign(j, { activa: 0, pres: f.res, pmotivo: f.motivo });
      }
      if (j.activa) { j.viva = true; continue; }
      if (!j.pid || j.pres === '*') { // cancelada antes de empezar: se puede volver a jugar
        Q.push(db.prepare("UPDATE torneo_juegos SET partida = '' WHERE torneo = ? AND x = ? AND y = ? AND partida = ? AND res = ''").bind(j.torneo, j.x, j.y, j.partida));
        j.partida = '';
      } else {
        Object.assign(j, { res: j.pres, motivo: j.pmotivo });
        Q.push(db.prepare("UPDATE torneo_juegos SET res = ?, motivo = ? WHERE torneo = ? AND x = ? AND y = ? AND partida = ? AND res = ''").bind(j.res, j.motivo, j.torneo, j.x, j.y, j.partida));
      }
    }
    const lista = T.map(t => {
      const juegos = P.results.filter(j => j.torneo === t.id);
      // al vencer el plazo se espera a que terminen las partidas ya empezadas
      if (t.estado === 1 && (juegos.every(j => j.res) || (ahora > t.vence && !juegos.some(j => j.viva && j.n > 1)))) {
        Object.assign(t, { estado: 2, fin: ahora });
        Q.push(db.prepare('UPDATE torneos SET estado = 2, fin = ? WHERE id = ? AND estado = 1').bind(ahora, t.id));
      }
      const mio = t.creador === yo, J = G.results.filter(j => j.torneo === t.id && (t.estado ? j.estado === 1 || j.estado === 3 : mio || j.estado < 2)), i = c => J.findIndex(j => j.cuenta === c);
      return {
        id: t.id, nombre: t.nombre, estado: t.estado, base: t.base, inc: t.inc, mio, vence: t.vence, fin: t.fin, yo: i(yo), dentro: J[i(yo)]?.estado === 1,
        creador: J[i(t.creador)]?.nombre ?? '',
        jugadores: J.map(j => ({ nombre: j.nombre, estado: j.estado, enLinea: !!j.visto && j.visto > ahora - EN_LINEA })),
        // b y n = puesto en "jugadores". La partida ajena solo se manda mientras se juega, para poder mirarla
        juegos: juegos.map(j => ({ b: i(j.blancas), n: i(j.blancas === j.x ? j.y : j.x), res: j.res, motivo: j.motivo, viva: j.viva, partida: j.x === yo || j.y === yo || j.viva ? j.partida : '' })),
      };
    });
    if (Q.length) await db.batch(Q);
    return lista;
  }
  const todos = async (db, yo) => json({ torneos: await listar(db, yo) });

  // Empieza el torneo si hay gente suficiente. Todo va junto y se puede repetir sin duplicar partidas
  async function empezar(db, id) {
    const ahora = Date.now();
    await db.batch([
      db.prepare(`UPDATE torneos SET estado = 1, vence = ?2 WHERE id = ?1 AND estado = 0
        AND (SELECT COUNT(*) FROM torneo_jugadores WHERE torneo = ?1 AND estado = 1) >= ${MIN_JUG}`).bind(id, ahora + PLAZO),
      // a cada uno le toca blancas más o menos la mitad de las veces
      db.prepare(`WITH q AS (SELECT cuenta, ROW_NUMBER() OVER (ORDER BY orden, cuenta) AS k FROM torneo_jugadores WHERE torneo = ?1 AND estado = 1)
        INSERT OR IGNORE INTO torneo_juegos (torneo, x, y, blancas, partida, res, motivo, reto_de, reto_fecha)
        SELECT ?1, MIN(a.cuenta, b.cuenta), MAX(a.cuenta, b.cuenta), CASE WHEN (a.k + b.k) % 2 THEN a.cuenta ELSE b.cuenta END, '', '', '', 0, 0
        FROM q a JOIN q b ON a.k < b.k WHERE (SELECT estado FROM torneos WHERE id = ?1) = 1`).bind(id),
    ]);
  }
  // cuando ya respondieron todos, empieza solo
  async function siTodos(db, id) {
    const { n } = await db.prepare('SELECT COUNT(*) AS n FROM torneo_jugadores WHERE torneo = ? AND estado = 0').bind(id).first();
    if (!n) await empezar(db, id);
  }
  async function leer(db, id, yo, mio) {
    const t = typeof id === 'string' ? await db.prepare(`SELECT t.*, m.estado AS yo FROM torneos t JOIN torneo_jugadores m ON m.torneo = t.id AND m.cuenta = ?2
      WHERE t.id = ?1`).bind(id, yo).first() : null;
    if (!t || (mio && t.creador !== yo)) throw new Falla(404, 'no-hay-torneo');
    return t;
  }
  // Cuentas de estos usuarios; todos tienen que ser amigos de quien invita
  async function amigos(db, yo, L) {
    if (!Array.isArray(L) || !L.length || L.length >= MAX_JUG) throw new Falla(400, 'torneo-jugadores');
    const U = [...new Set(L.map(u => leerUsuario(u).usuario))];
    const { results } = await db.prepare(`SELECT c.id, c.nombre FROM cuentas c JOIN amistades a ON a.aceptada = 1 AND a.x = MIN(c.id, ?1) AND a.y = MAX(c.id, ?1)
      WHERE c.id <> ?1 AND c.usuario IN (SELECT value FROM json_each(?2))`).bind(yo, JSON.stringify(U)).all();
    if (results.length !== U.length) throw new Falla(403, 'no-son-amigos');
    return results;
  }
  const orden = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const agregar = (db, id, c, estado) => db.prepare(`INSERT INTO torneo_jugadores (torneo, cuenta, nombre, estado, orden) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (torneo, cuenta) DO UPDATE SET estado = 0 WHERE estado = 2`).bind(id, c.id, c.nombre, estado, orden());
  const borrar = (db, id) => db.batch(['torneo_jugadores WHERE torneo', 'torneo_juegos WHERE torneo', 'torneos WHERE id'].map(q => db.prepare(`DELETE FROM ${q} = ?`).bind(id)));

  return {
    listar,
    acciones: {
      async torneos({ db, request }) {
        const s = await sesion(db, request);
        await marcarVisto(db, s.cuenta);
        return todos(db, s.cuenta);
      },

      // {nombre, base, inc, amigos: [usuario…]}
      async 'torneo-crear'({ db, request }) {
        const s = await sesion(db, request), o = await cuerpo(request), ahora = Date.now();
        const nombre = String(o.nombre ?? '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim();
        if (!nombre || nombre.length > 30) throw new Falla(400, 'torneo-nombre');
        if (!TIEMPOS.includes(o.base + '+' + o.inc)) throw new Falla(400, 'datos-invalidos');
        if (!Array.isArray(o.amigos) || o.amigos.length < MIN_JUG - 1) throw new Falla(400, 'torneo-jugadores');
        await limite(db, `to:${s.cuenta}`, 10, HORA);
        const L = await amigos(db, s.cuenta, o.amigos);
        if (L.length < MIN_JUG - 1) throw new Falla(400, 'torneo-jugadores');
        const { n } = await db.prepare('SELECT COUNT(*) AS n FROM torneos WHERE creador = ? AND estado < 2 AND vence > ?').bind(s.cuenta, ahora).first();
        if (n >= MAX_ABIERTOS) throw new Falla(403, 'muchos-torneos');
        const yo = await db.prepare('SELECT id, nombre FROM cuentas WHERE id = ?').bind(s.cuenta).first();
        const id = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
        await db.batch([
          // invitaciones que nadie completó a tiempo
          db.prepare('DELETE FROM torneo_jugadores WHERE torneo IN (SELECT id FROM torneos WHERE estado = 0 AND vence < ?)').bind(ahora),
          db.prepare('DELETE FROM torneos WHERE estado = 0 AND vence < ?').bind(ahora),
          db.prepare('INSERT INTO torneos (id, nombre, creador, base, inc, estado, creada, vence, fin) VALUES (?, ?, ?, ?, ?, 0, ?, ?, 0)')
            .bind(id, nombre, s.cuenta, Number(o.base), Number(o.inc), ahora, ahora + PLAZO),
          agregar(db, id, yo, 1), ...L.map(c => agregar(db, id, c, 0)),
        ]);
        return json({ id, torneos: await listar(db, s.cuenta) });
      },

      // {id, amigos}: suma gente mientras no haya empezado (también a quien había dicho que no)
      async 'torneo-invitar'({ db, request }) {
        const s = await sesion(db, request), o = await cuerpo(request), t = await leer(db, o.id, s.cuenta, true);
        if (t.estado) throw new Falla(409, 'torneo-empezo');
        await limite(db, `to:${s.cuenta}`, 10, HORA);
        const L = await amigos(db, s.cuenta, o.amigos);
        const { results } = await db.prepare('SELECT cuenta FROM torneo_jugadores WHERE torneo = ? AND estado < 2').bind(t.id).all();
        if (new Set([...results.map(r => r.cuenta), ...L.map(c => c.id)]).size > MAX_JUG) throw new Falla(400, 'torneo-jugadores');
        await db.batch(L.map(c => agregar(db, t.id, c, 0)));
        return todos(db, s.cuenta);
      },

      // {id, si}
      async 'torneo-responder'({ db, request }) {
        const s = await sesion(db, request), o = await cuerpo(request);
        await leer(db, o.id, s.cuenta);
        const r = await db.prepare(`UPDATE torneo_jugadores SET estado = ?3 WHERE torneo = ?1 AND cuenta = ?2 AND estado = 0
          AND (SELECT estado FROM torneos WHERE id = ?1) = 0 RETURNING estado`).bind(o.id, s.cuenta, o.si ? 1 : 2).first();
        if (r) await siTodos(db, o.id);
        else if (o.si && (await leer(db, o.id, s.cuenta)).yo !== 1) throw new Falla(409, 'torneo-empezo');
        return todos(db, s.cuenta);
      },

      // {id, que}: empezar (sin esperar a los que faltan) | cerrar (terminarlo ya) | salir
      async 'torneo-accion'({ db, request }) {
        const s = await sesion(db, request), o = await cuerpo(request), t = await leer(db, o.id, s.cuenta, o.que !== 'salir');
        if (o.que === 'empezar') {
          await empezar(db, t.id);
          if ((await leer(db, t.id, s.cuenta)).estado === 0) throw new Falla(409, 'torneo-pocos');
        } else if (o.que === 'cerrar') {
          if (t.estado === 0) await borrar(db, t.id);
          else await db.prepare('UPDATE torneos SET estado = 2, fin = ? WHERE id = ? AND estado = 1').bind(Date.now(), t.id).run();
        } else if (o.que === 'salir') {
          if (t.estado === 0 && t.creador === s.cuenta) await borrar(db, t.id);
          else if (t.estado === 0) { await db.prepare('UPDATE torneo_jugadores SET estado = 2 WHERE torneo = ? AND cuenta = ?').bind(t.id, s.cuenta).run(); await siTodos(db, t.id); }
          // lo que le faltaba por jugar lo ganan sus rivales; una partida ya empezada sigue y cuenta
          else if (t.estado === 1) {
            await listar(db, s.cuenta); // recoge antes los resultados y las canceladas
            await db.batch([
              db.prepare('UPDATE torneo_jugadores SET estado = 3 WHERE torneo = ? AND cuenta = ? AND estado = 1').bind(t.id, s.cuenta),
              db.prepare(`UPDATE torneo_juegos SET res = CASE WHEN blancas = ?2 THEN '0-1' ELSE '1-0' END, motivo = 'salio'
                WHERE torneo = ?1 AND (x = ?2 OR y = ?2) AND partida = '' AND res = ''`).bind(t.id, s.cuenta),
            ]);
          }
        } else throw new Falla(400, 'datos-invalidos');
        return todos(db, s.cuenta);
      },
    },

    // {id, usuario}: la partida que me toca contra ese rival, para jugarla ahora. La usa _partidas.js (torneo-jugar)
    async juego(db, yo, id, usuario) {
      const t = await leer(db, id, yo);
      if (t.estado !== 1 || t.yo !== 1 || Date.now() > t.vence) throw new Falla(409, 'torneo-termino');
      await listar(db, yo);
      const j = await db.prepare(`SELECT j.*, c.id AS rival, c.nombre AS rival_nombre FROM cuentas c JOIN torneo_juegos j ON j.torneo = ?1 AND j.x = MIN(c.id, ?2) AND j.y = MAX(c.id, ?2)
        WHERE c.usuario = ?3`).bind(id, yo, leerUsuario(usuario).usuario).first();
      if (!j || j.res) throw new Falla(409, 'torneo-jugada');
      return { ...j, base: t.base, inc: t.inc };
    },
    marcar: (db, j, de, fecha) => db.prepare("UPDATE torneo_juegos SET reto_de = ?, reto_fecha = ? WHERE torneo = ? AND x = ? AND y = ? AND partida = ''").bind(de, fecha, j.torneo, j.x, j.y),
  };
}
