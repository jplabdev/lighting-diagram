/*!
 * lighting-diagram — núcleo: datos EXIF de una foto JPEG (cámara, lente, focal, f/, obturador, ISO, flash y fecha).
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Lee el bloque APP1 «Exif» (TIFF, Intel o Motorola) sin dependencias y solo las etiquetas que sirven para el esquema.
 * Todo se lee con límites: una foto rota o hecha a propósito no puede hacer que se lea fuera del archivo.
 * Reads the APP1 Exif block (TIFF, either byte order) without dependencies; bounded reads only.
 */
(function (raiz) {
'use strict';
const ETIQ = { 0x010F: 'marca', 0x0110: 'modelo', 0x829A: 'exposicion', 0x829D: 'f', 0x8827: 'iso', 0x9003: 'fecha', 0x9209: 'flash',
  0x920A: 'focal', 0xA405: 'focal35', 0xA434: 'lente', 0xA433: 'marcaLente', 0x8769: 'subIfd' };
const TAM = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

/** Busca el bloque Exif en un JPEG y devuelve sus datos (o null si no hay). bytes: Uint8Array. */
function leer(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return null;
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xFF) {
    const m = b[i + 1], largo = (b[i + 2] << 8) | b[i + 3];
    if (m === 0xDA || m === 0xD9 || largo < 2) break; // empieza la imagen: ya no hay más bloques
    if (m === 0xE1 && largo >= 8 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) {
      return tiff(b.subarray(i + 10, Math.min(b.length, i + 2 + largo)));
    }
    i += 2 + largo;
  }
  return null;
}

function tiff(t) {
  if (t.length < 8) return null;
  const le = t[0] === 0x49 && t[1] === 0x49; if (!le && !(t[0] === 0x4D && t[1] === 0x4D)) return null;
  const u16 = o => (o + 2 <= t.length ? (le ? t[o] | (t[o + 1] << 8) : (t[o] << 8) | t[o + 1]) : 0);
  const u32 = o => (o + 4 <= t.length ? (le ? (t[o] | (t[o + 1] << 8) | (t[o + 2] << 16) | (t[o + 3] << 24)) >>> 0 : ((t[o] << 24) | (t[o + 1] << 16) | (t[o + 2] << 8) | t[o + 3]) >>> 0) : 0);
  const crudo = {}, vistos = new Set();
  const ifd = o => {
    if (!o || o + 2 > t.length || vistos.has(o)) return; vistos.add(o);
    const n = Math.min(u16(o), 400);
    for (let k = 0; k < n; k++) {
      const e = o + 2 + k * 12; if (e + 12 > t.length) break;
      const tag = u16(e), tipo = u16(e + 2), cuenta = u32(e + 4), nombre = ETIQ[tag];
      if (!nombre || !TAM[tipo]) continue;
      const bytesV = TAM[tipo] * cuenta, pos = bytesV <= 4 ? e + 8 : u32(e + 8);
      if (pos + bytesV > t.length || cuenta === 0) continue;
      let v;
      if (tipo === 2) { let s = ''; for (let j = 0; j < Math.min(cuenta, 120); j++) { const c = t[pos + j]; if (!c) break; s += String.fromCharCode(c); } v = s.trim(); }
      else if (tipo === 5 || tipo === 10) { const a = u32(pos), d = u32(pos + 4); v = d ? (tipo === 10 ? (a | 0) / (d | 0) : a / d) : null; }
      else if (tipo === 3) v = u16(pos); else if (tipo === 4 || tipo === 9) v = u32(pos); else v = t[pos];
      crudo[nombre] = v;
    }
    return u32(o + 2 + n * 12); // siguiente IFD
  };
  ifd(u32(4));
  if (crudo.subIfd) ifd(crudo.subIfd);
  const num = (v, a, b) => (typeof v === 'number' && isFinite(v) && v >= a && v <= b ? v : null);
  const out = {
    marca: typeof crudo.marca === 'string' ? crudo.marca : null, modelo: typeof crudo.modelo === 'string' ? crudo.modelo : null,
    lente: typeof crudo.lente === 'string' && crudo.lente ? crudo.lente : null,
    focal: num(crudo.focal, 1, 3000), focal35: num(crudo.focal35, 1, 5000), f: num(crudo.f, .5, 128),
    exposicion: num(crudo.exposicion, 1 / 64000, 3600), iso: num(crudo.iso, 25, 409600),
    flash: typeof crudo.flash === 'number' ? (crudo.flash & 1) === 1 : null,
    fecha: typeof crudo.fecha === 'string' && /^\d{4}:\d{2}:\d{2} \d{2}:\d{2}/.test(crudo.fecha) ? crudo.fecha.replace(/^(\d{4}):(\d{2}):(\d{2}) /, '$1-$2-$3 ').slice(0, 16) : null
  };
  return Object.values(out).some(v => v != null) ? out : null;
}

/** «1/125 s», «2 s». */
function textoExposicion(s) {
  if (!(s > 0)) return '';
  return s >= .3 ? `${String(Math.round(s * 10) / 10).replace('.', ',')} s` : `1/${Math.round(1 / s)} s`;
}

/** Clave de modelo para comparar nombres de cámara del EXIF con los del catálogo: «ILCE-7M4» y «Sony A7 IV» → «a7iv». */
function claveModelo(s) {
  let k = String(s || '').toLowerCase();
  k = k.replace(/\bilce-?/g, 'a').replace(/\bilme-?/g, '').replace(/mark\s*/g, '');
  k = k.replace(/(\d)\s*m([2-5])\b/g, (x, a, n) => a + ['', '', 'ii', 'iii', 'iv', 'v'][n]).replace(/_([2-3])\b/g, (x, n) => ['', '', 'ii', 'iii'][n]);
  k = k.replace(/\b(sony|canon|eos|nikon|corporation|fujifilm|panasonic|lumix|olympus|om digital solutions|imaging|corp)\b/g, '');
  return k.replace(/[^a-z0-9]/g, '');
}
/** Rango focal de un texto de lente: «E 28-200mm F2.8-5.6» → [28, 200]; «50mm F1.8» → [50, 50]. */
function rangoFocal(s) {
  const m = /(\d{1,4}(?:[.,]\d)?)\s*(?:-\s*(\d{1,4}(?:[.,]\d)?))?\s*mm/i.exec(String(s || ''));
  if (!m) return null;
  const a = parseFloat(m[1].replace(',', '.')), b = m[2] ? parseFloat(m[2].replace(',', '.')) : a;
  return [a, b];
}

raiz.LightingDiagramExif = Object.freeze({ leer, textoExposicion, claveModelo, rangoFocal });
})(typeof window !== 'undefined' ? window : globalThis);
