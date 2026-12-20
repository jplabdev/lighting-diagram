// Variantes de la luz (js/nucleo/variantes.js): separar lo común, juntar sin chocar ids y validar lo guardado.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8').replace(/\r\n/g, '\n'); // en Windows git puede dejar CRLF
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(leer('js/nucleo/variantes.js'), ctx);
const V = ctx.LightingDiagramVariantes;
const esLuz = i => ['flash', 'strobe', 'reflector'].includes(i.type);
const items = [{ id: 1, type: 'subject' }, { id: 2, type: 'flash', x: 10 }, { id: 3, type: 'table' }, { id: 4, type: 'strobe', padre: 3 }, { id: 5, type: 'camera' }];

test('separa lo común (persona, mesa, cámara) de las luces y reflectores', () => {
  const s = V.separar(items, esLuz);
  assert.deepEqual([...s.comunes.map(i => i.id)], [1, 3, 5]); assert.deepEqual([...s.luces.map(i => i.id)], [2, 4]);
});

test('junta sin repetir ids; el «padre» se queda solo si el mueble sigue', () => {
  const comunes = [{ id: 1, type: 'subject' }, { id: 7, type: 'table' }];
  const r = V.combinar(comunes, [{ id: 1, type: 'flash', padre: 7 }, { id: 2, type: 'flash', padre: 99 }]);
  const ids = r.map(i => i.id); assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...ids], [1, 7, 8, 9]); assert.equal(r[2].padre, 7); assert.equal(r[3].padre, null);
  // No cambia lo que recibe.
  assert.equal(comunes[0].id, 1);
});

test('lo guardado se valida: máximo 6, nombres, luces como objetos, ISO y obturador, índice actual en rango', () => {
  const v = V.limpiar([{ nombre: '  Clave alta ', luces: [{ type: 'flash' }, null, 3, [1]], ajustes: { iso: 200, obturador: 160 } }, 5, {}, {}, {}, {}, {}, {}], 9);
  assert.equal(v.variantes.length, 6); assert.equal(v.actual, 0);
  assert.equal(v.variantes[0].nombre, 'Clave alta'); assert.equal(v.variantes[0].luces.length, 1); assert.equal(v.variantes[0].ajustes.iso, 200);
  assert.equal(v.variantes[1].nombre, 'B', 'la que no tenía nombre toma la letra de su lugar');
  assert.equal(V.limpiar('nada').variantes.length, 0);
  assert.equal(V.nombreNuevo([{ nombre: 'A' }, { nombre: 'C' }]), 'B');
});

test('editor: variantes en la barra de opciones, guardadas con el esquema y validadas al poner cada una', () => {
  const ed = leer('js/editor.js'), html = leer('index.html');
  for (const id of ['f-variante', 'b-var-nueva', 'b-var-comparar', 'variantes', 'var-lista']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(ed, /out\.variantes = v\.variantes; out\.varActual = v\.actual;/);
  assert.match(ed, /doc = cleanDoc\(nuevo\); selId = null;/, 'cada variante pasa por la validación de siempre');
  assert.match(ed, /function guardar\(auto\) \{\n  if \(modoVer\) return false;\n  guardarVarianteActual\(\);/);
});
