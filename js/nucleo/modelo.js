/*!
 * lighting-diagram — núcleo: modelo de datos v2 (sala en centímetros) y migración desde v1.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Sin interfaz: solo datos y reglas. Lo usa js/editor.js y se prueba con node --test (pruebas/).
 * No UI: data and rules only. Used by js/editor.js and tested with node --test (pruebas/).
 *
 * Unidades: centímetros y grados. Ejes: x a lo ancho, y a lo largo (como la planta), z hacia arriba.
 * Units: centimetres and degrees. Axes: x across, y along (as in the floor plan), z up.
 *
 * Esquema v2 / v2 schema:
 *   { version: 2, title, grid, sala: { ancho, largo, alto }, items: [{ id, type, x, y, z, rot, tilt, … }] }
 *   z    = altura del centro del objeto sobre el piso / height of the object's centre above the floor
 *   tilt = inclinación hacia arriba (+) o abajo (−), −90…90 / tilt up (+) or down (−)
 *
 * v1 (sin «version») era un lienzo de 1200×800: se lee como una sala de 12 × 8 m (1 unidad = 1 cm),
 * así que todo queda donde estaba. / v1 (no «version») was a 1200×800 canvas: read as a 12 × 8 m room.
 */
(function (raiz) {
'use strict';

const VERSION = 2;
/** Sala de un esquema nuevo (ajustable). / Room for a new diagram (adjustable). */
const SALA_DEF = Object.freeze({ ancho: 600, largo: 800, alto: 300 });
/** Lo que medía el lienzo de v1, leído en cm. / The v1 canvas size, read as cm. */
const SALA_V1 = Object.freeze({ ancho: 1200, largo: 800, alto: 300 });
/** Límites en cm: de un cuarto chico a un foro grande. / Limits in cm: small room to a big stage. */
const SALA_LIM = Object.freeze({ ancho: [200, 3000], largo: [200, 3000], alto: [200, 1000] });

/** Altura típica (cm) de cada tipo integrado al agregarlo o al migrar. / Typical height per built-in type. */
const ALTURA_DEF = Object.freeze({
  camera: 150, flash: 170, strobe: 170, cob: 170, panel: 150, softbox: 170, umbrella: 180, dish: 170,
  tube: 120, reflector: 80, diffuser: 150, window: 150, subject: 0, bg: 0, table: 0, note: 0
});
const LUCES = new Set(['flash', 'strobe', 'cob', 'panel', 'softbox', 'umbrella', 'dish', 'tube', 'window']);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, def) => (typeof v === 'number' || typeof v === 'string') && v !== '' && isFinite(+v) ? +v : def;

/**
 * Altura de serie para un tipo. Los objetos custom pasan su «kind»: las luces quedan a 170 cm y lo demás en el piso.
 * Default height for a type. Custom objects pass their «kind»: lights at 170 cm, everything else on the floor.
 */
function alturaDef(type, kind) {
  if (Object.prototype.hasOwnProperty.call(ALTURA_DEF, type)) return ALTURA_DEF[type];
  return kind === 'light' || kind === 'light360' || LUCES.has(type) ? 170 : 0;
}

/** Sala válida en cm enteros dentro de los límites; lo que falte o no sirva toma «base». */
function normalizarSala(s, base = SALA_DEF) {
  const o = s && typeof s === 'object' ? s : {};
  const out = {};
  for (const k of ['ancho', 'largo', 'alto']) out[k] = Math.round(clamp(num(o[k], base[k]), SALA_LIM[k][0], SALA_LIM[k][1]));
  return out;
}

/** Lleva x, y, z dentro de la sala. Devuelve true si tuvo que moverlo. / Keeps x, y, z inside the room. */
function dentroDeSala(it, sala) {
  const x = clamp(it.x, 0, sala.ancho), y = clamp(it.y, 0, sala.largo), z = clamp(it.z || 0, 0, sala.alto);
  const movido = x !== it.x || y !== it.y || z !== (it.z || 0);
  it.x = x; it.y = y; it.z = z;
  return movido;
}

/** Tras cambiar la sala: acomoda lo que quedó fuera. Devuelve cuántos movió. / After resizing the room. */
function acomodar(items, sala) {
  let n = 0;
  for (const it of items) if (dentroDeSala(it, sala)) n++;
  return n;
}

/**
 * Lee cualquier esquema guardado (v1 o v2) y lo deja en v2, sin tocar el original.
 * Solo resuelve sala, versión, z y tilt; el editor valida el resto de los campos de cada elemento.
 * Reads any saved diagram (v1 or v2) and returns v2 without mutating the input.
 * Returns { doc, desde, futuro }: «desde» = version read; «futuro» = written by a newer version.
 */
function migrar(d, opciones = {}) {
  const entrada = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const desde = Number.isInteger(entrada.version) && entrada.version > 0 ? entrada.version : 1;
  const kindDe = typeof opciones.kindDe === 'function' ? opciones.kindDe : () => undefined;
  const sala = desde >= 2 ? normalizarSala(entrada.sala) : normalizarSala(SALA_V1);
  const items = (Array.isArray(entrada.items) ? entrada.items : []).map(i => {
    if (!i || typeof i !== 'object') return i;
    const o = Object.assign({}, i);
    const zDef = alturaDef(o.type, kindDe(o.type));
    o.z = desde >= 2 ? clamp(num(o.z, zDef), 0, sala.alto) : clamp(zDef, 0, sala.alto);
    o.tilt = desde >= 2 ? clamp(num(o.tilt, 0), -90, 90) : 0;
    return o;
  });
  const doc = Object.assign({}, entrada, { version: VERSION, sala, items });
  return { doc, desde, futuro: desde > VERSION };
}

/** Esquema vacío con la sala de serie (o la que pases). / Empty diagram. */
function vacio(sala) {
  return { version: VERSION, title: '', grid: true, sala: normalizarSala(sala || SALA_DEF), items: [] };
}

/** Texto corto de la sala: «6 × 8 m · alto 3 m». / Short room text. */
function textoSala(s) {
  const m = cm => { const v = Math.round(cm / 10) / 10; return String(v).replace('.', ','); };
  return `${m(s.ancho)} × ${m(s.largo)} m · alto ${m(s.alto)} m`;
}

raiz.LightingDiagramNucleo = Object.freeze({
  VERSION, SALA_DEF, SALA_V1, SALA_LIM, ALTURA_DEF,
  alturaDef, normalizarSala, dentroDeSala, acomodar, migrar, vacio, textoSala
});
})(typeof window !== 'undefined' ? window : globalThis);
