/*!
 * lighting-diagram — núcleo: rebote de un flash (dónde pega el haz, de qué tamaño es la mancha y cuánta luz devuelve).
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Sin interfaz. Coordenadas de la planta en cm: x a lo ancho, y a lo largo, z hacia arriba.
 * Modelo (estimación para planear, como fotometria.js):
 *  - El eje del haz sale de la luz hacia (rot, tilt) y pega en la primera superficie: techo, paredes, piso, un reflector
 *    o el fondo de papel.
 *  - La mancha es el corte del cono del haz (medio ángulo = ang / 2) con esa superficie: un círculo de radio d·tan(ang/2),
 *    estirado 1/cos(incidencia) a lo largo de la dirección del haz.
 *  - La mancha devuelve la luz como una fuente difusa (Lambert) del tamaño de la mancha:
 *      E_modelo = E_mancha · A · ρ · cos(salida) / (π · d²),   sin pasar de ρ · E_mancha (pared infinita).
 *  - En un reflector o en el fondo la mancha no pasa de su tamaño: lo que cae fuera se pierde.
 *  - Los pasos perdidos se cuentan contra el mismo flash apuntado directo al modelo.
 */
(function (raiz) {
'use strict';
const rad = g => g * Math.PI / 180, deg = r => r * 180 / Math.PI;
/** Cuánto devuelve cada superficie (aprox.): techo y paredes blancas mate, piso de concreto, reflector, papel. */
const ALBEDO = Object.freeze({ techo: .8, pared: .75, piso: .25, reflector: .7, fondo: .6 });
const NOMBRE = Object.freeze({ techo: 'techo', pared: 'pared', piso: 'piso', reflector: 'reflector', fondo: 'fondo' });

const frente = (rot, tilt) => { const r = rad(rot || 0), t = rad(tilt || 0); return { x: Math.sin(r) * Math.cos(t), y: -Math.cos(r) * Math.cos(t), z: Math.sin(t) }; };
const pp = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const resta = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const largo = a => Math.hypot(a.x, a.y, a.z);
const uni = a => { const l = largo(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const esHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
/** Brillo relativo (0–1) de un color #rrggbb. */
const brillo = c => { const n = parseInt(c.slice(1), 16), f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(n >> 16 & 255) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); };

/**
 * Dónde pega el eje del haz. luz: { x, y, z, rot, tilt }; sala: { ancho, largo, alto };
 * superficies: [{ tipo: 'reflector', id, x, y, z, rot, radio, color? } | { tipo: 'fondo', id, x, y, z, rot, ancho, alto, color? }].
 * Devuelve { superficie, id, punto, normal (hacia la luz), distancia (cm), albedo, color } o null.
 */
function impacto(luz, sala, superficies = []) {
  const o = { x: +luz.x || 0, y: +luz.y || 0, z: +luz.z || 0 }, d = frente(luz.rot, luz.tilt);
  let mejor = null;
  const toma = (t, normal, extra) => { if (t > 1 && (!mejor || t < mejor.distancia)) mejor = Object.assign({ distancia: t, normal }, extra); };
  // La sala es una caja: el haz sale por la cara más cercana.
  const W = sala.ancho, L = sala.largo, H = sala.alto;
  if (d.x < -1e-9) toma(-o.x / d.x, { x: 1, y: 0, z: 0 }, { superficie: 'pared' }); else if (d.x > 1e-9) toma((W - o.x) / d.x, { x: -1, y: 0, z: 0 }, { superficie: 'pared' });
  if (d.y < -1e-9) toma(-o.y / d.y, { x: 0, y: 1, z: 0 }, { superficie: 'pared' }); else if (d.y > 1e-9) toma((L - o.y) / d.y, { x: 0, y: -1, z: 0 }, { superficie: 'pared' });
  if (d.z < -1e-9) toma(-o.z / d.z, { x: 0, y: 0, z: 1 }, { superficie: 'piso' }); else if (d.z > 1e-9) toma((H - o.z) / d.z, { x: 0, y: 0, z: -1 }, { superficie: 'techo' });
  for (const s of superficies) {
    if (!s) continue;
    const c = { x: +s.x || 0, y: +s.y || 0, z: +s.z || 0 };
    if (s.tipo === 'reflector') {
      let n = frente(s.rot, 0); const dn = pp(d, n); if (Math.abs(dn) < 1e-6) continue;
      const t = pp(resta(c, o), n) / dn, q = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t };
      if (largo(resta(q, c)) > (s.radio || 40)) continue;
      if (dn > 0) n = { x: -n.x, y: -n.y, z: -n.z }; // rebota la cara que mira a la luz
      toma(t, n, { superficie: 'reflector', id: s.id, color: s.color, tope: Math.PI * Math.pow((s.radio || 40) / 100, 2) });
    } else if (s.tipo === 'fondo') {
      const f = frente(s.rot, 0), n = { x: -f.x, y: -f.y, z: 0 }, dn = pp(d, n); if (dn > -1e-6) continue; // solo de frente
      const t = pp(resta(c, o), n) / dn, q = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t };
      const lado = { x: -n.y, y: n.x, z: 0 }, u = pp(resta(q, c), lado);
      if (Math.abs(u) > (s.ancho || 260) / 2 || q.z < c.z || q.z > c.z + (s.alto || 268)) continue;
      toma(t, n, { superficie: 'fondo', id: s.id, color: s.color, tope: (s.ancho || 260) * (s.alto || 268) / 1e4 });
    }
  }
  if (!mejor) return null;
  const t = mejor.distancia, color = esHex(mejor.color) ? mejor.color.toLowerCase() : '#ffffff';
  const base = ALBEDO[mejor.superficie];
  // Una superficie de color devuelve menos y tiñe la luz con su color.
  const albedo = color === '#ffffff' ? base : Math.max(.05, base * Math.min(1, brillo(color) / .9 + .05));
  return Object.assign(mejor, { punto: { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }, albedo, color, nombre: NOMBRE[mejor.superficie] });
}

/**
 * Rebote completo de una luz hacia el punto p (la cara del modelo).
 * luz: la de fotometria.luzFoto (x, y, z, rot, tilt, ang, …). FO: el núcleo de fotometría (para la energía).
 * Devuelve null si no pega en nada; si el modelo queda dentro del haz devuelve { directo: true, … } (no hay rebote que mostrar).
 * Si no: { superficie, nombre, punto, normal, distancia, radios: [menor, mayor] (cm), eje (dirección del radio mayor),
 *          incidencia (°), albedo, color, e (N² en p), N (f/), directoN (f/ si apuntara al modelo), pasos (perdidos) }.
 */
function rebote(luz, sala, superficies, p, ajustes, FO) {
  const h = impacto(luz, sala, superficies); if (!h) return null;
  const d = frente(luz.rot, luz.tilt), medio = Math.min(80, Math.max(5, (luz.ang || 60) / 2));
  const cosI = Math.max(.08, -pp(d, h.normal));
  const r = h.distancia * Math.tan(rad(medio)), area0 = Math.PI * Math.pow(r / 100, 2) / cosI;
  // En un reflector o en el fondo la mancha no pasa de su tamaño: lo que se sale del borde se pierde.
  const k = h.tope && area0 > h.tope ? h.tope / area0 : 1, radios = [r * Math.sqrt(k), r / cosI * Math.sqrt(k)];
  const proy = resta(d, { x: h.normal.x * pp(d, h.normal), y: h.normal.y * pp(d, h.normal), z: h.normal.z * pp(d, h.normal) });
  const eje = largo(proy) > 1e-6 ? uni(proy) : (Math.abs(h.normal.z) > .9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 });
  const out = Object.assign(h, { radios, eje, incidencia: deg(Math.acos(cosI)) });
  if (!p || !FO) return out;
  const hacia = resta(p, { x: luz.x, y: luz.y, z: luz.z });
  const fuera = deg(Math.acos(Math.max(-1, Math.min(1, pp(d, uni(hacia))))));
  const apuntada = Object.assign({}, luz, { rot: deg(Math.atan2(hacia.x, -hacia.y)), tilt: deg(Math.atan2(hacia.z, Math.hypot(hacia.x, hacia.y))) });
  const directo = FO.energia(apuntada, p, ajustes);
  out.directoN = Math.sqrt(directo);
  if (fuera < medio && largo(hacia) < h.distancia) { out.directo = true; return out; } // el modelo está dentro del haz
  const eMancha = FO.energia(luz, h.punto, ajustes) * cosI, area = area0 * k;
  const v = resta(p, h.punto), d2 = Math.max(.1, largo(v) / 100), cosO = Math.max(0, pp(h.normal, uni(v)));
  const e = Math.min(eMancha * h.albedo, eMancha * area * h.albedo * cosO / (Math.PI * d2 * d2));
  return Object.assign(out, { e, N: Math.sqrt(e), pasos: e > 0 ? Math.log2(directo / e) : Infinity });
}

raiz.LightingDiagramRebote = Object.freeze({ ALBEDO, impacto, rebote, frente });
})(typeof window !== 'undefined' ? window : globalThis);
