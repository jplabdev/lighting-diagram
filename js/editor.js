/*!
 * lighting-diagram — editor de esquemas de iluminación para fotografía.
 * Copyright (C) 2026 by.jpfloress — https://byjpfloress.com
 *
 * Este programa es software libre: puedes redistribuirlo y/o modificarlo bajo los términos de la
 * Licencia Pública General de GNU (GPL) versión 3, publicada por la Free Software Foundation.
 * Se distribuye SIN NINGUNA GARANTÍA. Consulta el archivo LICENSE.
 *
 * Script clásico (sin módulos ni dependencias) para que funcione abriendo index.html con doble clic.
 * Modelo de datos v2 (en centímetros; ver js/nucleo/modelo.js):
 *   { version: 2, title, grid, sala:{ancho,largo,alto}, items:[{id,type,x,y,z,rot,tilt,s,label,detail,beam,len, model?,lens?,focal?,mod?,color?}] }
 * Los esquemas v1 (lienzo de 1200×800) se abren como una sala de 12 × 8 m: todo queda donde estaba.
 * El catálogo de cámaras, lentes y luces está en js/equipo.js.
 */
(() => {
'use strict';
const raizEditor = document.getElementById('esq');
if (!raizEditor) return;
const $ = id => document.getElementById(id);
// Idioma (js/idioma.js): _t traduce un texto completo; lo que aparece en la página se traduce solo.
const IDI = window.LightingDiagramIdioma || { t: s => s, actual: 'es', locale: LOCAL };
const _t = IDI.t, LOCAL = IDI.locale || LOCAL;
// Errores de esta sesión para el informe de «Probar este equipo» (los últimos 20). Solo el nombre del archivo, nunca la ruta:
// en Windows la ruta trae el nombre de usuario.
const ERRORES = [];
function anotarError(e, donde) {
  const m = e && e.message ? e.message : String(e), arch = donde && donde.filename ? String(donde.filename).split(/[\\/]/).pop() + ':' + (donde.lineno || 0) : '';
  ERRORES.push({ t: new Date(), m: m.slice(0, 300), arch }); if (ERRORES.length > 20) ERRORES.shift();
}
window.addEventListener('error', e => anotarError(e.error || e.message, e));
window.addEventListener('unhandledrejection', e => anotarError(e.reason));
const svg = $('svg');
const N = window.LightingDiagramNucleo;
const Ap = window.LightingDiagramApilado;
const FO = window.LightingDiagramFoto;
const OP = window.LightingDiagramOptica;
if (!N || !Ap || !FO || !OP) { const e = $('estado'); if (e) e.textContent = 'Falta js/nucleo/modelo.js: el editor no puede arrancar.'; return; }
const FF = "-apple-system,'Segoe UI',Inter,Roboto,Arial,Helvetica,sans-serif";
// Trazo técnico: fino, gris carbón, como un plano de estudio.
const S = 'stroke="#2a2d33" stroke-width="1.6" stroke-linejoin="round"';
// Todo texto que se pinta en el SVG o en la página pasa por aquí.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
// Busca solo claves propias: un archivo con «__proto__» o «constructor» como tipo o modelo no debe colarse.
const de = (o, k) => (typeof k === 'string' || typeof k === 'number') && Object.hasOwn(o, k) ? o[k] : undefined;
const numOk = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b;
const MAX = { title: 60, label: 40, detail: 48, items: 150 };
// Más de 512 KB no es un esquema (la app de Windows corta en lo mismo).
const MAX_ARCHIVO = 512 * 1024;
const COLOR_TUBO_DEF = '#b44cf0';

/* Catálogo integrado. Cada figura se dibuja vista desde arriba, con el frente hacia arriba (y negativa).
   panel: 'reflector' | 'diffuser' (con half = medio ancho en unidades locales). beam.omni: luz de 360°. */
const T = {
  camera: { name: 'Cámara', label: 'Sony A6100', s: 1.4, hit: [28, 30], beam: { ang: 55, front: 26, g: 'gBlue', len: 380 },
    shape: `<rect x="-20" y="-6" width="40" height="26" rx="5" fill="#eef0f3" ${S}/><path d="M-7 -6 L-5 -11 L5 -11 L7 -6" fill="#eef0f3" ${S}/><rect x="-9" y="-27" width="18" height="21" rx="2.5" fill="#2a2d33"/><rect x="-9" y="-27" width="18" height="3.5" rx="1" fill="#6b717c"/><circle cx="0" cy="8" r="4" fill="none" stroke="#9aa0aa" stroke-width="1.2"/>` },
  flash: { name: 'Flash', label: 'Godox TT600', s: 1.4, hit: [18, 26], beam: { ang: 40, front: 20, g: 'gAmber', len: 260 }, gels: true,
    shape: `<rect x="-7.5" y="-2" width="15" height="24" rx="2.5" fill="#2f333a" ${S}/><rect x="-4" y="6" width="8" height="5" rx="1" fill="#5b6170"/><rect x="-11.5" y="-18" width="23" height="15" rx="2.5" fill="#2f333a" ${S}/><rect x="-10" y="-21" width="20" height="4.5" rx="1.5" fill="#f2a900"/>` },
  // Estrobo / monoluz (Godox AD, Profoto B/D/Pro): cuerpo y reflector estándar.
  strobe: { name: 'Estrobo', label: 'Godox AD200Pro II', s: 1.4, hit: [20, 30], beam: { ang: 55, front: 28, g: 'gAmber', len: 300 }, gels: true,
    shape: `<rect x="-13" y="-2" width="26" height="28" rx="5" fill="#eef0f3" ${S}/><path d="M-11 -2 L-18 -24 L18 -24 L11 -2 Z" fill="#dcdfe4" ${S}/><line x1="-17" y1="-24" x2="17" y2="-24" stroke="#f2a900" stroke-width="4" stroke-linecap="round"/><circle cy="12" r="3.2" fill="none" stroke="#9aa0aa" stroke-width="1.2"/>` },
  // Luz LED COB (Amaran, Aputure LS, Nanlite Forza/FS, Godox ML/SL): cuerpo con disipador y reflector.
  cob: { name: 'Luz LED (COB)', label: 'Amaran 100d', s: 1.4, hit: [22, 30], beam: { ang: 55, front: 28, g: 'gAmber', len: 320 }, gels: true,
    shape: `<rect x="-15" y="-1" width="30" height="28" rx="4" fill="#2f333a" ${S}/><path d="M-8 6v15M-3 6v15M2 6v15M7 6v15" stroke="#6b717c" stroke-width="1.4" stroke-linecap="round"/><path d="M-11 -1 L-19 -24 L19 -24 L11 -1 Z" fill="#dcdfe4" ${S}/><line x1="-18" y1="-24" x2="18" y2="-24" stroke="#f2a900" stroke-width="4" stroke-linecap="round"/>` },
  // Panel LED (Aputure MC, Nanlite PavoSlim/Lumipad/Compac): luz plana y abierta.
  panel: { name: 'Panel LED', label: 'Aputure MC', s: 1.4, hit: [34, 10], beam: { ang: 110, front: 8, g: 'gAmber', len: 200 }, gels: true,
    shape: `<rect x="-32" y="-5" width="64" height="12" rx="2.5" fill="#2f333a" ${S}/><rect x="-29" y="-9" width="58" height="4.5" rx="1.5" fill="#f2a900"/><path d="M-20 1h40" stroke="#5b6170" stroke-width="1.2"/>` },
  softbox: { name: 'Softbox', label: 'Softbox 60 cm', s: 1.4, hit: [50, 28], beam: { ang: 65, front: 18, g: 'gAmber', len: 300 },
    shape: `<path d="M-10 20 L10 20 L46 -18 L-46 -18 Z" fill="#f4f5f7" ${S}/><path d="M-6 14 L-38 -14 M6 14 L38 -14" stroke="#b9bec7" stroke-width="1" fill="none"/><line x1="-46" y1="-18" x2="46" y2="-18" stroke="#f2a900" stroke-width="5" stroke-linecap="round"/><rect x="-7" y="20" width="14" height="8" rx="2" fill="#2f333a"/>` },
  umbrella: { name: 'Sombrilla', label: 'Sombrilla', s: 1.3, hit: [52, 36], beam: { ang: 85, front: 16, g: 'gAmber', len: 280 },
    shape: `<path d="M-50 -16 Q0 50 50 -16 Z" fill="#f4f5f7" ${S}/><path d="M0 -16 L0 17 M-25 -16 L-12 9 M25 -16 L12 9" stroke="#b9bec7" stroke-width="1" fill="none"/><line x1="-50" y1="-16" x2="50" y2="-16" stroke="#f2a900" stroke-width="4" stroke-linecap="round"/><line x1="0" y1="17" x2="0" y2="34" ${S}/><circle cy="34" r="2.5" fill="#2a2d33"/>` },
  dish: { name: 'Beauty dish', label: 'Beauty dish', s: 1.4, hit: [28, 36], beam: { ang: 50, front: 24, g: 'gAmber', len: 260 },
    shape: `<circle r="24" fill="#f4f5f7" ${S}/><circle r="17" fill="none" stroke="#c9cdd4" stroke-width="1"/><circle r="8" fill="#f2a900" ${S}/><rect x="-6" y="24" width="12" height="11" rx="2" fill="#2f333a"/>` },
  // Ulanzi VL119: «360°» es el círculo de color RGB; la luz sale hacia el frente en unos 190° (abanico).
  tube: { name: 'Tubo RGB', label: 'Ulanzi VL119', s: 1.3, hit: [46, 9], beam: { ang: 190, front: 0, len: 220, rgb: true, color: COLOR_TUBO_DEF },
    shape: c => `<rect x="-44" y="-6" width="88" height="12" rx="5" fill="#1b1d22"/><rect x="-26" y="-3.2" width="66" height="6.4" rx="3" fill="${c}"/><rect x="-41" y="-2" width="9" height="4" rx="1" fill="#8b93a1"/>` },
  reflector: { name: 'Reflector', label: 'Reflector', s: 1.4, hit: [42, 12], beam: null, panel: 'reflector', half: 40,
    help: 'Rebota la luz que le llega: gíralo para dirigir el rebote. Detrás de él no pasa la luz directa.',
    shape: `<ellipse rx="40" ry="6.5" fill="#f7f7f5" ${S}/><line x1="-34" y1="0" x2="34" y2="0" stroke="#a8aeb8" stroke-width="1.4" stroke-dasharray="4 3"/>` },
  diffuser: { name: 'Difusor', label: 'Difusor', s: 1.4, hit: [42, 10], beam: null, panel: 'diffuser', half: 40,
    help: 'La luz que lo atraviesa sale más abierta y suave, y con menos intensidad.',
    shape: `<rect x="-40" y="-4.5" width="80" height="9" rx="1.5" fill="#fafbfc" ${S}/><line x1="-34" y1="0" x2="34" y2="0" stroke="#c3c8d1" stroke-width="3" stroke-linecap="round"/><line x1="-34" y1="0" x2="34" y2="0" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 3"/>` },
  window: { name: 'Ventana', label: 'Ventana', s: 1.2, hit: [72, 11], beam: { ang: 80, front: 6, g: 'gSky', len: 300 },
    shape: `<rect x="-70" y="-6" width="140" height="12" fill="#d8ebf8" ${S}/><line x1="-23" y1="-6" x2="-23" y2="6" ${S}/><line x1="23" y1="-6" x2="23" y2="6" ${S}/><line x1="-66" y1="-2" x2="66" y2="-2" stroke="#fff" stroke-width="1.5" opacity=".8"/>` },
  subject: { name: 'Modelo', label: 'Modelo', s: 1.4, hit: [30, 24], beam: null,
    shape: `<ellipse cx="0" cy="4" rx="25" ry="10.5" fill="#d9d1c6" ${S}/><circle cx="0" cy="-2" r="10.5" fill="#efe7dd" ${S}/><path d="M-3.2 -12.5 L0 -18.5 L3.2 -12.5 Z" fill="#2a2d33"/>` },
  bg: { name: 'Fondo', label: 'Fondo', s: 1.2, hit: [132, 10], beam: null,
    shape: `<rect x="-130" y="-5" width="260" height="10" rx="2" fill="#d3d7dd" ${S}/><circle cx="-134" cy="0" r="4" fill="#2a2d33"/><circle cx="134" cy="0" r="4" fill="#2a2d33"/>` },
  table: { name: 'Mueble', label: 'Silla / mesa', s: 1.3, hit: [38, 28], beam: null,
    shape: `<rect x="-36" y="-26" width="72" height="52" rx="4" fill="none" stroke="#7b8391" stroke-width="2" stroke-dasharray="7 5"/>` },
  note: { name: 'Nota', label: 'Nota', s: 1, hit: [45, 17], beam: null, shape: '' }
};
T.tube.help = 'Ilumina hacia el frente en unos 190° (el «360°» del tubo es el círculo de color RGB). El alcance es el radio del abanico.';
const ORDER = ['camera', 'flash', 'strobe', 'cob', 'panel', 'softbox', 'umbrella', 'dish', 'tube', 'reflector', 'diffuser', 'window', 'subject', 'bg', 'table', 'note'];
const INTEGRADOS = new Set(ORDER);

/* Catálogo de equipo (js/equipo.js): cámaras, lentes y luces por marca. Si falta el archivo, queda el equipo mínimo de abajo.
   montura null = universal (cámara o lente personalizados: combinan con todo). */
const EQ_MIN = {
  camaras: [{ id: 'sony-a6100', marca: 'Sony', nombre: 'Sony A6100', montura: 'sony-e', sensor: 23.5, lente: 'tamron-28-200' }],
  lentes: [{ id: 'tamron-28-200', marca: 'Tamron', nombre: 'Tamron 28-200mm f/2.8-5.6', corto: 'Tamron 28-200', montura: 'sony-e', min: 28, max: 200, def: 85 }],
  luces: [{ id: 'godox-tt600', marca: 'Godox', nombre: 'Godox TT600', tipo: 'flash' }, { id: 'godox-ad200pro-ii', marca: 'Godox', nombre: 'Godox AD200Pro II', tipo: 'strobe' },
    { id: 'amaran-100d', marca: 'Aputure', nombre: 'Amaran 100d', tipo: 'cob' }, { id: 'ulanzi-vl119', marca: 'Ulanzi', nombre: 'Ulanzi VL119', tipo: 'tube' },
    { id: 'aputure-mc', marca: 'Aputure', nombre: 'Aputure MC', tipo: 'panel' }],
  porTipo: { flash: 'godox-tt600', strobe: 'godox-ad200pro-ii', cob: 'amaran-100d', tube: 'ulanzi-vl119', panel: 'aputure-mc' }, camaraDef: 'sony-a6100'
};
const TIPOS_LUZ = ['flash', 'strobe', 'cob', 'tube', 'panel'];
const NOMBRE_TIPO = { flash: 'flash', strobe: 'estrobo', cob: 'LED COB', tube: 'tubo', panel: 'panel' };
const CAM = {}, LEN = {}, LUZ = {}, POR_TIPO = {}, MUEBLE = {};
const MUEBLE_DEF = 'mesa-generica';
const PO = window.LightingDiagramPose, POSES = Object.fromEntries(Object.entries(window.LightingDiagramPoses).map(([id, p]) => [id, p.corto])); // equipo/poses.js
const PERS = window.LightingDiagramPersonas || {}, PERS_DEF = 'hombre-casual';
const TONOS = { claro: '#f1d9c0', medio: '#d4a77f', oscuro: '#8a5a3c' };
const SOPORTES = { pie: 'pie de luz', cstand: 'C-stand con brazo', boom: 'boom', tripode: 'trípode', techo: 'riel de techo', ninguno: 'sin soporte' };
// Llevan soporte: cámara, luces, reflectores y difusores (no el fondo, la ventana, el modelo, muebles ni notas).
const conSoporte = it => it.type === 'camera' || (!!T[it.type].beam && it.type !== 'window') || !!T[it.type].panel;
const soporteDef = it => it.type === 'camera' ? 'tripode' : 'pie';
const ISOS = [50, 64, 80, 100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 6400, 12800];
const OBTURADORES = [15, 30, 50, 60, 100, 125, 160, 200, 250, 320, 400, 500, 1000, 2000];
let CAM_DEF = '';

/* Colores de luces de 360° y geles del flash: [nombre en la lista, color, nombre corto para la etiqueta] */
const COLORES_TUBO = [['Cálido 2500K', '#f29a1f'], ['Neutro 5600K', '#f2c94c'], ['Frío 9000K', '#8fc4f0'], ['Rojo', '#ff3b30'],
  ['Naranja', '#ff8a00'], ['Rosa', '#ff4fd8'], ['Morado', '#b44cf0'], ['Azul', '#3a5bff'], ['Cian', '#22c7e8'], ['Verde', '#2fd36b']];
const GELES = [['Sin gel', '', ''], ['CTO (cálido)', '#f29a1f', 'CTO'], ['½ CTO', '#f5b54a', '½ CTO'], ['CTB (frío)', '#6fa8f0', 'CTB'],
  ['½ CTB', '#a9c9f2', '½ CTB'], ['Rojo', '#ff3b30', 'rojo'], ['Naranja', '#ff8a00', 'naranja'], ['Amarillo', '#f5d000', 'amarillo'],
  ['Verde', '#2fd36b', 'verde'], ['Azul', '#3a5bff', 'azul'], ['Morado', '#b44cf0', 'morado'], ['Rosa', '#ff4fd8', 'rosa']];

/* Modificadores: flash, estrobo y COB con el softbox montado (el cono toma la forma del softbox).
   Tarjeta de rebote (solo flash): la cabeza apunta al techo y al frente sale un relleno suave. */
const MOD_SOFTBOX = { name: 'Softbox 60 cm', linea: 'Softbox 60 cm', beam: { ang: 65, front: 38, g: 'gAmber', len: 300 }, hit: [50, 42] };
const MODS = {
  flash: { softbox: MOD_SOFTBOX, card: { name: 'Tarjeta de rebote', linea: 'tarjeta de rebote', beam: { ang: 100, front: 24, g: 'gAmber', len: 140, op: .3 }, hit: [18, 28] } },
  strobe: { softbox: MOD_SOFTBOX }, cob: { softbox: MOD_SOFTBOX }
};

/* Modificador del catálogo (equipo/modificadores.js) → forma en la planta, caja de toque y haz.
   Las medidas reales (cm) escalan la figura: un octa de 120 cm se ve el doble de ancho que un softbox de 60. */
function modCatalogo(m) {
  // k: en la planta el frente mide ~1,4 veces lo real con la escala de serie (como el resto de figuras).
  const tipo = m.tipo, k = m.ancho / 92;
  const LEN = { parabolico: 360, linterna: 220, paraguas: 280, dish: 280, grid: 400, snoot: 400, proyector: 420, fresnel: 400, reflector: 320 };
  const o = { name: m.nombre, linea: m.nombre, cat: m, beam: { ang: m.haz, front: 24, g: 'gAmber', len: LEN[tipo] || 300 }, hit: null, fig: null };
  if (['softbox', 'octa', 'strip', 'parabolico'].includes(tipo)) {
    const h = 46 * k, d = 30 * Math.min(1.8, Math.max(.6, m.prof / 45));
    const tela = tipo === 'parabolico' ? `M-10 0 Q${(-h).toFixed(1)} ${(-d * .15).toFixed(1)} ${(-h).toFixed(1)} ${(-d).toFixed(1)} L${h.toFixed(1)} ${(-d).toFixed(1)} Q${h.toFixed(1)} ${(-d * .15).toFixed(1)} 10 0 Z`
      : `M-10 0 L10 0 L${h.toFixed(1)} ${(-d).toFixed(1)} L${(-h).toFixed(1)} ${(-d).toFixed(1)} Z`;
    o.fig = sh => `<path d="${tela}" fill="#f4f5f7" ${S}/><line x1="${(-h).toFixed(1)}" y1="${(-d).toFixed(1)}" x2="${h.toFixed(1)}" y2="${(-d).toFixed(1)}" stroke="#f2a900" stroke-width="6" stroke-linecap="round"/><g transform="translate(0 20)">${sh}</g>`;
    o.hit = [Math.max(20, h + 4), Math.max(30, (d + 40) / 2 + 4)]; o.beam.front = d;
  } else if (tipo === 'dish') {
    const rr = 24 * m.ancho / 55;
    o.fig = sh => `<g transform="translate(0 ${(-rr).toFixed(1)})"><circle r="${rr.toFixed(1)}" fill="#f4f5f7" ${S}/><circle r="${(rr * .38).toFixed(1)}" fill="#f2a900" ${S}/></g><g transform="translate(0 20)">${sh}</g>`;
    o.hit = [rr + 4, rr + 20]; o.beam.front = 2 * rr;
  } else if (tipo === 'paraguas') {
    const q = m.ancho / 105;
    o.fig = sh => `<g transform="scale(${q.toFixed(3)})"><path d="M-50 -16 Q0 52 50 -16 Z" fill="#f4f5f7" ${S}/><line x1="-50" y1="-16" x2="50" y2="-16" stroke="#f2a900" stroke-width="5" stroke-linecap="round"/></g><g transform="translate(0 ${(34 * q).toFixed(1)})">${sh}</g>`;
    o.hit = [52 * q, 40 * q]; o.beam.front = 16 * q;
  } else if (tipo === 'linterna') {
    const rr = 30 * m.ancho / 65;
    o.fig = sh => `<circle cy="${(-rr).toFixed(1)}" r="${rr.toFixed(1)}" fill="#f4f5f7" ${S}/><circle cy="${(-rr).toFixed(1)}" r="${(rr * .6).toFixed(1)}" fill="#f2a900" fill-opacity=".45"/><g transform="translate(0 20)">${sh}</g>`;
    o.hit = [rr + 4, rr + 20]; o.beam.front = rr;
  }
  // reflector, grid, snoot, fresnel, proyector, domo: la figura de la luz no cambia; cambia el haz.
  return o;
}
const avisos = [];
const MONTURAS = new Set();
const FICHAS = {};
(function cargarEquipo() {
  let eq = window.LightingDiagramEquipo;
  const ok = eq && typeof eq === 'object' && Array.isArray(eq.camaras) && Array.isArray(eq.lentes) && Array.isArray(eq.luces);
  if (!ok) { avisos.push('js/equipo.js no se cargó (falta o tiene un error): solo está el equipo básico'); eq = EQ_MIN; }
  const idOk = x => x && typeof x.id === 'string' && typeof x.nombre === 'string' && typeof x.marca === 'string';
  eq.lentes.forEach(l => { if (idOk(l) && numOk(l.min, 4, 2000) && numOk(l.max, l.min, 2000) && numOk(l.def, l.min, l.max)) { LEN[l.id] = Object.assign({ corto: l.nombre }, l); if (l.montura) MONTURAS.add(l.montura); } });
  eq.camaras.forEach(c => { if (idOk(c) && numOk(c.sensor, 4, 60) && LEN[c.lente]) { CAM[c.id] = c; if (c.montura) MONTURAS.add(c.montura); } });
  eq.luces.forEach(l => { if (idOk(l) && TIPOS_LUZ.includes(l.tipo)) LUZ[l.id] = l; });
  // Fichas del fabricante (equipo/fichas.js): solo números con sentido y fuentes https; lo demás se ignora.
  const FI0 = eq.fichas && typeof eq.fichas === 'object' ? eq.fichas : {};
  for (const id of Object.keys(FI0)) {
    const f = FI0[id]; if (!LUZ[id] || !f || typeof f !== 'object') continue;
    const n = (v, a, b) => (numOk(v, a, b) ? v : null), tx = v => (typeof v === 'string' ? v.slice(0, 60) : null);
    FICHAS[id] = { gn: n(f.gn, 1, 300), zoom: n(f.zoom, 10, 300), ref: tx(f.ref), gn35: n(f.gn35, 1, 300), ws: n(f.ws, 1, 10000),
      f2m: Array.isArray(f.f2m) && typeof f.f2m[0] === 'string' && numOk(f.f2m[1], 1, 300) ? [f.f2m[0].slice(0, 40), f.f2m[1]] : null,
      rango: tx(f.rango), recarga: n(f.recarga, 0, 60), k: tx(f.k), fuente: typeof f.fuente === 'string' && /^https:\/\/[^\s"<>]+$/.test(f.fuente) ? f.fuente : null,
      de: ['fabricante', 'manual', 'tienda'].includes(f.de) ? f.de : null };
  }
  TIPOS_LUZ.forEach(t => { const d = eq.porTipo && eq.porTipo[t]; POR_TIPO[t] = LUZ[d] && LUZ[d].tipo === t ? d : EQ_MIN.porTipo[t]; if (!LUZ[POR_TIPO[t]]) LUZ[POR_TIPO[t]] = EQ_MIN.luces.find(l => l.tipo === t); });
  if (!Object.keys(CAM).length) { EQ_MIN.lentes.forEach(l => { LEN[l.id] = l; }); EQ_MIN.camaras.forEach(c => { CAM[c.id] = c; }); }
  CAM_DEF = CAM[eq.camaraDef] ? eq.camaraDef : Object.keys(CAM)[0];
  TIPOS_LUZ.forEach(t => { T[t].label = LUZ[POR_TIPO[t]].nombre; });
  // Muebles y props (equipo/muebles.js): medidas reales en cm.
  (Array.isArray(eq.muebles) ? eq.muebles : []).forEach(m => {
    if (idOk(m) && numOk(m.ancho, 1, 1000) && numOk(m.prof, 1, 1000) && numOk(m.alto, .5, 1000)) MUEBLE[m.id] = m;
  });
  if (!MUEBLE[MUEBLE_DEF]) MUEBLE[MUEBLE_DEF] = { id: MUEBLE_DEF, marca: 'Genérico', nombre: 'Mesa', familia: 'mesa', ancho: 100, prof: 70, alto: 75, grupo: 'Mesas' };
  T.table.label = MUEBLE[MUEBLE_DEF].nombre;
  // Modificadores del catálogo: los de zapata (y los universales) van en el flash; los demás en estrobo y COB.
  const TIPOS_OK = ['softbox', 'octa', 'strip', 'parabolico', 'dish', 'paraguas', 'linterna', 'snoot', 'grid', 'reflector', 'fresnel', 'proyector'];
  (Array.isArray(eq.modificadores) ? eq.modificadores : []).forEach(m => {
    if (!idOk(m) || !TIPOS_OK.includes(m.tipo) || !numOk(m.ancho, 1, 400) || !numOk(m.alto, 1, 400) || !numOk(m.prof, 1, 400) || !numOk(m.haz, 5, 300)) return;
    if (m.id === 'softbox' || m.id === 'card' || m.id === 'none') return;
    const o = modCatalogo(m);
    if (m.montura === 'zapata' || m.montura == null) MODS.flash[m.id] = o;
    if (m.montura !== 'zapata') { MODS.strobe[m.id] = o; MODS.cob[m.id] = o; }
  });
})();

/* ---------- Objetos personalizados (objetos-custom.js) ---------- */
(function cargarCustom() {
  const cfg = window.LightingDiagram || {};
  const KINDS = ['light', 'light360', 'reflector', 'diffuser', 'object'];
  (Array.isArray(cfg.objects) ? cfg.objects : []).forEach((o, i) => {
    const quien = o && typeof o.id === 'string' ? o.id : `objeto #${i + 1}`;
    const mal = m => { avisos.push(`${quien}: ${m}`); };
    if (!o || typeof o !== 'object') return mal('no es un objeto');
    if (typeof o.id !== 'string' || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(o.id)) return mal('id inválido (2 a 40 minúsculas, números o guiones)');
    if (T[o.id]) return mal('ese id ya existe');
    if (!KINDS.includes(o.kind)) return mal('kind debe ser uno de: ' + KINDS.join(', '));
    if (typeof o.name !== 'string' || !o.name.trim()) return mal('falta name');
    if (typeof o.shape !== 'string') return mal('shape debe ser texto con elementos SVG');
    const box = Array.isArray(o.box) && o.box.length === 2 && numOk(o.box[0], 2, 400) && numOk(o.box[1], 2, 400) ? o.box : [40, 20];
    const t = { name: o.name.trim().slice(0, 30), label: String(o.label == null ? o.name : o.label).slice(0, MAX.label),
      s: numOk(o.scale, .5, 3) ? o.scale : 1.4, hit: box, beam: null, custom: true, kind: o.kind, help: typeof o.help === 'string' ? o.help.slice(0, 200) : '' };
    const b = o.beam && typeof o.beam === 'object' ? o.beam : {};
    const color = esHex(b.color) ? b.color.toLowerCase() : '#f2a900';
    if (o.kind === 'light') {
      t.beam = { ang: numOk(b.angle, 5, 300) ? b.angle : 50, front: numOk(b.front, 0, 300) ? b.front : 20, len: numOk(b.reach, 80, 600) ? b.reach : 260, color };
      t.gels = o.gels === true;
    } else if (o.kind === 'light360') {
      t.beam = { ang: 360, front: 0, len: numOk(b.reach, 80, 600) ? b.reach : 220, omni: true, color };
    } else if (o.kind === 'reflector' || o.kind === 'diffuser') {
      t.panel = o.kind; t.half = numOk(o.halfWidth, 5, 300) ? o.halfWidth : 40;
    }
    // {{color}} dentro de shape se cambia por el color de la luz.
    const sh = o.shape;
    // En luces de 360° y en luces con geles, {{color}} sigue al color elegido (o al gel).
    t.shape = o.kind === 'light360' || t.gels ? (c => sh.split('{{color}}').join(c)) : sh.split('{{color}}').join(color);
    T[o.id] = t;
    ORDER.splice(ORDER.indexOf('note'), 0, o.id);
  });
  // Lentes extra: sin `mount` sirven en cualquier cámara; con `mount` (sony-e, canon-rf, nikon-z, fuji-x, l-mount…) solo en esa montura.
  (Array.isArray(cfg.lenses) ? cfg.lenses : []).forEach((l, i) => {
    const quien = l && typeof l.id === 'string' ? `lente ${l.id}` : `lente #${i + 1}`;
    if (!l || typeof l.id !== 'string' || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(l.id)) return avisos.push(`${quien}: id inválido`);
    if (LEN[l.id]) return avisos.push(`${quien}: ese id ya existe`);
    if (typeof l.name !== 'string' || !numOk(l.min, 4, 2000) || !numOk(l.max, l.min, 2000)) return avisos.push(`${quien}: faltan name, min o max (mm)`);
    if (l.mount != null && !(typeof l.mount === 'string' && MONTURAS.has(l.mount))) return avisos.push(`${quien}: mount debe ser una de: ${[...MONTURAS].join(', ')}`);
    const def = numOk(l.default, l.min, l.max) ? l.default : l.min;
    LEN[l.id] = { id: l.id, marca: 'Mis lentes', nombre: l.name.slice(0, 50), corto: String(l.short || l.name).slice(0, 30), montura: l.mount || null, min: l.min, max: l.max, def };
  });
  (Array.isArray(cfg.gels) ? cfg.gels : []).forEach((g, i) => {
    if (!g || typeof g.name !== 'string' || !esHex(g.color)) return avisos.push(`gel #${i + 1}: necesita name y color (#rrggbb)`);
    GELES.push([g.name.slice(0, 24), g.color.toLowerCase(), String(g.short || g.name).slice(0, 16)]);
  });
  (Array.isArray(cfg.lightColors) ? cfg.lightColors : []).forEach((g, i) => {
    if (!g || typeof g.name !== 'string' || !esHex(g.color)) return avisos.push(`color #${i + 1}: necesita name y color (#rrggbb)`);
    COLORES_TUBO.push([g.name.slice(0, 24), g.color.toLowerCase()]);
  });
  // «Mi cámara»: si defines camera en objetos-custom.js, se agrega al catálogo (acepta cualquier lente) y es la de serie.
  const cam = cfg.camera && typeof cfg.camera === 'object' ? cfg.camera : {};
  if (['label', 'sensorWidth', 'crop', 'defaultLens'].some(k => cam[k] != null)) {
    const mia = { id: 'mi-camara', marca: 'Mi equipo', nombre: 'Mi cámara', montura: null, sensor: 23.5, lente: LEN[CAM[CAM_DEF].lente] ? CAM[CAM_DEF].lente : Object.keys(LEN)[0] };
    if (cam.sensorWidth != null) { if (numOk(cam.sensorWidth, 4, 60)) mia.sensor = cam.sensorWidth; else avisos.push('camera.sensorWidth debe estar entre 4 y 60 mm'); }
    if (cam.crop != null) { if (numOk(cam.crop, .5, 8)) mia.crop = cam.crop; else avisos.push('camera.crop debe estar entre 0.5 y 8'); }
    if (typeof cam.label === 'string' && cam.label.trim()) mia.nombre = cam.label.trim().slice(0, MAX.label);
    if (typeof cam.defaultLens === 'string') { if (LEN[cam.defaultLens]) mia.lente = cam.defaultLens; else avisos.push('camera.defaultLens no existe'); }
    CAM[mia.id] = mia; CAM_DEF = mia.id;
  }
  T.camera.label = CAM[CAM_DEF].nombre;
  if (typeof cfg.flashLabel === 'string' && cfg.flashLabel.trim()) { T.flash.label = cfg.flashLabel.trim().slice(0, MAX.label); T.flash.labelFijo = true; }
  if (avisos.length) console.warn('[lighting-diagram] objetos-custom.js:\n' + avisos.join('\n'));
})();

/* ---------- Ayudantes de tipos ---------- */
const CZ = window.LightingDiagramCabeza;
/** Flash de zapata sin modificador montado: su cabeza gira e inclina sobre el cuerpo (ver js/nucleo/cabeza.js). */
const articulado = it => !!it && it.type === 'flash' && !!CZ && !conSoftbox(it) && !(modDe(it) && modDe(it).cat);
const topesCabeza = it => CZ.limites(((window.LightingDiagramFormas || {}).luces || {})[it.model]);
const modDe = it => !!it && MODS[it.type] && MODS[it.type][it.mod] ? MODS[it.type][it.mod] : null;
const conSoftbox = it => !!it && !!MODS[it.type] && it.mod === 'softbox';
const haz = it => modDe(it) ? modDe(it).beam : T[it.type].beam;
const cajaDe = it => {
  if (it && it.type === 'table') { const m = muebleDe(it); return [m.ancho / 2 / T.table.s, m.prof / 2 / T.table.s]; }
  return modDe(it) && modDe(it).hit ? modDe(it).hit : T[it.type].hit;
};
// Luz con color elegible (360° o RGB como el tubo): el color lo elige el usuario en el panel.
const esOmni = it => !!(T[it.type].beam && (T[it.type].beam.omni || T[it.type].beam.rgb));
const aceptaGel = it => !!T[it.type].gels;
const tieneColor = it => esOmni(it) || aceptaGel(it);
function lineaLuz(it) {
  const partes = [];
  if (esLuz(it) && it.pasos) partes.push(FO.textoPotencia(it.pasos, luzFoto(it).clase));
  if (modDe(it)) partes.push('con ' + modDe(it).linea);
  if (aceptaGel(it) && it.color) partes.push((it.type === 'panel' ? 'color ' : 'gel ') + ((GELES.find(g => g[1] === it.color) || [0, 0, it.type === 'panel' ? 'a medida' : 'de color'])[2]));
  return partes.join(' · ');
}
// Softbox delante y la luz detrás, con la cabeza metida en el anillo del softbox.
const figSoftbox = sh => `<g transform="translate(0 -20)"><path d="M-10 20 L10 20 L46 -18 L-46 -18 Z" fill="#f4f5f7" ${S}/><line x1="-46" y1="-18" x2="46" y2="-18" stroke="#f2a900" stroke-width="6" stroke-linecap="round"/></g><g transform="translate(0 20)">${sh}</g>`;
const FIG_FLASH_TARJETA = `${T.flash.shape}<rect x="-15" y="-27" width="30" height="5" rx="1.5" fill="#f4f5f7" ${S}/>`;
// Con gel, la parte que emite luz (y el frente del softbox) se pinta del color del gel. Los custom usan {{color}}.
const conGel = (fig, it) => it && it.color && aceptaGel(it) && !T[it.type].custom ? fig.split('#f2a900').join(it.color) : fig;
function figura(t, it) {
  if (it && it.type === 'table') {
    const m = muebleDe(it), w = m.ancho / T.table.s, h = m.prof / T.table.s, red = ['cilindro', 'planta'].includes(m.familia);
    const forma = red ? `<ellipse rx="${(w / 2).toFixed(1)}" ry="${(h / 2).toFixed(1)}"` : `<rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3"`;
    return `${forma} fill="#efe7dc" fill-opacity=".85" stroke="#7b6a55" stroke-width="${(1.6 / (it.s || 1.3)).toFixed(2)}"/>` + (m.familia === 'respaldo' || m.familia === 'sofa'
      ? `<rect x="${(-w / 2).toFixed(1)}" y="${(h / 2 - Math.min(12, h * .25)).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.min(12, h * .25).toFixed(1)}" fill="#c9b9a3"/>` : '');
  }
  if (typeof t.shape === 'function') return t.shape(it && it.color ? it.color : (t.beam && t.beam.color) || COLOR_TUBO_DEF);
  if (!it || !MODS[it.type]) return conGel(t.shape, it);
  const md = modDe(it);
  if (md && md.cat) return conGel(md.fig ? md.fig(t.shape) : t.shape, it);
  return conGel(conSoftbox(it) ? figSoftbox(t.shape) : md ? FIG_FLASH_TARJETA : t.shape, it);
}
/* Cámara: el cono es el ángulo de visión horizontal real, según el ancho del sensor del modelo. */
const camDe = it => CAM[it.model] || CAM[CAM_DEF];
const cropDe = cam => cam.crop || 36 / cam.sensor; // factor de recorte respecto a full frame (36 mm)
const nombreModelo = it => _t(it.type === 'camera' ? camDe(it).nombre : it.type === 'table' ? muebleDe(it).nombre : (LUZ[it.model] || {}).nombre || T[it.type].label);
/* Muebles: medidas reales del catálogo; «Tamaño» las escala (1,3 = tamaño real). */
const muebleDe = it => MUEBLE[it.model] || MUEBLE[MUEBLE_DEF];
// CAM 1, CAM 2…: en el orden en que están en el esquema.
const numCam = it => OP.numeroCamara(doc.items, it.id);
function dimsDe(it) {
  if (!it || it.type !== 'table') return null;
  const m = muebleDe(it), k = (it.s || T.table.s) / T.table.s;
  return { ancho: m.ancho * k, prof: m.prof * k, alto: m.alto * k, familia: m.familia };
}
// Cuánto sube la z de algo apoyado sobre la superficie: luces y cámara con un pie chico; lo demás se apoya.
const baseSobre = it => (it.type === 'camera' || (T[it.type].beam && it.type !== 'window') || T[it.type].panel) ? 15 : 0;
const zPiso = it => N.alturaDef(it.type, T[it.type].kind);
const apilable = it => it.type !== 'note' && it.type !== 'window' && it.type !== 'bg';
/* ---------- Física del set (js/nucleo/fisica.js): topar, caer y sostenerse ---------- */
const FI = window.LightingDiagramFisica; let fisicaOn = true; try { fisicaOn = localStorage.getItem('lighting-diagram:fisica') !== '0'; } catch (_) { }
const familiaDe = it => (it.type === 'table' ? muebleDe(it).familia : ''), SE_SIENTA = ['asiento', 'respaldo', 'sofa'];
/** Volúmenes con los que topa cada elemento: mueble, persona, o base, poste y cabeza de un soporte. */
function volumenes(it) {
  const z = +it.z || 0, d = dimsDe(it), r = it.rot || 0, atras = k => { const a = r * Math.PI / 180; return [it.x - Math.sin(a) * k, it.y + Math.cos(a) * k]; };
  if (d) return [FI.caja(it.x, it.y, r, d.ancho, Math.max(d.prof, 4), z, z + d.alto)];
  if (it.type === 'subject') return it.padre != null ? [] : [FI.circulo(it.x, it.y, 20 * (it.estatura || 170) / 170, z, z + (it.estatura || 170) * (/sentado|loto|cuclillas|inclinado|cruzada/.test(it.pose || '') ? .55 : /acostado|delado|bocaabajo/.test(it.pose || '') ? .2 : 1))];
  if (it.type === 'bg') return [FI.caja(it.x, it.y, r, 2 * hit(it)[0], 10, 0, 285)];
  if (!conSoporte(it) || it.type === 'window') return [];
  const cabeza = FI.circulo(it.x, it.y, 11, z - 14, z + 12); if (it.padre != null || it.soporte === 'ninguno' || it.soporte === 'techo') return [cabeza];
  const [bx, by] = atras(it.soporte === 'cstand' ? 45 : it.soporte === 'boom' ? 140 : 0); return [FI.circulo(bx, by, it.soporte === 'tripode' ? 30 : 26, 0, 30), FI.circulo(bx, by, 4, 30, Math.max(31, z - 14)), cabeza];
}
/** ¿«it» se puede subir a «otro» al arrastrarlo (botella a mesa, persona a silla) o topa con él (silla contra mesa)? */
function seSube(it, otro) {
  const d = dimsDe(otro), f = familiaDe(otro); if (!d || !apilable(it) || ['plano', 'monitor', 'estante', 'planta'].includes(f) || d.alto > 130) return false;
  if (it.type === 'subject') return SE_SIENTA.includes(f) || f === 'cama' || f === 'caja' || d.alto <= 35; const m = dimsDe(it); return !m || m.ancho * m.prof < d.ancho * d.prof * .6;
}
/** Cuánto se puede mover «it» de verdad, desde (x, y), si se le pide (dx, dy). */
function limitar(it, x, y, dx, dy) {
  if (!fisicaOn) return { dx, dy, toca: [] }; const lleva = new Set([it.id, ...Ap.descendientes(doc.items, it.id)]), abajo = new Set(); for (let p = it.padre; p != null;) { abajo.add(p); const q = byId(p); p = q ? q.padre : null; }
  const aqui = Object.assign({}, it, { x, y }), otros = doc.items.filter(o => !lleva.has(o.id) && !abajo.has(o.id) && !seSube(it, o) && !seSube(o, it)).map(o => ({ id: o.id, vols: volumenes(o) })); return FI.mover(volumenes(aqui), dx, dy, otros, it.type === 'window' || it.type === 'bg' ? null : doc.sala);
}
let porCaer = []; // [{ id, h }]: lo que baja se ve caer en el 3D
/** Lo que se quedó sin apoyo cae; se llama al terminar de mover, girar o cambiar de tamaño un mueble. */
function gravedad() {
  if (!fisicaOn) return []; const antes = new Map(doc.items.map(i => [i.id, +i.z || 0])), ids = FI.asentar(doc.items, dimsDe, Ap, baseSobre, zPiso);
  for (const id of ids) { const it = byId(id), h = antes.get(id) - (+it.z || 0); if (h > 2 && (dimsDe(it) || it.type === 'subject')) porCaer.push({ id, h }); acomodarPose(it); } return ids;
}
/** Una persona que llega a una silla se sienta, y al bajarse se pone de pie (si no tiene una pose propia). */
function acomodarPose(it) {
  if (it.type !== 'subject' || it.rig) return; const p = it.padre != null ? byId(it.padre) : null, pose = it.pose || 'pie', g = (window.LightingDiagramPoses[pose] || {}).grupo;
  if (p && SE_SIENTA.includes(familiaDe(p)) && g === 'De pie' && pose !== 'busto') { it.pose = 'sentado'; it.rot = p.rot || 0; if (familiaDe(p) === 'respaldo') { it.x = p.x; it.y = p.y; } } else if (!p && PO.enSilla(pose)) it.pose = 'pie';
}
/** Peso en la cabeza del soporte y si se puede volcar. null = no aplica. */
function firmeza(it) {
  if (!conSoporte(it) || it.padre != null || !it.soporte) return null; let kg = 1.6, area = 0; const l = LUZ[it.model];
  if (T[it.type].panel) { area = Math.pow((T[it.type].half || 40) * it.s / 50, 2); kg = .5 + area * .5; } else if (it.type !== 'camera') { const f = ((window.LightingDiagramFormas || {}).luces || {})[it.model] || {}, m = modDe(it) && modDe(it).cat; kg = FI.peso({ tipo: l ? l.tipo : 'strobe', potencia: l ? l.potencia : 300, ancho: f.w, alto: f.h, largo: f.w }, m).total; area = m ? m.ancho * m.alto / 10000 : 0; }
  return FI.estabilidad({ soporte: it.soporte, alto: +it.z || 0, kg, area });
}
function soltarAqui(it) {
  if (!apilable(it)) return false;
  const z0 = +it.z || 0, cambio = Ap.soltar(doc.items, dimsDe, it, baseSobre, zPiso);
  if (cambio && dimsDe(it)) Ap.subirCarga(doc.items, dimsDe, it, (+it.z || 0) - z0);
  if (cambio && fisicaOn) { acomodarPose(it); const h = z0 - (+it.z || 0); if (h > 2 && (dimsDe(it) || it.type === 'subject')) porCaer.push({ id: it.id, h }); }
  return cambio;
}
// Lo que estaba encima de algo que se borra o se baja al piso cae al piso (con lo que tenga encima).
function bajarAlPiso(it) {
  const dz = zPiso(it) - (+it.z || 0); it.padre = null; it.z = zPiso(it);
  Ap.subirCarga(doc.items, dimsDe, it, dz);
}
const encaja = (l, cam) => !l.montura || !cam.montura || l.montura === cam.montura;
const anguloVision = it => 2 * Math.atan(camDe(it).sensor / (2 * it.focal)) * 180 / Math.PI;
const lenteDe = it => LEN[it.lens] || LEN[camDe(it).lente];
const textoLente = it => { const l = lenteDe(it); return l.min === l.max ? l.corto : `${l.corto} · ${Math.round(it.focal)} mm`; };

/* ---------- Estado ---------- */
let doc, selId = null, drag = null, editing = false, dirty = false, esquemaId = null, modoVer = false;
const hist = [];
const snapshot = () => JSON.stringify(doc);
const byId = id => doc.items.find(i => i.id === id);
const nextId = () => doc.items.reduce((m, i) => Math.max(m, i.id), 0) + 1;
const pushHist = s => { hist.push(s || snapshot()); if (hist.length > 60) hist.shift(); };

// Un esquema nuevo (ejemplo, plantilla o desde foto) se arma en el idioma de la interfaz: título, nombres y detalles.
// Los esquemas que ya existen no se tocan.
function enIdioma(d) {
  if (IDI.actual === 'es' || !d) return d;
  d.title = _t(d.title || '');
  for (const it of d.items || []) { if (it.label) it.label = _t(it.label); if (it.detail) it.detail = _t(it.detail); }
  return d;
}
function sample() { return enIdioma(sample_()); }
function sample_() {
  const mk = (id, type, x, y, rot, label, detail, extra) => { const t = T[type]; return Object.assign({ id, type, x, y, z: N.alturaDef(type), rot, tilt: 0, s: t.s, label, detail: detail || '', beam: !!t.beam, len: t.beam ? t.beam.len : 0 }, extra || {}); };
  // El ejemplo está pensado para una sala de 12 × 8 m (el tamaño del lienzo de siempre).
  return { version: N.VERSION, title: 'Retrato con luz principal (ejemplo)', grid: true, sala: Object.assign({}, N.SALA_V1), ajustes: { iso: 100, obturador: 125 }, tomas: [], items: [
    mk(1, 'bg', 600, 140, 0, 'Fondo gris', '', { s: 1.6 }),
    mk(2, 'flash', 730, 260, -45, T.flash.label, '1/16 · sobre el fondo', { len: 170, mod: 'none', model: POR_TIPO.flash }),
    mk(3, 'subject', 600, 360, 180, 'Modelo'),
    mk(4, 'reflector', 860, 400, -79, 'Reflector', 'Relleno'),
    mk(5, 'flash', 330, 430, 72, T.flash.label, 'Luz principal · 45°', { len: 320, mod: 'softbox', model: POR_TIPO.flash }),
    ponerLente(mk(6, 'camera', 600, 660, 0, T.camera.label, '', { len: 360, model: CAM_DEF }))
  ] };
}
const blank = () => Object.assign(N.vacio(), { ajustes: { iso: 100, obturador: 125 }, tomas: [] });
let omitidos = 0, leidoFuturo = false;
const kindDe = type => T[type] && T[type].kind;
// Lee v1 o v2 (ver js/nucleo/modelo.js) y valida cada elemento contra el catálogo y la sala.
function cleanDoc(d) {
  omitidos = 0;
  const m = N.migrar(d, { kindDe }), src = m.doc, sala = src.sala;
  leidoFuturo = m.futuro;
  const aj = src.ajustes && typeof src.ajustes === 'object' ? src.ajustes : {};
  const out = { version: N.VERSION, title: String(src.title || '').slice(0, MAX.title), grid: src.grid !== false, sala,
    ajustes: { iso: ISOS.includes(+aj.iso) ? +aj.iso : 100, obturador: OBTURADORES.includes(+aj.obturador) ? +aj.obturador : 125 }, items: [] };
  src.items.slice(0, MAX.items).forEach(i => {
    const t = i && de(T, i.type); if (!t) { omitidos++; return; }
    const o = { id: out.items.length + 1, type: i.type, x: clamp(+i.x || 0, 0, sala.ancho), y: clamp(+i.y || 0, 0, sala.largo), z: i.z, rot: clamp(+i.rot || 0, -180, 180), tilt: i.tilt,
      s: clamp(+i.s || t.s, .5, 3), label: String(i.label == null ? '' : i.label).slice(0, MAX.label), detail: String(i.detail || '').slice(0, MAX.detail),
      beam: !!t.beam && i.beam !== false, len: t.beam ? clamp(+i.len || t.beam.len, 80, 600) : 0 };
    // Esquemas sin modelo (versiones anteriores) toman el de serie de cada tipo.
    if (i.type === 'camera') { o.model = de(CAM, i.model) ? i.model : CAM_DEF; ponerLente(o, i.lens, i.focal); o.apertura = OP.APERTURAS.includes(+i.apertura) ? +i.apertura : 5.6; }
    if (i.type === 'table') { o.model = de(MUEBLE, i.model) ? i.model : MUEBLE_DEF; if (i.fuente === 'programa' || typeof i.fuente === 'number') o.fuente = i.fuente; }
    if (i.type === 'subject') { o.pose = Object.hasOwn(POSES, i.pose) ? i.pose : 'pie'; if (i.rig && typeof i.rig === 'object') o.rig = PO.limpiar(i.rig, PO.dePose(o.pose)); o.estatura = clamp(Math.round(+i.estatura || 170), 80, 210); if (de(TONOS, i.piel)) o.piel = i.piel; if (Object.hasOwn(PERS, i.persona)) o.persona = i.persona; }
    if (conSoporte(o)) o.soporte = de(SOPORTES, i.soporte) ? i.soporte : soporteDef(o);
    if (esLuz(o)) o.pasos = clamp(Math.round((+i.pasos || 0) * 3) / 3, -7, 0);
    if (i.type === 'flash' && isFinite(+i.giro) && +i.giro) o.giro = clamp(Math.round(+i.giro), -180, 180);
    o.padre = i.padre == null ? null : i.padre; o._idViejo = i.id;
    if (TIPOS_LUZ.includes(i.type)) o.model = de(LUZ, i.model) && LUZ[i.model].tipo === i.type ? i.model : POR_TIPO[i.type];
    if (de(MODS, i.type)) o.mod = de(MODS[i.type], i.mod) ? i.mod : 'none';
    if (esOmni(o)) o.color = esHex(i.color) ? i.color.toLowerCase() : t.beam.color || COLOR_TUBO_DEF;
    else if (aceptaGel(o) && esHex(i.color)) o.color = i.color.toLowerCase();
    out.items.push(o);
  });
  // Los ids se renumeran al leer: «padre» apunta al id nuevo; si su mueble no está, queda en el piso.
  const nuevo = new Map(out.items.map(o => [o._idViejo, o.id]));
  out.items.forEach(o => {
    o.padre = o.padre != null && nuevo.has(o.padre) && nuevo.get(o.padre) !== o.id ? nuevo.get(o.padre) : null;
    if (typeof o.fuente === 'number') o.fuente = nuevo.has(o.fuente) ? nuevo.get(o.fuente) : 'programa';
    delete o._idViejo;
  });
  // Plan de tomas: cámara (id renumerado), focal y nota. Las tomas de cámaras que ya no están se omiten.
  out.natural = limpiarNatural(src.natural);
  out.resultado = limpiarResultado(src.resultado);
  out.plano = limpiarPlano(src.plano);
  out.humo = [0, .3, .6, 1].includes(+src.humo) ? +src.humo : 0;
  { const v = VA ? VA.limpiar(src.variantes, src.varActual) : { variantes: [], actual: 0 }; out.variantes = v.variantes; out.varActual = v.actual; }
  out.tomas = (Array.isArray(src.tomas) ? src.tomas : []).slice(0, 60).map(t => {
    const id = t && nuevo.get(t.cam), cam = id != null && out.items.find(o => o.id === id && o.type === 'camera');
    return cam ? { cam: id, focal: clamp(Math.round(+t.focal || cam.focal), 4, 2000), nota: String(t.nota || '').slice(0, 80) } : null;
  }).filter(Boolean);
  return out;
}
// El lente tiene que ser de la montura de la cámara; si no, el de serie de esa cámara.
function ponerLente(it, lens, focal) {
  const cam = camDe(it), l0 = de(LEN, lens);
  it.model = cam.id;
  it.lens = l0 && encaja(l0, cam) ? lens : cam.lente;
  const l = LEN[it.lens];
  it.focal = clamp(Math.round(+focal || l.def), l.min, l.max);
  return it;
}

/* ---------- Variantes de la luz (js/nucleo/variantes.js): A, B, C… con lo común compartido ---------- */
const VA = window.LightingDiagramVariantes;
const esDeLuz = it => !!T[it.type] && (esLuz(it) || !!T[it.type].panel);
// Guarda en la variante actual las luces que están en pantalla (con sus ids de ahora, que cleanDoc dejó ordenados).
function guardarVarianteActual() {
  if (!doc.variantes || !doc.variantes.length) return;
  const v = doc.variantes[doc.varActual]; if (!v) return;
  v.luces = JSON.parse(JSON.stringify(VA.separar(doc.items, esDeLuz).luces)); v.ajustes = Object.assign({}, doc.ajustes);
}
// Pone la variante k: lo común se queda, entran sus luces y su ISO/obturador. Pasa por cleanDoc como cualquier esquema.
function ponerVariante(k, sinHistorial) {
  if (!doc.variantes || !doc.variantes[k]) return;
  if (!sinHistorial) pushHist();
  guardarVarianteActual();
  const comunes = VA.separar(doc.items, esDeLuz).comunes, v = doc.variantes[k];
  const nuevo = Object.assign({}, JSON.parse(snapshot()), { items: VA.combinar(comunes, v.luces), ajustes: Object.assign({}, v.ajustes), varActual: k });
  doc = cleanDoc(nuevo); selId = null;
  guardarVarianteActual(); // con los ids que quedaron
}
function pintarVariantes() {
  const v = doc.variantes || [];
  $('f-variante').innerHTML = (v.length ? v : [{ nombre: 'A' }]).map((x, i) => `<option value="${i}">Variante ${esc(x.nombre)}</option>`).join('');
  $('f-variante').value = String(v.length ? doc.varActual : 0); $('b-var-comparar').disabled = v.length < 2 || modoVer;
}
$('f-variante').addEventListener('change', e => { const k = +e.target.value; if (!doc.variantes.length || k === doc.varActual) return; ponerVariante(k); syncAll(); marcar(true); toast('Variante ' + doc.variantes[k].nombre + '. La persona, la cámara y el set son los mismos en todas.', 3500); });
$('b-var-nueva').addEventListener('click', () => {
  if (!doc.variantes.length) doc.variantes = [{ nombre: 'A', luces: [], ajustes: Object.assign({}, doc.ajustes) }];
  if (doc.variantes.length >= VA.MAX) { toast(`Ya hay ${VA.MAX} variantes, el máximo. Borra una en «Comparar» para hacer otra.`, 4000); return; }
  pushHist(); guardarVarianteActual();
  // La nueva empieza como copia de la actual: se cambia a partir de ahí.
  const cur = doc.variantes[doc.varActual];
  doc.variantes.push({ nombre: VA.nombreNuevo(doc.variantes), luces: JSON.parse(JSON.stringify(cur.luces)), ajustes: Object.assign({}, cur.ajustes) });
  ponerVariante(doc.variantes.length - 1, true); syncAll(); marcar(true);
  toast('Variante ' + doc.variantes[doc.varActual].nombre + ' creada como copia. Cambia las luces y compáralas con «Comparar».', 4500);
});
// Comparar: cada variante con su planta, su lectura y sus luces, lado a lado. Se arma poniendo cada una sin tocar el historial.
function pintarComparar() {
  guardarVarianteActual();
  const antes = snapshot(), actual = doc.varActual, cartas = [];
  doc.variantes.forEach((v, k) => {
    ponerVariante(k, true);
    const lec = medir(), W = doc.sala.ancho, H = doc.sala.largo;
    const svgTxt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${scene(true)}</svg>`;
    const luces = doc.items.filter(esLuz).map(it => `${esc(it.label || nombreModelo(it))} · ${esc(FO.textoPotencia(it.pasos || 0, luzFoto(it).clase))}`);
    cartas.push(`<li class="var-carta${k === actual ? ' actual' : ''}"><div class="var-cab"><input type="text" maxlength="30" value="${esc(v.nombre)}" data-renombrar="${k}" aria-label="Nombre de la variante"><span>${k === actual ? 'en pantalla' : ''}</span></div>`
      + `<img alt="Planta de la variante ${esc(v.nombre)}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgTxt)}">`
      + `<p><strong>${lec ? esc(FO.textoF(lec.total)) : '—'}</strong> · ISO ${doc.ajustes.iso} · 1/${doc.ajustes.obturador}${lec && lec.proporcion ? ` · ${String(Math.round(lec.proporcion * 10) / 10).replace('.', ',')}:1` : ''}</p>`
      + `<small>${luces.length ? luces.join('<br>') : 'Sin luces'}</small>`
      + `<div class="pasos"><button type="button" class="boton chico" data-usar="${k}">Usar esta</button><button type="button" class="boton chico peligro" data-borrar-var="${k}"${doc.variantes.length < 2 ? ' disabled' : ''}>Borrar</button></div></li>`);
  });
  doc = JSON.parse(antes); doc.varActual = actual; ultimaLectura = medir();
  $('var-lista').innerHTML = cartas.join('');
}
$('b-var-comparar').addEventListener('click', () => { pintarComparar(); const d = $('variantes'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); });
$('variantes-cerrar').addEventListener('click', () => { const d = $('variantes'); if (d.close) d.close(); else d.removeAttribute('open'); syncAll(); });
$('var-lista').addEventListener('change', e => { const r = e.target.closest('[data-renombrar]'); if (!r) return; const v = doc.variantes[+r.dataset.renombrar]; if (!v) return; pushHist(); v.nombre = r.value.trim().slice(0, 30) || v.nombre; marcar(true); pintarVariantes(); });
$('var-lista').addEventListener('click', async e => {
  const u = e.target.closest('[data-usar]'), b = e.target.closest('[data-borrar-var]');
  if (u) { ponerVariante(+u.dataset.usar); syncAll(); marcar(true); const d = $('variantes'); if (d.close) d.close(); else d.removeAttribute('open'); }
  if (b) {
    const k = +b.dataset.borrarVar, v = doc.variantes[k]; if (!v || doc.variantes.length < 2) return;
    if (!await confirmar(`¿Borrar la variante ${v.nombre}? Se puede deshacer con Ctrl Z.`, 'Borrar')) return;
    pushHist();
    if (k === doc.varActual) { ponerVariante(k === 0 ? 1 : 0, true); }
    doc.variantes.splice(k, 1); if (doc.varActual > k) doc.varActual--;
    if (doc.variantes.length === 1) doc.variantes = []; // una sola ya no es variante
    marcar(true); syncAll(); if (doc.variantes.length > 1) pintarComparar(); else { const d = $('variantes'); if (d.close) d.close(); else d.removeAttribute('open'); }
  }
});

/* Imagen → JPEG en data: que no pase de «tope» caracteres (baja calidad y luego tamaño). Un esquema con fotos cabe en 512 KB. */
function comprimirImagen(im, lado, tope) {
  let k = Math.min(1, lado / Math.max(im.width, im.height)), q = .82, url = '';
  for (let i = 0; i < 12; i++) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    url = c.toDataURL('image/jpeg', q); if (url.length <= tope) return url;
    if (q > .5) q -= .1; else k *= .8;
  }
  return url.length <= tope ? url : null;
}

/* ---------- Plano del lugar como fondo de la planta: una imagen a escala debajo de todo ---------- */
// { img: JPEG en data:, ancho (cm reales que cubre la imagen), x, y (cm, esquina de arriba a la izquierda), rot (°), opacidad }
function limpiarPlano(p) {
  if (!p || typeof p !== 'object') return null;
  const img = typeof p.img === 'string' && p.img.length <= 300000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.img) ? p.img : null;
  if (!img) return null;
  const n = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d);
  return { img, ancho: n(p.ancho, 50, 20000, 1000), alto: n(p.alto, 50, 20000, 700), x: n(p.x, -20000, 20000, 0), y: n(p.y, -20000, 20000, 0), rot: n(p.rot, -180, 180, 0), opacidad: n(p.opacidad, .1, 1, .5) };
}
function planoSvg() {
  const p = doc.plano; if (!p) return '';
  return `<image href="${p.img}" x="${p.x}" y="${p.y}" width="${p.ancho}" height="${p.alto}" preserveAspectRatio="none" opacity="${p.opacidad}" transform="rotate(${p.rot} ${p.x + p.ancho / 2} ${p.y + p.alto / 2})" pointer-events="none"/>`;
}
function pintarPlano() {
  const p = doc.plano; $('pl-vacio').hidden = !!p; $('w-plano').hidden = !p;
  if (!p) return;
  $('pl-ancho').value = aMetros(p.ancho).replace('.', ','); $('pl-x').value = aMetros(p.x).replace('.', ','); $('pl-y').value = aMetros(p.y).replace('.', ',');
  $('pl-rot').value = p.rot; $('o-pl-rot').textContent = p.rot + '°'; $('pl-op').value = p.opacidad; $('o-pl-op').textContent = Math.round(p.opacidad * 100) + ' %';
  $('o-plano').textContent = `La imagen mide ${aMetros(p.ancho).replace('.', ',')} × ${aMetros(p.alto).replace('.', ',')} m en la planta.`;
}
const metrosA = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? Math.round(n * 100) : null; };
function cambiarPlano(f) { if (!doc.plano) return; pushHist(); f(doc.plano); doc.plano = limpiarPlano(doc.plano); changed(); pintarPlano(); }
$('pl-archivo').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const PP = window.LightingDiagramPlanoPdf, pdf = !!PP && PP.esPdf(f);
  if ((!pdf && !/^image\/(jpeg|png|webp|gif)$/.test(f.type)) || f.size > 40 * 1024 * 1024) { toast('No se agregó el plano. Elige un PDF o una imagen JPG, PNG o WebP de hasta 40 MB.', 6000); return; }
  if (pdf) {
    let r;
    try { toast('Abriendo el PDF…', 3000); r = await PP.primeraPagina(await f.arrayBuffer(), 2400); }
    catch (err) { anotarError(err); toast('No se pudo abrir el PDF. Prueba con otro, o guarda su página como imagen JPG o PNG.', 6000); return; }
    const img = comprimirImagen(r.canvas, 1600, 220000);
    if (!img) { toast('No se pudo leer el plano. Prueba con otra imagen JPG o PNG.', 5000); return; }
    const ancho = doc.sala.ancho, alto = Math.round(ancho * r.canvas.height / r.canvas.width);
    pushHist(); doc.plano = limpiarPlano({ img, ancho, alto, x: 0, y: 0, rot: 0, opacidad: .5 }); changed(); pintarPlano();
    toast((r.paginas > 1 ? `Plano puesto con la página 1 de ${r.paginas}. ` : 'Plano puesto. ') + 'Escribe cuánto mide de ancho en la realidad para que quede a escala.', 7000);
    return;
  }
  const u = URL.createObjectURL(f);
  try {
    const im = await cargarImagen(u), img = comprimirImagen(im, 1600, 220000);
    if (!img) throw new Error('muy grande');
    // De entrada cubre el ancho de la sala, con sus proporciones; luego se pone la medida real.
    const ancho = doc.sala.ancho, alto = Math.round(ancho * im.height / im.width);
    pushHist(); doc.plano = limpiarPlano({ img, ancho, alto, x: 0, y: 0, rot: 0, opacidad: .5 }); changed(); pintarPlano();
    toast('Plano puesto. Escribe cuánto mide de ancho en la realidad para que quede a escala.', 6000);
  } catch (err) { anotarError(err); toast('No se pudo leer el plano. Prueba con otra imagen JPG o PNG.', 5000); } finally { setTimeout(() => URL.revokeObjectURL(u), 2000); }
});
$('pl-ancho').addEventListener('change', e => { const v = metrosA(e.target.value); if (v == null) return pintarPlano(); cambiarPlano(p => { const k = v / p.ancho; p.ancho = v; p.alto = Math.round(p.alto * k); }); });
$('pl-x').addEventListener('change', e => { const v = metrosA(e.target.value); if (v == null) return pintarPlano(); cambiarPlano(p => { p.x = v; }); });
$('pl-y').addEventListener('change', e => { const v = metrosA(e.target.value); if (v == null) return pintarPlano(); cambiarPlano(p => { p.y = v; }); });
$('pl-rot').addEventListener('input', e => { if (!doc.plano) return; beginEdit(); doc.plano.rot = +e.target.value; $('o-pl-rot').textContent = e.target.value + '°'; changed(); });
$('pl-op').addEventListener('input', e => { if (!doc.plano) return; beginEdit(); doc.plano.opacidad = +e.target.value; $('o-pl-op').textContent = Math.round(e.target.value * 100) + ' %'; changed(); });
for (const id of ['pl-rot', 'pl-op']) $(id).addEventListener('change', () => endEdit());
$('pl-sala').addEventListener('click', () => {
  const p = doc.plano; if (!p) return; pushHist();
  // La sala toma el tamaño del plano (con su giro) y el plano queda en la esquina.
  const r = Math.abs(p.rot) * Math.PI / 180, w = Math.abs(p.ancho * Math.cos(r)) + Math.abs(p.alto * Math.sin(r)), h = Math.abs(p.ancho * Math.sin(r)) + Math.abs(p.alto * Math.cos(r));
  doc.sala = N.normalizarSala({ ancho: Math.round(w), largo: Math.round(h), alto: doc.sala.alto }, doc.sala);
  p.x = Math.round((doc.sala.ancho - p.ancho) / 2); p.y = Math.round((doc.sala.largo - p.alto) / 2);
  const movidos = N.acomodar(doc.items, doc.sala); syncSala(); changed(); pintarPlano();
  toast(_t(`Sala de ${N.textoSala(doc.sala)}, como el plano.`) + (movidos ? ' ' + _t(movidos === 1 ? 'Un elemento quedaba fuera y se acomodó.' : movidos + ' elementos quedaban fuera y se acomodaron.') : ''), 5000);
});
$('pl-quitar').addEventListener('click', () => { pushHist(); doc.plano = null; changed(); pintarPlano(); });

/* ---------- Foto del resultado (js/nucleo/exif.js): la foto final junto al esquema y sus datos de cámara ---------- */
const EX = window.LightingDiagramExif;
// { img: JPEG en data: (máx. 900 px), exif: { marca, modelo, lente, focal, f, exposicion, iso, flash, fecha } }
function limpiarResultado(r) {
  if (!r || typeof r !== 'object') return null;
  const img = typeof r.img === 'string' && r.img.length <= 400000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.img) ? r.img : null;
  const e = r.exif && typeof r.exif === 'object' ? r.exif : {}, tx = v => (typeof v === 'string' ? v.slice(0, 80) : null);
  const n = (v, a, b) => (typeof v === 'number' && isFinite(v) && v >= a && v <= b ? v : null);
  const exif = { marca: tx(e.marca), modelo: tx(e.modelo), lente: tx(e.lente), focal: n(e.focal, 1, 3000), f: n(e.f, .5, 128), exposicion: n(e.exposicion, 1 / 64000, 3600),
    iso: n(e.iso, 25, 409600), flash: typeof e.flash === 'boolean' ? e.flash : null, fecha: tx(e.fecha) };
  return img || Object.values(exif).some(v => v != null) ? { img, exif } : null;
}
const textoExif = e => [e.marca && e.modelo ? (e.modelo.toLowerCase().startsWith(e.marca.toLowerCase()) ? e.modelo : `${e.marca} ${e.modelo}`) : e.modelo, e.lente,
  e.focal ? Math.round(e.focal) + ' mm' : '', e.f ? 'f/' + String(e.f).replace('.', ',') : '', e.exposicion ? EX.textoExposicion(e.exposicion) : '', e.iso ? 'ISO ' + e.iso : '',
  e.flash == null ? '' : e.flash ? 'con flash' : 'sin flash', e.fecha || ''].filter(Boolean).join(' · ');
function pintarResultado() {
  const r = doc.resultado;
  $('r-vacio').hidden = !!r; $('w-resultado').hidden = !r;
  if (!r) return;
  $('r-img').hidden = !r.img; if (r.img && $('r-img').src !== r.img) $('r-img').src = r.img;
  $('r-exif').textContent = textoExif(r.exif) || 'La foto no trae datos de cámara (EXIF).';
  $('r-aplicar').hidden = !(r.exif.f || r.exif.iso || r.exif.exposicion || r.exif.focal || r.exif.modelo);
}
const cercano = (lista, v) => lista.reduce((a, b) => (Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a));
// Pone en la cámara del esquema lo que dice la foto: modelo (si está en el catálogo), lente por su rango focal, focal, f/, ISO y obturador.
function aplicarExif() {
  const e = doc.resultado && doc.resultado.exif; if (!e) return;
  const sel = selId == null ? null : byId(selId), cam = sel && sel.type === 'camera' ? sel : doc.items.find(i => i.type === 'camera');
  const hecho = [], falta = [];
  pushHist();
  if (cam) {
    const mod = e.modelo && Object.values(CAM).find(c => EX.claveModelo(c.nombre) === EX.claveModelo(e.modelo));
    if (mod) { if (mod.id !== cam.model) { cam.model = mod.id; ponerLente(cam, null); } hecho.push(mod.nombre); } else if (e.modelo) falta.push(`la cámara ${e.modelo} no está en el catálogo`);
    const rf = EX.rangoFocal(e.lente);
    if (rf) {
      const c = camDe(cam), cands = Object.values(LEN).filter(l => encaja(l, c) && l.min === Math.round(rf[0]) && l.max === Math.round(rf[1]));
      const marca = cands.find(l => e.lente.toLowerCase().includes(l.marca.toLowerCase())) || cands[0];
      if (marca) { ponerLente(cam, marca.id, e.focal || marca.def); hecho.push(marca.nombre); } else falta.push(`el lente ${e.lente} no está en el catálogo`);
    }
    if (e.focal) { const l = lenteDe(cam); cam.focal = clamp(Math.round(e.focal), l.min, l.max); hecho.push(Math.round(cam.focal) + ' mm'); }
    if (e.f) { cam.apertura = cercano(OP.APERTURAS, e.f); hecho.push('f/' + String(cam.apertura).replace('.', ',')); }
  } else falta.push('no hay cámara en el esquema');
  if (e.iso) { doc.ajustes.iso = cercano(ISOS, e.iso); hecho.push('ISO ' + doc.ajustes.iso); }
  if (e.exposicion) { doc.ajustes.obturador = cercano(OBTURADORES, 1 / e.exposicion); hecho.push('1/' + doc.ajustes.obturador); }
  syncAll(); marcar(true);
  toast((hecho.length ? 'Listo: ' + hecho.join(', ') + '.' : 'No había datos que usar.') + (falta.length ? ' Pendiente: ' + falta.join('; ') + '; elígelo a mano.' : ''), 7000);
}
$('r-archivo').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 60 * 1024 * 1024) { toast('No se agregó esa foto. Elige una JPG, PNG o WebP de menos de 60 MB.', 5000); return; }
  const u = URL.createObjectURL(f);
  try {
    const bytes = new Uint8Array(await f.slice(0, 256 * 1024).arrayBuffer()), exif = (f.type === 'image/jpeg' && EX.leer(bytes)) || {};
    const im = await cargarImagen(u), img = comprimirImagen(im, 900, 140000);
    pushHist(); doc.resultado = limpiarResultado({ img, exif });
    changed(); pintarResultado();
    toast(textoExif(doc.resultado.exif) ? 'Foto agregada. «Usar estos ajustes» pasa sus datos a la cámara del esquema.' : 'Foto agregada. No trae datos de cámara (EXIF): Lightroom o WhatsApp a veces los quitan.', 6000);
  } catch (err) { anotarError(err); toast('No se pudo leer la foto. Prueba con otra en JPG.', 5000); } finally { setTimeout(() => URL.revokeObjectURL(u), 2000); }
});
$('r-aplicar').addEventListener('click', aplicarExif);
$('r-quitar').addEventListener('click', () => { pushHist(); doc.resultado = null; changed(); pintarResultado(); });

/* ---------- Luz natural (js/nucleo/sol.js): el sol por lugar, fecha y hora, y lo que entra por cada ventana ---------- */
const SOL = window.LightingDiagramSol;
// Lo guardado en el esquema: { on, lat, lon, fecha 'AAAA-MM-DD', hora 'HH:MM', utc (horas), norte (grados) }.
function limpiarNatural(n) {
  if (!n || typeof n !== 'object') return null;
  const num = (v, a, b) => (v === '' || v == null || !isFinite(+v) ? null : clamp(+v, a, b));
  return { on: n.on === true, lat: num(n.lat, -90, 90), lon: num(n.lon, -180, 180), fecha: /^\d{4}-\d{2}-\d{2}$/.test(n.fecha) ? n.fecha : null,
    hora: /^\d{1,2}:\d{2}$/.test(n.hora) ? n.hora : '12:00', utc: num(n.utc, -12, 14) == null ? 0 : num(n.utc, -12, 14), norte: Math.round(num(n.norte, 0, 359) || 0) };
}
let solCache = { clave: '', v: null };
/** El sol de ahora en el esquema: { pos, r (rayos), dia, lux, kelvin } o null si la luz natural está apagada o le falta el lugar. */
function solActual() {
  const n = doc && doc.natural;
  if (!SOL || !n || !n.on || n.lat == null || n.lon == null || !n.fecha) return null;
  const clave = JSON.stringify(n); if (solCache.clave === clave) return solCache.v;
  const t = SOL.instante(n.fecha, n.hora, n.utc); if (!t) return null;
  const pos = SOL.posicion(t, n.lat, n.lon);
  const v = { pos, r: SOL.rayos(pos, n.norte), dia: SOL.dia(n.fecha, n.lat, n.lon, n.utc), lux: SOL.luxDirecto(pos.altura), kelvin: SOL.kelvinSol(pos.altura), cielo: SOL.cielo(pos.altura) };
  solCache = { clave, v }; return v;
}
const ventanaSol = it => ({ x: it.x, y: it.y, z: +it.z || 150, rot: it.rot, ancho: 2 * hit(it)[0] });
// Manchas de sol en el piso de la planta y la rosa con el norte y de dónde viene el sol.
function solSvg(W, H) {
  const sol = solActual(); if (!sol) return { piso: '', rosa: '' };
  const u = escalaUI();
  const piso = doc.items.filter(i => i.type === 'window').map(w => SOL.parche(ventanaSol(w), sol.r)).filter(Boolean)
    .map(pts => `<polygon points="${pts.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ')}" fill="${FO.kelvinAHex(sol.kelvin)}" fill-opacity=".35" stroke="#e0a100" stroke-opacity=".6" stroke-width="${u}" stroke-dasharray="${6 * u} ${4 * u}"/>`).join('');
  const n = doc.natural.norte * Math.PI / 180, cx = W - 70 * u, cy = 110 * u, R = 34 * u;
  const t = (sol.pos.azimut + doc.natural.norte) * Math.PI / 180, arriba = sol.pos.altura > 0;
  const rosa = `<g pointer-events="none"><circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff" fill-opacity=".85" stroke="#9aa1ad" stroke-width="${u}"/>`
    + `<path d="M${cx + Math.sin(n) * R * .9} ${cy - Math.cos(n) * R * .9} L${cx - Math.cos(n) * 5 * u} ${cy - Math.sin(n) * 5 * u} L${cx + Math.cos(n) * 5 * u} ${cy + Math.sin(n) * 5 * u} Z" fill="#1c1f24"/>`
    + `<text x="${cx + Math.sin(n) * (R + 11 * u)}" y="${cy - Math.cos(n) * (R + 11 * u) + 4 * u}" text-anchor="middle" font-family="${FF}" font-size="${11 * u}" font-weight="700" fill="#1c1f24">N</text>`
    + `<circle cx="${cx + Math.sin(t) * R}" cy="${cy - Math.cos(t) * R}" r="${7 * u}" fill="${arriba ? '#f2b400' : '#8a94a6'}" stroke="#fff" stroke-width="${1.5 * u}"/>`
    + `<text x="${cx}" y="${cy + R + 16 * u}" text-anchor="middle" font-family="${FF}" font-size="${10.5 * u}" fill="#5f6672">${esc(arriba ? 'Sol a ' + Math.round(sol.pos.altura) + '°' : 'Sol bajo el horizonte')}</text></g>`;
  return { piso, rosa };
}
// Luz directa del sol en la cara, como una luz más del fotómetro (una por ventana por la que entra y alcanza la cara).
function lucesSol(p) {
  const sol = solActual(); if (!sol || !(sol.lux > 0) || !p) return [];
  return doc.items.filter(i => i.type === 'window' && SOL.enHaz(p, ventanaSol(i), sol.r)).map(w => ({
    id: 'sol-' + w.id, x: p.x - sol.r.x * 100, y: p.y - sol.r.y * 100, z: p.z - sol.r.z * 100, rot: 0, tilt: 0, clase: 'cont', tipo: 'sol', omni: true, ang: 360, efic: 1, pasos: 0, potencia: sol.lux / 80 }));
}
function pintarNatural() {
  const n = doc.natural || {}, sol = solActual();
  $('n-on').checked = !!n.on; $('w-natural').hidden = !n.on;
  if (!n.on) return;
  $('n-fecha').value = n.fecha || ''; $('n-hora').value = n.hora || '12:00'; $('n-lat').value = n.lat == null ? '' : n.lat; $('n-lon').value = n.lon == null ? '' : n.lon;
  $('n-utc').value = String(n.utc || 0); $('n-norte').value = n.norte || 0; $('o-n-norte').textContent = (n.norte || 0) + '°';
  if (!sol) { $('o-natural').textContent = 'Escribe la latitud y la longitud del lugar (o usa «Mi ubicación») y la fecha.'; return; }
  const d = sol.dia, ventanas = doc.items.filter(i => i.type === 'window'), conSol = ventanas.filter(w => SOL.entra(ventanaSol(w), sol.r)).length;
  const p = puntoModelo(), enCara = p ? lucesSol(p).length : 0;
  $('o-natural').textContent = (sol.pos.altura > 0 ? `El sol está a ${Math.round(sol.pos.altura)}° de altura y viene ${SOL.rumbo(sol.pos.azimut).replace(/^el /, 'del ')} (${Math.round(sol.pos.azimut)}°), unos ${sol.kelvin} K.` : 'El sol está bajo el horizonte: por las ventanas entra poca luz.')
    + (d && d.salida ? ` Sale a las ${d.salida} y se pone a las ${d.puesta}; luz dorada hasta las ${d.doradaManana || '—'} y desde las ${d.doradaTarde || '—'}.` : '')
    + (ventanas.length ? ` Entra sol directo por ${conSol} de ${ventanas.length} ventana${ventanas.length === 1 ? '' : 's'}${enCara ? ' y le da en la cara al modelo' : ''}.` : ' Agrega una ventana para ver por dónde entra.');
  $('o-natural').textContent = _t($('o-natural').textContent);
}
function cambiarNatural(campo, valor) {
  pushHist();
  const n = doc.natural || (doc.natural = limpiarNatural({ on: true }));
  n[campo] = valor; doc.natural = limpiarNatural(n);
  changed(); pintarNatural();
}
$('n-on').addEventListener('change', e => {
  pushHist();
  if (e.target.checked && !doc.natural) {
    const h = new Date(), dd = v => String(v).padStart(2, '0');
    doc.natural = limpiarNatural({ on: true, fecha: `${h.getFullYear()}-${dd(h.getMonth() + 1)}-${dd(h.getDate())}`, hora: `${dd(h.getHours())}:${dd(h.getMinutes())}`, utc: -h.getTimezoneOffset() / 60 });
  } else if (doc.natural) doc.natural.on = e.target.checked;
  changed(); pintarNatural();
});
for (const [id, campo] of [['n-fecha', 'fecha'], ['n-hora', 'hora'], ['n-lat', 'lat'], ['n-lon', 'lon'], ['n-utc', 'utc']]) $(id).addEventListener('change', e => cambiarNatural(campo, e.target.value));
$('n-norte').addEventListener('input', e => { if (!doc.natural) return; beginEdit(); doc.natural.norte = +e.target.value; $('o-n-norte').textContent = e.target.value + '°'; changed(); pintarNatural(); });
$('n-norte').addEventListener('change', () => endEdit());
$('n-aqui').addEventListener('click', () => {
  if (!navigator.geolocation) { toast('Este equipo no da su ubicación. Escribe la latitud y la longitud (las ves en tu app de mapas).', 6000); return; }
  navigator.geolocation.getCurrentPosition(p => { cambiarNatural('lat', Math.round(p.coords.latitude * 1e4) / 1e4); cambiarNatural('lon', Math.round(p.coords.longitude * 1e4) / 1e4); },
    () => toast('No se pudo leer tu ubicación. Escribe la latitud y la longitud (las ves en tu app de mapas).', 6000), { timeout: 15000, maximumAge: 600000 });
});

/* ---------- Fotometría del esquema (js/nucleo/fotometria.js) ---------- */
// Es luz: todo lo que tiene haz menos la cámara (su «haz» es el encuadre).
const esLuz = it => !!T[it.type].beam && it.type !== 'camera';
const DESTELLO = new Set(['flash', 'strobe', 'softbox', 'umbrella', 'dish']);
function luzFoto(it) {
  const m = LUZ[it.model], md = modDe(it), cat = md && md.cat;
  const clase = DESTELLO.has(it.type) || (T[it.type].custom && !T[it.type].beam.omni) ? 'flash' : 'cont';
  const sol = it.type === 'window' ? solActual() : null;
  const potencia = m && m.potencia ? m.potencia : it.type === 'window' ? 40 * (sol ? sol.cielo : 1) : clase === 'flash' ? 200 : 60;
  const efic = cat ? (numOk(cat.perdida, -3, 6) ? FO.deperdida(cat.perdida) : FO.EFICIENCIA[cat.tipo]) : it.mod === 'softbox' || it.type === 'softbox' ? FO.EFICIENCIA.softbox
    : it.mod === 'card' ? FO.EFICIENCIA.tarjeta : it.type === 'umbrella' ? FO.EFICIENCIA.paraguas : it.type === 'dish' ? FO.EFICIENCIA.dish : 1;
  const h = haz(it);
  const fg = clase === 'flash' && m ? FO.gnDeFicha(FICHAS[m.id]) : null;
  return { id: it.id, x: it.x, y: it.y, z: +it.z || 0, rot: it.rot, tilt: it.tilt || 0, clase, potencia, gn: fg ? fg.gn : undefined, tipo: m ? m.tipo : it.type === 'window' ? 'panel' : 'cob',
    pasos: it.pasos || 0, ang: h.omni ? 360 : h.ang, omni: !!h.omni, efic };
}
// Dónde se mide: la cara del modelo elegido (o del primero). Altura según pose y estatura.
function puntoModelo() {
  const sel = selId == null ? null : byId(selId);
  const m = sel && sel.type === 'subject' ? sel : doc.items.find(i => i.type === 'subject');
  if (!m) return null;
  // Poses de la biblioteca o propias: se mide donde de verdad queda la cara.
  if (m.rig || !['pie', 'recargado', 'busto', 'sentado', 'acostado'].includes(m.pose || 'pie')) { const c = PO.cara(m, (PERS[m.persona] || {}).cuerpo, m.padre == null), a = -(m.rot || 0) * Math.PI / 180; return { id: m.id, x: m.x + c[0] * Math.cos(a) + c[2] * Math.sin(a), y: m.y - c[0] * Math.sin(a) + c[2] * Math.cos(a), z: (+m.z || 0) + c[1] }; }
  const e = m.estatura || 170, k = { pie: .92, recargado: .9, busto: .92, sentado: .44, acostado: .1 }[m.pose || 'pie'] || .92;
  return { id: m.id, x: m.x, y: m.y, z: (+m.z || 0) + e * k };
}
// Rebote del flash (js/nucleo/rebote.js): dónde pega el haz cuando la cabeza no apunta al modelo, la mancha y la luz que
// devuelve. Se calcula en cada cambio (al arrastrar también) y lo usan la planta, el 3D, el panel y el fotómetro.
const RB = window.LightingDiagramRebote;
let rebotesFlash = new Map();
function superficiesRebote() {
  return doc.items.filter(i => T[i.type].panel === 'reflector' || i.type === 'bg').map(i => i.type === 'bg'
    ? { tipo: 'fondo', id: i.id, x: i.x, y: i.y, z: +i.z || 0, rot: i.rot, ancho: 2 * hit(i)[0], alto: 268, color: '#c7ccd4' }
    : { tipo: 'reflector', id: i.id, x: i.x, y: i.y, z: +i.z || 0, rot: i.rot, radio: (T[i.type].half || 40) * i.s, color: esHex(i.color) ? i.color : null });
}
function calcularRebotes(p) {
  rebotesFlash = new Map(); if (!RB) return;
  const sup = superficiesRebote();
  for (const it of doc.items) if (esLuz(it) && articulado(it)) { const r = RB.rebote(luzFoto(it), doc.sala, sup, p, doc.ajustes, FO); if (r && !r.directo) rebotesFlash.set(it.id, r); else if (r) rebotesFlash.set(it.id, { directo: true }); }
}
const donde_ = r => (r.superficie === 'pared' ? 'la ' : 'el ') + r.nombre;
const pasosTxt = x => { const t = Math.round(x * 3) / 3, e = Math.floor(t + 1e-9), f = Math.round((t - e) * 3); return (e ? String(e) : f ? '' : '0') + (f ? (e ? ' ' : '') + (f === 1 ? '⅓' : '⅔') : ''); };
const metrosRebote = cm => (cm / 100).toFixed(cm < 1000 ? 1 : 0).replace('.', ',') + ' m';
/** Texto corto del rebote de un flash para el panel y las etiquetas. */
function textoRebote(it, largo) {
  const r = rebotesFlash.get(it.id); if (!r) return '';
  if (r.directo) return largo ? 'El modelo está dentro del haz: le llega luz directa, sin rebote.' : '';
  const donde = donde_(r);
  if (!largo) return `rebote en ${donde}${r.N > 0 ? ' · ' + FO.textoF(r.N) : ''}`;
  let t = `Pega en ${donde} a ${metrosRebote(r.distancia)}; la mancha mide ${metrosRebote(2 * r.radios[1])}${r.color !== '#ffffff' ? ' y tiñe la luz de su color' : ''}.`;
  if (r.N > 0 && isFinite(r.pasos)) t += ` Al modelo le llega ${FO.textoF(r.N)}: ${pasosTxt(Math.max(0, r.pasos))} pasos menos que apuntado directo (${FO.textoF(r.directoN)}).`;
  else if (r.N === 0) t += ' Desde ahí la luz no llega al modelo.';
  return t;
}
function medir() {
  const p = puntoModelo(), luces = doc.items.filter(esLuz).map(luzFoto).concat(lucesSol(puntoModelo()));
  calcularRebotes(p);
  if (!p || !luces.length) return null;
  // Lo que estorba entre cada luz y la cara: muebles, paredes falsas y otras personas (no el mueble donde está sentada ni donde está la luz).
  if (fisicaOn) for (const l of luces) { if (l.tipo === 'sol') continue; const lu = byId(l.id), m = modDe(lu) && modDe(lu).cat, yo = byId(p.id), vs = doc.items.filter(o => o.id !== p.id && o.id !== l.id && o.id !== yo.padre && o.id !== lu.padre && (dimsDe(o) || o.type === 'subject')).flatMap(volumenes); l.vis = FI.visible({ x: l.x, y: l.y, z: l.z, rot: l.rot, tilt: l.tilt, ancho: m ? m.ancho : 18, alto: m ? m.alto : 18 }, p, vs); }
  const cam = doc.items.find(i => i.type === 'camera');
  const rebotes = doc.items.filter(i => T[i.type].panel === 'reflector').map(r => ({ id: r.id, x: r.x, y: r.y, z: +r.z || 0, rot: r.rot, radio: (T[r.type].half || 40) * r.s, albedo: .7 }));
  // Lo que rebota en un reflector ya lo cuenta su propio cálculo (rebotes): aquí solo techo, paredes, piso y fondo.
  const extra = [...rebotesFlash].filter(([, r]) => r.e > 0 && r.superficie !== 'reflector').map(([id, r]) => ({ id, e: r.e, x: r.punto.x, y: r.punto.y, z: r.punto.z }));
  return Object.assign(FO.lectura(luces, p, doc.ajustes, cam ? { x: cam.x, y: cam.y, z: +cam.z || 0 } : null, rebotes, extra), { punto: p, luces });
}

/* ---------- Geometría de la luz (coordenadas del lienzo) ---------- */
const rad = g => g * Math.PI / 180;
const sum = (a, b) => [a[0] + b[0], a[1] + b[1]], res = (a, b) => [a[0] - b[0], a[1] - b[1]], por = (a, k) => [a[0] * k, a[1] * k];
const pp = (a, b) => a[0] * b[0] + a[1] * b[1], largo = a => Math.hypot(a[0], a[1]);
const uni = a => { const l = largo(a) || 1; return [a[0] / l, a[1] / l]; };
const girar = (a, g) => { const c = Math.cos(rad(g)), s = Math.sin(rad(g)); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; };
const angEntre = (a, b) => Math.acos(clamp(pp(uni(a), uni(b)), -1, 1));
const P = a => `${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
const mundo = (it, px, py) => sum([it.x, it.y], girar([px, py], it.rot));
const COLOR = { gAmber: '#f2a900', gBlue: '#4b7fb5', gSky: '#6fb3e8' };
const anguloCono = it => it.type === 'camera' ? anguloVision(it) : haz(it).ang;
const colorLuz = it => esOmni(it) ? it.color : (aceptaGel(it) && it.color) ? it.color : (haz(it).color || COLOR[haz(it).g]);

function cono(it) {
  if (haz(it).omni) return { it, L: it.len, h: Math.PI, omni: true, A: [it.x, it.y], d: [0, -1] };
  // Conos muy abiertos (150° o más) se dibujan como abanico: un cono triangular ya no sirve.
  if (anguloCono(it) >= 150) return { it, L: it.len, h: rad(anguloCono(it) / 2), sector: true, A: mundo(it, 0, -haz(it).front * it.s), d: girar([0, -1], it.rot) };
  const L = it.len, h = rad(anguloCono(it) / 2), w = Math.tan(h) * L, fy = -haz(it).front * it.s;
  return { it, L, h, A: mundo(it, 0, fy), B1: mundo(it, -w, fy - L), Q: mundo(it, 0, fy - L - L * .12), B2: mundo(it, w, fy - L),
    F: mundo(it, 0, fy - L), d: girar([0, -1], it.rot) };
}
const dentro = (p, k) => { if (k.omni || k.sector) { const v = res(p, k.A), dd = largo(v); return dd > 1 && dd <= k.L && (k.omni || angEntre(v, k.d) <= k.h); } const v = res(p, k.A), prof = pp(v, k.d); return prof > 1 && prof <= k.L && angEntre(v, k.d) <= k.h; };
function degradado(id, de, a, color, op0, op1 = .03) {
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${de[0].toFixed(1)}" y1="${de[1].toFixed(1)}" x2="${a[0].toFixed(1)}" y2="${a[1].toFixed(1)}"><stop offset="0" stop-color="${color}" stop-opacity="${op0}"/><stop offset="1" stop-color="${color}" stop-opacity="${op1}"/></linearGradient>`;
}

/* Qué le hace un reflector o difusor (m) a la luz (k): la sombra que deja detrás y la luz nueva. */
function golpe(k, m) {
  const tm = T[m.type], half = (tm.half || 40) * m.s, E1 = mundo(m, -half, 0), E2 = mundo(m, half, 0), lerp = t => sum(E1, por(res(E2, E1), t));
  const N = 120; let t1 = -1, t2 = -1;
  for (let i = 0; i <= N; i++) if (dentro(lerp(i / N), k)) { if (t1 < 0) t1 = i / N; t2 = i / N; }
  if (t1 < 0 || t2 - t1 < .03) return null;
  const P1 = lerp(t1), P2 = lerp(t2), M = lerp((t1 + t2) / 2);
  const sombra = `M${P(P1)} L${P(P2)} L${P(sum(P2, por(uni(res(P2, k.A)), 4000)))} L${P(sum(P1, por(uni(res(P1, k.A)), 4000)))} Z`;
  const esRefl = tm.panel === 'reflector';
  const resto = Math.max(k.L - ((k.omni || k.sector) ? largo(res(M, k.A)) : pp(res(M, k.A), k.d)), 0), alcance = Math.max(resto, k.L * (esRefl ? .75 : .6), 110);
  const e = uni(res(E2, E1)), n0 = [-e[1], e[0]], nLuz = pp(n0, res(k.A, E1)) > 0 ? n0 : por(n0, -1);
  let r1, r2, op;
  if (esRefl) {
    // Reflector de tela (blanco/5 en 1): no es un espejo. La luz sale sobre todo hacia donde apunta su cara,
    // con algo de brillo en la dirección de espejo, en un abanico suave de ±45° desde el tramo iluminado.
    const din = uni(res(M, k.A));                                   // dirección con la que llega la luz
    const espejo = res(din, por(nLuz, 2 * pp(din, nLuz)));          // rebote de espejo
    const c = uni(sum(por(espejo, .4), por(nLuz, .6)));             // dirección principal del rebote
    const lado = uni(res(P1, P2)), ab = rad(45);
    r1 = uni(sum(por(c, Math.cos(ab)), por(lado, Math.sin(ab)))); r2 = uni(sum(por(c, Math.cos(ab)), por(lado, -Math.sin(ab))));
    // Intensidad según el ángulo de llegada (coseno): de frente rebota fuerte; rasante, débil.
    op = .1 + .32 * Math.max(0, -pp(din, nLuz));
  } else {
    // Difusor: sale del otro lado mucho más abierta (fuente grande y suave) y con menos intensidad.
    const f = por(nLuz, -1), lado = uni(res(P1, P2)), a = rad(58);
    r1 = uni(sum(por(f, Math.cos(a)), por(lado, Math.sin(a)))); r2 = uni(sum(por(f, Math.cos(a)), por(lado, -Math.sin(a)))); op = .3;
  }
  const centro = uni(sum(r1, r2)), F1 = sum(P1, por(r1, alcance)), F2 = sum(P2, por(r2, alcance)), C = sum(M, por(centro, alcance * 1.15));
  return { sombra, forma: `M${P(P1)} L${P(P2)} L${P(F2)} Q${P(C)} ${P(F1)} Z`, de: M, a: sum(M, por(centro, alcance)), op };
}

// Abanico de luz: sector circular de radio L centrado en A, con apertura 2h hacia d.
function abanico(k, relleno, mask) {
  const g = k.h * 180 / Math.PI, S1 = sum(k.A, por(girar(k.d, -g), k.L)), S2 = sum(k.A, por(girar(k.d, g), k.L));
  return `<path d="M${P(k.A)} L${P(S1)} A${k.L} ${k.L} 0 ${g > 90 ? 1 : 0} 1 ${P(S2)} Z" fill="${relleno}"${mask}/>`;
}

/** Luz rebotada en la planta: se abre desde la mancha (fuente grande) hacia el modelo y un poco más allá. */
function abanicoRebote(x, y, p, r0, c) {
  const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d < 5) return '';
  const ux = dx / d, uy = dy / d, nx = -uy, ny = ux, L = d * 1.25, r1 = r0 + L * .45, f = (a, b) => `${a.toFixed(1)} ${b.toFixed(1)}`;
  const id = 'rb' + Math.round(x) + '_' + Math.round(y);
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + ux * L).toFixed(1)}" y2="${(y + uy * L).toFixed(1)}"><stop offset="0" stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>`
    + `<path d="M${f(x + nx * r0, y + ny * r0)}L${f(x + ux * L + nx * r1, y + uy * L + ny * r1)}L${f(x + ux * L - nx * r1, y + uy * L - ny * r1)}L${f(x - nx * r0, y - ny * r0)}Z" fill="url(#${id})"/>`;
}
/** Rebote de cada flash en la planta: la mancha donde pega, la línea del haz hasta ahí y de ahí al modelo, y lo que llega. */
function rebotesSvg() {
  if (!rebotesFlash.size) return '';
  const u = escalaUI(), p = ultimaLectura && ultimaLectura.punto; let out = '';
  for (const [id, r] of rebotesFlash) {
    const it = byId(id); if (!it || r.directo) continue;
    const c = r.color !== '#ffffff' ? r.color : colorLuz(it), x = r.punto.x, y = r.punto.y, vertical = Math.abs(r.normal.z) > .7;
    // Techo o piso: la elipse completa vista desde arriba. Pared, reflector o fondo: la mancha queda de canto, a lo largo de la superficie.
    let rx, ry, ang;
    if (vertical) { rx = r.radios[1]; ry = r.radios[0]; ang = Math.atan2(r.eje.y, r.eje.x) * 180 / Math.PI; }
    else { const tg = [-r.normal.y, r.normal.x], horiz = Math.hypot(r.eje.x, r.eje.y) > .7; rx = horiz ? r.radios[1] : r.radios[0]; ry = 5 * u; ang = Math.atan2(tg[1], tg[0]) * 180 / Math.PI; }
    // Rótulo: en el techo o el piso, a un lado de la mancha (a la izquierda si no cabe); en una pared, hacia dentro de la sala.
    let lx, ly, ancla;
    if (vertical) { const izq = x + rx + 230 * u > doc.sala.ancho; lx = izq ? x - rx - 10 * u : x + rx + 10 * u; ly = y + 4 * u; ancla = izq ? 'end' : 'start'; }
    else { lx = x + r.normal.x * 16 * u; ly = y + r.normal.y * 18 * u + 4 * u; ancla = r.normal.x < -.3 ? 'end' : r.normal.x > .3 ? 'start' : 'middle'; }
    out += `<g class="rebote" pointer-events="none"><line x1="${it.x.toFixed(1)}" y1="${it.y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${c}" stroke-width="${1.6 * u}" stroke-dasharray="${6 * u} ${5 * u}" opacity=".9"/>`
      + (p && r.N > 0 ? abanicoRebote(x, y, p, Math.min(r.radios[0], 120), c) : '')
      + `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${Math.max(4 * u, rx).toFixed(1)}" ry="${Math.max(4 * u, ry).toFixed(1)}" transform="rotate(${ang.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${c}" fill-opacity=".38" stroke="${c}" stroke-width="${1.4 * u}" stroke-dasharray="${4 * u} ${3 * u}"/>`
      + `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${ancla}" font-family="${FF}" font-size="${12 * u}" font-weight="600" fill="#1c1f24" paint-order="stroke" stroke="#fff" stroke-width="${3 * u}">${esc('Rebote en ' + donde_(r) + (r.N > 0 ? ' · ' + FO.textoF(r.N) + (isFinite(r.pasos) ? ' (−' + pasosTxt(Math.max(0, r.pasos)) + ')' : '') : ''))}</text></g>`;
  }
  return out;
}
function luces() {
  let defs = '', directos = '', nuevas = '';
  const mods = doc.items.filter(i => T[i.type].panel);
  for (const it of doc.items) {
    const t = T[it.type]; if (!t.beam || !it.beam) continue;
    // Flash que rebota: en la planta el haz llega hasta la mancha (lo que avanza a lo largo del piso), no a todo su largo.
    const rb = rebotesFlash.get(it.id), corto = rb && !rb.directo ? Object.assign({}, it, { len: Math.max(20, Math.min(it.len, Math.hypot(rb.punto.x - it.x, rb.punto.y - it.y) - haz(it).front * it.s)) }) : it;
    const k = cono(corto), color = colorLuz(it), sombras = [];
    defs += k.omni || k.sector
      ? `<radialGradient id="lz${it.id}" gradientUnits="userSpaceOnUse" cx="${k.A[0].toFixed(1)}" cy="${k.A[1].toFixed(1)}" r="${k.L}"><stop offset="0" stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}" stop-opacity=".03"/></radialGradient>`
      : degradado('lz' + it.id, k.A, k.F, color, haz(it).op != null ? haz(it).op : .5, .04);
    // La cámara no es luz: su cono (encuadre) no rebota ni se difumina.
    if (it.type !== 'camera') for (const m of mods) {
      const g = golpe(k, m); if (!g) continue;
      sombras.push(g.sombra);
      const id = `lz${it.id}m${m.id}`;
      defs += degradado(id, g.de, g.a, color, g.op);
      nuevas += `<path d="${g.forma}" fill="url(#${id})"/>`;
    }
    let mask = '';
    if (sombras.length) {
      defs += `<mask id="mk${it.id}" maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="9200" height="8800"><rect x="-4000" y="-4000" width="9200" height="8800" fill="#fff"/>${sombras.map(s => `<path d="${s}" fill="#000"/>`).join('')}</mask>`;
      mask = ` mask="url(#mk${it.id})"`;
    }
    directos += k.omni
      ? `<circle cx="${k.A[0].toFixed(1)}" cy="${k.A[1].toFixed(1)}" r="${k.L}" fill="url(#lz${it.id})"${mask}/>`
      : k.sector ? abanico(k, `url(#lz${it.id})`, mask)
      : `<path d="M${P(k.A)} L${P(k.B1)} Q${P(k.Q)} ${P(k.B2)} Z" fill="url(#lz${it.id})"${mask}/>`;
  }
  return `<defs>${defs}</defs><g pointer-events="none">${directos}${nuevas}</g>`;
}

/* ---------- Dibujo ---------- */
const hit = it => {
  if (it.type === 'note') return [Math.max(45, (it.label.length * 7.4 + 24) / 2), 17];
  const h = cajaDe(it); return [h[0] * it.s, h[1] * it.s];
};
let chocan = new Set();
function itemSvg(it, sel) {
  const t = T[it.type], [hw, hh] = hit(it);
  let body;
  if (it.type === 'note') {
    body = `<rect x="${-hw}" y="-17" width="${hw * 2}" height="34" rx="6" fill="#fff4c2" stroke="#c9a400" stroke-width="1.6"/><text text-anchor="middle" y="5" font-family="${FF}" font-size="14" fill="#3b3200">${esc(it.label || 'Nota')}</text>`;
  } else body = `<g transform="scale(${it.s})">${figura(t, it)}</g>`;
  const rot = it.type === 'note' ? 0 : it.rot;
  const selAttr = sel ? ` stroke="#f2a900" stroke-width="2.5" stroke-dasharray="7 5"` : chocan.has(it.id) ? ` stroke="#e5484d" stroke-width="2.5" stroke-dasharray="4 4"` : '';
  return `<g data-id="${it.id}" transform="translate(${it.x} ${it.y}) rotate(${rot})">${body}<rect x="${-hw - 4}" y="${-hh - 4}" width="${hw * 2 + 8}" height="${hh * 2 + 8}" rx="8" fill="transparent"${selAttr}/></g>`;
}
/* Mapa de luz: a la altura de la cara del modelo, cuánto más o menos luz hay que en el modelo (en pasos).
   verde = igual · amarillo/rojo = +1/+2 pasos · cian/azul = −1/−2 pasos. */
let verMapa = false, ultimaLectura = null;
try { verMapa = localStorage.getItem('lighting-diagram:mapa') === '1'; } catch (_) { }
function mapaLuz(W, H) {
  const lec = ultimaLectura; if (!lec || !(lec.total > 0)) return '';
  const ref = lec.total * lec.total, z = lec.punto.z, paso = Math.max(25, Math.round(Math.max(W, H) / 40 / 5) * 5);
  const COLS = [[-3, '#1e3a8a'], [-2, '#2563eb'], [-1, '#06b6d4'], [0, '#22c55e'], [1, '#eab308'], [2, '#f97316'], [3, '#dc2626']];
  let out = '';
  for (let y = 0; y < H; y += paso) for (let x = 0; x < W; x += paso) {
    const p = { x: x + paso / 2, y: y + paso / 2, z };
    const e = lec.luces.reduce((s, l) => s + FO.energia(l, p, doc.ajustes), 0);
    if (!(e > 0)) continue;
    const ev = Math.max(-3, Math.min(3, Math.round(Math.log2(e / ref))));
    if (ev <= -3 && e / ref < 1 / 16) continue;
    out += `<rect x="${x}" y="${y}" width="${paso}" height="${paso}" fill="${COLS.find(c => c[0] === ev)[1]}"/>`;
  }
  return `<g opacity=".28" pointer-events="none">${out}</g>`;
}
// Textos y trazos de la interfaz crecen con la sala para que se lean igual en un foro grande.
const escalaUI = () => Math.max(doc.sala.ancho / 1200, doc.sala.largo / 800, .5);
function labelSvg(it) {
  if (it.type === 'note') return '';
  const padre = it.padre != null ? byId(it.padre) : null;
  const lec = it.type === 'subject' && ultimaLectura && ultimaLectura.punto.id === it.id ? `≈ ${FO.textoF(ultimaLectura.total)} · ISO ${doc.ajustes.iso} · 1/${doc.ajustes.obturador}` : '';
  const extra = it.type === 'subject' && (it.rig || (it.pose || 'pie') !== 'pie') ? `${textoPose(it)} · ${metrosTxt(it.estatura || 170)}`
    : it.soporte && !['pie', 'tripode'].includes(it.soporte) && !padre ? 'en ' + SOPORTES[it.soporte] : '';
  const nCams = it.type === 'camera' ? doc.items.filter(i => i.type === 'camera').length : 0;
  const lines = [nCams > 1 ? `CAM ${numCam(it)} · ${it.label}` : it.label, it.type === 'camera' ? textoLente(it) : lineaLuz(it), lec, extra, padre ? `▲ sobre ${padre.label || nombreModelo(padre)} · ${metrosTxt(it.z || 0)}` : '', it.detail].filter(Boolean);
  if (!lines.length) return '';
  const u = escalaUI();
  const w = Math.max(...lines.map((l, i) => l.length * (i ? 6 : 7.2))) + 20, h = 9 + lines.length * 14;
  const [, hh] = hit(it);
  const txt = lines.map((l, i) => `<text x="0" y="${15 + i * 14}" text-anchor="middle" font-family="${FF}" font-size="${i ? 11 : 12.5}" font-weight="${i ? 400 : 600}" letter-spacing="${i ? 0 : -.1}" fill="${i ? '#5b6270' : '#1c1f24'}">${esc(l)}</text>`).join('');
  // Cosas apiladas: la etiqueta de cada nivel va debajo de la del que tiene abajo (si no, se enciman).
  let nivel = 0, baseY = it.y + hh, q = it;
  while (q.padre != null && nivel < 6) { const pa = byId(q.padre); if (!pa) break; nivel++; baseY = Math.max(baseY, pa.y + hit(pa)[1]); q = pa; }
  const dy = nivel ? nivel * 58 * u : 0;
  return `<g pointer-events="none" transform="translate(${it.x} ${baseY + 10 * u + dy}) scale(${u})"><rect x="${-w / 2}" y="0" width="${w}" height="${h}" rx="3" fill="#fff" fill-opacity=".95" stroke="#dfe2e6"/><rect x="${-w / 2}" y="0" width="2.5" height="${h}" fill="#2a2d33" opacity=".75"/>${txt}</g>`;
}
/* La planta es la sala vista desde arriba: 1 unidad = 1 cm. Cuadrícula de 50 cm con líneas más marcadas cada metro. */
// La planta para exportar (PNG, ficha, comparar) es texto SVG que no pasa por la página: sus rótulos se traducen aquí.
const desEsc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const svgEnIdioma = x => (IDI.actual === 'es' ? x : x.replace(/>([^<>]*\p{L}[^<>]*)</gu, (m, t) => '>' + esc(_t(desEsc(t))) + '<'));
function scene(exp) { const x = scene_(exp); return exp ? svgEnIdioma(x) : x; }
function scene_(exp) {
  const W = doc.sala.ancho, H = doc.sala.largo, u = escalaUI();
  const date = new Date().toLocaleDateString(LOCAL, { day: 'numeric', month: 'long', year: 'numeric' });
  const fina = W <= 1500 && H <= 1500 ? `<pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#e9ecf0" stroke-width="${u}"/></pattern>` : '';
  const defs = `<defs>${fina}<pattern id="grid1m" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#d9dde3" stroke-width="${1.3 * u}"/></pattern><clipPath id="recorte-sala"><rect width="${W}" height="${H}"/></clipPath></defs>`;
  const cuad = doc.grid ? (fina ? `<rect width="${W}" height="${H}" fill="url(#grid)"/>` : '') + `<rect width="${W}" height="${H}" fill="url(#grid1m)"/>` : '';
  const paredes = `<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#9aa1ad" stroke-width="${4 * u}"/>`;
  // Rótulo de plano: título, y debajo una línea fina con fecha y medidas.
  const head = `<g pointer-events="none" transform="scale(${u})"><text x="34" y="54" font-family="${FF}" font-size="24" font-weight="600" letter-spacing="-.4" fill="#1c1f24">${esc(doc.title || 'Esquema de iluminación')}</text><line x1="34" y1="66" x2="94" y2="66" stroke="#1c1f24" stroke-width="2"/><text x="34" y="84" font-family="${FF}" font-size="11.5" letter-spacing=".6" fill="#7a808c">${esc(_t(`ESQUEMA DE ILUMINACIÓN · ${date} · SALA ${N.textoSala(doc.sala)}`).toUpperCase())}</text></g>`;
  // Escala gráfica de 1 m abajo a la derecha.
  const regla = `<g pointer-events="none" transform="translate(${W - 24 * u - 100} ${H - 22 * u})"><path d="M0 0H100M0 ${-6 * u}V${6 * u}M100 ${-6 * u}V${6 * u}" stroke="#6b7280" stroke-width="${2 * u}" fill="none"/><text x="50" y="${-10 * u}" text-anchor="middle" font-family="${FF}" font-size="${12 * u}" fill="#6b7280">1 m</text></g>`;
  ultimaLectura = medir();
  const sol = solSvg(W, H);
  // Haces y mapa de luz recortados a la sala (no se salen del papel).
  return defs + `<rect width="${W}" height="${H}" fill="#fff"/>` + `<g clip-path="url(#recorte-sala)">${planoSvg()}</g>` + cuad + `<g clip-path="url(#recorte-sala)">${sol.piso}${verMapa ? mapaLuz(W, H) : ''}${luces()}${rebotesSvg()}</g>` + paredes + head + regla + sol.rosa +
    (chocan = exp ? new Set() : Ap.choques(doc.items, dimsDe), '') +
    doc.items.map(i => itemSvg(i, !exp && i.id === selId)).join('') + doc.items.map(labelSvg).join('');
}
const render = () => { svg.setAttribute('viewBox', vistaBox()); svg.innerHTML = scene(false); pintarFotometro(); pintarRebote(); if (typeof pintarTomas === 'function') pintarTomas(); render3d(); };

/* ---------- Vista 3D (js/vista3d/escena.js + vendor/three.min.js, que se carga solo al abrirla) ---------- */
// Lo que la vista 3D necesita de cada elemento, con los mismos cálculos que la planta.
// Info para el 3D + la etiqueta flotante (nombre y una línea más), ya escapadas.
function info3d(it) {
  const o = info3dBase(it);
  if (it.type !== 'note') {
    const nC = it.type === 'camera' ? doc.items.filter(i => i.type === 'camera').length : 0;
    const lec = it.type === 'subject' && ultimaLectura && ultimaLectura.punto.id === it.id ? '≈ ' + FO.textoF(ultimaLectura.total) : '';
    const reb = articulado(it) ? textoRebote(it) : '', sub = it.type === 'camera' ? textoLente(it) : lec || [lineaLuz(it), reb].filter(Boolean).join(' · ');
    o.etiqueta = { t: esc(nC > 1 ? `CAM ${numCam(it)} · ${it.label || nombreModelo(it)}` : it.label || nombreModelo(it)), s: esc(sub || '') };
  }
  return o;
}
// Pasos de luz con que saldría la foto (para verla por la cámara): lo que pide la lectura contra la f/ de la cámara.
// En el 3D la luz más fuerte vale 1, así que se descuenta cuánto suman entre todas.
function expoDe(it) {
  const l = ultimaLectura; if (!l || !(l.total > 0)) return null;
  const mias = l.porLuz.map(x => x.N * x.N), suma = mias.reduce((a, b) => a + b, 0), max = Math.max(...l.porLuz.map(x => x.libre * x.libre), 1e-9);
  return OP.pasosExposicion(it.apertura || 5.6, l.total) - Math.log2(Math.max(.02, suma / max));
}
function info3dBase(it) {
  const t = T[it.type], o = { hit: hit(it) };
  o.soporte = it.soporte; o.techo = doc.sala.alto;
  if (it.type === 'camera') { const a = OP.angulos(camDe(it).sensor, it.focal); return Object.assign(o, { figura: 'camera', equipo: { id: camDe(it).id, lente: lenteDe(it) && lenteDe(it).id }, fov: a.h, fovV: a.v, focal: it.focal, num: numCam(it), apertura: it.apertura || 5.6, expo: expoDe(it) }); }
  if (it.type === 'subject') return Object.assign(o, { figura: 'subject', pose: it.pose, rig: it.rig, base: it.padre != null && byId(it.padre) && dimsDe(byId(it.padre)) ? Ap.tope(byId(it.padre), dimsDe(byId(it.padre))) : undefined, estatura: it.estatura, piel: TONOS[it.piel], persona: it.persona });
  if (t.panel) return Object.assign(o, { figura: t.panel, mitad: (t.half || 40) * it.s });
  const padre = it.padre != null ? byId(it.padre) : null;
  if (padre && dimsDe(padre)) o.base = Ap.tope(padre, dimsDe(padre));
  if (it.type === 'table') return Object.assign(o, { figura: 'mueble', mueble: Object.assign({}, dimsDe(it), { id: muebleDe(it).id, familia: muebleDe(it).familia }), fuente: muebleDe(it).familia === 'monitor' ? (it.fuente == null ? 'programa' : it.fuente) : null });
  if (['subject', 'bg', 'note'].includes(it.type)) return Object.assign(o, { figura: it.type });
  if (!t.beam) return Object.assign(o, { figura: 'object' });
  let figura = conSoftbox(it) ? 'softbox' : t.custom ? 'strobe' : it.type, tam;
  const cat = modDe(it) && modDe(it).cat;
  if (cat) {
    const F = { softbox: 'softbox', strip: 'softbox', octa: 'softbox', parabolico: 'softbox', dish: 'dish', paraguas: 'umbrella', linterna: 'linterna' };
    if (F[cat.tipo]) { figura = F[cat.tipo]; tam = { ancho: cat.ancho, alto: cat.alto, prof: cat.prof, lados: cat.tipo === 'octa' ? 8 : cat.tipo === 'parabolico' ? 16 : 4 }; }
  }
  // Modelo 3D del equipo: la luz elegida con su modificador; las luces genéricas (softbox, sombrilla, plato) llevan uno de serie.
  const mg = { softbox: { tipo: 'softbox', ancho: 60, alto: 60, prof: 45 }, umbrella: { tipo: 'paraguas', ancho: 105, alto: 105, prof: 35 }, dish: { tipo: 'dish', ancho: 55, alto: 55, prof: 18 } };
  const mod = cat ? { id: cat.id, tipo: cat.tipo, ancho: cat.ancho, alto: cat.alto, prof: cat.prof, haz: cat.haz, montura: cat.montura } : mg[figura] || null;
  if (it.type !== 'window' && !t.custom) o.equipo = { id: it.model, tipo: MODS[it.type] || LUZ[it.model] ? it.type : 'strobe', mod };
  Object.assign(o, { figura, tam, color: colorLuz(it), haz: { ang: haz(it).ang, omni: !!haz(it).omni }, ancho: 2 * o.hit[0], luz: luz3d(it) });
  if (it.type === 'window') { const sol = solActual(); if (sol && SOL.entra(ventanaSol(it), sol.r)) o.sol = solVentana3d(it, sol); }
  { const r = rebotesFlash.get(it.id), p = ultimaLectura && ultimaLectura.punto; if (r && !r.directo) o.rebote = { punto: r.punto, distancia: r.distancia, normal: r.normal, eje: r.eje, radios: r.radios, color: r.color !== '#ffffff' ? r.color : colorLuz(it), hacia: p && r.N > 0 ? { x: p.x, y: p.y, z: p.z } : null, fuerza: Math.min(1, Math.max(.15, r.N / Math.max(1, r.directoN))) }; }
  return o;
}
// El haz de sol por la ventana en el 3D: dirección (x, z de la planta → x, z; altura → y), color y fuerza contra las demás luces.
function solVentana3d(it, sol) {
  const lec = ultimaLectura, aj = doc.ajustes;
  const mias = lec ? lec.porLuz.map(x => x.libre * x.libre) : [], max = Math.max(...mias, 1e-9);
  const e = sol.lux * (1 / (aj.obturador || 125)) * (aj.iso || 100) / 250;
  const p = lec && lec.punto, dist = p ? Math.max(50, Math.hypot(it.x - p.x, it.y - p.y, (+it.z || 0) - p.z)) : 250;
  return { dir: [sol.r.x, sol.r.z, sol.r.y], color: FO.kelvinAHex(sol.kelvin), rel: lec ? Math.min(4, Math.max(.3, e / max)) : 1, dist };
}
// Luz real en 3D: cuánto aporta cada luz en el modelo (de la última lectura) y a qué distancia está.
function luz3d(it) {
  const lec = ultimaLectura;
  if (!lec) return { rel: .5, dist: 300, sombra: false, humo: +doc.humo || 0 };
  const mias = lec.porLuz.map(x => x.libre * x.libre), max = Math.max(...mias, 1e-9), i = lec.porLuz.findIndex(x => x.id === it.id);
  if (i < 0) return null;
  const orden = mias.slice().sort((a, b) => b - a), p = lec.punto;
  const dist = Math.max(30, Math.hypot(it.x - p.x, it.y - p.y, (+it.z || 0) - p.z));
  // Luces que casi no llegan al modelo (fondo, contra) igual se ven: mínimo 15 % para que iluminen su zona.
  return { rel: Math.max(.15, mias[i] / max), dist, sombra: mias[i] >= orden[Math.min(5, orden.length - 1)], humo: +doc.humo || 0 };
}
let modoLuz = 'set';
try { if (localStorage.getItem('lighting-diagram:luz3d') === 'trabajo') modoLuz = 'trabajo'; } catch (_) { }
let vista = '3d', v3d = null, cargando3d = null;
// Lo que se movió, giró o subió en el 3D se aplica al esquema (con lo que tenga encima) y se puede deshacer.
function soltar3d(id, d) {
  const it = byId(id); if (!it || modoVer) return;
  pushHist();
  if (d.dx != null) { Ap.moverConCarga(doc.items, it, d.dx, d.dy); soltarAqui(it); }
  if (d.drot != null) { if (dimsDe(it)) Ap.girarCarga(doc.items, it, d.drot); it.rot = Math.round(((it.rot + d.drot + 540) % 360) - 180); }
  if (d.dz != null) { const z0 = +it.z || 0; it.z = clamp(Math.round(z0 + d.dz), 0, doc.sala.alto); if (dimsDe(it)) Ap.subirCarga(doc.items, dimsDe, it, it.z - z0); }
  gravedad(); selId = id; changed(); syncPanel(); ponerTab('elemento');
}
let verEtiquetas = true;
try { verEtiquetas = localStorage.getItem('lighting-diagram:etiquetas') !== '0'; } catch (_) { }
try { const v = localStorage.getItem('lighting-diagram:vista'); if (['2d', '3d', 'ambas'].includes(v)) vista = v; } catch (_) { }
function cargarScript(src) {
  return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error(src)); document.head.appendChild(s); });
}
function msg3d(texto) { const m = $('v3d-msg'); m.textContent = texto || ''; m.hidden = !texto; }
function abrir3d() {
  if (v3d || cargando3d) return cargando3d;
  msg3d('Cargando la vista 3D…');
  // three.js y las texturas (texturas/texturas.js, CC0) se cargan juntas al abrir el 3D; sin texturas, se usan las generadas.
  const tex = window.LightingDiagramTexturas ? Promise.resolve() : cargarScript('texturas/texturas.js').catch(() => null);
  cargando3d = Promise.all([window.THREE ? Promise.resolve() : cargarScript('vendor/three.min.js'), tex]).then(() => {
    if (!window.LightingDiagram3D) throw new Error('js/vista3d/escena.js');
    v3d = window.LightingDiagram3D.crear($('v3d'), { modoLuz, calidad: $('f-calidad').value, alSeleccionar: id => select(id == null ? null : id),
      alPosar: (id, rig, fin) => { const it = byId(id); if (!it) return; ponerRigDirecto(it, rig, fin); }, alElegirArticulacion: a => { artSel = a; const it = personaSel(); $('f-art').value = a; if (it) pintarControles(it); },
      limitar: (id, x, y, dx, dy) => { const it = byId(id); return it ? limitar(it, x, y, dx, dy) : { dx, dy }; },
      etiquetas: verEtiquetas, cargaDe: id => [id, ...Ap.descendientes(doc.items, id)], alSoltar: soltar3d,
      alCambiarMulti: est => { estadoMulti = est; enviarSalida(); }, alPerderContexto: rearmar3d, get soloVer() { return modoVer; } });
    msg3d(''); render3d(); verRig(); if (zonasOn && v3d.zonas) { v3d.zonas(pintarZonas); $('b-zonas').setAttribute('aria-pressed', 'true'); }
  }).catch(e => {
    cargando3d = null;
    $('papel').hidden = false; // sin 3D, la planta queda a la vista aunque se haya elegido «3D»
    msg3d(e && e.message === 'sin-webgl'
      ? 'Este navegador o equipo no tiene el 3D (WebGL) activo. La planta 2D funciona igual. Prueba con otro navegador o activa la aceleración por hardware.'
      : 'No se pudo cargar la vista 3D (' + ((e && e.message) || 'error') + '). La planta 2D funciona igual; para revisar el equipo usa Ayuda → Probar este equipo.');
  });
  return cargando3d;
}
// La gráfica soltó el contexto de WebGL. Si vuelve en 3 s, la vista se rearma sola (escena.js); si no, se tira y se arma
// otra con un contexto nuevo (una vez cada 5 s como mucho).
let rearmando = 0;
function rearmar3d() {
  anotarError(new Error('3D: la gráfica soltó el contexto de WebGL; se vuelve a armar la vista'));
  if (rearmando) return; rearmando = 1; msg3d('La gráfica soltó la vista 3D. Se vuelve a armar…');
  setTimeout(() => {
    if (v3d && !v3d.perdido) { msg3d(''); setTimeout(() => { rearmando = 0; }, 5000); return; }
    const viejo = v3d; v3d = null; cargando3d = null;
    try { if (viejo) viejo.destruir(); } catch (_) { }
    const p = vista !== '2d' ? abrir3d() : null;
    Promise.resolve(p).finally(() => setTimeout(() => { rearmando = 0; }, 5000));
  }, 3000);
}
function render3d() {
  if (camVista != null && !byId(camVista)) verCamara(null); // se borró la cámara
  if (v3d && vista !== '2d') { v3d.actualizar(doc, selId, info3d); if (porCaer.length) v3d.caer(porCaer); } porCaer = [];
  enviarSalida();
}
function ponerVista(v) {
  vista = v; try { localStorage.setItem('lighting-diagram:vista', v); } catch (_) { }
  $('lienzos').dataset.vista = v; document.querySelector('.app-centro').dataset.vista = v;
  $('v3d').hidden = v === '2d'; $('papel').hidden = v === '3d'; $('f-calidad').hidden = false;
  if (v === '2d' && multiOn) ponerMulti(false);
  document.querySelectorAll('.modulos [data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === v)));
  if (v !== '2d') { if (v3d) { v3d.redimensionar(); render3d(); } else abrir3d(); }
}
document.querySelectorAll('.modulos [data-vista]').forEach(b => b.addEventListener('click', () => ponerVista(b.dataset.vista)));

/* ---------- Herramientas y puntos de vista del 3D, paneles, pestañas y menú ---------- */
function ponerHerr(h) {
  document.querySelectorAll('[data-herr]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.herr === h)));
  if (v3d) v3d.herramienta(h);
}
document.querySelectorAll('[data-herr]').forEach(b => b.addEventListener('click', () => ponerHerr(b.dataset.herr)));
document.querySelectorAll('[data-camara]').forEach(b => b.addEventListener('click', () => { if (v3d) v3d.vistaRapida(b.dataset.camara); }));
$('b-etiquetas').setAttribute('aria-pressed', String(verEtiquetas));
$('b-etiquetas').addEventListener('click', () => {
  verEtiquetas = !verEtiquetas; $('b-etiquetas').setAttribute('aria-pressed', String(verEtiquetas));
  try { localStorage.setItem('lighting-diagram:etiquetas', verEtiquetas ? '1' : '0'); } catch (_) { }
  if (v3d) v3d.etiquetas(verEtiquetas);
});
const angosta = () => window.matchMedia('(max-width: 900px)').matches;
function ponerPanel(lado, abierto) {
  if (abierto && angosta()) ponerPanel(lado === 'izq' ? 'der' : 'izq', false); // en el celular, uno a la vez
  $('esq').classList.toggle('sin-' + lado, !abierto); $('t-' + lado).setAttribute('aria-expanded', String(abierto));
  if (!angosta()) try { localStorage.setItem('lighting-diagram:panel-' + lado, abierto ? '1' : '0'); } catch (_) { }
}
['izq', 'der'].forEach(l => {
  let abierto = !angosta(); try { if (!angosta() && localStorage.getItem('lighting-diagram:panel-' + l) === '0') abierto = false; } catch (_) { }
  ponerPanel(l, abierto);
  $('t-' + l).addEventListener('click', () => ponerPanel(l, $('esq').classList.contains('sin-' + l)));
});
// Paneles plegables (como en Lightroom): «abrir» una sección la despliega y la trae a la vista.
function ponerTab(nombre) {
  const s = document.querySelector(`[data-panel="${nombre}"]`); if (!s) return;
  if (s.tagName === 'DETAILS' && !s.open) s.open = true;
  if (nombre === 'tomas' && $('esq').classList.contains('sin-tira')) $('t-tira').click();
  if (nombre !== 'elemento' && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
}
$('menu').addEventListener('click', e => { if (e.target.closest('.menu-lista button')) $('menu').open = false; });
$('file').addEventListener('change', () => { $('menu').open = false; });
document.addEventListener('pointerdown', e => { if ($('menu').open && !e.target.closest('#menu')) $('menu').open = false; });
$('b-biblio').addEventListener('click', () => { ponerPanel('der', true); ponerTab('esquemas'); });
// Atajos del visor: G/R/H herramienta, 1–4 punto de vista (fuera de multicámara), Esc suelta la selección.
const atajoLibre = e => !window.LightingDiagramTeclas || window.LightingDiagramTeclas.libre(e);
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !atajoLibre(e)) return;
  const k = e.key.toLowerCase();
  if (vista !== '2d' && { g: 'mover', r: 'girar', h: 'altura' }[k]) { e.preventDefault(); ponerHerr({ g: 'mover', r: 'girar', h: 'altura' }[k]); }
  else if (vista !== '2d' && !multiOn && /^[1-4]$/.test(k) && v3d) { e.preventDefault(); v3d.vistaRapida(['perspectiva', 'arriba', 'frente', 'lado'][+k - 1]); }
  else if (k === 'escape') {
    // En el celular, Esc cierra primero el panel que tapa el visor; si no hay, suelta la selección.
    const panel = angosta() && ['izq', 'der'].find(l => !$('esq').classList.contains('sin-' + l));
    if (panel) { ponerPanel(panel, false); $('lienzos').focus({ preventScroll: true }); }
    else if (selId != null) select(null);
  }
});

