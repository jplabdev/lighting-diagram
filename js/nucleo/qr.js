/*!
 * lighting-diagram — núcleo: código QR (modo byte, versiones 1–40, corrección L o M). Sin dependencias.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Sigue la norma ISO/IEC 18004 como la explica el generador de Project Nayuki (MIT): datos en bytes, Reed-Solomon sobre GF(256),
 * bloques intercalados, patrones fijos, la máscara con menos penalización y los bits de formato y versión.
 * QR Code encoder (byte mode, versions 1–40, ECC L or M), after ISO/IEC 18004 as described by Project Nayuki's generator.
 *
 * qr(bytes | texto, { nivel: 'M' | 'L' }) → { version, tamano, modulos: [[bool]] } o null si no cabe ni en la versión 40.
 */
(function (raiz) {
'use strict';

// Por versión (índice 1–40): códigos de corrección por bloque y número de bloques, para L y M.
const ECC_POR_BLOQUE = {
  L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28]
};
const BLOQUES = {
  L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49]
};
const BITS_FORMATO = { L: 1, M: 0 };

/** Módulos para datos (sin patrones fijos) de una versión. */
function modulosDatos(v) {
  let r = (16 * v + 128) * v + 64;
  if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
  return r;
}
/** Bytes de datos (sin corrección) que caben. */
const capacidad = (v, nivel) => Math.floor(modulosDatos(v) / 8) - ECC_POR_BLOQUE[nivel][v] * BLOQUES[nivel][v];
/** Bytes de mensaje en modo byte (descontando modo y longitud). */
const capacidadBytes = (v, nivel) => Math.floor((capacidad(v, nivel) * 8 - 4 - (v < 10 ? 8 : 16)) / 8);

// Reed-Solomon sobre GF(2^8) con el polinomio 0x11D.
function multiplicar(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
  return z & 0xFF;
}
function divisor(grado) {
  const r = new Array(grado).fill(0); r[grado - 1] = 1;
  let alfa = 1;
  for (let i = 0; i < grado; i++) {
    for (let j = 0; j < r.length; j++) { r[j] = multiplicar(r[j], alfa); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
    alfa = multiplicar(alfa, 0x02);
  }
  return r;
}
function residuo(datos, div) {
  const r = div.map(() => 0);
  for (const b of datos) {
    const f = b ^ r.shift(); r.push(0);
    div.forEach((c, i) => { r[i] ^= multiplicar(c, f); });
  }
  return r;
}

function posicionesAlineacion(v) {
  if (v === 1) return [];
  const n = Math.floor(v / 7) + 2, paso = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6];
  for (let p = v * 4 + 10; r.length < n; p -= paso) r.splice(1, 0, p);
  return r;
}
const bit = (x, i) => ((x >>> i) & 1) !== 0;

