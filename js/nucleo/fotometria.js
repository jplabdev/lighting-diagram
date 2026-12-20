/*!
 * lighting-diagram — núcleo: fotometría aproximada (lectura f/, proporciones, color de la luz).
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Sin interfaz. Es una ESTIMACIÓN para planear, no reemplaza al fotómetro: los fabricantes publican
 * números distintos y cada modificador real pierde más o menos luz.
 * An ESTIMATE for planning, not a light meter replacement.
 *
 * Modelo:
 *  - Flash/estrobo: número guía GN (m, ISO 100) con reflector estándar de 55°. Si el equipo tiene ficha del fabricante
 *    (equipo/fichas.js) se usa ese GN (ver gnDeFicha); si no, GN ≈ 3,6 · √Ws (coincide con el AD400Pro, AD600Pro y AD1200Pro de Godox).
 *    f/ a distancia d (m): N = GN · √(fracción) · √(ISO/100) / d.
 *  - LED: lux a 1 m ≈ W · rendimiento (COB 110, panel 60, tubo 25 lux/W) con su haz típico.
 *    f/ para el obturador t: N = √(E · t · ISO / 250)   (constante de fotómetro incidente C = 250).
 *  - Haz: lo que concentra un modificador o un grid sube la intensidad en el eje (ángulo sólido)
 *    y fuera del eje cae a la mitad en el borde del haz: 2^−(φ/medioÁngulo)².
 *  - Cada modificador pierde luz (eficiencia). Varias luces suman energía: N_total = √(Σ N²).
 *  - Reflector/difusor de tela: rebota ~70 % de lo que recibe como fuente difusa (Lambert).
 */
(function (raiz) {
'use strict';
const rad = g => g * Math.PI / 180;
const C_INCIDENTE = 250;
const GN_POR_RAIZ_WS = 3.6;
const LUX_POR_W = { cob: 110, panel: 60, tube: 25, strobe: 110, flash: 110 };
/**
 * Cuánta luz deja pasar cada modificador respecto al reflector estándar (1 = nada se pierde; 0,5 = un paso menos).
 * Fuentes (revisadas el 19-dic-2026; son valores típicos, cada modelo real cambia):
 *  softbox/strip −1,5 pasos: Profoto RFi doble difusión, de −0,9 (octa 4') a −2 (rectangular) contra el Zoom Reflector;
 *    broncolor 60×100 −2 contra su reflector L40. octa −1: Profoto RFi Octa 4' (−0,9).
 *  parabólico −1: broncolor Para 88 (−0,95 contra P70). beauty dish −1: Profoto Softlight blanco (−0,95; el plateado gana 1 paso).
 *  paraguas −1: «todos los paraguas Profoto ≈ f/32» como sus softboxes; el plateado da 1 paso más que el blanco
 *    (provideocoalition) y el traslúcido 0,7–1 paso menos que el mismo reflejado (scantips): van por modelo con «perdida».
 *  grid −0,5: Elinchrom, medido (30° −½, 12° −0,8). Fresnel −1: catálogo Profoto 2009 (FresnelSpot).
 *  linterna, snoot y proyector: sin dato publicado; se dejan en −1,7, −1 y −1,7 como estimación.
 */
const EFICIENCIA = { softbox: .35, octa: .5, strip: .35, parabolico: .5, dish: .5, paraguas: .5, linterna: .3,
  snoot: .5, grid: .7, reflector: 1, fresnel: .5, proyector: .3, tarjeta: .15, ventana: 1 };
/** Pasos que pierde → fracción de luz. / Stops lost → light fraction. */
const deperdida = pasos => Math.pow(2, -pasos);
/** Del número guía máximo de un flash de zapata (a su zoom más largo) al de 35 mm: promedio de las tablas de Nikon SB-5000
 * (34,5/55), Sony HVL-F60RM2 (30/60), HVL-F46RM (26/46) y Nissin MG10 (47/80) = 0,57. Se marca como estimado. */
const RAZON_35 = .57;
/**
 * El GN que usa el fotómetro, sacado de la ficha del fabricante: { gn, estimado, texto } o null si la ficha no trae GN.
 * Flash de zapata: el GN a 35 mm (o el máximo × 0,57 si el fabricante no da la tabla). Estrobo: el GN con su reflector.
 */
function gnDeFicha(f) {
  if (!f || typeof f !== 'object') return null;
  const ok = v => typeof v === 'number' && isFinite(v) && v > 0 && v < 300;
  if (ok(f.gn35)) return { gn: f.gn35, estimado: false, texto: `GN ${String(f.gn35).replace('.', ',')} a 35 mm` };
  if (ok(f.gn) && ok(f.zoom)) { const g = Math.round(f.gn * RAZON_35 * 10) / 10; return { gn: g, estimado: true, texto: `GN ≈ ${String(g).replace('.', ',')} a 35 mm (estimado)` }; }
  if (ok(f.gn)) return { gn: f.gn, estimado: false, texto: `GN ${String(f.gn).replace('.', ',')}${f.ref ? ' con ' + f.ref : ''}` };
  return null;
}
const PASOS = [1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22, 25, 29, 32, 36, 40, 45, 51, 57, 64];

/** Lo que el ángulo del haz concentra la luz respecto al reflector estándar de 55° (limitado 0,3–6). */
function concentracion(ang) {
  if (!ang || ang >= 300) return .3;
  const solido = a => 1 - Math.cos(rad(Math.min(a, 300) / 2));
  return Math.min(6, Math.max(.3, solido(55) / solido(ang)));
}
/** Caída fuera del eje: la mitad (−1 paso) en el borde del haz. */
function fueraDeEje(phiGrados, ang) {
  if (!ang || ang >= 300) return 1;
  const r = phiGrados / (ang / 2);
  return Math.pow(2, -r * r);
}
const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** Frente de una luz en 3D a partir de su giro en planta y su inclinación (como la vista 3D). */
function frente(rot, tilt) {
  const r = rad(rot || 0), t = rad(tilt || 0);
  return { x: Math.sin(r) * Math.cos(t), y: -Math.cos(r) * Math.cos(t), z: Math.sin(t) };
}
function anguloEntre(u, v) {
  const n = Math.hypot(u.x, u.y, u.z) * Math.hypot(v.x, v.y, v.z) || 1;
  return Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y + u.z * v.z) / n))) * 180 / Math.PI;
}

