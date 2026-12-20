/*!
 * lighting-diagram — modelos 3D del equipo: cámaras, lentes, luces, modificadores, muebles y video.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Arma cada equipo con su ficha de equipo/formas.js (medidas en cm, frente hacia −Z). Sin archivos de modelos:
 * todo es geometría generada, así que pesa poco y funciona sin internet. Sin GPU: se prueba en node.
 * Los mismos modelos se dibujan con herramientas/miniaturas.mjs para hacer los íconos del catálogo.
 *
 *   camara(THREE, id, idLente) · lente(THREE, id) → js/vista3d/camaras.js · luz(THREE, id, tipo, mod, color) · modificador(THREE, mod, color)
 *   mueble(THREE, id, dims, texturar) → THREE.Group, o null si no hay modelo propio (se usa el genérico).
 * Cada modelo se arma una vez, se funde en una malla por material y después solo se clona: dibujar sigue siendo ligero.
 */
(function (raiz) {
'use strict';
const PI = Math.PI;

/* ---------- Materiales compartidos ---------- */
const MATS = {
  negro: [0x202226, .52, .05], goma: [0x141518, .95, 0], mate: [0x2c2f34, .82, 0], gris: [0x55595f, .6, .1], grisClaro: [0x9aa0a8, .55, .1], blanco: [0xe9eaec, .5, 0], hueso: [0xd9d6cd, .55, 0],
  // Cámaras y lentes: magnesio pintado, piel sintética, gomas y vidrios con recubrimiento
  camara: [0x222326, .58, .12], grisCam: [0x5d6166, .55, .25], grafito: [0x3b3d41, .5, .3], plataCam: [0x9c9ea1, .45, .6], piel: [0x17181a, .82, 0], rojoCam: [0xb5202a, .4, .1], ambarCam: [0x7a3a1c, .2, .1], sensor: [0x12352f, .12, .5], marfil: [0xdad8d0, .5, .05],
  barril: [0x1f2023, .5, .15], barrilMetal: [0x2a2c30, .34, .55], gomaLente: [0x121315, .9, 0], gomaFina: [0x17181b, .6, .15], cristal1: [0x0b0d14, .03, .25], recA: [0x14142a, .05, .35], recB: [0x0e2422, .05, .35], negroV: [0x050608, .1, .1], iris: [0x020203, .3, 0], dorado: [0xc9a24a, .3, .9],
  satinado: [0x26282c, .36, .35], cromado: [0xd4d8dd, .2, .95], naranja: [0xd8651f, .55, 0], lcd: [0x9fc3cc, .25, 0], lcdT: [0x1c2a30, .4, 0], carton: [0xb58e62, .9, 0], arena: [0x2b2d31, .95, 0], rotulo: [0xbfc3c8, .6, 0],
  plata: [0xc9cdd3, .34, .9], aluminio: [0xb4b9c0, .42, .85], cromo: [0xe8ebef, .14, 1], acero: [0x7d838b, .35, .9], oscuro: [0x0b0c0e, .6, .2],
  vidrio: [0x0d1524, .05, .5], reflejo: [0x3a3566, .08, .5], reflejoV: [0x23504a, .08, .5], pantalla: [0x111b28, .14, .2], tela: [0x1a1b1e, .97, 0], telaGris: [0x8d97a8, .97, 0], telaCruda: [0xd8d2c6, .97, 0], tejido: [0x98a2b3, .95, 0], lona: [0xf4f4f1, .9, 0], translucido: [0xf7f7f4, .85, 0], plateado: [0xd5d9de, .3, .85],
  madera: [0xb98d5e, .62, 0], maderaOscura: [0x6f4c31, .58, 0], papel: [0xeceae4, .95, 0], barro: [0xa9684a, .85, 0], hoja: [0x35643a, .48, 0], hojaB: [0x4c7a42, .5, 0], tierra: [0x3a2a20, 1, 0],
  suela: [0xf1f1ee, .7, 0], ojo: [0xdedad4, .1, 0], pupila: [0x060505, .05, 0],
  ambar: [0x8a4a17, .12, .1], acrilico: [0xdfeaf2, .08, .1], cristal: [0x8fb0c4, .04, .3], opalina: [0xf1f4f6, .18, 0], vidrioClaro: [0xe6f0f2, .04, .1], seda: [0xffffff, .9, 0], liquido: [0xe3ac74, .08, 0], cinta: [0xe0cfae, .35, 0], espejo: [0xdfe5ea, .03, 1], led: [0xf2cf63, .5, 0], cuero: [0x7a4a2c, .5, 0], roca: [0xbfc3c7, .9, 0],
  hojas: [0xe8e0cb, .88, 0], licor: [0x4a2008, .2, 0], cartonP: [0xc9a376, .86, 0], ceramica: [0xf2f0eb, .22, 0], sabana: [0xf3f2ee, .9, 0]
};
/* Estos usan las texturas reales de la escena (texturas/) cuando hay navegador; en node, color liso.
   [textura, cm que abarca una muestra, la veta sigue lo largo de cada pieza, tinte]. Las coordenadas salen en cm reales
   (ver uvReal): una mesa de 2 m y una pata de 3 cm llevan la misma veta, sin estirarla. */
const CON_TEXTURA = { madera: ['madera', 55, 1], maderaOscura: ['madera', 55, 1, 0x8f6f5c], telaGris: ['tela', 7, 0], telaCruda: ['tela', 7, 0], papel: ['papel', 25, 0], cartonP: ['papel', 30, 0, 0xd3ae80], sabana: ['tela', 5, 0] };
const TELA_CM = 7; // tejido de los «t#rrggbb»
const TEJIDO_CM = 5.6; // tejido grueso del puf: 4 cordones por muestra
/* Lo que el material estándar no da: barniz en la madera, pelusa en las telas (brillo al ras) y capa fina en el cuero. */
const FISICO = { madera: { clearcoat: .28, clearcoatRoughness: .42 }, maderaOscura: { clearcoat: .34, clearcoatRoughness: .36 }, telaGris: { sheen: .5, sheenRoughness: .72 }, telaCruda: { sheen: .5, sheenRoughness: .8 },
  cuero: { clearcoat: .2, clearcoatRoughness: .5, sheen: .35, sheenRoughness: .45 }, t: { sheen: .5, sheenRoughness: .75 }, sabana: { sheen: .5, sheenRoughness: .85 }, tejido: { sheen: .4, sheenRoughness: .8 }, ceramica: { clearcoat: .8, clearcoatRoughness: .12 } };
/* Grano fino: piel sintética y pintura rugosa. cm que mide la muestra y relieve. Las coordenadas salen de la posición (ver fundir). */
const GRANO = { piel: [1.5, 1.6], camara: [1.1, .28], grisCam: [1.1, .3], grafito: [1.1, .25], gomaLente: [1, .4], cuero: [5, .55] };
let telaGrano = null;
function texGrano(THREE) { // granitos redondos que se repiten sin costura
  if (telaGrano || !raiz.document) return telaGrano; const n = 256, c = raiz.document.createElement('canvas'); c.width = c.height = n; const x = c.getContext && c.getContext('2d'); if (!x) return null; x.fillStyle = '#404040'; x.fillRect(0, 0, n, n); let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const a = az() * n, b = az() * n, r = 4 + az() * 6; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (a + dx < -r || a + dx > n + r || b + dy < -r || b + dy > n + r) continue; const g = x.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, r); g.addColorStop(0, 'rgba(225,225,225,.9)'); g.addColorStop(.65, 'rgba(170,170,170,.55)'); g.addColorStop(1, 'rgba(60,60,60,0)'); x.fillStyle = g; x.fillRect(a + dx - r, b + dy - r, 2 * r, 2 * r); } }
  telaGrano = new THREE.CanvasTexture(c); telaGrano.wrapS = telaGrano.wrapT = THREE.RepeatWrapping; telaGrano.anisotropy = 8; return telaGrano;
}
/** Tejido de cordón grueso, uno por arriba y otro por abajo: { color, normal }. Se calcula una vez y se repite sin costura. */
let tejidoTex = null;
function texTejido(THREE) {
  if (tejidoTex || !raiz.document) return tejidoTex; const n = 256, N = 4, L = n / N, lienzo = () => { const c = raiz.document.createElement('canvas'); c.width = c.height = n; return c; }, ca = lienzo(), cb = lienzo(), a = ca.getContext && ca.getContext('2d'), b = cb.getContext && cb.getContext('2d'); if (!a || !b) return null;
  const alto = new Float32Array(n * n), A = a.createImageData(n, n), B = b.createImageData(n, n), de = (x, y) => alto[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = Math.floor(x / L), j = Math.floor(y / L), fx = (x + .5) / L - i - .5, fy = (y + .5) / L - j - .5, tumbado = (i + j) % 2, l = tumbado ? fx : fy, t = tumbado ? fy : fx; // l: a lo largo del cordón de arriba, t: a lo ancho
    const lomo = Math.sqrt(Math.max(0, 1 - (t / .43) ** 2)), arco = Math.cos(l * PI * .86), hebra = .5 + .5 * Math.cos((l * 2.5 + t * 1.6) * 2 * PI); alto[y * n + x] = lomo * (.62 + .38 * arco) * (.8 + .2 * hebra);
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = (y * n + x) * 4, h = alto[y * n + x], dx = (de(x - 1, y) - de(x + 1, y)) * 9, dy = (de(x, y - 1) - de(x, y + 1)) * 9, r = Math.hypot(dx, dy, 1), c = 255 * (.42 + .58 * Math.min(1, h * 1.25));
    A.data[k] = A.data[k + 1] = A.data[k + 2] = c; B.data[k] = (dx / r + 1) * 127.5; B.data[k + 1] = (-dy / r + 1) * 127.5; B.data[k + 2] = (1 / r + 1) * 127.5; A.data[k + 3] = B.data[k + 3] = 255;
  }
  a.putImageData(A, 0, 0); b.putImageData(B, 0, 0); const tx = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  tejidoTex = { color: tx(ca), normal: tx(cb) }; tejidoTex.color.colorSpace = THREE.SRGBColorSpace; return tejidoTex;
}
const TRASLUCE = { seda: .55, acrilico: .3, cristal: .38, vidrioClaro: .34, ambar: .72 }; // se ve a través (opacidad)
/* Vidrio de verdad en calidad alta: deja pasar la luz con su grosor y su tinte (refracta lo de atrás). En media y baja,
   o sin tarjeta gráfica, se queda la opacidad de TRASLUCE. [grosor en cm, distancia a la que tiñe, tinte] */
const VIDRIO = { vidrioClaro: [.6, 60, 0xe9f3f2], cristal: [.8, 40, 0xcfe0ea], acrilico: [.5, 120, 0xe6f2f7], ambar: [.7, 3.5, 0xa8561a] }; // lo de adentro (líquidos) va opaco: three.js no ve un vidrio a través de otro
let vidrioAlto = false;
const caches = new WeakMap();
function cache(THREE) { let c = caches.get(THREE); if (!c) caches.set(THREE, c = { mat: {}, modelo: {} }); return c; }
/** Material por nombre (MATS) o por color (número). Doble cara con «2» al final del nombre. */
function M(THREE, n) {
  const c = cache(THREE).mat; if (c[n]) return c[n];
  const doble = typeof n === 'string' && !n.includes('#') && n.endsWith('2'), base = doble ? n.slice(0, -1) : n;
  let m; const tex = raiz.document && raiz.LightingDiagram3D && raiz.LightingDiagram3D.matTex, tela = typeof base === 'string' && /^t2?#/.test(base);
  if (base === 'emisor' || base === 'difusor') m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .95, roughness: .7, side: THREE.DoubleSide });
  else if (CON_TEXTURA[base] && tex) { const [nombre, , , tinte] = CON_TEXTURA[base]; m = tex(THREE, base === 'madera' ? 0xffffff : tinte || MATS[base][0], nombre, 1, 1, Object.assign({ side: doble ? THREE.DoubleSide : THREE.FrontSide, roughness: MATS[base][1] }, FISICO[base])); }
  else if (tela && tex) m = tex(THREE, '#' + base.split('#')[1], 'tela', 1, 1, Object.assign({ side: base[1] === '2' ? THREE.DoubleSide : THREE.FrontSide, roughness: .92 }, FISICO.t));
  // «p#rrggbb» = pelo: sin pelusa ni tejido (con ellos el pelo oscuro sale gris) y con brillo suave
  else if (/^p2?#/.test(base)) m = new THREE.MeshPhysicalMaterial({ color: '#' + base.split('#')[1], roughness: .5, metalness: 0, specularIntensity: .6, side: base[1] === '2' ? THREE.DoubleSide : THREE.FrontSide });
  // «t#rrggbb» = tela de ese color · «g#rrggbb» = brillante (iris) · «m#rrggbb» = metal pintado
  else if (/^[tgm]2?#/.test(base)) m = new (tela ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(Object.assign({ color: '#' + base.split('#')[1], side: base[1] === '2' ? THREE.DoubleSide : THREE.FrontSide, roughness: base[0] === 't' ? .92 : base[0] === 'm' ? .35 : .08, metalness: base[0] === 'm' ? .4 : 0 }, tela ? FISICO.t : null));
  else { const [color, roughness, metalness] = typeof base === 'number' ? [base, .55, .05] : MATS[base], fis = typeof base === 'string' && (FISICO[base] || (VIDRIO[base] && { ior: 1.5 })); m = new (fis ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(Object.assign({ color, roughness, metalness, side: doble ? THREE.DoubleSide : THREE.FrontSide }, fis || null)); }
  if (m.sheen) m.sheenColor.copy(m.color).lerp(new THREE.Color(0xffffff), .03); // la pelusa brilla del color de la tela, apenas más clara: con más blanco, el pelo y la ropa oscura salen grises
  if (CON_TEXTURA[base]) m.userData.escala = CON_TEXTURA[base].slice(1, 3); else if (tela) m.userData.escala = [TELA_CM, 0];
  if (m.normalMap && (tela || (CON_TEXTURA[base] && CON_TEXTURA[base][0] !== 'madera'))) m.normalScale.set(1.15, 1.15); // tejido con relieve
  if (GRANO[base]) { m.userData.grano = GRANO[base]; const t = texGrano(THREE); if (t) { m.bumpMap = t; m.bumpScale = GRANO[base][1]; } }
  if (base === 'tejido') { const t = texTejido(THREE); if (t) { m.map = t.color; m.normalMap = t.normal; } }
  if (TRASLUCE[base]) { m.transparent = true; m.opacity = TRASLUCE[base]; m.depthWrite = false; }
  if (VIDRIO[base]) { m.userData.vidrio = VIDRIO[base]; m.userData.opac = TRASLUCE[base] || 1; ponerVidrio(THREE, m, vidrioAlto); }
  m.name = String(n); m.userData.compartido = true;
  return (c[n] = m);
}

/** Secciones intermedias suaves (Catmull-Rom) entre las secciones [x, y, medio alto, medio ancho] de una funda. */
function suave(sec, pasos) {
  const an = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), L = sec.length, Q = sec[0].map((_, q) => q);
  for (let i = 0; i < L - 1; i++) for (let j = 0; j < pasos + (i === L - 2 ? 1 : 0); j++) an.push(Q.map(q => cr(sec[Math.max(0, i - 1)][q], sec[i][q], sec[i + 1][q], sec[Math.min(L - 1, i + 2)][q], j / pasos)));
  return an;
}
/** Vidrio con transmisión (alto) u opacidad simple. Las piezas no se rehacen: solo cambia el material compartido. */
function ponerVidrio(THREE, m, alto) {
  const v = m.userData.vidrio; if (!v || !m.isMeshPhysicalMaterial) return;
  const base = m.userData.opac || 1;
  if (alto) { m.transmission = 1; m.thickness = v[0]; m.attenuationDistance = v[1]; m.attenuationColor.set(v[2]); m.ior = 1.5; m.opacity = 1; m.transparent = false; m.depthWrite = true; m.specularIntensity = 1; }
  else { m.transmission = 0; m.opacity = base; m.transparent = base < 1; m.depthWrite = base >= 1; }
  m.needsUpdate = true;
}
/** Calidad alta: el vidrio deja pasar la luz con su grosor. Cambia todos los materiales de vidrio ya hechos. */
function calidadVidrio(THREE, alto) { vidrioAlto = !!alto; for (const m of Object.values(cache(THREE).mat)) ponerVidrio(THREE, m, vidrioAlto); }
/** ¿Este material debe reflejar el set de verdad? Metal, espejo, vidrio y pantallas; lo mate se queda con el estudio genérico
 *  (así lo difuso no recibe luz de más y la exposición no cambia). */
const refleja = m => !!m && m.isMeshStandardMaterial && !m.emissiveMap && m.name !== 'emisor' && m.name !== 'difusor' && (m.metalness >= .5 || !!m.userData.vidrio || m.transmission > 0 || (m.roughness <= .16 && m.color.getHSL({}).l < .35));

/** Cuánto refleja la foto del set: entera en espejos y vidrios; menos en el metal satinado, que si no sale quemado en blanco. */
const fuerzaReflejo = m => (m.userData.vidrio || m.roughness <= .06 ? 1 : m.roughness <= .16 ? .5 : .3);

/* ---------- Caja de herramientas: piezas que se van sumando a un grupo ---------- */
class Kit {
  constructor(THREE) { this.T = THREE; this.g = new THREE.Group(); }
  pon(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new this.T.Mesh(geo, mat && mat.isMaterial ? mat : M(this.T, mat)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); if (this.parte) m.userData.parte = this.parte; this.g.add(m); return m;
  }
  /** Caja redondeada centrada en (x, y, z). r = radio del canto. */
  caja(w, h, d, mat, x, y, z, r = .16, giro) {
    const T = this.T, rr = Math.min(w, h, d) * Math.min(r, .49);
    return this.pon(T.RoundedBoxGeometry && rr > .02 ? new T.RoundedBoxGeometry(w, h, d, 2, rr) : new T.BoxGeometry(w, h, d), mat, x, y, z, ...(giro || []));
  }
  /** Cilindro a lo largo de Z, de z0 (frente) a z1 (atrás). */
  cz(rf, ra, z0, z1, mat, x = 0, y = 0, seg = 36, abierto) { const g = new this.T.CylinderGeometry(ra, rf, z1 - z0, seg, 1, !!abierto); g.rotateX(PI / 2); return this.pon(g, mat, x, y, (z0 + z1) / 2); }
  cy(r0, r1, y0, y1, mat, x = 0, z = 0, seg = 28) { return this.pon(new this.T.CylinderGeometry(r1, r0, y1 - y0, seg), mat, x, (y0 + y1) / 2, z); }
  cx(r, x0, x1, mat, y = 0, z = 0, seg = 20) { const g = new this.T.CylinderGeometry(r, r, x1 - x0, seg); g.rotateZ(PI / 2); return this.pon(g, mat, (x0 + x1) / 2, y, z); }
  /** Anillo estriado (de agarre) a lo largo de Z o perilla a lo largo de Y. */
  estria(r, z0, z1, mat = 'goma', n = 44, eje = 'z', x = 0, y = 0) {
    const T = this.T, g = new T.CylinderGeometry(r, r, z1 - z0, n * 2, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.round(Math.atan2(p.getX(i), p.getZ(i)) / (PI / n)), q = Math.hypot(p.getX(i), p.getZ(i)); if (q > r * .5 && a % 2) { p.setX(i, p.getX(i) * .972); p.setZ(i, p.getZ(i) * .972); } }
    const s = g.toNonIndexed(); s.computeVertexNormals(); if (eje === 'z') s.rotateX(PI / 2);
    return eje === 'z' ? this.pon(s, mat, x, y, (z0 + z1) / 2) : this.pon(s, mat, x, (z0 + z1) / 2, y);
  }
  disco(r, mat, x, y, z, seg = 36, atras) { return this.pon(new this.T.CircleGeometry(r, seg), mat, x, y, z, 0, atras ? 0 : PI, 0); }
  plano(w, h, mat, x, y, z, atras) { return this.pon(new this.T.PlaneGeometry(w, h), mat, x, y, z, 0, atras ? 0 : PI, 0); }
  aro(r, t, mat, x, y, z, seg = 40) { return this.pon(new this.T.TorusGeometry(r, t, 8, seg), mat, x, y, z); }
  barra(a, b, r, mat, seg = 10) {
    const T = this.T, A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), m = this.pon(new T.CylinderGeometry(r, r, l, seg), mat);
    m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return m;
  }
  esfera(r, mat, x, y, z, sx = 1, sy = 1, sz = 1, seg = 24) { const m = this.pon(new this.T.SphereGeometry(r, seg, Math.round(seg * .7)), mat, x, y, z); m.scale.set(sx, sy, sz); return m; }
  /** Torno: perfil [[radio, z]…] girado alrededor de Z. */
  torno(perfil, mat, x = 0, y = 0, z = 0, seg = 44) { const g = new this.T.LatheGeometry(perfil.map(([r, q]) => new this.T.Vector2(r, q)), seg); g.rotateX(PI / 2); return this.pon(g, mat, x, y, z); }
  /** Torno vertical: perfil [[radio, y]…]. */
  /** Torno con tejido a su tamaño: da la vuelta completa en un número entero de muestras de «cm» (sin corte); «tapa» = tejido recto visto desde arriba. */
  tejidoY(perfil, mat, cm, tapa) {
    const m = this.tornoY(perfil, mat, 0, 0, 48), g = m.geometry, p = g.attributes.position, u = g.attributes.uv, n = perfil.length, v = Math.max(1, Math.round(2 * PI * Math.max(...perfil.map(q => q[0])) / cm)), largo = [0];
    for (let i = 1; i < n; i++) largo.push(largo[i - 1] + Math.hypot(perfil[i][0] - perfil[i - 1][0], perfil[i][1] - perfil[i - 1][1]));
    for (let i = 0; i < u.count; i++) tapa ? u.setXY(i, p.getX(i) / cm, p.getZ(i) / cm) : u.setXY(i, u.getX(i) * v, largo[i % n] / cm); return m;
  }
  tornoY(perfil, mat, x = 0, z = 0, seg = 36) { return this.pon(new this.T.LatheGeometry(perfil.map(([r, q]) => new this.T.Vector2(r, q)), seg), mat, x, 0, z); }
  /** Asa en U: entre (x0) y (x1), alto h, sobre la altura y. */
  asa(x0, x1, y, h, z, r, mat) { this.barra([x0, y, z], [x0, y + h, z], r, mat); this.barra([x1, y, z], [x1, y + h, z], r, mat); this.cx(r * 1.15, x0 - r, x1 + r, mat, y + h, z); }
  /** Rejillas de ventilación en un costado (x fijo) o atrás (z fijo). */
  rejillas(n, largo, alto, x, y, z, eje) { for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * alto / n; this.caja(eje === 'x' ? .12 : largo, alto / n * .45, eje === 'x' ? largo : .12, 'oscuro', x, y + q, z, 0); } }
  /** Cuerpo suave a lo largo de X: secciones [x, y del centro, medio alto, medio ancho]; e = qué tan cuadrada es. */
  funda(sec, mat, e = 2.4, n = 30, pasos = 5, plana) { // plana: puntas con su propia cara, sin sombra hundida
    const an = suave(sec, pasos), pos = [], idx = [], N = an.length; for (const [x, y, hy, hz] of an) for (let j = 0; j < n; j++) { const a = j / n * 2 * PI, c = Math.cos(a), q = Math.sin(a), l = Math.pow(Math.abs(c) ** e + Math.abs(q) ** e, -1 / e); pos.push(x, y + q * l * Math.max(.01, hy), c * l * Math.max(.01, hz)); }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
    let p0 = 0, p1 = (N - 1) * n; if (plana) { p0 = pos.length / 3; pos.push(...pos.slice(0, n * 3)); p1 = p0 + n; pos.push(...pos.slice((N - 1) * n * 3, N * n * 3)); }
    const c0 = pos.length / 3; pos.push(an[0][0], an[0][1], 0, an[N - 1][0], an[N - 1][1], 0); for (let j = 0; j < n; j++) idx.push(c0, p0 + j, p0 + (j + 1) % n, c0 + 1, p1 + (j + 1) % n, p1 + j);
    const g = new this.T.BufferGeometry(); g.setAttribute('position', new this.T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return this.pon(g, mat);
  }
  /** Cinta o correa: perfil [[z, y]…] con grosor, extendida «ancho» en X. */
  cinta(perfil, grosor, ancho, mat, x = 0) {
    const T = this.T, c = new T.CatmullRomCurve3(perfil.map(([z, y]) => new T.Vector3(z, y, 0))), n = 28, a = [], b = []; for (let i = 0; i <= n; i++) { const q = c.getPoint(i / n), t = c.getTangent(i / n); a.push([q.x - t.y * grosor / 2, q.y + t.x * grosor / 2]); b.unshift([q.x + t.y * grosor / 2, q.y - t.x * grosor / 2]); }
    const s = new T.Shape(a.concat(b).map(v => new T.Vector2(...v))), f = Math.min(grosor, ancho) * .22, g = new T.ExtrudeGeometry(s, { depth: ancho - 2 * f, bevelEnabled: true, bevelSize: f * .8, bevelThickness: f, bevelSegments: 2 }); g.translate(0, 0, -(ancho - 2 * f) / 2); g.rotateY(-PI / 2); return this.pon(g, mat, x, 0, 0);
  }
  /**
   * Cáscara suave de una pieza a lo largo de Y o Z: secciones [t, cA, cB, hA, hB] (posición en el eje, centro y medio ancho del
   * corte; en Y el corte es x·z, en Z es x·y), suavizadas entre sí. Corte de superelipse «e» (2 = óvalo, 4 = rectángulo de
   * esquinas redondas). o.cantos = [r inicio, r fin]: canto redondo en cada punta (0 = corte plano). Devuelve la malla, con
   * userData.secciones para ubicar detalles sobre su superficie.
   */
  cascaron(sec, mat, eje = 'y', e = 3.4, o = {}) {
    const n = o.n || 44, [r0, r1] = o.cantos || [0, 0], pos = [], idx = [];
    let an = suave(sec, o.pasos || 6);
    const punta = (s, sg, r) => { const out = []; for (let i = 1; i <= 6; i++) { const a = i / 6 * PI / 2, q = r * (1 - Math.cos(a)); out.push([s[0] + sg * r * Math.sin(a), s[1], s[2], Math.max(.02, s[3] - q), Math.max(.02, s[4] - q)]); } return out; };
    if (r0) an = punta(an[0], -1, r0).reverse().concat(an); if (r1) an = an.concat(punta(an[an.length - 1], 1, r1));
    const N = an.length;
    for (const [t, cA, cB, hA, hB] of an) for (let j = 0; j < n; j++) {
      const a = j / n * 2 * PI, c = Math.cos(a), q = Math.sin(a), l = Math.pow(Math.abs(c) ** e + Math.abs(q) ** e, -1 / e);
      if (eje === 'y') pos.push(cA + c * l * hA, t, cB + q * l * hB); else pos.push(cA + q * l * hA, cB + c * l * hB, t);
    }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
    const p0 = pos.length / 3; pos.push(...pos.slice(0, n * 3)); const p1 = pos.length / 3; pos.push(...pos.slice((N - 1) * n * 3, N * n * 3));
    const c0 = pos.length / 3, f = an[0], l = an[N - 1];
    if (eje === 'y') pos.push(f[1], f[0], f[2], l[1], l[0], l[2]); else pos.push(f[1], f[2], f[0], l[1], l[2], l[0]);
    for (let j = 0; j < n; j++) idx.push(c0, p0 + j, p0 + (j + 1) % n, c0 + 1, p1 + (j + 1) % n, p1 + j);
    const g = new this.T.BufferGeometry(); g.setAttribute('position', new this.T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = this.pon(g, mat); m.userData.secciones = an; return m;
  }
  /** Cojín de caja (asiento, respaldo, colchón) a lo largo de X: w × h × d, panzón al centro, cantos redondos y ribete
   *  en las dos orillas. o = { panza (fracción del alto), e (qué tan cuadrado), ribete (material o false), giro, semilla }. */
  cojin(w, h, d, mat, x, y, z, o = {}) {
    const t = new Kit(this.T), a = w / 2, hy = h / 2, hz = d / 2, p = o.panza == null ? .12 : o.panza, e = o.e || 3.4, s = o.semilla || 0, j = q => 1 + Math.sin(s * 12.9898 + q * 78.233) * .02, r = Math.min(3, w * .05);
    const sec = [[-a, 0, hy * .66, hz * .9], [-a + r, 0, hy * .95, hz * .985], [-a + w * .18, 0, hy * (1 + p * .55) * j(1), hz], [0, -hy * p * .12, hy * (1 + p) * j(2), hz * 1.01], [a - w * .18, 0, hy * (1 + p * .55) * j(3), hz], [a - r, 0, hy * .95, hz * .985], [a, 0, hy * .66, hz * .9]];
    t.funda(sec, mat, e, 30, 4);
    if (o.ribete !== false) { const c = Math.pow(2, -1 / e), an = suave(sec, 4), R = Math.min(.75, h * .045); for (const sy of [-1, 1]) { const pts = []; for (const [q, yy, ay, az] of an) pts.push(new this.T.Vector3(q, yy + sy * c * ay, c * az)); for (const [q, yy, ay, az] of an.slice().reverse()) pts.push(new this.T.Vector3(q, yy + sy * c * ay, -c * az)); t.pon(new this.T.TubeGeometry(new this.T.CatmullRomCurve3(pts, true), 72, R, 5, true), o.ribete || mat); } }
    t.g.position.set(x, y, z); if (o.giro) t.g.rotation.set(...o.giro); this.g.add(t.g); return t.g;
  }
  /** Cojín decorativo o almohada: centro inflado, orillas delgadas cosidas y esquinas en punta. w × h en XY, grueso t en Z. */
  almohada(w, h, t, mat, x, y, z, giro, n = 16) {
    const pos = [], idx = [], a = w / 2, b = h / 2, f = (u, v) => Math.pow(Math.max(0, (1 - Math.pow(Math.abs(u), 2.4)) * (1 - Math.pow(Math.abs(v), 2.4))), .42), M = n + 1;
    for (const lado of [1, -1]) { const o = pos.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, g = f(u, v); pos.push(u * a * (1 - .08 * (1 - v * v)), v * b * (1 - .08 * (1 - u * u)), lado * t / 2 * g * (1 + .05 * Math.sin(u * 3.1 + v * 2.3))); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = o + j * M + i; if (lado > 0) idx.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); else idx.push(q, q + M, q + 1, q + 1, q + M, q + M + 1); } }
    const g = new this.T.BufferGeometry(); g.setAttribute('position', new this.T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return this.pon(g, mat, x, y, z, ...(giro || []));
  }
  /** Como funda(), pero a lo largo de Z: secciones [z, y, medio alto, medio ancho]. */
  fundaZ(sec, mat, e, n, pasos, plana) { const m = this.funda(sec, mat, e, n, pasos, plana); m.rotation.y = -PI / 2; return m; }
  /** Perilla de ajuste con su cuello, hacia +X (o el ángulo dado alrededor de Y). */
  perilla(x, y, z, R = 1.5, a = 0, mat = 'negro') { const g = new Kit(this.T); g.cx(R * .45, 0, R * 1.1, 'acero', 0, 0, 12); const m = g.estria(R, -R * .45, R * .45, mat, 9); m.rotation.y = PI / 2; m.position.set(R * 1.5, 0, 0); g.disco(R * .5, 'gris', 0, 0, 0).rotation.set(0, PI / 2, 0); g.g.children[2].position.set(R * 1.97, 0, 0); g.g.position.set(x, y, z); g.g.rotation.y = a; this.g.add(g.g); }
  /** Pantalla encendida: cifra grande en segmentos y barras, sobre un fondo claro. Mira a +Z (o −Z con «frente»). */
  lcd(w, h, x, y, z, txt = '1.0', frente) {
    const g = new Kit(this.T), t = h * .035; g.plano(w, h, 'lcd', 0, 0, 0, true); const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' }, H = Math.min(h * .42, w * .62 / (txt.length * .68)), W2 = H * .48; let q = -w * .43;
    for (const c of txt) { if (c === '.') { g.plano(t * 1.6, t * 1.6, 'lcdT', q, -h * .02 - H / 2 + h * .1, .02, true); q += t * 3; continue; } if (c === '/') { const m = g.plano(t * 1.2, H, 'lcdT', q + W2 * .3, h * .1, .02, true); m.rotation.z = -.4; q += W2 * .95; continue; }
      const P = { a: [W2 / 2, H, W2, t], g: [W2 / 2, H / 2, W2, t], d: [W2 / 2, 0, W2, t], f: [0, H * .75, t, H / 2], b: [W2, H * .75, t, H / 2], e: [0, H * .25, t, H / 2], c: [W2, H * .25, t, H / 2] }; for (const k of SEG[c] || '') { const [px, py, a, b] = P[k]; g.plano(a, b, 'lcdT', q + px, py - H / 2 + h * .1, .02, true); } q += W2 * 1.4; }
    for (let i = 0; i < 7; i++) g.plano(w * .07, h * (i < 5 ? .09 : .035), 'lcdT', -w * .36 + i * w * .1, -h * .34, .02, true); for (let i = 0; i < 3; i++) g.plano(w * .13, h * .05, 'lcdT', w * .3, h * (.34 - i * .16), .02, true);
    g.g.position.set(x, y, z); if (frente) g.g.rotation.y = PI; this.g.add(g.g);
  }
  sub(grupo, x = 0, y = 0, z = 0) { grupo.position.set(x, y, z); this.g.add(grupo); return grupo; }
}

