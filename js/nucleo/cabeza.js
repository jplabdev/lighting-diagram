/*!
 * lighting-diagram — núcleo: articulación de la cabeza de un flash de zapata.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * El cuerpo del flash queda derecho sobre su zapata; la cabeza gira (cuello) e inclina (bisagra) dentro de sus topes.
 * La luz siempre sale hacia «rot» (planta) e «tilt» (inclinación) del elemento: si la cabeza no alcanza esa inclinación,
 * el resto lo da la rótula del pie, que inclina el flash completo (como en un estudio de verdad).
 * «giro» = cuánto está girada la cabeza respecto al cuerpo (grados, + a la derecha vista desde atrás).
 * Topes aproximados de las fichas de cada marca.
 */
(function (raiz) {
'use strict';

/** Topes de serie: −7° a 90° de inclinación y 330° de giro (180 a un lado, 150 al otro), como la mayoría de los Godox. */
const LIM_DEF = Object.freeze({ incl: Object.freeze([-7, 90]), giro: Object.freeze([-180, 150]) });

const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Ángulo a −180…180. */
const norm = a => { const r = ((a + 180) % 360 + 360) % 360 - 180; return r === -180 ? 180 : r; };

/** Topes de un flash a partir de su forma (equipo/formas.js): { incl: [min, max], giro: [min, max] }. */
function limites(f) {
  const ok = x => Array.isArray(x) && x.length === 2 && x.every(v => typeof v === 'number' && isFinite(v)) && x[0] <= x[1];
  return { incl: f && ok(f.incl) ? f.incl.slice() : LIM_DEF.incl.slice(), giro: f && ok(f.giro) ? f.giro.slice() : LIM_DEF.giro.slice() };
}

/** Giro de la cabeza válido (dentro de sus topes). */
function giroValido(giro, lim) { const l = (lim || LIM_DEF).giro; return clamp(norm(num(giro, 0)), l[0], l[1]); }

/**
 * Cómo se acomoda el flash para que la luz salga hacia (rot, tilt):
 *   cuerpo: { rot, tilt } del flash completo (tilt ≠ 0 solo si la cabeza no alcanza y hay que inclinar la rótula),
 *   cabeza: { giro, incl } respecto al cuerpo.
 * Si la inclinación cabe en la bisagra, el cuerpo queda derecho y la cabeza gira «giro»; si no, la cabeza mira al frente
 * del cuerpo, inclinada a su tope, y el cuerpo se inclina lo que falta.
 */
function postura(rot, tilt, giro, lim) {
  const l = lim || LIM_DEF, r = norm(num(rot, 0)), t = clamp(num(tilt, 0), -90, 90);
  if (t >= l.incl[0] && t <= l.incl[1]) { const g = giroValido(giro, l); return { cuerpo: { rot: norm(r - g), tilt: 0 }, cabeza: { giro: g, incl: t } }; }
  const ci = clamp(t, l.incl[0], l.incl[1]);
  return { cuerpo: { rot: r, tilt: t - ci }, cabeza: { giro: 0, incl: ci } };
}

/** Al mover el giro de la cabeza el cuerpo no se mueve: cambia hacia dónde sale la luz. Devuelve { rot, giro } nuevos. */
function girarCabeza(rot, giroViejo, giroNuevo, lim) {
  const g0 = giroValido(giroViejo, lim), g1 = giroValido(giroNuevo, lim);
  return { rot: norm(num(rot, 0) + g1 - g0), giro: g1 };
}

/** ¿La inclinación cabe en la bisagra de la cabeza? (si no, se inclina el flash completo con la rótula). */
const cabeEnBisagra = (tilt, lim) => { const l = (lim || LIM_DEF).incl; return num(tilt, 0) >= l[0] && num(tilt, 0) <= l[1]; };

raiz.LightingDiagramCabeza = Object.freeze({ LIM_DEF, limites, giroValido, postura, girarCabeza, cabeEnBisagra, norm });
})(typeof window !== 'undefined' ? window : globalThis);
