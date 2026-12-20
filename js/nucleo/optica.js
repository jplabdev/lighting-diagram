/*!
 * lighting-diagram — núcleo: óptica de la cámara (campo de visión y profundidad de campo).
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Sin interfaz. Sensor en formato 3:2 (ancho en mm). Círculo de confusión: 0,03 mm en full frame,
 * proporcional al tamaño del sensor. Fórmulas de profundidad de campo de lente delgada (aproximadas).
 * No UI. 3:2 sensor (width in mm). Circle of confusion 0.03 mm on full frame, scaled by sensor size.
 */
(function (raiz) {
'use strict';
const APERTURAS = [1, 1.2, 1.4, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22];
const grados = r => r * 180 / Math.PI;

/** Ángulos de visión (grados): horizontal, vertical y diagonal, para un sensor 3:2 de ancho «sensor» mm. */
function angulos(sensor, focal) {
  const w = sensor, h = sensor * 2 / 3, d = Math.hypot(w, h);
  const a = x => grados(2 * Math.atan(x / (2 * focal)));
  return { h: a(w), v: a(h), d: a(d) };
}
/** Círculo de confusión (mm) según el sensor. */
const coc = sensor => .03 * sensor / 36;

/**
 * Profundidad de campo enfocando a «distancia» (cm). Devuelve cm: { cerca, lejos (Infinity si llega al infinito), total, hiper }.
 */
function pdc(sensor, focal, N, distancia) {
  const f = focal, c = coc(sensor), s = Math.max(distancia * 10, f * 1.01); // mm
  const H = f * f / (N * c) + f;
  const cerca = s * (H - f) / (H + s - 2 * f);
  const lejos = s >= H ? Infinity : s * (H - f) / (H - s);
  return { cerca: cerca / 10, lejos: lejos / 10, total: (lejos - cerca) / 10, hiper: H / 10 };
}

/** Diferencia de exposición en pasos entre la apertura de la cámara y la que pide el fotómetro (+ = más clara). */
const pasosExposicion = (Ncamara, Nmedido) => 2 * Math.log2(Nmedido / Ncamara);

/** Tamaño del recuadro de un formato dentro del lienzo (encaja la proporción). */
function recuadro(anchoLienzo, altoLienzo, proporcion) {
  const w = Math.min(anchoLienzo, altoLienzo * proporcion), h = w / proporcion;
  return { x: (anchoLienzo - w) / 2, y: (altoLienzo - h) / 2, w, h };
}

/** Número de una cámara (CAM 1, 2…): por orden de alta (id). El orden de la lista cambia al elegir algo, para dibujarlo encima. */
const numeroCamara = (items, id) => items.filter(i => i.type === 'camera' && i.id <= id).length;

raiz.LightingDiagramOptica = Object.freeze({ APERTURAS, numeroCamara, angulos, coc, pdc, pasosExposicion, recuadro });
})(typeof window !== 'undefined' ? window : globalThis);
