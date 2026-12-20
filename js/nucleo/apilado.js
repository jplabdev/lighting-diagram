/*!
 * lighting-diagram — núcleo: apilado sobre muebles y choques.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Sin interfaz. Un mueble tiene huella (ancho × prof, girada con rot) y altura. Su cara de arriba es una
 * superficie: lo que se suelta encima queda «sobre» él (padre) y su z pasa a ser la altura de esa cara.
 * Al mover un mueble se mueve lo que tiene encima (y lo que esté encima de eso).
 * No UI. Furniture has a footprint (width × depth, rotated by rot) and a height; its top face is a surface.
 *
 * dimsDe(it) → { ancho, prof, alto } si el elemento es un mueble; null si no lo es.
 */
(function (raiz) {
'use strict';
const rad = g => g * Math.PI / 180;

/** Pasa un punto de la sala a coordenadas locales del mueble (sin giro, centro en 0,0). */
function local(it, x, y) {
  const dx = x - it.x, dy = y - it.y, c = Math.cos(rad(-(it.rot || 0))), s = Math.sin(rad(-(it.rot || 0)));
  return [dx * c - dy * s, dx * s + dy * c];
}
/** ¿El punto (x, y) cae sobre la huella del mueble? */
function sobreHuella(it, d, x, y, margen = 0) {
  const [lx, ly] = local(it, x, y);
  return Math.abs(lx) <= d.ancho / 2 + margen && Math.abs(ly) <= d.prof / 2 + margen;
}
/** Altura de la cara de arriba de un mueble (su base + su alto). */
const tope = (it, d) => (+it.z || 0) + d.alto;

/** Ids de todo lo que está encima de «id», directa o indirectamente. */
function descendientes(items, id) {
  const fuera = new Set([id]), out = [];
  let hubo = true;
  while (hubo) {
    hubo = false;
    for (const it of items) if (it.padre != null && fuera.has(it.padre) && !fuera.has(it.id)) { fuera.add(it.id); out.push(it.id); hubo = true; }
  }
  return out;
}

/**
 * La superficie más alta bajo (x, y), sin contar el elemento «excluir» ni lo que tiene encima (no se puede apoyar en sí mismo).
 * Devuelve { padre, z } o null si abajo solo hay piso.
 */
function superficieBajo(items, dimsDe, x, y, excluir) {
  const prohibidos = new Set(excluir == null ? [] : [excluir, ...descendientes(items, excluir)]);
  let mejor = null;
  for (const m of items) {
    if (prohibidos.has(m.id)) continue;
    const d = dimsDe(m); if (!d || !sobreHuella(m, d, x, y)) continue;
    const z = tope(m, d);
    if (!mejor || z > mejor.z) mejor = { padre: m.id, z };
  }
  return mejor;
}

/**
 * Suelta «it» donde está: si cae sobre un mueble, queda encima (padre y z = superficie + base); si no, al piso.
 * base(it) = cuánto sube su z sobre la superficie (0 para lo que se apoya; algo más para luces con su pie chico).
 * Devuelve true si cambió algo.
 */
function soltar(items, dimsDe, it, base = () => 0, zPiso = () => 0) {
  const s = superficieBajo(items, dimsDe, it.x, it.y, it.id);
  const antes = `${it.padre}|${it.z}`;
  if (s) { it.padre = s.padre; it.z = Math.round((s.z + base(it)) * 10) / 10; }
  else if (it.padre != null) { it.padre = null; it.z = zPiso(it); }
  return `${it.padre}|${it.z}` !== antes;
}

/** Mueve un elemento y todo lo que tiene encima la misma distancia. */
function moverConCarga(items, it, dx, dy) {
  const ids = new Set([it.id, ...descendientes(items, it.id)]);
  for (const o of items) if (ids.has(o.id)) { o.x += dx; o.y += dy; }
}

/** Gira un mueble «grados» y lo que tiene encima gira con él, como en la vida real. */
function girarCarga(items, it, grados) {
  const c = Math.cos(rad(grados)), s = Math.sin(rad(grados)); for (const id of descendientes(items, it.id)) { const o = items.find(x => x.id === id); if (!o) continue; const dx = o.x - it.x, dy = o.y - it.y; o.x = it.x + dx * c - dy * s; o.y = it.y + dx * s + dy * c; o.rot = Math.round((((o.rot || 0) + grados + 540) % 360) - 180); }
}

/** Sube o baja lo que tiene encima cuando cambia la altura (o el alto) de un mueble. */
function subirCarga(items, dimsDe, it, dz) {
  for (const id of descendientes(items, it.id)) { const o = items.find(x => x.id === id); if (o) o.z = Math.max(0, (+o.z || 0) + dz); }
}

/** Esquinas de la huella girada. */
function esquinas(it, d) {
  const c = Math.cos(rad(it.rot || 0)), s = Math.sin(rad(it.rot || 0)), a = d.ancho / 2, b = d.prof / 2;
  return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => [it.x + x * c - y * s, it.y + x * s + y * c]);
}
/** ¿Se cruzan dos huellas giradas? (ejes separadores). */
function cruzan(p, q) {
  for (const poly of [p, q]) for (let i = 0; i < 4; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % 4], nx = y1 - y2, ny = x2 - x1;
    const proy = pts => pts.map(([x, y]) => x * nx + y * ny);
    const a = proy(p), b = proy(q);
    if (Math.max(...a) <= Math.min(...b) + 1e-6 || Math.max(...b) <= Math.min(...a) + 1e-6) return false;
  }
  return true;
}
/**
 * Muebles que se encuentran: huellas que se cruzan y alturas que se tocan, sin contar lo que está uno encima de otro.
 * Devuelve un Set de ids. Solo avisa; nunca impide nada.
 */
function choques(items, dimsDe) {
  const ms = items.map(it => ({ it, d: dimsDe(it) })).filter(m => m.d);
  const out = new Set();
  for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
    const A = ms[i], B = ms[j];
    if (A.it.padre === B.it.id || B.it.padre === A.it.id) continue;
    const za = +A.it.z || 0, zb = +B.it.z || 0;
    if (za + A.d.alto <= zb + .5 || zb + B.d.alto <= za + .5) continue;
    if (cruzan(esquinas(A.it, A.d), esquinas(B.it, B.d))) { out.add(A.it.id); out.add(B.it.id); }
  }
  return out;
}

raiz.LightingDiagramApilado = Object.freeze({ sobreHuella, superficieBajo, soltar, moverConCarga, girarCarga, subirCarga, descendientes, choques, tope });
})(typeof window !== 'undefined' ? window : globalThis);
