/*!
 * lighting-diagram — física del set: choques con deslizamiento, gravedad, estabilidad de soportes y luz tapada. Solo cuentas, sin 3D.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Un «volumen» es una huella convexa con altura: { pts: [[x, y]…], z0, z1 } en cm de la sala. Cada elemento puede tener varios
 * (base del pie, poste, cuerpo). Los pesos son estimaciones para avisar a tiempo, no fichas técnicas.
 */
(function (raiz) {
'use strict';
const rad = g => g * Math.PI / 180;
/* ---------- Volúmenes ---------- */
const caja = (x, y, rot, ancho, prof, z0, z1) => { const c = Math.cos(rad(rot || 0)), s = Math.sin(rad(rot || 0)), a = ancho / 2, b = prof / 2; return { pts: [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]), z0, z1 }; };
const circulo = (x, y, r, z0, z1, n = 12) => ({ pts: Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), z0, z1 });
const centro = p => { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; };
/** Cuánto hay que mover A para que deje de tocar a B: [dx, dy], o null si no se tocan (ejes separadores). */
function empuje(A, B) {
  if (A.z1 <= B.z0 + .5 || B.z1 <= A.z0 + .5) return null; let m = Infinity, e = null; const ca = centro(A.pts), cb = centro(B.pts);
  for (const P of [A.pts, B.pts]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny); if (l < 1e-9) continue; nx /= l; ny /= l; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const p of A.pts) { const v = p[0] * nx + p[1] * ny; if (v < a0) a0 = v; if (v > a1) a1 = v; } for (const p of B.pts) { const v = p[0] * nx + p[1] * ny; if (v < b0) b0 = v; if (v > b1) b1 = v; }
    const t = Math.min(a1 - b0, b1 - a0); if (t <= 1e-6) return null; if (t < m) { m = t; const s = (ca[0] - cb[0]) * nx + (ca[1] - cb[1]) * ny < 0 ? -1 : 1; e = [nx * s * t, ny * s * t]; } }
  return e;
}
const corrido = (v, dx, dy) => ({ pts: v.pts.map(([x, y]) => [x + dx, y + dy]), z0: v.z0, z1: v.z1 });

/* ---------- Mover con choques ---------- */
/**
 * Lleva algo desde donde está hacia (dx, dy) topando y resbalando contra lo demás.
 * propios = sus volúmenes; otros = [{ id, vols }]; sala = { ancho, largo }. Devuelve { dx, dy, toca: [ids] } con lo que sí pudo moverse.
 * Lo que ya estaba encimado al empezar no estorba: así siempre se puede separar.
 */
function mover(propios, dx, dy, otros, sala) {
  if (!propios.length) return { dx, dy, toca: [] }; const ya = new Set(); for (const o of otros) if (o.vols.some(v => propios.some(p => { const e = empuje(p, v); return e && Math.hypot(e[0], e[1]) > .4; }))) ya.add(o.id);
  const lista = otros.filter(o => !ya.has(o.id)), pasos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6)), toca = new Set(); let x = 0, y = 0;
  const L = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }; for (const p of propios) for (const [a, b] of p.pts) { L.x0 = Math.min(L.x0, a); L.x1 = Math.max(L.x1, a); L.y0 = Math.min(L.y0, b); L.y1 = Math.max(L.y1, b); }
  const enSala = (a, b) => { if (!sala) return [a, b]; const q = (v, lo, hi, min, max) => (hi - lo > max - min ? v : Math.min(Math.max(v, Math.min(0, min - lo)), Math.max(0, max - hi))); return [q(a, L.x0, L.x1, 0, sala.ancho), q(b, L.y0, L.y1, 0, sala.largo)]; };
  for (let i = 0; i < pasos; i++) {
    const ax = x, ay = y; [x, y] = enSala(x + dx / pasos, y + dy / pasos); let libre = false;
    for (let k = 0; k < 8 && !libre; k++) { libre = true; for (const o of lista) for (const v of o.vols) for (const p of propios) { const e = empuje(corrido(p, x, y), v); if (!e) continue; toca.add(o.id); libre = false; [x, y] = enSala(x + e[0] * 1.001, y + e[1] * 1.001); } }
    if (!libre && lista.some(o => o.vols.some(v => propios.some(p => { const e = empuje(corrido(p, x, y), v); return e && Math.hypot(e[0], e[1]) > .2; })))) { x = ax; y = ay; break; } // atorado entre dos cosas
  }
  return { dx: x, dy: y, toca: [...toca] };
}