/* ---------- Arrastrar del catálogo al visor (3D o planta) ---------- */
function datosArrastre(e, el) {
  const b = el.closest('[data-type],[data-k]'); if (!b) return;
  const d = b.dataset.k ? { k: b.dataset.k, id: b.dataset.id } : { type: b.dataset.type, mod: b.dataset.mod };
  e.dataTransfer.setData('text/plain', JSON.stringify(d)); e.dataTransfer.effectAllowed = 'copy';
}
for (const id of ['palette', 'resultados', 'mio-lista']) $(id).addEventListener('dragstart', e => datosArrastre(e, e.target));
function soltarEn(punto, d) {
  if (!punto) return;
  const antes = nextId();
  const it = d.k ? (entradaDe(d.k, d.id) ? usarEntrada(entradaDe(d.k, d.id)) : null) : agregar(d.type, { mod: d.mod === 'softbox' ? 'softbox' : undefined });
  if (!it || it.id < antes) return; // un lente o modificador aplicado a lo elegido: no se mueve nada
  it.x = clamp(punto.x, 0, doc.sala.ancho); it.y = clamp(punto.y, 0, doc.sala.largo); it.padre = null; it.z = zPiso(it);
  soltarAqui(it); changed(); syncPanel();
}
for (const [zona, punto] of [[$('v3d'), e => (v3d ? v3d.puntoPiso(e.clientX, e.clientY) : null)], [$('papel'), e => pt(e)]]) {
  zona.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; zona.classList.add('soltar'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('soltar'));
  zona.addEventListener('drop', e => {
    e.preventDefault(); zona.classList.remove('soltar');
    try { soltarEn(punto(e), JSON.parse(e.dataTransfer.getData('text/plain'))); } catch (_) { }
  });
}
$('b-centrar').addEventListener('click', () => { if (v3d) v3d.centrar(); });
function textoModoLuz() {
  $('b-luz3d').innerHTML = (window.LightingDiagramIconos ? window.LightingDiagramIconos.svg('sol') : '') + (modoLuz === 'set' ? 'Luz: del set' : 'Luz: de trabajo');
  $('b-luz3d').setAttribute('aria-pressed', String(modoLuz === 'set'));
}
$('b-luz3d').addEventListener('click', () => {
  modoLuz = modoLuz === 'set' ? 'trabajo' : 'set'; textoModoLuz();
  try { localStorage.setItem('lighting-diagram:luz3d', modoLuz); } catch (_) { }
  if (v3d) v3d.modoLuz(modoLuz);
});
textoModoLuz();
try { const c = localStorage.getItem('lighting-diagram:calidad'); if (['auto', 'alta', 'baja'].includes(c)) $('f-calidad').value = c; } catch (_) { }
$('f-calidad').addEventListener('change', e => { try { localStorage.setItem('lighting-diagram:calidad', e.target.value); } catch (_) { } if (v3d) v3d.calidad(e.target.value); });