/** Coordenadas de textura en cm reales (1 = una muestra de «cm»). Cada pieza se proyecta desde el eje que más mira cada cara,
 *  en sus propios ejes, así la veta corre a lo largo de una tabla o de una pata inclinada. «veta»: la textura corre a lo largo
 *  de la pieza (la madera de texturas/ tiene la veta en horizontal). Cada pieza se corre un poco: dos tablas no se ven iguales. */
function uvReal(THREE, g, o, cm, veta, n) {
  const s = new THREE.Vector3(); o.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), s);
  const S = [Math.abs(s.x), Math.abs(s.y), Math.abs(s.z)], p = g.attributes.position.array, q = g.attributes.normal ? g.attributes.normal.array : null, N = p.length / 3, uv = new Float32Array(N * 2);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) { const v = p[i * 3 + c] * S[c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
  const ext = [0, 1, 2].map(c => hi[c] - lo[c]), largo = ext.indexOf(Math.max(...ext)), e = 1 / cm, du = (n * .618034) % 1, dv = (n * .381966 + .17) % 1;
  for (let t = 0; t + 2 < N; t += 3) {
    let c = 2; if (q) { const a = [0, 1, 2].map(k => Math.abs(q[t * 3 + k] + q[t * 3 + 3 + k] + q[t * 3 + 6 + k])); c = a.indexOf(Math.max(...a)); }
    const [a, b] = c === 0 ? [2, 1] : c === 1 ? [0, 2] : [0, 1], sigue = veta && largo !== c ? largo : ext[a] >= ext[b] ? a : b, cruza = sigue === a ? b : a;
    for (let v = t; v < t + 3; v++) { uv[v * 2] = p[v * 3 + sigue] * S[sigue] * e + du; uv[v * 2 + 1] = p[v * 3 + cruza] * S[cruza] * e + dv; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
/** Funde todas las piezas de un grupo en una malla por material (menos llamadas de dibujo). */
function fundir(THREE, grupo) {
  grupo.updateMatrixWorld(true);
  const por = new Map(), out = new THREE.Group();
  grupo.traverse(o => {
    if (!o.isMesh) return;
    if (o.userData.suelta) { const s = new THREE.Mesh(o.geometry, o.material); o.matrixWorld.decompose(s.position, s.quaternion, s.scale); Object.assign(s.userData, o.userData); s.geometry.userData.compartido = true; out.add(s); return; }
    const c = o.material.uuid + '|' + (o.userData.parte || ''), l = por.get(c) || []; l.push(o); por.set(c, l);
  });
  for (const piezas of por.values()) {
    const mat = piezas[0].material, parte = piezas[0].userData.parte;
    const esc = mat.userData.escala, gs = piezas.map((o, i) => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); if (esc) uvReal(THREE, g, o, esc[0], esc[1], i); g.applyMatrix4(o.matrixWorld); return g; });
    const n = gs.reduce((s, g) => s + g.attributes.position.count, 0), geo = new THREE.BufferGeometry();
    for (const [k, t] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * t); let i = 0; for (const g of gs) { const b = g.attributes[k]; if (b) a.set(b.array, i); i += g.attributes.position.count * t; } geo.setAttribute(k, new THREE.BufferAttribute(a, t)); }
    if (mat.userData.grano) { // textura pegada por la posición, vista desde el eje que más mira cada cara
      const p = geo.attributes.position.array, q = geo.attributes.normal.array, u = geo.attributes.uv.array, e = 1 / mat.userData.grano[0]; for (let t = 0; t < n; t += 3) { const s = [0, 1, 2].map(c => Math.abs(q[t * 3 + c] + q[t * 3 + 3 + c] + q[t * 3 + 6 + c])), c = s.indexOf(Math.max(...s)), [a, b] = c === 0 ? [2, 1] : c === 1 ? [0, 2] : [0, 1]; for (let v = t; v < t + 3; v++) { u[v * 2] = p[v * 3 + a] * e; u[v * 2 + 1] = p[v * 3 + b] * e; } }
    }
    geo.userData.compartido = true; const m = new THREE.Mesh(geo, mat); if (parte) m.userData.parte = parte; out.add(m);
  }
  Object.assign(out.userData, grupo.userData);
  return out;
}
/** Arma una vez por clave y entrega copias que comparten geometría. «color» pinta lo que emite luz. */
function modelo(THREE, clave, armar, color) {
  const c = cache(THREE).modelo;
  if (!c[clave]) { const k = new Kit(THREE), extra = armar(k) || {}; const g = fundir(THREE, k.g); Object.assign(g.userData, extra); c[clave] = g; }
  const base = c[clave], g = new THREE.Group(), luz = {}, art = base.userData.articula;
  Object.assign(g.userData, base.userData);
  // Esqueleto de la cabeza (flash de zapata): giro (eje vertical del cuello) → inclinación (bisagra) → cabeza. Con los dos en 0
  // la cabeza queda donde se armó; la luz y el haz se cuelgan de «cabeza» y salen hacia donde apunte.
  let cab = null, cue = null;
  if (art) {
    const giro = new THREE.Group(), incl = new THREE.Group(); cab = new THREE.Group();
    giro.position.set(0, 0, art.zg); incl.position.set(0, art.yH, art.zH - art.zg); cab.position.set(0, -art.yH, -art.zH);
    cue = new THREE.Group(); cue.position.set(0, 0, -art.zg);
    giro.add(cue, incl); incl.add(cab); g.add(giro); Object.assign(g.userData, { giro, incl, cabeza: cab });
  }
  for (const m of base.children) {
    let mat = m.material;
    if (mat.name === 'emisor' || mat.name === 'difusor') { if (!luz[mat.name]) { const x = mat.clone(); x.userData = {}; x.name = mat.name; if (color) { x.emissive.set(color); x.color.set(color).lerp(new THREE.Color(0xffffff), .6); } luz[mat.name] = x; } mat = luz[mat.name]; }
    const n = new THREE.Mesh(m.geometry, mat); n.position.copy(m.position); n.quaternion.copy(m.quaternion); n.scale.copy(m.scale); Object.assign(n.userData, m.userData); (cab && m.userData.parte === 'cabeza' ? cab : cue && m.userData.parte === 'cuello' ? cue : g).add(n);
  }
  return g;
}
/** Suelta un modelo guardado (poses propias que ya no se usan). */
function olvidar(THREE, clave) { const c = cache(THREE).modelo, g = c[clave]; if (!g) return; delete c[clave]; g.children.forEach(m => m.geometry.dispose()); }
const formas = () => raiz.LightingDiagramFormas || { camaras: {}, lentes: {}, luces: {}, modificadores: {} };

/* ================= Luces ================= */
// El punto de giro queda en el origen; userData.frente = z de la montura, userData.abajo = cuánto baja hasta el pie.
const reflectorBase = (k, r0, r1, l, z, fuera = 'negro') => {
  const p = []; for (let i = 0; i <= 10; i++) { const t = i / 10; p.push([r0 + (r1 - r0) * Math.pow(t, .7), z - l * t]); }
  k.torno(p.map(([r, q]) => [r, q]), 'plateado2'); k.torno(p.map(([r, q]) => [r + .18, q]), fuera + '2'); k.aro(r1 + .05, .22, fuera, 0, 0, z - l);
};
function montura(k, r, z) { k.cz(r, r, z - .3, z + 1.2, 'plata'); k.cz(r * .86, r * .86, z - .34, z, 'oscuro'); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + .5; k.caja(1.6, .7, .5, 'acero', Math.cos(a) * r * .98, Math.sin(a) * r * .98, z - .2, .1, [0, 0, a + PI / 2]); } }
function espalda(k, w, h, z, acento, dial = true) {
  const s = Math.min(w, h); k.caja(w * .84, h * .8, .4, 'mate', 0, 0, z, .12); k.caja(w * .66, h * .35, .14, 'oscuro', 0, h * .17, z + .2, .1); k.lcd(w * .58, h * .28, 0, h * .17, z + .29, dial ? '1/16' : '5600');
  if (dial) { k.estria(s * .13, z + .1, z + 1.1, 'goma', 18, 'z', w * .2, -h * .16); if (acento) k.aro(s * .15, .12, acento, w * .2, -h * .16, z + .25, 24); }
  for (const [x, y] of [[-.27, -.08], [-.1, -.08], [-.27, -.24], [-.1, -.24]]) k.caja(w * .11, h * .07, .2, 'gris', w * x, h * y, z + .25, .2);
}
function rotula(k, h, z = 0) { // Soporte inclinable con palanca, donde entra el pie
  k.caja(3, 4, 3.6, 'negro', 0, -h / 2 - 1.4, z, .2); k.cx(1.5, -2.1, 2.1, 'mate', -h / 2 - 3, z); k.cy(1.5, 1.5, -h / 2 - 8, -h / 2 - 2.6, 'negro', 0, z, 18);
  k.cx(1.15, 2.1, 3.1, 'acero', -h / 2 - 3, z); k.barra([3, -h / 2 - 3, z], [4.6, -h / 2 - 3.4, z + 4.6], .55, 'negro'); k.esfera(.75, 'goma', 4.6, -h / 2 - 3.4, z + 4.6, 1, 1, 1, 12); k.cx(1.05, -2.5, -2.1, 'acero', -h / 2 - 3, z); k.perilla(1.4, -h / 2 - 6.2, z, 1.25); k.cz(.9, .9, z - 2.2, z + 2.2, 'acero', 0, -h / 2 - .9, 16); k.cz(.5, .5, z - 2.25, z + 2.25, 'oscuro', 0, -h / 2 - .9, 12); // hueco para el paraguas
  return h / 2 + 7;
}
function horquilla(k, w, h, z, r = .9) { // Yugo en U de los COB y paneles
  const x = w / 2 + 1.3, y = -h / 2 - 3.2; for (const a of [-1, 1]) { k.caja(r, Math.abs(y) + 1, 2.6, 'negro', a * x, y / 2 + .4, z, .3); k.cx(1.7, a > 0 ? x - .3 : -x - 1.5, a > 0 ? x + 1.5 : -x + .3, 'goma', 0, z); }
  k.caja(x * 2 + r, r * 1.1, 2.6, 'negro', 0, y, z, .3); k.cy(1.5, 1.5, y - 5.5, y, 'negro', 0, z, 18); k.perilla(1.4, y - 3.8, z, 1.25);
  return -y + 4.5;
}
const LUCES = {
  /* Flash de zapata (speedlight), con esqueleto: cuerpo de pilas fijo sobre su zapata, cuello que gira y cabeza que inclina
   * sobre una bisagra (articula: dónde quedan los ejes; ver modelo()). Las piezas grandes son cáscaras de una pieza con
   * cantos redondos, no cajas pegadas. Medidas de equipo/formas.js: w = ancho de la cabeza, h = alto total, l = fondo de la
   * cabeza. La cabeza queda centrada en el origen y mira a −Z. */
  flash(k, f, mod) {
    const { w, h, l } = f, red = f.cabeza === 'redonda', cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const Wh = w, Hh = red ? w : cl(w * .7, 3.4, 5.6), D = l;                                   // cabeza
    const bw = f.base || w * (red ? .84 : .9), Db = cl(l * (red ? .5 : .56), 3.4, 6.2);           // cuerpo
    const cuello = Math.max(1.1, h * .065), pie = 1.7, Hb = Math.max(4, h - Hh - cuello - pie);
    const zF = -D / 2, zt = D / 2 - .3, zc = zt - Db / 2;                                        // frente de la cabeza, espalda y centro del cuerpo
    const yS = -Hh / 2 - cuello, yz = yS - Hb;                                                    // hombro y fondo del cuerpo
    const nx = red ? Math.min(bw * .34, Wh * .28) : bw * .4, nz = Math.min(Db * .34, 1.5), rk = Math.min(1.15, nz * .95);
    const yH = red ? -Math.sqrt(Wh * Wh / 4 - nx * nx) + rk * .45 : -Hh / 2 + rk * .55, zH = zc;    // bisagra de la cabeza
    const fr = (an, t) => { let i = 0; while (i < an.length - 2 && an[i + 1][0] < t) i++; const a = an[i], b = an[i + 1], q = cl((t - a[0]) / ((b[0] - a[0]) || 1), 0, 1); return a.map((v, j) => v + (b[j] - v) * q); };
    // ----- Cabeza (se inclina) -----
    k.parte = 'cabeza';
    if (red) {
      const R = Wh / 2;
      k.torno([[R * .9, zF], [R * .98, zF + .15], [R, zF + .45], [R, D / 2 - R * .5], [R * .93, D / 2 - R * .18], [R * .72, D / 2 - .02], [0, D / 2]], 'negro', 0, 0, 0, 56);
      k.torno([[R * .99, zF - .06], [R * 1.035, zF + .05], [R * 1.035, zF + .85], [R * .99, zF + 1]], f.banda || 'mate', 0, 0, 0, 56);
      k.estria(R * 1.012, zF + D * .22, zF + D * .4, 'goma', 56);
      k.torno([[R * .9, zF - .03], [R * .84, zF + .2]], 'oscuro', 0, 0, 0, 56); k.disco(R * .84, 'oscuro', 0, 0, zF + .2, 56);
      k.torno([[0, zF + .04], [R * .5, zF + .07], [R * .82, zF + .14]], 'emisor', 0, 0, 0, 56);        // lente de Fresnel algo abombada
      for (let i = 1; i < 5; i++) k.aro(R * .82 * i / 5, .03, 'grisClaro', 0, 0, zF + .1 - i * .012, 48);
      k.torno([[R * .78, D / 2 - .03], [R * .55, D / 2 + .12], [0, D / 2 + .14]], 'mate', 0, 0, 0, 40);  // tapa trasera
      if (f.extra) k.cz(R * .18, R * .18, D / 2 + .1, D / 2 + .32, 'gris', 0, R * .35, 20);           // V1 Pro: botón de la lámpara de modelado
    } else {
      const c = Math.min(.45, Hh * .1), rb = Math.min(1.3, Hh * .28);
      const s = [[zF + c, 0, 0, Wh / 2, Hh / 2], [0, 0, 0, Wh / 2 * .995, Hh / 2], [D / 2 - rb, 0, 0, Wh / 2 * .97, Hh / 2 * .975]];
      const cab = k.cascaron(s, 'negro', 'z', 4.4, { cantos: [c, rb], n: 56 }), an = cab.userData.secciones;
      const [, , , ax, ay] = fr(an, zF + 1.1); k.cascaron([[zF + 1.03, 0, 0, ax + .012, ay + .012], [zF + 1.12, 0, 0, ax + .012, ay + .012]], 'oscuro', 'z', 4.4, { n: 56, pasos: 1 }); // junta del frente
      if (f.banda) k.cascaron([[zF + c * .6, 0, 0, Wh / 2 + .02, Hh / 2 + .02], [zF + 1, 0, 0, Wh / 2 + .02, Hh / 2 + .02]], f.banda, 'z', 4.4, { cantos: [c * .6, 0], n: 56, pasos: 1 });
      const fw = Wh - 2 * c - .5, fh = Hh - 2 * c - .45;
      k.caja(fw + .2, fh + .2, .2, 'oscuro', 0, 0, zF + .06, .18);                                   // marco de la ventana
      k.caja(fw, fh, .12, 'emisor', 0, 0, zF - .02, .12);
      for (let i = 1; i < 10; i++) k.caja(fw * .97, .025, .025, 'grisClaro', 0, (i / 10 - .5) * fh, zF - .09, 0); // Fresnel
      k.caja(Wh * .64, .05, D * .2, 'oscuro', 0, Hh / 2 - .005, zF + D * .2, 0);                     // ranura de la tarjeta de rebote
      k.caja(Wh * .56, .07, .1, 'blanco', 0, Hh / 2 + .01, zF + D * .1 + .05, .3);
      for (const a of [-1, 1]) for (let i = 0; i < 5; i++) { const t = (i / 4) * PI / 2; k.caja(.03, .04, .34, 'grisClaro', a * (Wh / 2 - .004), yH + Math.sin(t) * 1.25, zH + Math.cos(t) * 1.25, 0, [-t, 0, 0]); } // escala de inclinación
    }
    // ----- Cuello (gira) con su nudillo de bisagra -----
    k.parte = 'cuello';
    k.cascaron([[yS - .7, 0, zH, nx, nz], [yS + .15, 0, zH, nx * 1.02, nz * 1.02], [yH - rk * .2, 0, zH, nx * .97, nz * .97], [yH, 0, zH, nx * .96, rk * .96]], 'negro', 'y', 2.9, { n: 40 });
    k.cx(rk, -nx * .98, nx * .98, 'negro', yH, zH, 32);                                            // nudillo de la bisagra
    for (const a of [-1, 1]) { k.cx(rk * .72, a * nx * .98, a * (nx * .98 + .06), 'mate', yH, zH, 28); k.cx(rk * .3, a * (nx * .98 + .06), a * (nx * .98 + .1), 'gris', yH, zH, 16); }
    k.cascaron([[yS + .02, 0, zH, nx * 1.05, nz * 1.05], [yS + .14, 0, zH, nx * 1.05, nz * 1.05]], 'mate', 'y', 2.9, { n: 40, pasos: 1 }); // aro del giro
    k.caja(.3, .5, .9, 'gris', nx * 1.03, yS + .55, zH + nz * .2, .45);                              // botón para soltar el giro
    // ----- Cuerpo de las pilas (fijo) -----
    k.parte = null;
    const r1 = Math.min(.95, Db * .22), sb = [[yz, 0, zt - Db * .44, bw * .44, Db * .44], [yz + Hb * .35, 0, zt - Db * .5, bw * .5, Db * .5], [yS - Hb * .15 - r1, 0, zt - Db * .5, bw * .5, Db * .5], [yS - r1, 0, zt - Db * .49, bw * .49, Db * .49]];
    const cue = k.cascaron(sb, 'negro', 'y', 3.4, { cantos: [.45, r1], n: 56 }), sc = cue.userData.secciones;
    const frente = y => { const [, , cB, , hB] = fr(sc, y); return cB - hB; }, lado = y => { const [, , , hA] = fr(sc, y); return hA; };
    const yAF = yS - r1 - Math.min(1.6, Hb * .17), hAF = Math.min(1.8, Hb * .2);
    k.caja(bw * .72, hAF, .5, 'g#3d0d10', 0, yAF, frente(yAF) + .2, .4);                            // ventana roja de enfoque / sensor
    if (f.led) { const y = yAF - hAF / 2 - .9; k.caja(bw * .5, Math.min(1.1, Hb * .12), .4, 'oscuro', 0, y, frente(y) + .17, .4); k.plano(bw * .42, Math.min(.85, Hb * .09), 'emisor', 0, y, frente(y) - .04); }
    { const y = yz + Hb * .28; k.caja(bw * .26, .1, .3, 'rotulo', 0, y, frente(y) + .135, .4); } // letrero
    // Tapa de las pilas (+X): una junta marca la puerta, con su seguro y su estría.
    { const y0 = yz + Hb * .1, y1 = yS - r1 - Hb * .14, x = lado((y0 + y1) / 2), z0 = zt - Db * .82, z1 = zt - Db * .14;
      k.caja(.06, y1 - y0, .05, 'oscuro', x - .015, (y0 + y1) / 2, z0, 0); k.caja(.06, y1 - y0, .05, 'oscuro', x - .015, (y0 + y1) / 2, z1, 0);
      k.caja(.06, .05, z1 - z0, 'oscuro', lado(y1) - .015, y1, (z0 + z1) / 2, 0); k.caja(.06, .05, z1 - z0, 'oscuro', lado(y0) - .015, y0, (z0 + z1) / 2, 0);
      for (let i = 0; i < 5; i++) k.caja(.1, (y1 - y0) * .22, .05, 'oscuro', x, y1 - (y1 - y0) * .2, z0 + (z1 - z0) * (.32 + i * .09), .4); }
    for (const q of [.62, .4]) { const y = yz + Hb * q; k.caja(.28, Math.min(1.1, Hb * .1), Db * .32, 'goma', -lado(y) + .1, y, zc - Db * .05, .45); } // tapas de goma (sincro y pilas externas)
    // ----- Panel trasero -----
    const tact = !!f.tactil, Hp = Hb - r1 * .6, yP = yz + Hp / 2 + .1, hL = Hp * (tact ? .48 : .29), yL = yz + Hp - hL / 2 - Math.min(.8, Hp * .07);
    k.caja(bw * .86, Hp * .94, .3, 'mate', 0, yP, zt - .1, .3);
    k.caja(bw * .76, hL + .42, .3, 'oscuro', 0, yL, zt - .05, .3); k.lcd(bw * .68, hL, 0, yL, zt + .11, '1/16');
    const yBot = yL - hL / 2 - Math.min(.75, Hp * .07);
    for (let i = 0; i < 4; i++) k.caja(bw * .15, .3, .36, 'gris', (i - 1.5) * bw * .2, yBot, zt - .03, .5);
    if (!tact) {
      const yD = yBot - Math.min(2, Hp * .19) - .15, rD = Math.min(bw * .19, Hp * .13);
      if (f.perillas) for (const a of [-1, 1]) { k.estria(rD * .85, zt - .1, zt + .42, 'mate', 22, 'z', a * bw * .22, yD); k.cz(rD * .35, rD * .35, zt + .4, zt + .48, 'gris', a * bw * .22, yD, 18); }
      else { k.estria(rD, zt - .1, zt + .38, 'goma', 26, 'z', 0, yD); k.cz(rD * .42, rD * .42, zt + .36, zt + .46, 'gris', 0, yD, 20); if (f.perilla) k.aro(rD * 1.08, .06, 'grisClaro', 0, yD, zt + .08, 28); }
      for (const a of [-1, 1]) k.caja(bw * .13, .28, .34, 'gris', a * bw * .31, yD + rD * .55, zt - .04, .5);
      k.caja(bw * .2, .32, .36, 'grisClaro', -bw * .26, yz + Math.min(.85, Hp * .08), zt - .03, .5);    // encendido
    }
    k.cz(.2, .2, zt - .05, zt + .14, 'g#c0262d', bw * .3, yz + Math.min(.85, Hp * .08), 16);          // luz de «listo»
    // ----- Pie de zapata con rueda de seguro -----
    k.cascaron([[yz + .2, 0, zc, bw * .3, Db * .3], [yz - .55, 0, zc, bw * .27, Db * .28]], 'negro', 'y', 3, { cantos: [.12, 0], n: 32 });
    k.estria(1.2, yz - 1.15, yz - .5, 'goma', 26, 'y', 0, zc); k.cy(.75, .75, yz - 1.45, yz - 1.1, 'negro', 0, zc, 20);
    k.caja(1.85, .22, 1.85, 'plata', 0, yz - 1.55, zc, .06); for (let i = 0; i < 3; i++) k.caja(.18, .05, .18, 'plata', (i - 1) * .4, yz - 1.68, zc, 0);
    return { frente: zF, abajo: -yz + 1.6, r: red ? Wh / 2 : Math.max(Wh, Hh) / 2, zPie: zc, articula: mod ? undefined : { zg: zH, yH, zH } };
  },
  bala(k, f, mod) {
    const r = f.w / 2, l = f.l, z0 = -l * .42, z1 = z0 + l;
    k.torno([[r * .9, z0], [r, z0 + .5], [r, z1 - 1.2], [r * .92, z1], [0, z1]], f.cuerpo || 'negro'); if (f.banda) k.cz(r * 1.008, r * 1.008, z0 + l * .18, z0 + l * .25, f.banda);
    k.estria(r * 1.015, z0 + l * .04, z0 + l * .13, 'goma', 44); k.cz(r * .9, r * .9, z0 - .12, z0 + .4, 'plata'); k.disco(r * .8, 'emisor', 0, 0, z0 - .14); k.aro(r * .5, .08, 'grisClaro', 0, 0, z0 - .16);
    k.caja(r * 1.16, r * .76, .15, 'oscuro', 0, r * .25, z1 + .04, .1); k.lcd(r * 1.04, r * .64, 0, r * .25, z1 + .13, '8.0'); k.estria(r * .3, z1 - .1, z1 + .7, 'mate', 20, 'z', 0, -r * .48); for (const a of [-1, 1]) k.cz(r * .1, r * .1, z1 - .1, z1 + .25, 'gris', a * r * .58, -r * .4, 12);
    if (f.bateria) { k.caja(r * 1.3, r * .5, l * .46, 'mate', 0, r * .98, z1 - l * .3, .25); k.asa(-r * .5, r * .5, r * 1.1, 2, z1 - l * .72, .5, 'goma'); } else if (l > 26) k.asa(-r * .6, r * .6, r * .9, 3, z0 + l * .62, .6, 'goma');
    for (const a of [-1, 1]) k.rejillas(5, l * .22, r * .8, a * r * .99, 0, z1 - l * .22, 'x');
    return { frente: z0, abajo: rotula(k, f.h, 0), r: r * .9 };
  },
  mono(k, f, mod) {
    const { w, h, l } = f, z0 = -l * .42, z1 = z0 + l, c = f.cuerpo || 'negro', rm = Math.min(w, h) * .46;
    k.fundaZ([[z0 + l * .1, 0, h * .44, w * .44], [z0 + l * .16, 0, h * .485, w * .485], [z0 + l * .3, 0, h * .5, w * .5], [z0 + l * .88, 0, h * .5, w * .5], [z0 + l * .97, 0, h * .485, w * .485], [z1, 0, h * .45, w * .45]], c, f.canto ? 4.5 : 8, 44, 3); for (const q of [.24, .9]) k.fundaZ([[z0 + l * q, 0, h * .502, w * .502], [z0 + l * (q + .006), 0, h * .502, w * .502]], 'oscuro', f.canto ? 4.5 : 8, 44, 1); k.cz(rm * 1.06, rm * 1.1, z0, z0 + l * .16, 'mate');
    if (f.acento) { for (const a of [-1, 1]) k.caja(.14, h * .045, l * .5, f.acento, a * w / 2, h * .28, z0 + l * .56, .1); }
    for (const a of [-1, 1]) k.rejillas(6, l * .3, h * .42, a * (w / 2 + .02), -h * .08, z0 + l * .42, 'x');
    espalda(k, w, h, z1 - .1, f.acento);
    if (f.bateria) { k.caja(w * .3, h * .74, l * .46, 'mate', -w * .62, 0, z0 + l * .64, .18); k.caja(w * .06, h * .78, l * .5, 'oscuro', -w * .5, 0, z0 + l * .64, .1); k.caja(.25, h * .1, l * .12, 'naranja', -w * .775, h * .24, z0 + l * .64, .3); for (let i = 0; i < 4; i++) k.caja(.12, .35, .9, i < 3 ? 0x4fc27a : 'gris', -w * .775, -h * .2, z0 + l * (.56 + i * .05), .2); }
    k.asa(-w * .34, w * .34, h / 2 - .2, 2.6, z0 + l * .62, .65, 'goma');
    montura(k, rm, z0); k.cz(rm * .5, rm * .5, z0 - 3.6, z0 - .2, 'vidrioClaro', 0, 0, 28); k.esfera(rm * .5, 'vidrioClaro', 0, 0, z0 - 3.6, 1, 1, .5); k.cz(rm * .2, rm * .24, z0 - 2.6, z0 - .2, 'emisor', 0, 0, 14); k.aro(rm * .72, .32, 'emisor', 0, 0, z0 - .9); for (const a of [.3, 2.4, 4.5]) k.barra([Math.cos(a) * rm * .72, Math.sin(a) * rm * .72, z0 - .9], [Math.cos(a) * rm * .72, Math.sin(a) * rm * .72, z0 + .2], .14, 'cromo', 6); k.cz(.5, .5, z0 + .2, z1 - 1, 'oscuro', 0, -h * .46, 12);
    if (!mod) reflectorBase(k, rm, 9.2, 9.5, z0 - .2);
    return { frente: z0, abajo: rotula(k, h, 0), r: rm };
  },
  ladrillo(k, f, mod) {
    const { w, h, l } = f, z0 = -l * .5; k.caja(w, h, l, 'negro', 0, 0, z0 + l / 2 + 2, .12); k.caja(w * .7, .12, l * .34, 'pantalla', 0, h / 2, z0 + l * .78, 0); k.caja(.14, h * .6, l * .3, 'mate', w / 2, 0, z0 + l * .8, .1);
    for (let i = 0; i < 3; i++) k.caja(w * .16, .25, w * .16, 'gris', w * (i - 1) * .24, h / 2 + .03, z0 + l * .5 + 2, .2); k.estria(h * .24, z0 + l + 1.9, z0 + l + 2.7, 'goma', 18, 'z', w * .2, 0);
    k.caja(w * 1.02, h * 1.04, 2.6, 'mate', 0, 0, z0 + 1, .12); k.plano(w * .86, h * .74, 'emisor', 0, 0, z0 - .33); for (let i = 1; i < 8; i++) k.caja(w * .86, .05, .05, 'grisClaro', 0, (i / 8 - .5) * h * .74, z0 - .34, 0);
    return { frente: z0 - .3, abajo: rotula(k, h, 0), r: w / 2 };
  },
  generador(k, f, mod) {
    const r = f.w / 2, l = f.l, z0 = -l * .42, z1 = z0 + l, c = f.cuerpo || 'negro';
    k.cz(r, r, z0, z1, c); if (f.banda) k.cz(r * 1.01, r * 1.01, z0 + l * .3, z0 + l * .38, f.banda); k.estria(r * 1.02, z0 + l * .1, z0 + l * .22, 'goma', 44); k.asa(-r * .5, r * .5, r * .8, 2.2, z0 + l * .7, .5, 'goma');
    montura(k, r * .9, z0); k.esfera(r * .5, 'translucido', 0, 0, z0 - .2, 1, 1, .7); k.aro(r * .68, .3, 'emisor', 0, 0, z0 - .5); k.caja(r, r * .5, .4, 'mate', 0, 0, z1, .2); k.cz(.8, .8, z1, z1 + 3, 'goma', 0, -r * .4, 14);
    if (!mod) reflectorBase(k, r * .9, 9.2, 9.5, z0 - .2);
    return { frente: z0, abajo: rotula(k, f.h, 0), r: r * .9, pack: f.pack && Object.assign({ c }, f) };
  },
  cob(k, f, mod) {
    const { w, h, l } = f, z0 = -l * .42, z1 = z0 + l, c = f.color || 'negro', rm = Math.min(w, h, 15) * .44, ac = f.acento;
    if (f.cuerpo === 'mano') {
      k.caja(w, h, l, c, 0, 0, z0 + l / 2, .14); k.cz(rm, rm, z0 - .5, z0 + .5, 'mate'); k.torno([[rm * .5, z0 + .1], [rm * .72, z0 - .2], [rm * .88, z0 - .52]].reverse(), 'plateado2'); k.disco(rm * .5, 'emisor', 0, 0, z0 - .42 + .3); k.rejillas(6, l * .55, h * .55, w / 2 + .02, 0, z0 + l * .5, 'x'); k.rejillas(6, l * .55, h * .55, -w / 2 - .02, 0, z0 + l * .5, 'x');
      k.caja(w * .7, h * .3, .12, 'pantalla', 0, h * .18, z1 + .02, 0); for (const a of [-1, 1]) k.estria(Math.min(w, h) * .13, z1, z1 + .7, 'goma', 16, 'z', a * w * .22, -h * .2);
      if (!mod) reflectorBase(k, rm, rm * 1.6, rm * 1.3, z0 - .5); return { frente: z0 - .5, abajo: rotula(k, h, 0), r: rm };
    }
    if (f.cuerpo === 'cilindro') {
      const r = Math.min(w, h) / 2; k.cz(r, r, z0 + 1, z1 - 1, c); for (let i = 0; i < 9; i++) k.cz(r * 1.05, r * 1.05, z0 + l * (.3 + i * .05), z0 + l * (.325 + i * .05), 'mate'); if (ac) k.cz(r * 1.06, r * 1.06, z0 + l * .2, z0 + l * .23, ac);
      k.cz(r * .96, r * .9, z1 - 1.2, z1, 'mate'); for (let i = 1; i < 5; i++) k.aro(r * .18 * i, .1, 'gris', 0, 0, z1 + .02, 28);
      k.caja(r * 1.1, r * .5, .14, 'pantalla', 0, r * .35, z1 + .05, 0); k.estria(r * .2, z1, z1 + .9, 'goma', 16, 'z', 0, -r * .4);
    } else if (f.cuerpo === 'torre') {
      k.caja(w, h * .9, l * .5, c, 0, 0, z0 + l * .3, .08); k.caja(w * .5, h * .84, l * .4, 'mate', 0, 0, z0 + l * .72, 0); for (let i = 0; i < 13; i++) k.caja(w * .94, h * .035, l * .4, 'acero', 0, (i / 12 - .5) * h * .8, z0 + l * .72, 0); k.caja(w, h * .9, l * .08, 'mate', 0, 0, z1 - l * .05, .1);
      for (const a of [-1, 1]) { k.aro(h * .17, .4, 'gris', 0, a * h * .21, z1, 30); for (let i = 0; i < 5; i++) k.caja(h * .3, .35, .2, 'oscuro', 0, a * h * .21, z1, 0, [0, 0, i * PI / 5]); }
      if (ac) k.caja(w * 1.01, h * .02, l * .3, ac, 0, h * .36, z0 + l * .3, 0); k.asa(-w * .36, w * .36, h * .44, 3.4, z0 + l * .4, .8, 'goma');
    } else {
      k.caja(w, h, l * .92, c, 0, 0, z0 + l * .54, .12); for (const a of [-1, 1]) { k.rejillas(8, l * .5, h * .6, a * (w / 2 + .02), 0, z0 + l * .5, 'x'); if (ac) k.caja(.14, h * .05, l * .6, ac, a * w / 2, h * .38, z0 + l * .52, 0); }
      for (let i = 0; i < 7; i++) k.caja(w * .5, .12, l * .02, 'oscuro', 0, h / 2, z0 + l * (.4 + i * .05), 0); espalda(k, w, h, z1 - .1, ac);
    }
    montura(k, rm, z0); k.torno([[rm * .42, z0 + .1], [rm * .85, z0 - .33]].reverse(), 'plateado2'); k.disco(rm * .42, 'emisor', 0, 0, z0 - .36); k.disco(rm * .85, 'oscuro', 0, 0, z0 + .12);
    if (!mod) reflectorBase(k, rm, f.cuerpo === 'torre' ? 11.5 : 9, f.cuerpo === 'torre' ? 14 : 10.5, z0 - .2);
    return { frente: z0, abajo: horquilla(k, w, h, 0), r: rm, control: f.control && { acento: ac } };
  },
  panel(k, f, mod) {
    const { w, h, l: d, tipo } = f, z = -d / 2, b = Math.min(w, h) * .06;
    if (tipo === 'bolsillo') {
      k.caja(w, h, d, 'negro', 0, 0, 0, .35); k.caja(w * .9, h * .86, .3, 'difusor', 0, 0, z + (f.domo ? -.15 : .05), .3); k.caja(w * .4, h * .28, .1, 'pantalla', -w * .18, 0, d / 2 + .02, 0); k.estria(.55, d / 2 - .1, d / 2 + .4, 'goma', 14, 'z', w * .28, h * .18); k.caja(.9, .9, .2, 'gris', w * .28, -h * .2, d / 2 + .05, .2);
      for (const a of [-1, 1]) k.cz(.5, .5, d / 2 - .1, d / 2 + .08, 'plata', a * w * .4, -h * .36, 12);
      if (f.zapata) { k.caja(1.6, 1, 1.6, 'mate', 0, -h / 2 - .4, 0, .2); k.caja(1.9, .25, 1.9, 'plata', 0, -h / 2 - 1, 0, 0); } k.cy(.7, .7, -h / 2 - 4, -h / 2 + .1, 'mate', 0, 0, 14);
      return { frente: z, abajo: h / 2 + 3.5, r: w / 2 };
    }
    if (tipo === 'flexible') {
      k.caja(w, h, d, 'tela', 0, 0, 0, .2); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) k.disco(.42, (i + j) % 2 ? 'emisor' : 'led', (i / 11 - .5) * w * .88, (j / 11 - .5) * h * .88, z - .03, 8);
      k.barra([-w / 2, -h / 2, 1], [w / 2, h / 2, 1], .4, 'acero'); k.barra([-w / 2, h / 2, 1.2], [w / 2, -h / 2, 1.2], .4, 'acero'); k.caja(5, 5, 2.4, 'negro', 0, 0, 2, .2); k.barra([0, -2, 3], [0, -h / 2 - 4, 1.4], .9, 'negro');
      return { frente: z, abajo: h / 2 + 4, r: w / 2 };
    }
    k.caja(w, h, d, tipo === 'poste' ? 'mate' : 'negro', 0, 0, 0, tipo === 'poste' ? .3 : .12); k.caja(w - 2 * b, h - 2 * b, .3, 'difusor', 0, 0, z + .02, .05);
    if (f.grueso) { for (let i = 0; i < 12; i++) k.caja(w * .012 + .15, h * .72, d * .4, 'acero', (i / 11 - .5) * w * .8, 0, d / 2 + d * .12, 0); k.caja(w * .3, h * .4, d * .36, 'mate', 0, 0, d / 2 + d * .24, .1); k.caja(w * .2, h * .16, .1, 'pantalla', 0, h * .08, d / 2 + d * .43, 0); }
    else { k.caja(w * .5, h * .46, 1.2, 'mate', 0, 0, d / 2 + .4, .2); if (tipo !== 'poste') { k.caja(w * .22, h * .14, .1, 'pantalla', 0, h * .12, d / 2 + 1.02, 0); for (const a of [-1, 1]) k.estria(Math.min(w, h) * .045 + .2, d / 2 + .9, d / 2 + 1.7, 'goma', 14, 'z', a * w * .13, -h * .1); } }
    if (tipo === 'visera') { const v = (ancho, alto, x, y, rx, ry) => { const p = k.caja(ancho, alto, .18, 'mate', x, y, z - 3, 0); p.rotation.set(rx, ry, 0); }; const t = h * .36, q = 1.05; v(w * .98, t, 0, h / 2 + t * .23, q, 0); v(w * .98, t, 0, -h / 2 - t * .23, -q, 0); v(t, h * .96, w / 2 + t * .23, 0, 0, q); v(t, h * .96, -w / 2 - t * .23, 0, 0, -q); }
    if (tipo === 'poste') { k.esfera(1.5, 'mate', 0, 0, d / 2 + 2.2, 1, 1, 1, 18); k.barra([0, 0, d / 2 + 2.2], [0, -h / 2 - 3, d / 2 + 2.2], .9, 'negro'); return { frente: z, abajo: h / 2 + 3, r: w / 2, zPie: d / 2 + 2.2 }; }
    return { frente: z, abajo: horquilla(k, w, h, 0, f.grueso ? 1.2 : .8), r: w / 2 };
  },
  tubo(k, f) {
    const L = f.w, r = f.h / 2;
    if (f.tipo === 'barra') { k.caja(L, f.h, f.l, 'negro', 0, 0, 0, .2); k.caja(L * .96, f.h * .8, f.l * .35, 'difusor', 0, 0, -f.l * .36, .3); for (const a of [-1, 1]) k.caja(1.4, f.h * 1.08, f.l * 1.06, 'mate', a * (L / 2 - .7), 0, 0, .2); }
    else if (f.tipo === 'vara') { const m = Math.min(16, L * .36); k.cx(r * .95, -L / 2, -L / 2 + m, 'mate'); for (let i = 0; i < 6; i++) k.cx(r, -L / 2 + m * (.15 + i * .1), -L / 2 + m * (.19 + i * .1), 'goma'); k.caja(m * .22, .3, r * .9, 'pantalla', -L / 2 + m * .86, r * .9, 0, 0); k.cx(r * .92, -L / 2 + m, L / 2 - 1, 'difusor', 0, -.1, 24); k.caja(L - m, r * 1.3, r * .9, 'negro', m / 2, 0, r * .62, .2); k.cx(r, L / 2 - 1.2, L / 2, 'negro');
      if (L >= 50) for (const a of [-1, 1]) k.caja(L - m - 2, .16, r * 2.6, 'mate', m / 2, a * r * 1.25, -r * .5, 0, [a * .3, 0, 0]); }
    else { k.cx(r * .96, -L / 2 + 3, L / 2 - 3, 'difusor', 0, 0, 24); k.caja(L - 6, r * .9, r * .5, 'acero', 0, 0, r * .86, .2); for (const a of [-1, 1]) { k.cx(r * 1.04, a > 0 ? L / 2 - 3.6 : -L / 2, a > 0 ? L / 2 : -L / 2 + 3.6, 'negro', 0, 0, 24); } k.caja(2.2, .2, r * .8, 'pantalla', L / 2 - 1.9, r * 1.02, 0, 0); k.estria(r * .45, -.2, .5, 'goma', 12, 'y', -L / 2 + 1.8, 0).position.y = r; }
    k.caja(4, 3, 3, 'mate', 0, -r * .6, r + 1.2, .2); k.cy(1.2, 1.2, -r - 6, -r * .4, 'negro', 0, r + 1.2, 16);
    return { frente: -r, abajo: r + 5, r, zPie: r + 1.2 };
  }
};

