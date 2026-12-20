// Rebote del flash (js/nucleo/rebote.js): dónde pega el haz, la mancha y cuánta luz devuelve al modelo.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8').replace(/\r\n/g, '\n');
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(leer('js/nucleo/fotometria.js'), ctx); vm.runInContext(leer('js/nucleo/rebote.js'), ctx);
const R = ctx.LightingDiagramRebote, FO = ctx.LightingDiagramFoto;
const sala = { ancho: 500, largo: 600, alto: 280 }, aj = { iso: 100, obturador: 125 };
const flash = (rot, tilt) => ({ id: 1, x: 250, y: 430, z: 160, rot, tilt, clase: 'flash', potencia: 60, gn: 34, ang: 40, pasos: 0, efic: 1 });
const cara = { x: 250, y: 260, z: 156 };

test('apuntado al techo: pega en el techo, a la distancia que da la inclinación', () => {
  const h = R.impacto(flash(0, 60), sala);
  assert.equal(h.superficie, 'techo'); assert.ok(Math.abs(h.distancia - 120 / Math.sin(Math.PI / 3)) < .01); assert.equal(h.normal.z, -1); assert.ok(Math.abs(h.punto.z - 280) < 1e-6);
});
test('de frente a una pared: pega en la pared; hacia abajo, en el piso', () => {
  assert.equal(R.impacto(flash(90, 0), sala).superficie, 'pared'); assert.ok(Math.abs(R.impacto(flash(90, 0), sala).punto.x - 500) < 1e-6);
  assert.equal(R.impacto(flash(0, -60), sala).superficie, 'piso');
});
test('la mancha crece con la distancia y se estira cuando el haz llega de lado', () => {
  const a = R.rebote(flash(0, 89), sala, [], null), b = R.rebote(flash(0, 30), sala, [], null);
  assert.ok(Math.abs(a.radios[1] / a.radios[0] - 1) < .05, 'de frente: círculo'); assert.ok(b.radios[1] > b.radios[0] * 1.5, 'de lado: elipse');
  assert.ok(R.rebote(flash(0, 60), { ...sala, alto: 400 }, [], null).radios[0] > a.radios[0]);
});
test('el rebote pierde luz contra el flash directo y la superficie de color tiñe y devuelve menos', () => {
  const r = R.rebote(flash(0, 60), sala, [], cara, aj, FO);
  assert.ok(!r.directo && r.e > 0 && r.pasos > 1 && r.pasos < 8, `pasos ${r.pasos}`);
  const fondo = { tipo: 'fondo', id: 9, x: 250, y: 20, z: 0, rot: 0, ancho: 300, alto: 268 };
  const gris = R.rebote(flash(0, 5), sala, [fondo], cara, aj, FO), rojo = R.rebote(flash(0, 5), sala, [{ ...fondo, color: '#c0262d' }], cara, aj, FO);
  assert.equal(gris.superficie, 'fondo'); assert.equal(rojo.color, '#c0262d'); assert.ok(rojo.albedo < gris.albedo);
});
test('con el modelo dentro del haz no hay rebote: es luz directa', () => {
  const r = R.rebote(flash(0, 0), sala, [], cara, aj, FO); assert.ok(r.directo);
});
test('un reflector recibe el haz y no devuelve más de lo que cabe en él', () => {
  const ref = { tipo: 'reflector', id: 4, x: 120, y: 330, z: 150, rot: 70, radio: 40 };
  const r = R.rebote(flash(-52, -3), sala, [ref], cara, aj, FO);
  assert.equal(r.superficie, 'reflector'); assert.equal(r.id, 4); assert.ok(r.radios[1] <= 40.01 * 1.6 && r.radios[0] <= 40.01);
});
test('el fotómetro suma un rebote ya calculado', () => {
  const sin = FO.lectura([], cara, aj, null, [], []), con = FO.lectura([], cara, aj, null, [], [{ id: 1, e: 16, x: 250, y: 400, z: 280 }]);
  assert.equal(sin.total, 0); assert.ok(Math.abs(con.total - 4) < 1e-9); assert.equal(con.rebotes[0].id, 1);
});
