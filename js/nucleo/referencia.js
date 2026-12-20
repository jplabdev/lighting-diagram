/*!
 * lighting-diagram — núcleo: leer la luz de una foto de referencia y proponer un esquema parecido.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Sin interfaz y sin internet: recibe la luminancia de la foto (lineal, 0–1) y dónde está la cara, y estima
 *  - de dónde viene la luz principal: ajusta la cara a una esfera que refleja como mate (I ≈ a + b·nx + c·ny + d·nz)
 *    y saca el ángulo del vector (b, c, d);
 *  - el contraste entre el lado iluminado y el de sombra (pasos), que dice si hubo relleno;
 *  - qué tan dura es la luz: qué tan bruscos son los bordes de las sombras en la cara;
 *  - si el fondo está claro (luz de fondo) y si hay borde de luz en el contorno (contraluces).
 * Es una ESTIMACIÓN para empezar: el usuario la revisa antes de crear el esquema.
 * Reads the light from a reference photo (linear luminance + face position) and proposes a similar setup. An estimate.
 */
(function (raiz) {
'use strict';
const grados = r => r * 180 / Math.PI;

/** sRGB (0–255) → luminancia lineal 0–1. */
function luminancia(r, g, b) {
  const l = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  return .2126 * l(r) + .7152 * l(g) + .0722 * l(b);
}
/** De los datos RGBA de un canvas a luminancia. */
function deRgba(d, w, h) {
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = luminancia(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  return out;
}
/**
 * Qué píxeles de la cara son piel (1) y cuáles no (0): pelo, cejas, ojos, barba, lentes o fondo que se cuelan en el círculo.
 * Compara el color de cada uno con el de las mejillas y la nariz (el centro del círculo), sin contar qué tan claro es, y
 * quita lo que está a más de 3,5 pasos por debajo de ellas (pelo, pupilas). En blanco y negro solo cuenta lo segundo.
 */
function piel(d, w, h, cara) {
  const out = new Uint8Array(w * h), cx = cara.x, cy = cara.y, r = Math.max(4, cara.r), lin = i => { const v = d[i] / 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const tono = i => { const R = lin(i) + .004, G = lin(i + 1) + .004, B = lin(i + 2) + .004; return [Math.log2(R / G), Math.log2(G / B), .2126 * R + .7152 * G + .0722 * B]; };
  const lista = (R, f) => { for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(h - 1, Math.ceil(cy + R)); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(w - 1, Math.ceil(cx + R)); x++) if (Math.hypot(x - cx, y - cy) <= R) f(x, y); };
  const c = []; lista(.5 * r, (x, y) => c.push(tono((y * w + x) * 4)));
  if (!c.length) return out;
  const Y = percentil(c.map(t => t[2]), .6), claros = c.filter(t => t[2] > .5 * Y), a = percentil(claros.map(t => t[0]), .5), b = percentil(claros.map(t => t[1]), .5);
  lista(r, (x, y) => { const t = tono((y * w + x) * 4); out[y * w + x] = Math.abs(t[0] - a) < .4 && Math.abs(t[1] - b) < .55 && t[2] > .09 * Y ? 1 : 0; });
  return out;
}
function percentil(a, p) {
  if (!a.length) return 0;
  const s = Float32Array.from(a).sort(); return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))];
}
/** Resuelve un sistema 4×4 (eliminación de Gauss con pivote). */
function resolver(A, b) {
  const n = 4, M = A.map((f, i) => f.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]; }
  }
  return M.map((f, i) => f[n] / f[i]);
}

/**
 * Analiza. lum: Float32Array (w·h), cara: { x, y, r } en píxeles; mascara (opcional): la de piel().
 * Devuelve { az, el, pasos, dureza ('suave'|'media'|'dura'), indiceDureza, fondo ('claro'|'medio'|'oscuro'), fondoRel,
 *            contras: { izq, der }, clave ('alta'|'media'|'baja'), confianza (0–1) }.
 *  az: grados desde el eje de la cámara; + = luz a la derecha de la foto. el: grados sobre el horizonte.
 */