/**
 * «Energía» de una luz en un punto, en unidades de N² (f/ al cuadrado) para los ajustes dados.
 * luz: { x, y, z (cm), rot, tilt, clase: 'flash'|'cont', potencia (Ws o W), gn (opcional, de la ficha), tipo (cob/panel/tube…),
 *        pasos (0 = toda la potencia, −1 = mitad…), ang (haz), efic (0–1), omni }
 * ajustes: { iso, obturador (1/x) }
 */
function energia(luz, p, ajustes) {
  const d = Math.max(.05, dist3(luz, p) / 100); // metros
  const fr = Math.pow(2, luz.pasos || 0) * (luz.efic == null ? 1 : luz.efic) * concentracion(luz.ang);
  const v = { x: p.x - luz.x, y: p.y - luz.y, z: p.z - luz.z };
  const eje = luz.omni ? 1 : fueraDeEje(anguloEntre(frente(luz.rot, luz.tilt), v), luz.ang);
  const iso = (ajustes && ajustes.iso) || 100;
  if (luz.clase === 'flash') {
    const gn = luz.gn > 0 ? luz.gn : GN_POR_RAIZ_WS * Math.sqrt(Math.max(1, luz.potencia || 60));
    return (gn * gn * fr * eje * iso / 100) / (d * d);
  }
  const t = 1 / ((ajustes && ajustes.obturador) || 125);
  const lux = (luz.potencia || 50) * (LUX_POR_W[luz.tipo] || 80) * fr * eje / (d * d);
  return lux * t * iso / C_INCIDENTE;
}

/** Lux aproximados de una luz continua en un punto (para mostrar). */
function lux(luz, p) { return energia(luz, p, { iso: C_INCIDENTE, obturador: 1 }); }

/** Respuesta del domo del fotómetro apuntando a la cámara: (1 + cos θ) / 2. */
function domo(p, desde, camara) {
  if (!camara) return 1;
  const a = { x: desde.x - p.x, y: desde.y - p.y, z: desde.z - p.z }, b = { x: camara.x - p.x, y: camara.y - p.y, z: camara.z - p.z };
  return (1 + Math.cos(rad(anguloEntre(a, b)))) / 2;
}

/**
 * Lectura en el punto p (cara del modelo). luces: lista como en energia(); rebotes: [{x,y,z,rot,radio (cm),albedo,id}];
 * extra: rebotes de flash ya calculados [{ id, e, x, y, z }].
 * Devuelve { total: N, porLuz: [{ id, N, ev }], rebotes: [...], clave, relleno, proporcion, pasos }.
 */
