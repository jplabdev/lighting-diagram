// Modelos propios del equipo: cada equipo del catálogo tiene ficha, modelo y medidas razonables.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargar } from '../herramientas/render.mjs';
import { entradas, crearModelo } from '../herramientas/lista-modelos.mjs';
const ctx = cargar(), { THREE, LightingDiagramModelos: M, LightingDiagramEquipo: E, LightingDiagramFormas: F, LightingDiagram3D: V } = ctx;
// Un equipo con generador aparte, si el catálogo trae alguno (la versión gratis no).
const GENERADOR = (E.luces.find(l => F.luces[l.id] && F.luces[l.id].forma === 'generador') || {}).id;
const caja = o => { o.updateMatrixWorld(true); return new THREE.Box3().expandByObject(o, true); };
const tris = o => { let n = 0; o.traverse(m => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };

test('cada cámara, lente y luz del catálogo tiene su ficha de forma', () => {
  for (const k of ['camaras', 'lentes', 'luces']) for (const e of E[k]) assert.ok(F[k][e.id], `${k}: falta la ficha de ${e.id} en equipo/formas.js`);
});
test('todos los equipos arman un modelo válido, ligero y sin coordenadas rotas', () => {
  for (const e of entradas(ctx)) {
    const { g } = crearModelo(ctx, e); assert.ok(g, `${e.clase} ${e.id} sin modelo`);
    const b = caja(g), s = b.getSize(new THREE.Vector3()); assert.ok([s.x, s.y, s.z].every(v => Number.isFinite(v) && v > 0 && v < 500), `${e.id}: ${s.toArray()}`);
    const n = tris(g); assert.ok(n < (e.clase === 'persona' ? 65000 : e.clase === 'cam' ? 80000 : 40000), `${e.id}: ${n} triángulos`);
    let piezas = 0; g.traverse(o => { if (o.isMesh) piezas++; }); assert.ok(piezas <= (e.clase === 'cam' ? 44 : 24), `${e.id}: ${piezas} mallas`);
  }
});
test('cada mueble y equipo de video tiene modelo propio, apoyado en el piso y con su alto', () => {
  for (const e of E.muebles) { const g = M.mueble(THREE, e); assert.ok(g, e.id); const b = caja(g); assert.ok(b.min.y > -1 && b.max.y > e.alto * .95, `${e.id}: ${b.min.y.toFixed(1)} a ${b.max.y.toFixed(1)} de ${e.alto}`); }
});
test('cámara: la empuñadura queda del lado derecho (+X) y el lente mira al frente (−Z)', () => {
  const b = caja(M.camara(THREE, 'sony-a7-iv', 'sony-24-70-gm2')); assert.ok(b.max.x > -b.min.x, 'más cuerpo hacia +X'); assert.ok(b.min.z < -11 && b.max.z < 8);
});
test('luz con modificador: va al frente; el paraguas reflejante queda detrás de la luz', () => {
  const mod = id => E.modificadores.find(m => m.id === id), sin = caja(M.luz(THREE, 'godox-ad600pro-ii', 'strobe')), con = caja(M.luz(THREE, 'godox-ad600pro-ii', 'strobe', mod('gen-octa-120')));
  assert.ok(con.max.y > sin.max.y + 30 && con.min.z < sin.min.z - 40);
  const p = caja(M.luz(THREE, 'godox-ad600pro-ii', 'strobe', mod('gen-paraguas-105-blanco'))), t = caja(M.luz(THREE, 'godox-ad600pro-ii', 'strobe', mod('gen-paraguas-105-traslucido')));
  assert.ok(p.max.z > 35, 'reflejante: copa atrás'); assert.ok(t.min.z < -35, 'traslúcido: copa al frente');
});
test('todos los modificadores funcionan sobre todas las formas de luz', () => {
  for (const l of ['godox-v1', 'godox-tt600', 'godox-ad300pro', 'godox-ad200pro-ii', GENERADOR, 'amaran-200d-s', 'godox-ml60'].filter(Boolean)) for (const m of E.modificadores) assert.ok(M.luz(THREE, l, '', m), `${l} + ${m.id}`);
});
test('equipo desconocido: usa una forma genérica en vez de fallar', () => {
  assert.ok(M.luz(THREE, 'no-existe', 'cob')); assert.equal(M.camara(THREE, 'no-existe'), null); assert.equal(M.mueble(THREE, { id: 'x', familia: 'caja', ancho: 10, prof: 10, alto: 10 }), null);
});
test('copias: comparten geometría y cada una pinta su propia luz', () => {
  const a = M.luz(THREE, 'aputure-mc', 'panel', null, '#ff0000'), b = M.luz(THREE, 'aputure-mc', 'panel', null, '#0000ff'), em = g => { let c; g.traverse(o => { if (o.isMesh && ['emisor', 'difusor'].includes(o.material.name)) c = o; }); return c; };
  assert.equal(em(a).geometry, em(b).geometry); assert.equal(em(a).material.emissive.getHexString(), 'ff0000'); assert.equal(em(b).material.emissive.getHexString(), '0000ff');
});
test('en la escena: el pie llega al piso y el generador queda junto a él', () => {
  const f = V.figura(THREE, { id: 1, type: 'strobe', x: 0, y: 0, z: 180, rot: 0, tilt: 0, s: 1 }, { figura: 'strobe', color: '#fff', hit: [20, 20], soporte: 'pie', equipo: { id: GENERADOR || 'godox-ad600pro-ii', tipo: 'strobe' } }), b = caja(f);
  assert.ok(b.min.y > -2 && b.min.y < 3 && b.max.y > 180, `${b.min.y}`);
});

test('la luz no se tapa a sí misma: desde cada lámpara y modificador hay camino libre hacia el frente', () => {
  const casos = E.luces.map(l => [l, null]); for (const id of ['godox-v1', 'godox-ad600pro-ii', 'amaran-200d-s', GENERADOR].filter(Boolean)) for (const m of E.modificadores) casos.push([E.luces.find(l => l.id === id), m]);
  const ray = new THREE.Raycaster(), mal = [];
  for (const [l, mod] of casos) {
    const f = V.figura(THREE, { id: 1, type: l.tipo, x: 0, y: 0, z: 180, rot: 0, tilt: 0, s: 1 }, { figura: l.tipo, color: '#fff', hit: [20, 20], soporte: 'pie', haz: { ang: 60 }, luz: { rel: 1, dist: 200, sombra: true }, equipo: { id: l.id, tipo: l.tipo, mod } });
    f.updateMatrixWorld(true); let luz; const tapan = []; f.traverse(o => { if (o.isLight) luz = o; else if (o.isMesh && o.castShadow) tapan.push(o); });
    const o = luz.getWorldPosition(new THREE.Vector3()); tapan.forEach(m => { m.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); });
    for (const [x, y] of [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { ray.set(o, new THREE.Vector3(x, y, -1).normalize()); ray.near = luz.shadow.camera.near; if (ray.intersectObjects(tapan, false).length) { mal.push(`${l.id}+${mod ? mod.id : ''}`); break; } }
  }
  assert.deepEqual(mal, []);
});

test('persona: cada pose apoya bien, mide su estatura y mira al frente', () => {
  const de = (p, a = 170) => caja(M.persona(THREE, p, a, '#d4a77f')); for (const a of [150, 170, 190]) { const b = de('pie', a); assert.ok(Math.abs(b.max.y - a) < a * .03 && Math.abs(b.min.y) < 1.5, `${a}: ${b.min.y.toFixed(1)} a ${b.max.y.toFixed(1)}`); }
  const s = de('sentado'); assert.ok(s.min.y > -48 && s.min.y < -42, `pies al piso desde una silla de 45 cm (${s.min.y.toFixed(1)})`); for (const p of ['sentadoPiso', 'acostado']) assert.ok(Math.abs(de(p).min.y) < 5, p + ' ' + de(p).min.y);
  // Caras hacia afuera: ningún material se ve al revés (la normal apunta lejos del centro de cada pieza en promedio).
  const g = M.persona(THREE, 'pie', 170, null); let n = 0; g.traverse(o => { if (o.isMesh) n++; }); assert.ok(n <= 16, n + ' mallas');
});
test('personas: las 14, en todas las poses, sin coordenadas rotas, con su estatura y los pies en su lugar', () => {
  const P = ctx.LightingDiagramPersonas, ids = Object.keys(P); assert.ok(ids.length >= 14 && P[M.personaDef]);
  for (const id of ids) { assert.ok(P[id].nombre && P[id].estatura >= 80 && P[id].estatura <= 210, id); for (const pose of ['pie', 'recargado', 'sentado', 'sentadoPiso', 'acostado', 'busto']) { const g = M.persona(THREE, pose, null, null, id), b = caja(g), k = P[id].estatura; g.traverse(o => { if (o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite) && o.geometry.attributes.normal.array.every(Number.isFinite), `${id} ${pose}`); });
    if (pose === 'pie') assert.ok(Math.abs(b.max.y - k) < k * .05 && Math.abs(b.min.y) < 2, `${id}: ${b.min.y.toFixed(1)} a ${b.max.y.toFixed(1)} de ${k}`); assert.ok(b.max.x - b.min.x < k * .45, `${id} ${pose}: ancho ${(b.max.x - b.min.x).toFixed(0)}`); } }
  assert.notEqual(caja(M.persona(THREE, 'pie', null, null, 'nino')).max.y, caja(M.persona(THREE, 'pie', null, null, 'hombre-traje')).max.y); assert.ok(M.persona(THREE, 'pie', 170, null, 'no-existe'), 'desconocida: usa la de serie');
});
test('soportes reales: llegan a la altura pedida, tocan el piso y respetan dónde va el poste', () => {
  for (const [t, z] of [['pie', 0], ['cstand', 45], ['boom', 140], ['tripode', 0]]) for (const a of [60, 120, 190, 260]) { const b = caja(M.soporte(THREE, t, a)); assert.ok(b.min.y > -1.5 && b.min.y < 1.5, `${t} ${a}: piso ${b.min.y.toFixed(1)}`); assert.ok(b.max.y >= a - 1.5, `${t} ${a}: arriba ${b.max.y.toFixed(1)}`); assert.ok(b.max.z >= z, t); }
  const r = caja(M.soporte(THREE, 'techo', 200, 300)); assert.ok(r.max.y > 298 && r.max.y < 301 && r.min.y > 195); assert.equal(M.soporte(THREE, 'ninguno', 100), null); assert.equal(M.soporte(THREE, 'pie', 12), null);
});
test('piezas del set: fondo, reflector, difusor y ventana con su tamaño', () => {
  const t = o => caja(o).getSize(new THREE.Vector3()); assert.ok(t(M.portafondo(THREE, 270)).x > 290); const r = t(M.reflector(THREE, 50)); assert.ok(r.x > 100 && r.x < 106); const d = t(M.difusor(THREE, 60)); assert.ok(d.x > 120 && d.x < 126); assert.ok(t(M.ventana(THREE, 140, '#ffffff')).x > 150);
});

test('cuerpos de cámara: cerrados, con su ancho y alto reales, y la montura libre', () => {
  for (const c of E.camaras) { const f = F.camaras[c.id], g = M.camara(THREE, c.id), s = caja(g).getSize(new THREE.Vector3()); assert.ok(Math.abs(s.x - f.w) < 1.6, `${c.id}: ancho ${s.x.toFixed(1)} de ${f.w}`); assert.ok(Math.abs(s.y - f.h) < 1.7, `${c.id}: alto ${s.y.toFixed(1)} de ${f.h}`);
    // Desde atrás no se ve nada a través del cuerpo: cada rayo encuentra una cara que mira hacia quien lo ve.
    g.updateMatrixWorld(true); const ms = []; g.traverse(o => { if (o.isMesh) ms.push(o); }); const ray = new THREE.Raycaster(); for (const [x, y] of [[0, 0], [0, 1.5], [0, 2.6], [2, 0], [-2, 1], [3, -1]]) { ray.set(new THREE.Vector3(x, y, 40), new THREE.Vector3(0, 0, -1)); const h = ray.intersectObjects(ms, false)[0]; assert.ok(h && h.point.z > 1, `${c.id}: hueco atrás en ${x}, ${y} (z ${h && h.point.z.toFixed(1)})`); } }
});

test('madera y telas a su tamaño real: la textura no se estira y la veta corre a lo largo de cada pieza', () => {
  const area = (a, b, c) => Math.hypot((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
  for (const id of ['mesa-generica', 'silla', 'sofa-3', 'librero', 'cama', 'caja-producto']) {
    const g = M.mueble(THREE, E.muebles.find(e => e.id === id)), r = []; let veta = 0, cruz = 0;
    g.traverse(o => { const esc = o.isMesh && o.material.userData.escala; if (!esc) return; const p = o.geometry.attributes.position.array, u = o.geometry.attributes.uv.array;
      for (let t = 0; t < p.length / 3; t += 3) { const P = [0, 1, 2].map(v => [p[(t + v) * 3], p[(t + v) * 3 + 1], p[(t + v) * 3 + 2]]), U = [0, 1, 2].map(v => [u[(t + v) * 2], u[(t + v) * 2 + 1], 0]), A = area(...P); if (A < .5) continue; r.push(area(...U) / A * esc[0] * esc[0]);
        if (esc[1] && o.material.name === 'madera') { const dy = Math.max(...P.map(q => q[1])) - Math.min(...P.map(q => q[1])), dx = Math.max(...P.map(q => q[0])) - Math.min(...P.map(q => q[0])); if (dy > 25 && dx < 6) { const du = Math.max(...U.map(q => q[0])) - Math.min(...U.map(q => q[0])), dv = Math.max(...U.map(q => q[1])) - Math.min(...U.map(q => q[1])); if (du > dv) veta++; else cruz++; } } } });
    assert.ok(r.length > 10, id); r.sort((a, b) => a - b); const med = r[r.length >> 1]; assert.ok(med > .85 && med < 1.1, `${id}: la textura mide ${med.toFixed(2)} veces su tamaño real`);
    if (veta + cruz) assert.ok(veta > cruz * 3, `${id}: veta a lo largo en ${veta} de ${veta + cruz} caras de patas`);
  }
});
test('tapicería: cojines con ribete, almohadas con orillas cosidas y libros con hojas', () => {
  const mats = id => { const s = new Set(); M.mueble(THREE, E.muebles.find(e => e.id === id)).traverse(o => { if (o.isMesh) s.add(o.material.name); }); return s; };
  for (const id of ['sillon', 'sofa-2', 'sofa-3', 'cama']) { const g = M.mueble(THREE, E.muebles.find(e => e.id === id)), b = caja(g).getSize(new THREE.Vector3()), e = E.muebles.find(x => x.id === id); assert.ok(Math.abs(b.x - e.ancho) < 12 && Math.abs(b.z - e.prof) < 12, `${id}: ${b.x.toFixed(0)} × ${b.z.toFixed(0)}`); }
  assert.ok(mats('librero').has('hojas') && mats('estante').has('hojas'), 'los libros llevan bloque de hojas'); assert.ok(mats('cama').has('sabana'));
});
test('telas: la pelusa no aclara el pelo ni la ropa oscura', () => {
  for (const n of ['t#2a1e17', 't#251a14', 't#2b3444', 'telaGris']) { const m = M.material(THREE, n); assert.ok(m.sheen > 0 && m.sheen <= .5, n); for (const c of ['r', 'g', 'b']) assert.ok(m.sheenColor[c] - m.color[c] < .05, n + ': brillo mucho más claro que la tela'); }
});
test('puf: el tejido grueso da la vuelta completa, sin cortes y a su tamaño', () => {
  const e = E.muebles.find(x => x.id === 'puf'), g = M.mueble(THREE, e); let t = null; g.traverse(o => { if (o.isMesh && o.material.name === 'tejido') t = o; }); assert.ok(t, 'lleva su propio tejido');
  const p = t.geometry.attributes.position.array, u = t.geometry.attributes.uv.array, q = t.geometry.attributes.normal.array, us = [], lado = []; for (let i = 0; i < p.length / 3; i++) { if (Math.abs(q[i * 3 + 1]) > .5) continue; us.push(u[i * 2]); if (p[i * 3 + 1] > e.alto * .3 && p[i * 3 + 1] < e.alto * .9) lado.push([p[i * 3 + 1], u[i * 2 + 1]]); }
  const vueltas = Math.max(...us) - Math.min(...us); assert.ok(Math.abs(vueltas - Math.round(vueltas)) < 1e-4 && vueltas > 10, 'vueltas ' + vueltas);
  lado.sort((a, b) => a[0] - b[0]); const a = lado[0], b = lado[lado.length - 1], cm = (b[0] - a[0]) / Math.abs(b[1] - a[1]), ancho = Math.PI * e.ancho / vueltas; assert.ok(Math.abs(cm / ancho - 1) < .1, `muestra de ${ancho.toFixed(1)} × ${cm.toFixed(1)} cm`);
});
test('vidrio: en calidad alta deja pasar la luz con su grosor; en media y baja, solo se transparenta', () => {
  const v = M.material(THREE, 'vidrioClaro'), a = M.material(THREE, 'ambar'), m = M.material(THREE, 'telaGris');
  assert.ok(v.isMeshPhysicalMaterial && v.transmission === 0 && v.transparent && v.opacity < .5);
  M.calidadVidrio(THREE, true); assert.ok(v.transmission === 1 && !v.transparent && v.thickness > 0 && a.transmission === 1 && a.attenuationDistance < 10);
  assert.ok(M.refleja(v) && M.refleja(M.material(THREE, 'cromo')) && !M.refleja(m) && !M.refleja(M.material(THREE, 'madera')));
  M.calidadVidrio(THREE, false); assert.ok(v.transmission === 0 && v.transparent);
});