/* ================= Modificadores ================= */
// La montura queda en z = 0 y el modificador sale hacia −Z.
/** Tela tensada: de un aro de radio r0 a un marco de ancho × alto con «lados» caras; curva > 0 la abomba. */
function lona(THREE, r0, ancho, alto, prof, lados, curva, pasos = 10, hunde = .035) {
  const pos = [], idx = [], n = lados, m = lados > 16 ? 2 : 4, giro = lados === 4 ? PI / 4 : lados === 8 ? PI / 8 : 0, ex = lados === 4 ? Math.SQRT2 : 1 / Math.cos(PI / lados), V = (j, e) => { const a = giro + j / n * PI * 2; return [Math.cos(a) * (r0 + (ancho / 2 * ex - r0) * e), Math.sin(a) * (r0 + (alto / 2 * ex - r0) * e)]; };
  for (let j = 0; j < n; j++) { const base = pos.length / 3; for (let i = 0; i <= pasos; i++) { const t = i / pasos, e = Math.pow(t, 1 - curva), A = V(j, e), B = V(j + 1, e); for (let q = 0; q <= m; q++) { const u = q / m, h = 1 - hunde * Math.sin(PI * u) * Math.sin(PI * Math.min(1, t * 1.02)) * (1 + .25 * Math.sin(j * 2.3)); pos.push((A[0] + (B[0] - A[0]) * u) * h, (A[1] + (B[1] - A[1]) * u) * h, -prof * t); } }
    for (let i = 0; i < pasos; i++) for (let q = 0; q < m; q++) { const a = base + i * (m + 1) + q, b = a + 1, c = a + m + 1; idx.push(a, b, c, b, c + 1, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const s = g.toNonIndexed(); s.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(s.attributes.position.count * 2), 2)); return s;
}
function marco(THREE, ancho, alto, lados) { // Cara plana con la forma del frente
  const giro = lados === 4 ? PI / 4 : lados === 8 ? PI / 8 : 0, ex = lados === 4 ? Math.SQRT2 : 1 / Math.cos(PI / lados), s = new THREE.Shape();
  for (let j = 0; j < lados; j++) { const a = giro + j / lados * PI * 2, x = Math.cos(a) * ancho / 2 * ex, y = Math.sin(a) * alto / 2 * ex; if (j) s.lineTo(x, y); else s.moveTo(x, y); }
  s.closePath(); return new THREE.ShapeGeometry(s);
}
function panal(k, r, z, celda = 1.1, fondo = 1.4, forma) { // Rejilla de panal
  const dx = celda * Math.sqrt(3), dy = celda * 1.5, n = Math.ceil(r / dy) + 1;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = (i + (j & 1) / 2) * dx, y = j * dy; if (Math.hypot(x, y) > r - celda * .6) continue; const g = new k.T.CylinderGeometry(celda * .98, celda * .98, fondo, 6, 1, true); g.rotateX(PI / 2); k.pon(g, 'mate2', x, y, z); }
}
const viseras = (k, r, z, l) => { for (let i = 0; i < 4; i++) { const a = i * PI / 2, h = new k.T.Group(), t = new Kit(k.T); t.caja(i % 2 ? r * 1.5 : r * 1.9, l, .2, 'mate', 0, l / 2 * Math.cos(.95), -l / 2 * Math.sin(.95), 0, [-.95, 0, 0]); h.add(t.g); h.rotation.z = a; t.g.position.y = r; k.sub(h, 0, 0, z); } };
const MODS = {
  tela(k, m, f, r0) {
    const deep = m.tipo === 'parabolico', lados = f.lados || (m.tipo === 'octa' ? 8 : deep ? 16 : 4), curva = lados === 4 ? .12 : deep ? .5 : .34, T = k.T, w = m.ancho, h = m.alto, p = m.prof, R = Math.min(r0 || 7.5, w * .16, 7.5);
    const g = lona(T, R, w, h, p, lados, curva), abierto = f.abierto, boca = p * (lados === 4 ? .92 : .95);
    k.pon(g, 'tela2'); const d = lona(T, R * .96, w * .985, h * .985, p * .995, lados, curva); k.pon(d, 'plateado2');
    const giro = lados === 4 ? PI / 4 : lados === 8 ? PI / 8 : 0, ex = lados === 4 ? Math.SQRT2 : 1 / Math.cos(PI / lados);
    for (let j = 0; j < lados; j++) { const a = giro + j / lados * PI * 2; let ant = null; for (let i = 0; i <= 6; i++) { const t = i / 6, e = Math.pow(t, 1 - curva), q = [Math.cos(a) * (R + (w / 2 * ex - R) * e) * 1.006, Math.sin(a) * (R + (h / 2 * ex - R) * e) * 1.006, -p * t]; if (ant) k.barra(ant, q, .28, 'mate', 5); ant = q; } const b = giro + (j + 1) / lados * PI * 2; k.barra([Math.cos(a) * w / 2 * ex, Math.sin(a) * h / 2 * ex, -p], [Math.cos(b) * w / 2 * ex, Math.sin(b) * h / 2 * ex, -p], .45, 'tela', 6); }
    if (!abierto) k.pon(marco(T, w * .955, h * .955, lados), 'difusor', 0, 0, -boca); else { k.barra([0, 0, 0], [0, 0, -p * .75], .8, 'plata'); k.cz(4, 4, -p * .62, -p * .42, 'negro'); k.esfera(3.2, 'emisor', 0, 0, -p * .4); }
    k.cz(R * 1.04, R * 1.1, -1.6, .6, 'plata'); if (f.acento) k.cz(R * 1.2, R * 1.12, -2.2, -1.3, f.acento);
    // Ceja de tela al frente, costura clara del difusor y cierre de velcro atrás
    const ceja = lona(T, w * .5, w * 1.004, h * 1.004, 4, lados, 0, 1, 0); if (lados === 4) { for (const [x, y, a, b] of [[0, h / 2, w, 0], [0, -h / 2, w, 0], [w / 2, 0, 0, h], [-w / 2, 0, 0, h]]) k.caja(a || .35, b || .35, 4.6, 'tela', x, y, -p - 1.6, 0); } else ceja.dispose();
    if (!abierto) { for (let j = 0; j < lados; j++) { const a = giro + j / lados * PI * 2, b = giro + (j + 1) / lados * PI * 2, q = .478 * ex; k.barra([Math.cos(a) * w * q, Math.sin(a) * h * q, -boca - .15], [Math.cos(b) * w * q, Math.sin(b) * h * q, -boca - .15], .32, 'telaGris', 5); } }
    for (const a of [.4, 2.5, 4.6]) k.caja(3.2, 1.2, .5, 'arena', Math.cos(a) * R * 1.35, Math.sin(a) * R * 1.35, -p * .07, .2, [0, 0, a + PI / 2]); for (let i = 0; i < 4; i++) k.cz(.45, .45, -1.9, 1, 'acero', Math.cos(i * PI / 2 + .4) * R * 1.02, Math.sin(i * PI / 2 + .4) * R * 1.02, 10);
    if (f.paraguas) { k.barra([0, 0, -p * .9], [0, 0, 8], .5, 'plata'); }
  },
  dish(k, m, f) {
    const R = m.ancho / 2, p = m.prof, dentro = f.plata ? 'plateado2' : 'blanco2', pf = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [7 + (R - 7) * Math.pow(t, .55), -p * Math.pow(t, 1.5)]; });
    k.torno(pf, dentro); k.torno(pf.map(([r, z]) => [r + .25, z + .25]), f.plata ? 'plata2' : 'mate2'); k.aro(R + .1, .5, f.plata ? 'plata' : 'mate', 0, 0, -p); k.cz(7.2, 7.4, -.6, 3, 'negro');
    k.torno([[0, -p * .62], [R * .2, -p * .6], [R * .34, -p * .5]], dentro); for (const a of [0, 2.1, 4.2]) k.barra([Math.cos(a) * 6, Math.sin(a) * 6, -.5], [Math.cos(a) * R * .28, Math.sin(a) * R * .28, -p * .54], .3, 'plata'); k.aro(4.5, .5, 'emisor', 0, 0, -1);
    if (f.rejilla) panal(k, R, -p - .6, 2.4, 2);
  },
  linterna(k, m) { const R = m.ancho / 2; k.esfera(R, 'difusor', 0, 0, -R * .95, 1, 1, .95, 36); for (let i = 0; i < 8; i++) { const a = i * PI / 4; for (let j = 0; j < 8; j++) { const q = t => { const b = PI * (.06 + t * .8 / 8 * 1.1); return [Math.sin(b) * Math.cos(a) * R * 1.008, Math.sin(b) * Math.sin(a) * R * 1.008, -R * .95 + Math.cos(b) * R * .96]; }; k.barra(q(j), q(j + 1), .22, 'grisClaro', 5); } } k.cz(7.6, 7.6, -2.4, 1, 'plata'); k.torno([[7.4, -.3], [R * .45, -R * .1], [R * .62, -R * .22]].reverse(), 'tela2'); },
  snoot(k, m) { const r = m.ancho / 2, p = m.prof, r0 = Math.max(r * 1.9, m.montura === 'zapata' ? 4.4 : 7.4); k.cz(r0, r0, -3, .6, 'negro'); k.torno([[r0, -3], [r * 1.12, -p], [r * .96, -p], [r0 * .95, -2.8]], 'negro2'); k.aro(r * 1.05, .28, 'mate', 0, 0, -p); panal(k, r, -p + .6, .7, 1); },
  reflector(k, m, f) {
    if (f.domo) { k.caja(m.ancho, m.alto, m.prof * .55, 'difusor', 0, 0, -m.prof * .3, .35); k.caja(m.ancho * 1.04, m.alto * 1.06, 1.2, 'translucido', 0, 0, 0, .2); return; }
    const R = m.ancho / 2; reflectorBase(k, 7, R, m.prof, 0, f.banda ? 'negro' : 'mate'); k.cz(7.3, 7.3, -1, 1.2, 'negro'); if (f.banda) k.cz(R * .94, R * .92, -m.prof * .66, -m.prof * .56, f.banda, 0, 0, 48, true); k.disco(5, 'emisor', 0, 0, -.8);
  },
  grid(k, m, f) { MODS.reflector(k, Object.assign({}, m, { prof: m.prof * .85 }), {}); panal(k, m.ancho / 2, -m.prof * .85 + .5, m.haz <= 20 ? .8 : 1.35, 1.6); },
  fresnel(k, m, f) { const R = m.ancho / 2, p = m.prof; k.cz(R, R, -p, -1, 'negro', 0, 0, 40, true); k.cz(R * .99, R * .8, -2, .8, 'negro'); k.cz(R * 1.05, R * 1.05, -p, -p + 1.6, 'mate', 0, 0, 40, true); for (let i = 0; i < 3; i++) k.cz(R * 1.02, R * 1.02, -p * .7 + i * p * .16, -p * .7 + i * p * .16 + p * .06, 'mate'); k.torno([[0, -p + .2], [R * .3, -p + .4], [R * .3, -p + .1], [R * .5, -p + .5], [R * .5, -p + .1], [R * .68, -p + .5], [R * .68, -p + .1], [R * .84, -p + .5], [R * .84, -p + .1], [R, -p + .6]], 'difusor'); if (f.acento) k.cz(R * 1.03, R * 1.03, -p * .22, -p * .16, f.acento); viseras(k, R, -p, R * 1.1); },
  proyector(k, m, f) { const R = m.ancho / 2, p = m.prof; k.cz(R, 7.2, -p * .34, .6, 'negro'); k.caja(R * 2.5, R * 2.5, p * .14, 'mate', 0, 0, -p * .4, .12); for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.caja(i % 2 ? .25 : R * .9, i % 2 ? R * .9 : .25, 1.2, 'plata', Math.cos(a) * R * 1.45, Math.sin(a) * R * 1.45, -p * .4, 0); } k.cz(R * .92, R * .92, -p * .95, -p * .46, 'negro'); k.estria(R * .99, -p * .7, -p * .56, 'goma', 40); k.cz(R * 1.04, R * 1.04, -p, -p * .88, 'mate', 0, 0, 40, true); if (f.acento) k.cz(R * .95, R * .95, -p * .83, -p * .8, f.acento); k.torno(Array.from({ length: 7 }, (_, i) => [R * .94 * i / 6, -p * .92 - R * .2 * (1 - (i / 6) ** 2)]), 'vidrio2'); },
  paraguas(k, m, f) { // Copa abierta hacia −Z con el vértice en z = 0
    const R = m.ancho / 2, p = m.prof, ml = f.tela === 'traslucido' ? 'difusor' : f.tela === 'plata' ? 'plateado2' : 'lona2', T = k.T, g = lona(T, .6, m.ancho, m.ancho, p, 8, .5);
    k.pon(g, ml); if (f.tela !== 'traslucido') k.pon(lona(T, .8, m.ancho * 1.004, m.ancho * 1.004, p, 8, .5), 'tela2', 0, 0, .25);
    for (let j = 0; j < 8; j++) { const a = PI / 8 + j * PI / 4, ex = 1 / Math.cos(PI / 8); let ant = null; for (let i = 0; i <= 6; i++) { const t = i / 6, q = [Math.cos(a) * R * ex * Math.pow(t, .5) * .985, Math.sin(a) * R * ex * Math.pow(t, .5) * .985, -p * t - .3]; if (ant) k.barra(ant, q, .22, 'acero', 5); ant = q; } k.barra([0, 0, -p * .75], [Math.cos(a) * R * .62, Math.sin(a) * R * .62, -p * .34], .18, 'acero', 5); k.esfera(.6, 'negro', Math.cos(a) * R * ex, Math.sin(a) * R * ex, -p, 1, 1, 1, 8); }
    k.barra([0, 0, 3], [0, 0, -p - 26], .5, 'acero'); k.cz(.2, 1, 2, 5, 'negro'); k.cz(1, 1, -p * .8, -p * .7, 'negro');
  }
};
const FAM = { softbox: 'tela', octa: 'tela', strip: 'tela', parabolico: 'tela' };
function modificador(THREE, m, color) {
  const fam = FAM[m.tipo] || m.tipo; if (!MODS[fam]) return null;
  const f = formas().modificadores[m.id] || {};
  return modelo(THREE, 'm:' + [m.id, m.tipo, m.ancho, m.alto, m.prof].join(':'), k => { MODS[fam](k, m, f, m.montura === 'zapata' ? 4.5 : 7.5); }, color);
}
/** Luz con (o sin) modificador. tipo = flash | strobe | cob | panel | tube, para la forma genérica si el id no tiene ficha. */
const GENERICO = { flash: 'godox-v860-iii', strobe: 'godox-ad400pro', cob: 'godox-sl60w', panel: 'neewer-rgb660-pro', tube: 'nanlite-pavotube-ii-30c' };
function luz(THREE, id, tipo, mod, color) {
  const F = formas().luces, f = F[id] || F[GENERICO[tipo]]; if (!f || !LUCES[f.forma]) return null;
  const g = new THREE.Group(), base = modelo(THREE, `z:${F[id] ? id : GENERICO[tipo]}:${mod ? 1 : 0}`, k => LUCES[f.forma](k, f, !!mod), color), u = base.userData;
  Object.assign(g.userData, u); g.add(base);
  const m = mod && modificador(THREE, mod, color);
  if (m && mod.tipo === 'paraguas') {
    const tras = (formas().modificadores[mod.id] || {}).tela === 'traslucido', p = mod.prof;
    // Traslúcido: la luz lo atraviesa (copa hacia el modelo). Reflejante: la luz apunta a la copa y rebota hacia el modelo.
    if (tras) { m.rotation.y = PI; m.position.z = u.frente - p - 14; }
    else { // la copa se ve encendida: es la que ilumina
      base.rotation.y = PI; m.position.z = -u.frente + p + 10; let copa = null;
      m.traverse(o => { if (o.isMesh && /^(lona|plateado)2$/.test(o.material.name)) { if (!copa) { copa = o.material.clone(); copa.userData = {}; copa.name = 'difusor'; copa.emissive.set(color || 0xffffff); copa.emissiveIntensity = .95; } o.material = copa; } });
    }
    g.add(m);
  } else if (m) { m.position.z = u.frente + (FAM[mod.tipo] ? .4 : 0); g.add(m); }
  g.userData.fuente = fuente(THREE, g, f, m && mod);
  return g;
}
/** De dónde sale la luz: justo delante del equipo (para que no se tape a sí mismo) y de qué tamaño es la cara que ilumina. */
function fuente(THREE, g, f, mod) {
  g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), z = b.min.z - 1;
  if (mod && mod.tipo === 'linterna') { const R = mod.ancho / 2; return { forma: 'esfera', ancho: 2 * R, alto: 2 * R, z: g.userData.frente - R * .95, libre: R + 3 }; }
  if (mod) { const t = mod.tipo, k = t === 'paraguas' ? .85 : ['snoot', 'proyector', 'fresnel', 'grid'].includes(t) ? .7 : .94; return { forma: ['softbox', 'strip'].includes(t) ? 'rect' : 'disco', ancho: mod.ancho * k, alto: mod.alto * k, z }; }
  if (f.forma === 'tubo') return { forma: 'linea', ancho: f.w * .94, alto: f.h, z };
  if (f.forma === 'panel') return { forma: 'rect', ancho: f.w * .9, alto: f.h * .9, z };
  if (f.forma === 'flash' && f.cabeza === 'rect') return { forma: 'rect', ancho: f.w * .88, alto: 3.6, z };
  const d = f.forma === 'mono' || f.forma === 'cob' || f.forma === 'generador' ? 18 : f.w * .85; return { forma: 'disco', ancho: d, alto: d, z };
}
/** Lo que va en el piso o colgado del pie: generador (pack) o caja de control del LED. */
function accesorio(THREE, u) {
  if (u.pack) { const [w, h, d] = u.pack.pack; return modelo(THREE, 'p:' + [w, h, d, u.pack.c].join(':'), k => { k.caja(w, h, d, u.pack.c, 0, h / 2, 0, .12); k.asa(-w * .36, w * .36, h - .5, 3, 0, .9, 'goma'); k.caja(w * .84, h * .34, .3, 'mate', 0, h * .72, -d / 2, .1); k.caja(w * .5, h * .18, .2, 'pantalla', -w * .12, h * .74, -d / 2 - .12, 0); k.estria(w * .07, -d / 2 - 1, -d / 2, 'goma', 16, 'z', w * .3, h * .74); for (const a of [-1, 1]) { k.cz(w * .1, w * .1, -d / 2 - .4, -d / 2, 'oscuro', a * w * .22, h * .3, 20); k.aro(w * .1, .25, 'plata', a * w * .22, h * .3, -d / 2 - .3, 20); } }); }
  if (u.control) return modelo(THREE, 'k:' + u.control.acento, k => { k.caja(22, 10, 7, 'negro', 0, 0, 5, .12); k.caja(10, 4, .2, 'pantalla', -3, 1, 1.45, 0); k.estria(1.6, .6, 1.6, 'goma', 18, 'z', 7, 1); if (u.control.acento) k.caja(21, .5, .2, u.control.acento, 0, 4.2, 1.5, 0); k.caja(8, 3, 3, 'mate', 0, 0, 0, .2); });
  return null;
}