/* ---------- Multicámara (dentro del esquema) y salida a otra pantalla ---------- */
let multiOn = false, estadoMulti = { multi: false, programa: null, previa: null };
function ponerMulti(on) {
  multiOn = on; $('b-multi').setAttribute('aria-pressed', String(on)); $('w-switcher').hidden = !on;
  if (on && vista === '2d') ponerVista('3d');
  const aplicar = () => { if (v3d) { if (camVista != null) verCamara(null); v3d.multicamara(on); } };
  if (v3d) aplicar(); else if (on && abrir3d()) abrir3d().then(aplicar);
}
$('b-multi').addEventListener('click', () => ponerMulti(!multiOn));
$('b-corte').addEventListener('click', () => { if (v3d) v3d.cortar(); });
$('b-fundido').addEventListener('click', () => { if (v3d) v3d.fundido(+$('f-fundido').value); });
// Teclas de switcher: 1–8 previa, Espacio corta, Enter funde. Solo con la multivista abierta y sin escribir.
window.addEventListener('keydown', e => {
  if (!multiOn || !v3d || e.ctrlKey || e.metaKey || e.altKey || !atajoLibre(e)) return;
  if (/^[1-8]$/.test(e.key)) { const c = v3d.camaras()[+e.key - 1]; if (c) { e.preventDefault(); v3d.previa(c.id); } }
  else if (e.key === ' ') { e.preventDefault(); v3d.cortar(); }
  else if (e.key === 'Enter') { e.preventDefault(); v3d.fundido(+$('f-fundido').value); }
}, true);
// Salida: otra ventana (en la app, ventana nativa) que recibe el esquema por BroadcastChannel y muestra
// el programa, la multivista o la planta. Funciona en el mismo equipo, con una o varias pantallas.
// Abierto con doble clic (file://) algunos navegadores aíslan cada archivo: además se le escribe directo a la ventana abierta.
const canal = 'BroadcastChannel' in window ? new BroadcastChannel('lighting-diagram-salida') : null;
let envioPendiente = false, ventanaSalida = null;
function enviarSalida() {
  if ((!canal && !(ventanaSalida && !ventanaSalida.closed)) || envioPendiente) return; envioPendiente = true;
  requestAnimationFrame(() => {
    envioPendiente = false;
    const infos = {}; doc.items.forEach(i => { infos[i.id] = info3d(i); });
    const msg = { tipo: 'estado', modo: $('f-salida').value, doc, infos, multi: estadoMulti,
      planta: { viewBox: `0 0 ${doc.sala.ancho} ${doc.sala.largo}`, svg: scene(true) }, titulo: doc.title || 'Esquema de iluminación' };
    if (canal) canal.postMessage(msg);
    if (ventanaSalida && !ventanaSalida.closed) try { ventanaSalida.postMessage(msg, '*'); } catch (_) { }
  });
}
if (canal) canal.onmessage = e => { if (e.data && e.data.tipo === 'hola') enviarSalida(); };
window.addEventListener('message', e => { if (ventanaSalida && e.source === ventanaSalida && e.data && e.data.tipo === 'hola') enviarSalida(); });
$('b-salida').addEventListener('click', () => {
  if (NAT.activo && NAT.abrirSalida) NAT.abrirSalida().catch(err => toast('No se pudo abrir la otra pantalla (' + ((err && err.message) || err) + '). Cierra la que esté abierta y prueba otra vez.', 7000));
  else ventanaSalida = window.open('salida.html', 'lighting-diagram-salida', 'width=1280,height=760');
  enviarSalida();
});
$('f-salida').addEventListener('change', enviarSalida);
// Para las pruebas automáticas (herramientas/navegador.py): solo con #pruebas en la dirección.
if (location.hash === '#pruebas') window.__ld = { get v3d() { return v3d; }, abrir3d, get doc() { return doc; }, select: id => select(id), medir: () => medir(), datosFicha: () => datosFicha(), crearDesdeFoto: (o, p) => crearDesdeFoto(o, p), planta: () => '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="' + Math.round(1400 * doc.sala.largo / doc.sala.ancho) + '" viewBox="0 0 ' + doc.sala.ancho + ' ' + doc.sala.largo + '">' + scene(true) + '</svg>' };
const changed = () => { render(); marcar(true); };


