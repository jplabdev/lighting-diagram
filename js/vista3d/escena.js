/*!
 * lighting-diagram — vista 3D del esquema (three.js, figuras simples).
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Script clásico: usa window.THREE (vendor/three.min.js), que el editor carga solo al abrir el 3D.
 * Classic script: uses window.THREE (vendor/three.min.js), loaded by the editor on first 3D use.
 *
 * Ejes: el esquema usa x (ancho), y (largo, hacia abajo en la planta) y z (altura) en cm.
 * three.js usa Y hacia arriba, así que (x, y, z) del esquema → (x, z, y) en la escena.
 * Axes: diagram (x, y, z) in cm → three.js (x, z, y), since three.js is Y-up.
 *
 * Partes:
 *   construir(THREE, doc, info)  → THREE.Group con la sala y los elementos. Sin GPU: se prueba en node.
 *   crear(contenedor, opciones)  → visor con renderer, órbita, selección con clic y redibujo bajo demanda.
 * El editor pasa info(it) con lo que ya calcula para la planta: tipo de figura, color, haz, ángulo de visión.
 */
(function (raiz) {
'use strict';

const rad = g => g * Math.PI / 180;
const COL = { cuerpo: 0x2b2f36, claro: 0xf4f5f7, metal: 0x8b93a1, piel: 0xe9d6c0, fondo: 0xc7ccd4, mueble: 0xb9a58c,
  piso: 0xeef0f3, pared: 0xdfe3e8, linea: 0xc9ced6, sel: 0xf2a900, camara: 0x4b7fb5 };

/* ---------- Texturas generadas (sin archivos): concreto, madera, tela, papel y pintura ----------
   Se dibujan una vez en un <canvas> y se reutilizan. En node (pruebas) no hay canvas: se usan colores lisos. */
const TEX = {};
function lienzo(n, dibujar) {
  const d = raiz.document; if (!d || !d.createElement) return null;
  const c = d.createElement('canvas'); c.width = c.height = n; const x = c.getContext && c.getContext('2d'); if (!x) return null;
  dibujar(x, n); return c;
}
function ruido(x, n, base, var_, puntos) {
  x.fillStyle = base; x.fillRect(0, 0, n, n);
  for (let i = 0; i < puntos; i++) { const v = (Math.random() - .5) * var_; x.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; x.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 2, 1 + Math.random() * 2); }
}
const DIBUJOS = {
  // Manchas suaves (degradados) dibujadas también corridas ±n para que la textura se repita sin cortes.
  concreto: (x, n) => { ruido(x, n, '#d9dbde', .12, 9000);
    for (let i = 0; i < 26; i++) { const cx = Math.random() * n, cy = Math.random() * n, r = 20 + Math.random() * 60, a = .015 + Math.random() * .025;
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { const g = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx + dx - r, cy + dy - r, 2 * r, 2 * r); } } },
  madera: (x, n) => { x.fillStyle = '#b28d64'; x.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y++) { const o = Math.sin(y * .05) * 6 + Math.sin(y * .013) * 14; for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(90,58,30,${.05 + Math.random() * .08})`; x.fillRect((k * n / 14 + o + Math.random() * 3) % n, y, 1.5, 1); } } ruido(x, n, 'rgba(0,0,0,0)', .08, 3000); },
  tela: (x, n) => { x.fillStyle = '#808080'; x.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 2) { x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(i, 0, 1, n); x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, i, n, 1); } ruido(x, n, 'rgba(0,0,0,0)', .1, 2500); },
  papel: (x, n) => { ruido(x, n, '#bfbfbf', .05, 6000); },
  pintura: (x, n) => { ruido(x, n, '#e6e8eb', .05, 5000); }
};
/* Texturas reales (texturas/texturas.js, CC0) si están cargadas; si no, las generadas de arriba.
   Cada combinación (material, mapa, repetición) se crea una sola vez: redibujar no las vuelve a subir a la GPU. */
const NOMBRE_REAL = { concreto: 'concreto', madera: 'madera', tela: 'tela', papel: 'papel', pintura: 'yeso' };
const IMG = {}, CACHE_TEX = {};
let alCargarTextura = null; // el visor pide redibujar cuando termina de cargar una imagen
function imagenReal(nombre, mapa) {
  const datos = raiz.LightingDiagramTexturas && raiz.LightingDiagramTexturas[nombre] && raiz.LightingDiagramTexturas[nombre][mapa];
  if (!datos || !raiz.Image) return null;
  const k = nombre + ':' + mapa;
  if (!IMG[k]) {
    const img = new raiz.Image(), reg = IMG[k] = { img, ok: false, espera: [] };
    img.onload = () => { reg.ok = true; reg.espera.forEach(t => { t.needsUpdate = true; }); reg.espera = []; if (alCargarTextura) alCargarTextura(); };
    img.src = datos;
  }
  return IMG[k];
}
function texturaCache(THREE, clave, crear) { return clave in CACHE_TEX ? CACHE_TEX[clave] : (CACHE_TEX[clave] = crear()); }
function prepararTex(THREE, t, rx, ry, srgb) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function texReal(THREE, nombre, mapa, rx, ry) {
  const reg = imagenReal(nombre, mapa); if (!reg) return null;
  return texturaCache(THREE, `r:${nombre}:${mapa}:${rx.toFixed(4)}:${ry.toFixed(4)}`, () => {
    const t = prepararTex(THREE, new THREE.Texture(reg.img), rx, ry, mapa === 'color');
    if (reg.ok) t.needsUpdate = true; else reg.espera.push(t);
    return t;
  });
}
function texGenerada(THREE, nombre, rx, ry) {
  if (!(nombre in TEX)) { const c = lienzo(256, DIBUJOS[nombre]); TEX[nombre] = c || null; }
  if (!TEX[nombre]) return null;
  return texturaCache(THREE, `g:${nombre}:${rx.toFixed(4)}:${ry.toFixed(4)}`, () => { const t = prepararTex(THREE, new THREE.CanvasTexture(TEX[nombre]), rx, ry, true); return t; });
}
/** Material con textura (real o generada) repetida rx × ry veces sobre su UV; color liso si no hay. */
function matTex(THREE, color, nombre, rx, ry, extra) {
  const m = mat(THREE, color, extra), real = NOMBRE_REAL[nombre];
  const c = real && texReal(THREE, real, 'color', rx, ry);
  if (c) {
    m.map = c;
    const n = texReal(THREE, real, 'normal', rx, ry); if (n) { m.normalMap = n; m.normalScale.set(.7, .7); }
    const ru = texReal(THREE, real, 'rugosidad', rx, ry); if (ru) { m.roughnessMap = ru; m.roughness = 1; }
  } else {
    const t = texGenerada(THREE, nombre, rx, ry);
    if (t) { m.map = t; m.bumpMap = t; m.bumpScale = nombre === 'tela' ? 1.2 : .6; }
  }
  m.needsUpdate = true;
  return m;
}

/* ---------- Ayudantes de geometría ---------- */
// Barniz, pelusa de tela o vidrio con grosor piden el material físico; lo demás, el estándar (más ligero).
const FISICOS = ['clearcoat', 'sheen', 'transmission', 'iridescence'];
function mat(THREE, color, extra) { const o = Object.assign({ color, roughness: .75, metalness: .05 }, extra || {}); return new (FISICOS.some(k => o[k]) ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(o); }
function malla(THREE, geo, material, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); return m; }
// Emisor: brilla con su propio color aunque no haya luz que le pegue.
const emisor = (THREE, color) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .9, roughness: .4, side: THREE.DoubleSide });

/** Pie de luz: tubo del piso hasta la altura y tres patas abiertas. Light stand. */
function pie(THREE, alto) {
  const g = new THREE.Group(); if (alto < 1) return g;
  const m = mat(THREE, COL.metal, { metalness: .5, roughness: .4 });
  // Sobre un mueble o muy bajo: solo un soporte corto, sin patas.
  if (alto < 30) { g.add(malla(THREE, new THREE.CylinderGeometry(1.2, 3, alto, 10), m, 0, alto / 2, 0)); return g; }
  g.add(malla(THREE, new THREE.CylinderGeometry(1.2, 1.6, alto, 10), m, 0, alto / 2, 0));
  for (let i = 0; i < 3; i++) {
    const pata = malla(THREE, new THREE.CylinderGeometry(.9, .9, 62, 6), m);
    const a = i * Math.PI * 2 / 3;
    pata.position.set(Math.sin(a) * 26, 21, Math.cos(a) * 26);
    pata.lookAt(0, 40, 0); pata.rotateX(Math.PI / 2);
    g.add(pata);
  }
  return g;
}

/** Haz de luz o encuadre: cono transparente hacia el frente (−Z local). Hasta 150° es cono; más abierto, casquete de esfera. */
function haz(THREE, ang, largo, color, opacidad) {
  const h = rad(Math.min(ang, 360) / 2);
  let geo;
  if (ang < 150) { geo = new THREE.ConeGeometry(Math.tan(h) * largo, largo, 40, 1, true); geo.translate(0, -largo / 2, 0); geo.rotateX(Math.PI / 2); }
  else { geo = new THREE.SphereGeometry(largo, 40, 16, 0, Math.PI * 2, 0, h); geo.rotateX(-Math.PI / 2); }
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false, side: THREE.DoubleSide });
  const o = new THREE.Mesh(geo, m); o.renderOrder = 2; o.userData.haz = true;
  return o;
}

/** Encuadre de la cámara: pirámide de líneas con el ángulo de visión horizontal real (formato 3:2). */
function encuadre(THREE, fovH, largo) {
  const w = Math.tan(rad(fovH / 2)) * largo, h = w * 2 / 3;
  const p = [[-w, h], [w, h], [w, -h], [-w, -h]].map(([x, y]) => new THREE.Vector3(x, y, -largo));
  const o = new THREE.Vector3(), v = [];
  p.forEach((a, i) => { v.push(o, a, a, p[(i + 1) % 4]); });
  const geo = new THREE.BufferGeometry().setFromPoints(v);
  const l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: COL.camara, transparent: true, opacity: .8 }));
  l.userData.haz = true;
  return l;
}

/* ---------- Figuras por tipo (vista simple; los modelos detallados llegan después) ---------- */
// Cada figura se arma con el frente hacia −Z y su centro en el origen; luego se ubica y se orienta.
/* Piezas finas: cajas redondeadas, reflectores torneados (frente hacia −Z), varillas. */
const NEGRO = 0x23262b, PLATA = 0xd9dde3;
function redondo(THREE, w, h, d, color, x = 0, y = 0, z = 0, extra) {
  const geo = THREE.RoundedBoxGeometry ? new THREE.RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * .18) : new THREE.BoxGeometry(w, h, d);
  return malla(THREE, geo, mat(THREE, color, Object.assign({ roughness: .55 }, extra || {})), x, y, z);
}
// Reflector torneado: de radio r0 (atrás) a r1 (frente) en «largo» cm, curvo (parabólico) si curva > 0.
function torneado(THREE, r0, r1, largo, curva, material) {
  const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(r0 + (r1 - r0) * Math.pow(t, 1 - curva * .5), largo * t)); }
  const g = new THREE.LatheGeometry(pts, 40); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, material);
}
const interior = (THREE, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: PLATA, metalness: .85, roughness: .28, side: THREE.DoubleSide }, extra || {}));
function varilla(THREE, a, b, r, color) { return extremidad(THREE, a, b, r, mat(THREE, color || 0x8b93a1, { metalness: .6, roughness: .35 })); }

const CABEZAS = {
  // Flash de zapata: cuerpo con pantalla atrás, cuello y cabeza con frente de Fresnel.
  flash(THREE, c) { const g = new THREE.Group();
    g.add(redondo(THREE, 7, 9, 4.6, NEGRO, 0, -6.5, 2.2)); g.add(malla(THREE, new THREE.PlaneGeometry(4.6, 3.2), mat(THREE, 0x2f4f6b, { metalness: .3, roughness: .2 }), 0, -5.5, 4.6));
    g.add(redondo(THREE, 4.5, 2.2, 3.4, NEGRO, 0, -1.2, 1.4)); g.add(redondo(THREE, 8, 5.6, 7.8, NEGRO, 0, 2.6, -.8));
    g.add(malla(THREE, new THREE.PlaneGeometry(6.8, 4.4), emisor(THREE, c), 0, 2.6, -4.75)); return g; },
  // Monoluz: cuerpo, asa, reflector estándar plateado y tubo de destello.
  strobe(THREE, c) { const g = new THREE.Group();
    g.add(redondo(THREE, 12, 13, 22, COL.claro, 0, 0, 13));
    const asa = new THREE.Mesh(new THREE.TorusGeometry(5, .9, 8, 20, Math.PI), mat(THREE, NEGRO)); asa.position.set(0, 6.5, 16); g.add(asa);
    g.add(redondo(THREE, 10, 1.4, 1.4, NEGRO, 0, -6.4, 4));
    const r = torneado(THREE, 8, 15.5, 13, .4, interior(THREE)); r.position.z = 2; g.add(r);
    const fuera = torneado(THREE, 8.2, 15.8, 13, .4, mat(THREE, COL.claro, { side: THREE.BackSide })); fuera.position.z = 2; g.add(fuera);
    g.add(malla(THREE, new THREE.TorusGeometry(3, .7, 8, 24), emisor(THREE, c), 0, 0, -1));
    g.add(malla(THREE, new THREE.CircleGeometry(15, 32), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false }), 0, 0, -10.8));
    return g; },
  // COB: cuerpo con aletas de disipación, LED y reflector.
  cob(THREE, c) { const g = new THREE.Group();
    const cu = malla(THREE, new THREE.CylinderGeometry(9.5, 9.5, 16, 24), mat(THREE, NEGRO), 0, 0, 12); cu.rotation.x = Math.PI / 2; g.add(cu);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, f = redondo(THREE, 1.2, 14, 18, 0x3a3e45, Math.cos(a) * 10.2, Math.sin(a) * 10.2, 12); f.rotation.z = a; g.add(f); }
    const r = torneado(THREE, 6, 14, 11, .3, interior(THREE)); r.position.z = 3; g.add(r);
    g.add(malla(THREE, new THREE.CircleGeometry(4.5, 24), emisor(THREE, c), 0, 0, 2.8)); return g; },
  panel(THREE, c) { const g = new THREE.Group(); g.add(redondo(THREE, 30, 20, 4, NEGRO, 0, 0, 2)); g.add(malla(THREE, new THREE.PlaneGeometry(27, 17), emisor(THREE, c), 0, 0, -.1));
    const y = mat(THREE, 0x8b93a1, { metalness: .7, roughness: .35 });   // horquilla
    for (const x of [-16, 16]) g.add(malla(THREE, new THREE.BoxGeometry(1.4, 14, 1.4), y, x, -6, 2));
    g.add(malla(THREE, new THREE.BoxGeometry(33.4, 1.4, 1.4), y, 0, -13, 2)); return g; },
  tube(THREE, c) { const g = new THREE.Group(); const t = malla(THREE, new THREE.CylinderGeometry(2.2, 2.2, 100, 14), emisor(THREE, c)); t.rotation.z = Math.PI / 2; g.add(t); return g; },
  // Softbox / octa / strip / parabólico: tela negra, varillas, aro de montaje y difusor frontal con borde.
  softbox(THREE, c, info) {
    const t = info.tam || { ancho: 60, alto: 60, prof: 40, lados: 4 }, g = new THREE.Group(), lados = t.lados || 4;
    const rFrente = lados === 4 ? t.ancho / Math.SQRT2 : t.ancho / 2, zF = 16 - t.prof;
    const tela = malla(THREE, new THREE.CylinderGeometry(rFrente, 8, t.prof, lados, 1, true), matTex(THREE, NEGRO, 'tela', 6, 3, { side: THREE.DoubleSide, roughness: .9 }));
    tela.rotation.x = -Math.PI / 2; if (lados === 4) tela.rotation.y = Math.PI / 4; tela.position.z = 16 - t.prof / 2; g.add(tela);
    // Interior plateado (se ve por el difusor translúcido).
    const dentro = malla(THREE, new THREE.CylinderGeometry(rFrente * .97, 7.5, t.prof * .98, lados, 1, true), interior(THREE, { side: THREE.BackSide }));
    dentro.rotation.copy(tela.rotation); dentro.position.copy(tela.position); g.add(dentro);
    for (let i = 0; i < Math.min(lados, 16); i += lados > 8 ? 2 : 1) {
      const a = i / lados * Math.PI * 2 + (lados === 4 ? Math.PI / 4 : 0);
      g.add(varilla(THREE, [Math.cos(a) * 8, Math.sin(a) * 8, 16], [Math.cos(a) * rFrente, Math.sin(a) * rFrente, zF], .45));
    }
    const dif = lados === 4 ? new THREE.PlaneGeometry(t.ancho * .96, t.ancho * .96) : new THREE.CircleGeometry(t.ancho / 2 * .97, lados);
    g.add(malla(THREE, dif, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c, emissiveIntensity: .95, roughness: .9, side: THREE.DoubleSide }), 0, 0, zF - .3));
    const borde = lados === 4 ? new THREE.EdgesGeometry(new THREE.PlaneGeometry(t.ancho, t.ancho)) : new THREE.EdgesGeometry(new THREE.CircleGeometry(t.ancho / 2, lados));
    const rim = new THREE.LineSegments(borde, new THREE.LineBasicMaterial({ color: NEGRO })); rim.position.z = zF - .4; g.add(rim);
    g.add(malla(THREE, new THREE.TorusGeometry(8, 1.2, 8, 24), mat(THREE, 0x8b93a1, { metalness: .6 }), 0, 0, 16));
    if (t.alto !== t.ancho) g.scale.y = t.alto / t.ancho; // strips y rectangulares
    g.add(redondo(THREE, 12, 12 * t.ancho / t.alto, 16, NEGRO, 0, 0, 24)); return g; },
  linterna(THREE, c, info) { const r = ((info.tam && info.tam.ancho) || 65) / 2, g = new THREE.Group();
    g.add(malla(THREE, new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c, emissiveIntensity: .7, transparent: true, opacity: .9 }), 0, 0, -r));
    g.add(malla(THREE, new THREE.BoxGeometry(12, 12, 14), mat(THREE, COL.cuerpo), 0, 0, 7)); return g; },
  // Paraguas: lona curva blanca con varillas y vástago.
  umbrella(THREE, c, info) { const r = info.tam ? info.tam.ancho / 2 : 52, prof = r * .45, g = new THREE.Group();
    const lona = torneado(THREE, 1, r, prof, 1, new THREE.MeshStandardMaterial({ color: 0xf4f4f2, emissive: c, emissiveIntensity: .25, roughness: .85, side: THREE.DoubleSide }));
    lona.rotation.y = Math.PI; lona.position.z = 6 - prof; g.add(lona);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.add(varilla(THREE, [0, 0, 6], [Math.cos(a) * r, Math.sin(a) * r, 6 - prof], .35, NEGRO)); }
    g.add(varilla(THREE, [0, 0, 6 - prof - 4], [0, 0, 38], .6)); g.add(redondo(THREE, 10, 10, 16, NEGRO, 0, 0, 30)); return g; },
  // Beauty dish: plato blanco por dentro, deflector al frente y montaje.
  dish(THREE, c, info) { const r = info.tam ? info.tam.ancho / 2 : 28, g = new THREE.Group();
    g.add(torneado(THREE, 8, r, r * .38, 1, new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .45, side: THREE.DoubleSide })));
    g.add(malla(THREE, new THREE.CircleGeometry(r * .32, 32), mat(THREE, 0xf2f2f2, { side: THREE.DoubleSide }), 0, 0, -r * .3));
    for (const a of [0, 2.1, 4.2]) g.add(varilla(THREE, [Math.cos(a) * 3, Math.sin(a) * 3, 0], [Math.cos(a) * r * .28, Math.sin(a) * r * .28, -r * .3], .3));
    g.add(malla(THREE, new THREE.CircleGeometry(5, 20), emisor(THREE, c), 0, 0, -1));
    g.add(redondo(THREE, 16, 16, 18, NEGRO, 0, 0, 10)); return g; },
  window(THREE, c, info) { const w = info.ancho || 140, g = new THREE.Group(); g.add(malla(THREE, new THREE.PlaneGeometry(w, 130), emisor(THREE, c))); const m = mat(THREE, COL.claro);
    [[0, 67, w + 8, 4], [0, -67, w + 8, 4], [-w / 2 - 2, 0, 4, 138], [w / 2 + 2, 0, 4, 138], [0, 0, 3, 130]].forEach(([x, y, a, b]) => g.add(malla(THREE, new THREE.BoxGeometry(a, b, 6), m, x, y, 2))); return g; }
};

/** Geometría del papel sin fin: perfil vertical → cuarto de círculo → piso, de ancho w (UV en cm). */
function barridoPapel(THREE, w, alto, radio, piso) {
  // (y, z): de arriba (alto, 0) baja a (radio, 0), curva hasta (0, radio) y sigue por el piso hasta (0, radio + piso).
  const pts = [[alto, 0]].concat(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI / 2; return [radio * (1 - Math.sin(a)), radio * (1 - Math.cos(a))]; })).concat([[0, radio + piso]]);
  const pos = [], uv = [], idx = []; let v = 0;
  pts.forEach((q, i) => { if (i) v += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); pos.push(-w / 2, q[0] + .3, q[1], w / 2, q[0] + .3, q[1]); uv.push(0, v, w, v); });
  for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g);
}

/* ---------- Maniquí articulado (sin rasgos) ---------- */
// Proporciones a partir de la estatura; poses: pie, recargado, sentado, acostado, busto. Frente hacia −Z.
function extremidad(THREE, a, b, r, m) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), largo = A.distanceTo(B);
  const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(.1, largo - 2 * r), 8, 20), m);
  o.position.copy(A).add(B).multiplyScalar(.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return o;
}
function maniqui(THREE, pose, alto, color) {
  // Maniquí: material satinado neutro (o el tono elegido), formas suaves.
  const g = new THREE.Group(), m = mat(THREE, color || 0xcfc8be, { roughness: .42, metalness: 0 }), k = alto / 170;
  const P = (x, y, z) => [x * k, y * k, z * k];
  // Puntos clave por pose (cm para 1,70 m): cadera, cuello, cabeza, hombros, codos, manos, rodillas, pies.
  const poses = {
    pie: { cad: [0, 92, 0], cue: [0, 145, 0], cab: [0, 158, 0], hom: 19, cod: [[-22, 118, 0], [22, 118, 0]], man: [[-24, 92, -2], [24, 92, -2]], rod: [[-9, 48, -2], [9, 48, -2]], pie: [[-10, 4, -6], [10, 4, -6]] },
    recargado: { cad: [0, 90, 4], cue: [0, 143, 10], cab: [0, 156, 11], hom: 19, cod: [[-23, 117, 12], [22, 117, 6]], man: [[-20, 95, 16], [24, 92, 2]], rod: [[-9, 47, 0], [12, 47, -6]], pie: [[-10, 4, -4], [18, 4, -14]] },
    sentado: { cad: [0, 10, 6], cue: [0, 62, 4], cab: [0, 75, 3], hom: 19, cod: [[-22, 36, -4], [22, 36, -4]], man: [[-14, 16, -22], [14, 16, -22]], rod: [[-10, 10, -38], [10, 10, -38]], pie: [[-10, -34, -42], [10, -34, -42]] },
    sentadoPiso: { cad: [0, 12, 6], cue: [0, 64, 6], cab: [0, 77, 5], hom: 19, cod: [[-24, 38, 2], [24, 38, 2]], man: [[-26, 14, 10], [26, 14, 10]], rod: [[-11, 22, -34], [11, 22, -34]], pie: [[-11, 5, -70], [11, 5, -70]] },
    acostado: { cad: [0, 12, 0], cue: [0, 12, 53], cab: [0, 14, 66], hom: 19, cod: [[-24, 10, 30], [24, 10, 30]], man: [[-26, 8, 6], [26, 8, 6]], rod: [[-9, 12, -44], [9, 12, -44]], pie: [[-10, 12, -88], [10, 12, -88]] },
    busto: { cad: [0, 92, 0], cue: [0, 145, 0], cab: [0, 158, 0], hom: 19, cod: [[-22, 118, 0], [22, 118, 0]], man: [[-24, 95, -4], [24, 95, -4]] }
  };
  const q = poses[pose] || poses.pie;
  const H = [[-q.hom, q.cue[1] - 4, q.cue[2]], [q.hom, q.cue[1] - 4, q.cue[2]]];
  g.add(extremidad(THREE, P(...q.cad), P(...q.cue), 13 * k, m));                                   // torso
  g.add(extremidad(THREE, P(-q.hom, ...H[0].slice(1)), P(q.hom, ...H[1].slice(1)), 6 * k, m));      // hombros
  const cabeza = malla(THREE, new THREE.SphereGeometry(10.5 * k, 32, 24), m, ...P(...q.cab)); cabeza.scale.set(.9, 1.12, 1); g.add(cabeza);   // cabeza (ovalada)
  g.add(extremidad(THREE, P(...q.cue), P(q.cab[0], q.cab[1] - 8, q.cab[2]), 4.2 * k, m));        // cuello
  const cad = malla(THREE, new THREE.SphereGeometry(14 * k, 24, 16), m, ...P(...q.cad)); cad.scale.set(1.05, .7, .8); g.add(cad);  // cadera
  const nariz = malla(THREE, new THREE.ConeGeometry(2 * k, 5 * k, 8), mat(THREE, COL.cuerpo), ...P(q.cab[0], q.cab[1], q.cab[2] - 11)); nariz.rotation.x = -Math.PI / 2;
  if (pose === 'acostado') { nariz.position.set(...P(q.cab[0], q.cab[1] + 11, q.cab[2])); nariz.rotation.x = 0; }
  g.add(nariz);
  for (const i of [0, 1]) {
    g.add(extremidad(THREE, P(...H[i]), P(...q.cod[i]), 4.5 * k, m)); g.add(extremidad(THREE, P(...q.cod[i]), P(...q.man[i]), 3.8 * k, m));
    const mano = malla(THREE, new THREE.SphereGeometry(3.6 * k, 16, 12), m, ...P(...q.man[i])); mano.scale.set(.8, 1.25, .6); g.add(mano);
    if (q.rod) {
      const c = P(q.cad[0] + (i ? 9 : -9), q.cad[1], q.cad[2]);
      g.add(extremidad(THREE, c, P(...q.rod[i]), 7 * k, m)); g.add(extremidad(THREE, P(...q.rod[i]), P(...q.pie[i]), 5.2 * k, m));
      const pie = malla(THREE, new THREE.SphereGeometry(5 * k, 16, 10), m, ...P(q.pie[i][0], q.pie[i][1] - 1.5, q.pie[i][2] - 5)); pie.scale.set(.75, .45, 1.7); g.add(pie);
    }
  }
  return g;
}

/* ---------- Soportes ---------- */
// pie (de luz), tripode (cámara), cstand (con brazo), boom (brazo largo y contrapeso), techo (riel), ninguno.
// Se arman en coordenadas del elemento: la cabeza en (0, alto, 0) y «atrás» es +Z.
function soporte(THREE, tipo, alto, techo) {
  const g = new THREE.Group(), m = mat(THREE, 0xb9bec6, { metalness: .85, roughness: .32 }), negro = mat(THREE, NEGRO, { roughness: .5 });
  // Perilla de ajuste (las de los pies reales): un cilindro negro corto de lado.
  const perilla = (x, y, z) => { const k = malla(THREE, new THREE.CylinderGeometry(1.6, 1.6, 3.2, 12), negro, x + 2.4, y, z); k.rotation.z = Math.PI / 2; g.add(k); };
  const poste = (x, z, y0, y1, r = 1.3) => g.add(malla(THREE, new THREE.CylinderGeometry(r, r, Math.max(.1, y1 - y0), 10), m, x, (y0 + y1) / 2, z));
  const barra = (a, b, r = 1.1, mm = m) => g.add(extremidad(THREE, a, b, r, mm));
  const patas = (x, z, abre, y, tres = true) => { for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3 + (tres ? 0 : .4); barra([x, y, z], [x + Math.sin(t) * abre, 0, z + Math.cos(t) * abre]); } };
  if (tipo === 'ninguno' || alto < 1) return g;
  if (alto < 30) { g.add(malla(THREE, new THREE.CylinderGeometry(1.2, 3, alto, 10), m, 0, alto / 2, 0)); return g; }
  switch (tipo) {
    case 'tripode': poste(0, 0, alto * .62, alto - 4, 1.8); patas(0, 0, alto * .38, alto * .62); g.add(malla(THREE, new THREE.BoxGeometry(6, 4, 6), negro, 0, alto - 3, 0)); break;
    case 'cstand': { const zp = 45; poste(0, zp, 0, alto + 10, 1.4); for (const [a, h] of [[0, 18], [2.1, 12], [4.2, 6]]) barra([0, h, zp], [Math.sin(a) * 38, 0, zp + Math.cos(a) * 38], 1); barra([0, alto + 6, zp], [0, alto, -6], 1.1, negro); break; }
    case 'boom': { const zp = 140, hb = alto + 25; poste(0, zp, 0, hb, 1.6); patas(0, zp, 45, 26); barra([0, hb, zp], [0, alto, 0], 1.3); barra([0, hb, zp], [0, hb + 18, zp + 70], 1.3);
      g.add(malla(THREE, new THREE.BoxGeometry(10, 14, 10), negro, 0, hb + 18, zp + 70)); break; }
    case 'techo': { const top = Math.max(alto + 10, techo || alto + 60); poste(0, 0, alto + 4, top, 1.6); g.add(malla(THREE, new THREE.BoxGeometry(24, 4, 8), negro, 0, top - 2, 0)); break; }
    default: poste(0, 0, 0, alto * .55, 1.6); poste(0, 0, alto * .5, alto, 1.15); patas(0, 0, 30, 36);
      perilla(0, alto * .53, 0); perilla(0, 36, 0); g.add(malla(THREE, new THREE.CylinderGeometry(2.4, 2.4, 5, 12), negro, 0, 36, 0));
  }
  return g;
}

/** Muebles por familia, con sus medidas reales (cm). Base en y = 0; frente hacia −Z (el respaldo queda atrás, +Z). */
const MADERA = 0xb9a58c, TELA = 0x8d97a8;
function mueble(THREE, d) {
  const g = new THREE.Group(), w = d.ancho, p = d.prof, h = d.alto;
  // Madera y tela con textura; lo demás, color liso.
  const material = (color, extra) => color === MADERA ? matTex(THREE, 0xffffff, 'madera', 1, 1, extra) : color === TELA ? matTex(THREE, TELA, 'tela', 4, 4, extra) : mat(THREE, color, extra);
  const caja = (a, b, c, x, y, z, color, extra) => g.add(malla(THREE, new THREE.BoxGeometry(a, b, c), material(color, extra), x, y, z));
  const patas = (alto, color) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => caja(Math.min(4, w / 6), alto, Math.min(4, p / 6), a * (w / 2 - 3), alto / 2, b * (p / 2 - 3), color));
  switch (d.familia) {
    case 'mesa': caja(w, 4, p, 0, h - 2, 0, MADERA); patas(h - 4, MADERA); break;
    case 'asiento': caja(w, 8, p, 0, h - 4, 0, TELA); patas(h - 8, MADERA); break;
    case 'respaldo': caja(w, 6, p, 0, h - 3, 0, MADERA); patas(h - 6, MADERA); caja(w, 45, 4, 0, h + 22, p / 2 - 2, MADERA); break;
    case 'sofa': caja(w, h, p, 0, h / 2, 0, TELA); caja(w, 40, 18, 0, h + 20, p / 2 - 9, TELA); [-1, 1].forEach(a => caja(16, 22, p, a * (w / 2 - 8), h + 11, 0, TELA)); break;
    case 'cilindro': g.add(malla(THREE, new THREE.CylinderGeometry(w / 2, w / 2, h, 24), mat(THREE, h < 40 && w < 15 ? 0x6f8fb0 : MADERA), 0, h / 2, 0)); break;
    case 'estante': [-1, 1].forEach(a => caja(2, h, p, a * (w / 2 - 1), h / 2, 0, MADERA)); for (let i = 0; i <= 4; i++) caja(w, 2, p, 0, 1 + i * (h - 2) / 4, 0, MADERA); break;
    case 'cama': caja(w, h * .6, p, 0, h * .3, 0, MADERA); caja(w - 4, h * .4, p - 4, 0, h * .8, 0, 0xf2f2ee); caja(w, 70, 6, 0, 35 + h * .4, p / 2 - 3, MADERA); break;
    case 'plano': caja(w, h, p, 0, h / 2, 0, 0xe9ebee); break;
    case 'monitor': {
      // Cuerpo, pie y pantalla (mira a −Z). La pantalla puede mostrar una cámara en vivo (userData.pantalla).
      const pie = Math.min(h * .25, 30), cuerpo = h - pie;
      caja(w, cuerpo, Math.max(2, p * .3), 0, pie + cuerpo / 2, 0, COL.cuerpo);
      caja(Math.min(w * .3, 30), pie, Math.min(p, 25), 0, pie / 2, 0, COL.metal);
      const pantalla = malla(THREE, new THREE.PlaneGeometry(w * .92, cuerpo * .88), new THREE.MeshBasicMaterial({ color: 0x0b1220 }), 0, pie + cuerpo / 2, -Math.max(2, p * .3) / 2 - .2);
      pantalla.rotation.y = Math.PI; pantalla.userData.pantalla = true; g.add(pantalla);
      break;
    }
    case 'planta': g.add(malla(THREE, new THREE.CylinderGeometry(w * .3, w * .22, 40, 16), mat(THREE, 0x9a6b4f), 0, 20, 0)); g.add(malla(THREE, new THREE.SphereGeometry(w / 2, 16, 12), mat(THREE, 0x4f8a4b), 0, h - w / 2, 0)); break;
    default: caja(w, h, p, 0, h / 2, 0, MADERA);
  }
  return g;
}

/* ---------- Luz real (la que ilumina la escena en modo «luz del set») ---------- */
// info.luz = { rel (energía en el modelo respecto a la más fuerte), dist (cm al modelo), sombra }.
// Intensidad tal que en el modelo cada luz aporte en proporción a la lectura del fotómetro.
const E0 = 3;
function luzReal(THREE, info, color, grupo, fuente) {
  const L = info.luz; if (!L || !(L.rel > 0)) return;
  const I = E0 * L.rel * L.dist * L.dist, ang = info.haz ? info.haz.ang : 60, F = fuente || { forma: 'disco', ancho: 20, alto: 20, z: 0 }, z = F.z;
  let luz;
  if (!info.haz || info.haz.omni || ang >= 150) { luz = new THREE.PointLight(color, I, 0, 2); }
  else {
    luz = new THREE.SpotLight(color, I, 0, Math.min(rad(ang / 2) * 1.25, Math.PI / 2 * .95), ['softbox', 'umbrella', 'linterna', 'dish', 'window', 'panel'].includes(info.figura) ? .9 : .45, 2);
    const blanco = new THREE.Object3D(); blanco.position.set(0, 0, z - 100); grupo.add(blanco); luz.target = blanco;
  }
  luz.position.z = z; luz.userData.luzSet = true; luz.userData.fuente = F;
  // Qué tan brillante se ve la cara que ilumina: su intensidad repartida en su área (con tope, para el tubo desnudo).
  const area = F.forma === 'rect' ? F.ancho * F.alto : F.forma === 'linea' ? F.ancho * F.alto * 2 : F.forma === 'esfera' ? Math.PI * F.ancho * F.ancho / 4 : Math.PI * F.ancho * F.alto / 4;
  grupo.traverse(o => { if (o.isMesh && (o.material.name === 'emisor' || o.material.name === 'difusor')) o.material.userData.radiancia = Math.min(18, Math.max(.9, I / Math.max(20, area))); });
  if (L.sombra) {
    luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.bias = -.0006; luz.shadow.normalBias = .6; luz.shadow.radius = 4;
    if (luz.shadow.camera) { luz.shadow.camera.near = F.libre || 5; luz.shadow.camera.far = 4000; }
  }
  grupo.add(luz);
  if (L.humo > 0 && luz.isSpotLight) grupo.add(hazDeHumo(THREE, color, luz.angle, L, z));
}
/**
 * Haz visible en el humo: un cono abierto que sale de la luz hacia donde apunta (−Z del cabezal), sumado encima de la escena.
 * Se desvanece con la distancia y hacia las orillas; su fuerza depende de la densidad del humo y de qué tan fuerte es la luz.
 */
const VERT_HUMO = 'varying vec3 vP; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vP = (modelMatrix * vec4(position, 1.0)).xyz; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }';
// El humo está dentro de la sala: lo que el cono atraviesa de pared, piso o techo no se dibuja.
const FRAG_HUMO = 'uniform vec3 color; uniform vec3 sala; uniform float fuerza; varying vec3 vP; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ if (any(lessThan(vP, vec3(0.0))) || any(greaterThan(vP, sala))) discard; float largo = pow(max(vUv.y, 0.0), 1.6); float orilla = pow(max(abs(dot(normalize(vN), normalize(vV))), 1e-4), 1.4); gl_FragColor = vec4(color * fuerza * largo * orilla, 1.0); }';
function hazDeHumo(THREE, color, angulo, L, z) {
  const largo = Math.min(900, Math.max(250, (L.dist || 300) * 1.6)), r = largo * Math.tan(Math.min(angulo, 1.2));
  // El cono de three.js apunta a +Y con la punta arriba: se gira para que la punta quede en la luz y abra hacia −Z.
  const geo = new THREE.ConeGeometry(r, largo, 48, 1, true); geo.translate(0, -largo / 2, 0); geo.rotateX(Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ name: 'humo', vertexShader: VERT_HUMO, fragmentShader: FRAG_HUMO, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, uniforms: { color: { value: new THREE.Color(color) }, sala: { value: new THREE.Vector3(1e6, 1e6, 1e6) }, fuerza: { value: Math.min(1, .35 * L.humo * Math.sqrt(Math.max(.1, L.rel || 1))) } } });
  const m = new THREE.Mesh(geo, mat); m.position.z = z; m.userData.luzSet = true; m.userData.humo = true; m.renderOrder = 5;
  return m;
}

// En la planta la luz blanca se dibuja ámbar (y el tubo neutro, amarillo) para que se note; en el 3D alumbra en blanco.
const BLANCAS = new Set(['#f2a900', '#f2c94c']);
const colorReal = c => (!c || BLANCAS.has(String(c).toLowerCase()) ? '#ffffff' : c);

/**
 * Rebote de un flash (lo calcula el editor con js/nucleo/rebote.js): la mancha donde pega el haz, la línea del eje hasta
 * ahí y un cono suave de la mancha al modelo (la luz rebotada es una fuente grande). Coordenadas de la planta en cm,
 * relativas al grupo del elemento. Va como «haz»: no hace sombra, no se puede tocar y se oculta en las fotos.
 */
function manchaRebote(THREE, r, it, z) {
  const g = new THREE.Group(), c = new THREE.Color(r.color || '#f2a900'), V = q => new THREE.Vector3(q.x, q.z, q.y);
  const P = new THREE.Vector3(r.punto.x - it.x, r.punto.z, r.punto.y - it.y), N = V(r.normal).normalize(), E = V(r.eje).normalize(), B = new THREE.Vector3().crossVectors(N, E).normalize();
  const giro = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(E, B, N));
  const pon = (geo, mat, sobre) => { const m = new THREE.Mesh(geo, mat); m.quaternion.copy(giro); m.scale.set(r.radios[1], r.radios[0], 1); m.position.copy(P).addScaledVector(N, sobre); m.renderOrder = 3; g.add(m); return m; };
  const tr = (op, extra) => Object.assign({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }, extra);
  pon(new THREE.CircleGeometry(1, 56), new THREE.MeshBasicMaterial(tr(.3)), .5);
  pon(new THREE.CircleGeometry(.45, 40), new THREE.MeshBasicMaterial(tr(.35)), .6);
  pon(new THREE.RingGeometry(.97, 1, 72), new THREE.MeshBasicMaterial(tr(.95)), .7);
  const linea = (a, b, mat) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), mat); l.computeLineDistances(); l.renderOrder = 3; g.add(l); };
  linea(new THREE.Vector3(0, z, 0), P, new THREE.LineDashedMaterial({ color: c, dashSize: 8, gapSize: 6, transparent: true, opacity: .9, depthWrite: false }));
  if (r.hacia) {
    const S = new THREE.Vector3(r.hacia.x - it.x, r.hacia.z, r.hacia.y - it.y), largo = S.distanceTo(P);
    if (largo > 5) {
      // La mancha es una fuente grande: la luz rebotada se abre desde ella hacia el modelo (y sigue más allá).
      const L = largo * 1.2, r0 = Math.min(r.radios[0], 120), r1 = r0 + L * .3;
      const cono = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, L, 40, 1, true), new THREE.MeshBasicMaterial(tr(.035 + .06 * (r.fuerza || .3))));
      cono.position.copy(P).addScaledVector(S.clone().sub(P).normalize(), L / 2); cono.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), S.clone().sub(P).normalize()); cono.renderOrder = 2; g.add(cono);
      linea(P, S, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .55, depthWrite: false }));
    }
  }
  g.traverse(o => { o.userData.haz = true; });
  return g;
}

/** Figura completa de un elemento: grupo ubicado en la sala, con su pie (si va en uno) y su haz. */
function figura(THREE, it, info) {
  const g = new THREE.Group(); g.userData.id = it.id;
  const z = +it.z || 0, s = it.s || 1;
  const orientar = o => { o.rotation.order = 'YXZ'; o.rotation.y = -rad(it.rot || 0); o.rotation.x = rad(it.tilt || 0); return o; };
  const color = new THREE.Color(info.color || '#f2a900'), real = new THREE.Color(colorReal(info.color)); // dibujo del haz · luz que da
  const [hw, hh] = info.hit || [30, 20];
  const cabeza = new THREE.Group(); cabeza.position.y = z;
  let art = null; // flash con esqueleto: el cuerpo queda derecho y la cabeza gira e inclina (js/nucleo/cabeza.js)
  // Pie desde el piso o desde la superficie donde está apoyado (info.base).
  const conPie = alto => {
    const b = info.base || 0, tipo = info.base ? 'pie' : (info.soporte || 'pie');
    const Ms = raiz.LightingDiagramModelos, p = (Ms && Ms.soporte && Ms.soporte(THREE, tipo, alto - b, info.techo ? info.techo - b : 0)) || soporte(THREE, tipo, alto - b, info.techo ? info.techo - b : 0);
    p.position.y = b; p.rotation.y = -rad(it.rot || 0); return p;
  };
  // Modelo propio del equipo (js/vista3d/modelos.js + equipo/formas.js); si no hay, la figura simple de abajo.
  const Mo = raiz.LightingDiagramModelos, eq = info.equipo;
  switch (info.figura) {
    case 'camera': {
      const propia = Mo && eq && Mo.camara(THREE, eq.id, eq.lente);
      if (propia) {
        cabeza.add(propia); cabeza.userData.ojo = { fovV: info.fovV || info.fov * 2 / 3, apertura: info.apertura, expo: info.expo };
        if (info.fov && it.beam) cabeza.add(encuadre(THREE, info.fov, Math.max(80, it.len || 300)));
        g.add(conPie(z - propia.userData.abajo + 1)); break;
      }
      // Cuerpo con empuñadura y visor; el largo del lente crece con la focal (aprox.).
      const negro = mat(THREE, COL.cuerpo), largo = Math.min(22, Math.max(5, 4 + (info.focal || 50) * .08));
      cabeza.add(redondo(THREE, 13, 8.5, 6, NEGRO, 0, 0, 2.5, { roughness: .5 }));
      cabeza.add(redondo(THREE, 3.6, 8.2, 5.2, 0x1a1c20, -5.5, -.4, .3, { roughness: .8 }));
      cabeza.add(redondo(THREE, 5, 3.2, 5, NEGRO, 0, 5.6, 2.8, { roughness: .5 }));
      cabeza.add(malla(THREE, new THREE.BoxGeometry(2.4, .6, 2), mat(THREE, 0x9aa0aa, { metalness: .8, roughness: .3 }), 0, 7.5, 2.8));
      const l = malla(THREE, new THREE.CylinderGeometry(3.6, 3.4, largo, 28), negro); l.rotation.x = Math.PI / 2; l.position.z = -.5 - largo / 2; cabeza.add(l);
      for (const t of [.3, .65]) { const a = malla(THREE, new THREE.CylinderGeometry(3.75, 3.75, largo * .14, 28), mat(THREE, 0x15171a, { roughness: .9 })); a.rotation.x = Math.PI / 2; a.position.z = -.5 - largo * t; cabeza.add(a); }
      const aro = malla(THREE, new THREE.TorusGeometry(3.2, .25, 8, 32), mat(THREE, 0xc0392b, { roughness: .4 })); aro.position.z = -.5 - largo * .95; cabeza.add(aro);
      const vidrio = malla(THREE, new THREE.CircleGeometry(2.8, 20), mat(THREE, 0x1d2b3a, { metalness: .6, roughness: .15 }), 0, 0, -.6 - largo); vidrio.rotation.y = Math.PI; cabeza.add(vidrio);
      if (info.fov && it.beam) cabeza.add(encuadre(THREE, info.fov, Math.max(80, it.len || 300)));
      cabeza.userData.ojo = { fovV: info.fovV || info.fov * 2 / 3 };
      g.add(conPie(z - 6));
      break;
    }
    case 'subject': {
      const pose = info.pose === 'sentado' && !info.base && !info.rig ? 'sentadoPiso' : (info.pose || 'pie'); // sentado sin silla = en el piso
      const f = Mo && Mo.persona ? Mo.persona(THREE, pose, info.estatura || 170, info.piel || null, info.persona, info.rig || null, !info.base) : maniqui(THREE, pose, info.estatura || 170, info.piel ? new THREE.Color(info.piel) : null);
      f.position.y = z; orientar(f); f.rotation.x = 0; g.add(f);
      break;
    }
    case 'bg': {
      // Papel sin fin: cae vertical, hace una curva de 50 cm y se extiende por el piso hacia el modelo (+Z local).
      const w = 2 * hw, m = matTex(THREE, COL.fondo, 'papel', 1 / 150, 1 / 150, { side: THREE.DoubleSide, roughness: .95 }), p = new THREE.Group();
      const papel = barridoPapel(THREE, w, 268, 50, 130); papel.material = m; papel.position.y = z; papel.receiveShadow = true; p.add(papel);
      if (Mo && Mo.portafondo) p.add(Object.assign(Mo.portafondo(THREE, w)).translateY(z).translateZ(-6)); else {
      const mm = mat(THREE, COL.metal);
      [-w / 2 - 4, w / 2 + 4].forEach(x => p.add(malla(THREE, new THREE.CylinderGeometry(1.5, 1.5, 285, 8), mm, x, z + 142, 3)));
      const barra = malla(THREE, new THREE.CylinderGeometry(1.5, 1.5, w + 12, 8), mm, 0, z + 280, 3); barra.rotation.z = Math.PI / 2; p.add(barra); }
      orientar(p); p.rotation.x = 0; g.add(p);
      break;
    }
    case 'reflector': case 'diffuser': {
      const r = info.mitad || 40;
      if (Mo && Mo.reflector) { cabeza.add(info.figura === 'reflector' ? Mo.reflector(THREE, r) : Mo.difusor(THREE, r)); g.add(conPie(z - r - 8)); break; }
      const hoja = info.figura === 'reflector'
        ? malla(THREE, new THREE.CircleGeometry(r, 36), mat(THREE, 0xf7f7f2, { side: THREE.DoubleSide, roughness: .5 }))
        : malla(THREE, new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false }));
      cabeza.add(hoja);
      if (info.figura === 'diffuser') { const m = mat(THREE, COL.metal); [[0, r], [0, -r], [-r, 0], [r, 0]].forEach(([x, y]) => cabeza.add(malla(THREE, new THREE.BoxGeometry(x ? 2.5 : 2 * r, y ? 2.5 : 2 * r, 2.5), m, x, y, 0))); }
      g.add(conPie(z - r));
      break;
    }
    case 'note': return null;
    case 'mueble': {
      const f = (Mo && info.mueble && Mo.mueble(THREE, info.mueble)) || mueble(THREE, info.mueble || { ancho: 100, prof: 70, alto: 75, familia: 'mesa' }); f.position.y = z; orientar(f); f.rotation.x = 0; g.add(f);
      if (info.fuente != null) f.traverse(o => { if (o.userData.pantalla) o.userData.fuente = info.fuente; });
      break;
    }
    case 'object': {
      const o = malla(THREE, new THREE.BoxGeometry(2 * hw, 50, 2 * hh), mat(THREE, 0xa9b0bb), 0, z + 25, 0); orientar(o); o.rotation.x = 0; g.add(o);
      break;
    }
    default: { // luces
      const luz = Mo && eq && info.figura !== 'window' && Mo.luz(THREE, eq.id, eq.tipo, eq.mod, colorReal(info.color));
      if (luz) {
        const u = luz.userData, p = conPie(z - u.abajo + 1.5); cabeza.add(luz); g.add(p); if (u.giro && u.incl && u.cabeza) art = u;
        if (u.zPie) p.children.forEach(c => { c.position.z += u.zPie; });
        // Generador al pie del soporte; caja de control colgada del poste.
        const ac = !info.base && ['pie', 'cstand'].includes(info.soporte || 'pie') && z > 80 && Mo.accesorio(THREE, u);
        if (ac) { const a = new THREE.Group(); a.add(ac); a.rotation.y = -rad(it.rot || 0); ac.position.set(0, u.pack ? 0 : Math.min(70, z * .4), u.pack ? 34 : (info.soporte === 'cstand' ? 45 : 0) + .5); g.add(a); }
        break;
      }
      if (Mo && Mo.ventana && info.figura === 'window') { cabeza.add(Mo.ventana(THREE, info.ancho || 140, colorReal(info.color))); break; }
      const fab = CABEZAS[info.figura] || CABEZAS.strobe;
      cabeza.add(fab(THREE, real, info));
      if (info.figura !== 'window') g.add(conPie(z - 12));
    }
  }
  if (cabeza.children.length) {
    orientar(cabeza);
    let nodo = cabeza; // de aquí salen la luz y el haz
    const Cz = raiz.LightingDiagramCabeza;
    if (art && Cz) {
      const F = raiz.LightingDiagramFormas, fo = F && F.luces && eq ? F.luces[eq.id] : null, ps = Cz.postura(it.rot || 0, it.tilt || 0, it.giro || 0, Cz.limites(fo));
      cabeza.rotation.y = -rad(ps.cuerpo.rot); cabeza.rotation.x = rad(ps.cuerpo.tilt);
      art.giro.rotation.y = -rad(ps.cabeza.giro); art.incl.rotation.x = rad(ps.cabeza.incl); nodo = art.cabeza;
      g.children.forEach(c => { if (c !== cabeza) c.rotation.y = -rad(ps.cuerpo.rot); }); // el pie sigue al cuerpo
    }
    if (info.luz) { const m = cabeza.children.find(c => c.userData.fuente); luzReal(THREE, info, real, nodo, m ? m.userData.fuente : info.figura === 'window' ? { forma: 'rect', ancho: info.ancho || 140, alto: 130, z: -4 } : info.tam ? { forma: 'disco', ancho: info.tam.ancho, alto: info.tam.alto, z: 14 - info.tam.prof } : null); }
    if (info.haz && it.beam && info.figura !== 'camera') {
      const o = info.haz.omni ? new THREE.Mesh(new THREE.SphereGeometry(it.len, 32, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .05, depthWrite: false }))
        : haz(THREE, info.haz.ang, info.rebote && info.rebote.distancia ? Math.max(20, Math.min(it.len || 260, info.rebote.distancia - 4)) : it.len || 260, color, .1); // con rebote, el haz llega hasta la mancha
      o.userData.haz = true; nodo.add(o);
    }
    if (info.rebote) g.add(manchaRebote(THREE, info.rebote, it, z));
    g.add(cabeza);
  }
  g.position.set(it.x, 0, it.y);
  if (info.figura === 'camera') { g.userData.nombre = it.label || 'Cámara'; g.userData.focal = it.focal; g.userData.num = info.num || 1; }
  if (info.figura === 'subject') { g.userData.sujeto = true; const p = g.children.find(c => c.userData.huesos); if (p) g.userData.persona = p; }
  if (info.etiqueta) g.userData.etq = info.etiqueta;
  // Sombras: todo lo sólido proyecta y recibe; los haces y lo que emite luz, no.
  g.traverse(o => { o.userData.id = it.id; if (o.isMesh) { const emite = o.material && (o.material.emissiveIntensity > .5 || (o.material.transparent && o.material.opacity < .6)); const luz = o.userData.haz || o.userData.humo; o.castShadow = !luz && !emite; o.receiveShadow = !luz; } });
  return g;
}

/** Sala: piso, cuadrícula de 1 m y cuatro paredes que miran hacia dentro (las que tapan se ocultan solas). */
function sala(THREE, s) {
  const g = new THREE.Group(); g.userData.sala = true;
  const piso = malla(THREE, new THREE.PlaneGeometry(s.ancho, s.largo), matTex(THREE, 0xffffff, 'concreto', s.ancho / 200, s.largo / 200, { roughness: .82, metalness: 0 }), s.ancho / 2, 0, s.largo / 2);
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; g.add(piso);
  const v = [];
  for (let x = 0; x <= s.ancho + .1; x += 100) v.push(new THREE.Vector3(x, .3, 0), new THREE.Vector3(x, .3, s.largo));
  for (let y = 0; y <= s.largo + .1; y += 100) v.push(new THREE.Vector3(0, .3, y), new THREE.Vector3(s.ancho, .3, y));
  const reja = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(v), new THREE.LineBasicMaterial({ color: COL.linea, transparent: true, opacity: .5 })); reja.userData.guia = true; g.add(reja);
  const m = matTex(THREE, 0xe9ebee, 'pintura', s.ancho / 180, s.alto / 180, { roughness: .95 });
  const zoclo = mat(THREE, 0xf2f3f4, { roughness: .5 });
  const pared = (ancho, x, z, giro) => { const p = malla(THREE, new THREE.PlaneGeometry(ancho, s.alto), m, x, s.alto / 2, z); p.rotation.y = giro; p.receiveShadow = true; g.add(p);
    const zo = malla(THREE, new THREE.PlaneGeometry(ancho, 9), zoclo, x + Math.sin(giro) * .6, 4.5, z + Math.cos(giro) * .6); zo.rotation.y = giro; zo.receiveShadow = true; g.add(zo); };
  pared(s.ancho, s.ancho / 2, 0, 0);                 // fondo de la planta (y = 0), mira hacia +Z
  pared(s.ancho, s.ancho / 2, s.largo, Math.PI);     // frente
  pared(s.largo, 0, s.largo / 2, Math.PI / 2);       // izquierda
  pared(s.largo, s.ancho, s.largo / 2, -Math.PI / 2); // derecha
  return g;
}

/** Escena completa sin renderer: sala + elementos. Usable en node para pruebas. */
function construir(THREE, doc, info) {
  const raizG = new THREE.Group();
  raizG.add(sala(THREE, doc.sala));
  const elems = new THREE.Group(); elems.userData.elementos = true;
  for (const it of doc.items) {
    const inf = info(it), f = figura(THREE, it, inf); if (f) elems.add(f);
    if (f && inf && inf.luz && inf.luz.humo > 0) f.traverse(o => { if (o.userData.humo) o.material.uniforms.sala.value.set(doc.sala.ancho, doc.sala.alto, doc.sala.largo); });
    if (inf && inf.sol) raizG.add(solPorVentana(THREE, it, inf));
  }
  raizG.add(elems);
  if (doc.plano && doc.plano.img) { const pl = planoEnPiso(THREE, doc.plano); if (pl) raizG.add(pl); }
  return raizG;
}
// Plano del lugar en el piso del 3D (como en la planta): una textura por imagen, que se reusa; al terminar de cargar se redibuja.
const TEX_PLANO = new Map(), alCargarPlano = new Set();
function planoEnPiso(THREE, p) {
  let t = TEX_PLANO.get(p.img);
  if (!t) {
    if (!raiz.Image) return null;
    const im = new raiz.Image(); t = new THREE.Texture(im); if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    im.onload = () => { t.needsUpdate = true; alCargarPlano.forEach(f => f()); };
    im.src = p.img; TEX_PLANO.clear(); TEX_PLANO.set(p.img, t);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(p.ancho, p.alto), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: p.opacidad, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = -(p.rot || 0) * Math.PI / 180;
  m.position.set(p.x + p.ancho / 2, .4, p.y + p.alto / 2); m.renderOrder = 1; m.userData.guia = true; m.userData.plano = true;
  return m;
}
/** Silueta de la ventana vista desde el sol: blanco lo que pasa por el vidrio. Con ella la mancha tiene la forma de la ventana y no la del cono. */
const SILUETAS = new Map();
function siluetaVentana(THREE, luz, esquinas) {
  const cam = new THREE.PerspectiveCamera(2 * luz.angle * 180 / Math.PI, 1, 10, 1e5); cam.position.copy(luz.position); cam.lookAt(luz.target.position); cam.updateMatrixWorld(true);
  const q = esquinas.map(e => { const p = e.clone().project(cam); return [(p.x + 1) / 2, (p.y + 1) / 2]; }), clave = q.flat().map(v => v.toFixed(3)).join();
  if (SILUETAS.has(clave)) return SILUETAS.get(clave);
  // Cada píxel guarda qué tan adentro está, en una rampa de 2 píxeles: así la orilla sale lisa y no en escalones.
  const n = 256, d = new Uint8Array(n * n * 4).fill(255), giro = Math.sign(q.reduce((s, a, i) => { const b = q[(i + 1) % 4]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) || 1;
  const lados = q.map((a, i) => { const b = q[(i + 1) % 4], x = b[0] - a[0], y = b[1] - a[1], l = giro * n / (Math.hypot(x, y) || 1); return [-y * l, x * l, (y * a[0] - x * a[1]) * l]; });
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) {
    let m = 1; for (const [A, B, C] of lados) m = Math.min(m, Math.max(0, .5 + (A * (x + .5) / n + B * (y + .5) / n + C) / 2));
    d[k] = d[k + 1] = d[k + 2] = Math.round(m * 255);
  }
  const t = new THREE.DataTexture(d, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  if (SILUETAS.size > 24) SILUETAS.clear();
  SILUETAS.set(clave, t); return t;
}
/**
 * Sol que entra por una ventana (luz natural): un reflector muy lejano (a 120 m los rayos ya llegan casi paralelos), afuera, alineado con los rayos y apenas más ancho que el
 * vidrio, así deja en el piso la mancha con la forma de la ventana y sombras nítidas. Solo se ve con «Luz: del set».
 * info.sol: { dir: [x, y, z] (y = altura), color, rel, dist }.
 */
function solPorVentana(THREE, it, info) {
  const S = info.sol, D = 12000, d = new THREE.Vector3(S.dir[0], S.dir[1], S.dir[2]).normalize();
  const centro = new THREE.Vector3(it.x, +it.z || 150, it.y), ancho = info.ancho || 140;
  const luz = new THREE.SpotLight(S.color || '#fff4e0', E0 * (S.rel || 1) * Math.pow(D + (S.dist || 250), 2), 0, Math.atan((Math.max(ancho, 130) / 2 + 30) / D) * 1.2, .08, 2);
  luz.position.copy(centro.clone().addScaledVector(d, -D));
  const blanco = new THREE.Object3D(); blanco.position.copy(centro.clone().addScaledVector(d, 200)); luz.target = blanco;
  luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.bias = -.0006; luz.shadow.normalBias = .6;
  if (luz.shadow.camera) { luz.shadow.camera.near = D - 300; luz.shadow.camera.far = D + 4000; }
  const giro = rad(it.rot || 0), lado = new THREE.Vector3(Math.cos(giro), 0, Math.sin(giro)), z0 = Math.max(0, centro.y - 65), z1 = centro.y + 65; // como la mancha de la planta (js/nucleo/sol.js)
  luz.map = siluetaVentana(THREE, luz, [[-1, z0], [1, z0], [1, z1], [-1, z1]].map(([u, y]) => centro.clone().addScaledVector(lado, u * ancho / 2).setY(y)));
  const frente = Math.abs(Math.sin(giro) * d.x - Math.cos(giro) * d.z); // qué tan de frente le pega el sol al vidrio
  luz.userData.vano = { centro: [centro.x, (z0 + z1) / 2, centro.z], lado: lado.toArray(), dir: d.toArray(), ancho, alto: z1 - z0, flujo: luz.intensity / (D * D) * ancho * (z1 - z0) * frente };
  luz.userData.luzSet = true; luz.userData.sol = true;
  const g = new THREE.Group(); g.userData.solDe = it.id; g.add(luz, blanco);
  return g;
}

/* ---------- Visor interactivo ---------- */
function crear(contenedor, opciones) {
  const THREE = raiz.THREE;
  if (!THREE) throw new Error('three.js no está cargado');
  let renderer, perdido = false;
  // En laptops con dos gráficas, pide la dedicada (la RTX) y no la integrada.
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { const err = new Error('sin-webgl'); err.causa = e; throw err; }
  renderer.setPixelRatio(Math.min(raiz.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  renderer.domElement.className = 'esq-3d-lienzo';
  // Si la gráfica suelta el contexto (pasa en WebKitGTK y con drivers que se reinician), el 3D se quedaba congelado.
  // Se detiene el afinado y se avisa al editor; si el contexto vuelve, se rearma aquí mismo (abajo).
  renderer.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault(); perdido = true; try { detener(); } catch (_) { }
    if (opciones && opciones.alPerderContexto) opciones.alPerderContexto();
  });
  renderer.domElement.setAttribute('aria-label', 'Vista 3D del esquema (arrastra para girar, rueda o pellizco para acercar)');
  contenedor.appendChild(renderer.domElement);
  // Si se pierde la gráfica (cambio de tarjeta, suspensión, reinicio del controlador), al volver se rearma la escena en vez de quedar en negro.
  let ultimaEscena = null;
  // (La pérdida se atiende arriba; si el contexto no vuelve en unos segundos, el editor arma una vista nueva.)
  renderer.domElement.addEventListener('webglcontextrestored', () => { perdido = false; renderer.shadowMap.needsUpdate = true; if (ultimaEscena) actualizar(...ultimaEscena); else pedir(); });

  // Render realista progresivo (js/vista3d/realista.js); si el equipo no puede, se queda el dibujo normal.
  const Re = raiz.LightingDiagramRealista; let acum = null, sorteo = null; const espejos = Re && Re.crearEspejos ? Re.crearEspejos(THREE, renderer) : null;
  if (Re) try { acum = Re.crearAcumulador(THREE, renderer); if (acum && !acum.sano()) { acum.liberar(); acum = null; } if (acum) sorteo = Re.crearSorteo(THREE); } catch (_) { acum = null; }
  const escena = new THREE.Scene(); if (sorteo) escena.add(sorteo.rebote, sorteo.blanco); escena.background = new THREE.Color(0xe6e9ee);
  // Entorno de estudio generado (sin archivos): reflejos suaves en metales y telas.
  let pm = null; try { pm = new THREE.PMREMGenerator(renderer); escena.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture; } catch (_) { pm = null; }
  const cielo = new THREE.HemisphereLight(0xffffff, 0x9aa1ad, 1.6); escena.add(cielo);
  const sol = new THREE.DirectionalLight(0xffffff, 1.3); sol.position.set(-.4, 1, .7); escena.add(sol); escena.add(sol.target);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0005; sol.shadow.radius = 3;
  // «set»: solo las luces del esquema (y un poco de ambiente); «trabajo»: luz pareja para acomodar cosas.
  let modo = (opciones && opciones.modoLuz) === 'set' ? 'set' : 'trabajo';
  let cieloBase = .2;
  function aplicarModo() {
    const set = modo === 'set';
    if (sorteo) { sorteo.rebote.visible = set; if (contenido && docActual) sorteo.preparar(contenido, docActual.sala); }
    cielo.intensity = set ? (sorteo ? Math.max(.04, sorteo.relleno() * 1.15) : .2) : .9; cieloBase = cielo.intensity; renderer.shadowMap.needsUpdate = true; sol.intensity = set ? 0 : 1.6; sol.castShadow = !set;
    escena.environmentIntensity = set ? .1 : .5;
    // Humo: además de los haces, una bruma pareja que aclara lo lejano (solo con «Luz: del set»).
    const humo = docActual && +docActual.humo > 0 ? +docActual.humo : 0;
    escena.fog = set && humo ? new THREE.FogExp2(0x30343b, .00035 * humo) : null;
    escena.background.set(set ? 0x23272e : 0xe6e9ee);
    if (contenido) contenido.traverse(o => {
      if (o.userData.luzSet) o.visible = set;
      if (o.isMesh && o.material && (o.material.name === 'emisor' || o.material.name === 'difusor')) o.material.emissiveIntensity = set ? o.material.userData.radiancia || .9 : .6;
    });
  }
  const cam = new THREE.PerspectiveCamera(45, 1, 5, 20000);
  const ctl = new THREE.OrbitControls(cam, renderer.domElement);
  ctl.maxPolarAngle = Math.PI / 2 - .02; ctl.minDistance = 40; ctl.maxDistance = 12000;
  let contenido = null, marco = null, pendiente = false, salaVista = '', selActual = null, docActual = null;
  let cubo = null, reflejo = null, tEntorno = 0, entornoSucio = true; const conReflejo = new Set(); // reflejos del set (ver capturarEntorno)

  // Vista por una cámara del set: otra cámara de three.js en la posición del cuerpo, con recuadro 3:2 y guías.
  const camSet = new THREE.PerspectiveCamera(40, 1, 2, 20000);
  let camId = null, guia = 'tercios', ojoActual = null, ocultos = [];
  const visor = raiz.document.createElement('div'); visor.className = 'esq-marco'; visor.hidden = true; contenedor.appendChild(visor);
  const activa = () => (camId != null && ojoActual ? camSet : cam);
  function guiasSVG(w, h) {
    const l = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(255,255,255,.65)" stroke-width="1"/>`;
    if (guia === 'tercios') return l(w / 3, 0, w / 3, h) + l(2 * w / 3, 0, 2 * w / 3, h) + l(0, h / 3, w, h / 3) + l(0, 2 * h / 3, w, 2 * h / 3);
    if (guia === 'centro') return l(w / 2 - 14, h / 2, w / 2 + 14, h / 2) + l(w / 2, h / 2 - 14, w / 2, h / 2 + 14);
    const pr = { '4:5': .8, '1:1': 1, '16:9': 16 / 9 }[guia]; if (!pr) return '';
    const rw = Math.min(w, h * pr), rh = rw / pr;
    return `<rect x="${(w - rw) / 2}" y="${(h - rh) / 2}" width="${rw}" height="${rh}" fill="none" stroke="rgba(255,255,255,.85)" stroke-dasharray="6 5"/>`;
  }
  // A qué distancia enfoca: al modelo más cercano al centro del cuadro; si no hay, a lo que esté en el centro.
  function distanciaFoco(propia) {
    const dir = camSet.getWorldDirection(new THREE.Vector3()), v = new THREE.Vector3(); let mejor = null, d = 0;
    for (const g of contenido.children.find(c => c.userData.elementos).children) if (g.userData.sujeto) {
      v.set(g.position.x, Math.max(20, (g.userData.alto || 160) - 14), g.position.z).sub(camSet.position); const z = v.dot(dir), a = Math.sqrt(Math.max(0, v.lengthSq() - z * z)) / Math.max(1, z);
      if (z > 30 && a < .9 && (mejor == null || a < mejor)) { mejor = a; d = z; }
    }
    if (mejor != null) return d;
    const r = new THREE.Raycaster(camSet.position, dir, 30), h = r.intersectObject(contenido, true).find(x => x.object.isMesh && !x.object.userData.haz && x.object.userData.id !== propia.userData.id);
    return h ? h.distance : 300;
  }
  function ajustarCamSet() {
    if (camId == null || !ojoActual) { visor.hidden = true; return; }
    const W = contenedor.clientWidth || 1, H = contenedor.clientHeight || 1, pr = 1.5;
    const fw = Math.min(W, H * pr), fh = fw / pr;
    // El recuadro 3:2 abarca el ángulo vertical del sensor; fuera de él se ve más escena (atenuada).
    camSet.aspect = W / H; camSet.fov = 2 * Math.atan(Math.tan(rad(ojoActual.fovV / 2)) * (H / fh)) * 180 / Math.PI; camSet.updateProjectionMatrix();
    visor.hidden = false;
    Object.assign(visor.style, { left: (W - fw) / 2 + 'px', top: (H - fh) / 2 + 'px', width: fw + 'px', height: fh + 'px' });
    visor.innerHTML = `<svg viewBox="0 0 ${fw} ${fh}">${guiasSVG(fw, fh)}</svg>`;
    const rot = raiz.document.createElement('span'); rot.textContent = `${ojoActual.nombre || 'Cámara'} · ${Math.round(ojoActual.focal || 0)} mm`; visor.appendChild(rot); // el nombre lo escribe quien hizo el esquema: va como texto, nunca como HTML
  }
  function colocarCamSet() {
    ocultos.forEach(o => { o.visible = true; }); ocultos = []; ojoActual = null;
    if (camId == null || !contenido) { ctl.enabled = true; ajustarCamSet(); return; }
    const elems = contenido.children.find(c => c.userData.elementos);
    const f = elems && elems.children.find(c => c.userData.id === camId);
    let ojo = null; if (f) f.traverse(o => { if (o.userData.ojo) ojo = o; });
    if (!ojo) { camId = null; ctl.enabled = true; ajustarCamSet(); return; }
    contenido.updateMatrixWorld(true);
    ojo.getWorldPosition(camSet.position); ojo.getWorldQuaternion(camSet.quaternion);
    ojoActual = Object.assign({}, ojo.userData.ojo, { nombre: f.userData.nombre, focal: f.userData.focal });
    ojoActual.foco = distanciaFoco(f);
    f.visible = false; ocultos.push(f); // el propio cuerpo taparía la vista
    ctl.enabled = false; ajustarCamSet();
  }
  /* ---------- Multicámara: programa grande arriba, una vista por cámara abajo (como un switcher) ---------- */
  let multi = false, programa = null, previa = null;
  const capa = raiz.document.createElement('div'); capa.className = 'esq-multi'; capa.hidden = true; contenedor.appendChild(capa);
  const camPool = [];
  // Cámaras del esquema: { id, num, nombre, focal, grupo, ojo }.
  function ojos() {
    const out = [], elems = contenido && contenido.children.find(c => c.userData.elementos);
    if (elems) for (const g of elems.children) { let ojo = null; g.traverse(o => { if (o.userData.ojo) ojo = o; }); if (ojo) out.push({ id: g.userData.id, num: g.userData.num, nombre: g.userData.nombre, focal: g.userData.focal, grupo: g, ojo }); }
    return out.sort((a, b) => a.num - b.num);
  }
  // Cámara de three.js puesta en el cuerpo de una cámara del esquema, para un recuadro de proporción «asp».
  function camaraDe(r, asp, i) {
    const c = camPool[i] || (camPool[i] = new THREE.PerspectiveCamera(40, 1, 2, 20000));
    r.ojo.getWorldPosition(c.position); r.ojo.getWorldQuaternion(c.quaternion);
    const fv = r.ojo.userData.ojo.fovV;
    c.aspect = asp; c.fov = asp >= 1.5 ? fv : 2 * Math.atan(Math.tan(rad(fv / 2)) * 1.5 / asp) * 180 / Math.PI; c.updateProjectionMatrix();
    return c;
  }
  function verDesde(r, c) { const vis = r.grupo.visible; r.grupo.visible = false; conEspejos(c, () => renderer.render(escena, c)); r.grupo.visible = vis; }
  // Pantallas de monitores: render a textura chica (320×180) de la cámara que muestran.
  const texturas = new Map();
  function actualizarPantallas(lista) {
    if (!contenido) return;
    const pantallas = []; contenido.traverse(o => { if (o.userData.pantalla && o.userData.fuente != null) pantallas.push(o); });
    for (const m of pantallas.slice(0, 4)) {
      const fuente = m.userData.fuente === 'programa' ? (programa != null ? programa : lista[0] && lista[0].id) : m.userData.fuente;
      const r = lista.find(x => x.id === fuente); if (!r) continue;
      let rt = texturas.get(m.uuid); if (!rt) { rt = new THREE.WebGLRenderTarget(320, 180); texturas.set(m.uuid, rt); }
      renderer.setRenderTarget(rt); verDesde(r, camaraDe(r, 320 / 180, 7)); renderer.setRenderTarget(null);
      if (m.material.map !== rt.texture) { m.material.dispose(); m.material = new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false }); }
    }
  }
  const caja3x2 = (x, y, w, h) => { const fw = Math.min(w, h * 1.5), fh = fw / 1.5; return { x: x + (w - fw) / 2, y: y + (h - fh) / 2, w: fw, h: fh }; };
  function disposicion(W, H, n) {
    const hp = n > 1 ? H * .66 : H;
    return { prog: caja3x2(0, 0, W, hp), tiles: Array.from({ length: Math.min(n, 8) }, (_, i) => caja3x2(i * W / Math.min(n, 8), hp, W / Math.min(n, 8), H - hp)) };
  }
  function dibujarMulti(lista) {
    const v = renderer.getSize(new THREE.Vector2()), W = v.x, H = v.y;
    if (!lista.length) { renderer.setScissorTest(false); renderer.render(escena, cam); capa.innerHTML = '<p class="esq-multi-msg">Agrega una cámara al esquema para la multivista.</p>'; return; }
    if (!lista.some(r => r.id === programa)) programa = lista[0].id;
    if (!lista.some(r => r.id === previa)) previa = (lista[1] || lista[0]).id;
    const L = disposicion(W, H, lista.length), vp = (b, f) => { renderer.setViewport(b.x, H - b.y - b.h, b.w, b.h); renderer.setScissor(b.x, H - b.y - b.h, b.w, b.h); f(); };
    renderer.setScissorTest(true); renderer.setScissor(0, 0, W, H); renderer.setClearColor(0x0b0d12, 1); renderer.clear();
    const pr = lista.find(r => r.id === programa);
    vp(L.prog, () => verDesde(pr, camaraDe(pr, L.prog.w / L.prog.h, 0)));
    if (lista.length > 1) lista.slice(0, 8).forEach((r, i) => vp(L.tiles[i], () => verDesde(r, camaraDe(r, L.tiles[i].w / L.tiles[i].h, i + 1))));
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.setClearColor(escena.background, 1);
    const etiqueta = r => `${r.num} · CAM ${r.num} · ${Math.round(r.focal || 0)} mm`;
    const caja = (b, cls, txt) => `<div class="${cls}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px"><span>${txt}</span></div>`;
    capa.innerHTML = caja(L.prog, 'prog', `PROGRAMA · CAM ${pr.num} · ${Math.round(pr.focal || 0)} mm`)
      + (lista.length > 1 ? lista.slice(0, 8).map((r, i) => caja(L.tiles[i], r.id === programa ? 'tile al-aire' : r.id === previa ? 'tile previa' : 'tile', etiqueta(r))).join('') : '');
    capa._tiles = lista.slice(0, 8).map((r, i) => Object.assign({ id: r.id }, L.tiles[i]));
  }
  /* Calidad: «auto» mide cuánto tarda cada cuadro y, si el equipo va lento, baja resolución y luego sombras. */
  let calidad = (opciones && opciones.calidad) || 'auto', tiempos = [], nivel = 2; // 2 alta · 1 media · 0 baja
  const muestrasMeta = () => !acum || multi || calidad === 'baja' || nivel === 0 ? 0 : calidad === 'alta' ? 256 : nivel === 2 ? 96 : 32;
  // Espejos: reflejan el set desde donde se mira. Nivel alto a todo detalle; en medio y en la multicámara, a la mitad; en baja, sin reflejo propio.
  const conEspejos = (c, f) => { const n = calidad === 'alta' ? 2 : calidad === 'baja' ? 0 : nivel; return espejos ? espejos.con(escena, c, !n ? 0 : n === 2 && !multi ? 1 : .5, f) : f(); };
  function aplicarCalidad() {
    const n = calidad === 'alta' ? 2 : calidad === 'baja' ? 0 : nivel;
    renderer.setPixelRatio(n === 2 ? Math.min(raiz.devicePixelRatio || 1, 2) : 1);
    renderer.shadowMap.enabled = n >= 1; renderer.shadowMap.needsUpdate = true;
    const Mo = raiz.LightingDiagramModelos; if (Mo && Mo.calidadVidrio) Mo.calidadVidrio(THREE, n === 2); entornoSucio = true;
    if (contenido) contenido.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
    redimensionar();
  }
  function medirCuadro(ms) {
    if (calidad !== 'auto' || nivel === 0) return;
    tiempos.push(ms); if (tiempos.length < 12) return;
    // Cuadro típico (mediana): las pausas sueltas al compilar shaders o cargar texturas no cuentan como equipo lento.
    const tipico = tiempos.sort((a, b) => a - b)[6]; tiempos = [];
    if (tipico > 40) { nivel--; aplicarCalidad(); }
  }
  alCargarTextura = () => { entornoSucio = true; pedir(); };
  /* ---------- Reflejos del set ----------
     Cuando la escena cambia y nada se mueve, se toma una foto de 360° desde el centro del set y se usa como reflejo en el
     metal, los espejos, el vidrio y las pantallas: el cromo muestra los softbox y el fondo de verdad. Lo mate sigue con el
     estudio genérico, así la luz y la exposición no cambian. En calidad baja no se toma (se queda el estudio genérico). */
  function centroSet() {
    const s = docActual.sala, el = contenido.children.find(c => c.userData.elementos), v = new THREE.Vector3(); let n = 0;
    if (el) for (const g of el.children) { if (g.userData.sujeto) continue; v.x += g.position.x; v.z += g.position.z; n++; }
    if (n) v.divideScalar(n); else v.set(s.ancho / 2, 0, s.largo / 2);
    v.y = Math.min(140, s.alto * .5); return v;
  }
  function soltarReflejo() { for (const m of conReflejo) { m.envMap = null; m.needsUpdate = true; } conReflejo.clear(); if (reflejo) { reflejo.dispose(); reflejo = null; } }
  function capturarEntorno() {
    tEntorno = 0; entornoSucio = false;
    const n = calidad === 'alta' ? 2 : calidad === 'baja' ? 0 : nivel, Mo = raiz.LightingDiagramModelos;
    if (!pm || !contenido || !docActual || !n || !Mo || !Mo.refleja) { soltarReflejo(); return; }
    try {
      const tam = n === 2 ? 256 : 128;
      if (!cubo || cubo.rt.width !== tam) { if (cubo) cubo.rt.dispose(); const rt = new THREE.WebGLCubeRenderTarget(tam, { type: THREE.HalfFloatType }); cubo = { rt, cam: new THREE.CubeCamera(4, 20000, rt) }; }
      cubo.cam.position.copy(centroSet()); cubo.cam.updateMatrixWorld(true);
      // Fuera de la foto: ayudas, el marco de selección y las personas (la sonda suele quedar dentro de alguien).
      const quitar = []; contenido.traverse(o => { if (o.visible && (o.userData.haz || o.userData.guia || o.userData.sujeto)) { o.visible = false; quitar.push(o); } }); if (marco && marco.visible) { marco.visible = false; quitar.push(marco); }
      const ant = renderer.getRenderTarget(); cubo.cam.update(renderer, escena); renderer.setRenderTarget(ant);
      quitar.forEach(o => { o.visible = true; });
      const nuevo = pm.fromCubemap(cubo.rt.texture), viejo = reflejo; reflejo = nuevo;
      const vistos = new Set(); contenido.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => { if (Mo.refleja(m)) vistos.add(m); }); });
      for (const m of conReflejo) if (!vistos.has(m)) { m.envMap = null; m.needsUpdate = true; conReflejo.delete(m); }
      for (const m of vistos) { if (!m.envMap || !conReflejo.has(m)) m.needsUpdate = true; m.envMap = nuevo.texture; m.envMapIntensity = Mo.fuerzaReflejo(m); conReflejo.add(m); }
      if (viejo) viejo.dispose();
    } catch (_) { soltarReflejo(); }
  }
  /* ---------- Afinado: cuando nada se mueve, suma muestras hasta que la imagen queda limpia ---------- */
  const barra = raiz.document.createElement('div'); barra.className = 'esq-afina'; barra.hidden = true; contenedor.appendChild(barra);
  let tAfinar = 0, turno = 0, afinando = false;
  // Para el diagnóstico: cuánto tardó el último afinado completo y los últimos tiempos de cuadro.
  let afinadoMs = null, cuadros = [];
  const porCamara = () => camId != null && !!ojoActual && !multi;
  // «Zonas y histograma»: justo después de dibujar (el lienzo todavía tiene el cuadro) se copia el recuadro de la cámara en chico
  // y se le pasa al editor. Como mucho cada 300 ms, y siempre al terminar de afinar el render.
  let alCuadro = null, tCuadro = 0, lienzoCuadro = null;
  function avisarCuadro(final) {
    if (!alCuadro || !porCamara() || !visor.offsetWidth) return;
    const ahora = raiz.performance ? raiz.performance.now() : Date.now(); if (!final && ahora - tCuadro < 300) return; tCuadro = ahora;
    try {
      const l = renderer.domElement, k = l.width / (contenedor.clientWidth || 1), m = [visor.offsetLeft * k, visor.offsetTop * k, visor.offsetWidth * k, visor.offsetHeight * k];
      const w = 240, h = Math.max(1, Math.round(w * m[3] / m[2]));
      lienzoCuadro = lienzoCuadro || raiz.document.createElement('canvas'); lienzoCuadro.width = w; lienzoCuadro.height = h;
      const x = lienzoCuadro.getContext('2d', { willReadFrequently: true }); x.drawImage(l, m[0], m[1], m[2], m[3], 0, 0, w, h);
      alCuadro(x.getImageData(0, 0, w, h), visor);
    } catch (_) { }
  }
  // Por la cámara se ve la exposición que saldría con su f/, ISO y velocidad, y una viñeta ligera.
  const acabado = () => ({ luz: porCamara() && modo === 'set' && Number.isFinite(ojoActual.expo) ? Math.pow(2, Math.max(-6, Math.min(6, ojoActual.expo))) : 1, vineta: porCamara() ? .35 : 0 });
  // Haces, cuadrícula y marco de selección son ayudas: no salen en la foto ni en la multicámara.
  function ayudas() {
    const ver = !porCamara() && !multi;
    if (contenido) contenido.traverse(o => { if (o.userData.haz || o.userData.guia) o.visible = ver; });
    if (marco && !arrastre) marco.visible = ver;
  }
  function detener() {
    turno++; raiz.clearTimeout(tAfinar); if (!afinando) return; afinando = false; barra.hidden = true;
    if (sorteo) sorteo.restaurar(); cielo.intensity = cieloBase; if (docActual) luzTrabajo(docActual.sala); sol.intensity = modo === 'set' ? 0 : 1.6; renderer.shadowMap.needsUpdate = true;
  }
  function sumarMuestra(i) {
    const c = activa(), s = docActual.sala, t = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (modo === 'set') { sorteo.muestra(i); sorteo.rebote.shadow.needsUpdate = true; cielo.intensity = .02; }
    else { // Luz de trabajo: un sol con orilla suave y un cielo que se reparte por todas direcciones (marca los rincones).
      const d = Math.max(s.ancho, s.largo), u = Re.azar(i, 2), v = Re.azar(i, 3), [x, y] = Re.disco(u, v); cielo.intensity = cieloBase * .3;
      if (i % 2) { luzTrabajo(s); sol.position.x += x * d * .12; sol.position.z += y * d * .12; sol.intensity = 3.2; }
      else { const h = Math.max(.12, Math.sqrt(1 - u)); sol.position.copy(sol.target.position).add(new THREE.Vector3(x * d * 1.5, h * d * 1.5, y * d * 1.5)); sol.intensity = 1.3; }
      sol.updateMatrixWorld(true);
    }
    renderer.shadowMap.needsUpdate = true;
    const pos = c.position.clone(); c.setViewOffset(t.x, t.y, Re.azar(i, 0) - .5, Re.azar(i, 1) - .5, t.x, t.y);
    if (porCamara() && ojoActual.apertura && ojoActual.focal) { const [x, y] = Re.disco(Re.azar(i, 11), Re.azar(i, 12)), r = Re.apertura(ojoActual.focal, ojoActual.apertura) / 2; Re.correrLente(c, x * r, y * r, ojoActual.foco || 300); }
    conEspejos(c, () => acum.sumar(escena, c));
    c.position.copy(pos); c.clearViewOffset(); c.updateMatrixWorld(true);
  }
  function afinar() {
    const meta = muestrasMeta(); if (!meta || !contenido || pendiente) return;
    if (entornoSucio) capturarEntorno();
    const mio = ++turno, t0 = raiz.performance ? raiz.performance.now() : 0; let i = 0, antes = 0, lentos = 0; afinando = true; acum.reiniciar();
    const paso = ahora => {
      if (mio !== turno) return;
      // Si cada muestra tarda demasiado en este equipo, «auto» baja de nivel (menos muestras).
      if (antes && calidad === 'auto' && ahora - antes > 120 && ++lentos > 6 && nivel > 1) { nivel = 1; detener(); aplicarCalidad(); return; }
      antes = ahora; sumarMuestra(i++);
      if (i >= 8 || i >= meta) acum.mostrar(acabado());
      barra.hidden = i < 8 || i >= meta; barra.style.setProperty('--avance', Math.round(i / meta * 100) + '%');
      if (i < meta) raiz.requestAnimationFrame(paso); else { if (t0) afinadoMs = { ms: Math.round(ahora - t0), muestras: meta }; detener(); avisarCuadro(true); }
    };
    raiz.requestAnimationFrame(paso);
  }
  const dibujar = () => {
    pendiente = false; detener(); aplicarPose(); ayudas();
    const t0 = raiz.performance ? raiz.performance.now() : 0;
    const lista = contenido ? ojos() : [];
    if (lista.length) actualizarPantallas(lista);
    if (multi) dibujarMulti(lista);
    else if (muestrasMeta()) {
      const t = renderer.getDrawingBufferSize(new THREE.Vector2()); acum.tam(t.x, t.y); acum.reiniciar();
      conEspejos(activa(), () => acum.sumar(escena, activa())); acum.mostrar(acabado());
      raiz.clearTimeout(tAfinar); if (!arrastre && !jalon && !cayendo.length && !tc.dragging) tAfinar = raiz.setTimeout(afinar, 160);
    } else { renderer.toneMappingExposure = acabado().luz; conEspejos(activa(), () => renderer.render(escena, activa())); renderer.toneMappingExposure = 1; }
    pintarEtiquetas(); pintarRig(); soltarViejos(); avisarCuadro(false);
    // Reflejos: con render realista se toman al empezar a afinar (sin cuadro de más); sin él, un momento después de quedarse quieto.
    if (entornoSucio && (calidad === 'baja' || (calidad === 'auto' && !nivel))) capturarEntorno();
    else if (entornoSucio && !muestrasMeta() && !tEntorno && !multi && !arrastre && !jalon && !cayendo.length && !tc.dragging) tEntorno = raiz.setTimeout(() => { capturarEntorno(); pedir(); }, 120);
    if (t0) { const ms = raiz.performance.now() - t0; medirCuadro(ms); cuadros.push(ms); if (cuadros.length > 60) cuadros.shift(); }
  };
  // Fundido: se fotografía el cuadro actual y se desvanece encima del nuevo.
  function fundido(seg) {
    dibujar();
    const img = raiz.document.createElement('img'); img.className = 'esq-fundido'; img.src = renderer.domElement.toDataURL();
    contenedor.appendChild(img);
    cortar(); dibujar();
    img.style.transition = `opacity ${seg}s linear`;
    raiz.requestAnimationFrame(() => raiz.requestAnimationFrame(() => { img.style.opacity = '0'; }));
    raiz.setTimeout(() => img.remove(), seg * 1000 + 100);
  }
  function cortar() { const a = programa; programa = previa; previa = a; avisar(); }
  const avisar = () => { if (opciones && opciones.alCambiarMulti) opciones.alCambiarMulti({ multi, programa, previa }); };
  const pedir = () => { if (!pendiente) { pendiente = true; raiz.requestAnimationFrame(dibujar); } };
  alCargarPlano.add(() => pedir());
  ctl.addEventListener('change', pedir);

  function luzTrabajo(s) { const d = Math.max(s.ancho, s.largo); sol.target.position.set(s.ancho / 2, 0, s.largo / 2); sol.position.set(s.ancho / 2 - d * .35, d * 1.1, s.largo / 2 + d * .6); sol.updateMatrixWorld(true); sol.target.updateMatrixWorld(true); }
  function encuadrar(s) {
    const d = Math.max(s.ancho, s.largo);
    ctl.target.set(s.ancho / 2, Math.min(100, s.alto / 2), s.largo / 2);
    cam.position.set(s.ancho / 2 + d * .25, s.alto + d * .55, s.largo + d * .55);
    cam.far = d * 12; cam.updateProjectionMatrix(); ctl.update();
    // Sombra de la luz de trabajo: cubre toda la sala.
    luzTrabajo(s); const c = sol.shadow.camera; c.left = c.bottom = -d * .8; c.right = c.top = d * .8; c.near = 10; c.far = d * 3; c.updateProjectionMatrix();
  }
  // Puntos de vista rápidos alrededor de la sala.
  function puntoDeVista(nombre) {
    if (!docActual) return; const s = docActual.sala, d = Math.max(s.ancho, s.largo), cx = s.ancho / 2, cz = s.largo / 2;
    if (camId != null) { camId = null; colocarCamSet(); }
    if (nombre === 'arriba') { ctl.target.set(cx, 0, cz); cam.position.set(cx, d * 1.25, cz + 1); }
    else if (nombre === 'frente') { ctl.target.set(cx, 110, cz); cam.position.set(cx, 150, s.largo + d * .75); }
    else if (nombre === 'lado') { ctl.target.set(cx, 110, cz); cam.position.set(s.ancho + d * .75, 150, cz); }
    else { encuadrar(s); return pedir(); }
    ctl.update(); pedir();
  }
  function redimensionar() {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); ajustarCamSet(); pedir();
  }
  const ro = raiz.ResizeObserver ? new raiz.ResizeObserver(redimensionar) : null;
  if (ro) ro.observe(contenedor); else raiz.addEventListener('resize', redimensionar);

  function liberar(o) { o.traverse(x => { const rt = texturas.get(x.uuid); if (rt) { rt.dispose(); texturas.delete(x.uuid); } if (x.isLight && x.dispose) x.dispose(); if (x.geometry && !x.geometry.userData.compartido) x.geometry.dispose(); if (x.material) [].concat(x.material).forEach(m => { if (!m.userData.compartido) m.dispose(); }); }); }
  // Lo reemplazado se libera después de dibujar lo nuevo: si se hace antes, three.js tira los shaders y los recompila en cada cambio.
  let viejos = [];
  function soltarViejos() { const v = viejos; viejos = []; v.forEach(liberar); }
  function marcar() {
    if (marco) { escena.remove(marco); marco.geometry.dispose(); marco = null; }
    if (selActual == null || !contenido) return;
    const elems = contenido.children.find(c => c.userData.elementos);
    const f = elems && elems.children.find(c => c.userData.id === selActual);
    if (!f) return;
    const caja = new THREE.Box3();
    f.traverse(o => { if (o.isMesh && !o.userData.haz) { o.geometry.computeBoundingBox(); caja.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    if (caja.isEmpty()) return;
    marco = new THREE.Box3Helper(caja.expandByScalar(4), COL.sel); escena.add(marco);
  }
  function actualizar(doc, sel, info) {
    detener(); docActual = doc; ultimaEscena = [doc, sel, info];
    if (contenido) { escena.remove(contenido); viejos.push(contenido); }
    contenido = construir(THREE, doc, info); escena.add(contenido); if (espejos) espejos.preparar(contenido); aplicarModo(); entornoSucio = true;
    // Altura de cada elemento (para su etiqueta) y texto de la etiqueta.
    const el = contenido.children.find(c => c.userData.elementos);
    if (el) for (const g of el.children) { const b = new THREE.Box3(); g.traverse(o => { if (o.isMesh && !o.userData.haz) b.expandByObject(o); }); g.userData.alto = b.isEmpty() ? 100 : b.max.y; }
    contenido.updateMatrixWorld(true);
    const clave = `${doc.sala.ancho}x${doc.sala.largo}x${doc.sala.alto}`;
    if (clave !== salaVista) { salaVista = clave; encuadrar(doc.sala); }
    selActual = sel; colocarCamSet(); marcar(); ponerAsas(); ctl.enabled = editable(); pedir();
  }
  function seleccionar(sel) { selActual = sel; marcar(); ponerAsas(); pedir(); }

  // Clic (sin arrastrar) sobre un elemento lo selecciona; en el vacío, quita la selección.
  /* ---------- Edición directa en 3D ----------
     Herramienta «mover»: arrastrar un objeto lo lleva por el piso (con lo que tenga encima).
     «girar» y «altura»: asas (TransformControls) sobre lo elegido. Arrastrar el vacío gira la vista,
     clic derecho desplaza, la rueda acerca hacia el cursor, doble clic centra en un objeto. */
  const ray = new THREE.Raycaster(), p = new THREE.Vector2(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let herr = 'mover', arrastre = null, abajo = null;
  const op = opciones || {};
  const elementos = () => contenido && contenido.children.find(c => c.userData.elementos);
  const grupoDe = id => { const e = elementos(); return e && e.children.find(c => c.userData.id === id); };
  function rayo(cx, cy) { const r = renderer.domElement.getBoundingClientRect(); p.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(p, activa()); }
  function tocado(cx, cy) {
    const el = elementos(); if (!el) return null; rayo(cx, cy);
    const h = ray.intersectObjects(el.children, true).find(x => !x.object.userData.haz && !x.object.isLight);
    return h ? h.object.userData.id : null;
  }
  function enPiso(cx, cy) { rayo(cx, cy); const v = new THREE.Vector3(); return ray.ray.intersectPlane(plano, v) ? v : null; }
  const editable = () => !multi && camId == null && !op.soloVer;
  ctl.zoomToCursor = true; ctl.screenSpacePanning = true;

  // Asas para girar y subir/bajar.
  const tc = new THREE.TransformControls(cam, renderer.domElement);
  const asa = tc.getHelper ? tc.getHelper() : tc; escena.add(asa);
  tc.setSpace('world'); tc.setSize(.9); tc.setRotationSnap(rad(5)); tc.setTranslationSnap(5);
  const proxy = new THREE.Object3D(); escena.add(proxy);
  let tcInicio = null;
  tc.addEventListener('dragging-changed', e => {
    ctl.enabled = !e.value && editable();
    if (e.value) { const g = grupoDe(selActual); tcInicio = { y: proxy.position.y, rot: g ? g.rotation.y : 0 }; return; }
    const g = grupoDe(selActual); if (!g || !tcInicio) return;
    if (herr === 'girar') { const d = g.rotation.y - tcInicio.rot; if (Math.abs(d) > 1e-4 && op.alSoltar) op.alSoltar(selActual, { drot: -d * 180 / Math.PI }); }
    if (herr === 'altura') { const d = proxy.position.y - tcInicio.y; if (Math.abs(d) > .5 && op.alSoltar) op.alSoltar(selActual, { dz: d }); }
    tcInicio = null;
  });
  tc.addEventListener('objectChange', () => {
    const g = grupoDe(selActual); if (!g) return;
    if (herr === 'altura' && tcInicio) g.position.y = proxy.position.y - tcInicio.y;
    renderer.shadowMap.needsUpdate = true; pedir();
  });
  tc.addEventListener('change', pedir);
  function ponerAsas() {
    tc.detach(); asa.visible = false;
    const g = selActual != null && editable() && herr !== 'mover' && grupoDe(selActual);
    if (!g) return;
    if (herr === 'girar') { tc.setMode('rotate'); tc.showX = false; tc.showZ = false; tc.showY = true; tc.attach(g); }
    else {
      const b = new THREE.Box3().setFromObject(g); proxy.position.set(g.position.x, b.isEmpty() ? 100 : (b.min.y + b.max.y) / 2, g.position.z);
      tc.setMode('translate'); tc.showX = false; tc.showZ = false; tc.showY = true; tc.attach(proxy);
    }
    asa.visible = true;
  }

  // Captura: decide antes que la órbita si el arrastre es de un objeto.
  renderer.domElement.addEventListener('pointerdown', e => {
    abajo = [e.clientX, e.clientY];
    if (e.button !== 0 || !contenido || !editable() || tc.axis) return;
    const id = tocado(e.clientX, e.clientY);
    if (id == null || herr !== 'mover') return;
    const ini = enPiso(e.clientX, e.clientY); if (!ini) return;
    const ids = op.cargaDe ? op.cargaDe(id) : [id];
    arrastre = { id, ini, grupos: ids.map(grupoDe).filter(Boolean), movido: false, puntero: e.pointerId };
    arrastre.base = arrastre.grupos.map(g => g.position.clone());
    ctl.enabled = false;
    try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_) { }
  }, true);
  let hover = 0;
  renderer.domElement.addEventListener('pointermove', e => {
    if (arrastre) {
      const v = enPiso(e.clientX, e.clientY); if (!v) return;
      const dx = v.x - arrastre.ini.x, dz = v.z - arrastre.ini.z;
      if (!arrastre.movido && Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) < 4) return;
      arrastre.movido = true; contenedor.classList.add('arrastrando');
      const s = docActual && docActual.sala, g0 = arrastre.base[0];
      const ddx = s ? Math.min(s.ancho, Math.max(0, g0.x + dx)) - g0.x : dx, ddz = s ? Math.min(s.largo, Math.max(0, g0.z + dz)) - g0.z : dz;
      // Topa con lo que hay: se pide el tramo desde donde va, y la física dice hasta dónde llega. Con Alt, sin choques.
      const va = arrastre.d || [0, 0]; let fx = ddx, fz = ddz; if (op.limitar && !e.altKey) { const m = op.limitar(arrastre.id, g0.x + va[0], g0.z + va[1], ddx - va[0], ddz - va[1]); fx = va[0] + m.dx; fz = va[1] + m.dy; contenedor.classList.toggle('topando', !!(m.toca && m.toca.length)); }
      arrastre.grupos.forEach((g, k) => { g.position.x = arrastre.base[k].x + fx; g.position.z = arrastre.base[k].z + fz; });
      arrastre.d = [fx, fz]; if (marco) marco.visible = false; renderer.shadowMap.needsUpdate = true; pedir();
      return;
    }
    if (hover) return;
    hover = raiz.requestAnimationFrame(() => { hover = 0; contenedor.classList.toggle('sobre-objeto', editable() && herr === 'mover' && tocado(e.clientX, e.clientY) != null); });
  });
  function terminarArrastre() {
    const a = arrastre; arrastre = null; contenedor.classList.remove('arrastrando', 'topando'); ctl.enabled = editable();
    if (!a) return false;
    if (a.movido && a.d && op.alSoltar) { op.alSoltar(a.id, { dx: a.d[0], dy: a.d[1] }); return true; }
    return false;
  }
  renderer.domElement.addEventListener('pointercancel', terminarArrastre);
  renderer.domElement.addEventListener('pointerup', e => {
    const fueArrastre = terminarArrastre();
    if (fueArrastre || !abajo || Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) > 5 || !contenido) { abajo = null; return; }
    abajo = null;
    const r = renderer.domElement.getBoundingClientRect();
    // En multivista, tocar una vista la pone en previa (y tocar la previa la corta al aire).
    if (multi) {
      const x = e.clientX - r.left, y = e.clientY - r.top, t = (capa._tiles || []).find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      if (t) { if (t.id === previa) cortar(); else { previa = t.id; avisar(); } pedir(); }
      return;
    }
    if (tc.dragging || e.button !== 0) return;
    if (op.alSeleccionar) op.alSeleccionar(tocado(e.clientX, e.clientY));
  });
  // Doble clic: la órbita gira alrededor de ese objeto y se acerca.
  renderer.domElement.addEventListener('dblclick', e => {
    const id = tocado(e.clientX, e.clientY), g = id != null && grupoDe(id); if (!g) return;
    const b = new THREE.Box3(); g.traverse(o => { if (o.isMesh && !o.userData.haz) b.expandByObject(o); });
    const c = b.getCenter(new THREE.Vector3()), tam = Math.max(60, b.getSize(new THREE.Vector3()).length());
    const dir = cam.position.clone().sub(ctl.target).normalize();
    ctl.target.copy(c); cam.position.copy(c).addScaledVector(dir, tam * 2.2); ctl.update(); pedir();
  });

  /* Etiquetas flotantes: nombre (y una línea más) sobre cada elemento. */
  const capaEtq = raiz.document.createElement('div'); capaEtq.className = 'esq-etq'; contenedor.appendChild(capaEtq);
  let verEtq = op.etiquetas !== false;
  const v3 = new THREE.Vector3();
  function pintarEtiquetas() {
    const el = elementos();
    if (!verEtq || !el || multi || camId != null) { capaEtq.hidden = true; return; }
    capaEtq.hidden = false;
    const W = contenedor.clientWidth, H = contenedor.clientHeight, c = activa();
    let html = '';
    for (const g of el.children) {
      const e = g.userData.etq; if (!e || g.visible === false) continue;
      v3.set(g.position.x, (g.userData.alto || 100) + g.position.y + 8, g.position.z).project(c);
      if (v3.z > 1 || Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.1) continue;
      html += `<span class="${g.userData.id === selActual ? 'sel' : ''}" style="left:${((v3.x + 1) / 2 * W).toFixed(0)}px;top:${((1 - v3.y) / 2 * H).toFixed(0)}px">${e.t}${e.s ? `<small>${e.s}</small>` : ''}</span>`;
    }
    capaEtq.innerHTML = html;
  }

  /* ---------- Esqueleto: puntos sobre el cuerpo que se jalan con el mouse o el dedo ---------- */
  const Ps = raiz.LightingDiagramPose, capaRig = raiz.document.createElement('div'); capaRig.className = 'esq-rig'; capaRig.hidden = true; contenedor.appendChild(capaRig);
  let rigId = null, rigSel = null, jalon = null;
  const NOM_PUNTO = { cabeza: 'Mirada', pecho: 'Torso', cadera: 'Agacharse', codoI: 'Codo izquierdo', codoD: 'Codo derecho', manoI: 'Mano izquierda', manoD: 'Mano derecha', rodillaI: 'Rodilla izquierda', rodillaD: 'Rodilla derecha', pieI: 'Pie izquierdo', pieD: 'Pie derecho' };
  const personaDe = id => { const g = id != null && grupoDe(id); return g && g.userData.persona ? { g, p: g.userData.persona } : null; };
  if (Ps) for (const n of Object.keys(Ps.PUNTOS)) { const b = raiz.document.createElement('button'); b.type = 'button'; b.className = 'p-' + n.replace(/[ID]$/, ''); b.title = NOM_PUNTO[n]; b.setAttribute('aria-label', NOM_PUNTO[n]); b.dataset.p = n; capaRig.appendChild(b); b.addEventListener('pointerdown', e => empezarJalon(e, n)); }
  function pintarRig() {
    const x = Ps && !multi && personaDe(rigId); capaRig.hidden = !x; if (!x) return;
    const W = contenedor.clientWidth, H = contenedor.clientHeight, c = activa(), e = x.p.userData.escala, pts = Ps.puntos(x.p.userData.huesos); x.p.updateWorldMatrix(true, false);
    for (const b of capaRig.children) { const v = v3.set(...pts[b.dataset.p]).multiplyScalar(e); x.p.localToWorld(v); v.project(c); b.hidden = v.z > 1; b.style.left = ((v.x + 1) / 2 * W).toFixed(1) + 'px'; b.style.top = ((1 - v.y) / 2 * H).toFixed(1) + 'px'; b.classList.toggle('sel', Ps.PUNTOS[b.dataset.p] === rigSel); }
  }
  /** Cambia la pose de una persona sin rehacer la escena (mientras se jala o se mueve un control). */
  let porPosar = null; // si llegan muchos movimientos juntos, el cuerpo se rehace una vez por cuadro
  function posar(id, rig) { porPosar = [id, rig]; pedir(); }
  function aplicarPose() {
    if (!porPosar) return; const [id, rig] = porPosar; porPosar = null; const x = personaDe(id); if (!x) return; const [pose, alto, piel, per, sin] = x.p.userData.arg, n = raiz.LightingDiagramModelos.persona(THREE, pose, alto, piel, per, rig, sin);
    n.position.copy(x.p.position); n.rotation.copy(x.p.rotation); n.traverse(o => { o.userData.id = id; if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    x.g.remove(x.p); x.g.add(n); x.g.userData.persona = n; if (marco) marco.visible = false; renderer.shadowMap.needsUpdate = true;
  }
  function empezarJalon(e, cual) {
    const x = personaDe(rigId); if (!x || e.button > 0) return; e.preventDefault(); e.stopPropagation();
    rigSel = Ps.PUNTOS[cual]; if (op.alElegirArticulacion) op.alElegirArticulacion(rigSel);
    const esc3 = x.p.userData.escala, p0 = x.p.localToWorld(new THREE.Vector3(...Ps.puntos(x.p.userData.huesos)[cual]).multiplyScalar(esc3)), frente = activa().getWorldDirection(new THREE.Vector3());
    jalon = { cual, rig: x.p.userData.rig, med: x.p.userData.med, e: esc3, plano: new THREE.Plane().setFromNormalAndCoplanarPoint(frente, p0), inv: x.p.matrixWorld.clone().invert(), ini: null, p0, nuevo: null };
    rayo(e.clientX, e.clientY); jalon.ini = ray.ray.intersectPlane(jalon.plano, new THREE.Vector3()); ctl.enabled = false; try { e.target.setPointerCapture(e.pointerId); } catch (_) { }
    const mover = ev => { if (!jalon || !jalon.ini) return; rayo(ev.clientX, ev.clientY); const v = ray.ray.intersectPlane(jalon.plano, new THREE.Vector3()); if (!v) return; v.sub(jalon.ini).add(jalon.p0).applyMatrix4(jalon.inv).divideScalar(jalon.e); jalon.nuevo = Ps.alcanzar(jalon.rig, jalon.med, jalon.cual, v.toArray()); posar(rigId, jalon.nuevo); if (op.alPosar) op.alPosar(rigId, jalon.nuevo, false); };
    const fin = () => { e.target.removeEventListener('pointermove', mover); e.target.removeEventListener('pointerup', fin); e.target.removeEventListener('pointercancel', fin); const j = jalon; jalon = null; ctl.enabled = editable(); if (j && j.nuevo && op.alPosar) op.alPosar(rigId, j.nuevo, true); pedir(); };
    e.target.addEventListener('pointermove', mover); e.target.addEventListener('pointerup', fin); e.target.addEventListener('pointercancel', fin); pedir();
  }

  /* ---------- Caída: lo que se quedó sin apoyo baja con su aceleración y un rebote corto ---------- */
  let cayendo = [];
  function caer(lista) {
    const F = raiz.LightingDiagramFisica; if (!F) return; if (raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t0 = raiz.performance.now(), mia = cayendo = lista.map(x => Object.assign({}, x));
    const paso = ahora => { if (mia !== cayendo) return; let vivo = false; for (const c of mia) { const g = grupoDe(c.id); if (!g) continue; const h = F.caida(c.h, Math.max(0, ahora - t0) / 1000); g.position.y = h == null ? 0 : h; if (h != null) vivo = true; } if (!vivo) cayendo = []; renderer.shadowMap.needsUpdate = true; pedir(); if (vivo) raiz.requestAnimationFrame(paso); };
    for (const c of mia) { const g = grupoDe(c.id); if (g) g.position.y = c.h; } raiz.requestAnimationFrame(paso);
  }

  redimensionar();
  return {
    caer,
    /** Muestra las manijas del esqueleto de una persona (null = ninguna); art = articulación resaltada. */
    esqueleto(id, art) { rigId = id == null ? null : id; if (art !== undefined) rigSel = art; pedir(); return rigId; },
    posar,
    /** Mirar por la cámara «id» del esquema (null = volver a la órbita). guia: tercios | centro | 4:5 | 1:1 | 16:9 | ninguna. */
    verPorCamara(id, g) { camId = id; if (g) guia = g; colocarCamSet(); pedir(); return camId; },
    /** Multicámara: activar, elegir programa/previa, cortar o fundir. Devuelve el estado. */
    multicamara(on) { multi = !!on; capa.hidden = !multi; ctl.enabled = !multi && camId == null; if (!multi) capa.innerHTML = ''; avisar(); pedir(); return multi; },
    previa(id) { if (id != null) { previa = id; avisar(); pedir(); } return previa; },
    programa(id) { if (id != null) { programa = id; avisar(); pedir(); } return programa; },
    cortar() { cortar(); pedir(); },
    fundido(seg) { fundido(seg || 1); },
    camaras() { return contenido ? ojos().map(r => ({ id: r.id, num: r.num, nombre: r.nombre })) : []; },
    estadoMulti() { return { multi, programa, previa }; },
    /** auto | alta | baja. Devuelve también el nivel que eligió «auto» (2 alta, 1 media, 0 baja). */
    calidad(c) { if (c) { calidad = c; if (c === 'auto') { nivel = 2; tiempos = []; } aplicarCalidad(); } return { calidad, nivel }; },
    /** Herramienta del 3D: mover | girar | altura. */
    herramienta(h) { if (h) { herr = h; ponerAsas(); pedir(); } return herr; },
    /** Zonas y histograma: fn(imageData, recuadro) después de cada cuadro visto por una cámara; null lo apaga. */
    zonas(fn) { alCuadro = typeof fn === 'function' ? fn : null; tCuadro = 0; pedir(); },
    vistaRapida(nombre) { puntoDeVista(nombre); },
    etiquetas(on) { verEtq = !!on; pedir(); return verEtq; },
    /** Punto del piso bajo una posición de la pantalla, en coordenadas del esquema (cm): { x, y } o null. */
    puntoPiso(cx, cy) { const v = enPiso(cx, cy); return v ? { x: v.x, y: v.z } : null; },
    modoLuz(m) { if (m) { modo = m === 'set' ? 'set' : 'trabajo'; aplicarModo(); entornoSucio = true; pedir(); } return modo; },
    actualizar, seleccionar, redimensionar, centrar() { if (docActual) encuadrar(docActual.sala); pedir(); },
    /** Dónde se ve un elemento en la pantalla (px de la ventana); null si no está o queda detrás de la cámara. */
    posicionPantalla(id) {
      const elems = contenido && contenido.children.find(c => c.userData.elementos);
      const f = elems && elems.children.find(c => c.userData.id === id); if (!f) return null;
      const caja = new THREE.Box3(); f.traverse(o => { if (o.isMesh && !o.userData.haz) caja.expandByObject(o); });
      const v = caja.getCenter(new THREE.Vector3()).project(activa()); if (v.z > 1) return null;
      const r = renderer.domElement.getBoundingClientRect();
      return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
    },
    /** Imagen PNG de lo que se ve (por una cámara, recortada a su cuadro 3:2). Promesa de Blob. */
    foto() {
      if (acum && acum.n > 8 && muestrasMeta()) acum.mostrar(acabado()); else dibujar();
      const l = renderer.domElement, k = l.width / (contenedor.clientWidth || 1), m = porCamara() ? [visor.offsetLeft * k, visor.offsetTop * k, visor.offsetWidth * k, visor.offsetHeight * k] : [0, 0, l.width, l.height];
      const c = raiz.document.createElement('canvas'); c.width = Math.round(m[2]); c.height = Math.round(m[3]); c.getContext('2d').drawImage(l, m[0], m[1], m[2], m[3], 0, 0, c.width, c.height);
      return new Promise(r => c.toBlob(r, 'image/png'));
    },
    /** Estado del render realista: { realista, afinando, muestras, meta }. */
    estadoRender() { return { realista: !!acum, afinando, muestras: acum ? acum.n : 0, meta: muestrasMeta() }; },
    /** Diagnóstico para la prueba en un equipo real: GPU, WebGL, calidad y tiempos (no cambia nada). */
    diagnostico() {
      const gl = renderer.getContext(), cap = renderer.capabilities, t = renderer.getDrawingBufferSize(new THREE.Vector2());
      let gpu = '', marca = '';
      try { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); marca = String(gl.getParameter(x ? x.UNMASKED_VENDOR_WEBGL : gl.VENDOR)); } catch (_) { }
      const prom = cuadros.length ? cuadros.reduce((a, b) => a + b, 0) / cuadros.length : null;
      return { gpu, marca, webgl2: !!cap.isWebGL2, texturaMax: cap.maxTextureSize, lienzo: [t.x, t.y], pixeles: renderer.getPixelRatio(),
        calidad, nivel, sombras: renderer.shadowMap.enabled, realista: !!acum, meta: muestrasMeta(), afinado: afinadoMs, reflejos: conReflejo.size, reflejoTam: reflejo && cubo ? cubo.rt.width : 0,
        cuadroMs: prom == null ? null : Math.round(prom * 10) / 10, cuadros: cuadros.length };
    },
    /** Mide cuadros por segundo dibujando sin parar «ms» milisegundos (sin afinar). Promesa de { fps, cuadros, ms }.
     *  El tope es la frecuencia de la pantalla (60 Hz → 60). */
    medirFps(ms = 3000) {
      detener(); const ini = raiz.performance.now(); let n = 0;
      return new Promise(listo => {
        // Dibuja el mismo cuadro completo una y otra vez (WebGL no guarda nada entre cuadros: cuesta lo mismo que al girar).
        const paso = ahora => {
          conEspejos(activa(), () => renderer.render(escena, activa())); n++;
          if (ahora - ini < ms) raiz.requestAnimationFrame(paso);
          else { pedir(); listo({ fps: Math.round(n * 10000 / (ahora - ini)) / 10, cuadros: n, ms: Math.round(ahora - ini) }); }
        };
        raiz.requestAnimationFrame(paso);
      });
    },
    destruir() { detener(); raiz.clearTimeout(tEntorno); soltarReflejo(); if (cubo) cubo.rt.dispose(); if (pm) pm.dispose(); if (acum) acum.liberar(); if (espejos) espejos.liberar(); if (ro) ro.disconnect(); ctl.dispose(); soltarViejos(); if (contenido) liberar(contenido); renderer.dispose(); renderer.domElement.remove(); },
    /** true si la gráfica soltó el contexto de WebGL (el editor vuelve a armar la vista). */
    get perdido() { return perdido; },
    get renderer() { return renderer; }
  };
}

/** Lienzo de una textura generada (para revisarlas a la vista). */
const muestraTextura = nombre => (DIBUJOS[nombre] ? lienzo(256, DIBUJOS[nombre]) : null);
raiz.LightingDiagram3D = Object.freeze({ construir, crear, figura, mueble, matTex, muestraTextura, TEXTURAS: Object.keys(DIBUJOS) });
})(typeof window !== 'undefined' ? window : globalThis);
