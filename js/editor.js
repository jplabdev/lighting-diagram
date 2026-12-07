/*!
 * lighting-diagram — editor de esquemas de iluminación para fotografía.
 * Copyright (C) 2026 by.jpfloress — https://byjpfloress.com
 *
 * Este programa es software libre: puedes redistribuirlo y/o modificarlo bajo los términos de la
 * Licencia Pública General de GNU (GPL) versión 3, publicada por la Free Software Foundation.
 * Se distribuye SIN NINGUNA GARANTÍA. Consulta el archivo LICENSE.
 *
 * Script clásico (sin módulos ni dependencias) para que funcione abriendo index.html con doble clic.
 * Modelo de datos: { title, grid, items:[{id,type,x,y,rot,s,label,detail,beam,len, model?,lens?,focal?,mod?,color?}] }
 * El catálogo de cámaras, lentes y luces está en js/equipo.js.
 */
(() => {
'use strict';
const raizEditor = document.getElementById('esq');
if (!raizEditor) return;
const $ = id => document.getElementById(id);
const svg = $('svg');
const FF = "Inter,'Segoe UI',Arial,Helvetica,sans-serif";
const S = 'stroke="#1b1d22" stroke-width="2.2" stroke-linejoin="round"';
// Todo texto que se pinta en el SVG o en la página pasa por aquí.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const numOk = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b;
const MAX = { title: 60, label: 40, detail: 48, items: 150 };
const COLOR_TUBO_DEF = '#b44cf0';

/* Catálogo integrado. Cada figura se dibuja vista desde arriba, con el frente hacia arriba (y negativa).
   panel: 'reflector' | 'diffuser' (con half = medio ancho en unidades locales). beam.omni: luz de 360°. */
const T = {
  camera: { name: 'Cámara', label: 'Sony A6100', s: 1.4, hit: [28, 30], beam: { ang: 55, front: 26, g: 'gBlue', len: 380 },
    shape: `<rect x="-20" y="-12" width="40" height="30" rx="6" fill="#fff" ${S}/><rect x="-10" y="-26" width="20" height="14" rx="3" fill="#1b1d22"/><circle cx="0" cy="-19" r="4" fill="#8b93a1"/>` },
  flash: { name: 'Flash', label: 'Godox TT600', s: 1.4, hit: [18, 26], beam: { ang: 40, front: 20, g: 'gAmber', len: 260 }, gels: true,
    shape: `<rect x="-8" y="-4" width="16" height="26" rx="3" fill="#fff" ${S}/><path d="M-11 -4 L-13 -20 L13 -20 L11 -4 Z" fill="#f2a900" ${S}/>` },
  // Estrobo / monoluz (Godox AD, Profoto B/D/Pro): cuerpo y reflector estándar.
  strobe: { name: 'Estrobo', label: 'Godox AD200Pro II', s: 1.4, hit: [20, 30], beam: { ang: 55, front: 28, g: 'gAmber', len: 300 }, gels: true,
    shape: `<rect x="-14" y="-4" width="28" height="30" rx="4" fill="#fff" ${S}/><path d="M-12 -4 L-18 -26 L18 -26 L12 -4 Z" fill="#fff" ${S}/><line x1="-17" y1="-26" x2="17" y2="-26" stroke="#f2a900" stroke-width="5" stroke-linecap="round"/>` },
  // Luz LED COB (Amaran, Aputure LS, Nanlite Forza/FS, Godox ML/SL): cuerpo con disipador y reflector.
  cob: { name: 'Luz LED (COB)', label: 'Amaran 100d', s: 1.4, hit: [22, 30], beam: { ang: 55, front: 28, g: 'gAmber', len: 320 }, gels: true,
    shape: `<rect x="-16" y="-2" width="32" height="30" rx="3" fill="#1b1d22"/><line x1="-9" y1="5" x2="-9" y2="22" stroke="#8b93a1" stroke-width="2"/><line x1="0" y1="5" x2="0" y2="22" stroke="#8b93a1" stroke-width="2"/><line x1="9" y1="5" x2="9" y2="22" stroke="#8b93a1" stroke-width="2"/><path d="M-11 -2 L-20 -26 L20 -26 L11 -2 Z" fill="#fff" ${S}/><line x1="-19" y1="-26" x2="19" y2="-26" stroke="#f2a900" stroke-width="5" stroke-linecap="round"/>` },
  // Panel LED (Aputure MC, Nanlite PavoSlim/Lumipad/Compac): luz plana y abierta.
  panel: { name: 'Panel LED', label: 'Aputure MC', s: 1.4, hit: [34, 10], beam: { ang: 110, front: 8, g: 'gAmber', len: 200 }, gels: true,
    shape: `<rect x="-32" y="-5" width="64" height="13" rx="3" fill="#1b1d22"/><rect x="-28" y="-8" width="56" height="5" rx="2" fill="#f2a900"/>` },
  softbox: { name: 'Softbox', label: 'Softbox 60 cm', s: 1.4, hit: [50, 28], beam: { ang: 65, front: 18, g: 'gAmber', len: 300 },
    shape: `<path d="M-10 20 L10 20 L46 -18 L-46 -18 Z" fill="#fff" ${S}/><line x1="-46" y1="-18" x2="46" y2="-18" stroke="#f2a900" stroke-width="6" stroke-linecap="round"/><rect x="-6" y="20" width="12" height="8" rx="2" fill="#1b1d22"/>` },
  umbrella: { name: 'Sombrilla', label: 'Sombrilla', s: 1.3, hit: [52, 36], beam: { ang: 85, front: 16, g: 'gAmber', len: 280 },
    shape: `<path d="M-50 -16 Q0 52 50 -16 Z" fill="#fff" ${S}/><line x1="-50" y1="-16" x2="50" y2="-16" stroke="#f2a900" stroke-width="5" stroke-linecap="round"/><line x1="0" y1="10" x2="0" y2="34" ${S}/>` },
  dish: { name: 'Beauty dish', label: 'Beauty dish', s: 1.4, hit: [28, 36], beam: { ang: 50, front: 24, g: 'gAmber', len: 260 },
    shape: `<circle r="24" fill="#fff" ${S}/><circle r="9" fill="#f2a900" ${S}/><line x1="0" y1="24" x2="0" y2="36" ${S}/>` },
  // Ulanzi VL119: «360°» es el círculo de color RGB; la luz sale hacia el frente en unos 190° (abanico).
  tube: { name: 'Tubo RGB', label: 'Ulanzi VL119', s: 1.3, hit: [46, 9], beam: { ang: 190, front: 0, len: 220, rgb: true, color: COLOR_TUBO_DEF },
    shape: c => `<rect x="-44" y="-6" width="88" height="12" rx="5" fill="#1b1d22"/><rect x="-26" y="-3.2" width="66" height="6.4" rx="3" fill="${c}"/><rect x="-41" y="-2" width="9" height="4" rx="1" fill="#8b93a1"/>` },
  reflector: { name: 'Reflector', label: 'Reflector', s: 1.4, hit: [42, 12], beam: null, panel: 'reflector', half: 40,
    help: 'Rebota la luz que le llega: gíralo para dirigir el rebote. Detrás de él no pasa la luz directa.',
    shape: `<ellipse rx="40" ry="7" fill="#fff" ${S}/><line x1="-34" y1="0" x2="34" y2="0" stroke="#9aa1ad" stroke-width="2" stroke-dasharray="5 4"/>` },
  diffuser: { name: 'Difusor', label: 'Difusor', s: 1.4, hit: [42, 10], beam: null, panel: 'diffuser', half: 40,
    help: 'La luz que lo atraviesa sale más abierta y suave, y con menos intensidad.',
    shape: `<rect x="-40" y="-5" width="80" height="10" rx="2" fill="#f7f8fb" ${S}/><line x1="-34" y1="0" x2="34" y2="0" stroke="#c3c8d1" stroke-width="5" stroke-linecap="round"/><line x1="-34" y1="0" x2="34" y2="0" stroke="#fff" stroke-width="2" stroke-dasharray="2 4"/>` },
  window: { name: 'Ventana', label: 'Ventana', s: 1.2, hit: [72, 11], beam: { ang: 80, front: 6, g: 'gSky', len: 300 },
    shape: `<rect x="-70" y="-6" width="140" height="12" fill="#cfe6f7" ${S}/><line x1="-23" y1="-6" x2="-23" y2="6" ${S}/><line x1="23" y1="-6" x2="23" y2="6" ${S}/>` },
  subject: { name: 'Modelo', label: 'Modelo', s: 1.4, hit: [30, 24], beam: null,
    shape: `<ellipse cx="0" cy="4" rx="26" ry="11" fill="#e9d6c0" ${S}/><circle cx="0" cy="-3" r="12" fill="#f3e4d2" ${S}/><path d="M-3.5 -14 L0 -21 L3.5 -14 Z" fill="#1b1d22"/>` },
  bg: { name: 'Fondo', label: 'Fondo', s: 1.2, hit: [132, 10], beam: null,
    shape: `<rect x="-130" y="-5" width="260" height="10" fill="#c7ccd4" ${S}/>` },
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
const CAM = {}, LEN = {}, LUZ = {}, POR_TIPO = {};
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

const avisos = [];
const MONTURAS = new Set();
(function cargarEquipo() {
  let eq = window.LightingDiagramEquipo;
  const ok = eq && typeof eq === 'object' && Array.isArray(eq.camaras) && Array.isArray(eq.lentes) && Array.isArray(eq.luces);
  if (!ok) { avisos.push('js/equipo.js no se cargó (falta o tiene un error): solo está el equipo básico'); eq = EQ_MIN; }
  const idOk = x => x && typeof x.id === 'string' && typeof x.nombre === 'string' && typeof x.marca === 'string';
  eq.lentes.forEach(l => { if (idOk(l) && numOk(l.min, 4, 2000) && numOk(l.max, l.min, 2000) && numOk(l.def, l.min, l.max)) { LEN[l.id] = Object.assign({ corto: l.nombre }, l); if (l.montura) MONTURAS.add(l.montura); } });
  eq.camaras.forEach(c => { if (idOk(c) && numOk(c.sensor, 4, 60) && LEN[c.lente]) { CAM[c.id] = c; if (c.montura) MONTURAS.add(c.montura); } });
  eq.luces.forEach(l => { if (idOk(l) && TIPOS_LUZ.includes(l.tipo)) LUZ[l.id] = l; });
  TIPOS_LUZ.forEach(t => { const d = eq.porTipo && eq.porTipo[t]; POR_TIPO[t] = LUZ[d] && LUZ[d].tipo === t ? d : EQ_MIN.porTipo[t]; if (!LUZ[POR_TIPO[t]]) LUZ[POR_TIPO[t]] = EQ_MIN.luces.find(l => l.tipo === t); });
  if (!Object.keys(CAM).length) { EQ_MIN.lentes.forEach(l => { LEN[l.id] = l; }); EQ_MIN.camaras.forEach(c => { CAM[c.id] = c; }); }
  CAM_DEF = CAM[eq.camaraDef] ? eq.camaraDef : Object.keys(CAM)[0];
  TIPOS_LUZ.forEach(t => { T[t].label = LUZ[POR_TIPO[t]].nombre; });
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
      s: numOk(o.scale, .5, 3) ? o.scale : 1.4, hit: box, beam: null, custom: true, help: typeof o.help === 'string' ? o.help.slice(0, 200) : '' };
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
const modDe = it => !!it && MODS[it.type] && MODS[it.type][it.mod] ? MODS[it.type][it.mod] : null;
const conSoftbox = it => !!it && !!MODS[it.type] && it.mod === 'softbox';
const haz = it => modDe(it) ? modDe(it).beam : T[it.type].beam;
const cajaDe = it => modDe(it) ? modDe(it).hit : T[it.type].hit;
// Luz con color elegible (360° o RGB como el tubo): el color lo elige el usuario en el panel.
const esOmni = it => !!(T[it.type].beam && (T[it.type].beam.omni || T[it.type].beam.rgb));
const aceptaGel = it => !!T[it.type].gels;
const tieneColor = it => esOmni(it) || aceptaGel(it);
function lineaLuz(it) {
  const partes = [];
  if (modDe(it)) partes.push('con ' + modDe(it).linea);
  if (aceptaGel(it) && it.color) partes.push((it.type === 'panel' ? 'color ' : 'gel ') + ((GELES.find(g => g[1] === it.color) || [0, 0, it.type === 'panel' ? 'a medida' : 'de color'])[2]));
  return partes.join(' · ');
}
// Softbox delante y la luz detrás, con la cabeza metida en el anillo del softbox.
const figSoftbox = sh => `<g transform="translate(0 -20)"><path d="M-10 20 L10 20 L46 -18 L-46 -18 Z" fill="#fff" ${S}/><line x1="-46" y1="-18" x2="46" y2="-18" stroke="#f2a900" stroke-width="6" stroke-linecap="round"/></g><g transform="translate(0 20)">${sh}</g>`;
const FIG_FLASH_TARJETA = `${T.flash.shape}<rect x="-15" y="-27" width="30" height="5" rx="1.5" fill="#fff" ${S}/>`;
// Con gel, la parte que emite luz (y el frente del softbox) se pinta del color del gel. Los custom usan {{color}}.
const conGel = (fig, it) => it && it.color && aceptaGel(it) && !T[it.type].custom ? fig.split('#f2a900').join(it.color) : fig;
function figura(t, it) {
  if (typeof t.shape === 'function') return t.shape(it && it.color ? it.color : (t.beam && t.beam.color) || COLOR_TUBO_DEF);
  if (!it || !MODS[it.type]) return conGel(t.shape, it);
  return conGel(conSoftbox(it) ? figSoftbox(t.shape) : modDe(it) ? FIG_FLASH_TARJETA : t.shape, it);
}
/* Cámara: el cono es el ángulo de visión horizontal real, según el ancho del sensor del modelo. */
const camDe = it => CAM[it.model] || CAM[CAM_DEF];
const cropDe = cam => cam.crop || 36 / cam.sensor; // factor de recorte respecto a full frame (36 mm)
const nombreModelo = it => it.type === 'camera' ? camDe(it).nombre : (LUZ[it.model] || {}).nombre || T[it.type].label;
const encaja = (l, cam) => !l.montura || !cam.montura || l.montura === cam.montura;
const anguloVision = it => 2 * Math.atan(camDe(it).sensor / (2 * it.focal)) * 180 / Math.PI;
const lenteDe = it => LEN[it.lens] || LEN[camDe(it).lente];
const textoLente = it => { const l = lenteDe(it); return l.min === l.max ? l.corto : `${l.corto} · ${Math.round(it.focal)} mm`; };

/* ---------- Estado ---------- */
let doc, selId = null, drag = null, editing = false, dirty = false, esquemaId = null;
const hist = [];
const snapshot = () => JSON.stringify(doc);
const byId = id => doc.items.find(i => i.id === id);
const nextId = () => doc.items.reduce((m, i) => Math.max(m, i.id), 0) + 1;
const pushHist = s => { hist.push(s || snapshot()); if (hist.length > 60) hist.shift(); };

function sample() {
  const mk = (id, type, x, y, rot, label, detail, extra) => { const t = T[type]; return Object.assign({ id, type, x, y, rot, s: t.s, label, detail: detail || '', beam: !!t.beam, len: t.beam ? t.beam.len : 0 }, extra || {}); };
  return { title: 'Retrato con luz principal (ejemplo)', grid: true, items: [
    mk(1, 'bg', 600, 140, 0, 'Fondo gris', '', { s: 1.6 }),
    mk(2, 'flash', 730, 260, -45, T.flash.label, '1/16 · sobre el fondo', { len: 170, mod: 'none', model: POR_TIPO.flash }),
    mk(3, 'subject', 600, 360, 180, 'Modelo'),
    mk(4, 'reflector', 860, 400, -79, 'Reflector', 'Relleno'),
    mk(5, 'flash', 330, 430, 72, T.flash.label, 'Luz principal · 45°', { len: 320, mod: 'softbox', model: POR_TIPO.flash }),
    ponerLente(mk(6, 'camera', 600, 660, 0, T.camera.label, '', { len: 360, model: CAM_DEF }))
  ] };
}
const blank = () => ({ title: '', grid: true, items: [] });
let omitidos = 0;
function cleanDoc(d) {
  omitidos = 0;
  const out = { title: String(d && d.title || '').slice(0, MAX.title), grid: !d || d.grid !== false, items: [] };
  (d && Array.isArray(d.items) ? d.items : []).slice(0, MAX.items).forEach(i => {
    const t = T[i && i.type]; if (!t) { omitidos++; return; }
    const o = { id: out.items.length + 1, type: i.type, x: clamp(+i.x || 0, 0, 1200), y: clamp(+i.y || 0, 0, 800), rot: clamp(+i.rot || 0, -180, 180),
      s: clamp(+i.s || t.s, .5, 3), label: String(i.label == null ? '' : i.label).slice(0, MAX.label), detail: String(i.detail || '').slice(0, MAX.detail),
      beam: !!t.beam && i.beam !== false, len: t.beam ? clamp(+i.len || t.beam.len, 80, 600) : 0 };
    // Esquemas sin modelo (versiones anteriores) toman el de serie de cada tipo.
    if (i.type === 'camera') { o.model = CAM[i.model] ? i.model : CAM_DEF; ponerLente(o, i.lens, i.focal); }
    if (TIPOS_LUZ.includes(i.type)) o.model = LUZ[i.model] && LUZ[i.model].tipo === i.type ? i.model : POR_TIPO[i.type];
    if (MODS[i.type]) o.mod = MODS[i.type][i.mod] ? i.mod : 'none';
    if (esOmni(o)) o.color = esHex(i.color) ? i.color.toLowerCase() : t.beam.color || COLOR_TUBO_DEF;
    else if (aceptaGel(o) && esHex(i.color)) o.color = i.color.toLowerCase();
    out.items.push(o);
  });
  return out;
}
// El lente tiene que ser de la montura de la cámara; si no, el de serie de esa cámara.
function ponerLente(it, lens, focal) {
  const cam = camDe(it), l0 = LEN[lens];
  it.model = cam.id;
  it.lens = l0 && encaja(l0, cam) ? lens : cam.lente;
  const l = LEN[it.lens];
  it.focal = clamp(Math.round(+focal || l.def), l.min, l.max);
  return it;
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

function luces() {
  let defs = '', directos = '', nuevas = '';
  const mods = doc.items.filter(i => T[i.type].panel);
  for (const it of doc.items) {
    const t = T[it.type]; if (!t.beam || !it.beam) continue;
    const k = cono(it), color = colorLuz(it), sombras = [];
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
function itemSvg(it, sel) {
  const t = T[it.type], [hw, hh] = hit(it);
  let body;
  if (it.type === 'note') {
    body = `<rect x="${-hw}" y="-17" width="${hw * 2}" height="34" rx="6" fill="#fff4c2" stroke="#c9a400" stroke-width="1.6"/><text text-anchor="middle" y="5" font-family="${FF}" font-size="14" fill="#3b3200">${esc(it.label || 'Nota')}</text>`;
  } else body = `<g transform="scale(${it.s})">${figura(t, it)}</g>`;
  const rot = it.type === 'note' ? 0 : it.rot;
  const selAttr = sel ? ` stroke="#f2a900" stroke-width="2.5" stroke-dasharray="7 5"` : '';
  return `<g data-id="${it.id}" transform="translate(${it.x} ${it.y}) rotate(${rot})">${body}<rect x="${-hw - 4}" y="${-hh - 4}" width="${hw * 2 + 8}" height="${hh * 2 + 8}" rx="8" fill="transparent"${selAttr}/></g>`;
}
function labelSvg(it) {
  if (it.type === 'note') return '';
  const lines = [it.label, it.type === 'camera' ? textoLente(it) : lineaLuz(it), it.detail].filter(Boolean);
  if (!lines.length) return '';
  const w = Math.max(...lines.map((l, i) => l.length * (i ? 6.6 : 7.8))) + 18, h = 10 + lines.length * 14.5 - (lines.length > 1 ? 1 : 0);
  const [, hh] = hit(it), y = it.y + hh + 10;
  const txt = lines.map((l, i) => `<text x="${it.x}" y="${y + 16 + i * 15}" text-anchor="middle" font-family="${FF}" font-size="${i ? 12 : 13.5}" font-weight="${i ? 400 : 700}" fill="${i ? '#4b5563' : '#16181d'}">${esc(l)}</text>`).join('');
  return `<g pointer-events="none"><rect x="${it.x - w / 2}" y="${y}" width="${w}" height="${h}" rx="6" fill="#fff" fill-opacity=".93" stroke="#cfd3d9"/>${txt}</g>`;
}
function scene(exp) {
  const date = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  const defs = `<defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#e4e7ec" stroke-width="1"/></pattern></defs>`;
  const head = `<text x="36" y="58" font-family="${FF}" font-size="28" font-weight="700" fill="#16181d" pointer-events="none">${esc(doc.title || 'Esquema de iluminación')}</text><text x="36" y="82" font-family="${FF}" font-size="14" fill="#6b7280" pointer-events="none">Esquema de iluminación · ${esc(date)}</text>`;
  return defs + `<rect width="1200" height="800" fill="#fff"/>` + (doc.grid ? `<rect width="1200" height="800" fill="url(#grid)"/>` : '') + head + luces() +
    doc.items.map(i => itemSvg(i, !exp && i.id === selId)).join('') + doc.items.map(labelSvg).join('');
}
const render = () => { svg.innerHTML = scene(false); };
const changed = () => { render(); marcar(true); };

/* ---------- Estado de guardado ---------- */
function estado(texto, clase) { const e = $('estado'); e.textContent = texto; e.className = 'esq-estado' + (clase ? ' ' + clase : ''); }
function marcar(sucio) {
  dirty = sucio;
  if (sucio) estado(esquemaId ? 'Cambios sin guardar' : 'Esquema nuevo, sin guardar', 'sucio');
}
window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Panel lateral ---------- */
function syncPanel() {
  const it = selId == null ? null : byId(selId);
  $('empty').hidden = !!it; $('fields').hidden = !it;
  if (!it) return;
  const t = T[it.type], note = it.type === 'note';
  $('l-label').textContent = note ? 'Texto' : 'Nombre';
  $('f-label').value = it.label; $('f-detail').value = it.detail;
  $('w-detail').hidden = note; $('w-rot').hidden = note; $('w-scale').hidden = note; $('w-beam').hidden = !t.beam;
  $('f-rot').value = it.rot; $('o-rot').textContent = Math.round(it.rot) + '°';
  $('f-scale').value = it.s; $('o-scale').textContent = it.s.toFixed(2) + '×';
  $('f-beam').checked = it.beam; $('f-len').value = it.len || 0; $('o-len').textContent = Math.round(it.len || 0);
  $('w-len').hidden = !it.beam;
  const conModelo = it.type === 'camera' || TIPOS_LUZ.includes(it.type);
  $('w-modelo').hidden = !conModelo;
  if (conModelo) syncModelo(it);
  $('w-lente').hidden = it.type !== 'camera';
  if (it.type === 'camera') syncLente(it);
  $('w-mod-flash').hidden = !MODS[it.type];
  if (MODS[it.type]) { $('o-card').hidden = $('o-card').disabled = it.type !== 'flash'; $('f-mod').value = modDe(it) ? it.mod : 'none'; }
  $('w-color').hidden = !tieneColor(it);
  if (tieneColor(it)) syncColor(it);
  const ayuda = it.type === 'flash' && it.mod === 'card'
    ? 'Con la cabeza del flash hacia el techo: casi toda la luz rebota arriba y la tarjeta manda al frente un relleno suave (el brillo en los ojos).'
    : t.help;
  $('ayuda-mod').hidden = !ayuda; $('ayuda-mod').textContent = ayuda || '';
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
// Selector de modelo: cámaras o luces, agrupadas por marca. Se rehace solo al cambiar de cámaras a luces.
const porMarca = (lista, texto) => [...new Set(lista.map(m => m.marca))].map(mc => `<optgroup label="${esc(mc)}">${lista.filter(m => m.marca === mc)
  .map(m => `<option value="${esc(m.id)}">${esc(texto(m))}</option>`).join('')}</optgroup>`).join('');
let listaModelos = null;
function syncModelo(it) {
  const clase = it.type === 'camera' ? 'camara' : 'luz';
  if (listaModelos !== clase) {
    $('f-model').innerHTML = clase === 'camara' ? porMarca(Object.values(CAM), m => m.nombre) : porMarca(Object.values(LUZ), m => `${m.nombre} · ${NOMBRE_TIPO[m.tipo]}`);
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
}
function syncAll() { $('title').value = doc.title; $('grid').checked = doc.grid; render(); syncPanel(); }
function select(id) {
  selId = id;
  if (id != null) { const i = doc.items.findIndex(x => x.id === id); if (i >= 0) doc.items.push(doc.items.splice(i, 1)[0]); }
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
function bindRange(id, key, out, fmt) {
  const el = $(id);
  el.addEventListener('input', () => { const it = byId(selId); if (!it) return; beginEdit(); it[key] = +el.value; $(out).textContent = fmt(it[key]); changed(); });
  el.addEventListener('change', endEdit);
}
bindRange('f-rot', 'rot', 'o-rot', v => Math.round(v) + '°');
bindRange('f-scale', 's', 'o-scale', v => v.toFixed(2) + '×');
bindRange('f-len', 'len', 'o-len', v => Math.round(v));
$('f-beam').addEventListener('change', e => { const it = byId(selId); if (!it) return; pushHist(); it.beam = e.target.checked; $('w-len').hidden = !it.beam; changed(); });
function turn(d) { const it = byId(selId); if (!it) return; pushHist(); it.rot = ((it.rot + d + 540) % 360) - 180; $('f-rot').value = it.rot; $('o-rot').textContent = Math.round(it.rot) + '°'; changed(); }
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
  else {
    const m = LUZ[id]; if (!m || !TIPOS_LUZ.includes(it.type)) return; pushHist();
    it.type = m.tipo; it.model = id;
    if (MODS[it.type]) { if (!MODS[it.type][it.mod]) it.mod = 'none'; } else delete it.mod;
    if (esOmni(it)) it.color = tipoAntes === it.type && esHex(it.color) ? it.color : T[it.type].beam.color || COLOR_TUBO_DEF;
    else if (tipoAntes === 'tube' || !aceptaGel(it)) delete it.color;
    if (tipoAntes !== it.type) { it.len = haz(it).len; it.s = T[it.type].s; }
  }
  if (!it.label || it.label === viejo || it.label === T[tipoAntes].label) it.label = nombreModelo(it);
  $('f-label').value = it.label;
  changed(); syncPanel();
});
$('f-focal').addEventListener('input', e => {
  const it = byId(selId); if (!it || it.type !== 'camera') return; beginEdit();
  ponerLente(it, it.lens, +e.target.value); syncLente(it); changed();
});
$('f-focal').addEventListener('change', endEdit);
$('rot-m').addEventListener('click', () => turn(-15)); $('rot-p').addEventListener('click', () => turn(15));
$('b-dup').addEventListener('click', () => {
  const it = byId(selId); if (!it) return;
  if (doc.items.length >= MAX.items) { toast(`Máximo ${MAX.items} elementos por esquema.`); return; }
  pushHist();
  const c = Object.assign({}, it, { id: nextId(), x: clamp(it.x + 30, 0, 1200), y: clamp(it.y + 30, 0, 800) });
  doc.items.push(c); selId = c.id; changed(); syncPanel();
});
function removeSel() {
  if (selId == null) return; pushHist();
  doc.items = doc.items.filter(i => i.id !== selId); selId = null; changed(); syncPanel();
}
$('b-del').addEventListener('click', removeSel);
$('title').addEventListener('input', e => { beginEdit(); doc.title = e.target.value; changed(); });
$('title').addEventListener('change', endEdit); $('title').addEventListener('blur', endEdit);
$('grid').addEventListener('change', e => { pushHist(); doc.grid = e.target.checked; changed(); });

/* ---------- Paleta ---------- */
const PALETA = ORDER.flatMap(k => k === 'flash'
  ? [{ k, type: k, name: T[k].name }, { k: 'flash-softbox', type: 'flash', mod: 'softbox', name: 'Flash + softbox' }]
  : [{ k, type: k, name: T[k].name, custom: T[k].custom }]);
$('palette').innerHTML = PALETA.map(p => {
  const t = T[p.type], prueba = { type: p.type, mod: p.mod }, [hw, hh] = cajaDe(prueba), vb = `${-hw - 6} ${-hh - 6} ${hw * 2 + 12} ${hh * 2 + 12}`;
  const art = p.k === 'note' ? `<rect x="-45" y="-17" width="90" height="34" rx="6" fill="#fff4c2" stroke="#c9a400" stroke-width="1.6"/><text text-anchor="middle" y="5" font-family="${FF}" font-size="16" fill="#3b3200">Aa</text>` : figura(t, p.mod ? prueba : null);
  return `<button type="button" class="esq-pal${p.custom ? ' custom' : ''}" data-type="${esc(p.type)}" data-mod="${p.mod || ''}" title="${esc(p.name)}"><svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${art}</svg><span>${esc(p.name)}</span></button>`;
}).join('');
$('palette').addEventListener('click', e => {
  const b = e.target.closest('.esq-pal'); if (!b) return;
  if (doc.items.length >= MAX.items) { toast(`Máximo ${MAX.items} elementos por esquema.`); return; }
  const type = b.dataset.type, t = T[type]; if (!t) return; pushHist();
  const n = doc.items.length % 6 * 18;
  const it = { id: nextId(), type, x: 600 + n, y: 400 + n, rot: 0, s: t.s, label: t.label, detail: '', beam: !!t.beam, len: t.beam ? t.beam.len : 0 };
  if (type === 'camera') { it.model = CAM_DEF; ponerLente(it); }
  if (TIPOS_LUZ.includes(type)) { it.model = POR_TIPO[type]; if (!t.labelFijo) it.label = nombreModelo(it); }
  if (esOmni(it)) it.color = t.beam.color || COLOR_TUBO_DEF;
  if (MODS[type]) { it.mod = b.dataset.mod === 'softbox' ? 'softbox' : 'none'; if (it.mod === 'softbox') it.len = MOD_SOFTBOX.beam.len; }
  doc.items.push(it); select(it.id); marcar(true);
});

/* ---------- Lienzo: pointer events (dedo, lápiz y mouse) ---------- */
function pt(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
svg.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-id]');
  if (!g) { if (selId != null) { selId = null; render(); syncPanel(); } return; }
  const id = +g.dataset.id; select(id);
  const it = byId(id), p = pt(e);
  drag = { id, dx: it.x - p.x, dy: it.y - p.y, snap: snapshot(), moved: false };
  try { svg.setPointerCapture(e.pointerId); } catch (_) { }
  e.preventDefault();
});
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  const it = byId(drag.id); if (!it) return;
  const p = pt(e), nx = clamp(p.x + drag.dx, 0, 1200), ny = clamp(p.y + drag.dy, 0, 800);
  if (!drag.moved && (Math.abs(nx - it.x) > 1 || Math.abs(ny - it.y) > 1)) { pushHist(drag.snap); drag.moved = true; }
  it.x = nx; it.y = ny; changed();
});
const endDrag = () => { drag = null; };
svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);

function undo() {
  if (!hist.length) { toast('No hay nada que deshacer.'); return; }
  doc = JSON.parse(hist.pop());
  if (selId != null && !byId(selId)) selId = null;
  syncAll(); marcar(true);
}
$('b-undo').addEventListener('click', undo);
window.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); guardar(); return; }
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
  const it = selId == null ? null : byId(selId); if (!it) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSel(); return; }
  const step = e.shiftKey ? 20 : 5, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (!d) return; e.preventDefault(); beginEdit();
  it.x = clamp(it.x + d[0], 0, 1200); it.y = clamp(it.y + d[1], 0, 800); changed();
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
const fechaCorta = ms => new Date(ms).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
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
function guardar() {
  const lista = leerBiblio(), ahora = Date.now();
  const copia = JSON.parse(snapshot());
  const i = esquemaId ? lista.findIndex(e => e.id === esquemaId) : -1;
  if (i >= 0) { lista[i].doc = copia; lista[i].updated = ahora; }
  else { esquemaId = nuevoId(); lista.push({ id: esquemaId, doc: copia, updated: ahora }); }
  if (!escribirBiblio(lista)) return;
  recordarUltimo(esquemaId);
  dirty = false;
  estado('Guardado en este navegador ' + new Date(ahora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }), 'ok');
  pintarBiblio();
}
function cargar(d, id, mensaje) {
  doc = cleanDoc(d); esquemaId = id; selId = null; hist.length = 0; dirty = false;
  syncAll(); pintarBiblio();
  if (omitidos) toast(`${omitidos} elemento(s) de tipos que no existen aquí se omitieron (¿falta un objeto custom?).`, 6000);
  if (mensaje) estado(mensaje, id ? 'ok' : '');
}
const confirmarSiSucio = () => !dirty || window.confirm('Hay cambios sin guardar. ¿Continuar de todos modos?');
$('b-guardar').addEventListener('click', guardar);
$('biblio').addEventListener('click', e => {
  const abrir = e.target.closest('.bib-abrir'), acc = e.target.closest('[data-accion]');
  const lista = leerBiblio();
  if (abrir) {
    const ent = lista.find(x => x.id === abrir.dataset.id); if (!ent || !confirmarSiSucio()) return;
    cargar(ent.doc, ent.id, 'Abierto desde «Mis esquemas»'); recordarUltimo(ent.id);
  } else if (acc && acc.dataset.accion === 'dup') {
    const ent = lista.find(x => x.id === acc.dataset.id); if (!ent) return;
    const d = JSON.parse(JSON.stringify(ent.doc)); d.title = ('Copia de ' + (d.title || 'Sin título')).slice(0, MAX.title);
    lista.push({ id: nuevoId(), doc: d, updated: Date.now() });
    if (escribirBiblio(lista)) { pintarBiblio(); toast('Esquema duplicado.'); }
  } else if (acc && acc.dataset.accion === 'borrar') {
    const ent = lista.find(x => x.id === acc.dataset.id); if (!ent) return;
    if (!window.confirm(`¿Borrar «${ent.doc.title || 'Sin título'}» de este navegador? No se puede deshacer.`)) return;
    if (!escribirBiblio(lista.filter(x => x.id !== ent.id))) return;
    if (ent.id === esquemaId) { esquemaId = null; recordarUltimo(null); marcar(true); }
    pintarBiblio(); toast('Esquema borrado.');
  }
});
$('b-new').addEventListener('click', () => { if (!confirmarSiSucio()) return; cargar(blank(), null, 'Esquema nuevo. Agrega elementos desde «Agregar».'); recordarUltimo(null); });
$('b-ejemplo').addEventListener('click', () => { if (!confirmarSiSucio()) return; cargar(sample(), null); marcar(true); recordarUltimo(null); });