function lectura(luces, p, ajustes, camara, rebotes = [], extra = []) {
  // vis (0 a 1): qué parte de la cara de la luz se ve desde el punto, cuando algo la tapa (js/nucleo/fisica.js).
  const porLuz = luces.map(l => { const libre = energia(l, p, ajustes), v = l.vis == null ? 1 : l.vis; return { id: l.id, e: libre * v * domo(p, l, camara), dir: libre * v, libre, vis: v }; });
  const reb = [];
  for (const r of rebotes) {
    // Lo que recibe el reflector (de frente) y lo que devuelve como fuente difusa hacia p.
    const recibe = luces.reduce((s, l) => s + energia(l, r, ajustes), 0);
    const d = Math.max(.1, dist3(r, p) / 100), area = Math.PI * Math.pow((r.radio || 40) / 100, 2);
    const n = frente(r.rot, 0), hacia = { x: p.x - r.x, y: p.y - r.y, z: p.z - r.z };
    const cos = Math.max(0, Math.cos(rad(Math.min(anguloEntre(n, hacia), anguloEntre({ x: -n.x, y: -n.y, z: 0 }, hacia)))));
    const e = recibe * (r.albedo || .7) * area * cos / (Math.PI * d * d);
    if (e > 0) reb.push({ id: r.id, e: e * domo(p, r, camara), dir: e });
  }
  // Rebotes ya calculados (flash apuntado al techo o a una pared, ver js/nucleo/rebote.js): { id, e (N²), x, y, z de la mancha }.
  for (const x of extra) if (x && x.e > 0) reb.push({ id: x.id, e: x.e * domo(p, x, camara), dir: x.e });
  const todos = porLuz.concat(reb);
  const suma = todos.reduce((s, x) => s + x.e, 0);
  const orden = todos.filter(x => x.e > 0).sort((a, b) => b.e - a.e);
  const clave = orden[0] || null, relleno = orden[1] || null;
  const N = x => Math.sqrt(Math.max(0, x));
  return {
    total: N(suma),
    porLuz: porLuz.map(x => ({ id: x.id, N: N(x.dir), libre: N(x.libre), vis: x.vis })),
    rebotes: reb.map(x => ({ id: x.id, N: N(x.dir) })),
    clave: clave && clave.id, relleno: relleno && relleno.id,
    proporcion: clave && relleno ? clave.e / relleno.e : null,
    pasos: clave && relleno ? Math.log2(clave.e / relleno.e) : null
  };
}

/** «f/5.6», «f/5.6 +⅓», «f/8 −⅔»: el paso entero más cercano y tercios. */
function textoF(N) {
  if (!(N > 0)) return '—';
  if (N < 1) return 'menos de f/1';
  if (N > 64) return 'más de f/64';
  const ev = 2 * Math.log2(N), base = Math.round(ev), resto = Math.round((ev - base) * 3) / 3;
  const enteros = [1, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32, 45, 64];
  const f = enteros[Math.max(0, Math.min(enteros.length - 1, base))];
  return 'f/' + String(f).replace('.', ',') + (resto > .1 ? ' +' + (resto > .5 ? '⅔' : '⅓') : resto < -.1 ? ' −' + (resto < -.5 ? '⅔' : '⅓') : '');
}
/** Valor de diafragma más cercano en tercios (para mostrar números). */
const fCercano = N => PASOS.reduce((a, b) => (Math.abs(Math.log2(b / N)) < Math.abs(Math.log2(a / N)) ? b : a), PASOS[0]);

/** Kelvin → color RGB hex aproximado (1000–40000 K). */
function kelvinAHex(K) {
  const t = Math.max(1000, Math.min(40000, K)) / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; }
  else { r = 329.698727446 * Math.pow(t - 60, -.1332047592); g = 288.1221695283 * Math.pow(t - 60, -.0755148492); b = 255; }
  const c = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}

/** Fracción de potencia en texto: 0 → «1/1», −3 → «1/8», −3⅓ → «1/8 −⅓». Para LED, porcentaje. */
function textoPotencia(pasos, clase) {
  if (clase !== 'flash') return Math.max(1, Math.round(Math.pow(2, pasos) * 100)) + ' %';
  const ent = Math.round(pasos), resto = Math.round((pasos - ent) * 3);
  return '1/' + Math.pow(2, -ent) + (resto > 0 ? ' +' + (resto === 2 ? '⅔' : '⅓') : resto < 0 ? ' −' + (resto === -2 ? '⅔' : '⅓') : '');
}

raiz.LightingDiagramFoto = Object.freeze({ EFICIENCIA, RAZON_35, gnDeFicha, deperdida, concentracion, fueraDeEje, energia, lux, lectura, textoF, fCercano, kelvinAHex, textoPotencia, frente });
})(typeof window !== 'undefined' ? window : globalThis);