function analizar(lum, w, h, cara, mascara) {
  const cx = cara.x, cy = cara.y, r = Math.max(4, cara.r);
  const px = [];
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) {
      const nx = (x - cx) / r, ny = -(y - cy) / r, q = nx * nx + ny * ny;
      if (q < .9 * .9 && (!mascara || mascara[y * w + x])) px.push([nx, ny, Math.sqrt(1 - q), lum[y * w + x], x, y]);
    }
  }
  const vals = px.map(p => p[3]);
  const alto = percentil(vals, .95), bajo = percentil(vals, .05), med = percentil(vals, .5);
  // Ajuste de esfera con lo iluminado (lo que está en sombra propia no dice de dónde viene la luz: vale 0).
  const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], B = [0, 0, 0, 0];
  const umbral = bajo + .15 * (alto - bajo);
  let n = 0;
  for (const p of px) {
    if (p[3] <= umbral) continue;
    const f = [1, p[0], p[1], p[2]];
    for (let i = 0; i < 4; i++) { B[i] += f[i] * p[3]; for (let j = 0; j < 4; j++) A[i][j] += f[i] * f[j]; }
    n++;
  }
  const c = n >= 12 ? resolver(A, B) : null;
  let az = 0, el = 20, confianza = 0;
  if (c) {
    const [, bx, by, bz] = c, mag = Math.hypot(bx, by, bz);
    az = grados(Math.atan2(bx, bz)); el = grados(Math.atan2(by, Math.hypot(bx, bz)));
    confianza = Math.max(0, Math.min(1, mag / Math.max(1e-6, alto)));
  }
  // La cara en una rejilla fija (celdas de r/30), para que el resultado no dependa del tamaño de la foto. Solo celdas casi todas de piel.
  const K = 30, lado2 = 2 * K + 1, S = new Float64Array(lado2 * lado2), P = new Uint32Array(lado2 * lado2), T = new Uint32Array(lado2 * lado2);
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) {
    const i = Math.round((y - cy) / r * K) + K, j = Math.round((x - cx) / r * K) + K; if (i < 0 || j < 0 || i >= lado2 || j >= lado2) continue;
    const k = i * lado2 + j; T[k]++; if (!mascara || mascara[y * w + x]) { P[k]++; S[k] += lum[y * w + x]; }
  }
  const celda = (i, j) => { const k = i * lado2 + j, d = Math.hypot(i - K, j - K) / K; return d < .88 && T[k] && P[k] >= .8 * T[k] ? S[k] / P[k] : NaN; };
  // Promedio de un cuadro de (2m+1)² celdas, si al menos 70 % son piel.
  const zona = (i, j, m) => { let s = 0, n = 0; for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) { const v = i + a >= 0 && j + b >= 0 && i + a < lado2 && j + b < lado2 ? celda(i + a, j + b) : NaN; if (v === v) { s += v; n++; } } return n >= .7 * (2 * m + 1) ** 2 ? s / n : NaN; };
  // Contraste: zonas iluminadas contra zonas de sombra, en pasos. Por zonas (y no por píxel) para no contar poros, brillos ni pestañas.
  const zonas = []; for (let i = 3; i < lado2 - 3; i += 2) for (let j = 3; j < lado2 - 3; j += 2) { const v = zona(i, j, 3); if (v === v) zonas.push(v); }
  const zAlta = zonas.length >= 8 ? percentil(zonas, .9) : percentil(vals, .9), zBaja = zonas.length >= 8 ? percentil(zonas, .1) : percentil(vals, .1);
  const pasos = Math.max(0, Math.min(7, Math.log2((zAlta + .002) / (zBaja + .002))));
  // Dureza: las pendientes más fuertes entre zonas de piel (bordes de sombras proyectadas), contra el rango de la cara.
  const grads = [];
  for (let i = 4; i < lado2 - 4; i++) for (let j = 4; j < lado2 - 4; j++) {
    if (Math.hypot(i - K, j - K) > .8 * K) continue;
    const g = Math.hypot(zona(i, j + 2, 1) - zona(i, j - 2, 1), zona(i + 2, j, 1) - zona(i - 2, j, 1)) / 4; if (g === g) grads.push(g);
  }
  const rango = Math.max(1e-4, alto - bajo);
  const indiceDureza = percentil(grads, .99) * K / rango;
  // En una foto real (con máscara) ojos, nariz y boca ya dejan bordes de 5 o 6 con luz suave: se pide bastante más para decir «dura».
  const [duro, medio] = mascara ? [8, 4] : [2.6, 1.6], dureza = indiceDureza >= duro ? 'dura' : indiceDureza >= medio ? 'media' : 'suave';
  // Fondo: el borde de la foto (8 %), comparado con la cara iluminada.
  const borde = [], bw = Math.max(1, Math.round(Math.min(w, h) * .08));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < bw || y < bw || x >= w - bw || (y >= h - bw && Math.abs(x - cx) > 1.6 * r)) borde.push(lum[y * w + x]);
  const fondoRel = percentil(borde, .5) / Math.max(1e-4, percentil(vals, .9));
  const fondo = fondoRel >= .7 ? 'claro' : fondoRel >= .2 ? 'medio' : 'oscuro';
  // Contraluces: el contorno de la cara (0,88–1 r) mucho más claro que el interior de ese mismo lado (0,5–0,75 r).
  const lado = s => {
    const ext = [], int = [], fuera = [];
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) for (let x = Math.max(0, Math.floor(cx - 1.3 * r)); x <= Math.min(w - 1, Math.ceil(cx + 1.3 * r)); x++) {
      const nx = (x - cx) / r, ny = (y - cy) / r, d = Math.hypot(nx, ny);
      if (Math.sign(nx) !== s || Math.abs(nx) < .3) continue;
      if (d >= .88 && d <= 1) ext.push(lum[y * w + x]); else if (d >= .5 && d <= .75) int.push(lum[y * w + x]); else if (d >= 1.1 && d <= 1.3) fuera.push(lum[y * w + x]);
    }
    const e = percentil(ext, .75), i = percentil(int, .5);
    // Tiene que brillar más que lo que hay detrás: si no, es el fondo claro que se asoma, no un contraluz.
    return e > .3 * alto && e > 1.6 * (i + .01) && e > 1.3 * percentil(fuera, .5);
  };
  const contras = { izq: lado(-1), der: lado(1) };
  // Clave: brillo medio de toda la foto (en sRGB, como se ve).
  let suma = 0; for (let i = 0; i < lum.length; i++) suma += lum[i] <= .0031308 ? lum[i] * 12.92 : 1.055 * Math.pow(lum[i], 1 / 2.4) - .055;
  const media = suma / lum.length;
  const clave = media >= .6 ? 'alta' : media <= .28 ? 'baja' : 'media';
  return { az: Math.round(az), el: Math.round(el), pasos: Math.round(pasos * 10) / 10, dureza, indiceDureza: Math.round(indiceDureza * 100) / 100,
    fondo, fondoRel: Math.round(fondoRel * 100) / 100, contras, clave, confianza: Math.round(confianza * 100) / 100, mediana: med };
}