/* ---------- Estado de guardado ---------- */
function estado(texto, clase) { const e = $('estado'); e.textContent = texto; e.className = 'esq-estado' + (clase ? ' ' + clase : ''); }
function marcar(sucio) {
  if (modoVer) { dirty = false; return; }
  dirty = sucio; if (sucio) ultimoCambio = Date.now();
  if (sucio) estado(esquemaId ? 'Cambios sin guardar' : 'Esquema nuevo, sin guardar', 'sucio');
}
// App de escritorio (js/nativo.js): diálogos de Windows, copia en Documentos y aviso al cerrar con cambios sin guardar.
const NAT = window.LightingDiagramNativo || { activo: false };
// Toda pregunta pasa por aquí y se espera con await: en la app la responde Windows; en el navegador, window.confirm.
// Pregunta propia, por si el diálogo de Windows falla: el texto va como texto y Esc o «Cancelar» cuentan como «no».
function preguntaPropia(texto, si) {
  return new Promise(listo => {
    const d = document.createElement('dialog'); d.className = 'esq-lista pregunta'; d.setAttribute('aria-label', 'Confirmar');
    const p = document.createElement('p'), bs = document.createElement('div'), no = document.createElement('button'), ok = document.createElement('button');
    p.textContent = texto; bs.className = 'botones'; no.className = 'boton'; no.type = ok.type = 'button'; no.textContent = 'Cancelar'; ok.className = 'boton primario'; ok.textContent = si || 'Continuar';
    bs.append(no, ok); d.append(p, bs); document.body.appendChild(d);
    const fin = v => { d.remove(); listo(v); };
    no.addEventListener('click', () => fin(false)); ok.addEventListener('click', () => fin(true)); d.addEventListener('cancel', e => { e.preventDefault(); fin(false); });
    if (d.showModal) d.showModal(); else d.setAttribute('open', ''); no.focus();
  });
}
const confirmar = async (texto, si) => { texto = _t(texto); si = si && _t(si); if (!NAT.activo) return window.confirm(texto); const r = await NAT.preguntar(texto, si); return r === null ? preguntaPropia(texto, si) : r; };
if (NAT.activo) NAT.alCerrar(async () => !dirty || await confirmar('Hay cambios sin guardar. ¿Cerrar de todos modos?', 'Cerrar sin guardar'));
else window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Panel lateral ---------- */
function syncPanel() {
  const it = selId == null ? null : byId(selId);
  $('empty').hidden = !!it; $('fields').hidden = !it;
  if (!it) return;
  const t = T[it.type], note = it.type === 'note';
  $('prop-mini').innerHTML = miniaturaDe(it); $('prop-mini').hidden = !$('prop-mini').innerHTML;
  $('l-label').textContent = note ? 'Texto' : 'Nombre';
  $('f-label').value = it.label; $('f-detail').value = it.detail;
  $('w-detail').hidden = note; $('w-rot').hidden = note; $('w-scale').hidden = note; $('w-beam').hidden = !t.beam;
  // Altura e inclinación (se ven en la vista 3D). El fondo, el modelo, los muebles y las notas van en el piso y no se inclinan.
  const enPiso = ['subject', 'bg', 'table', 'note'].includes(it.type);
  $('w-z').hidden = note; $('w-tilt').hidden = enPiso;
  $('f-z').max = doc.sala.alto; $('f-z').value = it.z || 0; $('o-z').textContent = metrosTxt(it.z || 0);
  $('f-tilt').value = it.tilt || 0; $('o-tilt').textContent = Math.round(it.tilt || 0) + '°';
  syncGiro(it);
  $('f-rot').value = it.rot; $('o-rot').textContent = Math.round(it.rot) + '°';
  $('f-scale').value = it.s; $('o-scale').textContent = it.s.toFixed(2) + '×';
  $('f-beam').checked = it.beam; $('f-len').value = it.len || 0; $('o-len').textContent = Math.round(it.len || 0);
  $('w-len').hidden = !it.beam;
  const conModelo = it.type === 'camera' || it.type === 'table' || TIPOS_LUZ.includes(it.type);
  $('b-piso').hidden = it.padre == null; syncMedidas(it);
  $('w-pose').hidden = $('w-estatura').hidden = $('w-rig').hidden = $('w-piel').hidden = $('w-persona').hidden = it.type !== 'subject';
  if (it.type === 'subject') { syncRig(it); $('f-estatura').value = it.estatura || 170; $('o-estatura').textContent = metrosTxt(it.estatura || 170); $('f-piel').value = it.piel || ''; $('f-persona').value = it.persona || PERS_DEF; }
  $('w-soporte').hidden = !conSoporte(it) || it.padre != null; { const f = fisicaOn ? firmeza(it) : null; $('o-firme').hidden = !f || !f.nivel; if (f) { $('o-firme').textContent = f.texto; $('o-firme').classList.toggle('grave', f.nivel === 2); } }
  const esMonitor = it.type === 'table' && muebleDe(it).familia === 'monitor';
  $('w-fuente').hidden = !esMonitor;
  if (esMonitor) {
    $('f-fuente').innerHTML = `<option value="programa">Lo que está al aire (programa)</option>` + doc.items.filter(i => i.type === 'camera').map(c => `<option value="${c.id}">CAM ${numCam(c)} · ${esc(c.label)}</option>`).join('');
    $('f-fuente').value = it.fuente == null ? 'programa' : String(it.fuente);
  }
  if (conSoporte(it)) $('f-soporte').value = it.soporte || soporteDef(it);
  $('w-modelo').hidden = !conModelo;
  if (conModelo) syncModelo(it);
  syncFav(it);
  $('w-lente').hidden = it.type !== 'camera';
  if (it.type === 'camera') syncLente(it);
  $('w-pot').hidden = !esLuz(it);
  if (esLuz(it)) { $('f-pot').value = it.pasos || 0; $('o-pot').textContent = FO.textoPotencia(it.pasos || 0, luzFoto(it).clase); }
  $('w-mod-flash').hidden = !MODS[it.type];
  if (MODS[it.type]) { syncMods(it); $('f-mod').value = modDe(it) ? it.mod : 'none'; }
  $('w-color').hidden = !tieneColor(it);
  if (tieneColor(it)) syncColor(it);
  const cat = modDe(it) && modDe(it).cat, mLuz = (LUZ[it.model] || {}).montura;
  const NOM_MONTURA = { bowens: 'Bowens', profoto: 'Profoto', elinchrom: 'Elinchrom', broncolor: 'Broncolor', zapata: 'de flash' };
  const ayuda = it.type === 'flash' && it.mod === 'card'
    ? 'Con la cabeza del flash hacia el techo: casi toda la luz rebota arriba y la tarjeta manda al frente un relleno suave (el brillo en los ojos).'
    : cat && cat.montura && mLuz && cat.montura !== mLuz && cat.montura !== 'zapata'
    ? `Necesita adaptador: la luz es montura ${NOM_MONTURA[mLuz] || mLuz} y el modificador, ${NOM_MONTURA[cat.montura] || cat.montura}.`
    : t.help;
  $('ayuda-mod').hidden = !ayuda; $('ayuda-mod').textContent = ayuda || '';
  const fic = esLuz(it) && LUZ[it.model] ? textoFicha(LUZ[it.model]) : null;
  $('o-ficha').hidden = !fic;
  if (fic) $('o-ficha').innerHTML = esc(fic.texto) + (fic.fuente ? ` · <a href="${esc(fic.fuente)}" target="_blank" rel="noopener noreferrer">fuente (${esc(fic.de)})</a>` : '');
}
// Lo que se sabe de la luz elegida: de la ficha del fabricante (con su fuente) o, si no hay, lo aproximado del catálogo.
function textoFicha(m) {
  const f = FICHAS[m.id], coma = v => String(v).replace('.', ',');
  if (!f) return m.unidad === 'Ws' ? { texto: `≈ ${m.potencia} Ws (aproximado, sin ficha del fabricante)` } : null;
  const fg = FO.gnDeFicha(f), p = [];
  if (f.gn && f.zoom) p.push(`GN ${coma(f.gn)} a ${f.zoom} mm`);
  if (fg) p.push('fotómetro: ' + fg.texto);
  else if (f.f2m) p.push(`f/${coma(f.f2m[1])} a 2 m con ${f.f2m[0]} (el fotómetro usa los Ws)`);
  if (f.ws) p.push(`${f.ws} Ws`);
  if (f.rango) p.push(f.rango);
  if (f.recarga) p.push(`recarga ${coma(f.recarga)} s`);
  if (f.k) p.push(`${f.k} K`);
  return { texto: p.join(' · '), fuente: f.fuente, de: { fabricante: 'fabricante', manual: 'manual', tienda: 'tienda' }[f.de] || 'web' };
}
const muestra = ([n, c]) => `<button type="button" class="esq-color" data-color="${esc(c)}" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true">${c
  ? `<circle cx="8" cy="8" r="7" fill="${esc(c)}" stroke="#1b1d22" stroke-opacity=".25"/>`
  : `<circle cx="8" cy="8" r="6.5" fill="none" stroke="#8a94a6" stroke-width="1.5"/><path d="M3.5 12.5 L12.5 3.5" stroke="#8a94a6" stroke-width="1.5"/>`}</svg><span>${esc(n)}</span></button>`;
