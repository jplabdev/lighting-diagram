// Pruebas del núcleo: modelo v2, sala ajustable y migración desde v1.
// Core tests: v2 model, adjustable room and migration from v1.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
function nucleo() {
  const ctx = {}; ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL('js/nucleo/modelo.js', raiz), 'utf8'), ctx);
  return ctx.LightingDiagramNucleo;
}
const N = nucleo();
const copia = o => JSON.parse(JSON.stringify(o));

// Esquema tal como lo guardaba la versión publicada (v1, sin «version» ni «sala»).
const V1 = { title: 'Retrato', grid: true, items: [
  { id: 1, type: 'bg', x: 600, y: 140, rot: 0, s: 1.6, label: 'Fondo', detail: '', beam: false, len: 0 },
  { id: 2, type: 'flash', x: 330, y: 430, rot: 72, s: 1.4, label: 'TT600', detail: '', beam: true, len: 320, mod: 'softbox', model: 'godox-tt600' },
  { id: 3, type: 'camera', x: 600, y: 660, rot: 0, s: 1.4, label: 'A6100', detail: '', beam: true, len: 360, model: 'sony-a6100', lens: 'tamron-28-200', focal: 85 },
  { id: 4, type: 'mi-softbox', x: 1190, y: 790, rot: 0, s: 1.4, label: 'custom', detail: '', beam: true, len: 200 }
] };

test('v1 → v2: sala de 12 × 8 m y nada se mueve', () => {
  const { doc, desde, futuro } = N.migrar(V1);
  assert.equal(desde, 1); assert.equal(futuro, false);
  assert.equal(doc.version, 2);
  assert.deepEqual(copia(doc.sala), { ancho: 1200, largo: 800, alto: 300 });
  for (const [i, o] of doc.items.entries()) {
    assert.equal(o.x, V1.items[i].x); assert.equal(o.y, V1.items[i].y); assert.equal(o.rot, V1.items[i].rot);
  }
  assert.equal(doc.title, 'Retrato');
  assert.equal(doc.items[1].mod, 'softbox', 'conserva campos que no conoce el núcleo');
  assert.equal(doc.items[2].focal, 85);
});

test('v1 → v2: alturas de serie por tipo e inclinación 0', () => {
  const { doc } = N.migrar(V1, { kindDe: t => (t === 'mi-softbox' ? 'light' : undefined) });
  const z = Object.fromEntries(doc.items.map(o => [o.type, o.z]));
  assert.equal(z.bg, 0); assert.equal(z.flash, 170); assert.equal(z.camera, 150);
  assert.equal(z['mi-softbox'], 170, 'objeto custom de tipo luz');
  assert.ok(doc.items.every(o => o.tilt === 0));
});

test('migrar no modifica el esquema original', () => {
  const antes = copia(V1);
  N.migrar(V1);
  assert.deepEqual(V1, antes);
});

test('v2 se lee igual (ida y vuelta)', () => {
  const { doc } = N.migrar(V1);
  doc.sala = { ancho: 450, largo: 520, alto: 260 };
  doc.items[1].z = 210; doc.items[1].tilt = -25;
  const otra = N.migrar(JSON.parse(JSON.stringify(doc)));
  assert.equal(otra.desde, 2);
  assert.deepEqual(copia(otra.doc.sala), { ancho: 450, largo: 520, alto: 260 });
  assert.equal(otra.doc.items[1].z, 210); assert.equal(otra.doc.items[1].tilt, -25);
});

test('v2: z e inclinación fuera de rango se recortan; faltantes toman la de serie', () => {
  const d = { version: 2, sala: { ancho: 500, largo: 500, alto: 250 }, items: [
    { id: 1, type: 'flash', x: 1, y: 1, z: 900, tilt: 200 },
    { id: 2, type: 'flash', x: 1, y: 1, z: -5, tilt: -200 },
    { id: 3, type: 'camera', x: 1, y: 1 },
    { id: 4, type: 'flash', x: 1, y: 1, z: 'no', tilt: null }
  ] };
  const [a, b, c, e] = N.migrar(d).doc.items;
  assert.equal(a.z, 250); assert.equal(a.tilt, 90);
  assert.equal(b.z, 0); assert.equal(b.tilt, -90);
  assert.equal(c.z, 150); assert.equal(c.tilt, 0);
  assert.equal(e.z, 170); assert.equal(e.tilt, 0);
});

test('sala: límites, redondeo y valores inválidos', () => {
  assert.deepEqual(copia(N.normalizarSala({ ancho: 50, largo: 99999, alto: 1e6 })), { ancho: 200, largo: 3000, alto: 1000 });
  assert.deepEqual(copia(N.normalizarSala({ ancho: '612.4', largo: 'x', alto: null })), { ancho: 612, largo: 800, alto: 300 });
  assert.deepEqual(copia(N.normalizarSala(null)), copia(N.SALA_DEF));
  assert.deepEqual(copia(N.migrar({ version: 2, sala: 'grande', items: [] }).doc.sala), copia(N.SALA_DEF));
});

test('achicar la sala acomoda dentro lo que quedó fuera', () => {
  const items = [{ x: 100, y: 100, z: 170 }, { x: 900, y: 700, z: 0 }, { x: 590, y: 790, z: 400 }];
  const n = N.acomodar(items, { ancho: 600, largo: 800, alto: 300 });
  assert.equal(n, 2);
  assert.deepEqual(items, [{ x: 100, y: 100, z: 170 }, { x: 600, y: 700, z: 0 }, { x: 590, y: 790, z: 300 }]);
});

test('entradas raras no rompen: null, arreglo, versión futura', () => {
  assert.equal(N.migrar(null).doc.items.length, 0);
  assert.equal(N.migrar([1, 2]).doc.version, 2);
  const f = N.migrar({ version: 7, sala: { ancho: 700, largo: 700, alto: 300 }, items: [] });
  assert.equal(f.futuro, true); assert.equal(f.doc.version, 2);
});

test('esquema vacío y texto de la sala', () => {
  const v = N.vacio();
  assert.equal(v.version, 2); assert.equal(v.items.length, 0);
  assert.deepEqual(copia(v.sala), { ancho: 600, largo: 800, alto: 300 });
  assert.equal(N.textoSala({ ancho: 600, largo: 850, alto: 300 }), '6 × 8,5 m · alto 3 m');
});