/** Nombre del patrón de luz en la cara según el ángulo y la altura (lo que diría un fotógrafo). */
function patron(az, el) {
  const a = Math.abs(az);
  if (a < 15 && el >= 25) return 'mariposa (de frente y desde arriba)';
  if (a < 15) return 'plana (de frente)';
  if (a < 35) return 'loop (algo de lado)';
  if (a < 60) return 'Rembrandt (a unos 45°)';
  if (a < 110) return 'dividida (de lado)';
  return 'de contra (desde atrás)';
}

/**
 * Lo que se propone armar, en palabras y en números. Se puede cambiar antes de crear el esquema.
 * { clave: { az, el, dureza }, relleno: 'ninguno'|'reflector'|'luz', rellenoPasos, fondo: bool, contras: { izq, der }, texto: [...] }
 */
function proponer(a) {
  const relleno = a.pasos >= 3 ? 'ninguno' : a.pasos >= 1.5 ? 'reflector' : 'luz';
  const az = Math.max(-170, Math.min(170, a.az)), el = Math.max(-20, Math.min(70, a.el));
  const lado = az > 8 ? 'a la derecha de la foto' : az < -8 ? 'a la izquierda de la foto' : 'de frente';
  const texto = [
    `Luz principal ${lado}, a unos ${Math.abs(az)}° de la cámara y ${el >= 0 ? el + '° arriba' : -el + '° abajo'}: patrón ${patron(az, el)}.`,
    `Luz ${a.dureza} (${{ suave: 'sombras de borde difuso: fuente grande y cerca', media: 'bordes intermedios', dura: 'sombras de borde marcado: fuente chica o lejos' }[a.dureza]}).`,
    `Contraste de ${String(a.pasos).replace('.', ',')} pasos entre luz y sombra: ${relleno === 'ninguno' ? 'sin relleno' : relleno === 'reflector' ? 'un reflector de relleno' : 'una segunda luz de relleno cerca de la cámara'}.`,
    `Fondo ${a.fondo}${a.fondo === 'claro' ? ': una luz al fondo' : ''}.`
  ];
  if (a.contras.izq || a.contras.der) texto.push(`Borde de luz en el contorno ${a.contras.izq && a.contras.der ? 'de los dos lados' : a.contras.izq ? 'a la izquierda' : 'a la derecha'}: contraluz.`);
  return { clave: { az, el, dureza: a.dureza }, relleno, rellenoPasos: Math.round(-Math.min(3, Math.max(.5, a.pasos)) * 3) / 3, fondo: a.fondo === 'claro', contras: Object.assign({}, a.contras), texto };
}

/**
 * Dónde va cada luz en la planta (cm) para una persona en (sx, sy) con la cámara hacia +y y la cara a «hCara» de altura.
 * Imagen derecha = +x de la planta (la cámara mira hacia −y). rot apunta la luz a la cara (rot = −az).
 */
function colocar(az, el, dist, sx, sy, hCara) {
  const r = az * Math.PI / 180, e = el * Math.PI / 180;
  return { x: Math.round(sx + dist * Math.sin(r)), y: Math.round(sy + dist * Math.cos(r)), z: Math.round(Math.max(20, hCara + dist * Math.tan(e))), rot: Math.round(-az), tilt: Math.round(-el) };
}

raiz.LightingDiagramReferencia = Object.freeze({ luminancia, deRgba, piel, analizar, proponer, patron, colocar });
})(typeof window !== 'undefined' ? window : globalThis);