/* ---------- Gravedad ---------- */
/** Baja lo que se quedó sin apoyo (se quitó, se movió o se encogió el mueble). Devuelve los ids que cayeron. */
function asentar(items, dimsDe, Ap, base, zPiso, sueltos = () => true) {
  const cayo = []; for (let v = 0; v < 6; v++) { let hubo = false; for (const it of items) { if (it.padre == null || !sueltos(it)) continue; const p = items.find(q => q.id === it.padre), d = p && dimsDe(p); if (d && Ap.sobreHuella(p, d, it.x, it.y, 1)) continue; if (!p) it.padre = null; if (Ap.soltar(items, dimsDe, it, base, zPiso) || !p) { if (it.padre == null) it.z = zPiso(it); hubo = true; cayo.push(it.id); } } if (!hubo) break; } return [...new Set(cayo)];
}
/** Caída libre con un rebote corto: altura que falta en el segundo t para caer «h» cm. null = ya llegó. */
function caida(h, t) { const g = 981, t1 = Math.sqrt(2 * h / g); if (t < t1) return h - g * t * t / 2; const v = Math.min(60, g * t1 * .22), u = t - t1; if (u >= 2 * v / g) return null; return v * u - g * u * u / 2; }

/* ---------- Estabilidad ---------- */
/** Peso estimado (kg) de una luz y de su modificador. */
function peso({ tipo, potencia = 0, ancho = 0, alto = 0, largo = 0 }, mod) {
  const luz = tipo === 'flash' ? .5 : tipo === 'strobe' ? Math.min(5, .9 + potencia * .0035) : tipo === 'cob' ? Math.min(9, .8 + potencia * .006) : tipo === 'panel' ? Math.max(.2, ancho * alto / 10000 * 14 + .25) : tipo === 'tube' ? .3 + largo * .008 : 1.5;
  let m = 0; if (mod) { const a = mod.ancho * mod.alto / 10000; m = { softbox: .55 + a * .85, strip: .55 + a, octa: .6 + a * .8, parabolico: .8 + a * 1.1, paraguas: .25 + a * .25, dish: .5 + a * 2, linterna: .7 + a * .6, fresnel: 1.2, proyector: 2, grid: .4, reflector: .4, snoot: .4 }[mod.tipo] || .5; if (mod.montura === 'zapata') m *= .4; } return { luz, mod: m, total: luz + m };
}
/**
 * ¿Se puede volcar? soporte, alto en cm, kg en la cabeza y área del modificador (m²). Devuelve { nivel: 0 firme · 1 cuidado · 2 se vuelca, saco (kg), contrapeso (kg), texto }.
 * Se compara el peso que jala hacia fuera contra el que sostiene, alrededor de la orilla de la base.
 */