/* ================= Muebles, set y video ================= */
// (k, w, p, h): ancho, fondo y alto en cm. Base en y = 0, frente hacia −Z. La cara de arriba queda en y = h (ahí se apoyan cosas).
const patas4 = (k, w, p, y, lado, mat, meter = 3, abre = 0) => { for (const a of [-1, 1]) for (const b of [-1, 1]) k.barra([a * (w / 2 - meter + abre), 0, b * (p / 2 - meter + abre)], [a * (w / 2 - meter), y, b * (p / 2 - meter)], lado, mat, 14); };
const viva = (k, w, h, x, y, z, rx = 0) => { const m = k.plano(w, h, pantallaViva(k.T), x, y, z); m.rotation.set(rx, PI, 0); m.userData.suelta = true; m.userData.pantalla = true; return m; };
const pantallaViva = THREE => { const c = cache(THREE).mat; if (!c.viva) { c.viva = new THREE.MeshBasicMaterial({ color: 0x12202f }); c.viva.userData.compartido = true; } return c.viva; };
const ruedas = (k, w, p, r = 4) => { for (const a of [-1, 1]) for (const b of [-1, 1]) { k.cx(r, a * (w / 2 - r) - 1.2, a * (w / 2 - r) + 1.2, 'goma', r, b * (p / 2 - r)); k.caja(1, r * 1.3, 1, 'acero', a * (w / 2 - r), r * 1.7, b * (p / 2 - r), 0); } };
const cajon = (k, w, p, h, mat, r = .03) => k.caja(w, h, p, mat, 0, h / 2, 0, r);
const trip = (k, R, y, fluida) => { // Trípode de video: el mismo de la cámara, con cabeza fluida y maneral
  SOPORTES.tripode(k, y); k.caja(7.5, 6.5, 8.5, 'negro', 0, y - 7.6, 0, .25); for (const s of [-1, 1]) { k.cx(2.9, s > 0 ? 3.4 : -5, s > 0 ? 5 : -3.4, 'mate', y - 7, 0, 28); k.cx(1.1, s > 0 ? 5 : -5.5, s > 0 ? 5.5 : -5, 'acero', y - 7, 0, 18); } k.caja(5.4, 1.5, 14, 'mate', 0, y - 1.8, 0, .2); k.caja(4.2, .9, 9, 'plata', 0, y - .5, 0, .15);
  k.barra([4.6, y - 6, 3], [7, y - 17, 30], .75, 'satinado'); k.barra([6.2, y - 13.5, 21.5], [7.1, y - 17.5, 31], 1.35, 'goma'); if (fluida) { for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + PI, b = a + PI * 2 / 3, q = Math.min(58, y * .4) * .62, h0 = y * .78 * .4; k.barra([0, h0 * .8, 0], [Math.sin(a) * q, h0, Math.cos(a) * q], .7, 'acero', 10); } k.cy(2, 2, y * .78 * .4 * .8 - 1.5, y * .78 * .4 * .8 + 1.5, 'negro'); } };
