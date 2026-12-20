// Versiones anteriores del guardado automático: cuáles se conservan, que no se repitan y los textos de la lista.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(leer('js/nucleo/versiones.js'), ctx);
const V = ctx.LightingDiagramVersiones;
const MIN = 60000, DIA = 24 * 60 * MIN;
const doc = n => ({ version: 2, title: 'Retrato', items: Array.from({ length: n }, (_, i) => ({ id: i + 1, type: i ? 'flash' : 'subject' })) });

test('una versión igual a la última no se vuelve a guardar', () => {
  let r = V.agregar([], doc(2), 1000, 'guardar');
  assert.equal(r.nueva, true); assert.equal(r.lista.length, 1);
  r = V.agregar(r.lista, doc(2), 2000, 'auto');
  assert.equal(r.nueva, false); assert.equal(r.lista.length, 1);
  r = V.agregar(r.lista, doc(3), 3000, 'auto');
  assert.equal(r.nueva, true); assert.equal(r.lista.length, 2);
});

test('la versión guardada es una copia: cambiar el esquema después no la toca', () => {
  const d = doc(1); const r = V.agregar([], d, 1, 'auto'); d.items.push({ id: 9, type: 'flash' });
  assert.equal(r.lista[0].doc.items.length, 1);
});

test('poda: todas las de 30 min, una cada 10 min del día, una por día del mes, nada más viejo', () => {
  const ahora = 100 * DIA;
  const lista = [];
  for (let m = 0; m < 30; m += 2) lista.push({ t: ahora - m * MIN, motivo: 'auto', doc: doc(1) });          // 15 recientes
  for (let m = 40; m < 120; m += 2) lista.push({ t: ahora - m * MIN, motivo: 'auto', doc: doc(1) });        // 40 min a 2 h
  for (let d = 2; d < 40; d++) lista.push({ t: ahora - d * DIA, motivo: 'auto', doc: doc(1) });             // un mes y más
  const p = V.podar(lista, ahora);
  assert.ok(p.length <= V.MAX);
  assert.equal(p.filter(v => ahora - v.t <= 30 * MIN).length, 15, 'todas las recientes');
  const medias = p.filter(v => ahora - v.t > 30 * MIN && ahora - v.t <= DIA);
  assert.ok(medias.length >= 7 && medias.length <= 10, `una cada 10 min (quedaron ${medias.length})`);
  assert.ok(p.every(v => ahora - v.t <= 30 * DIA), 'nada de más de un mes');
  assert.deepEqual(p.map(v => v.t), p.map(v => v.t).slice().sort((a, b) => a - b), 'ordenadas de vieja a nueva');
});

test('nunca más de MAX y la más nueva siempre se queda', () => {
  const ahora = 10 * DIA, lista = Array.from({ length: 200 }, (_, i) => ({ t: ahora - i * 10000, motivo: 'auto', doc: doc(1) }));
  const p = V.podar(lista, ahora);
  assert.equal(p.length, V.MAX); assert.equal(p[p.length - 1].t, ahora);
});

test('lo dañado del almacenamiento se descarta sin romper', () => {
  assert.equal(V.leer('no es json').length, 0);
  assert.equal(V.leer('{"a":1}').length, 0);
  const l = V.leer(JSON.stringify([null, { t: 'x', doc: doc(1) }, { t: 5, doc: { items: 3 } }, { t: 7, motivo: 'raro', doc: doc(2) }]));
  assert.equal(l.length, 1); assert.equal(l[0].motivo, 'auto');
});

test('textos: resumen y diferencia entre versiones', () => {
  assert.equal(V.diferencia(doc(2), doc(4)), '2 elementos más, 2 luces más');
  assert.equal(V.diferencia(doc(3), doc(2)), '1 elemento menos, 1 luz menos');
  assert.equal(V.diferencia(doc(2), Object.assign(doc(2), { title: 'Otro' })), 'otro título');
  assert.equal(V.diferencia(doc(2), doc(2)), 'mismos elementos');
  assert.equal(V.textoMotivo('restaurar'), 'antes de restaurar');
});

test('editor: guarda versión en cada «Guardar», autoguardado con recuperación y la interfaz existe', () => {
  const html = leer('index.html'), ed = leer('js/editor.js');
  assert.ok(html.indexOf('js/nucleo/versiones.js') < html.indexOf('js/editor.js'));
  for (const id of ['b-versiones', 'b-versiones2', 'versiones', 'versiones-lista', 'versiones-vacio', 'versiones-cerrar', 'f-autoguardado']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(ed, /guardarVersion\(esquemaId, copia, auto === true \? 'auto' : 'guardar'\)/);
  assert.match(ed, /borrarVersiones\(ent\.id\)/, 'borrar un esquema borra sus versiones');
  assert.match(ed, /leerRecuperacion\(\)/);
  // El autoguardado no corre a mitad de un arrastre ni de escribir.
  assert.match(ed, /if \(!dirty \|\| drag \|\| editing \|\|/);
});