function estabilidad({ soporte, alto, kg, area = 0 }) {
  const red = v => Math.max(1, Math.ceil(v * 2) / 2), n = v => String(Math.round(v * 10) / 10).replace('.', ',');
  if (!(kg > 0) || ['ninguno', 'techo'].includes(soporte)) return { nivel: 0, saco: 0, contrapeso: 0, texto: '' };
  if (soporte === 'boom') { const punta = 1.4, cola = .85, R = .5, propio = 5, contrapeso = red(kg * punta / cola), saco = red(Math.max(4, (kg * (punta - R) * 1.5 - propio * R) / R * .5)); return { nivel: kg * (punta - R) > propio * R ? 2 : 1, saco, contrapeso, texto: `Boom con ${n(kg)} kg en la punta: cuélgale unos ${n(contrapeso)} kg de contrapeso atrás y pon un saco de ${n(saco)} kg en la base.` }; }
  const b = soporte === 'cstand' ? { R: .34, propio: 5.8, brazo: .5 } : soporte === 'tripode' ? { R: .48, propio: 2, brazo: 0 } : { R: .36, propio: 2.2, brazo: 0 };
  const h = alto / 100, hc = (kg * h + b.propio * h * .33) / (kg + b.propio), corr = kg * b.brazo / (kg + b.propio), ang = Math.atan2(b.R - corr, hc) * 180 / Math.PI, viento = area * h; // grados que aguanta antes de volcar, y cuánto «vela» hace
  const nivel = ang < 4 ? 2 : ang < 11.5 || viento > 2.4 ? 1 : 0; if (!nivel) return { nivel, saco: 0, contrapeso: 0, texto: '' }; const saco = red(Math.min(15, Math.max(3, kg * .8 + (11.5 - Math.min(11.5, ang)) * .45 + viento * .8)));
  return { nivel, saco, contrapeso: 0, texto: `${nivel === 2 ? 'Se puede volcar' : 'Alto o pesado para su base'} (${n(kg)} kg a ${n(h)} m): pon un saco de ${n(saco)} kg${soporte === 'cstand' ? ' en la pata que queda bajo el brazo' : ' en la base'}.` };
}

/* ---------- Luz tapada ---------- */
/** ¿El segmento a → b atraviesa el volumen? (recorte contra la huella convexa y las alturas). */
function atraviesa(a, b, v) {
  let t0 = .001, t1 = .999; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], corte = (n, m) => { if (Math.abs(m) < 1e-9) return n <= 0; const t = -n / m; if (m > 0) t1 = Math.min(t1, t); else t0 = Math.max(t0, t); return t0 < t1; }; // dentro: n + m·t ≤ 0
  if (!corte(v.z0 - a[2], -d[2]) || !corte(a[2] - v.z1, d[2])) return false; const c = centro(v.pts);
  for (let i = 0; i < v.pts.length; i++) { const p = v.pts[i], q = v.pts[(i + 1) % v.pts.length]; let nx = q[1] - p[1], ny = p[0] - q[0]; if ((c[0] - p[0]) * nx + (c[1] - p[1]) * ny > 0) { nx = -nx; ny = -ny; } if (!corte((a[0] - p[0]) * nx + (a[1] - p[1]) * ny, d[0] * nx + d[1] * ny)) return false; }
  return t0 < t1;
}
/** Qué parte (0 a 1) de la cara de una luz se ve desde un punto. luz = { x, y, z, rot, tilt, ancho, alto }; z hacia arriba. */
function visible(luz, punto, vols) {
  if (!vols.length) return 1; const r = rad(luz.rot || 0), t = rad(luz.tilt || 0), u = [Math.cos(r), Math.sin(r), 0], w = [-Math.sin(r) * Math.sin(t), Math.cos(r) * Math.sin(t), Math.cos(t)], b = [punto.x, punto.y, punto.z]; let n = 0, s = 0;
  for (const i of [-.4, 0, .4]) for (const j of [-.4, 0, .4]) { const p = [0, 1, 2].map(k => [luz.x, luz.y, luz.z][k] + u[k] * i * (luz.ancho || 0) + w[k] * j * (luz.alto || 0)); n++; if (!vols.some(v => atraviesa(p, b, v))) s++; } return s / n;
}

raiz.LightingDiagramFisica = Object.freeze({ caja, circulo, empuje, mover, asentar, caida, peso, estabilidad, atraviesa, visible });
})(typeof window !== 'undefined' ? window : globalThis);
