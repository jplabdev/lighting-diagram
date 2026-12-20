/*!
 * lighting-diagram — núcleo: versiones anteriores de un esquema (para el guardado automático).
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Sin interfaz: solo la lista de versiones y cuáles se conservan. js/editor.js la guarda en el navegador
 * (una clave por esquema) y la muestra en «Versiones anteriores».
 * No UI: the list of versions and which ones are kept. js/editor.js stores it (one key per diagram).
 *
 * Versión: { t (ms), motivo: 'auto' | 'guardar' | 'restaurar', doc }.
 * Se conservan: todas las de los últimos 30 min; una cada 10 min del último día; una por día del último mes;
 * y nunca más de MAX. La más nueva siempre se queda.
 * Kept: everything from the last 30 min; one per 10 min for the last day; one per day for the last month; at most MAX.
 */
(function (raiz) {
'use strict';

const MAX = 40;
const MIN = 60 * 1000, HORA = 60 * MIN, DIA = 24 * HORA;
const MOTIVOS = ['auto', 'guardar', 'restaurar'];
const PREFIJO = 'lighting-diagram:versiones:v1:';

/** Clave del almacenamiento para las versiones de un esquema de «Mis esquemas». */
const clave = id => PREFIJO + String(id);

/** Lista válida a partir de lo que haya en el almacenamiento (cualquier cosa dañada se descarta). */
function leer(texto) {
  let a; try { a = typeof texto === 'string' ? JSON.parse(texto) : texto; } catch (_) { return []; }
  if (!Array.isArray(a)) return [];
  return a.filter(v => v && typeof v === 'object' && Number.isFinite(v.t) && v.doc && typeof v.doc === 'object' && Array.isArray(v.doc.items))
    .map(v => ({ t: v.t, motivo: MOTIVOS.includes(v.motivo) ? v.motivo : 'auto', doc: v.doc }))
    .sort((a, b) => a.t - b.t);
}

/**
 * Cuáles se quedan. Recorre de la más nueva a la más vieja y deja una por «cajón» de tiempo según su edad.
 * Which ones are kept: newest to oldest, one per time bucket depending on age.
 */
function podar(lista, ahora) {
  const orden = lista.slice().sort((a, b) => b.t - a.t);
  const vistos = new Set(), fuera = [];
  orden.forEach((v, i) => {
    const edad = ahora - v.t;
    let cajon;
    if (i === 0 || edad <= 30 * MIN) cajon = 'n' + i;                // recientes: todas
    else if (edad <= DIA) cajon = 'm' + Math.floor(v.t / (10 * MIN)); // una cada 10 min
    else if (edad <= 30 * DIA) cajon = 'd' + Math.floor(v.t / DIA);   // una por día
    else return;                                                      // más de un mes: fuera
    if (vistos.has(cajon)) return;
    vistos.add(cajon); fuera.push(v);
  });
  return fuera.slice(0, MAX).sort((a, b) => a.t - b.t);
}

/**
 * Suma una versión si cambió algo respecto a la última. Devuelve { lista, nueva } (nueva = false si era igual).
 * Adds a version only if it differs from the last one.
 */
function agregar(lista, doc, ahora, motivo = 'auto') {
  const previa = leer(lista);
  const copia = JSON.parse(JSON.stringify(doc));
  const ultima = previa[previa.length - 1];
  if (ultima && JSON.stringify(ultima.doc) === JSON.stringify(copia)) return { lista: previa, nueva: false };
  previa.push({ t: ahora, motivo: MOTIVOS.includes(motivo) ? motivo : 'auto', doc: copia });
  return { lista: podar(previa, ahora), nueva: true };
}

/** Datos cortos para la lista: título, cuántos elementos y cuántas luces. */
function resumen(doc) {
  const items = Array.isArray(doc && doc.items) ? doc.items : [];
  const LUCES = ['flash', 'strobe', 'cob', 'panel', 'softbox', 'umbrella', 'dish', 'tube', 'window'];
  return { titulo: String((doc && doc.title) || 'Sin título'), elementos: items.length, luces: items.filter(i => i && LUCES.includes(i.type)).length };
}

/** Qué cambió de la versión «a» a la «b», en palabras: «2 elementos más», «1 luz menos», «otro título», «mismos elementos». */
function diferencia(a, b) {
  const ra = resumen(a), rb = resumen(b), partes = [];
  const cuenta = (n, uno, varios) => (Math.abs(n) === 1 ? '1 ' + uno : Math.abs(n) + ' ' + varios) + (n > 0 ? ' más' : ' menos');
  if (rb.elementos !== ra.elementos) partes.push(cuenta(rb.elementos - ra.elementos, 'elemento', 'elementos'));
  if (rb.luces !== ra.luces) partes.push(cuenta(rb.luces - ra.luces, 'luz', 'luces'));
  if (rb.titulo !== ra.titulo) partes.push('otro título');
  return partes.length ? partes.join(', ') : 'mismos elementos';
}

/** Texto del motivo. */
const textoMotivo = m => ({ auto: 'automática', guardar: 'guardada', restaurar: 'antes de restaurar' }[m] || 'automática');

raiz.LightingDiagramVersiones = Object.freeze({ MAX, PREFIJO, clave, leer, podar, agregar, resumen, diferencia, textoMotivo });
})(typeof window !== 'undefined' ? window : globalThis);