let listaColores = null;
function syncColor(it) {
  const lista = esOmni(it) ? COLORES_TUBO : GELES;
  if (listaColores !== lista) { $('colores').innerHTML = lista.map(muestra).join(''); listaColores = lista; }
  $('l-color').textContent = esOmni(it) ? 'Color de la luz' : it.type === 'panel' ? 'Color de la luz (opcional)' : 'Gel de color (o uno a tu gusto)';
  $('f-color').value = it.color || '#ffffff';
  document.querySelectorAll('#colores .esq-color').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.color === (it.color || ''))));
}
// Modificadores que acepta cada tipo de luz: los de siempre y los del catálogo, por marca. Se rehace al cambiar de tipo.
let listaMods = null;
function syncMods(it) {
  if (listaMods === it.type) return;
  const cat = Object.entries(MODS[it.type]).filter(([, m]) => m.cat).map(([id, m]) => Object.assign({ id }, m.cat));
  $('f-mod').innerHTML = `<option value="none">Sin modificador (luz directa)</option><option value="softbox">Softbox 60 cm (clásico)</option>`
    + (it.type === 'flash' ? `<option value="card">Tarjeta de rebote</option>` : '') + porMarca(cat, m => m.nombre);
  listaMods = it.type;
}
// Selector de modelo: cámaras o luces, agrupadas por marca. Se rehace solo al cambiar de cámaras a luces.
const porMarca = (lista, texto) => [...new Set(lista.map(m => m.marca))].map(mc => `<optgroup label="${esc(mc)}">${lista.filter(m => m.marca === mc)
  .map(m => `<option value="${esc(m.id)}">${esc(texto(m))}</option>`).join('')}</optgroup>`).join('');
let listaModelos = null;
function syncModelo(it) {
  const clase = it.type === 'camera' ? 'camara' : it.type === 'table' ? 'mueble' : 'luz';
  if (listaModelos !== clase) {
    $('f-model').innerHTML = clase === 'camara' ? porMarca(Object.values(CAM), m => m.nombre)
      : clase === 'mueble' ? porMarca(Object.values(MUEBLE).map(m => Object.assign({}, m, { marca: m.grupo || 'Otros' })), m => `${m.nombre} · ${Math.round(m.ancho)}×${Math.round(m.prof)}×${Math.round(m.alto)} cm`)
      : porMarca(Object.values(LUZ), m => `${m.nombre} · ${NOMBRE_TIPO[m.tipo]}`);
    listaModelos = clase;
  }
  $('f-model').value = it.model;
}
// Lentes que encajan en la montura de la cámara elegida.
let monturaLentes;
function syncLente(it) {
  const cam = camDe(it), l = lenteDe(it), f = $('f-focal');
  if (monturaLentes !== cam.montura) {
    $('f-lens').innerHTML = porMarca(Object.values(LEN).filter(x => encaja(x, cam)), x => x.nombre);
    monturaLentes = cam.montura;
  }
  $('f-lens').value = it.lens;
  f.min = l.min; f.max = l.max; f.value = it.focal;
  $('w-focal').hidden = l.min === l.max;
  $('o-focal').textContent = Math.round(it.focal) + ' mm';
  const crop = cropDe(cam);
  $('o-vision').textContent = `${l.min === l.max ? 'Focal fija de ' + l.min + ' mm · ' : ''}Ángulo de visión ${anguloVision(it).toFixed(1)}° · ${crop < 1.1 ? 'sensor full frame' : `equivale a ${Math.round(it.focal * crop)} mm en full frame`}.`;
  $('f-apertura').value = it.apertura || 5.6;
  // Profundidad de campo enfocando al modelo (el elegido o el primero) y exposición contra la lectura del fotómetro.
  const m = puntoModelo(), partes = [];
  if (m) {
    const d = Math.hypot(it.x - m.x, it.y - m.y, (+it.z || 0) - m.z), p = OP.pdc(cam.sensor, it.focal, it.apertura || 5.6, d);
    const mt = cm => (cm / 100).toFixed(cm < 1000 ? 2 : 1).replace('.', ',') + ' m';
    partes.push(`Al modelo: ${mt(d)}. Enfocado de ${mt(p.cerca)} a ${p.lejos === Infinity ? 'infinito' : mt(p.lejos)} (${p.lejos === Infinity ? 'todo lo de atrás' : mt(p.total)}).`);
    if (ultimaLectura && ultimaLectura.total > 0) {
      const dif = OP.pasosExposicion(it.apertura || 5.6, ultimaLectura.total), txt = Math.abs(dif).toFixed(1).replace('.', ',');
      partes.push(Math.abs(dif) < .2 ? `Exposición correcta para la lectura (${FO.textoF(ultimaLectura.total)}).`
        : `La luz pide ${FO.textoF(ultimaLectura.total)}: con f/${String(it.apertura).replace('.', ',')} sale ${txt} paso${txt === '1,0' ? '' : 's'} más ${dif > 0 ? 'clara' : 'oscura'}.`);
    }
  }
  $('o-pdc').textContent = partes.join(' '); $('o-pdc').hidden = !partes.length;
}
const aMetros = cm => String(Math.round(cm) / 100);
const metrosTxt = cm => (Math.round(cm) / 100).toFixed(2).replace('.', ',') + ' m';
function syncSala() { for (const k of ['ancho', 'largo', 'alto']) $('s-' + k).value = aMetros(doc.sala[k]).replace('.', ','); }
function syncAll() { $('f-humo').value = String(doc.humo || 0); pintarNatural(); pintarResultado(); pintarVariantes(); pintarPlano(); $('title').value = doc.title; $('grid').checked = doc.grid; $('mapa').checked = verMapa; $('f-iso').value = doc.ajustes.iso; $('f-obt').value = doc.ajustes.obturador; syncSala(); render(); syncPanel(); }
/* Tarjeta «Luz en el modelo»: f/ total, una barra por luz (en pasos respecto a la más fuerte) y la proporción. */
function pintarRebote() {
  const it = selId == null ? null : byId(selId), t = it && articulado(it) ? textoRebote(it, true) : ''; $('o-rebote').hidden = !t; $('o-rebote').textContent = t;
}
function pintarFotometro() {
  const lec = ultimaLectura, caja = $('foto-datos');
  $('foto-vacio').hidden = !!lec; caja.hidden = !lec;
  if (!lec) return;
  const nombre = id => { const it = byId(id); return it ? (it.label || nombreModelo(it)) : '?'; };
  const tapada = x => (x.vis != null && x.vis < .95 ? ` <em class="tapada">${x.vis < .05 ? 'tapada' : 'tapada ' + Math.round((1 - x.vis) * 100) + ' %'}</em>` : '');
  const filas = lec.porLuz.concat(lec.rebotes.map(x => Object.assign({ rebote: true }, x))).filter(x => x.N > .3 || (x.vis != null && x.vis < .95)).sort((a, b) => b.N - a.N);
  const max = Math.max(...filas.map(x => x.N), 1);
  $('foto-total').textContent = FO.textoF(lec.total);
  $('foto-prop').textContent = lec.pasos != null ? `Principal / relleno: ${lec.proporcion.toFixed(1).replace('.', ',')} : 1 (${lec.pasos.toFixed(1).replace('.', ',')} pasos)` : 'Una sola luz llega al modelo.';
  caja.querySelector('ul').innerHTML = filas.map(x => {
    const ancho = !(x.N > 0) ? 0 : Math.max(4, 100 + 2 * Math.log2(x.N / max) * 14); // 14 % por paso
    return `<li><span>${esc(nombre(x.id))}${x.rebote ? ' (rebote)' : ''}${tapada(x)}</span><b>${FO.textoF(x.N)}</b><i style="width:${Math.min(100, ancho).toFixed(0)}%"></i></li>`;
  }).join('');
}
function select(id) {
  selId = id;
  if (typeof pintarCatalogo === 'function' && (catAct === 'mods' || catAct === 'lentes')) setTimeout(pintarCatalogo);
  if (id != null && typeof ponerTab === 'function') ponerTab('elemento');
  if (id != null && !modoVer) { const i = doc.items.findIndex(x => x.id === id); if (i >= 0) doc.items.push(doc.items.splice(i, 1)[0]); }
  render(); syncPanel();
}

/* ---------- Edición ---------- */
const beginEdit = () => { if (!editing) { pushHist(); editing = true; } };
const endEdit = () => { editing = false; };
function bindText(id, key) {
  const el = $(id);
  el.addEventListener('input', () => { const it = byId(selId); if (!it) return; beginEdit(); it[key] = el.value; changed(); });
  el.addEventListener('change', endEdit); el.addEventListener('blur', endEdit);
}
bindText('f-label', 'label'); bindText('f-detail', 'detail');
// Giro de la cabeza del flash: el cuerpo se queda quieto y la luz sale hacia donde apunte la cabeza.
function syncGiro(it) {
  const art = articulado(it); $('w-giro').hidden = $('o-giro-ayuda').hidden = !art; pintarRebote(); if (!art) return;
  const L = topesCabeza(it), g = CZ.giroValido(it.giro || 0, L), cabe = CZ.cabeEnBisagra(it.tilt || 0, L);
  $('f-giro').min = L.giro[0]; $('f-giro').max = L.giro[1]; $('f-giro').value = g; $('f-giro').disabled = !cabe; $('o-giro').textContent = Math.round(g) + '°';
  $('o-giro-ayuda').textContent = cabe ? `La cabeza inclina de ${L.incl[0]}° a ${Math.min(90, L.incl[1])}° y gira de ${L.giro[0]}° a ${L.giro[1]}°; el cuerpo no se mueve.`
    : `La cabeza no inclina tanto (tope ${L.incl[0]}° a ${Math.min(90, L.incl[1])}°): se inclina el flash completo con la rótula del pie.`;
}
$('f-giro').addEventListener('input', () => {
  const it = byId(selId); if (!articulado(it)) return; beginEdit();
  const r = CZ.girarCabeza(it.rot, it.giro || 0, +$('f-giro').value, topesCabeza(it)); it.rot = r.rot; it.giro = r.giro;
  $('o-giro').textContent = Math.round(r.giro) + '°'; $('f-rot').value = it.rot; $('o-rot').textContent = Math.round(it.rot) + '°'; changed();
});
$('f-giro').addEventListener('change', endEdit);
function bindRange(id, key, out, fmt) {
  const el = $(id);
  el.addEventListener('input', () => { const it = byId(selId); if (!it) return; beginEdit(); it[key] = +el.value; $(out).textContent = fmt(it[key]); changed(); });
  el.addEventListener('change', endEdit);
}
// Girar un mueble lleva consigo lo que tiene encima.
$('f-rot').addEventListener('input', () => { const it = selId == null ? null : byId(selId); if (!it || !dimsDe(it)) return; beginEdit(); Ap.girarCarga(doc.items, it, +$('f-rot').value - it.rot); });
bindRange('f-rot', 'rot', 'o-rot', v => Math.round(v) + '°');
$('f-scale').addEventListener('input', () => {
  const it = byId(selId); if (!it) return; beginEdit();
  const alto0 = dimsDe(it) ? dimsDe(it).alto : 0;
  it.s = +$('f-scale').value; $('o-scale').textContent = it.s.toFixed(2) + '×';
  if (dimsDe(it)) { Ap.subirCarga(doc.items, dimsDe, it, dimsDe(it).alto - alto0); syncMedidas(it); }
  changed();
});
$('f-scale').addEventListener('change', () => { endEdit(); if (gravedad().length) { changed(); syncPanel(); toast('Algo se quedó sin apoyo y cayó.'); } });
$('f-fisica').checked = fisicaOn; $('f-fisica').addEventListener('change', e => { fisicaOn = e.target.checked; try { localStorage.setItem('lighting-diagram:fisica', fisicaOn ? '1' : '0'); } catch (_) { } toast(fisicaOn ? 'Física activada: las cosas topan, caen y te avisan si se pueden volcar.' : 'Física desactivada: puedes encimar lo que quieras.'); if (selId != null) syncPanel(); });
// Modelo (pose, estatura, tono) y soporte de luces y cámara.
function cambiar(campo, valor) { const it = byId(selId); if (!it || modoVer) return; pushHist(); if (valor === '') delete it[campo]; else it[campo] = valor; changed(); syncPanel(); }
$('f-fuente').addEventListener('change', e => cambiar('fuente', e.target.value === 'programa' ? 'programa' : +e.target.value));
$('f-persona').innerHTML = Object.entries(PERS).map(([id, p]) => `<option value="${esc(id)}">${esc(p.nombre)}</option>`).join('');
$('f-persona').addEventListener('change', e => { // cambia de persona: toma su estatura y, si el nombre era el de serie, también el nombre
  const it = byId(selId), p = PERS[e.target.value]; if (!it || it.type !== 'subject' || !p) return;
  pushHist(); const antes = PERS[it.persona || PERS_DEF]; if (!it.label || it.label === 'Modelo' || it.label === _t('Modelo') || (antes && (it.label === antes.nombre || it.label === _t(antes.nombre)))) it.label = _t(p.nombre);
  it.persona = e.target.value; it.estatura = p.estatura || 170; changed(); syncPanel();
});
/* ---------- Esqueleto y poses propias ---------- */
// «Mis poses» se guardan en este navegador (o en la app): [{ nombre, pose (de la que parte), rig }].
const CLAVE_POSES = 'lighting-diagram:poses'; let rigOn = false, artSel = 'hombroD';
function misPoses() { try { const a = JSON.parse(localStorage.getItem(CLAVE_POSES) || '[]'); return Array.isArray(a) ? a.filter(p => p && typeof p.nombre === 'string' && p.nombre && p.rig && typeof p.rig === 'object').slice(0, 60).map(p => { const pose = Object.hasOwn(POSES, p.pose) ? p.pose : 'pie'; return { nombre: p.nombre.slice(0, 40), pose, rig: PO.limpiar(p.rig, PO.dePose(pose)) }; }) : []; } catch (_) { return []; } }
function guardarPoses(a) { try { localStorage.setItem(CLAVE_POSES, JSON.stringify(a)); return true; } catch (_) { toast('No se pudo guardar la pose: el almacenamiento de este navegador está lleno o en modo privado. Borra poses que ya no uses.', 6000); return false; } }
const miaDe = it => it.rig && misPoses().find(p => p.pose === (it.pose || 'pie') && PO.clave(p.rig) === PO.clave(it.rig));
const textoPose = it => (it.rig ? (miaDe(it) || { nombre: 'pose propia' }).nombre : POSES[it.pose || 'pie']);
function pintarPoses() {
  const g = {}; for (const [id, p] of Object.entries(window.LightingDiagramPoses)) if (!p.oculta) (g[p.grupo] = g[p.grupo] || []).push(`<option value="${esc(id)}">${esc(p.nombre)}</option>`);
  const m = misPoses(); $('f-pose').innerHTML = '<option value="propia" hidden>Pose propia (sin guardar)</option>' + (m.length ? `<optgroup label="Mis poses">${m.map(p => `<option value="mia:${esc(p.nombre)}">${esc(p.nombre)}</option>`).join('')}</optgroup>` : '') + Object.entries(g).map(([n, o]) => `<optgroup label="${esc(n)}">${o.join('')}</optgroup>`).join('');
}
$('f-art').innerHTML = Object.entries(PO.ART).map(([k, [n]]) => `<option value="${k}">${esc(n)}</option>`).join('');
const rigActual = it => (it.rig ? it.rig : PO.dePose(it.pose === 'sentado' && it.padre == null ? 'sentadoPiso' : it.pose || 'pie'));
function pintarControles(it) {
  const r = rigActual(it), [, cs] = PO.ART[artSel];
  $('rig-controles').innerHTML = cs.map(([n, a, b], i) => `<label class="fila">${esc(n)} <output>${Math.round(r[artSel][i])}${artSel === 'altura' ? ' cm' : n.startsWith('Cerrar') ? ' %' : '°'}</output><input type="range" data-i="${i}" min="${a}" max="${b}" step="1" value="${r[artSel][i]}" aria-label="${esc(n)}"></label>`).join('');
  $('rig-copiar').disabled = !/[ID]$/.test(artSel);
}
function syncRig(it) {
  const mia = miaDe(it); pintarPoses(); $('f-pose').value = mia ? 'mia:' + mia.nombre : it.rig ? 'propia' : it.pose === 'sentadoPiso' ? 'sentado' : it.pose || 'pie';
  $('f-art').value = artSel; $('rig-borrar').hidden = !mia; if (mia) $('f-pose-nombre').value = mia.nombre; if (rigOn) pintarControles(it); verRig();
}
// Manijas en el 3D solo si el esqueleto está activo y hay una persona elegida.
function verRig() {
  const it = selId == null ? null : byId(selId), si = rigOn && !!it && it.type === 'subject'; $('rig-panel').hidden = !si;
  for (const b of ['b-rig', 'b-rig-herr']) $(b).setAttribute('aria-pressed', String(rigOn)); if (v3d && v3d.esqueleto) v3d.esqueleto(si ? it.id : null, artSel);
}
$('b-rig').addEventListener('click', () => {
  const it = selId == null ? null : byId(selId);
  if (!rigOn && (!it || it.type !== 'subject')) { const p = doc.items.find(i => i.type === 'subject'); if (!p) { toast('Agrega una persona (Catálogo → Set) para editar su pose.'); return; } rigOn = true; select(p.id); }
  else rigOn = !rigOn;
  if (rigOn && vista === '2d') toast('Pasa a la vista 3D para jalar las articulaciones; los controles del panel sirven en cualquier vista.', 4000);
  syncPanel(); verRig();
});
/** Pone un rig propio en la persona elegida. vivo = todavía se está moviendo: solo se actualiza el cuerpo en el 3D. */
function ponerRig(it, rig, vivo) {
  beginEdit(); if (!it.rig && it.pose === 'sentado' && it.padre == null) it.pose = 'sentadoPiso';
  it.rig = PO.limpiar(rig, PO.dePose(it.pose)); if (vivo) { if (v3d && v3d.posar) v3d.posar(it.id, it.rig); } else { changed(); endEdit(); syncPanel(); }
}
// Viene de jalar una manija: el 3D ya se movió solo.
function ponerRigDirecto(it, rig, fin) { beginEdit(); if (!it.rig && it.pose === 'sentado' && it.padre == null) it.pose = 'sentadoPiso'; it.rig = PO.limpiar(rig, PO.dePose(it.pose)); if (fin) { changed(); endEdit(); syncPanel(); } else if (rigOn) pintarControles(it); }
const personaSel = () => { const it = selId == null ? null : byId(selId); return it && it.type === 'subject' ? it : null; };
$('f-art').addEventListener('change', e => { if (!PO.ART[e.target.value]) return; artSel = e.target.value; const it = personaSel(); if (it) pintarControles(it); verRig(); });
$('rig-controles').addEventListener('input', e => {
  const it = personaSel(); if (!it || !e.target.dataset.i) return; const r = JSON.parse(JSON.stringify(rigActual(it))); r[artSel][+e.target.dataset.i] = +e.target.value;
  const o = e.target.parentNode.querySelector('output'); o.textContent = o.textContent.replace(/-?\d+/, e.target.value); ponerRig(it, r, true);
});
$('rig-controles').addEventListener('change', () => { const it = personaSel(); if (it && it.rig) ponerRig(it, it.rig, false); });
$('rig-espejo').addEventListener('click', () => { const it = personaSel(); if (it) ponerRig(it, PO.espejo(rigActual(it)), false); });
$('rig-copiar').addEventListener('click', () => { const it = personaSel(); if (!it || !/[ID]$/.test(artSel)) return; const r = JSON.parse(JSON.stringify(rigActual(it))), otro = artSel.slice(0, -1) + (artSel.endsWith('I') ? 'D' : 'I'); r[otro] = r[artSel].slice(); ponerRig(it, r, false); });
$('rig-parte').addEventListener('click', () => { const it = personaSel(); if (!it || !it.rig) return; const r = JSON.parse(JSON.stringify(it.rig)); r[artSel] = PO.dePose(it.pose)[artSel].slice(); ponerRig(it, r, false); });
$('rig-todo').addEventListener('click', () => { const it = personaSel(); if (it && it.rig) cambiar('rig', ''); });
$('rig-guardar').addEventListener('click', async () => {
  const it = personaSel(), nombre = $('f-pose-nombre').value.trim().slice(0, 40); if (!it) return; if (!nombre) { toast('Escribe un nombre para la pose y pulsa «Guardar».'); $('f-pose-nombre').focus(); return; }
  const a = misPoses(), i = a.findIndex(p => p.nombre === nombre); if (i >= 0 && !await confirmar(`Ya existe «${nombre}». ¿La reemplazas?`, 'Reemplazar')) return; if (i < 0 && a.length >= 60) { toast('Ya hay 60 poses guardadas. Borra alguna para guardar otra.'); return; }
  const pose = it.pose === 'sentado' && it.padre == null && !it.rig ? 'sentadoPiso' : it.pose || 'pie', p = { nombre, pose, rig: PO.limpiar(rigActual(it), PO.dePose(pose)) }; if (i >= 0) a[i] = p; else a.push(p);
  if (guardarPoses(a)) { if (!it.rig) ponerRig(it, p.rig, false); else syncPanel(); changed(); toast(`Pose «${nombre}» guardada en «Mis poses».`); }
});
$('rig-borrar').addEventListener('click', async () => { const it = personaSel(), m = it && miaDe(it); if (!m || !await confirmar(`¿Borrar la pose guardada «${m.nombre}»? Las personas que ya la usan no cambian.`, 'Borrar')) return; if (guardarPoses(misPoses().filter(p => p.nombre !== m.nombre))) { $('f-pose-nombre').value = ''; changed(); syncPanel(); } });
window.addEventListener('keydown', e => { if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey && !e.altKey && atajoLibre(e)) { e.preventDefault(); $('b-rig').click(); } });
$('f-pose').addEventListener('change', e => {
  const it = personaSel(), v = e.target.value; if (!it || v === 'propia') return; pushHist();
  if (v.startsWith('mia:')) { const p = misPoses().find(x => x.nombre === v.slice(4)); if (p) { it.pose = p.pose; it.rig = p.rig; } } else { it.pose = Object.hasOwn(POSES, v) ? v : 'pie'; delete it.rig; }
  changed(); syncPanel();
});
$('f-piel').addEventListener('change', e => cambiar('piel', TONOS[e.target.value] ? e.target.value : ''));
$('f-soporte').addEventListener('change', e => cambiar('soporte', SOPORTES[e.target.value] ? e.target.value : 'pie'));
$('f-estatura').addEventListener('input', e => { const it = byId(selId); if (!it) return; beginEdit(); it.estatura = +e.target.value; $('o-estatura').textContent = metrosTxt(it.estatura); changed(); });
$('f-estatura').addEventListener('change', endEdit);
$('f-pot').addEventListener('input', e => { const it = byId(selId); if (!it || !esLuz(it)) return; beginEdit(); it.pasos = +e.target.value; $('o-pot').textContent = FO.textoPotencia(it.pasos, luzFoto(it).clase); changed(); });
$('f-pot').addEventListener('change', endEdit);
$('mapa').addEventListener('change', e => { verMapa = e.target.checked; try { localStorage.setItem('lighting-diagram:mapa', verMapa ? '1' : '0'); } catch (_) { } render(); });
$('f-iso').innerHTML = ISOS.map(v => `<option value="${v}">ISO ${v}</option>`).join('');
$('f-obt').innerHTML = OBTURADORES.map(v => `<option value="${v}">1/${v} s</option>`).join('');
$('f-iso').addEventListener('change', e => { pushHist(); doc.ajustes.iso = +e.target.value; changed(); });
$('f-obt').addEventListener('change', e => { pushHist(); doc.ajustes.obturador = +e.target.value; changed(); });
$('b-piso').addEventListener('click', () => { const it = byId(selId); if (!it || it.padre == null) return; pushHist(); bajarAlPiso(it); changed(); syncPanel(); });
function syncMedidas(it) {
  const d = dimsDe(it); $('o-medidas').hidden = !d;
  if (d) $('o-medidas').textContent = `Medidas: ${Math.round(d.ancho)} × ${Math.round(d.prof)} cm, ${Math.round(d.alto)} cm de alto. «Tamaño» las escala (1,30× = tamaño real).`;
}
bindRange('f-len', 'len', 'o-len', v => Math.round(v));
$('f-z').addEventListener('input', () => {
  const it = byId(selId); if (!it) return; beginEdit();
  const dz = +$('f-z').value - (+it.z || 0); it.z = +$('f-z').value; $('o-z').textContent = metrosTxt(it.z);
  if (dimsDe(it)) Ap.subirCarga(doc.items, dimsDe, it, dz);
  changed();
});
$('f-z').addEventListener('change', endEdit);
bindRange('f-tilt', 'tilt', 'o-tilt', v => Math.round(v) + '°');
$('f-tilt').addEventListener('input', () => { const it = byId(selId); if (it) syncGiro(it); });
$('f-beam').addEventListener('change', e => { const it = byId(selId); if (!it) return; pushHist(); it.beam = e.target.checked; $('w-len').hidden = !it.beam; changed(); });
function turn(d) { const it = byId(selId); if (!it) return; pushHist(); if (dimsDe(it)) Ap.girarCarga(doc.items, it, d); it.rot = ((it.rot + d + 540) % 360) - 180; $('f-rot').value = it.rot; $('o-rot').textContent = Math.round(it.rot) + '°'; changed(); }
$('f-mod').addEventListener('change', e => {
  const it = byId(selId); if (!it || !MODS[it.type]) return; pushHist();
  it.mod = MODS[it.type][e.target.value] ? e.target.value : 'none';
  it.len = haz(it).len; // el alcance típico cambia mucho entre modificadores
  changed(); syncPanel();
});
function ponerColor(c, continuo) {
  const it = byId(selId); if (!it || !tieneColor(it)) return;
  if (continuo) beginEdit(); else pushHist();
  if (!esOmni(it) && !c) delete it.color; else it.color = esHex(c) ? c.toLowerCase() : (T[it.type].beam.color || COLOR_TUBO_DEF);
  syncColor(it); changed();
}
$('colores').addEventListener('click', e => { const b = e.target.closest('.esq-color'); if (b) ponerColor(b.dataset.color, false); });
$('f-color').addEventListener('input', e => ponerColor(e.target.value, true));
$('f-color').addEventListener('change', endEdit);
$('f-lens').addEventListener('change', e => {
  const it = byId(selId); if (!it || it.type !== 'camera') return; pushHist();
  const l = LEN[e.target.value] || lenteDe(it);
  ponerLente(it, e.target.value, it.focal >= l.min && it.focal <= l.max ? it.focal : l.def);
  syncLente(it); changed();
});
// Cambiar de modelo: en una luz puede cambiar el tipo (un flash pasa a estrobo, COB, tubo o panel).
// Si el nombre era el del modelo anterior (o el de serie), toma el del nuevo; si lo escribiste tú, se respeta.
$('f-model').addEventListener('change', e => {
  const it = byId(selId); if (!it) return;
  const id = e.target.value, viejo = nombreModelo(it), tipoAntes = it.type;
  if (it.type === 'camera') { if (!CAM[id]) return; pushHist(); it.model = id; ponerLente(it, it.lens, it.focal); }
  else if (it.type === 'table') {
    if (!MUEBLE[id]) return; pushHist();
    const alto0 = dimsDe(it).alto; it.model = id;
    Ap.subirCarga(doc.items, dimsDe, it, dimsDe(it).alto - alto0);
  } else {
    const m = LUZ[id]; if (!m || !TIPOS_LUZ.includes(it.type)) return;
    pushHist();
    it.type = m.tipo; it.model = id;
    if (MODS[it.type]) { if (!MODS[it.type][it.mod]) it.mod = 'none'; } else delete it.mod;
    if (esOmni(it)) it.color = tipoAntes === it.type && esHex(it.color) ? it.color : T[it.type].beam.color || COLOR_TUBO_DEF;
    else if (tipoAntes === 'tube' || !aceptaGel(it)) delete it.color;
    if (tipoAntes !== it.type) { it.len = haz(it).len; it.s = T[it.type].s; }
  }
  if (!it.label || it.label === viejo || it.label === T[tipoAntes].label || it.label === _t(T[tipoAntes].label)) it.label = nombreModelo(it);
  $('f-label').value = it.label;
  changed(); syncPanel();
});
$('f-focal').addEventListener('input', e => {
  const it = byId(selId); if (!it || it.type !== 'camera') return; beginEdit();
  ponerLente(it, it.lens, +e.target.value); syncLente(it); changed();
});
$('f-focal').addEventListener('change', endEdit);
$('f-apertura').innerHTML = OP.APERTURAS.map(v => `<option value="${v}">f/${String(v).replace('.', ',')}</option>`).join('');
$('f-apertura').addEventListener('change', e => { const it = byId(selId); if (!it || it.type !== 'camera') return; pushHist(); it.apertura = +e.target.value; changed(); syncLente(it); });
// Ver por la cámara (vista 3D): si estás en planta, abre el 3D.
let camVista = null;
function verCamara(id) {
  camVista = id;
  $('b-salircam').hidden = $('f-guia').hidden = $('b-zonas').hidden = id == null;
  if (id == null) quitarZonas();
  if (id != null && vista === '2d') ponerVista('ambas');
  const aplicar = () => { if (v3d) { v3d.verPorCamara(id, $('f-guia').value); render3d(); } };
  if (v3d) aplicar(); else if (abrir3d()) abrir3d().then(aplicar);
}
$('b-vercam').addEventListener('click', () => { const it = byId(selId); if (it && it.type === 'camera') verCamara(it.id); });
$('b-salircam').addEventListener('click', () => verCamara(null));
$('f-guia').addEventListener('change', () => { if (v3d && camVista != null) v3d.verPorCamara(camVista, $('f-guia').value); });
/* Zonas quemadas e histograma (js/nucleo/zonas.js): rojo lo quemado, azul lo que queda negro, y el histograma en una esquina. */
const ZO = window.LightingDiagramZonas;
let zonasOn = false;
try { zonasOn = localStorage.getItem('lighting-diagram:zonas') === '1'; } catch (_) { }
function quitarZonas() { const v = document.querySelector('#v3d .esq-zonas'); if (v) v.remove(); }
function pintarZonas(img, recuadro) {
  if (!ZO || !recuadro) return;
  const a = ZO.analizar(img.data, img.width, img.height, { alto: ZO.BLANCO_3D });
  let caja = recuadro.querySelector('.esq-zonas');
  if (!caja) { caja = document.createElement('div'); caja.className = 'esq-zonas'; caja.innerHTML = '<canvas class="esq-zonas-mapa"></canvas><div class="esq-histo"><canvas width="192" height="56"></canvas><small></small></div>'; recuadro.appendChild(caja); }
  const m = caja.querySelector('.esq-zonas-mapa'); m.width = img.width; m.height = img.height;
  const x = m.getContext('2d'); if (!x) return;
  const out = x.createImageData(img.width, img.height);
  for (let i = 0; i < a.mascara.length; i++) {
    const k = a.mascara[i]; if (!k) continue;
    const px = i % img.width, py = (i / img.width) | 0, raya = ((px + py) >> 2) & 1; // rayas diagonales, como la «cebra» de una cámara
    out.data.set(k === 1 ? [255, 30, 30, raya ? 210 : 120] : [40, 110, 255, raya ? 190 : 100], i * 4);
  }
  x.putImageData(out, 0, 0);
  const hc = caja.querySelector('.esq-histo canvas'), hx = hc.getContext('2d'), bw = hc.width / a.hist.length;
  hx.clearRect(0, 0, hc.width, hc.height); hx.fillStyle = 'rgba(0,0,0,.55)'; hx.fillRect(0, 0, hc.width, hc.height);
  a.hist.forEach((v, i) => { hx.fillStyle = i === a.hist.length - 1 && a.quemado > .005 ? '#ff4040' : i === 0 && a.negro > .005 ? '#4f8bff' : '#e8e8e8'; hx.fillRect(i * bw, hc.height - v * (hc.height - 4), Math.max(1, bw - .5), v * (hc.height - 4)); });
  caja.querySelector('small').textContent = ZO.texto(a);
}
function ponerZonas(on) {
  zonasOn = on; $('b-zonas').setAttribute('aria-pressed', on ? 'true' : 'false');
  try { localStorage.setItem('lighting-diagram:zonas', on ? '1' : '0'); } catch (_) { }
  if (!on) quitarZonas();
  if (v3d && v3d.zonas) v3d.zonas(on ? pintarZonas : null);
}
$('b-zonas').addEventListener('click', () => ponerZonas(!zonasOn));
// Humo (máquina de humo o haze): haces visibles y bruma en el 3D con «Luz: del set». Se guarda con el esquema.
$('f-humo').addEventListener('change', e => {
  pushHist(); doc.humo = +e.target.value; changed();
  if (doc.humo && modoLuz !== 'set') toast('El humo se ve con «Luz: del set» (botón de la barra de opciones).', 4500);
});
$('rot-m').addEventListener('click', () => turn(-15)); $('rot-p').addEventListener('click', () => turn(15));
$('b-dup').addEventListener('click', () => {
  const it = byId(selId); if (!it) return;
  if (doc.items.length >= MAX.items) { toast(`Ya hay ${MAX.items} elementos, el máximo por esquema. Borra alguno para agregar otro.`, 4000); return; }
  pushHist();
  const c = Object.assign({}, it, { id: nextId(), x: clamp(it.x + 30, 0, doc.sala.ancho), y: clamp(it.y + 30, 0, doc.sala.largo) });
  doc.items.push(c); soltarAqui(c); selId = c.id; changed(); syncPanel();
});
function removeSel() {
  if (selId == null) return; pushHist();
  doc.items.filter(o => o.padre === selId).forEach(bajarAlPiso);
  doc.tomas = doc.tomas.filter(t => t.cam !== selId);
  doc.items = doc.items.filter(i => i.id !== selId); selId = null; changed(); syncPanel();
}
$('b-del').addEventListener('click', removeSel);
$('title').addEventListener('input', e => { beginEdit(); doc.title = e.target.value; changed(); });
$('title').addEventListener('change', endEdit); $('title').addEventListener('blur', endEdit);
$('grid').addEventListener('change', e => { pushHist(); doc.grid = e.target.checked; changed(); });
// Medidas de la sala (en metros en la pantalla, en cm en el esquema). Si se achica, lo que quede fuera se acomoda dentro.
for (const k of ['ancho', 'largo', 'alto']) {
  $('s-' + k).addEventListener('change', e => {
    const v = parseFloat(String(e.target.value).replace(',', '.'));
    if (!isFinite(v)) { syncSala(); return; }
    const sala = N.normalizarSala(Object.assign({}, doc.sala, { [k]: v * 100 }), doc.sala);
    if (sala[k] === doc.sala[k]) { syncSala(); return; }
    pushHist(); doc.sala = sala;
    const movidos = N.acomodar(doc.items, sala);
    syncSala(); changed(); syncPanel();
    const lim = N.SALA_LIM[k];
    if (sala[k] !== Math.round(v * 100)) toast(`La sala puede medir de ${lim[0] / 100} a ${lim[1] / 100} m de ${k}.`);
    else if (movidos) toast(movidos === 1 ? 'Un elemento quedaba fuera y se acomodó dentro de la sala.' : `${movidos} elementos quedaban fuera y se acomodaron dentro de la sala.`, 4000);
  });
}