/* ---------- Archivos (JSON y PNG) ---------- */
$('file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 256 * 1024) { toast('Ese archivo es demasiado grande para ser un esquema.'); return; }
  try {
    const d = JSON.parse(await f.text());
    if (!confirmarSiSucio()) return;
    cargar(d, null); marcar(true); toast('Archivo abierto. Pulsa «Guardar» para guardarlo en «Mis esquemas».');
  } catch (err) { toast('Ese archivo no es un esquema válido.'); }
});
const slug = () => (doc.title || 'esquema-luz').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'esquema-luz';
function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
$('b-archivo').addEventListener('click', () => descargar(new Blob([JSON.stringify(doc, null, 1)], { type: 'application/json' }), slug() + '.json'));
$('b-png').addEventListener('click', async () => {
  const btn = $('b-png'); btn.disabled = true;
  try {
    // 2400×1600 sobre blanco, sin marcas de selección.
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1600" viewBox="0 0 1200 800">${scene(true)}</svg>`;
    const img = new Image();
    await new Promise((ok, bad) => { img.onload = ok; img.onerror = bad; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); });
    const c = document.createElement('canvas'); c.width = 2400; c.height = 1600;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2400, 1600); x.drawImage(img, 0, 0, 2400, 1600);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    if (!blob) throw new Error('png');
    descargar(blob, slug() + '.png');
  } catch (err) { toast('No se pudo crear la imagen.'); }
  btn.disabled = false;
});

let toastT;
function toast(m, ms = 2800) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }

/* ---------- Inicio ---------- */
(() => {
  let ultimo = null; try { ultimo = localStorage.getItem(CLAVE_ULTIMO); } catch (_) { }
  const ent = ultimo && leerBiblio().find(x => x.id === ultimo);
  if (ent) cargar(ent.doc, ent.id, 'Abierto desde «Mis esquemas»');
  else { cargar(sample(), null); marcar(true); }
  if (avisos.length) {
    const a = $('avisos-custom'); a.hidden = false;
    a.querySelector('ul').innerHTML = avisos.map(m => `<li>${esc(m)}</li>`).join('');
  }
})();
})();