const gimbal = (k, w, p, h) => { k.cy(2, 2.2, 0, h * .34, 'goma'); k.cy(2.6, 2.6, h * .34, h * .46, 'negro'); k.caja(4, 3.4, .4, 'pantalla', 0, h * .4, 2.6, .1); k.cy(3, 3, h * .46, h * .54, 'mate'); k.barra([0, h * .52, 0], [-w * .36, h * .58, p * .3], 1.3, 'mate'); k.barra([-w * .36, h * .58, p * .3], [-w * .4, h * .86, p * .3], 1.3, 'mate'); k.cz(3, 3, p * .16, p * .44, 'negro', -w * .4, h * .86); k.barra([-w * .4, h * .86, p * .2], [w * .34, h * .86, p * .2], 1.1, 'mate'); k.cx(2.8, w * .26, w * .42, 'negro', h * .86, p * .1); k.barra([w * .34, h * .84, p * .1], [w * .34, h * .68, 0], 1, 'mate'); k.caja(w * .62, 1, 5, 'mate', w * .06, h * .67, 0, .2); k.caja(w * .5, h * .2, 4.5, 'negro', 0, h * .79, 0, .16); k.cz(3.3, 3.3, -p * .46, -2, 'mate', 0, h * .78); k.disco(2.4, 'vidrio', 0, h * .78, -p * .46 - .05); k.caja(2, h * .03, 2, 'oscuro', 0, h * .985, 0, 0); k.caja(4, h * .08, 3, 'negro', 0, h * .93, 0, .2); };
const cajita = (k, w, p, h, ant = 2) => { k.caja(w, h, p, 'negro', 0, h / 2, 0, .18); k.caja(w * .5, .1, p * .4, 'pantalla', 0, h, 0, 0); k.rejillas(4, w * .5, h * .5, 0, h / 2, -p / 2, 'z'); for (let i = 0; i < 7; i++) k.caja(w * .06, .16, p * .72, 'mate', (i / 6 - .5) * w * .8, h + .02, 0, .2); for (let i = 0; i < ant; i++) { const x = (i - (ant - 1) / 2) * w * .7 / Math.max(1, ant - 1), z = p / 2 + .8, g = x * .035; k.cz(.5, .5, p / 2 - .05, p / 2 + .5, 'plata', x, h * .55, 14); k.cx(.5, x - .5, x + .5, 'goma', h * .55, z, 14); k.caja(1, 1.8, .7, 'goma', x - g * .8, h * .55 + .9, z, .3, [0, 0, -g]); k.caja(1.35, 5.6, .42, 'goma', x - g * -4.4, h * .55 + 4.4, z, .45, [0, 0, -g]); } for (const a of [0, 1]) { k.cz(.55, .55, -p / 2 - .7, -p / 2, 'plata', w * (.22 + a * .16), h * .45, 16); k.cz(.2, .2, -p / 2 - .74, -p / 2 - .6, 'oscuro', w * (.22 + a * .16), h * .45, 10); } for (let i = 0; i < 4; i++) k.caja(.28, .28, .12, i < 3 ? 0x39b36a : 'gris', -w * .38 + i * .5, h * .72, -p / 2 - .03, .2); k.caja(w * .18, h * .3, .12, 'pantalla', -w * .05, h * .6, -p / 2 - .03, 0); };
const mezclador = (k, w, p, h, filas, col, barraT) => { // Switcher: cuerpo inclinado con botones iluminados
  const s = new k.T.Shape(); s.moveTo(-p / 2, 0); s.lineTo(p / 2, 0); s.lineTo(p / 2, h); s.lineTo(-p / 2, h * .45); s.closePath(); const g = new k.T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.rotateY(-PI / 2); g.translate(w / 2, 0, 0); k.pon(g, 'negro');
  const inc = Math.atan2(h * .55, p), en = (x, t, al, mat, aw, ad) => k.caja(aw, al, ad, mat, x, h * .45 + (h * .55) * t + al / 2, (t - .5) * p, .15, [-inc, 0, 0]); const lb = Math.min(w * .74 / col * .74, p / (filas + 1) * .62);
  for (let f = 0; f < filas; f++) for (let i = 0; i < col; i++) en((i / (col - 1) - .5) * w * .74 + w * .08, .16 + f * .72 / Math.max(1, filas - .4), .5, f === 0 && i === 1 ? 0xd2332f : f === 1 && i === 2 ? 0x2fa050 : f === filas - 1 && i % 3 === 0 ? 'grisClaro' : 'gris', lb, lb); if (barraT) { en(-w * .4, .5, .3, 'oscuro', w * .06, p * .6); en(-w * .4, .62, 1.6, 'plata', w * .09, p * .1); } else for (const t of [.35, .7]) en(-w * .4, t, .9, 'grisClaro', w * .05, w * .05);
  for (let i = 0; i < 5; i++) k.caja(1.5, .7, .3, 'acero', (i / 4 - .5) * w * .7, h * .45, p / 2 + .02, 0); };
const campo = (k, w, p, h, o = {}) => { // Monitor de campo: cuerpo, marco, pantalla y rosca
  k.caja(w, h, p * .75, o.mat || 'negro', 0, h / 2, 0, .12); viva(k, w * (o.mx || .88), h * .82, o.dx || 0, h * .52, -p * .375 - .06); k.caja(w * .5, h * .5, p * .3, 'mate', 0, h * .5, p * .42, .15); k.rejillas(5, w * .3, h * .3, 0, h * .5, p * .58, 'z'); if (o.bot) for (let i = 0; i < 5; i++) k.caja(w * .035, h * .07, .3, 'gris', w * .465, h * (.25 + i * .13), -p * .38, .2); if (o.rojo) k.caja(w * .2, .18, p * .76, o.rojo, -w * .3, h - .05, 0, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) k.caja(1.5, 1.5, p * .86, 'goma', a * (w / 2 - .62), h / 2 + b * (h / 2 - .62), 0, .42); k.plano(w * Math.min(.97, (o.mx || .88) + .035), h * .87, 'vidrio', o.dx || 0, h * .52, -p * .375 - .03); k.caja(w * .34, h * .56, p * .34, 'gris', -w * .02, h * .48, p * .62, .14); k.cy(.45, .45, h - .05, h + .12, 'plata', 0, 0, 14); k.cx(.35, -w / 2 - .1, -w / 2 + .2, 'plata', h * .5, 0, 12); for (let i = 0; i < 3; i++) k.caja(.12, .5, 1, 'oscuro', w / 2, h * (.35 + i * .15), 0, 0); };
const micro = (k, w, p, h) => { k.cy(w * .36, w * .36, 0, h * .42, 'negro'); k.cy(w * .34, w * .34, h * .42, h * .97, 'mate'); for (let i = 0; i < 9; i++) for (const a of [0, PI / 2, PI, PI * 1.5]) { const m = k.caja(.14, h * .022, .5, 'oscuro', Math.cos(a) * w * .34, h * (.48 + i * .05), Math.sin(a) * w * .34, 0); m.rotation.y = a; } k.cy(w * .3, w * .34, h * .97, h, 'acero'); k.cy(w * .42, w * .42, h * .03, h * .06, 'acero'); };
/* Sofá tapizado: estructura con brazos redondeados, cojines de asiento y respaldo con ribete, cojines decorativos y patas de madera. */
const sofa = (k, w, p, h, n) => {
  const b = Math.min(17, w * .2), a = w - 2 * b, pt = h * .2, base = h * .6, fondo = 16, ca = a / n, esp = 15, zc = -fondo / 2 + 1.5;
  k.caja(a + 2, base - pt, p - 3, 'telaGris', 0, (base + pt) / 2, 1, .18); // armazón bajo los cojines
  const resp = new Kit(k.T); resp.funda([[-a / 2 - 1, 0, (h + 38 - pt) / 2 * .9, fondo / 2 * .85], [-a / 2 + 4, 0, (h + 38 - pt) / 2, fondo / 2], [a / 2 - 4, 0, (h + 38 - pt) / 2, fondo / 2], [a / 2 + 1, 0, (h + 38 - pt) / 2 * .9, fondo / 2 * .85]], 'telaGris', 4.5, 30, 3);
  k.sub(resp.g, 0, (h + 38 + pt) / 2, p / 2 - fondo / 2); resp.g.rotation.x = -.05;
  for (const s of [-1, 1]) { const alto = h + 20 - pt, x = s * (w / 2 - b / 2); const canto = [[0, 2.6], [.5, 1.3], [1.4, .4], [3, 0]], sec = ([q, r], l) => [l * (p / 2 - q), alto / 2 + pt, alto / 2 - r, b / 2 - r]; k.fundaZ([...canto.map(c => sec(c, -1)), ...canto.slice().reverse().map(c => sec(c, 1))], 'telaGris', 5.5, 40, 2, true).position.x = x; }
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * ca, d = p - fondo - 3;
    k.cojin(ca - 1, h - base + 3, d, 'telaGris', x, h - (h - base + 3) / 2 + 1.5, -p / 2 + d / 2 + 1, { panza: .14, semilla: i + 1 });
    k.cojin(ca - 1.5, 46, esp, 'telaGris', x, h + 23, p / 2 - fondo - esp / 2 + 3, { panza: .22, e: 3, semilla: i + 7, giro: [-.2, 0, 0] }); }
  k.almohada(Math.min(44, ca * .55), Math.min(44, ca * .55), 15, 't#b0623f', -a / 2 + Math.min(21, ca * .28), h + 19, p * .08, [-.3, .45, .12]); if (n > 1) k.almohada(42, 42, 14, 't#d9c9a8', a / 2 - 20, h + 18, p * .08, [-.3, -.45, -.1]);
  for (const s of [-1, 1]) for (const q of [-1, 1]) k.cy(1.3, 2, 0, pt + .5, 'maderaOscura', s * (w / 2 - 5), q * (p / 2 - 5), 14);
};
const estante = (k, w, p, h, n, mat, fondo) => { for (const a of [-1, 1]) k.caja(2.4, h, p, mat, a * (w / 2 - 1.2), h / 2, 0, .1); for (let i = 0; i <= n; i++) k.caja(w - 4.6, 2.2, p - .4, mat, 0, 1.4 + i * (h - 2.6) / n, 0, .1); if (fondo) k.caja(w - 4, h - 2, .8, mat, 0, h / 2, p / 2 - .6, 0); };
/* Libros: tapas un poco más grandes que el bloque de hojas, lomo redondeado hacia el frente (−Z) y, en algunos, una franja.
   De vez en cuando uno recargado o una pila acostada, como en un librero de verdad. */