/* ---------- Paleta ---------- */
const PALETA = ORDER.flatMap(k => k === 'flash'
  ? [{ k, type: k, name: T[k].name }, { k: 'flash-softbox', type: 'flash', mod: 'softbox', name: 'Flash + softbox' }]
  : [{ k, type: k, name: T[k].name, custom: T[k].custom }]);
$('palette').innerHTML = PALETA.map(p => {
  const t = T[p.type], prueba = { type: p.type, mod: p.mod }, [hw, hh] = cajaDe(prueba), vb = `${-hw - 6} ${-hh - 6} ${hw * 2 + 12} ${hh * 2 + 12}`;
  const art = p.k === 'note' ? `<rect x="-45" y="-17" width="90" height="34" rx="6" fill="#fff4c2" stroke="#c9a400" stroke-width="1.6"/><text text-anchor="middle" y="5" font-family="${FF}" font-size="16" fill="#3b3200">Aa</text>` : figura(t, p.mod ? prueba : null);
  return `<button type="button" draggable="true" class="esq-pal${p.custom ? ' custom' : ''}" data-type="${esc(p.type)}" data-mod="${p.mod || ''}" title="${esc(p.name)}"><svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${art}</svg><span>${esc(p.name)}</span></button>`;
}).join('');
// Agrega un elemento al centro de la sala. op: { mod, model, lens } para elegir modelo, modificador o lente.
function agregar(type, op = {}) {
  const t = T[type]; if (!t) return null;
  if (doc.items.length >= MAX.items) { toast(`Ya hay ${MAX.items} elementos, el máximo por esquema. Borra alguno para agregar otro.`, 4000); return null; }
  pushHist();
  const n = doc.items.length % 6 * 18;
  const it = { id: nextId(), type, x: clamp(doc.sala.ancho / 2 + n, 0, doc.sala.ancho), y: clamp(doc.sala.largo / 2 + n, 0, doc.sala.largo), z: N.alturaDef(type, t.kind),
    rot: 0, tilt: 0, s: t.s, label: _t(t.label), detail: '', beam: !!t.beam, len: t.beam ? t.beam.len : 0, padre: null };
  if (type === 'camera') { it.model = CAM[op.model] ? op.model : CAM_DEF; ponerLente(it, op.lens); it.label = nombreModelo(it); it.apertura = 5.6; }
  if (type === 'table') { it.model = MUEBLE[op.model] ? op.model : MUEBLE_DEF; it.label = nombreModelo(it); }
  if (type === 'subject') { it.pose = 'pie'; it.estatura = 170; const p = PERS[op.persona]; if (p) { it.persona = op.persona; it.estatura = p.estatura || 170; it.label = _t(p.nombre); } }
  if (conSoporte(it)) it.soporte = soporteDef(it);
  if (TIPOS_LUZ.includes(type)) { it.model = LUZ[op.model] && LUZ[op.model].tipo === type ? op.model : POR_TIPO[type]; if (!t.labelFijo || op.model) it.label = nombreModelo(it); }
  if (esOmni(it)) it.color = t.beam.color || COLOR_TUBO_DEF;
  if (MODS[type]) { it.mod = MODS[type][op.mod] ? op.mod : 'none'; if (modDe(it)) it.len = haz(it).len; }
  doc.items.push(it);
  // Si hay un mueble elegido, lo nuevo se pone encima de él (al centro).
  const sel = selId == null ? null : byId(selId);
  if (sel && dimsDe(sel) && apilable(it)) { it.x = sel.x; it.y = sel.y; soltarAqui(it); }
  select(it.id); marcar(true);
  return it;
}
$('palette').addEventListener('click', e => {
  const b = e.target.closest('.esq-pal'); if (!b) return;
  agregar(b.dataset.type, { mod: b.dataset.mod === 'softbox' ? 'softbox' : undefined });
});

/* ---------- Buscador del catálogo y «Mi equipo» ---------- */
const sinAcentos = x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const NOM_MOD = { softbox: 'softbox', octa: 'octabox', strip: 'stripbox', parabolico: 'parabólico', dish: 'beauty dish', paraguas: 'paraguas', linterna: 'linterna',
  snoot: 'snoot', grid: 'grid', reflector: 'reflector', fresnel: 'fresnel', proyector: 'proyector' };
const CATALOGO = (() => {
  const mods = new Map();
  for (const tipo of ['flash', 'strobe', 'cob']) for (const [id, m] of Object.entries(MODS[tipo])) if (m.cat) mods.set(id, m.cat);
  return [
    ...Object.values(CAM).map(c => ({ k: 'cam', id: c.id, nombre: c.nombre, marca: c.marca, sub: `Cámara · sensor ${String(c.sensor).replace('.', ',')} mm` })),
    ...Object.values(LUZ).map(l => ({ k: 'luz', id: l.id, nombre: l.nombre, marca: l.marca, sub: `${NOMBRE_TIPO[l.tipo][0].toUpperCase() + NOMBRE_TIPO[l.tipo].slice(1)}${l.potencia ? ` · ${l.potencia} ${l.unidad}` : ''}` })),
    ...Object.values(MUEBLE).map(m => ({ k: 'mueble', id: m.id, nombre: m.nombre, marca: m.marca, sub: `${m.grupo || 'Mueble'} · ${Math.round(m.ancho)}×${Math.round(m.prof)}×${Math.round(m.alto)} cm` })),
    ...Object.values(LEN).map(l => ({ k: 'lente', id: l.id, nombre: l.nombre, marca: l.marca, sub: `Lente · ${l.min === l.max ? l.min : l.min + '-' + l.max} mm` })),
    ...Object.entries(PERS).map(([id, p]) => ({ k: 'persona', id, nombre: p.nombre, marca: 'Personas', sub: `Persona · ${metrosTxt(p.estatura || 170)}`, extra: 'modelo maniqui gente' })),
    ...[...mods.values()].map(m => ({ k: 'mod', id: m.id, nombre: m.nombre, marca: m.marca, sub: `Modificador · ${NOM_MOD[m.tipo]}${m.montura ? ' · ' + m.montura : ''}` }))
  ].map(e => Object.assign(e, { busca: sinAcentos(`${e.marca} ${e.nombre} ${e.sub} ${e.id} ${e.extra || ''}` + (IDI.actual !== 'es' ? ` ${_t(e.marca)} ${_t(e.nombre)} ${_t(e.sub)}` : '')) }));
})();
const entradaDe = (k, id) => CATALOGO.find(e => e.k === k && e.id === id);
// Usar una entrada: cámaras y luces se agregan; un lente o modificador se pone en lo elegido si encaja, o se agrega con su cámara o luz.
function usarEntrada(e) {
  const sel = selId == null ? null : byId(selId);
  if (e.k === 'cam') return agregar('camera', { model: e.id });
  if (e.k === 'luz') return agregar(LUZ[e.id].tipo, { model: e.id });
  if (e.k === 'mueble') return agregar('table', { model: e.id });
  if (e.k === 'persona') return agregar('subject', { persona: e.id });
  if (e.k === 'lente') {
    const l = LEN[e.id];
    if (sel && sel.type === 'camera' && encaja(l, camDe(sel))) { pushHist(); ponerLente(sel, l.id); changed(); syncPanel(); toast(`Lente cambiado a ${l.corto}.`); return sel; }
    const cam = encaja(l, CAM[CAM_DEF]) ? CAM_DEF : (Object.values(CAM).find(c => encaja(l, c)) || CAM[CAM_DEF]).id;
    return agregar('camera', { model: cam, lens: l.id });
  }
  if (e.k === 'mod') {
    if (sel && MODS[sel.type] && MODS[sel.type][e.id]) { pushHist(); sel.mod = e.id; sel.len = haz(sel).len; changed(); syncPanel(); toast(`Modificador: ${e.nombre}.`); return sel; }
    return agregar(MODS.strobe[e.id] ? 'strobe' : 'flash', { mod: e.id });
  }
}
const filaEntrada = e => `<li><button type="button" draggable="true" data-k="${e.k}" data-id="${esc(e.id)}"><strong>${esc(e.nombre)}</strong><small>${esc(e.sub)}</small></button></li>`;
let resultados = [];
function buscar() {
  const q = sinAcentos($('buscar').value).trim(), lista = $('resultados');
  if (!q) { lista.hidden = true; lista.innerHTML = ''; resultados = []; return; }
  const partes = q.split(/\s+/);
  resultados = CATALOGO.filter(e => partes.every(w => e.busca.includes(w)));
  const MAXR = 30;
  lista.innerHTML = resultados.slice(0, MAXR).map(filaEntrada).join('')
    + (resultados.length > MAXR ? `<li class="mas">${resultados.length - MAXR} más: escribe más para filtrar.</li>` : '')
    + (resultados.length ? '' : '<li class="mas">Nada con ese nombre. Prueba con la marca o el modelo (ej. «godox 600»).</li>');
  lista.hidden = false;
}

$('resultados').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) { const x = entradaDe(b.dataset.k, b.dataset.id); if (x) usarEntrada(x); } });
// «Mi equipo»: favoritos guardados en este navegador.
const CLAVE_MIO = 'lighting-diagram:mi-equipo';
function leerMio() { try { const a = JSON.parse(localStorage.getItem(CLAVE_MIO) || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch (_) { return []; } }
function pintarMio() {
  const lista = leerMio().map(c => { const [k, id] = c.split(':'); return entradaDe(k, id); }).filter(Boolean);
  $('mio').hidden = !lista.length;
  $('mio-lista').innerHTML = lista.map(e => `<button type="button" draggable="true" class="esq-chip" data-k="${e.k}" data-id="${esc(e.id)}" title="${esc(e.sub)}">${esc(e.nombre)}</button>`).join('');
}
$('mio-lista').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) { const x = entradaDe(b.dataset.k, b.dataset.id); if (x) usarEntrada(x); } });
const claveFav = it => it.type === 'subject' ? 'persona:' + (it.persona || PERS_DEF) : it.type === 'camera' ? 'cam:' + it.model : it.type === 'table' ? 'mueble:' + it.model : TIPOS_LUZ.includes(it.type) ? 'luz:' + it.model : null;
function syncFav(it) {
  const c = claveFav(it); $('b-fav').hidden = !c; if (!c) return;
  const esta = leerMio().includes(c);
  $('b-fav').setAttribute('aria-pressed', String(esta)); $('b-fav').textContent = esta ? '★ En «Mi equipo»' : '☆ Agregar a «Mi equipo»';
}
$('b-fav').addEventListener('click', () => {
  const it = byId(selId); const c = it && claveFav(it); if (!c) return;
  const a = leerMio(), i = a.indexOf(c);
  if (i >= 0) a.splice(i, 1); else a.push(c);
  try { localStorage.setItem(CLAVE_MIO, JSON.stringify(a.slice(-40))); } catch (_) { toast('No se pudo guardar «Mi equipo»: el almacenamiento de este navegador está lleno o en modo privado. Borra esquemas o poses que ya no uses.', 6000); }
  syncFav(it); pintarMio(); pintarCatalogo();
});
pintarMio();

/* ---------- Catálogo navegable: categoría → (tipo / marca) → modelo con sus datos ----------
   Toca para agregar (o para aplicar a lo elegido: un lente a su cámara, un modificador a su luz) o arrástralo al visor.
   La ☆ lo guarda en «Mi equipo». Con una luz o una cámara elegida, Modificadores y Lentes muestran solo lo que le sirve. */
const GENERICOS = [
  ['luces', 'softbox', 'Softbox (luz genérica)', 'Luz con softbox de 60 cm'], ['luces', 'umbrella', 'Sombrilla (luz genérica)', 'Luz con paraguas'], ['luces', 'dish', 'Beauty dish (luz genérica)', 'Luz con plato'],
  ['luces', 'window', 'Ventana', 'Luz natural de día'],
  ['control', 'reflector', 'Reflector de tela', 'Rebota la luz que le llega'], ['control', 'diffuser', 'Difusor / scrim', 'Abre y suaviza la luz que pasa'],
  ['set', 'bg', 'Fondo de papel', 'Con curva infinita en 3D'], ['set', 'note', 'Nota', 'Texto en la planta']
].concat(ORDER.filter(k => T[k].custom).map(k => ['propios', k, T[k].name, 'Objeto de objetos-custom.js']));
const CATEGORIAS = [
  ['camaras', 'Cámaras'], ['lentes', 'Lentes'], ['luces', 'Luces'], ['mods', 'Modificadores'], ['control', 'Control de luz'],
  ['set', 'Set y modelo'], ['muebles', 'Muebles'], ['video', 'Video'], ['mio', 'Mi equipo']
].concat(GENERICOS.some(g => g[0] === 'propios') ? [['propios', 'Mis objetos']] : []);
const catDe = e => e.k === 'cam' ? 'camaras' : e.k === 'lente' ? 'lentes' : e.k === 'luz' ? 'luces' : e.k === 'mod' ? 'mods' : e.k === 'persona' ? 'set'
  : e.k === 'mueble' ? (MUEBLE[e.id] && MUEBLE[e.id].grupo === 'Video y monitoreo' ? 'video' : 'muebles') : e.cat;
const ENTRADAS = CATALOGO.concat(GENERICOS.map(([cat, type, nombre, sub]) => ({ k: 'tipo', id: type, cat, nombre, marca: 'Genérico', sub, busca: sinAcentos(nombre + ' ' + sub + (IDI.actual !== 'es' ? ' ' + _t(nombre) + ' ' + _t(sub) : '')) })));
const SUBTIPO_LUZ = [['', 'Todas'], ['flash', 'Flash'], ['strobe', 'Estrobo'], ['cob', 'LED COB'], ['panel', 'Panel'], ['tube', 'Tubo']];
let catAct = 'luces', catMarca = '', catSub = '';
try { const c = localStorage.getItem('lighting-diagram:cat'); if (CATEGORIAS.some(x => x[0] === c)) catAct = c; } catch (_) { }

