/*!
 * lighting-diagram — núcleo: el sol según lugar, fecha y hora, y lo que entra por cada ventana.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Posición del sol con las fórmulas astronómicas simplificadas que usa SunCalc (V. Agafonkin, BSD), que vienen de
 * «Astronomy Answers» (aa.quae.nl): error de una fracción de grado, de sobra para planear una sesión.
 * Luz: directa del sol ≈ 100 000 lx · e^(−0,2/sen h) (masa de aire simplificada) × 0,8 del vidrio; cielo, según la altura.
 * Sun position with the simplified formulas SunCalc uses (aa.quae.nl): a fraction of a degree, enough to plan a shoot.
 *
 * Planta: x a la derecha, y hacia abajo, z arriba; «norte» = hacia dónde queda el norte, en grados desde arriba de la planta
 * en el sentido del reloj (0 = el norte arriba).
 */
(function (raiz) {
'use strict';
const rad = Math.PI / 180, DIA_MS = 864e5, J1970 = 2440588, J2000 = 2451545, E = rad * 23.4397;

const dias = fecha => fecha.valueOf() / DIA_MS - .5 + J1970 - J2000;
function coordenadas(d) {
  const M = rad * (357.5291 + .98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + Math.PI;
  return { dec: Math.asin(Math.sin(E) * Math.sin(L)), ra: Math.atan2(Math.sin(L) * Math.cos(E), Math.cos(L)) };
}

/**
 * Posición del sol: { azimut (grados desde el norte, en el sentido del reloj), altura (grados sobre el horizonte) }.
 * fecha: Date (instante); lat, lon en grados (oeste negativo).
 */
function posicion(fecha, lat, lon) {
  const d = dias(fecha), c = coordenadas(d), phi = rad * lat;
  const H = rad * (280.16 + 360.9856235 * d) + rad * lon - c.ra;
  const altura = Math.asin(Math.sin(phi) * Math.sin(c.dec) + Math.cos(phi) * Math.cos(c.dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(c.dec) * Math.cos(phi)); // desde el sur
  return { azimut: ((az / rad + 180) % 360 + 360) % 360, altura: altura / rad };
}

/** Instante de una fecha y hora locales con su diferencia con UTC en horas («2026-12-19», «17:30», −6). */
function instante(fechaTxt, horaTxt, utc) {
  const f = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fechaTxt || '')), h = /^(\d{1,2}):(\d{2})$/.exec(String(horaTxt || ''));
  if (!f || !h) return null;
  return new Date(Date.UTC(+f[1], +f[2] - 1, +f[3], +h[1], +h[2]) - (+utc || 0) * 3600e3);
}

/**
 * Salida y puesta del sol de ese día (hora local), cuando el centro del sol pasa por −0,833° (refracción y radio).
 * Devuelve { salida, puesta, doradaManana, doradaTarde } como «HH:MM» o null (sol de medianoche o noche polar).
 * La «hora dorada» es cuando el sol está entre −4° y 6°.
 */
function dia(fechaTxt, lat, lon, utc) {
  const ini = instante(fechaTxt, '00:00', utc); if (!ini) return null;
  const alt = m => posicion(new Date(ini.valueOf() + m * 60e3), lat, lon).altura;
  const texto = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
  const cruce = (umbral, subiendo) => {
    let a = alt(0);
    for (let m = 1; m <= 1440; m++) { const b = alt(m); if (subiendo ? a < umbral && b >= umbral : a >= umbral && b < umbral) return m; a = b; }
    return null;
  };
  const s = cruce(-.833, true), p = cruce(-.833, false), d1 = cruce(6, true), d2 = cruce(6, false);
  return { salida: s == null ? null : texto(s), puesta: p == null ? null : texto(p), doradaManana: d1 == null ? null : texto(d1), doradaTarde: d2 == null ? null : texto(d2) };
}

/** Dirección en que viajan los rayos del sol, en la planta (x, y, z), unitario. Del sol hacia el piso. */
function rayos(pos, norte = 0) {
  const t = (pos.azimut + norte) * rad, e = pos.altura * rad;
  return { x: -Math.sin(t) * Math.cos(e), y: Math.cos(t) * Math.cos(e), z: -Math.sin(e) };
}
/** Hacia dónde mira una ventana (hacia adentro del cuarto) según su giro en la planta, como el frente de las luces. */
const frenteVentana = rot => ({ x: Math.sin((rot || 0) * rad), y: -Math.cos((rot || 0) * rad) });

/** ¿Entra sol directo por esta ventana? El sol tiene que estar arriba y los rayos ir hacia adentro. */
function entra(ventana, r) {
  const f = frenteVentana(ventana.rot);
  return r.z < -.01 && f.x * r.x + f.y * r.y > .02;
}

/** Esquinas de la ventana (ancho en cm, alto de 130 cm centrado en z). */
function esquinas(v) {
  const f = frenteVentana(v.rot), lado = { x: -f.y, y: f.x }, a = (v.ancho || 140) / 2, z0 = Math.max(0, (v.z || 150) - 65), z1 = (v.z || 150) + 65;
  return [[-a, z0], [a, z0], [a, z1], [-a, z1]].map(([u, z]) => ({ x: v.x + lado.x * u, y: v.y + lado.y * u, z }));
}
/** Mancha de sol en el piso: las esquinas de la ventana llevadas por los rayos hasta z = 0. null si no entra. */
function parche(v, r) {
  if (!entra(v, r)) return null;
  return esquinas(v).map(p => { const t = p.z / -r.z; return { x: p.x + r.x * t, y: p.y + r.y * t }; });
}
/** ¿El punto p (x, y, z) queda en el haz de sol que entra por la ventana? */
function enHaz(p, v, r) {
  if (!entra(v, r)) return false;
  const f = frenteVentana(v.rot), lado = { x: -f.y, y: f.x };
  // Se lleva p hacia atrás por los rayos hasta el plano de la ventana y se mira si cae dentro del vidrio.
  const den = f.x * r.x + f.y * r.y, t = ((p.x - v.x) * f.x + (p.y - v.y) * f.y) / den;
  if (t <= 0) return false; // el punto está del lado de afuera
  const q = { x: p.x - r.x * t, y: p.y - r.y * t, z: p.z - r.z * t };
  const u = (q.x - v.x) * lado.x + (q.y - v.y) * lado.y;
  return Math.abs(u) <= (v.ancho || 140) / 2 && q.z >= Math.max(0, (v.z || 150) - 65) && q.z <= (v.z || 150) + 65;
}

/** Luz directa del sol que pasa el vidrio, en lux, perpendicular a los rayos. */
const luxDirecto = altura => (altura <= 0 ? 0 : 100000 * Math.exp(-.2 / Math.max(.05, Math.sin(altura * rad))) * .8);
/** Qué tanto aporta el cielo por la ventana, relativo a un día nublado parejo (1). De noche casi nada. */
const cielo = altura => (altura <= -6 ? .02 : altura <= 0 ? .02 + .13 * (altura + 6) / 6 : .15 + .85 * Math.sin(Math.min(90, altura) * rad) + .1);
/** Temperatura de color aproximada: dorada con el sol bajo, de día ~5500 K; el cielo (sombra) más azul. */
const kelvinSol = altura => Math.round(altura <= 0 ? 2500 : altura < 15 ? 2500 + altura / 15 * 2500 : Math.min(5800, 5000 + (altura - 15) * 20));
const kelvinCielo = altura => (altura <= 0 ? 9000 : 7000);

/** Hacia dónde queda el sol en palabras: «el suroeste». */
function rumbo(az) {
  const R = ['el norte', 'el noreste', 'el este', 'el sureste', 'el sur', 'el suroeste', 'el oeste', 'el noroeste'];
  return R[Math.round(((az % 360) + 360) % 360 / 45) % 8];
}

raiz.LightingDiagramSol = Object.freeze({ posicion, instante, dia, rayos, frenteVentana, entra, esquinas, parche, enHaz, luxDirecto, cielo, kelvinSol, kelvinCielo, rumbo });
})(typeof window !== 'undefined' ? window : globalThis);