/** Codifica. datos: Uint8Array o texto (se pasa a UTF-8). */
function qr(datos, opciones = {}) {
  const bytes = typeof datos === 'string' ? new TextEncoder().encode(datos) : Uint8Array.from(datos);
  const nivel = opciones.nivel === 'L' ? 'L' : 'M';
  let v = 1;
  while (v <= 40 && capacidadBytes(v, nivel) < bytes.length) v++;
  if (v > 40) return null;
  const n = v * 4 + 17;
  // Bits: modo byte (0100), longitud, datos, fin y relleno.
  const bits = [];
  const poner = (val, largo) => { for (let i = largo - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  poner(4, 4); poner(bytes.length, v < 10 ? 8 : 16); for (const b of bytes) poner(b, 8);
  const cap = capacidad(v, nivel) * 8;
  poner(0, Math.min(4, cap - bits.length));
  poner(0, (8 - bits.length % 8) % 8);
  for (let rel = 0xEC; bits.length < cap; rel ^= 0xEC ^ 0x11) poner(rel, 8);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  // Bloques con su corrección, intercalados.
  const nb = BLOQUES[nivel][v], ecc = ECC_POR_BLOQUE[nivel][v], total = Math.floor(modulosDatos(v) / 8);
  const cortos = nb - total % nb, largoCorto = Math.floor(total / nb), div = divisor(ecc), bloques = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const d = cw.slice(k, k + largoCorto - ecc + (i < cortos ? 0 : 1)); k += d.length;
    const e = residuo(d, div); if (i < cortos) d.push(0);
    bloques.push(d.concat(e));
  }
  const final = [];
  for (let i = 0; i < bloques[0].length; i++) bloques.forEach((b, j) => { if (i !== largoCorto - ecc || j >= cortos) final.push(b[i]); });

  // Matriz y patrones fijos.
  const m = Array.from({ length: n }, () => new Array(n).fill(false)), fijo = Array.from({ length: n }, () => new Array(n).fill(false));
  const fijar = (x, y, osc) => { m[y][x] = osc; fijo[y][x] = true; };
  for (let i = 0; i < n; i++) { fijar(6, i, i % 2 === 0); fijar(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
      if (x >= 0 && x < n && y >= 0 && y < n) fijar(x, y, d !== 2 && d !== 4);
    }
  }
  const al = posicionesAlineacion(v);
  al.forEach((ax, i) => al.forEach((ay, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fijar(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const formato = mascara => {
    const d = (BITS_FORMATO[nivel] << 3) | mascara; let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412;
    for (let i = 0; i <= 5; i++) fijar(8, i, bit(b, i));
    fijar(8, 7, bit(b, 6)); fijar(8, 8, bit(b, 7)); fijar(7, 8, bit(b, 8));
    for (let i = 9; i < 15; i++) fijar(14 - i, 8, bit(b, i));
    for (let i = 0; i < 8; i++) fijar(n - 1 - i, 8, bit(b, i));
    for (let i = 8; i < 15; i++) fijar(8, n - 15 + i, bit(b, i));
    fijar(8, n - 8, true);
  };
  formato(0); // reserva las casillas; se reescriben con la máscara elegida
  if (v >= 7) {
    let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
    const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = Math.floor(i / 3); fijar(a, c, bit(b, i)); fijar(c, a, bit(b, i)); }
  }
  // Datos en zigzag de dos columnas, de abajo hacia arriba y de vuelta.
  let i = 0;
  for (let der = n - 1; der >= 1; der -= 2) {
    if (der === 6) der = 5;
    for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
      const x = der - j, arriba = ((der + 1) & 2) === 0, y = arriba ? n - 1 - vert : vert;
      if (!fijo[y][x] && i < final.length * 8) { m[y][x] = bit(final[i >>> 3], 7 - (i & 7)); i++; }
    }
  }
  const MASCARAS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];
  const aplicar = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fijo[y][x] && MASCARAS[k](x, y)) m[y][x] = !m[y][x]; };
  let mejor = 0, menor = Infinity;
  if (Number.isInteger(opciones.mascara) && opciones.mascara >= 0 && opciones.mascara < 8) { mejor = opciones.mascara; menor = -1; }
  for (let k = 0; k < 8 && menor >= 0; k++) {
    aplicar(k); formato(k);
    const p = penalizacion(m); if (p < menor) { menor = p; mejor = k; }
    aplicar(k); // la máscara se deshace aplicándola otra vez
  }
  aplicar(mejor); formato(mejor);
  return { version: v, nivel, tamano: n, mascara: mejor, modulos: m };
}

/** Penalización de la norma: rachas, bloques 2×2, falsos patrones de esquina y equilibrio de oscuros. */
function penalizacion(m) {
  const n = m.length; let p = 0, oscuros = 0;
  const lineas = [];
  for (let y = 0; y < n; y++) { lineas.push(m[y]); lineas.push(m.map(f => f[y])); }
  const patA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], patB = patA.slice().reverse();
  for (const l of lineas) {
    let racha = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && l[i] === l[i - 1]) racha++;
      else { if (racha >= 5) p += 3 + racha - 5; racha = 1; }
    }
    for (let i = 0; i + 11 <= n; i++) {
      let a = true, b = true;
      for (let k = 0; k < 11; k++) { const v = l[i + k] ? 1 : 0; if (v !== patA[k]) a = false; if (v !== patB[k]) b = false; }
      if (a) p += 40; if (b) p += 40;
    }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (m[y][x]) oscuros++;
    if (x < n - 1 && y < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
  }
  const total = n * n;
  p += (Math.ceil(Math.abs(oscuros * 20 - total * 10) / total) - 1) * 10;
  return p;
}

raiz.LightingDiagramQr = Object.freeze({ qr, capacidadBytes, posicionesAlineacion });
})(typeof window !== 'undefined' ? window : globalThis);