const TAPAS = [0x8c3b34, 0x2f4d63, 0xc9b58a, 0x4b6650, 0x2b2d33, 0xb9772f, 0xd8d4c8, 0x5b4a6b, 0x7a2f2a, 0x34505e];
function libro(k, g, a, f, color, x, y, z, giro, franja) { // grueso g (X), alto a (Y), fondo f (Z); base en y
  const t = new Kit(k.T), tp = Math.min(.24, g * .12), s = .32;
  for (const q of [-1, 1]) t.caja(tp, a, f, color, q * (g / 2 - tp / 2), a / 2, 0, 0);
  t.caja(g - 2 * tp + .02, a - 2 * s, f - s, 'hojas', 0, a / 2, s / 2, 0);
  const lomo = t.cy(g / 2, g / 2, 0, a, color, 0, -f / 2 + g * .08, 10); lomo.scale.z = .32;
  if (franja) t.caja(g * 1.02, a * .05, .1, franja, 0, a * .84, -f / 2 - g * .08 + .02, 0);
  t.g.position.set(x, y, z); if (giro) t.g.rotation.set(...giro); k.g.add(t.g);
}
const libros = (k, w, p, y, alto, semilla, parte = .7) => {
  let x = -w / 2 + 3.4, i = semilla; const f = Math.min(p * .7, alto * .72), z = -p / 2 + f / 2 + 1.5, fin = -w / 2 + w * parte;
  while (x < fin) {
    i = (i * 7 + 5) % 97; const g = 1.6 + (i % 5) * .7, a = Math.min(alto - 2, alto * (.6 + (i % 9) / 26)), col = TAPAS[i % TAPAS.length], fr = i % 4 === 0 ? 'dorado' : i % 4 === 2 ? 'hueso' : null;
    if (i % 13 === 0 && x + a * .75 < fin) { let yy = y; for (let q = 0; q < 2 + i % 2; q++) { const gg = 2 + (q + i) % 3 * .6, aa = alto * .55 - q * 2; libro(k, gg, aa, f * .92, TAPAS[(i + q * 3) % TAPAS.length], x + aa / 2 + q * .6, yy, z, [0, 0, -PI / 2], q % 2 ? 'hueso' : null); yy += gg; } x += alto * .55 + 1.2; continue; }
    if (i % 17 === 0 && x > -w / 2 + 12) { const r = .22; libro(k, g, a, f, col, x + g / 2 + Math.sin(r) * a / 2, y, z, [0, 0, -r], fr); x += g + Math.sin(r) * a + .3; continue; }
    libro(k, g, a, f, col, x + g / 2, y, z, null, fr); x += g + .12;
  }
};
/* Hoja de planta: lámina doblada por la nervadura, con las orillas apenas onduladas y la punta caída. Largo l hacia +Y. */
const hojaPlanta = (T, l, n) => {
  const pos = [], idx = [], F = 12, C = 6; for (let i = 0; i <= F; i++) { const t = i / F, a = l * .21 * Math.pow(Math.sin(PI * Math.pow(t, .8)), .8) + (i ? 0 : l * .006); for (let j = 0; j <= C; j++) { const u = j / C * 2 - 1; pos.push(u * a, t * l, -t * t * l * .45 + Math.abs(u) * a * .42 + Math.sin(t * 11 + n + (u > 0 ? 1.7 : 0)) * u * u * l * .012); } }
  for (let i = 0; i < F; i++) for (let j = 0; j < C; j++) { const q = i * (C + 1) + j; idx.push(q, q + 1, q + C + 1, q + 1, q + C + 2, q + C + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const follaje = (k, w, y0, h) => { const N = 26, T = k.T; for (let i = 0; i < N; i++) { const t = i / (N - 1), a = i * 2.4, r = w * .12 * (1 - t), y = y0 + (h - y0) * (.12 + t * .62), l = (h - y0) * (.36 - .12 * t) * (1 + .12 * Math.sin(i * 5.3)), m = k.pon(hojaPlanta(T, l, i), i % 3 ? 'hoja2' : 'hojaB2', Math.sin(a) * r, y, Math.cos(a) * r); m.rotation.order = 'YXZ'; m.rotation.y = a + PI; m.rotation.x = -(.95 - t * .75) + .1 * Math.sin(i * 3.7); m.rotation.z = .14 * Math.sin(i * 2.9); k.barra([0, y - l * .2, 0], [Math.sin(a) * r, y, Math.cos(a) * r], .35, 'hoja', 6); } k.cy(1.1, .7, y0 - 4, y0 + (h - y0) * .76, 'maderaOscura', 0, 0, 10); };
/* Cama: base de madera, colchón con ribete, sábana, edredón que cae por los lados con pliegues y doblez en la cabecera,
   almohadas y cojines, y cabecera tapizada. Cabecera atrás (+Z). */
function cama(k, w, p, h) {
  const T = k.T, base = h * .42, col = h * .5, top = base + col, cab = p / 2 - 4;
  k.caja(w, base - h * .12, p, 'madera', 0, (base + h * .12) / 2, 0, .04); for (const s of [-1, 1]) for (const q of [-1, 1]) k.cy(2, 2.6, 0, h * .12 + .5, 'maderaOscura', s * (w / 2 - 5), q * (p / 2 - 5), 14);
  k.cojin(w - 4, col, p - 8, 'sabana', 0, base + col / 2, -2, { panza: .04, e: 5, ribete: 'sabana' }).rotation.y = 0;
  // Edredón: cae por los lados y al pie con pliegues que crecen hacia abajo; termina a 55 cm de la cabecera con un doblez.
  const W = w - 4, zh = cab - 51, zf = -p / 2 + 2, Lz = zh - zf, cae = col + base * .45, r = 8, nU = 64, nV = 44, pos = [], idx = [];
  const perfil = (sv, mitad) => { const e = Math.abs(sv) - mitad, L4 = PI * r / 2; if (e <= 0) return [sv, 0, 0]; if (e < L4) { const th = e / r; return [Math.sign(sv) * (mitad + r * Math.sin(th)), r * (1 - Math.cos(th)), 0]; } return [Math.sign(sv) * (mitad + r), r + e - L4, e - L4]; };
  for (let j = 0; j <= nV; j++) for (let i = 0; i <= nU; i++) {
    const su = (i / nU * 2 - 1) * (W / 2 + cae), sv = j / nV * (Lz + cae), [x, dx, hx] = perfil(su, W / 2 - r + 3), [hz, dz, cz] = perfil(sv, Lz - r + 3), fx = Math.min(1, hx / cae), fz = Math.min(1, cz / cae);
    const puf = 2.6 * Math.max(0, 1 - (dx + dz) / r) * (1 - .3 * Math.sin(su * .05 + sv * .04) ** 2), cuelga = Math.min(cae * .9, dx + dz); // la esquina no baja más que los lados
    pos.push(x + Math.sign(su) * (1 + Math.sin(sv * .23 + 1.3)) * 1.8 * fx, top + 1 + puf - cuelga, zh - hz - (1 + Math.sin(su * .2 + .7)) * 1.6 * fz);
  }
  for (let j = 0; j < nV; j++) for (let i = 0; i < nU; i++) { const q = j * (nU + 1) + i; idx.push(q, q + nU + 1, q + 1, q + 1, q + nU + 1, q + nU + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.pon(g, 't2#c9ccd2');
  k.funda([[-W / 2 - 3, top + 2.5, 3.2, 5], [-W / 2 + 4, top + 4, 4, 6.5], [-W / 4, top + 4.2, 4.2, 6.5], [W / 4, top + 4.2, 4.2, 6.5], [W / 2 - 4, top + 4, 4, 6.5], [W / 2 + 3, top + 2.5, 3.2, 5]], 'sabana', 3, 22, 4).position.z = zh + 3;
  for (const s of [-1, 1]) { k.almohada(w * .42, 44, 17, 'sabana', s * w * .23, top + 9, cab - 28, [-(PI / 2 + .38), 0, 0]); k.almohada(w * .3, 38, 13, 't#8092a6', s * w * .18, top + 15, cab - 42, [-(PI / 2 + .95), s * .08, 0]); }
  const cb = new Kit(T); cb.funda([[-w / 2 - 1, 0, 30, 4], [-w / 2 + 3, 0, 34, 5.5], [-w / 4, 0, 34.5, 5.6], [w / 4, 0, 34.5, 5.6], [w / 2 - 3, 0, 34, 5.5], [w / 2 + 1, 0, 30, 4]], 't#6f6a64', 4.5, 30, 3); for (let i = 1; i < 6; i++) for (let j = 0; j < 3; j++) cb.esfera(.9, 't#5d5853', -w / 2 + w * i / 6, (j - 1) * 18, -5.3, 1, 1, .6, 10);
  k.sub(cb.g, 0, top + 30, cab + 1.5); k.caja(w + 4, top + 2, 4, 'maderaOscura', 0, (top + 2) / 2, cab + 2, .1);
}
const MUEBLES = {
  'mesa-generica': (k, w, p, h) => { k.caja(w, 3.6, p, 'madera', 0, h - 1.8, 0, .2); k.caja(w - 14, 6, p - 14, 'madera', 0, h - 6, 0, .05); patas4(k, w, p, h - 3, 2.4, 'madera', 6, 1.5); },
  'mesa-producto': (k, w, p, h) => { const T = k.T, pts = [], R = p * .32; pts.push([-p / 2, h]); pts.push([p / 2 - R, h]); for (let i = 1; i <= 10; i++) { const a = i / 10 * PI / 2; pts.push([p / 2 - R + Math.sin(a) * R, h + R - Math.cos(a) * R]); } pts.push([p / 2, h + R + 38]); const pos = [], idx = []; pts.forEach(([z, y]) => pos.push(-w / 2, y, z, w / 2, y, z)); for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.pon(g, 'opalina2'); for (const a of [-1, 1]) { const x = a * (w / 2); k.barra([x, h - .6, -p / 2], [x, h - .6, p / 2], 1.2, 'aluminio'); k.barra([x, 0, p / 2], [x, h + R + 38, p / 2], 1.3, 'aluminio'); k.barra([x, 0, -p / 2], [x, h - .6, -p / 2], 1.3, 'aluminio'); k.barra([x, 12, -p / 2], [x, 12, p / 2], 1, 'aluminio'); } for (const z of [-p / 2, p / 2]) k.barra([-w / 2, h - .8, z], [w / 2, h - .8, z], 1.1, 'aluminio'); k.barra([-w / 2, h + R + 38, p / 2], [w / 2, h + R + 38, p / 2], 1.2, 'aluminio'); },
  'mesa-plegable': (k, w, p, h) => { k.caja(w, 4.4, p, 'blanco', 0, h - 2.2, 0, .3); for (const a of [-1, 1]) { const x = a * (w / 2 - 22); for (const b of [-1, 1]) k.barra([x, 0, b * (p / 2 - 8)], [x - a * 5, h - 4, b * (p / 2 - 12)], 1.3, 'acero'); k.barra([x, 3, -p / 2 + 8], [x, 3, p / 2 - 8], 1.2, 'acero'); k.barra([x - a * 3, h * .5, -p / 2 + 10], [x - a * 3, h * .5, p / 2 - 10], 1, 'acero'); k.barra([x - a * 3, h * .5, 0], [x - a * 34, h - 4, 0], .9, 'acero'); } },
  'mesa-centro': (k, w, p, h) => { k.caja(w, 3, p, 'maderaOscura', 0, h - 1.5, 0, .3); k.caja(w - 16, 2, p - 14, 'maderaOscura', 0, h * .34, 0, .2); patas4(k, w, p, h - 2, 1.8, 'maderaOscura', 7, 4); },
  escritorio: (k, w, p, h) => { k.caja(w, 3, p, 'madera', 0, h - 1.5, 0, .15); const c = 38; k.caja(c, h - 12, p - 8, 'blanco', w / 2 - c / 2 - 3, (h - 12) / 2 + 9, 0, .04); for (let i = 0; i < 3; i++) { const y = 9 + (h - 12) * (i + .5) / 3; k.caja(c - 2, (h - 12) / 3 - 1.5, .8, 'blanco', w / 2 - c / 2 - 3, y, -p / 2 + 3.6, .1); k.caja(12, .8, 1.4, 'acero', w / 2 - c / 2 - 3, y + 4, -p / 2 + 2.8, .2); } for (const b of [-1, 1]) k.barra([-w / 2 + 6, 0, b * (p / 2 - 6)], [-w / 2 + 6, h - 3, b * (p / 2 - 6)], 1.8, 'negro'); k.barra([-w / 2 + 6, 4, -p / 2 + 6], [-w / 2 + 6, 4, p / 2 - 6], 1.4, 'negro'); },
  'mesa-alta': (k, w, p, h) => { k.cy(w / 2, w / 2, h - 3, h, 'madera', 0, 0, 40); k.cy(3, 3, 2, h - 3, 'acero'); k.tornoY([[w * .38, 0], [w * .38, 1.4], [5, 3.4], [3, 6]], 'acero'); k.pon(new k.T.TorusGeometry(w * .28, 1, 8, 32), 'acero', 0, h * .3, 0, PI / 2); k.barra([-w * .28, h * .3, 0], [w * .28, h * .3, 0], .9, 'acero'); },
  taburete: (k, w, p, h) => { k.tornoY([[0, h - 5], [w * .46, h - 5], [w / 2, h - 3], [w / 2, h - 1], [w * .46, h], [0, h - .6]], 'madera'); patas4(k, w * .95, p * .95, h - 4, 1.6, 'madera', 10, 8); for (const b of [-1, 1]) { k.barra([-w * .35, h * .3, b * p * .35], [w * .35, h * .3, b * p * .35], .9, 'madera'); k.barra([b * w * .34, h * .42, -p * .34], [b * w * .34, h * .42, p * .34], .9, 'madera'); } },
  'taburete-alto': (k, w, p, h) => { k.tornoY([[0, h - 8], [w * .46, h - 8], [w / 2, h - 5], [w * .49, h - 1.5], [w * .4, h], [0, h]], 'cuero'); k.cy(2.4, 2.4, 4, h - 8, 'cromo'); k.cy(3.4, 3.4, 4, h * .5, 'cromo'); k.tornoY([[w * .5, 0], [w * .5, 1.2], [w * .2, 3], [3.5, 5]], 'cromo'); k.pon(new k.T.TorusGeometry(w * .36, 1.1, 8, 36), 'cromo', 0, h * .32, 0, PI / 2); k.barra([0, h * .32, 0], [0, h * .32, -w * .36], 1, 'cromo'); },
  'banco-pose': (k, w, p, h) => { k.cojin(w, 9, p, 'cuero', 0, h - 4.6, 0, { panza: .1, e: 4 }); for (let i = 1; i < 4; i++) k.esfera(.8, 'cuero', -w / 2 + w * i / 4, h + .35, 0, 1, .5, 1, 10); k.caja(w - 5, 2, p - 5, 'negro', 0, h - 9.6, 0, .1); patas4(k, w, p, h - 10, 1.4, 'negro', 6, 1); },
  silla: (k, w, p, h) => { k.caja(w, 3.4, p * .9, 'madera', 0, h - 1.7, -p * .04, .35); for (const a of [-1, 1]) { k.barra([a * (w / 2 - 2), 0, -p / 2 + 2], [a * (w / 2 - 4), h - 3, -p / 2 + 6], 1.6, 'madera'); k.barra([a * (w / 2 - 2), 0, p / 2 - 1], [a * (w / 2 - 3.5), h - 2, p / 2 - 6], 1.6, 'madera'); k.barra([a * (w / 2 - 3.5), h - 2, p / 2 - 6], [a * (w / 2 - 4), h + 42, p / 2 + 1], 1.5, 'madera'); } for (const y of [14, 25, 37]) k.caja(w - 7, y === 37 ? 10 : 5, 1.6, 'madera', 0, h + y, p / 2 - 5 + y * .15, .4, [.14, 0, 0]); for (const z of [-p / 2 + 4, p / 2 - 3]) k.barra([-w / 2 + 3, h * .4, z], [w / 2 - 3, h * .4, z], .9, 'madera'); },
  sillon: (k, w, p, h) => sofa(k, w, p, h, 1), 'sofa-2': (k, w, p, h) => sofa(k, w, p, h, 2), 'sofa-3': (k, w, p, h) => sofa(k, w, p, h, 3),
  puf: (k, w, p, h) => { k.tejidoY([[w * .44, 0], [w * .47, h * .05], [w * .49, h * .12], [w * .498, h * .25], [w / 2, h * .5], [w * .498, h * .72], [w * .49, h * .85], [w * .47, h * .92]], 'tejido', TEJIDO_CM); k.tejidoY([[w * .47, h * .92], [w * .43, h * .965], [w * .34, h * .985], [w * .18, h * .996], [0, h]], 'tejido', TEJIDO_CM, true); k.pon(new k.T.TorusGeometry(w * .47, .7, 8, 40), 'telaCruda', 0, h * .92, 0, PI / 2); k.pon(new k.T.TorusGeometry(w * .47, .7, 8, 40), 'telaCruda', 0, h * .06, 0, PI / 2); k.esfera(1.6, 'telaCruda', 0, h - .3, 0, 1, .3, 1, 12); },
  plinto: (k, w, p, h) => { cajon(k, w, p, h, 'blanco', .02); },
  columna: (k, w, p, h) => { const r = w / 2; k.caja(w * 1.16, h * .05, w * 1.16, 'roca', 0, h * .025, 0, .1); k.tornoY([[r * 1.08, h * .05], [r * 1.1, h * .08], [r * .95, h * .1], [r * .9, h * .12]], 'roca'); const g = new k.T.CylinderGeometry(r * .8, r * .88, h * .78, 64, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getX(i), q.getZ(i)), e = 1 - .07 * Math.abs(Math.sin(a * 8)); q.setX(i, q.getX(i) * e); q.setZ(i, q.getZ(i) * e); } g.computeVertexNormals(); k.pon(g, 'roca', 0, h * .5, 0); k.tornoY([[r * .8, h * .88], [r * .95, h * .91], [r * 1.08, h * .95]], 'roca'); k.caja(w * 1.16, h * .05, w * 1.16, 'roca', 0, h * .975, 0, .1); },
  'pedestal-joyeria': (k, w, p, h) => { k.caja(w, h * .06, p, 'negro', 0, h * .03, 0, .1); k.caja(w * .86, h * .9, p * .86, 'negro', 0, h * .5, 0, .03); k.caja(w, h * .05, p, 'blanco', 0, h * .975, 0, .1); },
  'base-giratoria': (k, w, p, h) => { k.cy(w * .44, w * .46, 0, h * .55, 'negro', 0, 0, 48); k.cy(w / 2, w / 2, h * .62, h, 'blanco', 0, 0, 56); k.cy(w * .3, w * .3, h * .5, h * .65, 'acero'); k.caja(w * .18, h * .25, .4, 'pantalla', 0, h * .28, -w * .455, .1); },
  estante: (k, w, p, h) => { estante(k, w, p, h, 4, 'madera', true); libros(k, w, p, 2.6 + (h - 2.6) / 4 * 2, (h - 2.6) / 4, 11, .55); k.cy(7, 5, 2.6 + (h - 2.6) / 4 * 3, 2.6 + (h - 2.6) / 4 * 3 + 14, 'barro', w * .2); },
  librero: (k, w, p, h) => { estante(k, w, p, h, 5, 'maderaOscura', true); for (let i = 0; i < 5; i++) libros(k, w, p, 2.6 + (h - 2.6) / 5 * i, (h - 2.6) / 5, 3 + i * 13, i % 2 ? .6 : .88); },
  rack: (k, w, p, h) => { for (const a of [-1, 1]) for (const b of [-1, 1]) k.caja(3, h, 3, 'negro', a * (w / 2 - 1.5), h / 2, b * (p / 2 - 1.5), .1); for (const y of [2, h - 1.5]) k.caja(w, 3, p, 'negro', 0, y, 0, .1); const n = 6; for (let i = 0; i < n; i++) { const a = (h - 10) / n, y = 6 + a * (i + .5); if (i === 4) continue; k.caja(w - 7, a - 1.4, p - 6, i % 2 ? 'mate' : 'gris', 0, y, 0, .05); for (let j = 0; j < 6; j++) k.cz(1, 1, -p / 2 + 1.8, -p / 2 + 3, j % 3 ? 'plata' : 'ambar', (j / 5 - .5) * w * .62, y, 12); } },
  'carrito-equipo': (k, w, p, h) => { ruedas(k, w, p, 6); for (const y of [13, h * .55, h - 1.5]) { k.caja(w - 4, 2, p - 2, 'mate', 0, y, 0, .1); if (y < h - 5) k.barra([-w / 2 + 2, y + 5, -p / 2 + 1], [w / 2 - 2, y + 5, -p / 2 + 1], .8, 'acero'); } for (const a of [-1, 1]) for (const b of [-1, 1]) k.barra([a * (w / 2 - 2), 10, b * (p / 2 - 2)], [a * (w / 2 - 2), h - .6, b * (p / 2 - 2)], 1.2, 'acero'); k.caja(w * .34, 16, p * .6, 'gris', -w * .2, 22, 0, .08); k.caja(w * .26, 12, p * .5, 'negro', w * .18, h * .55 + 7, 0, .1); },
  cama: (k, w, p, h) => cama(k, w, p, h),
  cortina: (k, w, p, h) => { const T = k.T, g = new T.PlaneGeometry(w * .97, h - 6, 150, 6), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i) / h; q.setZ(i, Math.sin(x * .42) * p * .34 * (.75 - y * .35) + Math.sin(x * .13 + 1) * p * .1); } g.computeVertexNormals(); k.pon(g, 'telaCruda2', 0, (h - 6) / 2, 0); k.cx(1.6, -w / 2 - 4, w / 2 + 4, 'acero', h - 3, 0); for (const a of [-1, 1]) k.esfera(3, 'acero', a * (w / 2 + 5), h - 3, 0, 1, 1, 1, 14); for (let i = 0; i < 16; i++) k.pon(new T.TorusGeometry(2.4, .4, 6, 16), 'acero', (i / 15 - .5) * w * .94, h - 3.2, 0, 0, PI / 2, 0); },
  'planta-grande': (k, w, p, h) => { k.tornoY([[w * .2, 0], [w * .29, h * .2], [w * .31, h * .2], [w * .31, h * .23], [w * .27, h * .23], [w * .26, h * .2]], 'barro2'); k.cy(w * .26, w * .26, h * .19, h * .205, 'tierra'); follaje(k, w, h * .2, h); },
  'espejo-cuerpo': (k, w, p, h) => { k.caja(w, h, p * .6, 'maderaOscura', 0, h / 2, 0, .2); Object.assign(k.plano(w - 8, h - 8, 'espejo', 0, h / 2, -p * .3 - .06).userData, { suelta: true, espejo: true }); k.barra([0, h * .8, p * .3], [0, 0, 34], 1.4, 'maderaOscura'); },
  'pared-falsa': (k, w, p, h) => { k.caja(w, h, 1.6, 'hueso', 0, h / 2, -p / 2 + .8, 0); for (const x of [-.5, -.17, .17, .5]) k.caja(4, h, p - 1.6, 'madera', x * (w - 4), h / 2, .8, 0); for (const y of [2, h / 2, h - 2]) k.caja(w, 4, p - 1.6, 'madera', 0, y, .8, 0); for (const a of [-1, 1]) { k.barra([a * w * .33, h * .72, p / 2], [a * w * .33, 2, 80], 2, 'madera', 4); k.barra([a * w * .33, 2, p / 2], [a * w * .33, 2, 80], 2, 'madera', 4); k.caja(22, 10, 14, 0x8a6a3a, a * w * .33, 9, 74, .4); } },
  'v-flat': (k, w, p, h) => { for (const a of [-1, 1]) { const T = new Kit(k.T); T.caja(w / 2 * 1.12, h, 2, 'negro', a * w / 4 * 1.12, h / 2, .8, 0); T.caja(w / 2 * 1.12, h, 1.4, 'blanco', a * w / 4 * 1.12, h / 2, -.8, 0); T.g.rotation.y = a * .48; k.g.add(T.g); } k.caja(3, h, 3.4, 'negro', 0, h / 2, 1, .2); },
  botella: (k, w, p, h) => { const r = w / 2; k.tornoY([[0, 0], [r * .94, 0], [r, h * .02], [r, h * .56], [r * .9, h * .64], [r * .42, h * .74], [r * .34, h * .8], [r * .34, h * .9]], 'ambar'); k.tornoY([[0, h * .03], [r * .88, h * .03], [r * .9, h * .05], [r * .9, h * .55], [r * .8, h * .62], [0, h * .62]], 'licor', 0, 0, 32); k.estria(r * .39, h * .88, h, 'negro', 26, 'y'); k.cy(r * .36, r * .36, h * .995, h * 1.002, 'oscuro', 0, 0, 20); k.cy(r * .37, r * .4, h * .8, h * .89, 'dorado', 0, 0, 28); k.cy(r * 1.008, r * 1.008, h * .14, h * .46, 'papel', 0, 0, 48); k.cy(r * 1.012, r * 1.012, h * .36, h * .39, 'maderaOscura', 0, 0, 48); k.cy(r * 1.01, r * 1.01, h * .52, h * .56, 'papel', 0, 0, 48); },
  'frasco': (k, w, p, h) => { k.caja(w, h * .6, p * .62, 'vidrioClaro', 0, h * .3, 0, .16); k.caja(w * .84, h * .42, p * .46, 'liquido', 0, h * .27, 0, .12); k.caja(w * .9, h * .05, p * .54, 'vidrioClaro', 0, h * .035, 0, .3); k.caja(w * .5, h * .18, .06, 'papel', 0, h * .3, -p * .315, 0); k.caja(w * .3, h * .012, .08, 'oscuro', 0, h * .32, -p * .318, 0); k.cy(w * .012, w * .012, h * .08, h * .6, 'blanco', 0, 0, 8); k.cy(w * .17, w * .17, h * .58, h * .67, 'plata'); k.aro(w * .17, w * .015, 'plata', 0, h * .665, 0).rotation.x = PI / 2; k.tornoY([[w * .235, h * .66], [w * .24, h * .67], [w * .24, h * .985], [w * .225, h], [0, h]], 'negro'); },
  'taza': (k, w, p, h) => { const r = w / 2; k.tornoY([[0, 0], [r * .7, 0], [r * .72, h * .03], [r * .86, h * .08], [r * .93, h * .4], [r * .93, h * .97], [r * .9, h], [r * .85, h * .97], [r * .84, h * .12], [0, h * .08]], 'ceramica2', 0, 0, 56); k.cy(r * .845, r * .845, h * .84, h * .855, 0x3a2114, 0, 0, 48); k.aro(r * .8, r * .03, 0x7a4a2a, 0, h * .857, 0).rotation.x = PI / 2; const c = new k.T.CatmullRomCurve3([[.9, .84], [1.25, .86], [1.5, .66], [1.46, .42], [1.2, .24], [.88, .2]].map(([x, y]) => new k.T.Vector3(x * r, y * h, 0))); k.pon(new k.T.TubeGeometry(c, 28, h * .055, 12), 'ceramica'); k.aro(r * .71, h * .012, 'ceramica', 0, h * .012, 0, 40).rotation.x = PI / 2; },
  'caja-producto': (k, w, p, h) => { // cartón con sus solapas, la junta al centro, cinta y etiqueta
    const c = .35; k.caja(w, h - c, p, 'cartonP', 0, (h - c) / 2, 0, .015); for (const q of [-1, 1]) k.caja(w - .3, c, p / 2 - .12, 'cartonP', 0, h - c / 2, q * (p / 4 + .03), .01); k.caja(w - .2, .02, .28, 'oscuro', 0, h - c - .01, 0, 0);
    for (const q of [-1, 1]) k.caja(.06, h * .995, p * .995, 'cartonP', q * (w / 2 + .01), h / 2, 0, 0); k.caja(w * .16, .05, p * 1.004, 'cinta', 0, h + .02, 0, 0); k.caja(w * .16, h * .32, .05, 'cinta', 0, h * .84, -p / 2 - .02, 0); k.caja(w * .16, h * .32, .05, 'cinta', 0, h * .84, p / 2 + .02, 0); k.caja(w * .34, h * .3, .05, 'papel', -w * .24, h * .36, -p / 2 - .03, 0);
    for (let i = 0; i < 4; i++) k.caja(w * .2 * (1 - i * .18), h * .018, .04, 'oscuro', -w * .24, h * (.44 - i * .05), -p / 2 - .06, 0); },
  /* Tenis: empeine de tela, refuerzos de piel, boca abierta con cuello acolchado, lengüeta, agujetas cruzadas y suela en dos capas. */
  'zapato': (k, w, p, h) => { const a = p / 2, X = x => x * w, T = k.T, tela = 't#d9dadb', piel = 0xc2603a;
    k.funda([[X(-.475), h * .42, h * .2, a * .42], [X(-.45), h * .49, h * .36, a * .64], [X(-.36), h * .5, h * .36, a * .76], [X(-.22), h * .49, h * .36, a * .78], [X(-.08), h * .45, h * .35, a * .8], [X(.08), h * .38, h * .27, a * .86], [X(.24), h * .31, h * .19, a * .91], [X(.38), h * .27, h * .14, a * .82], [X(.46), h * .24, h * .09, a * .56], [X(.485), h * .22, h * .04, a * .3]], tela, 2.2, 40); // empeine
    const boca = q => { const c = Math.cos(q), s = Math.sin(q); return new T.Vector3(X(-.285 + .15 * c), h * (.885 - .045 * c + .045 * c * c - .05 * s * s), a * .47 * s); }, bp = Array.from({ length: 24 }, (_, i) => boca(i / 24 * 2 * PI));
    k.pon(new T.TubeGeometry(new T.CatmullRomCurve3(bp, true), 64, h * .052, 10, true), 't#3a3d43'); // cuello acolchado
    { const pos = [X(-.285), h * .895, 0], idx = []; bp.forEach((v, i) => { pos.push(v.x, v.y + h * .012, v.z); idx.push(0, (i + 1) % 24 + 1, i + 1); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.pon(g, 'oscuro2'); } // interior
    k.funda([[X(-.17), h * .9, h * .035, a * .3], [X(-.13), h * .895, h * .05, a * .36], [X(-.02), h * .77, h * .06, a * .36], [X(.1), h * .645, h * .05, a * .33]], 't#3a3d43', 3); // lengüeta
    k.funda([[X(-.483), h * .42, h * .205, a * .44], [X(-.456), h * .49, h * .366, a * .66], [X(-.41), h * .496, h * .372, a * .735], [X(-.365), h * .498, h * .368, a * .772]], piel, 2.2, 40); // talón
    k.funda([[X(.3), h * .24, h * .135, a * .925], [X(.38), h * .24, h * .135, a * .85], [X(.46), h * .215, h * .09, a * .59], [X(.492), h * .2, h * .045, a * .33]], 0xbfc2c6, 2.3, 36); // puntera
    k.funda([[X(-.5), h * .17, h * .05, a * .42], [X(-.475), h * .155, h * .09, a * .7], [X(-.3), h * .14, h * .095, a * .86], [X(-.05), h * .13, h * .085, a * .85], [X(.2), h * .13, h * .085, a * .98], [X(.38), h * .14, h * .085, a * .93], [X(.47), h * .16, h * .07, a * .64], [X(.5), h * .175, h * .04, a * .34]], 'suela', 3.4, 40); // entresuela
    k.funda([[X(-.485), h * .035, h * .03, a * .55], [X(-.43), h * .03, h * .03, a * .84], [X(-.05), h * .03, h * .03, a * .83], [X(.2), h * .03, h * .03, a * .97], [X(.4), h * .035, h * .03, a * .88], [X(.485), h * .05, h * .03, a * .45]], 0x3f4247, 3.4, 40); // piso de goma
    const A = Array.from({ length: 6 }, (_, i) => [X(-.1 + i * .045), h * (.865 - i * .052)]); A.forEach(([x, y], i) => { for (const b of [-1, 1]) { k.esfera(h * .022, 'acero', x, y - h * .035, b * a * .42, 1, 1, 1, 8); const s = A[i + 1]; if (s) { k.barra([x, y - h * .03, b * a * .42], [(x + s[0]) / 2, (y + s[1]) / 2 + h * .035, 0], h * .017, 'suela', 6); k.barra([(x + s[0]) / 2, (y + s[1]) / 2 + h * .035, 0], [s[0], s[1] - h * .03, -b * a * .42], h * .017, 'suela', 6); } } }); // agujetas
  },
  'reloj': (k, w, p, h) => { const r = w / 2, g = h * .12; k.tornoY([[0, h * .08], [r * .74, h * .08], [r * .88, h * .2], [r * .9, h * .62], [r * .84, h * .8], [r * .76, h * .86], [r * .74, h * .8]], 'cromo', 0, 0, 56); k.cy(r * .75, r * .75, h * .74, h * .76, 'pantalla', 0, 0, 56);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.caja(r * .045, h * .02, r * (i % 3 ? .09 : .17), 'blanco', Math.sin(a) * r * .62, h * .77, Math.cos(a) * r * .62, 0).rotation.y = a; } for (const [a, l, n] of [[-.95, .36, .06], [.9, .52, .045]]) { const m = k.caja(r * n, h * .02, r * l, 'plata', Math.sin(a) * r * l / 2.2, h * .79, -Math.cos(a) * r * l / 2.2, 0); m.rotation.y = -a; } k.cy(r * .05, r * .05, h * .76, h * .82, 'plata', 0, 0, 14);
    k.tornoY([[0, h], [r * .4, h * .985], [r * .74, h * .86]], 'vidrioClaro', 0, 0, 48); k.estria(r * .13, r * .86, r * 1.04, 'cromo', 14, 'z').rotation.set(0, PI / 2, 0); k.g.children[k.g.children.length - 1].position.set(r * .95, h * .42, 0); for (const b of [-1, 1]) for (const x of [-1, 1]) k.caja(r * .13, h * .34, r * .34, 'cromo', x * r * .5, h * .36, b * r * .92, .3, [b * .35, 0, 0]);
    for (const b of [-1, 1]) { const q = b < 0 ? 1 : .82; k.cinta([[b * r * .92, h * .42], [b * r * 1.3, h * .34], [b * r * 1.75 * q, h * .14], [b * r * 2.3 * q, g * .7], [b * r * 3 * q, g * .7]], g, r * .82, 'cuero'); for (const x of [-1, 1]) k.cinta([[b * r * 1.02, h * .455], [b * r * 1.3, h * .405], [b * r * 1.75 * q, h * .205], [b * r * 2.3 * q, g * 1.28], [b * r * 2.9 * q, g * 1.28]], g * .12, r * .03, 'telaCruda', x * r * .34); } k.caja(r * .98, g * 1.5, r * .1, 'cromo', 0, g * .8, r * 2.46, .3); k.caja(r * .98, g * 1.5, r * .1, 'cromo', 0, g * .8, r * 2.82, .3); for (const x of [-1, 1]) k.caja(r * .08, g * 1.5, r * .42, 'cromo', x * r * .46, g * .8, r * 2.64, .3); for (let i = 0; i < 5; i++) k.cy(r * .035, r * .035, g * .9, g * 1.24, 'oscuro', 0, -r * (2.2 + i * .16), 8); },
  'figura-generica': (k, w, p, h) => { k.cy(w * .46, w * .5, 0, h * .06, 'negro', 0, 0, 40); k.tornoY([[w * .16, h * .06], [w * .2, h * .12], [w * .14, h * .3], [w * .24, h * .5], [w * .3, h * .62], [w * .2, h * .72], [w * .1, h * .76], [w * .1, h * .8]], 'hueso'); k.esfera(h * .1, 'hueso', 0, h * .9, 0, .85, 1, .95); },
  /* Video */
  'atomos-ninja-v-plus': (k, w, p, h) => { campo(k, w, p, h, { bot: 0 }); k.caja(w * .42, h * .6, p * .4, 'gris', 0, h * .45, p * .7, .12); }, 'atomos-shinobi-ii': (k, w, p, h) => campo(k, w, p, h, { mx: .92 }), 'atomos-ninja-ultra': (k, w, p, h) => { campo(k, w, p, h); k.caja(w * .5, h * .62, p * .42, 'mate', 0, h * .45, p * .72, .12); k.caja(w * .12, h * .2, .2, 0xd9662b, w * .18, h * .45, p * .94, .1); },
  'smallhd-indie-7': (k, w, p, h) => campo(k, w, p, h, { mat: 'gris', mx: .82 }), 'smallhd-ultra-7': (k, w, p, h) => campo(k, w, p, h, { mat: 'mate', mx: .82, rojo: 0xb3202a }), 'feelworld-f6-plus': (k, w, p, h) => campo(k, w, p, h), 'feelworld-lut7': (k, w, p, h) => campo(k, w, p, h, { mx: .84, dx: w * .03, bot: 1 }),
  'portkeys-bm7': (k, w, p, h) => campo(k, w, p, h, { mx: .84, rojo: 0x3b8fd0 }), 'lilliput-a7s': (k, w, p, h) => campo(k, w, p, h, { mat: 0x8c2a2a, mx: .8, dx: w * .03, bot: 1 }),
  'bm-video-assist-7': (k, w, p, h) => { campo(k, w, p, h, { mx: .9 }); for (let i = 0; i < 3; i++) k.caja(1.6, .3, 1.6, i === 1 ? 0xc3202a : 'gris', w * (.2 + i * .1), h + .08, 0, .2); },
  'feelworld-s17': (k, w, p, h) => estudioMon(k, w, p, h, 1), 'smallhd-cine-24': (k, w, p, h) => estudioMon(k, w, p, h, 2),
  'monitor-27': (k, w, p, h) => { const a = h * .78; k.caja(w, a, 3, 'negro', 0, h - a / 2, 0, .12); viva(k, w * .97, a * .93, 0, h - a / 2 + .4, -1.56); k.caja(w * .5, a * .5, 3, 'mate', 0, h - a / 2, 2.2, .3); k.caja(6, h * .55, 2.4, 'aluminio', 0, h * .3, 4, .2); k.caja(w * .4, 1.4, p, 'aluminio', 0, .7, 1, .3); },
  'tv-55-carrito': (k, w, p, h) => { const a = w * .575; ruedas(k, w * .7, p, 4.5); for (const s of [-1, 1]) k.caja(5, 4, p, 'negro', s * (w * .35 - 4), 10, 0, .2); k.caja(w * .7 - 8, 4, 6, 'negro', 0, 10, 4, .2); for (const s of [-1, 1]) k.caja(4, h - a * .35 - 10, 4, 'negro', s * 14, (h - a * .35 - 10) / 2 + 10, 6, .1); k.caja(50, 2, 34, 'mate', 0, h * .3, 2, .1); k.caja(w, a, 3.4, 'negro', 0, h - a / 2, 0, .08); viva(k, w * .985, a * .965, 0, h - a / 2 + .5, -1.78); k.caja(w * .5, a * .5, 3, 'mate', 0, h - a / 2, 2.8, .2); },
  'atem-mini': (k, w, p, h) => mezclador(k, w, p, h, 2, 6), 'atem-mini-pro': (k, w, p, h) => mezclador(k, w, p, h, 3, 8), 'atem-mini-extreme': (k, w, p, h) => mezclador(k, w, p, h, 4, 13), 'roland-v-8hd': (k, w, p, h) => mezclador(k, w, p, h, 4, 10, true), 'rgblink-mini-pro': (k, w, p, h) => { mezclador(k, w, p, h, 3, 7, true); k.caja(w * .26, .3, p * .34, 'pantalla', w * .3, h * .9, p * .24, 0, [-.32, 0, 0]); },
  'hollyland-mars-400s': (k, w, p, h) => cajita(k, w, p, h, 2), 'hollyland-pyro-s': (k, w, p, h) => cajita(k, w, p, h, 2), 'accsoon-cineeye-2s': (k, w, p, h) => cajita(k, w, p, h, 4), 'dji-sdr-transmission': (k, w, p, h) => cajita(k, w, p, h, 2), 'teradek-bolt-6': (k, w, p, h) => { cajita(k, w, p, h, 4); k.caja(w * 1.01, h * .12, p * .5, 0x3f9b5a, 0, h * .8, 0, 0); },
  'dji-rs4': gimbal, 'dji-rs4-pro': (k, w, p, h) => { gimbal(k, w, p, h); k.cy(2.3, 2.3, h * .04, h * .08, 0xb3202a); }, 'zhiyun-crane-4': (k, w, p, h) => { gimbal(k, w, p, h); k.barra([0, h * .42, 3], [0, h * .3, p * .5], 1.2, 'goma'); k.barra([0, h * .3, p * .5], [0, h * .08, p * .5], 1.4, 'goma'); },
  'slider-80': (k, w, p, h) => riel(k, w, p, h), 'edelkrone-sliderplus': (k, w, p, h) => riel(k, w, p, h, true),
  'dolly-pista': (k, w, p, h) => { for (const b of [-1, 1]) k.barra([-w / 2, 3, b * p * .42], [w / 2, 3, b * p * .42], 1.8, 'aluminio'); for (let i = 0; i < 7; i++) k.caja(5, 1.6, p, 'mate', (i / 6 - .5) * (w - 8), .9, 0, .2); k.caja(p * 1.1, 3, p * .94, 'madera', -w * .1, 15, 0, .1); for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-5, 5]) k.cz(3.4, 3.4, b * p * .42 - 1.6, b * p * .42 + 1.6, 0x2c56a8, -w * .1 + a * p * .42 + d, 8, 18); k.barra([-w * .1 + p * .5, 15, -p * .3], [-w * .1 + p * .5, h, -p * .3], 1.2, 'acero').scale.y = 1; k.cy(5, 6, 16.5, h, 'negro', -w * .1); },
  'jib-grua': (k, w, p, h) => { trip(k, w * .95, h * .62, true); const y = h * .66; for (const d of [0, 6]) k.barra([0, y + d + (h - y) * .9, -110], [0, y + d - 10, 62], 1.7, 'negro'); k.cy(3, 3, h * .62, y + 8, 'mate'); for (const a of [-1, 1]) k.cx(9, a * 3, a * 8, 'goma', y - 7, 60); k.caja(8, 2, 12, 'plata', 0, h - 3, -113, .2); k.caja(12, 8, 6, 'negro', 0, h + 2.5, -113, .2); k.cz(3.4, 3.4, -126, -116, 'mate', 0, h + 2.5); },
  'tripode-video': (k, w, p, h) => trip(k, w / 2, h, true), 'sachtler-flowtech': (k, w, p, h) => { trip(k, w / 2, h, false); k.cy(4.4, 4.4, h - 21, h - 18, 0x2c56a8); },
  'teleprompter-glide': (k, w, p, h) => tele(k, w, p, h), 'teleprompter-elgato': (k, w, p, h) => tele(k, w, p, h, true),
  'mesa-tethering': (k, w, p, h) => { k.caja(w, 1.6, p, 'negro', 0, h - .8, 0, .2); k.caja(w * .3, 5, 12, 'mate', 0, h - 4, 0, .2); k.cy(1.6, 1.6, 34, h - 3, 'aluminio'); k.cy(2.1, 2.1, 20, h * .6, 'aluminio'); k.cy(2.8, 2.8, h * .58, h * .62, 'negro'); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; k.barra([0, 40, 0], [Math.sin(a) * 40, 1, Math.cos(a) * 40], 1.2, 'aluminio'); k.barra([0, 22, 0], [Math.sin(a) * 22, 19, Math.cos(a) * 22], .8, 'aluminio'); } k.cy(2.8, 2.8, 20, 24, 'negro'); },
  laptop: (k, w, p, h) => { k.caja(w, 1.5, p * .94, 'aluminio', 0, .75, -p * .03, .3); k.caja(w * .84, .2, p * .4, 'oscuro', 0, 1.5, p * .1, 0); for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) k.caja(w * .058, .12, p * .062, 'mate', (j / 11 - .5) * w * .77, 1.64, p * (-.06 + i * .078), 0); k.caja(w * .34, .16, p * .24, 'grisClaro', 0, 1.5, -p * .3, 0); const a = h - 1.4; k.caja(w, a, .8, 'aluminio', 0, h - a / 2, p * .42, .12); viva(k, w * .95, a * .9, 0, h - a / 2 + .2, p * .42 - .42); },
  'rode-ntg5-boom': (k, w, p, h) => { k.barra([-w / 2 + 14, h - 8, 0], [w * .46, h * .72, 0], 1.2, 'mate'); k.barra([-w * .1, h * .905, 0], [w * .46, h * .72, 0], 1.6, 'negro'); k.barra([w * .3, h * .772, 0], [w * .46, h * .72, 0], 2.1, 'goma'); k.cx(4.6, -w / 2, -w / 2 + 30, 'telaGris', h - 14, 0, 28); k.esfera(4.6, 'telaGris', -w / 2, h - 14, 0); k.esfera(4.6, 'telaGris', -w / 2 + 30, h - 14, 0); k.aro(5, .5, 'goma', -w / 2 + 15, h - 13, 0); k.cy(1.5, 1.9, 0, h * .77, 'acero', w * .28); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; k.barra([w * .28, 40, 0], [w * .28 + Math.sin(a) * 40, 1, Math.cos(a) * 40], 1.1, 'acero'); } k.caja(5, 5, 5, 'negro', w * .28, h * .78, 0, .2); },
  'rode-wireless-pro': (k, w, p, h) => lavalier(k, w, p, h, 'negro'), 'dji-mic-2': (k, w, p, h) => lavalier(k, w, p, h, 'acero'),
  'sennheiser-mke-600': micro,
  'zoom-f3': (k, w, p, h) => { k.caja(w, h, p, 'mate', 0, h / 2, 0, .12); k.caja(w * .5, h * .44, .1, 'pantalla', 0, h * .58, -p / 2 - .03, 0); for (const a of [-1, 1]) k.cx(h * .24, a > 0 ? w / 2 : -w / 2 - .4, a > 0 ? w / 2 + .4 : -w / 2, 'acero', h / 2, 0); for (let i = 0; i < 4; i++) k.caja(w * .12, h * .12, .3, i ? 'gris' : 0xc3202a, (i / 3 - .5) * w * .6, h * .18, -p / 2 - .05, .2); },
  'zoom-h6': (k, w, p, h) => { k.caja(w, h * .7, p, 'negro', 0, h * .35, 0, .14); k.caja(w * .6, h * .18, .1, 'pantalla', 0, h * .3, -p / 2 - .03, 0); for (let i = 0; i < 4; i++) k.estria(w * .09, -p / 2 - .5, -p / 2, 'plata', 14, 'z', (i / 3 - .5) * w * .7, h * .47); k.caja(w * .12, h * .04, .3, 0xc3202a, 0, h * .13, -p / 2 - .05, .2); k.caja(w * .8, h * .06, p * .8, 'mate', 0, h * .72, 0, .2); for (const a of [-1, 1]) { const m = k.cy(w * .13, w * .13, h * .76, h * .98, 'acero', a * w * .14); m.rotation.z = a * .5; } for (const a of [-1, 1]) k.barra([a * w * .4, h * .74, 0], [a * w * .34, h, 0], .25, 'plata'); }
};
function estudioMon(k, w, p, h, t) { k.caja(w, h * .9, p * .7, t === 2 ? 'mate' : 'negro', 0, h * .55, 0, .06); viva(k, w * .93, h * .74, 0, h * .6, -p * .35 - .06); for (let i = 0; i < 8; i++) k.caja(w * .035, h * .03, .4, i ? 'gris' : 0x2fa050, (i / 7 - .5) * w * .6, h * .155, -p * .36, .2); k.rejillas(8, w * .5, h * .4, 0, h * .55, p * .36, 'z'); for (const a of [-1, 1]) { k.caja(2, h * .12, p * 1.6, 'negro', a * w * .38, h * .06, 0, .2); if (t === 2) k.caja(1.4, h * .92, p * .82, 'acero', a * (w / 2 - .3), h * .55, 0, .2); } }
function riel(k, w, p, h, corto) { const y = h * .42; for (const b of [-1, 1]) k.cx(corto ? 1 : 1.2, -w / 2 + 3, w / 2 - 3, corto ? 'negro' : 'mate', y, b * p * .3); for (const a of [-1, 1]) { k.caja(4, h * .36, p, 'negro', a * (w / 2 - 2), y, 0, .2); for (const b of [-1, 1]) { k.barra([a * (w / 2 - 2), y, b * p * .4], [a * (w / 2 + 1), .8, b * p * .7], .7, 'acero'); k.esfera(1.2, 'goma', a * (w / 2 + 1), 1, b * p * .7, 1, .8, 1, 10); } } k.caja(p * 1.1, h * .26, p * .94, corto ? 'gris' : 'negro', -w * .1, y + h * .2, 0, .14); k.cy(p * .28, p * .3, y + h * .3, h, 'plata', -w * .1); k.cy(1, 1, y - 1, y + 2, 0xc3202a, w * .5 - 2); }
function tele(k, w, p, h, chico) { k.caja(w, 1.6, p * .8, 'negro', 0, h * .12, 0, .2); const m = chico ? .8 : .7; viva(k, w * m, p * .5, 0, h * .12 + 1, -p * .1).rotation.set(-PI / 2, 0, 0); for (const a of [-1, 1]) k.barra([a * w * .46, h * .12, -p * .3], [a * w * .46, h * .9, p * .28], .8, 'negro'); const L = Math.hypot(h * .78, p * .58), v = k.caja(w * .9, L, .5, 'cristal', 0, h * .51, -p * .01, 0); v.rotation.x = Math.atan2(p * .58, h * .78); const T = k.T, s = new T.BufferGeometry(); const y0 = h * .14, y1 = h * .97, z0 = -p * .3, z1 = p * .3, zb = p / 2; s.setAttribute('position', new T.Float32BufferAttribute([-w * .48, y1, z1, w * .48, y1, z1, -w * .34, h * .8, zb, w * .34, h * .8, zb, -w * .48, y0, z0, w * .48, y0, z0, -w * .34, h * .2, zb, w * .34, h * .2, zb], 3)); s.setIndex([0, 1, 3, 0, 3, 2, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3, 4, 6, 7, 4, 7, 5]); const g = s.toNonIndexed(); g.computeVertexNormals(); k.pon(g, 'tela2'); k.caja(6, h * .12, 6, 'mate', 0, h * .06, 0, .2); k.caja(w * .98, 1.2, 1.2, 'negro', 0, h - .6, p * .3, .2); }
function lavalier(k, w, p, h, mat) { const a = h * .6; k.caja(w * .86, a, p * .74, mat, 0, a / 2, 0, .3); k.caja(w * .5, a * .3, .05, 'pantalla', 0, a * .6, -p * .375, 0); k.caja(w * .2, a * .05, .06, 0x39b36a, -w * .22, a * .22, -p * .376, 0); k.cz(.22, .22, -p * .4, -p * .36, 'gris', w * .22, a * .22, 14); k.caja(w * .34, a * .82, p * .12, 'acero', 0, a * .5, p * .5, .3); k.caja(w * .34, a * .12, p * .2, 'acero', 0, a * .93, p * .42, .3); k.caja(.1, a * .14, p * .24, 'oscuro', w * .432, a * .3, 0, 0);
  const R = w * .23, y0 = h - R * 1.22; k.cy(w * .14, w * .14, a - .05, y0, 'negro', 0, 0, 18); k.esfera(R * .78, 'goma', 0, y0, 0, 1, 1, 1, 16); for (let i = 0; i < 260; i++) { const y = 1 - 2 * (i + .5) / 260, q = Math.sqrt(1 - y * y), t = i * 2.39996, l = R * (1.02 + .2 * ((i * 37) % 11) / 11), d = [Math.cos(t) * q, y, Math.sin(t) * q], g = new k.T.ConeGeometry(R * .1, l - R * .6, 4); const m = k.pon(g, i % 4 ? 'negro' : 'gris', d[0] * (l + R * .6) / 2, y0 + d[1] * (l + R * .6) / 2, d[2] * (l + R * .6) / 2); m.quaternion.setFromUnitVectors(new k.T.Vector3(0, 1, 0), new k.T.Vector3(...d).applyAxisAngle(new k.T.Vector3(0, 0, 1), .25 * Math.sin(i))); } }