// Ícono de línea (js/iconos.js) según el tipo de equipo: todos del mismo estilo.
const ICO = window.LightingDiagramIconos;
const ICO_LUZ = { flash: 'flash', strobe: 'estrobo', cob: 'cob', panel: 'panel', tube: 'tubo' };
const ICO_MOD = { softbox: 'softbox', octa: 'octa', strip: 'strip', parabolico: 'paraguas', dish: 'dish', paraguas: 'paraguas', linterna: 'linterna', snoot: 'snoot', grid: 'grid', reflector: 'estrobo', fresnel: 'fresnel', proyector: 'proyector' };
const ICO_TIPO = { softbox: 'softbox', umbrella: 'paraguas', dish: 'dish', window: 'ventana', reflector: 'reflector', diffuser: 'difusor', subject: 'modelo', bg: 'fondo', note: 'nota' };
const ICO_FAMILIA = { mesa: 'mesa', asiento: 'silla', respaldo: 'silla', sofa: 'sofa', caja: 'caja', cilindro: 'caja', estante: 'estante', cama: 'sofa', plano: 'fondo', planta: 'planta_deco', monitor: 'monitor' };
const ICO_CAT = { camaras: 'camara', lentes: 'lente', luces: 'estrobo', mods: 'softbox', control: 'reflector', set: 'modelo', muebles: 'mesa', video: 'monitor', mio: 'estrella', propios: 'caja' };
function nombreIcono(e) {
  if (e.k === 'cam') return 'camara';
  if (e.k === 'lente') return 'lente';
  if (e.k === 'luz') return ICO_LUZ[LUZ[e.id].tipo] || 'estrobo';
  if (e.k === 'mod') { const m = MODS.strobe[e.id] || MODS.flash[e.id]; return (m && ICO_MOD[m.cat.tipo]) || 'softbox'; }
  if (e.k === 'persona') return 'modelo';
  if (e.k === 'tipo') return ICO_TIPO[e.id] || 'caja';
  if (e.k === 'mueble') {
    const m = MUEBLE[e.id], n = sinAcentos(m.nombre);
    if (m.grupo === 'Video y monitoreo' && m.familia !== 'monitor') return /atem|switch|roland|rgblink/.test(n) ? 'switcher' : /gimbal|crane|rs 4/.test(n) ? 'gimbal'
      : /mic|rode|zoom|sennheiser|lavalier|grabador/.test(n) ? 'microfono' : /slider|dolly/.test(n) ? 'tubo' : /tripode|flowtech|jib/.test(n) ? 'gimbal' : 'caja';
    return ICO_FAMILIA[m.familia] || 'caja';
  }
  return 'caja';
}
// Foto del modelo 3D de cada equipo (iconos/equipo.webp, hecha con herramientas/miniaturas.sh); si no hay, ícono de línea.
const MINI = window.LightingDiagramMiniaturas, MINI_POS = {};
if (MINI) MINI.lista.forEach((k, i) => { MINI_POS[k] = `${i % MINI.columnas * 100 / (MINI.columnas - 1)}% ${Math.floor(i / MINI.columnas) * 100 / (MINI.filas - 1)}%`; });
const miniatura = clave => MINI_POS[clave] ? `<span class="cat-ico mini" aria-hidden="true"><i style="background-position:${MINI_POS[clave]};background-size:${MINI.columnas * 100}% ${MINI.filas * 100}%"></i></span>` : '';
const icono = e => miniatura(e.k + ':' + e.id) || `<span class="cat-ico">${ICO ? ICO.svg(nombreIcono(e)) : ''}</span>`;
const MINI_CAT = { camaras: 'cam:sony-a7-iv', lentes: 'lente:sony-24-70-gm2', luces: 'luz:godox-ad600pro-ii', mods: 'mod:gen-octa-120', control: 'tipo:reflector', set: 'persona:mujer-casual', muebles: 'mueble:silla', video: 'mueble:bm-video-assist-7' };
// Miniatura de un elemento ya puesto en el esquema (panel de propiedades).
function miniaturaDe(it) {
  return miniatura(it.type === 'camera' ? 'cam:' + camDe(it).id : it.type === 'table' ? 'mueble:' + muebleDe(it).id : it.type === 'subject' ? 'persona:' + (it.persona || PERS_DEF) : LUZ[it.model] ? 'luz:' + it.model : 'tipo:' + it.type);
}
const claveEntrada = e => e.k === 'tipo' ? null : `${e.k}:${e.id}`;
function filaCatalogo(e, aviso) {
  const clave = claveEntrada(e), fav = clave && leerMio().includes(clave);
  const datos = e.k === 'tipo' ? `data-type="${esc(e.id)}"` : `data-k="${e.k}" data-id="${esc(e.id)}"`;
  return `<li><button type="button" class="cat-item" draggable="true" ${datos} title="${esc(e.nombre)}">${icono(e)}<span><strong>${esc(e.nombre)}</strong><small>${aviso ? `<span class="aviso-montura">${esc(aviso)} · </span>` : ''}${esc(e.sub)}</small></span></button>`
    + (clave ? `<button type="button" class="cat-fav" data-fav="${esc(clave)}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de' : 'Agregar a'} «Mi equipo»">${fav ? '★' : '☆'}</button>` : '<span></span>') + '</li>';
}
function pintarCatalogo() {
  const q = sinAcentos($('buscar').value).trim();
  $('cat-tabs').innerHTML = CATEGORIAS.map(([id, nombre]) => {
    const n = id === 'mio' ? leerMio().length : ENTRADAS.filter(e => catDe(e) === id).length;
    return `<button type="button" role="tab" data-cat="${id}" aria-selected="${!q && id === catAct}" title="${esc(_t(nombre))} (${n})">${miniatura(MINI_CAT[id]) || (ICO ? ICO.svg(ICO_CAT[id] || 'caja') : '')}${esc(nombre.replace(' y modelo', '').replace('Control de luz', 'Control').replace('Modificadores', 'Modific.'))}<small>${n}</small></button>`;
  }).join('');
  const sel = selId == null ? null : byId(selId);
  let lista, ctx = '';
  if (q) { const partes = q.split(/\s+/); lista = ENTRADAS.filter(e => partes.every(w => e.busca.includes(w))); $('cat-filtros').innerHTML = ''; }
  else if (catAct === 'mio') { lista = leerMio().map(c => { const [k, id] = c.split(':'); return entradaDe(k, id); }).filter(Boolean); $('cat-filtros').innerHTML = ''; }
  else {
    lista = ENTRADAS.filter(e => catDe(e) === catAct);
    // Contexto: lentes de la cámara elegida; modificadores que acepta la luz elegida.
    if (catAct === 'lentes' && sel && sel.type === 'camera') { const cam = camDe(sel); lista = lista.filter(e => encaja(LEN[e.id], cam)); ctx = `Lentes para ${cam.nombre} (toca uno para ponérselo).`; }
    if (catAct === 'mods' && sel && MODS[sel.type]) { lista = lista.filter(e => MODS[sel.type][e.id]); ctx = `Modificadores para «${sel.label || nombreModelo(sel)}» (toca uno para ponérselo).`; }
    if (catAct === 'luces' && catSub) lista = lista.filter(e => e.k === 'luz' && LUZ[e.id].tipo === catSub);
    const marcas = [...new Set(lista.map(e => e.marca))].sort((a, b) => (a === 'Genérico') - (b === 'Genérico') || a.localeCompare(b));
    if (catMarca && !marcas.includes(catMarca)) catMarca = '';
    if (catMarca) lista = lista.filter(e => e.marca === catMarca);
    $('cat-filtros').innerHTML = (catAct === 'luces' ? SUBTIPO_LUZ.map(([v, n]) => `<button type="button" data-sub="${v}" aria-pressed="${catSub === v}">${n}</button>`).join('') : '')
      + (marcas.length > 1 || catMarca ? `<select id="cat-marca" aria-label="Marca"><option value="">Todas las marcas</option>${marcas.map(m => `<option${m === catMarca ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select>` : '');
  }
  $('cat-contexto').hidden = !ctx; $('cat-contexto').textContent = ctx;
  if (!lista.length) { $('cat-lista').innerHTML = `<li class="cat-vacio">${q ? 'Nada con ese nombre. Prueba con la marca o el modelo (ej. «godox 600»).' : catAct === 'mio' ? 'Toca la ☆ de cualquier equipo para tenerlo aquí.' : 'No hay nada en esta categoría con ese filtro.'}</li>`; return; }
  // Agrupado por marca (salvo al buscar o en «Mi equipo»).
  const mLuz = sel && LUZ[sel.model] && LUZ[sel.model].montura;
  const aviso = e => e.k === 'mod' && mLuz && MODS[sel.type] && MODS[sel.type][e.id] && MODS[sel.type][e.id].cat.montura && MODS[sel.type][e.id].cat.montura !== mLuz && MODS[sel.type][e.id].cat.montura !== 'zapata' ? 'con adaptador' : '';
  let html = '', grupo = null;
  for (const e of lista.slice(0, 400)) {
    if (!q && catAct !== 'mio' && e.marca !== grupo) { grupo = e.marca; html += `<li class="cat-grupo">${esc(grupo)}</li>`; }
    html += filaCatalogo(e, aviso(e));
  }
  $('cat-lista').innerHTML = html;
}
$('cat-tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]'); if (!b) return;
  catAct = b.dataset.cat; catMarca = ''; catSub = ''; $('buscar').value = '';
  try { localStorage.setItem('lighting-diagram:cat', catAct); } catch (_) { }
  pintarCatalogo(); $('cat-lista').scrollTop = 0;
});
$('cat-filtros').addEventListener('click', e => { const b = e.target.closest('[data-sub]'); if (b) { catSub = b.dataset.sub; pintarCatalogo(); } });
$('cat-filtros').addEventListener('change', e => { if (e.target.id === 'cat-marca') { catMarca = e.target.value; pintarCatalogo(); } });
$('cat-lista').addEventListener('click', e => {
  const f = e.target.closest('[data-fav]');
  if (f) {
    const a = leerMio(), i = a.indexOf(f.dataset.fav);
    if (i >= 0) a.splice(i, 1); else a.push(f.dataset.fav);
    try { localStorage.setItem(CLAVE_MIO, JSON.stringify(a.slice(-60))); } catch (_) { }
    pintarCatalogo(); const it = selId == null ? null : byId(selId); if (it) syncFav(it); return;
  }
  const b = e.target.closest('.cat-item'); if (!b) return;
  if (b.dataset.type) agregar(b.dataset.type, {});
  else { const x = entradaDe(b.dataset.k, b.dataset.id); if (x) usarEntrada(x); }
});
$('cat-lista').addEventListener('dragstart', e => datosArrastre(e, e.target));
$('buscar').addEventListener('input', pintarCatalogo);
$('buscar').addEventListener('keydown', e => {
  if (e.key === 'Enter') { const b = $('cat-lista').querySelector('.cat-item'); if (b) { e.preventDefault(); b.click(); } }
  if (e.key === 'Escape') {
    if ($('buscar').value) { $('buscar').value = ''; pintarCatalogo(); }
    else if (angosta()) { ponerPanel('izq', false); $('lienzos').focus({ preventScroll: true }); }
  }
});
pintarCatalogo();

/* ---------- Zoom y desplazamiento de la planta: pellizco con dos dedos, Ctrl + rueda (o el gesto del touchpad) ---------- */
let zoom = 1, centro = null;
function vistaBox() {
  const W = doc.sala.ancho, H = doc.sala.largo;
  if (zoom <= 1.001) { zoom = 1; centro = null; $('b-ajustar').hidden = true; return `0 0 ${W} ${H}`; }
  const w = W / zoom, h = H / zoom;
  centro = centro || { x: W / 2, y: H / 2 };
  centro.x = clamp(centro.x, w / 2, W - w / 2); centro.y = clamp(centro.y, h / 2, H - h / 2);
  $('b-ajustar').hidden = false;
  return `${(centro.x - w / 2).toFixed(1)} ${(centro.y - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
}
// Acerca o aleja dejando fijo el punto p (coordenadas de la sala).
function zoomEn(p, nuevo) {
  const W = doc.sala.ancho, H = doc.sala.largo, z0 = zoom;
  nuevo = clamp(nuevo, 1, 8); if (Math.abs(nuevo - z0) < 1e-3) return;
  const c = centro || { x: W / 2, y: H / 2 };
  centro = { x: p.x + (c.x - p.x) * z0 / nuevo, y: p.y + (c.y - p.y) * z0 / nuevo };
  zoom = nuevo; svg.setAttribute('viewBox', vistaBox());
}
svg.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return; // sin Ctrl la rueda desplaza la página, como siempre
  e.preventDefault(); zoomEn(pt(e), zoom * Math.exp(-e.deltaY * .0025));
}, { passive: false });
$('b-ajustar').addEventListener('click', () => { zoom = 1; svg.setAttribute('viewBox', vistaBox()); });
const dedos = new Map(); let pellizco = null;
function medioYDist() { const [a, b] = [...dedos.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; }

/* ---------- Lienzo: pointer events (dedo, lápiz y mouse) ---------- */
function pt(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
svg.addEventListener('pointerdown', e => {
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (dedos.size === 2) { // segundo dedo: deja de arrastrar y empieza el pellizco
    if (drag && drag.moved) { const it = byId(drag.id); if (it) soltarAqui(it); }
    drag = null; const m = medioYDist(); pellizco = { m, z: zoom, c: centro ? Object.assign({}, centro) : { x: doc.sala.ancho / 2, y: doc.sala.largo / 2 } };
    e.preventDefault(); return;
  }
  if (dedos.size > 2) return;
  const g = e.target.closest('[data-id]');
  if (!g) { if (selId != null) { selId = null; render(); syncPanel(); } return; }
  const id = +g.dataset.id; select(id);
  if (modoVer) return;
  const it = byId(id), p = pt(e);
  drag = { id, dx: it.x - p.x, dy: it.y - p.y, snap: snapshot(), moved: false };
  try { svg.setPointerCapture(e.pointerId); } catch (_) { }
  e.preventDefault();
});
svg.addEventListener('pointermove', e => {
  if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pellizco && dedos.size === 2) {
    const m = medioYDist(), r = svg.getBoundingClientRect();
    const nuevo = clamp(pellizco.z * m.d / pellizco.m.d, 1, 8);
    // El punto medio entre los dedos se queda bajo los dedos (zoom) y lo sigue (paneo).
    const escala = doc.sala.ancho / nuevo / r.width;
    zoom = nuevo; centro = { x: pellizco.c.x - (m.x - pellizco.m.x) * escala, y: pellizco.c.y - (m.y - pellizco.m.y) * escala };
    svg.setAttribute('viewBox', vistaBox()); return;
  }
  if (!drag) return;
  const it = byId(drag.id); if (!it) return;
  const p = pt(e), nx = clamp(p.x + drag.dx, 0, doc.sala.ancho), ny = clamp(p.y + drag.dy, 0, doc.sala.largo);
  if (!drag.moved && (Math.abs(nx - it.x) > 1 || Math.abs(ny - it.y) > 1)) { pushHist(drag.snap); drag.moved = true; }
  const m = e.altKey ? { dx: nx - it.x, dy: ny - it.y } : limitar(it, it.x, it.y, nx - it.x, ny - it.y); // Alt: sin choques
  Ap.moverConCarga(doc.items, it, m.dx, m.dy); changed();
});
const quitarDedo = e => { dedos.delete(e.pointerId); if (dedos.size < 2) pellizco = null; };
svg.addEventListener('pointerup', quitarDedo); svg.addEventListener('pointercancel', quitarDedo);
const endDrag = () => {
  if (drag && drag.moved) { const it = byId(drag.id); if (it && soltarAqui(it)) { changed(); syncPanel(); } }
  drag = null;
};
svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);

function undo() {
  if (!hist.length) { toast('No hay nada que deshacer.'); return; }
  doc = JSON.parse(hist.pop());
  if (selId != null && !byId(selId)) selId = null;
  syncAll(); marcar(true);
}
$('b-undo').addEventListener('click', undo);
window.addEventListener('keydown', e => {
  if (modoVer) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') e.preventDefault(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); guardar(); return; }
  if (!atajoLibre(e)) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
  const it = selId == null ? null : byId(selId); if (!it) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSel(); return; }
  const step = e.shiftKey ? 20 : 5, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (!d) return; e.preventDefault(); beginEdit();
  const mv = limitar(it, it.x, it.y, clamp(it.x + d[0], 0, doc.sala.ancho) - it.x, clamp(it.y + d[1], 0, doc.sala.largo) - it.y); Ap.moverConCarga(doc.items, it, mv.dx, mv.dy);
  soltarAqui(it); changed(); syncPanel();
});
window.addEventListener('keyup', endEdit);

/* ---------- «Mis esquemas»: biblioteca en el navegador (localStorage) ---------- */
const CLAVE = 'lighting-diagram:biblioteca:v1', CLAVE_ULTIMO = 'lighting-diagram:ultimo';
function leerBiblio() { try { const a = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(a) ? a.filter(x => x && typeof x.id === 'string' && x.doc) : []; } catch (_) { return []; } }
function escribirBiblio(a) {
  try { localStorage.setItem(CLAVE, JSON.stringify(a)); return true; }
  catch (_) { toast('No se pudo guardar en este navegador (¿almacenamiento lleno o modo privado?). Usa «Guardar archivo».', 6000); return false; }
}
const recordarUltimo = id => { try { if (id) localStorage.setItem(CLAVE_ULTIMO, id); else localStorage.removeItem(CLAVE_ULTIMO); } catch (_) { } };
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fechaCorta = ms => new Date(ms).toLocaleString(LOCAL, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function pintarBiblio() {
  const lista = leerBiblio().sort((a, b) => (b.updated || 0) - (a.updated || 0));
  $('biblio-vacia').hidden = lista.length > 0;
  $('biblio').innerHTML = lista.map(e => {
    const n = Array.isArray(e.doc.items) ? e.doc.items.length : 0;
    return `<li class="bib-fila${e.id === esquemaId ? ' actual' : ''}">
      <button type="button" class="bib-abrir" data-id="${esc(e.id)}"><strong>${esc(e.doc.title || 'Sin título')}</strong><small>${n === 1 ? '1 elemento' : n + ' elementos'} · ${esc(fechaCorta(e.updated || 0))}</small></button>
      <span class="bib-acciones"><button type="button" class="boton chico" data-accion="dup" data-id="${esc(e.id)}">Duplicar</button><button type="button" class="boton chico peligro" data-accion="borrar" data-id="${esc(e.id)}">Borrar</button></span>
    </li>`;
  }).join('');
}
function guardar(auto) {
  if (modoVer) return false;
  guardarVarianteActual();
  const lista = leerBiblio(), ahora = Date.now();
  const copia = JSON.parse(snapshot());
  const i = esquemaId ? lista.findIndex(e => e.id === esquemaId) : -1;
  if (i >= 0) { lista[i].doc = copia; lista[i].updated = ahora; }
  else { esquemaId = nuevoId(); lista.push({ id: esquemaId, doc: copia, updated: ahora }); }
  if (!escribirBiblio(lista)) return false;
  recordarUltimo(esquemaId);
  guardarVersion(esquemaId, copia, auto === true ? 'auto' : 'guardar');
  // En la app, cada «Guardar» deja además una copia en Documentos/lighting-diagram/esquemas.
  if (NAT.activo) NAT.respaldo(`${slug()}-${esquemaId}.ldiagram`, JSON.stringify(copia, null, 1)).catch(() => { if (auto !== true) toast('Quedó guardado en la app, pero no se pudo dejar la copia en Documentos/lighting-diagram. Usa «Guardar archivo…» para tener una copia aparte.', 6000); });
  dirty = false; borrarRecuperacion();
  estado((auto === true ? 'Guardado automático ' : 'Guardado en este navegador ') + new Date(ahora).toLocaleTimeString(LOCAL, { hour: '2-digit', minute: '2-digit' }), 'ok');
  pintarBiblio();
  return true;
}

/* ---------- Guardado automático y versiones anteriores (js/nucleo/versiones.js) ---------- */
// Un esquema que ya está en «Mis esquemas» se guarda solo cada tantos minutos y cada guardado deja una versión.
// Uno que nunca se ha guardado queda en una copia de recuperación: si la página se cierra, se ofrece al volver.
const VE = window.LightingDiagramVersiones;
const CLAVE_AUTO = 'lighting-diagram:autoguardado', CLAVE_RECUPERAR = 'lighting-diagram:recuperar';
let ultimoCambio = 0, ultimoAuto = Date.now();
function leerVersiones(id) { try { return VE.leer(localStorage.getItem(VE.clave(id))); } catch (_) { return []; } }
// Si el almacenamiento se llena, se sueltan las versiones más viejas de todos los esquemas (nunca los esquemas) y se reintenta.
function escribirVersiones(id, lista) {
  const poner = () => localStorage.setItem(VE.clave(id), JSON.stringify(lista));
  try { poner(); return true; } catch (_) { }
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); if (!k || !k.startsWith(VE.PREFIJO) || k === VE.clave(id)) continue;
      const otras = VE.leer(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(otras.slice(Math.ceil(otras.length / 2))));
    }
    lista.splice(0, Math.floor(lista.length / 2)); poner(); return true;
  } catch (_) { return false; }
}
function guardarVersion(id, copia, motivo) {
  if (!VE || !id) return;
  // La foto del resultado no se repite en cada versión (pesa): se guarda la versión sin ella y al abrirla se conserva la actual.
  if (copia.resultado && copia.resultado.img) copia = Object.assign({}, copia, { resultado: Object.assign({}, copia.resultado, { img: null }) });
  if (copia.plano) copia = Object.assign({}, copia, { plano: Object.assign({}, copia.plano, { img: null }) });
  const r = VE.agregar(leerVersiones(id), copia, Date.now(), motivo);
  if (r.nueva && !escribirVersiones(id, r.lista)) estado('Guardado, pero no cupo la versión anterior en este navegador', 'sucio');
}
const borrarVersiones = id => { try { localStorage.removeItem(VE.clave(id)); } catch (_) { } };
const minutosAuto = () => { try { const v = localStorage.getItem(CLAVE_AUTO); return v == null ? 2 : Math.max(0, +v || 0); } catch (_) { return 2; } };
// El ejemplo sin tocar y un esquema vacío no se recuperan: no hay nada que perder.
let ejemploTexto = null;
function valeRecuperar() {
  if (!doc.items.length && !doc.title) return false;
  if (ejemploTexto == null) ejemploTexto = JSON.stringify(cleanDoc(sample()));
  return snapshot() !== ejemploTexto;
}
function guardarRecuperacion() { try { localStorage.setItem(CLAVE_RECUPERAR, JSON.stringify({ t: Date.now(), id: esquemaId, doc: JSON.parse(snapshot()) })); } catch (_) { } }
function borrarRecuperacion() { try { localStorage.removeItem(CLAVE_RECUPERAR); } catch (_) { } }
function leerRecuperacion() {
  try { const r = JSON.parse(localStorage.getItem(CLAVE_RECUPERAR) || 'null'); return r && Number.isFinite(r.t) && r.doc && Array.isArray(r.doc.items) ? r : null; } catch (_) { return null; }
}
// Revisa cada 15 s. No guarda a la mitad de un arrastre ni mientras escribes (espera 3 s sin cambios).
setInterval(() => {
  if (!dirty || drag || editing || Date.now() - ultimoCambio < 3000 || modoVer) return;
  if (valeRecuperar()) guardarRecuperacion();
  const min = minutosAuto();
  if (min > 0 && esquemaId && Date.now() - ultimoAuto >= min * 60000) { ultimoAuto = Date.now(); guardar(true); }
}, 15000);
function pintarVersiones() {
  const lista = esquemaId ? leerVersiones(esquemaId).reverse() : [];
  $('versiones-vacio').textContent = esquemaId ? 'Todavía no hay versiones de este esquema: se van guardando con «Guardar» y con el guardado automático.'
    : 'Este esquema todavía no está en «Mis esquemas». Guárdalo (Ctrl S) y desde ahí se van guardando sus versiones.';
  $('versiones-vacio').hidden = lista.length > 0;
  $('versiones-lista').innerHTML = lista.map((v, i) => {
    const r = VE.resumen(v.doc), dif = i < lista.length - 1 ? VE.diferencia(lista[i + 1].doc, v.doc) : 'la primera';
    return `<li><span><strong>${esc(fechaCorta(v.t))}</strong> · ${esc(VE.textoMotivo(v.motivo))}<small>${esc(r.titulo)} · ${r.elementos === 1 ? '1 elemento' : r.elementos + ' elementos'} · ${esc(dif)}</small></span>`
      + `<button type="button" class="boton chico" data-version="${v.t}">${i === 0 && !dirty ? 'Es la actual' : 'Abrir'}</button></li>`;
  }).join('');
}
$('versiones-lista').addEventListener('click', async e => {
  const b = e.target.closest('[data-version]'); if (!b || !esquemaId) return;
  const v = leerVersiones(esquemaId).find(x => x.t === +b.dataset.version); if (!v) return;
  if (dirty && !await confirmar('Hay cambios sin guardar. Se guardan como una versión antes de abrir la otra. ¿Continuar?', 'Abrir versión')) return;
  // Lo que estaba abierto queda como versión: «Abrir» siempre se puede deshacer desde esta misma lista.
  guardarVersion(esquemaId, JSON.parse(snapshot()), 'restaurar');
  const id = esquemaId, vd = JSON.parse(JSON.stringify(v.doc));
  if (vd.resultado && !vd.resultado.img && doc.resultado && doc.resultado.img) vd.resultado.img = doc.resultado.img;
  if (vd.plano && !vd.plano.img && doc.plano) vd.plano.img = doc.plano.img;
  cargar(vd, id, 'Versión del ' + fechaCorta(v.t) + ' abierta. Guarda para quedarte con ella.'); marcar(true);
  estado('Versión del ' + fechaCorta(v.t) + ' abierta, sin guardar', 'sucio');
  pintarVersiones();
});
function abrirVersiones() { pintarVersiones(); const d = $('versiones'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
$('b-versiones').addEventListener('click', abrirVersiones);
$('b-versiones2').addEventListener('click', abrirVersiones);
$('versiones-cerrar').addEventListener('click', () => { const d = $('versiones'); if (d.close) d.close(); else d.removeAttribute('open'); });
$('f-autoguardado').value = String(minutosAuto());
if (!$('f-autoguardado').value) $('f-autoguardado').value = '2';
$('f-autoguardado').addEventListener('change', e => {
  try { localStorage.setItem(CLAVE_AUTO, e.target.value); } catch (_) { }
  ultimoAuto = Date.now();
  toast(+e.target.value ? `Se guarda solo cada ${e.target.value === '1' ? 'minuto' : e.target.value + ' minutos'} (los esquemas que ya están en «Mis esquemas»).` : 'Guardado automático apagado. Tus cambios sin guardar se siguen recuperando si se cierra la página.', 5000);
});
// Un esquema es un objeto con su lista «items» (v1 y v2). Cualquier otro JSON (o texto) no se abre.
function leerEsquema(texto) {
  const d = JSON.parse(texto);
  if (!d || typeof d !== 'object' || Array.isArray(d) || !Array.isArray(d.items)) throw new Error('no es un esquema de lighting-diagram');
  return d;
}
function cargar(d, id, mensaje) {
  // Si algo del archivo rompe el dibujo, se regresa al esquema que estaba abierto y se avisa (quien llama muestra el error).
  const antes = { doc, esquemaId, selId, dirty };
  try { doc = cleanDoc(d); esquemaId = id; selId = null; dirty = false; syncAll(); }
  catch (e) { doc = antes.doc; esquemaId = antes.esquemaId; selId = antes.selId; dirty = antes.dirty; try { if (doc) syncAll(); } catch (_) { } throw e; }
  hist.length = 0; pintarBiblio(); if (!modoVer) borrarRecuperacion();
  if (omitidos) toast((omitidos === 1 ? 'Se omitió un elemento de un tipo' : `Se omitieron ${omitidos} elementos de tipos`) + ' que esta versión no conoce. Si era un objeto custom, agrégalo a objetos-custom.js y vuelve a abrir el esquema.', 7000);
  else if (leidoFuturo) toast('Este esquema se hizo con una versión más nueva de lighting-diagram y algunos datos pueden no verse. Actualiza desde Archivo → Buscar actualizaciones.', 7000);
  if (mensaje) estado(mensaje, id ? 'ok' : '');
}
const confirmarSiSucio = async () => !dirty || await confirmar('Hay cambios sin guardar. ¿Continuar de todos modos?', 'Continuar sin guardar');
$('b-guardar').addEventListener('click', guardar);
$('biblio').addEventListener('click', async e => {
  const abrir = e.target.closest('.bib-abrir'), acc = e.target.closest('[data-accion]');
  const lista = leerBiblio();
  if (abrir) {
    const ent = lista.find(x => x.id === abrir.dataset.id); if (!ent || !await confirmarSiSucio()) return;
    cargar(ent.doc, ent.id, 'Abierto desde «Mis esquemas»'); recordarUltimo(ent.id);
  } else if (acc && acc.dataset.accion === 'dup') {
    const ent = lista.find(x => x.id === acc.dataset.id); if (!ent) return;
    const d = JSON.parse(JSON.stringify(ent.doc)); d.title = ('Copia de ' + (d.title || 'Sin título')).slice(0, MAX.title);
    lista.push({ id: nuevoId(), doc: d, updated: Date.now() });
    if (escribirBiblio(lista)) { pintarBiblio(); toast('Esquema duplicado.'); }
  } else if (acc && acc.dataset.accion === 'borrar') {
    const ent = lista.find(x => x.id === acc.dataset.id); if (!ent) return;
    if (!await confirmar(`¿Borrar «${ent.doc.title || 'Sin título'}» de «Mis esquemas»? No se puede deshacer.`, 'Borrar')) return;
    if (!escribirBiblio(leerBiblio().filter(x => x.id !== ent.id))) return;
    borrarVersiones(ent.id);
    if (ent.id === esquemaId) { esquemaId = null; recordarUltimo(null); marcar(true); }
    pintarBiblio(); toast('Esquema borrado.');
  }
});
$('b-new').addEventListener('click', async () => { if (!await confirmarSiSucio()) return; cargar(blank(), null, 'Esquema nuevo. Agrega elementos desde «Agregar».'); recordarUltimo(null); });
$('b-ejemplo').addEventListener('click', async () => { if (!await confirmarSiSucio()) return; cargar(sample(), null); marcar(true); recordarUltimo(null); });

/* ---------- Archivos (JSON y PNG) ---------- */
$('file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > MAX_ARCHIVO) { toast('No se abrió: el archivo pasa de 512 KB y un esquema pesa mucho menos. Elige un archivo .ldiagram o .json de lighting-diagram.', 6000); return; }
  try {
    const d = leerEsquema(await f.text());
    if (!await confirmarSiSucio()) return;
    cargar(d, null); marcar(true); if (!omitidos && !leidoFuturo) toast('Archivo abierto. Pulsa «Guardar» para guardarlo en «Mis esquemas».');
  } catch (err) { anotarError(err); toast('No se abrió: el archivo no es un esquema de lighting-diagram o está dañado. Elige un archivo .ldiagram o .json guardado con «Guardar archivo».', 6000); }
});
const slug = () => (doc.title || 'esquema-luz').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'esquema-luz';
async function descargar(blob, nombre) {
  if (NAT.activo) {
    try {
      const png = blob.type === 'image/png', pdf = blob.type === 'application/pdf';
      const tipo = png ? 'png' : pdf ? 'pdf' : blob.type.startsWith('text/plain') ? 'txt' : 'json';
      const ruta = await NAT.guardarComo(png || pdf ? new Uint8Array(await blob.arrayBuffer()) : await blob.text(), nombre, tipo);
      if (ruta) toast('Guardado en ' + ruta, 4000);
    } catch (e) { toast('No se pudo guardar el archivo (' + ((e && e.message) || e) + '). Prueba en otra carpeta, como Documentos.', 7000); }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
// En la app se guarda como .ldiagram (se abre con doble clic); en el navegador, .json. Los dos son el mismo JSON.
$('b-archivo').addEventListener('click', () => descargar(new Blob([JSON.stringify(doc, null, 1)], { type: 'application/json' }), slug() + (NAT.activo ? '.ldiagram' : '.json')));
if (NAT.activo && NAT.alAbrirArchivo) NAT.alAbrirArchivo(async (nombre, texto) => {
  if (typeof texto !== 'string' || texto.length > MAX_ARCHIVO) { toast(`No se abrió ${nombre}: pasa de 512 KB y un esquema pesa mucho menos. Elige un archivo .ldiagram o .json de lighting-diagram.`, 6000); return; }
  try {
    const d = leerEsquema(texto);
    if (!await confirmarSiSucio()) return;
    cargar(d, null); marcar(true); if (!omitidos && !leidoFuturo) toast(`Abierto: ${nombre}. Pulsa «Guardar» para tenerlo en «Mis esquemas».`, 5000);
  } catch (err) { anotarError(err); toast(`No se abrió ${nombre}: no es un esquema de lighting-diagram o está dañado. Elige otro archivo .ldiagram o .json.`, 6000); }
});
$('b-png').addEventListener('click', async () => {
  const btn = $('b-png'); btn.disabled = true;
  try {
    // El lado largo a 3840 px (4K), con las proporciones de la sala, sobre blanco y sin marcas de selección.
    const W = doc.sala.ancho, H = doc.sala.largo, k = 3840 / Math.max(W, H), pw = Math.round(W * k), ph = Math.round(H * k);
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="0 0 ${W} ${H}">${scene(true)}</svg>`;
    const img = new Image();
    await new Promise((ok, bad) => { img.onload = ok; img.onerror = bad; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); });
    const c = document.createElement('canvas'); c.width = pw; c.height = ph;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, pw, ph); x.drawImage(img, 0, 0, pw, ph);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    if (!blob) throw new Error('png');
    descargar(blob, slug() + '.png');
  } catch (err) { toast('No se pudo crear la imagen de la planta. Prueba otra vez; si sigue, guarda el esquema y vuelve a abrir la página.', 6000); }
  btn.disabled = false;
});

$('b-foto').addEventListener('click', async () => {
  if (!v3d || vista === '2d') { toast('Abre la vista 3D (o «Ver por esta cámara») para guardar la foto.'); return; }
  try { const b = await v3d.foto(); if (!b) throw new Error('png'); descargar(b, slug() + '-foto.png'); } catch (_) { toast('No se pudo crear la foto del 3D. Prueba otra vez con «Calidad baja» en la barra de opciones.', 6000); }
});

/* ---------- Ficha del set (js/ficha.js): planta, 3D, ajustes de cada luz, cámaras y equipo, en PNG o PDF ---------- */
function datosFicha() {
  const lec = medir(), p = lec && lec.punto;
  const porLuz = new Map(lec ? lec.porLuz.map(x => [x.id, x]) : []);
  const luces = doc.items.filter(esLuz).map((it, i) => {
    const md = modDe(it), d = p ? Math.hypot(it.x - p.x, it.y - p.y, (+it.z || 0) - p.z) : null, l = porLuz.get(it.id);
    return { n: i + 1, nombre: [it.label && it.label !== nombreModelo(it) ? it.label : '', nombreModelo(it), it.detail].filter(Boolean).join(' · '),
      mod: md ? md.name : it.mod === 'card' ? 'Tarjeta de rebote' : '', potencia: FO.textoPotencia(it.pasos || 0, luzFoto(it).clase),
      altura: `${metrosTxt(+it.z || 0)} · ${Math.round(it.tilt || 0)}°`, distancia: d == null ? '' : metrosTxt(d),
      lectura: l ? FO.textoF(l.N) + (l.vis != null && l.vis < .95 ? ' (tapada)' : '') : '', color: it.color || '#f2a900' };
  });
  const camaras = doc.items.filter(i => i.type === 'camera').map(c => `CAM ${numCam(c)} · ${camDe(c).nombre} · ${lenteDe(c).nombre}${lenteDe(c).min !== lenteDe(c).max ? ` a ${Math.round(c.focal)} mm` : ''} · f/${String(c.apertura || 5.6).replace('.', ',')} · ISO ${doc.ajustes.iso} · 1/${doc.ajustes.obturador}`);
  const g = listaEquipo(), orden = ['Cámaras', 'Luces', 'Modificadores', 'Soportes', 'Control de luz', 'Fondos', 'Muebles y props', 'Video y monitoreo', 'Personas', 'Seguridad'];
  const fecha = new Date().toLocaleDateString(LOCAL, { day: 'numeric', month: 'long', year: 'numeric' });
  return { titulo: doc.title || 'Esquema de iluminación', sub: `${fecha} · Sala ${N.textoSala(doc.sala)} · ISO ${doc.ajustes.iso} · 1/${doc.ajustes.obturador}`,
    lectura: lec ? `Lectura en la cara: ${FO.textoF(lec.total)}${lec.proporcion ? ` · proporción ${String(Math.round(lec.proporcion * 10) / 10).replace('.', ',')}:1 (${String(Math.round(lec.pasos * 10) / 10).replace('.', ',')} pasos)` : ''}` : '',
    luces, camaras: camaras.concat(doc.resultado && textoExif(doc.resultado.exif) ? ['Foto del resultado: ' + textoExif(doc.resultado.exif)] : []), equipo: orden.filter(k => g.has(k)).map(k => [k, [...g.get(k)]]), tomas: doc.tomas.map(textoToma) };
}
const cargarImagen = src => new Promise((ok, mal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = mal; im.src = src; });
async function imagenPlanta() {
  const W = doc.sala.ancho, H = doc.sala.largo, k = 1400 / Math.max(W, H);
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * k)}" height="${Math.round(H * k)}" viewBox="0 0 ${W} ${H}">${scene(true)}</svg>`;
  return cargarImagen('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml));
}
async function lienzoFicha() {
  const FI = window.LightingDiagramFicha; if (!FI) throw new Error('falta js/ficha.js');
  const planta = await imagenPlanta();
  let vista3d = null;
  if (v3d && vista !== '2d') try { const b = await v3d.foto(); if (b) { const u = URL.createObjectURL(b); vista3d = await cargarImagen(u); setTimeout(() => URL.revokeObjectURL(u), 5000); } } catch (_) { }
  let resultado = null;
  if (doc.resultado && doc.resultado.img) try { resultado = await cargarImagen(doc.resultado.img); } catch (_) { }
  const c = document.createElement('canvas'); c.width = FI.ANCHO; c.height = FI.ALTO;
  const r = FI.dibujar(c.getContext('2d'), datosFicha(), { planta, vista3d, resultado });
  return { c, r, con3d: !!vista3d || !!resultado };
}
async function exportarFicha(formato) {
  try {
    const { c, r, con3d } = await lienzoFicha();
    let blob;
    if (formato === 'pdf') {
      const jpg = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92)); if (!jpg) throw new Error('jpg');
      blob = new Blob([window.LightingDiagramPdf.pdfDeJpeg(new Uint8Array(await jpg.arrayBuffer()), { titulo: doc.title || 'Ficha del set' })], { type: 'application/pdf' });
    } else { blob = await new Promise(ok => c.toBlob(ok, 'image/png')); if (!blob) throw new Error('png'); }
    await descargar(blob, slug() + '-ficha.' + formato);
    const avisos = [con3d ? '' : 'sin la vista 3D (ábrela para incluirla)', r.omitidas ? `${r.omitidas} renglones no cupieron` : ''].filter(Boolean);
    if (avisos.length) toast('Ficha lista, ' + avisos.join(' y ') + '.', 5000);
  } catch (e) { anotarError(e); toast('No se pudo crear la ficha. Prueba otra vez; si sigue, usa «Exportar planta (PNG)» y «Lista de equipo».', 6000); }
}
$('b-ficha-pdf').addEventListener('click', () => exportarFicha('pdf'));
$('b-ficha-png').addEventListener('click', () => exportarFicha('png'));
$('lista-ficha').addEventListener('click', () => exportarFicha('pdf'));

/* ---------- Compartir para ver (js/nucleo/compartir.js y qr.js): enlace y QR; quien lo abre no puede cambiar nada ---------- */
const CO = window.LightingDiagramCompartir, QR = window.LightingDiagramQr;
let origenVer = null, sucioAntes = false; // 'enlace' (abierto desde un enlace) | 'prueba' (vista previa desde el editor)
// Todo lo que cambia el esquema fuera de Propiedades (eso ya se esconde): en «solo ver» se apaga. Vistas, cámaras y fichas siguen.
const EDITAN = '#f-iso, #f-obt, #f-humo, #f-variante, #b-var-nueva, #b-marca, #grid, .esq-sala input, [data-panel="natural"] input, [data-panel="natural"] select, [data-panel="natural"] button, [data-panel="plano"] input, [data-panel="plano"] button, [data-panel="resultado"] input, [data-panel="resultado"] button';
function ponerModoVer(on, origen) {
  if (on && !modoVer) sucioAntes = dirty;
  modoVer = on; origenVer = on ? origen : null;
  document.body.classList.toggle('modo-ver', on);
  $('banda-ver').hidden = !on;
  $('banda-ver-copia').hidden = origen !== 'enlace'; $('banda-ver-salir').hidden = origen !== 'prueba';
  $('title').readOnly = on; document.querySelectorAll(EDITAN).forEach(e => { e.disabled = on; }); pintarVariantes();
  if (on) { selId = null; dirty = false; estado('Solo para ver'); if (v3d) v3d.herramienta && v3d.herramienta('mover'); }
  render(); syncPanel();
}
async function abrirCompartir() {
  const d = $('compartir'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  $('compartir-enlace').value = ''; $('compartir-qr').hidden = $('compartir-qr-png').hidden = true; $('compartir-aviso').textContent = 'Preparando el enlace…';
  let paquete;
  try { const d = JSON.parse(snapshot()); delete d.resultado; delete d.plano; paquete = await CO.empaquetar(d); } catch (e) { anotarError(e); $('compartir-aviso').textContent = 'No se pudo preparar el enlace: el esquema es demasiado grande. Usa «Guardar archivo…» y comparte el archivo.'; return; }
  $('compartir').dataset.paquete = paquete;
  const b = CO.base(VER && VER.VISOR, location);
  $('compartir-con').hidden = !b; $('compartir-sin').hidden = !!b; $('compartir-qr-png').hidden = true;
  if (!b) { $('compartir-aviso').textContent = ''; return; }
  const url = CO.enlace(b, paquete);
  $('compartir-enlace').value = url;
  const q = QR && QR.qr(url, { nivel: 'M' }) || QR && QR.qr(url, { nivel: 'L' });
  if (!q || q.version > 25) { $('compartir-aviso').textContent = `El enlace mide ${url.length} caracteres: es demasiado largo para un QR que se lea bien. Compártelo copiado.`; return; }
  pintarQr($('compartir-qr'), q); $('compartir-qr').hidden = $('compartir-qr-png').hidden = false;
  $('compartir-aviso').textContent = 'Escanéalo con la cámara del celular o copia el enlace. El esquema va dentro del enlace: no se sube a ningún servidor.';
}
function pintarQr(c, q, esc = 6) {
  const borde = 4, n = q.tamano; c.width = c.height = (n + 2 * borde) * esc;
  const x = c.getContext('2d'); if (!x) return; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) if (q.modulos[y][i]) x.fillRect((i + borde) * esc, (y + borde) * esc, esc, esc);
}
$('b-compartir').addEventListener('click', abrirCompartir);
$('compartir-cerrar').addEventListener('click', () => { const d = $('compartir'); if (d.close) d.close(); else d.removeAttribute('open'); });
$('compartir-copiar').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('compartir-enlace').value); toast('Enlace copiado.'); } catch (_) { $('compartir-enlace').select(); toast('Selecciónalo y cópialo con Ctrl C.'); } });
$('compartir-qr-png').addEventListener('click', () => { $('compartir-qr').toBlob(b => { if (b) descargar(b, slug() + '-qr.png'); }, 'image/png'); });
$('compartir-probar').addEventListener('click', () => {
  const d = $('compartir'); if (d.close) d.close(); else d.removeAttribute('open');
  ponerModoVer(true, 'prueba'); toast('Así lo verá tu cliente: puede mirar la planta y el 3D, pero no cambiar nada.', 5000);
});
$('banda-ver-salir').addEventListener('click', () => { ponerModoVer(false); if (sucioAntes) marcar(true); else estado(''); });
$('banda-ver-copia').addEventListener('click', () => {
  ponerModoVer(false); esquemaId = null;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { }
  if (guardar()) toast('Quedó una copia en «Mis esquemas». Ya la puedes editar.', 5000);
});
// Abre el esquema de un enlace «#ver=…». Devuelve true si lo abrió.
async function abrirEnlaceVer() {
  const p = CO && CO.deHash(location.hash); if (!p) return false;
  try { const d = leerEsquema(await CO.desempaquetar(p)); cargar(d, null); ponerModoVer(true, 'enlace'); return true; }
  catch (e) { anotarError(e); toast('No se pudo abrir el esquema del enlace: está incompleto o dañado. Prueba copiando el enlace completo o pide que te lo manden otra vez.', 7000); return false; }
}

/* ---------- Esquema desde una foto de referencia (js/nucleo/referencia.js). La foto se lee aquí y no se guarda ni se sube. ---------- */
const RF = window.LightingDiagramReferencia;
const ref = { img: null, w: 0, h: 0, lum: null, cara: null, analisis: null };
function pintarReferencia() {
  const c = $('ref-lienzo'), x = c.getContext('2d'); if (!x || !ref.img) return;
  x.drawImage(ref.img, 0, 0, c.width, c.height);
  const k = c.width / ref.w, cara = ref.cara;
  x.strokeStyle = '#f2a900'; x.lineWidth = 2; x.setLineDash([6, 4]);
  x.beginPath(); x.arc(cara.x * k, cara.y * k, cara.r * k, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
}
function analizarReferencia() {
  if (!ref.lum) return;
  ref.cara.r = +$('ref-radio').value / 100 * Math.min(ref.w, ref.h);
  const a = ref.analisis = RF.analizar(ref.lum, ref.w, ref.h, ref.cara, RF.piel(ref.rgba, ref.w, ref.h, ref.cara)), p = RF.proponer(a);
  $('ref-az').value = p.clave.az; $('ref-el').value = p.clave.el; $('ref-dureza').value = p.clave.dureza; $('ref-relleno').value = p.relleno;
  $('ref-fondo').checked = p.fondo; $('ref-contra-izq').checked = p.contras.izq; $('ref-contra-der').checked = p.contras.der;
  $('ref-texto').innerHTML = p.texto.map(t => `<li>${esc(t)}</li>`).join('') + (a.confianza < .25 ? '<li>La luz en esta foto es muy pareja o la cara no quedó bien marcada: revisa los ajustes de abajo.</li>' : '');
  $('ref-ajustes').hidden = false; $('ref-crear').disabled = false; syncRefTextos(); pintarReferencia();
}
function syncRefTextos() { $('o-ref-az').textContent = $('ref-az').value + '°'; $('o-ref-el').textContent = $('ref-el').value + '°'; }
$('ref-archivo').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!/^image\//.test(f.type) || f.size > 40 * 1024 * 1024) { toast('No se abrió esa foto. Elige una JPG, PNG o WebP de menos de 40 MB.', 5000); return; }
  const u = URL.createObjectURL(f);
  cargarImagen(u).then(im => {
    // Se analiza en chico (lado largo de 800 px): rápido en cualquier equipo y la cara todavía se distingue en fotos de medio cuerpo.
    const k = Math.min(1, 800 / Math.max(im.width, im.height)), w = Math.max(16, Math.round(im.width * k)), h = Math.max(16, Math.round(im.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
    const rgba = x.getImageData(0, 0, w, h).data;
    Object.assign(ref, { img: im, w, h, rgba, lum: RF.deRgba(rgba, w, h), cara: { x: w / 2, y: h * .38, r: 0 } });
    const L = $('ref-lienzo'), kk = Math.min(1, 460 / w); L.width = Math.round(w * kk * 1.5); L.height = Math.round(h * kk * 1.5); L.hidden = false;
    $('ref-ayuda').textContent = 'Toca el centro de la cara en la foto y ajusta el tamaño del círculo a la cara.';
    analizarReferencia();
  }).catch(err => { anotarError(err); toast('No se pudo leer la foto. Prueba con otra en JPG o PNG.', 5000); }).finally(() => setTimeout(() => URL.revokeObjectURL(u), 2000));
});
$('ref-lienzo').addEventListener('click', e => {
  if (!ref.lum) return;
  const r = e.currentTarget.getBoundingClientRect();
  ref.cara.x = (e.clientX - r.left) / r.width * ref.w; ref.cara.y = (e.clientY - r.top) / r.height * ref.h;
  analizarReferencia();
});
$('ref-radio').addEventListener('input', analizarReferencia);
for (const id of ['ref-az', 'ref-el']) $(id).addEventListener('input', syncRefTextos);
$('b-referencia').addEventListener('click', () => { const d = $('referencia'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); });
$('ref-cerrar').addEventListener('click', () => { const d = $('referencia'); if (d.close) d.close(); else d.removeAttribute('open'); });
// Arma el esquema: modelo en el centro mirando a la cámara, y cada luz donde dice la propuesta, apuntando a la cara.
function esquemaDesdeFoto(o) {
  const sala = Object.assign({}, N.SALA_DEF), sx = Math.round(sala.ancho / 2), sy = Math.round(sala.largo * .5), hCara = Math.round(170 * .92);
  const items = []; let id = 0;
  const mk = (type, x, y, extra) => { const t = T[type]; items.push(Object.assign({ id: ++id, type, x: clamp(x, 20, sala.ancho - 20), y: clamp(y, 20, sala.largo - 20), z: N.alturaDef(type), rot: 0, tilt: 0, s: t.s, label: t.label, detail: '', beam: !!t.beam, len: t.beam ? t.beam.len : 0 }, extra || {})); return items[items.length - 1]; };
  const luz = (az, el, dist, mod, label, detail) => { const c = RF.colocar(az, el, dist, sx, sy, hCara); return mk('strobe', c.x, c.y, { z: clamp(c.z, 20, sala.alto - 10), rot: c.rot, tilt: c.tilt, model: POR_TIPO.strobe, mod, label, detail, len: Math.round(dist * .9) }); };
  mk('bg', sx, sy - 230, { s: 1.6, label: 'Fondo', detail: o.fondo ? 'claro' : '' });
  mk('subject', sx, sy, { rot: 180, label: 'Modelo', z: 0 });
  const cam = mk('camera', sx, sy + 300, { model: CAM_DEF, label: T.camera.label }); ponerLente(cam);
  const DIST = { suave: 130, media: 180, dura: 260 }, MOD = { suave: 'gen-octa-120', media: 'gen-softbox-60x90', dura: 'gen-reflector-18' };
  const lado = o.az >= 0 ? 1 : -1;
  const clave = luz(o.az, o.el, DIST[o.dureza], MOD[o.dureza], 'Luz principal', RF.patron(o.az, o.el).split(' (')[0] + ' · ' + Math.abs(o.az) + '°');
  let relleno = null;
  if (o.relleno === 'reflector') { const c = RF.colocar(-lado * 70, 0, 110, sx, sy, hCara); mk('reflector', c.x, c.y, { rot: c.rot, label: 'Reflector', detail: 'relleno' }); }
  if (o.relleno === 'luz') relleno = luz(-lado * 15, 5, 220, 'gen-softbox-60x90', 'Relleno', 'cerca de la cámara');
  const fondo = o.fondo ? mk('strobe', sx + 70 * lado, sy - 140, { z: 90, rot: -lado * 20, tilt: 5, model: POR_TIPO.strobe, mod: 'gen-reflector-18', label: 'Luz de fondo', detail: 'al fondo', len: 120 }) : null;
  const contras = [];
  if (o.contraIzq) contras.push(luz(-140, 15, 190, 'gen-strip-30x120', 'Contra izquierda', 'borde de luz'));
  if (o.contraDer) contras.push(luz(140, 15, 190, 'gen-strip-30x120', 'Contra derecha', 'borde de luz'));
  return { doc: enIdioma({ version: N.VERSION, title: 'Desde foto de referencia', grid: true, sala, ajustes: { iso: 100, obturador: 125 }, tomas: [], items }), ids: { clave: clave.id, relleno: relleno && relleno.id, fondo: fondo && fondo.id, contras: contras.map(c => c.id) } };
}
$('ref-crear').addEventListener('click', async () => {
  if (!ref.analisis || !await confirmarSiSucio()) return;
  const o = { az: +$('ref-az').value, el: +$('ref-el').value, dureza: $('ref-dureza').value, relleno: $('ref-relleno').value, fondo: $('ref-fondo').checked, contraIzq: $('ref-contra-izq').checked, contraDer: $('ref-contra-der').checked };
  crearDesdeFoto(o, ref.analisis ? ref.analisis.pasos : 2);
  const dl = $('referencia'); if (dl.close) dl.close(); else dl.removeAttribute('open');
  toast('Esquema armado desde la foto. Es un punto de partida: ajusta potencias y posiciones con lo que ves en el 3D.', 6000);
});
function crearDesdeFoto(o, pasos) {
  const { doc: d } = esquemaDesdeFoto(o);
  cargar(d, null); marcar(true); recordarUltimo(null);
  // Potencias: la principal da f/8 en la cara (ISO 100, 1/125); el relleno queda los pasos de contraste debajo; fondo y contras, un paso abajo.
  const ajustar = (it, objetivo) => { const l = medir(), x = l && l.porLuz.find(p => p.id === it.id); if (x && x.N > 0) it.pasos = clamp(Math.round(2 * Math.log2(objetivo / x.N) * 3) / 3, -7, 0); else it.pasos = -2; };
  const clave = doc.items.find(i => i.label === _t('Luz principal')); ajustar(clave, 8);
  for (const it of doc.items) if (esLuz(it) && it !== clave) ajustar(it, it.label === _t('Relleno') ? 8 / Math.pow(2, Math.min(3, Math.max(.5, pasos)) / 2) : 8 / Math.SQRT2);
  changed(); syncPanel();
}


/* ---------- Plan de tomas: cámara + focal + nota, en orden. «Ir» pone esa cámara y focal (y la previa en multicámara). ---------- */
let tomaActual = -1;
const textoToma = t => { const c = byId(t.cam); return `CAM ${c ? numCam(c) : '?'} · ${Math.round(t.focal)} mm${t.nota ? ' — ' + t.nota : ''}`; };
function pintarTomas() {
  $('tomas').innerHTML = doc.tomas.map((t, i) => `<li class="${i === tomaActual ? 'actual' : ''}"><span>${esc(textoToma(t))}</span><button class="boton chico" type="button" data-ir="${i}">Ir</button><button class="boton chico peligro" type="button" data-quitar="${i}" aria-label="Quitar toma ${i + 1}">×</button></li>`).join('');
  $('tomas-vacio').hidden = doc.tomas.length > 0;
}
function irToma(i) {
  const t = doc.tomas[i], c = t && byId(t.cam); if (!c) return;
  tomaActual = i; pushHist(); ponerLente(c, c.lens, t.focal);
  select(c.id); marcar(true);
  if (multiOn && v3d) v3d.previa(c.id); else if (vista !== '2d') verCamara(c.id);
  pintarTomas();
}
$('b-toma').addEventListener('click', () => {
  const sel = selId == null ? null : byId(selId);
  const cam = sel && sel.type === 'camera' ? sel : byId(estadoMulti.programa) || doc.items.find(i => i.type === 'camera');
  if (!cam) { toast('Agrega una cámara para armar el plan de tomas.'); return; }
  if (doc.tomas.length >= 60) { toast('Ya hay 60 tomas, el máximo. Borra alguna para agregar otra.', 4000); return; }
  pushHist(); doc.tomas.push({ cam: cam.id, focal: cam.focal, nota: $('f-toma').value.trim().slice(0, 80) });
  $('f-toma').value = ''; marcar(true); pintarTomas();
});
$('f-toma').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('b-toma').click(); } });
$('tomas').addEventListener('click', e => {
  const ir = e.target.closest('[data-ir]'), q = e.target.closest('[data-quitar]');
  if (ir) irToma(+ir.dataset.ir);
  if (q) { pushHist(); doc.tomas.splice(+q.dataset.quitar, 1); tomaActual = -1; marcar(true); pintarTomas(); }
});
$('toma-ant').addEventListener('click', () => irToma(Math.max(0, tomaActual - 1)));
$('toma-sig').addEventListener('click', () => irToma(Math.min(doc.tomas.length - 1, tomaActual + 1)));

