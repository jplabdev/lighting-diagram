// Pruebas del apilado: soltar sobre muebles, apilar, mover con la carga, choques.
// Stacking tests. Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('../js/nucleo/apilado.js', import.meta.url), 'utf8'), ctx);
const A = ctx.LightingDiagramApilado;
const DIMS = { mesa: { ancho: 100, prof: 70, alto: 75 }, apple: { ancho: 50.8, prof: 30.5, alto: 20.3 }, banco: { ancho: 90, prof: 40, alto: 45 } };
const dimsDe = it => DIMS[it.m] || null;
const escena = () => [
  { id: 1, m: 'mesa', x: 300, y: 300, z: 0, rot: 0, padre: null },
  { id: 2, m: 'apple', x: 300, y: 300, z: 0, rot: 0, padre: null },
  { id: 3, type: 'botella', x: 305, y: 295, z: 0, rot: 0, padre: null },
  { id: 4, type: 'flash', x: 500, y: 500, z: 170, rot: 0, padre: null },
];

test('soltar sobre la mesa: queda encima, a 75 cm', () => {
  const it = escena(); A.soltar(it, dimsDe, it[1]);
  assert.equal(it[1].padre, 1); assert.equal(it[1].z, 75);
});

test('apilar: botella sobre apple box sobre mesa = 95,3 cm', () => {
  const it = escena(); A.soltar(it, dimsDe, it[1]); A.soltar(it, dimsDe, it[2]);
  assert.equal(it[2].padre, 2); assert.equal(it[2].z, 95.3);
});

test('lejos de todo cae al piso y pierde el padre', () => {
  const it = escena(); A.soltar(it, dimsDe, it[1]);
  it[1].x = 900; A.soltar(it, dimsDe, it[1], () => 0, () => 0);
  assert.equal(it[1].padre, null); assert.equal(it[1].z, 0);
});

test('no se apoya sobre sí mismo ni sobre lo que tiene encima', () => {
  const it = escena(); A.soltar(it, dimsDe, it[1]);
  A.soltar(it, dimsDe, it[0]); // la mesa está debajo del apple box: no puede subirse a él
  assert.equal(it[0].padre, null); assert.equal(it[0].z, 0);
});

test('mover la mesa mueve lo que tiene encima (en cadena)', () => {
  const it = escena(); A.soltar(it, dimsDe, it[1]); A.soltar(it, dimsDe, it[2]);
  A.moverConCarga(it, it[0], 50, -20);
  assert.deepEqual(it.slice(0, 3).map(o => [o.x, o.y]), [[350, 280], [350, 280], [355, 275]]);
  assert.deepEqual([it[3].x, it[3].y], [500, 500], 'el flash, que no estaba encima, no se mueve');
});

test('subir la mesa sube su carga', () => {
  const it = escena(); A.soltar(it, dimsDe, it[1]); A.soltar(it, dimsDe, it[2]);
  A.subirCarga(it, dimsDe, it[0], 10);
  assert.equal(it[1].z, 85); assert.equal(it[2].z, 105.3);
});

test('la huella girada cuenta: el borde de una mesa girada 90°', () => {
  const m = { id: 1, m: 'mesa', x: 300, y: 300, z: 0, rot: 90 };
  assert.equal(A.sobreHuella(m, DIMS.mesa, 300, 345), true, 'a 45 cm sobre el eje largo girado');
  assert.equal(A.sobreHuella(m, DIMS.mesa, 345, 300), false, 'a 45 cm sobre el eje corto girado');
});

test('base: una luz apoyada en la mesa queda un poco más arriba', () => {
  const it = escena(); it[3].x = 300; it[3].y = 300;
  A.soltar(it, dimsDe, it[3], o => (o.type === 'flash' ? 15 : 0));
  assert.equal(it[3].padre, 1); assert.equal(it[3].z, 90);
});

test('choques: dos mesas que se pisan, sí; apilados o separados, no', () => {
  const it = [{ id: 1, m: 'mesa', x: 300, y: 300, z: 0, rot: 0 }, { id: 2, m: 'banco', x: 360, y: 320, z: 0, rot: 30 }, { id: 3, m: 'mesa', x: 800, y: 300, z: 0, rot: 0 }];
  assert.deepEqual([...A.choques(it, dimsDe)].sort(), [1, 2]);
  const apilado = escena(); A.soltar(apilado, dimsDe, apilado[1]);
  assert.equal(A.choques(apilado, dimsDe).size, 0, 'lo que está encima no choca con su mueble');
  const arriba = [{ id: 1, m: 'mesa', x: 300, y: 300, z: 0 }, { id: 2, m: 'banco', x: 300, y: 300, z: 200 }];
  assert.equal(A.choques(arriba, dimsDe).size, 0, 'a distinta altura no chocan');
});