const FAMILIAS = { mesa: 'mesa-generica', asiento: 'banco-pose', respaldo: 'silla', estante: 'estante', cama: 'cama', planta: 'planta-grande' };
/** Mueble por id; si no tiene modelo propio, por familia; si tampoco, null (la escena usa el genérico). */
function mueble(THREE, d) {
  const apple = /^apple-/.test(d.id || ''), f = apple ? (k, w, p, h) => { // Apple box: triplay con asas ovaladas
    cajon(k, w, p, h, 'madera', .03); for (const q of [.16, .5, .84]) { const a = h > 8 ? 1.6 : h * .14; if (h > 4) k.caja(w + .06, .12, p + .06, 'maderaOscura', 0, a * (q + .1), 0, 0), k.caja(w + .06, .12, p + .06, 'maderaOscura', 0, h - a * (q + .1), 0, 0); } const l = [w, h, p].sort((a, b) => b - a); if (l[2] < 8) return; const v = h > w ? [0, h, p] : [w, h, p], asa = (x, y, z, ry, gir) => { const s = new k.T.CapsuleGeometry(1.7, 8.5, 4, 14); const m = k.pon(s, 'oscuro', x, y, z); m.rotation.set(0, ry, gir); m.scale.z = .12; };
    if (h > w) { for (const b of [-1, 1]) asa(0, h * .82, b * p / 2, 0, PI / 2); } else for (const a of [-1, 1]) { const m = k.pon(new k.T.CapsuleGeometry(1.7, 8.5, 4, 14), 'oscuro', a * w / 2, h / 2, 0); m.rotation.x = PI / 2; m.scale.x = .12; } }
    : d.id === 'cubo-acrilico-30' ? (k, w, p, h) => { const g = .5; for (const a of [-1, 1]) { k.caja(g, h, p, 'acrilico', a * (w / 2 - g / 2), h / 2, 0, 0); k.caja(w, h, g, 'acrilico', 0, h / 2, a * (p / 2 - g / 2), 0); } k.caja(w, g, p, 'blanco', 0, h - g / 2, 0, 0); } : MUEBLES[d.id] || MUEBLES[FAMILIAS[d.familia]];
  if (!f) return null;
  return modelo(THREE, ['f', d.id || d.familia, d.ancho, d.prof, d.alto].join(':'), k => { f(k, +d.ancho, +d.prof, +d.alto); });
}

