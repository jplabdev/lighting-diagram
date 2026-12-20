// Flash de zapata con esqueleto: la cabeza gira e inclina sobre el cuerpo y la luz sale hacia donde apunta (js/nucleo/cabeza.js).
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargar } from '../herramientas/render.mjs';
const ctx = cargar(), { THREE, LightingDiagramCabeza: C, LightingDiagramModelos: M, LightingDiagram3D: V } = ctx;
const rad = Math.PI / 180, cerca = (a, b, e = 1e-6) => Math.abs(a - b) < e;
// Hacia dónde apunta (rot, tilt) con la misma regla que la vista 3D: −Z girado YXZ.
const dir = (rot, tilt) => new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(rad * tilt, -rad * rot, 0, 'YXZ'));

test('topes: de serie −7…90 y −180…150; los de la ficha mandan', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(C.limites(null))), { incl: [-7, 90], giro: [-180, 150] });
  assert.deepEqual(JSON.parse(JSON.stringify(C.limites({ incl: [-8, 150], giro: [-180, 180] }))), { incl: [-8, 150], giro: [-180, 180] });
  assert.equal(C.giroValido(170, C.LIM_DEF), 150); assert.equal(C.giroValido(-200, C.LIM_DEF), 150); // −200 = 160 → tope 150
});
test('postura: si la inclinación cabe, el cuerpo queda derecho y gira lo que no gira la cabeza', () => {
  const p = C.postura(30, 45, 90, C.LIM_DEF);
  assert.equal(p.cuerpo.tilt, 0); assert.equal(p.cabeza.incl, 45); assert.equal(p.cabeza.giro, 90); assert.equal(p.cuerpo.rot, -60);
});
test('postura: si no cabe, la cabeza va a su tope y la rótula inclina el resto', () => {
  const p = C.postura(10, -40, 60, C.LIM_DEF);
  assert.equal(p.cabeza.incl, -7); assert.equal(p.cabeza.giro, 0); assert.equal(p.cuerpo.tilt, -33); assert.equal(p.cuerpo.rot, 10);
});
test('girar la cabeza cambia hacia dónde sale la luz y deja el cuerpo donde estaba', () => {
  const r = C.girarCabeza(20, 0, 90, C.LIM_DEF); assert.equal(r.giro, 90); assert.equal(r.rot, 110);
  assert.equal(C.postura(r.rot, 0, r.giro, C.LIM_DEF).cuerpo.rot, 20);
});
test('el modelo del flash trae el esqueleto (sin modificador) y la cabeza gira e inclina sobre la bisagra', () => {
  const g = M.luz(THREE, 'godox-tt600', 'flash'), u = g.userData; assert.ok(u.giro && u.incl && u.cabeza, 'sin esqueleto');
  assert.ok(!M.luz(THREE, 'godox-tt600', 'flash', { id: 'x', tipo: 'softbox', ancho: 60, alto: 60, prof: 40 }).userData.giro, 'con modificador va fijo');
  const caja = () => { g.updateMatrixWorld(true); return new THREE.Box3().expandByObject(u.cabeza, true); }, b0 = caja();
  u.incl.rotation.x = 90 * rad; const b1 = caja(); assert.ok(b1.max.y > b0.max.y + .8 && b1.min.z > b0.min.z + 2, 'al inclinar a 90° la cabeza sube y deja de mirar al frente');
  u.incl.rotation.x = 0; u.giro.rotation.y = -90 * rad; const b2 = caja(); assert.ok(b2.min.x < b0.min.x - 1.5 || b2.max.x > b0.max.x + 1.5, 'al girar la cabeza se va de lado');
});
test('en la escena la luz y el haz salen de la cabeza hacia (rot, tilt), con o sin rótula', () => {
  for (const [rot, tilt, giro] of [[30, 45, 90], [0, 80, -120], [-60, -40, 50], [120, 0, 0]]) {
    const it = { id: 1, type: 'flash', x: 0, y: 0, z: 170, rot, tilt, giro, s: 1, beam: true, len: 200 };
    const f = V.figura(THREE, it, { figura: 'flash', color: '#fff', hit: [20, 20], soporte: 'pie', haz: { ang: 60 }, luz: { rel: 1, dist: 200 }, equipo: { id: 'godox-tt600', tipo: 'flash', mod: null } });
    f.updateMatrixWorld(true); let luz = null; f.traverse(o => { if (o.isSpotLight) luz = o; });
    assert.ok(luz, 'sin luz'); const d = luz.target.getWorldPosition(new THREE.Vector3()).sub(luz.getWorldPosition(new THREE.Vector3())).normalize(), e = dir(rot, tilt);
    assert.ok(cerca(d.dot(e), 1, 1e-4), `${rot}/${tilt}/${giro}: ${d.toArray()} vs ${e.toArray()}`);
  }
});