/* ---------- Lista de equipo (para llevar a la sesión): se agrupa lo repetido, se imprime o se copia ---------- */
function listaEquipo() {
  const grupos = new Map(), sumar = (grupo, texto) => { const g = grupos.get(grupo) || new Map(); g.set(texto, (g.get(texto) || 0) + 1); grupos.set(grupo, g); };
  const soportes = new Map();
  for (const it of doc.items) {
    const t = T[it.type];
    if (it.soporte && it.padre == null && it.soporte !== 'ninguno') soportes.set(SOPORTES[it.soporte], (soportes.get(SOPORTES[it.soporte]) || 0) + 1);
    if (it.type === 'camera') sumar('Cámaras', `${camDe(it).nombre} · ${lenteDe(it).nombre}${lenteDe(it).min !== lenteDe(it).max ? ` (a ${Math.round(it.focal)} mm)` : ''} · f/${String(it.apertura || 5.6).replace('.', ',')}`);
    else if (esLuz(it)) {
      sumar('Luces', [nombreModelo(it), it.pasos ? FO.textoPotencia(it.pasos, luzFoto(it).clase) : '', it.color ? 'con gel/color' : ''].filter(Boolean).join(' · '));
      const md = modDe(it); if (md) sumar('Modificadores', md.name);
    } else if (t.panel) sumar('Control de luz', t.name);
    else if (it.type === 'table') sumar(muebleDe(it).grupo === 'Video y monitoreo' ? 'Video y monitoreo' : 'Muebles y props', muebleDe(it).nombre);
    else if (it.type === 'bg') sumar('Fondos', it.label || 'Fondo');
    else if (it.type === 'subject') sumar('Personas', `${it.label || 'Modelo'} (${textoPose(it)}, ${metrosTxt(it.estatura || 170)})`);
  }
  if (soportes.size) grupos.set('Soportes', soportes);
  { let sacos = 0, contra = 0; for (const it of doc.items) { const f = firmeza(it); if (f && f.nivel) { sacos += f.saco; contra += f.contrapeso; } } const n = v => String(Math.round(v * 2) / 2).replace('.', ','); if (sacos) sumar('Seguridad', `Sacos de arena: unos ${n(sacos)} kg en total`); if (contra) sumar('Seguridad', `Contrapeso para boom: unos ${n(contra)} kg`); }
  return grupos;
}
function pintarLista() {
  const g = listaEquipo(), lec = ultimaLectura;
  const orden = ['Cámaras', 'Luces', 'Modificadores', 'Soportes', 'Control de luz', 'Fondos', 'Muebles y props', 'Video y monitoreo', 'Personas'];
  const secciones = orden.filter(k => g.has(k)).map(k => `<h3>${esc(k)}</h3><ul>${[...g.get(k)].map(([txt, n]) => `<li><b>${n} ×</b> ${esc(txt)}</li>`).join('')}</ul>`).join('');
  $('lista-cuerpo').innerHTML = `<p class="sub">${esc(doc.title || 'Esquema de iluminación')} · Sala ${esc(N.textoSala(doc.sala))} · ISO ${doc.ajustes.iso} · 1/${doc.ajustes.obturador}${lec ? ' · lectura ' + esc(FO.textoF(lec.total)) : ''}</p>`
    + (secciones || '<p>El esquema está vacío.</p>')
    + (doc.tomas.length ? `<h3>Plan de tomas</h3><ol>${doc.tomas.map(t => `<li>${esc(textoToma(t))}</li>`).join('')}</ol>` : '');
  // El texto para copiar no pasa por la página: se traduce aquí (cada renglón y cada cosa).
  $('lista').dataset.texto = [doc.title || _t('Esquema de iluminación'), ...orden.filter(k => g.has(k)).map(k => `\n${_t(k)}:\n` + [...g.get(k)].map(([txt, n]) => `- ${n} × ${_t(txt)}`).join('\n')),
    ...(doc.tomas.length ? ['\n' + _t('Plan de tomas:') + '\n' + doc.tomas.map((t, i) => `${i + 1}. ${_t(textoToma(t))}`).join('\n')] : [])].join('\n');
}
$('b-lista').addEventListener('click', () => { pintarLista(); const d = $('lista'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); });
$('lista-cerrar').addEventListener('click', () => { const d = $('lista'); if (d.close) d.close(); else d.removeAttribute('open'); });
$('lista-imprimir').addEventListener('click', () => window.print());
$('lista-copiar').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('lista').dataset.texto); toast('Lista copiada.'); } catch (_) { toast('No se pudo copiar al portapapeles; usa «Imprimir» o guarda la lista como PDF.', 5000); }
});

let toastT;
function toast(m, ms = 2800) { const t = $('toast'); t.textContent = _t(m); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }

/* ---------- Pantalla de inicio y actualizaciones ---------- */
const VER = window.LightingDiagramVersion, PLANT = window.LightingDiagramPlantillas || [];

/* ---------- Probar este equipo: diagnóstico, guion de prueba e informe para copiar ---------- */
// El guion de la 0.9: cada paso se marca «bien» o «falla» con una nota. Se guarda en este navegador hasta «Empezar de nuevo».
const GUION = [
  ['abrir', 'Abrir el programa y el ejemplo', 'Archivo → Abrir el ejemplo. ¿Tarda en abrir? ¿Se ve la planta y el 3D?'],
  ['girar', 'Girar y acercar el 3D', 'Arrastra el vacío, rueda para acercar, teclas 1–4. ¿Va fluido?'],
  ['mover', 'Mover, girar y subir objetos en el 3D', 'Herramientas V, R y H. Suelta algo sobre una mesa.'],
  ['afinar', 'Afinado de la imagen', 'Deja de mover: la imagen se limpia en unos segundos. ¿Cuánto tarda? ¿Se ve ruido o manchas?'],
  ['luz', 'Luz del set y de trabajo', 'Botón «Luz: del set / de trabajo». ¿Sombras y luces se ven creíbles?'],
  ['camara', 'Ver por esta cámara', 'Elige la cámara → «Ver por esta cámara». Cambia focal y f/: encuadre, desenfoque y exposición.'],
  ['esqueleto', 'Esqueleto de la persona', 'Elige a la persona, tecla P, jala una mano y un pie.'],
  ['multi', 'Multicámara', 'Agrega otra cámara. Botón «Multicámara»: 1–8, Espacio y Enter.'],
  ['salida', 'Otra pantalla', 'Ventana → Otra pantalla. Pantalla completa con F. ¿Se actualiza al mover algo?'],
  ['fisica', 'Física del set', 'Arrastra una luz contra un mueble, quita una mesa con cosas encima.'],
  ['foto', 'Guardar foto del 3D (PNG)', 'Archivo → Guardar foto del 3D. Abre el PNG.'],
  ['guardar', 'Guardar, cerrar y volver a abrir', 'Guarda, cierra todo y ábrelo otra vez (en la app, doble clic al .ldiagram).'],
  ['calidad', 'Calidad automática, alta y baja', 'Barra del 3D → Calidad. ¿Cambia la fluidez?']
];
const CLAVE_GUION = 'lighting-diagram:guion';
const leerGuion = () => { try { const g = JSON.parse(localStorage.getItem(CLAVE_GUION) || '{}'); return g && typeof g === 'object' && !Array.isArray(g) ? g : {}; } catch (_) { return {}; } };
const escribirGuion = g => { try { localStorage.setItem(CLAVE_GUION, JSON.stringify(g)); } catch (_) { } };
let fpsMedido = null;
// WebGL sin abrir el 3D: un lienzo de prueba que se suelta al terminar.
function sondaWebgl() {
  const r = { webgl2: false, webgl: false, gpu: '', marca: '' };
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'); if (!gl) return r;
    r.webgl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext; r.webgl = true;
    const x = gl.getExtension('WEBGL_debug_renderer_info');
    r.gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); r.marca = String(gl.getParameter(x ? x.UNMASKED_VENDOR_WEBGL : gl.VENDOR));
    const l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext();
  } catch (_) { }
  return r;
}
const coma = v => String(v).replace('.', ',');
// WebKit (la app de Linux) nunca dice la gráfica: siempre responde «Apple GPU», también con AMD, Intel o NVIDIA.
const nombreGpu = (gpu, marca, ua) => (/^Apple GPU/.test(gpu) && /Linux/.test(ua) ? 'WebKit no la dice (en una terminal: glxinfo -B)' : (gpu || '¿?') + (marca ? ' (' + marca + ')' : ''));
function textoEquipo() {
  // Con el 3D abierto se usa su propio contexto: abrir otro lienzo de prueba mientras se afina atoraba el 3D en WebKitGTK.
  const d = v3d && v3d.diagnostico && !v3d.perdido ? v3d.diagnostico() : null, nv = ['baja', 'media', 'alta'];
  const s = d ? { webgl2: d.webgl2, webgl: true, gpu: d.gpu, marca: d.marca } : sondaWebgl();
  const nav = navigator.userAgentData && navigator.userAgentData.brands ? navigator.userAgentData.brands.filter(b => !/not.a.brand/i.test(b.brand)).map(b => b.brand + ' ' + b.version).join(', ') : '';
  const l = [
    `lighting-diagram ${VER ? VER.VERSION : '?'} · ${NAT.activo ? 'app de escritorio' : 'navegador'} · ${new Date().toLocaleString(LOCAL)}`,
    `Navegador: ${nav || navigator.userAgent}`,
    `Pantalla: ${screen.width} × ${screen.height} a ${coma(window.devicePixelRatio || 1)}× · ventana ${innerWidth} × ${innerHeight}`
      + (navigator.hardwareConcurrency ? ` · ${navigator.hardwareConcurrency} hilos` : '') + (navigator.deviceMemory ? ` · memoria ≥ ${navigator.deviceMemory} GB` : ''),
    `WebGL: ${s.webgl2 ? 'WebGL 2' : s.webgl ? 'solo WebGL 1' : 'NO disponible'} · GPU: ${nombreGpu((d && d.gpu) || s.gpu, (d && d.marca) || s.marca, navigator.userAgent)}`
  ];
  if (d) {
    l.push(`3D: calidad ${d.calidad}${d.calidad === 'auto' ? ' (eligió ' + nv[d.nivel] + ')' : ''} · sombras ${d.sombras ? 'sí' : 'no'} · render realista ${d.realista ? 'sí, ' + d.meta + ' muestras' : 'NO (la autoprueba falló o la calidad es baja)'}`
      + ` · lienzo ${d.lienzo[0]} × ${d.lienzo[1]} · textura máx. ${d.texturaMax}`);
    l.push(`Tiempos: cuadro ${d.cuadroMs == null ? '—' : coma(d.cuadroMs) + ' ms (procesador, ' + d.cuadros + ' cuadros)'}`
      + ` · afinado ${d.afinado ? coma(Math.round(d.afinado.ms / 100) / 10) + ' s (' + d.afinado.muestras + ' muestras)' : '— (aún no termina uno)'}`
      + (fpsMedido ? ` · ${coma(fpsMedido.fps)} cuadros/s medidos` : ''));
  } else l.push('3D: no se ha abierto en esta sesión (abre la vista 3D para ver calidad y tiempos).');
  l.push(`Esquema: ${doc.items.length} ${doc.items.length === 1 ? 'elemento' : 'elementos'} · sala ${N.textoSala(doc.sala)} · física ${fisicaOn ? 'sí' : 'no'}`);
  return l.join('\n');
}
function informe() {
  const g = leerGuion(), marca = { ok: '✓', falla: '✗' };
  const pasos = GUION.map(([id, t], i) => { const r = g[id] || {}; return `${i + 1}. ${marca[r.r] || '·'} ${_t(t)}${r.nota ? ' — ' + r.nota : ''}`; });
  const errs = ERRORES.map(e => `- ${e.t.toLocaleTimeString(LOCAL)} ${e.m}${e.arch ? ' (' + e.arch + ')' : ''}`);
  return [textoEquipo(), '', 'Guion:', ...pasos, '', 'Errores de esta sesión:', ...(errs.length ? errs : ['- ninguno'])].map(r => _t(r)).join('\n');
}
function pintarDiag() {
  $('diag-equipo').textContent = textoEquipo();
  const g = leerGuion();
  $('diag-guion').innerHTML = GUION.map(([id, t, ayuda]) => { const r = g[id] || {};
    return `<li data-paso="${id}" data-r="${esc(r.r || '')}"><span>${esc(t)}</span><select aria-label="Resultado: ${esc(t)}"><option value="">Sin probar</option><option value="ok"${r.r === 'ok' ? ' selected' : ''}>Bien</option><option value="falla"${r.r === 'falla' ? ' selected' : ''}>Falla</option></select>`
      + `<small>${esc(ayuda)}</small><input type="text" maxlength="200" placeholder="Nota (qué pasó, qué esperabas)" value="${esc(r.nota || '')}" aria-label="Nota: ${esc(t)}"></li>`; }).join('');
  $('diag-errores').innerHTML = ERRORES.length ? ERRORES.map(e => `<li>${esc(e.t.toLocaleTimeString(LOCAL))} ${esc(e.m)}${e.arch ? ' (' + esc(e.arch) + ')' : ''}</li>`).join('') : '<li>Ninguno.</li>';
}
$('diag-guion').addEventListener('change', e => {
  const li = e.target.closest('li[data-paso]'); if (!li) return; const g = leerGuion(), r = g[li.dataset.paso] || {};
  if (e.target.tagName === 'SELECT') { r.r = e.target.value; li.dataset.r = r.r; } else r.nota = e.target.value.slice(0, 200);
  g[li.dataset.paso] = r; escribirGuion(g);
});
$('b-diag').addEventListener('click', () => { pintarDiag(); const d = $('diag'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); });
$('diag-cerrar').addEventListener('click', () => { const d = $('diag'); if (d.close) d.close(); else d.removeAttribute('open'); });
$('diag-fps').addEventListener('click', async () => {
  if (!v3d || !v3d.medirFps) { $('diag-fps-txt').textContent = 'Primero abre la vista 3D (Planta / 3D / Dividida) y vuelve aquí.'; return; }
  const b = $('diag-fps'); b.disabled = true; $('diag-fps-txt').textContent = 'Midiendo…';
  try { fpsMedido = await v3d.medirFps(3000); $('diag-fps-txt').textContent = `${coma(fpsMedido.fps)} cuadros por segundo (el tope es la frecuencia de la pantalla).`; }
  catch (err) { anotarError(err); $('diag-fps-txt').textContent = 'No se pudo medir. Deja la vista 3D a la vista y prueba otra vez.'; }
  b.disabled = false; $('diag-equipo').textContent = textoEquipo();
});
$('diag-copiar').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(informe()); toast('Informe copiado.'); } catch (_) { toast('No se pudo copiar al portapapeles; usa «Guardar informe…».', 5000); }
});
$('diag-guardar').addEventListener('click', () => descargar(new Blob([informe()], { type: 'text/plain;charset=utf-8' }), 'informe-lighting-diagram.txt'));
$('diag-borrar').addEventListener('click', async () => { if (!await confirmar('¿Borrar las marcas y notas del guion?', 'Borrar')) return; escribirGuion({}); fpsMedido = null; pintarDiag(); });
// Miniatura de la planta de un esquema (pantalla de inicio). Solo usa números y tipos conocidos del archivo, nunca su
// texto, así que un esquema ajeno no puede meter nada aquí.
function miniPlanta(d) {
  const n = (v, a, b, def) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : def; };
  const s = (d && d.sala) || {}, W = n(s.ancho, 100, 5000, 600), L = n(s.largo, 100, 5000, 800), m = Math.max(W, L) * .07, u = Math.max(W, L) / 55;
  let o = `<svg viewBox="${(-m).toFixed(0)} ${(-m).toFixed(0)} ${(W + 2 * m).toFixed(0)} ${(L + 2 * m).toFixed(0)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect width="${W}" height="${L}" fill="#fff"/>`;
  if (W / 100 <= 40 && L / 100 <= 40) { for (let x = 100; x < W; x += 100) o += `<path d="M${x} 0V${L}" stroke="#e3e6ea" stroke-width="${u * .12}"/>`; for (let y = 100; y < L; y += 100) o += `<path d="M0 ${y}H${W}" stroke="#e3e6ea" stroke-width="${u * .12}"/>`; }
  o += `<rect width="${W}" height="${L}" fill="none" stroke="#9aa1ad" stroke-width="${u * .35}"/>`;
  const items = Array.isArray(d && d.items) ? d.items.slice(0, 150) : [], capa = [[], []];
  for (const it of items) {
    if (!it || typeof it !== 'object' || !Object.hasOwn(T, it.type)) continue;
    const t = it.type, x = n(it.x, 0, W, 0), y = n(it.y, 0, L, 0), r = n(it.rot, -360, 360, 0), g = `transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${r.toFixed(0)})"`;
    if (t === 'note') continue;
    if (t === 'subject') capa[1].push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(u * 1.3).toFixed(1)}" fill="#e6cfb3" stroke="#6b6157" stroke-width="${u * .2}"/>`);
    else if (t === 'camera') capa[1].push(`<rect ${g} x="${-u}" y="${-u * .7}" width="${2 * u}" height="${1.4 * u}" rx="${u * .2}" fill="#2f6fb3"/>`);
    else if (t === 'bg') { const w = n(it.s, .5, 3, 1.2) * 132; capa[0].push(`<rect ${g} x="${-w}" y="${-u * .4}" width="${2 * w}" height="${u * .8}" fill="#9aa1ad"/>`); }
    else if (t === 'table') capa[0].push(`<rect ${g} x="${-u * 1.8}" y="${-u * 1.2}" width="${u * 3.6}" height="${u * 2.4}" rx="${u * .3}" fill="#c9b9a2"/>`);
    else if (T[t].panel) capa[1].push(`<ellipse ${g} rx="${u * 2.2}" ry="${u * .5}" fill="#f4f4f4" stroke="#8a8f98" stroke-width="${u * .2}"/>`);
    else if (T[t].beam) {
      const l = n(it.len, 60, 600, 220) * .55, a = Math.min(70, (T[t].beam.ang || 50) / 2) * Math.PI / 180, w = Math.tan(a) * l;
      capa[0].push(`<path ${g} d="M0 0L${(-w).toFixed(0)} ${(-l).toFixed(0)}H${w.toFixed(0)}Z" fill="#f2a900" opacity=".22"/>`);
      capa[1].push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(u * .9).toFixed(1)}" fill="#f2a900" stroke="#8a6200" stroke-width="${u * .15}"/>`);
    }
  }
  return o + capa[0].join('') + capa[1].join('') + '</svg>';
}
const tarjetaPlantilla = p => `<button type="button" class="inicio-tarjeta" data-plantilla="${esc(p.id)}"><span class="inicio-mini">${miniPlanta(p.doc())}</span><strong>${esc(p.nombre)}</strong><small>${esc(p.detalle)}</small></button>`;
const tarjetaReciente = e => `<button type="button" class="inicio-tarjeta" data-reciente="${esc(e.id)}"><span class="inicio-mini">${miniPlanta(e.doc)}</span><strong>${esc(e.doc.title || 'Sin título')}</strong><small>${(Array.isArray(e.doc.items) ? e.doc.items.length : 0)} elementos · ${esc(fechaCorta(e.updated || 0))}</small></button>`;
const TITULO_INICIO = { inicio: 'Inicio', recientes: 'Mis esquemas', plantillas: 'Plantillas' };
function seccionInicio(cual) {
  const q = $('inicio-buscar').value.trim().toLowerCase(), sec = q ? 'recientes' : cual;
  document.querySelectorAll('#inicio [data-panel]').forEach(p => { p.hidden = p.dataset.panel !== sec; });
  document.querySelectorAll('.inicio-nav [data-seccion]').forEach(b => { if (b.dataset.seccion === sec) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('inicio-saludo').textContent = q ? 'Resultados' : TITULO_INICIO[sec];
  if (sec === 'recientes') {
    const todos = leerBiblio().sort((a, b) => (b.updated || 0) - (a.updated || 0)), lista = q ? todos.filter(e => String(e.doc.title || 'Sin título').toLowerCase().includes(q)) : todos;
    $('inicio-recientes').innerHTML = lista.map(tarjetaReciente).join(''); $('inicio-sin-todos').hidden = lista.length > 0;
    $('inicio-sin-todos').textContent = q ? 'No hay esquemas que coincidan.' : 'Todavía no hay esquemas guardados.';
  }
  if (sec === 'plantillas' && !$('inicio-plantillas').innerHTML) $('inicio-plantillas').innerHTML = PLANT.map((p, i) => (p.grupo && (i === 0 || PLANT[i - 1].grupo !== p.grupo) ? `<p class="inicio-grupo">${esc(p.grupo)}</p>` : '') + tarjetaPlantilla(p)).join('');
  $('inicio').querySelector('.inicio-main').scrollTop = 0;
}
function mostrarInicio() {
  $('inicio-version').textContent = 'versión ' + (VER ? VER.VERSION : '?') + (NAT.activo ? ' · app de escritorio' : '');
  $('inicio-plantillas').innerHTML = '';
  $('inicio-plantillas-cortas').innerHTML = PLANT.slice(0, 6).map(tarjetaPlantilla).join('');
  const lista = leerBiblio().sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 8);
  $('inicio-sin').hidden = lista.length > 0;
  $('inicio-recientes-cortos').innerHTML = lista.map(tarjetaReciente).join('');
  $('inicio-buscar').value = ''; seccionInicio('inicio');
  try { $('inicio-mostrar').checked = localStorage.getItem('lighting-diagram:inicio') !== '0'; $('act-auto').checked = revisarAlAbrir(); } catch (_) { }
  $('inicio').hidden = false; $('inicio-nuevo').focus();
}
const cerrarInicio = () => { $('inicio').hidden = true; };
$('inicio-cerrar').addEventListener('click', cerrarInicio);
window.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('inicio').hidden) { e.stopPropagation(); cerrarInicio(); } }, true);
$('b-inicio').addEventListener('click', mostrarInicio); $('b-marca').addEventListener('click', mostrarInicio);
$('inicio').addEventListener('click', e => { const b = e.target.closest('[data-seccion]'); if (b) { $('inicio-buscar').value = ''; seccionInicio(b.dataset.seccion); } });
$('inicio-buscar').addEventListener('input', () => seccionInicio('recientes'));
$('inicio-nuevo').addEventListener('click', async () => { if (!await confirmarSiSucio()) return; cargar(blank(), null, 'Esquema nuevo. Agrega elementos desde el catálogo.'); recordarUltimo(null); cerrarInicio(); });
$('inicio').addEventListener('click', async e => {
  const b = e.target.closest('[data-sala],[data-plantilla],[data-reciente]'); if (!b || !await confirmarSiSucio()) return;
  if (b.dataset.sala) { const [ancho, largo, alto] = b.dataset.sala.split('x').map(Number); cargar(Object.assign(blank(), { sala: { ancho, largo, alto } }), null, 'Esquema nuevo. Agrega elementos desde el catálogo.'); recordarUltimo(null); }
  else if (b.dataset.plantilla) { const p = PLANT.find(x => x.id === b.dataset.plantilla); if (!p) return; cargar(enIdioma(p.doc()), null); marcar(true); recordarUltimo(null); }
  else { const ent = leerBiblio().find(x => x.id === b.dataset.reciente); if (!ent) return; cargar(ent.doc, ent.id, 'Abierto desde «Mis esquemas»'); recordarUltimo(ent.id); }
  cerrarInicio();
});
$('inicio-abrir').addEventListener('click', () => { cerrarInicio(); $('file').click(); });
$('inicio-ejemplo').addEventListener('click', async () => { if (!await confirmarSiSucio()) return; cargar(sample(), null); marcar(true); recordarUltimo(null); cerrarInicio(); });
$('inicio-mostrar').addEventListener('change', e => { try { localStorage.setItem('lighting-diagram:inicio', e.target.checked ? '1' : '0'); } catch (_) { } });
$('act-auto').addEventListener('change', e => { try { localStorage.setItem('lighting-diagram:act-auto', e.target.checked ? '1' : '0'); } catch (_) { } });
// Actualizaciones: solo cuando lo pides (o «Revisar al abrir»). Descargar abre el instalador nuevo en el navegador;
// al ejecutarlo, reemplaza la app instalada y conserva tus esquemas.
let ultimaAct = null;
// En la app de escritorio con llave de firma: busca e instala sola (js/nativo.js → lib.rs). Si no, pregunta a GitHub y
// lleva a la descarga, como antes.
// «Revisar al abrir»: en la app de escritorio viene prendido (así avisa de versiones nuevas); en el navegador, apagado.
// Es lo único que usa internet y se puede apagar en la pantalla de inicio.
function revisarAlAbrir() { let v = null; try { v = localStorage.getItem('lighting-diagram:act-auto'); } catch (_) { } return v == null ? !!(NAT.activo && NAT.buscarActualizacion) : v === '1'; }
let actNativa = null; // null = sin probar, false = esta compilación no se actualiza sola
async function buscarActualizacion(silencioso) {
  if (!VER) return;
  $('act-estado').textContent = 'Buscando…'; $('act-descargar').hidden = true;
  if (NAT.activo && NAT.buscarActualizacion && actNativa !== false) {
    try {
      const n = await NAT.buscarActualizacion(); actNativa = true;
      const r = ultimaAct = n ? { estado: 'nueva', ultima: n.version, actual: n.actual || VER.VERSION, notas: n.notas, nativa: true } : { estado: 'al-dia', actual: VER.VERSION, nativa: true };
      $('act-estado').textContent = n ? `Hay una versión nueva: ${n.version} (tienes ${r.actual}). Se instala aquí mismo y la app se vuelve a abrir.` : `Estás al día (versión ${VER.VERSION}).`;
      $('act-descargar').textContent = 'Instalar y reiniciar'; $('act-descargar').hidden = !n;
      if (silencioso && n) toast(`Hay una versión nueva de lighting-diagram (${n.version}). Instálala desde Archivo → Inicio → «Instalar y reiniciar».`, 8000);
      return r;
    } catch (e) {
      const m = String(e && e.message || e);
      if (m === 'sin-llave') actNativa = false;
      else {
        anotarError(new Error('actualizar: ' + m.slice(0, 120)));
        $('act-estado').textContent = /404|not found|Could not fetch a valid release JSON/i.test(m) ? `Versión ${VER.VERSION}. Todavía no hay versiones publicadas para instalar.` : 'No se pudo revisar. Revisa la conexión a internet y prueba más tarde.';
        return { estado: 'error', actual: VER.VERSION, detalle: m };
      }
    }
  }
  const r = ultimaAct = await VER.buscar();
  const txt = { nueva: `Hay una versión nueva: ${r.ultima} (tienes ${r.actual}).`, 'al-dia': `Estás al día (versión ${r.actual}).`,
    'sin-publicar': `Versión ${r.actual}. Todavía no hay versiones publicadas para descargar.`, error: `No se pudo revisar (${r.detalle}). Revisa la conexión a internet y prueba más tarde.` }[r.estado];
  $('act-estado').textContent = txt; $('act-descargar').textContent = 'Descargar la nueva versión'; $('act-descargar').hidden = r.estado !== 'nueva';
  if (silencioso && r.estado === 'nueva') toast(`Hay una versión nueva de lighting-diagram (${r.ultima}). Ábrela desde Archivo → Inicio.`, 7000);
  return r;
}
$('act-buscar').addEventListener('click', () => buscarActualizacion(false));
$('b-actualizar').addEventListener('click', () => { mostrarInicio(); buscarActualizacion(false); });
let instalando = false;
$('act-descargar').addEventListener('click', async () => {
  if (ultimaAct && ultimaAct.nativa) {
    if (instalando) return;
    if (!await confirmar(`Se baja la versión ${ultimaAct.ultima}, se revisa su firma y se instala. La app se cierra y se vuelve a abrir sola.` + (dirty ? ' Tus cambios sin guardar quedan para recuperarlos al volver a abrir.' : ''), 'Instalar y reiniciar')) return;
    instalando = true; $('act-descargar').disabled = true;
    if (dirty) guardarRecuperacion();
    try {
      await NAT.instalarActualizacion((bajado, total) => { $('act-estado').textContent = total ? `Bajando la versión ${ultimaAct.ultima}… ${Math.min(100, Math.round(bajado / total * 100))} %` : `Bajando la versión ${ultimaAct.ultima}… ${(bajado / 1048576).toFixed(1).replace('.', ',')} MB`; });
      $('act-estado').textContent = 'Instalando… la app se vuelve a abrir en un momento.';
    } catch (e) {
      anotarError(new Error('instalar: ' + String(e && e.message || e).slice(0, 120)));
      $('act-estado').textContent = 'No se pudo instalar la versión nueva. Revisa la conexión y busca otra vez; si sigue igual, baja el instalador desde la página de versiones.';
    } finally { instalando = false; $('act-descargar').disabled = false; }
    return;
  }
  const url = ultimaAct && (NAT.activo && ultimaAct.instalador ? ultimaAct.instalador : ultimaAct.pagina); if (!url) return;
  if (NAT.activo && NAT.abrirEnlace) NAT.abrirEnlace(url); else window.open(url, '_blank', 'noopener');
  toast(NAT.activo ? 'Se descarga el instalador: ábrelo para actualizar (tus esquemas se conservan).' : 'Abriendo la página de la versión nueva.', 6000);
});
$('act-estado').textContent = 'Versión ' + (VER ? VER.VERSION : '?');


/* ---------- Idioma (Ayuda → Idioma y pantalla de inicio) ---------- */
// Cambiar de idioma recarga la página; lo que no se ha guardado queda como recuperación y se abre igual al volver.
document.querySelectorAll('.sel-idioma').forEach(sel => {
  sel.value = IDI.actual;
  sel.addEventListener('change', () => {
    if (sel.value === IDI.actual || !IDI.poner) return;
    if (dirty) { guardarRecuperacion(); dirty = false; }
    try { sessionStorage.setItem('lighting-diagram:idioma-desde', sel.id === 'inicio-idioma' ? 'inicio' : 'menu'); } catch (_) { }
    IDI.poner(sel.value, true);
  });
});

/* ---------- Arranque ---------- */
function arranqueNormal() {
  let ultimo = null; try { ultimo = localStorage.getItem(CLAVE_ULTIMO); } catch (_) { }
  const ent = ultimo && leerBiblio().find(x => x.id === ultimo);
  // Cambios que no se alcanzaron a guardar (la página o la app se cerró): se leen antes de abrir nada, porque abrir la borra.
  const rec = leerRecuperacion(), recDe = rec && (rec.id ? leerBiblio().find(x => x.id === rec.id) : null);
  // Si el último esquema está dañado, se abre el ejemplo en su lugar: la app tiene que arrancar siempre.
  let abierto = false;
  if (ent) try { cargar(ent.doc, ent.id, 'Abierto desde «Mis esquemas»'); abierto = true; } catch (e) { anotarError(e); recordarUltimo(null); setTimeout(() => toast('El último esquema no se pudo abrir; sigue en «Mis esquemas». Se abrió el ejemplo.', 7000), 600); }
  if (!abierto) { cargar(sample(), null); marcar(true); }
  // Se recupera si es más nueva que lo guardado de ese esquema (o si nunca se guardó) y no es igual a lo que ya está abierto.
  if (rec && (!rec.id || recDe) && (!recDe || rec.t > (recDe.updated || 0)) && JSON.stringify(rec.doc) !== (recDe ? JSON.stringify(recDe.doc) : '')) {
    try {
      cargar(rec.doc, recDe ? rec.id : null); marcar(true); guardarRecuperacion();
      estado('Recuperado: cambios sin guardar de las ' + new Date(rec.t).toLocaleTimeString(LOCAL, { hour: '2-digit', minute: '2-digit' }), 'sucio');
      setTimeout(() => toast('Se recuperaron los cambios que no alcanzaste a guardar. Guárdalos con Ctrl S o abre otro esquema para descartarlos.', 7000), 600);
    } catch (e) { anotarError(e); borrarRecuperacion(); }
  }
  ponerVista(vista);
  let verInicio = true, auto = false;
  try { verInicio = localStorage.getItem('lighting-diagram:inicio') !== '0'; auto = revisarAlAbrir(); } catch (_) { }
  // Después de cambiar de idioma desde el menú se vuelve directo al esquema (desde Inicio, a Inicio).
  let desde = null; try { desde = sessionStorage.getItem('lighting-diagram:idioma-desde'); sessionStorage.removeItem('lighting-diagram:idioma-desde'); } catch (_) { }
  if (desde === 'menu') verInicio = false; else if (desde === 'inicio') verInicio = true;
  if (verInicio && location.hash !== '#pruebas') mostrarInicio();
  if (auto) buscarActualizacion(true);
}
(() => {
  // Un enlace «solo ver»: se abre eso y nada más (ni el último esquema ni la pantalla de inicio). La copia de recuperación
  // de tu trabajo no se toca: abrir en modo ver no la borra. Si el enlace no sirve, arranca como siempre.
  if (CO && CO.deHash(location.hash)) {
    modoVer = true; cargar(blank(), null); ponerVista(vista);
    abrirEnlaceVer().then(ok => { if (!ok) { ponerModoVer(false); arranqueNormal(); } });
  } else arranqueNormal();
  if (avisos.length) {
    const a = $('avisos-custom'); a.hidden = false;
    a.querySelector('ul').innerHTML = avisos.map(m => `<li>${esc(m)}</li>`).join('');
  }
})();
})();
