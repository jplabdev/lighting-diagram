/*!
 * lighting-diagram — núcleo: zonas quemadas y sin detalle, e histograma de lo que ve una cámara.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Recibe los píxeles RGBA del cuadro (en chico) y devuelve el histograma de luminancia (64 columnas, de 0 a 1), qué parte
 * del cuadro sale quemada (algún canal en 250 o más) o negra (luminancia de 4 o menos) y una máscara para pintarlas encima.
 * Takes the frame's RGBA pixels and returns a 64-bin luminance histogram, the clipped and crushed fractions and a mask.
 */
(function (raiz) {
'use strict';
const COLUMNAS = 64;
/** Con qué valor (0–255) sale en el 3D un blanco de la escena (1,0): la curva ACES lo comprime a 226. De ahí en adelante, un sensor ya lo habría quemado. */
const BLANCO_3D = 226;

/** analizar(rgba, w, h, { alto: 250, bajo: 4 }) → { hist, quemado, negro, mascara (0 bien, 1 quemado, 2 negro), media } */
function analizar(d, w, h, op = {}) {
  const alto = op.alto == null ? 250 : op.alto, bajo = op.bajo == null ? 4 : op.bajo, n = w * h;
  const hist = new Array(COLUMNAS).fill(0), mascara = new Uint8Array(n);
  let q = 0, ne = 0, suma = 0;
  for (let i = 0; i < n; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], y = .2126 * r + .7152 * g + .0722 * b;
    hist[Math.min(COLUMNAS - 1, Math.floor(y / 256 * COLUMNAS))]++; suma += y;
    if (r >= alto || g >= alto || b >= alto) { mascara[i] = 1; q++; } else if (y <= bajo) { mascara[i] = 2; ne++; }
  }
  const max = Math.max(1, ...hist);
  return { hist: hist.map(v => v / max), quemado: n ? q / n : 0, negro: n ? ne / n : 0, mascara, media: n ? suma / n / 255 : 0 };
}

/** «Quemado: 3 % · Negro: menos de 1 %» */
function texto(a) {
  const p = f => (f <= 0 ? '0 %' : f < .01 ? 'menos de 1 %' : Math.round(f * 100) + ' %');
  return `Quemado: ${p(a.quemado)} · Sin detalle en sombras: ${p(a.negro)}`;
}

raiz.LightingDiagramZonas = Object.freeze({ COLUMNAS, BLANCO_3D, analizar, texto });
})(typeof window !== 'undefined' ? window : globalThis);