/* ================= Soportes y piezas del set ================= */
const pataPie = (k, x, z, yA, yB, R, a, mat) => { // pata de pie de luz: tirante arriba, refuerzo abajo y regatón
  const q = t => [x + Math.sin(a) * (2.4 + (R - 2.4) * t), yA * (1 - t) + 1.2 * t, z + Math.cos(a) * (2.4 + (R - 2.4) * t)], m = q(.52), lat = [Math.cos(a) * .55, 0, -Math.sin(a) * .55];
  for (const s of [-1, 1]) k.barra([q(0)[0] + lat[0] * s, yA, q(0)[2] + lat[2] * s], [q(1)[0] + lat[0] * s * .6, 1.4, q(1)[2] + lat[2] * s * .6], .62, mat, 8); for (const s of [-1, 1]) k.barra([x + Math.sin(a) * 2.2 + lat[0] * 1.6 * s, yB, z + Math.cos(a) * 2.2 + lat[2] * 1.6 * s], [m[0] + lat[0] * 1.6 * s, m[1], m[2] + lat[2] * 1.6 * s], .45, mat, 6);
  k.barra([m[0] - lat[0] * 2.4, m[1], m[2] - lat[2] * 2.4], [m[0] + lat[0] * 2.4, m[1], m[2] + lat[2] * 2.4], .35, 'acero', 8); k.esfera(1.5, 'goma', ...q(1), 1, .85, 1, 12);
};
const collar = (k, x, y, z, R, a = 0) => { k.cy(R * 1.5, R * 1.5, y - 2.6, y + 1.6, 'negro', x, z, 20); k.cy(R * 1.3, R * 1.5, y + 1.6, y + 2.3, 'mate', x, z, 20); k.perilla(x + Math.cos(a) * R * 1.35, y - .4, z - Math.sin(a) * R * 1.35, 1.7, a); };
const saco = (k, x, y, z, g = 0) => { const t = new Kit(k.T); for (const s of [-1, 1]) { t.funda([[-9, 0, .8, 3], [-7, 0, 3.4, 6], [0, -.6, 4.3, 7.2], [7, 0, 3.4, 6], [9, 0, .8, 3]], 'arena', 2.6, 18, 3).position.set(s * 5.2, -7, 0); t.g.children[t.g.children.length - 1].rotation.z = s * PI / 2 * .92; } t.caja(11, .9, 5, 'arena', 0, 2.6, 0, .4); t.asa(-3, 3, 2.6, 4, 0, .6, 'naranja'); t.g.position.set(x, y, z); t.g.rotation.y = g; k.g.add(t.g); };
const SOPORTES = {
  pie(k, alto) {
    const yA = Math.min(46, alto * .5), yB = 11, R = 40, n = alto > 150 ? 3 : alto > 85 ? 2 : 1, cortes = [0, ...Array.from({ length: n - 1 }, (_, i) => yA + 6 + (alto - yA - 6) * (i + 1) / n), alto - 3.5], rad = [1.75, 1.45, 1.15];
    for (let i = 0; i < n; i++) k.cy(rad[i], rad[i], i ? cortes[i] - 6 : 4, cortes[i + 1], 'satinado', 0, 0, 20); for (let i = 1; i < n; i++) collar(k, 0, cortes[i], 0, rad[i - 1], i * .7);
    k.cy(2.5, 2.5, yA - 2, yA + 2.6, 'negro', 0, 0, 20); k.perilla(2, yA + .6, 0, 1.7, -.4); k.cy(2.4, 2.4, yB - 1.8, yB + 1.8, 'negro', 0, 0, 20); k.cy(2, 1.7, 2.6, 4.4, 'goma', 0, 0, 16); for (let i = 0; i < 3; i++) pataPie(k, 0, 0, yA, yB, R, i * PI * 2 / 3, 'satinado'); espiga(k, 0, alto, 0);
  },
  cstand(k, alto) {
    const z = 45, h = alto + 10; // base de tortuga: tres patas dobladas a distinta altura
    for (const [a, y] of [[0, 21], [2.09, 15], [4.19, 9]]) { const e = [Math.sin(a), Math.cos(a)]; k.barra([0, y, z], [e[0] * 13, y, z + e[1] * 13], 1.25, 'cromado', 12); k.esfera(1.25, 'cromado', e[0] * 13, y, z + e[1] * 13, 1, 1, 1, 12); k.barra([e[0] * 13, y, z + e[1] * 13], [e[0] * 37, 2, z + e[1] * 37], 1.25, 'cromado', 12); k.cy(1.8, 1.8, 0, 2.6, 'goma', e[0] * 37.5, z + e[1] * 37.5, 14); k.cy(2.6, 2.6, y - 2, y + 2, 'cromado', 0, z, 20); }
    k.cy(1.75, 1.75, 5, h * .48, 'cromado', 0, z, 22); k.cy(1.45, 1.45, h * .48, h * .76, 'cromado', 0, z, 22); k.cy(1.15, 1.15, h * .76, h, 'cromado', 0, z, 22); for (const [q, R] of [[.48, 1.75], [.76, 1.45]]) { k.cy(R * 1.4, R * 1.4, h * q - 4, h * q, 'cromado', 0, z, 20); k.cx(.5, R, R + 2.6, 'acero', h * q - 2, z, 10); k.caja(.9, 3.4, 1.1, 'cromado', R + 2.8, h * q - 2, z, .35); }
    const ya = alto + 6; k.cx(3.4, -2.2, 2.2, 'cromado', ya, z, 28); k.cx(3.5, -.35, .35, 'oscuro', ya, z, 28); k.cx(1, 2.2, 4.4, 'acero', ya, z, 12); k.caja(1.1, 8, 1.5, 'negro', 5, ya - 1.8, z, .4); // cabeza de pinza
    k.barra([0, ya + 1.9, z + 9], [0, alto - 1.5, -4], .8, 'cromado', 12); k.cx(2.3, -1.6, 1.6, 'cromado', alto - 1, -2, 24); k.cx(.7, 1.6, 3, 'acero', alto - 1, -2, 10); k.caja(.8, 5, 1, 'negro', 3.4, alto - 2, -2, .4); espiga(k, 0, alto, 0); saco(k, 0, 22, z + 9, 0);
  },
  boom(k, alto) {
    const z = 140, hb = alto + 25; for (let i = 0; i < 3; i++) pataPie(k, 0, z, 40, 10, 50, i * PI * 2 / 3, 'satinado'); k.cy(2.2, 2.2, 4, hb * .5, 'satinado', 0, z, 20); k.cy(1.8, 1.8, hb * .48, hb * .78, 'satinado', 0, z, 20); k.cy(1.45, 1.45, hb * .76, hb - 4, 'satinado', 0, z, 20); collar(k, 0, hb * .5, z, 2.2); collar(k, 0, hb * .78, z, 1.8, .8); k.cy(3, 3, 38, 43, 'negro', 0, z, 20); k.cy(2.8, 2.8, 8, 12, 'negro', 0, z, 20);
    const A = [0, alto, 0], B = [0, hb, z], C = [0, hb + 18, z + 70 + 18 * .6]; k.barra(A, B, 1.35, 'satinado', 16); k.barra([0, hb - 25 * .28, z * .72], C, 1.75, 'satinado', 16); // pluma en dos tramos
    k.caja(5, 7, 6, 'negro', 0, hb - 1, z, .25); k.perilla(2.4, hb, z, 2.4); k.perilla(1.6, hb - 25 * .28, z * .72, 1.6); k.cy(1, 1, hb + 15, hb + 19, 'acero', 0, z + 78, 12); k.aro(2, .35, 'acero', 0, hb + 12.5, z + 79, 18); saco(k, 0, hb + 6, z + 79, PI / 2); espiga(k, 0, alto, 0); saco(k, 0, 24, z + 10, 0);
  },
  tripode(k, alto) {
    const yc = alto * .78, R = Math.min(58, alto * .4), Y = t => yc - 3 - (yc - 4.2) * t; for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + PI, q = t => [Math.sin(a) * (4 + (R - 4) * t), Y(t), Math.cos(a) * (4 + (R - 4) * t)]; k.barra(q(0), q(.42), 1.55, 'satinado', 16); k.barra(q(.4), q(.73), 1.25, 'satinado', 16); k.barra(q(.71), q(.985), .98, 'satinado', 16); for (const [t, g] of [[.415, 1.9], [.725, 1.6]]) { k.barra(q(t - .022), q(t + .03), g, 'goma', 14); k.barra(q(t - .026), q(t - .02), g * 1.06, 'acero', 14); } k.barra(q(.06), q(.3), 1.95, 'goma', 16); k.esfera(1.5, 'goma', ...q(1), 1, .9, 1, 12); k.cz(2, 2, -1.4, 1.4, 'negro', 0, 0, 18).position.set(Math.sin(a) * 3.6, yc - 1.6, Math.cos(a) * 3.6); }
    k.cy(3.6, 4.6, yc - 4, yc + 1, 'negro', 0, 0, 24); k.cy(1.45, 1.45, yc - 22, alto - 11, 'satinado', 0, 0, 18); k.cy(2.2, 2.2, yc + 1, yc + 4, 'negro', 0, 0, 20); k.perilla(1.8, yc + 2.4, 0, 1.4, .6); k.barra([0, yc - 22, 0], [0, yc - 24.5, 0], .7, 'acero', 8);
    k.cy(2.9, 2.9, alto - 12, alto - 10.4, 'mate', 0, 0, 28); k.cy(2.6, 2.4, alto - 10.4, alto - 5.4, 'negro', 0, 0, 28); k.esfera(2.1, 'cromo', 0, alto - 5, 0, 1, 1, 1, 24); k.perilla(2.2, alto - 8, 0, 1.7, .3); k.perilla(2.2, alto - 8.6, 0, 1.2, 2.4); k.cy(1.5, 1.5, alto - 3.8, alto - 2.4, 'negro', 0, 0, 18); k.caja(4.6, 1, 5.6, 'negro', 0, alto - 1.9, 0, .2); k.caja(3.9, .7, 5, 'mate', 0, alto - 1.1, 0, .2); k.cx(.6, 2.3, 3.4, 'acero', alto - 1.8, 0, 12); // cabeza de bola y placa
  },
  techo(k, alto, techo) { const t = Math.max(alto + 10, techo || alto + 60); for (const a of [-1, 1]) k.caja(90, .5, 2.4, 'aluminio', 0, t - 1.4 + a * 1.1, 0, 0); k.caja(90, 2, .6, 'aluminio', 0, t - 1.4, 0, 0); k.caja(9, 3, 7, 'negro', 0, t - 4, 0, .2); for (const x of [-3, 3]) for (const z of [-1.8, 1.8]) k.cz(1, 1, z - .5, z + .5, 'mate', x, t - 2.2, 14); const y0 = alto + 5, n = Math.max(2, Math.round((t - 6 - y0) / 18)), h = (t - 6 - y0) / n; for (let i = 0; i < n; i++) for (const a of [-1, 1]) { k.barra([a * 6, y0 + i * h, a * .5], [-a * 6, y0 + (i + 1) * h, a * .5], .5, 'acero', 8); k.cz(.55, .55, -1, 1, 'negro', a * 6, y0 + i * h, 10); } k.caja(13, 1.6, 2.6, 'negro', 0, y0 - .4, 0, .2); k.cy(1.4, 1.4, alto, y0, 'negro'); espiga(k, 0, alto, 0); }
};
/** Espiga de 16 mm donde entra la luz. */
const espiga = (k, x, y, z) => { k.cy(1.5, 1.5, y - 4.2, y - 3.2, 'negro', x, z, 18); k.cy(.8, .8, y - 3.4, y - .6, 'plata', x, z, 18); k.cy(.95, .95, y - .9, y, 'plata', x, z, 18); };
const ULT_SOP = [];
/** Soporte de alto «alto» (cm); mismas referencias que la escena: la cabeza en (0, alto, 0) y «atrás» es +Z. null = usar el simple. */
function soporte(THREE, tipo, alto, techo) {
  if (!SOPORTES[tipo] || alto < (tipo === 'tripode' ? 45 : 32)) return null; const a = Math.round(alto), cl = `s:${tipo}:${a}:${tipo === 'techo' ? Math.round(techo || 0) : 0}`, i = ULT_SOP.indexOf(cl); if (i >= 0) ULT_SOP.splice(i, 1); ULT_SOP.push(cl); if (ULT_SOP.length > 40) olvidar(THREE, ULT_SOP.shift());
  return modelo(THREE, cl, k => { SOPORTES[tipo](k, a, techo); });
}
/** Porta fondo: dos pies, travesaño, rollo de papel y pinzas. w = ancho del papel. */
function portafondo(THREE, w, alto = 280) {
  return modelo(THREE, `pf:${Math.round(w)}:${alto}`, k => {
    for (const s of [-1, 1]) { const x = s * (w / 2 + 9), t = new Kit(THREE); SOPORTES.pie(t, alto - 1); t.g.position.set(x, 0, 6); t.g.rotation.y = s * .5; k.g.add(t.g); k.caja(2.4, 5, 3, 'negro', x, alto, 6, .25); k.cz(2.1, 2.1, 4.6, 7.4, 'negro', x, alto + 1.5, 20); k.cz(3.4, 3.4, 5.6, 6.4, 'naranja', s * (w / 2 - 4), alto - 8, 4).scale.set(.001, .001, .001);
      const p = new Kit(THREE); for (const q of [-1, 1]) { p.caja(1.5, 7, .5, 'naranja', 0, 2.6, q * .95, .3, [q * -.16, 0, 0]); p.caja(1.5, 4, .5, 'naranja', 0, -2.6, q * .75, .3, [q * .22, 0, 0]); } p.cx(.8, -.9, .9, 'acero', 0, 0, 14); p.g.position.set(s * (w / 2 - 6), alto - 9, 6); k.g.add(p.g); }
    k.cx(1.5, -w / 2 - 14, w / 2 + 14, 'satinado', alto, 6, 18); k.cx(4.4, -w / 2, w / 2, 'papel', alto, 6, 40); k.cx(2.9, -w / 2 - 4, w / 2 + 4, 'carton', alto, 6, 30); for (const s of [-1, 1]) k.cx(3.1, s > 0 ? w / 2 + 4 : -w / 2 - 4.6, s > 0 ? w / 2 + 4.6 : -w / 2 - 4, 'carton', alto, 6, 30);
  });
}
/** Reflector plegable 5 en 1: tela tensa, aro de acero forrado y portarreflector. La cara blanca mira a −Z. r = radio. */
function reflector(THREE, r) {
  return modelo(THREE, 'r:' + Math.round(r), k => {
    const T = k.T, cara = (d, mat) => { const g = new T.CircleGeometry(r * .985, 64, 0, PI * 2), p = g.attributes.position; return k.pon(g, mat, 0, 0, d, 0, d < 0 ? PI : 0, 0); }; cara(-.25, 'lona'); cara(.25, 'plateado'); const a = k.pon(new T.TorusGeometry(r, .75, 10, 90), 'tela'), q = a.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const t = Math.atan2(q.getY(i), q.getX(i)); q.setZ(i, q.getZ(i) + Math.sin(t * 2 + .6) * r * .012); } a.geometry.computeVertexNormals();
    k.barra([0, -r - 10, 1.8], [0, r + 4, 1.8], .85, 'satinado', 14); for (const y of [r + 1.6, -r - 1.6]) { k.caja(3.4, 3, 4, 'negro', 0, y, .4, .3); k.caja(1.2, 4.4, 1, 'goma', 0, y - Math.sign(y) * 2, -1.5, .4); } k.caja(4, 5, 4, 'negro', 0, -r * .25, 2, .25); k.perilla(1.8, -r * .25, 2, 1.4); k.funda([[-2.6, 0, .5, .5], [-1.6, 0, 1, 1], [0, 0, 1.1, 1.1]], 'arena', 2.2, 12, 3).position.set(r * .72, -r * .74, .4);
  });
}
/** Bandera difusora: marco de aluminio con esquineros y tela con ojillos. r = medio lado. */
function difusor(THREE, r) {
  return modelo(THREE, 'd:' + Math.round(r), k => {
    k.plano(2 * r - 1, 2 * r - 1, 'seda2', 0, 0, 0); for (const s of [-1, 1]) { k.cx(1.2, -r, r, 'aluminio', s * r, 0, 16); k.barra([s * r, -r, 0], [s * r, r, 0], 1.2, 'aluminio', 16); for (const t of [-1, 1]) { k.caja(3.6, 3.6, 3, 'negro', s * r, t * r, 0, .25); k.cz(.7, .7, -1.7, 1.7, 'acero', s * r, t * r, 12); } }
    for (let i = 1; i < 8; i++) for (const s of [-1, 1]) { const q = -r + i * r / 4; k.barra([q, s * (r - 3), -.2], [q, s * (r + .4), 0], .22, 'blanco', 5); k.barra([s * (r - 3), q, -.2], [s * (r + .4), q, 0], .22, 'blanco', 5); k.aro(.6, .18, 'acero', q, s * (r - 3), -.15, 12); k.aro(.6, .18, 'acero', s * (r - 3), q, -.15, 12); }
    k.caja(5, 6, 3.4, 'negro', 0, -r, 0, .25); k.perilla(2.4, -r, 0, 1.6); k.cy(1.4, 1.4, -r - 9, -r - 2, 'negro');
  });
}
/** Ventana de aluminio con dos hojas, jaladeras, alféizar y marco de pared. */
function ventana(THREE, w, color, h = 130) {
  return modelo(THREE, 'v:' + Math.round(w), k => {
    k.plano(w, h, 'emisor', 0, 0, 1.2); for (const s of [-1, 1]) { k.caja(w + 12, 5, 9, 'blanco', 0, s * (h / 2 + 2.5), 3, .08); k.caja(5, h + 10, 9, 'blanco', s * (w / 2 + 2.5), 0, 3, .08); }
    for (const [s, z] of [[-1, -.6], [1, .6]]) { const x = s * w / 4, a = w / 2 + 2; for (const q of [-1, 1]) { k.caja(3.6, h, 2, 'aluminio', x + q * (a / 2 - 1.8), 0, z - .6, .12); k.caja(a, 3.6, 2, 'aluminio', x, q * (h / 2 - 1.8), z - .6, .12); } k.caja(1, 9, 1.4, 'negro', s * 2.4, 0, z - 2, .4); }
    k.caja(w + 22, 2.6, 18, 'blanco', 0, -h / 2 - 6, -4, .25); k.caja(w + 14, .5, 3, 'acero', 0, -h / 2 + .4, -.6, 0);
  }, color);
}
raiz.LightingDiagramModelos = { luz, modificador, accesorio, soporte, portafondo, reflector, difusor, ventana, modelo, olvidar, fundir, Kit, material: M, mueble, calidadVidrio, refleja, fuerzaReflejo };
})(typeof window !== 'undefined' ? window : globalThis);
