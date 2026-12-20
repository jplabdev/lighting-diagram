// Pruebas de óptica: ángulos de visión conocidos y profundidad de campo de referencia.
// Optics tests. Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('../js/nucleo/optica.js', import.meta.url), 'utf8'), ctx);
const O = ctx.LightingDiagramOptica;
const cerca = (a, b, tol) => Math.abs(a - b) <= tol;

test('ángulos de visión: 50 mm en full frame ≈ 39,6° horizontal y 46,8° diagonal', () => {
  const a = O.angulos(36, 50);
  assert.ok(cerca(a.h, 39.6, .1) && cerca(a.d, 46.8, .1) && cerca(a.v, 27, .1), JSON.stringify(a));
});

test('profundidad de campo: 50 mm f/8 a 3 m en full frame ≈ 2,34–4,19 m; hiperfocal ≈ 10,5 m (tablas de referencia)', () => {
  const p = O.pdc(36, 50, 8, 300);
  assert.ok(cerca(p.cerca, 234, 2) && cerca(p.lejos, 419, 2) && cerca(p.hiper, 1047, 2), JSON.stringify(p));
});

test('más allá de la hiperfocal, lo lejano llega al infinito; abrir el diafragma la achica', () => {
  assert.equal(O.pdc(36, 24, 11, 500).lejos, Infinity);
  assert.ok(O.pdc(36, 85, 1.8, 200).total < O.pdc(36, 85, 8, 200).total);
  assert.ok(O.pdc(23.5, 50, 2.8, 200).total < O.pdc(36, 50, 2.8, 200).total * 1.6, 'APS-C con su círculo de confusión menor');
});

test('exposición: cámara en f/5,6 con lectura f/8 = +1 paso (más clara)', () => {
  assert.ok(cerca(O.pasosExposicion(5.6, 8), 1, .03));
  assert.ok(cerca(O.pasosExposicion(11, 8), -.92, .03));
});

test('recuadro 3:2 dentro de un lienzo ancho y uno angosto', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(O.recuadro(1600, 800, 1.5))), { x: 200, y: 0, w: 1200, h: 800 });
  const r = O.recuadro(600, 800, 1.5);
  assert.equal(r.w, 600); assert.equal(r.h, 400); assert.equal(r.y, 200);
});

test('el número de cámara sigue el orden en que se agregaron, no el orden de dibujo', () => {
  const items = [{ id: 8, type: 'camera' }, { id: 2, type: 'flash' }, { id: 12, type: 'camera' }, { id: 7, type: 'camera' }];
  assert.deepEqual([7, 8, 12].map(id => O.numeroCamara(items, id)), [1, 2, 3]);
  assert.deepEqual([7, 8, 12].map(id => O.numeroCamara([...items].reverse(), id)), [1, 2, 3]);
});
