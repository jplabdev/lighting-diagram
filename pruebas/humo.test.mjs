// Humo: haces visibles (conos sumados) y bruma en el 3D, solo con «Luz: del set».
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
const c = { console }; c.window = c; c.self = c; vm.createContext(c);
for (const f of ['vendor/three.min.js', 'js/vista3d/escena.js']) vm.runInContext(leer(f), c, { filename: f });
const T = c.THREE, V = c.LightingDiagram3D;
const doc = humo => ({ version: 2, sala: { ancho: 600, largo: 800, alto: 300 }, humo, items: [{ id: 1, type: 'flash', x: 300, y: 600, z: 170, rot: 0, tilt: 0, s: 1.4, beam: true, len: 300 }] });
const info = humo => () => ({ figura: 'flash', color: '#ffe8c0', haz: { ang: 40 }, hit: [25, 36], luz: { rel: 1, dist: 300, sombra: true, humo } });
const conos = g => { const a = []; g.traverse(o => { if (o.userData.humo) a.push(o); }); return a; };

test('con humo, cada luz de haz lleva su cono: punta en la luz, abre hacia donde apunta', () => {
  const g = V.construir(T, doc(.6), info(.6)), [m] = conos(g);
  assert.ok(m, 'hay cono'); assert.equal(m.material.name, 'humo'); assert.ok(m.userData.luzSet, 'solo en «Luz: del set»');
  assert.equal(m.material.blending, T.AdditiveBlending); assert.equal(m.material.depthWrite, false);
  m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
  assert.ok(Math.abs(b.max.z) < 1e-6 && b.min.z < -200, 'de la luz hacia −Z');
  assert.ok(m.material.uniforms.fuerza.value > 0 && m.material.uniforms.fuerza.value <= 1);
});

test('sin humo no hay conos, y más humo da haces más fuertes', () => {
  assert.equal(conos(V.construir(T, doc(0), info(0))).length, 0);
  const f = h => conos(V.construir(T, doc(h), info(h)))[0].material.uniforms.fuerza.value;
  assert.ok(f(1) > f(.3));
});

test('editor: el humo se guarda con el esquema (0, ligero, medio o denso)', () => {
  const ed = leer('js/editor.js');
  assert.match(leer('index.html'), /id="f-humo"/);
  assert.match(ed, /out\.humo = \[0, \.3, \.6, 1\]\.includes\(\+src\.humo\) \? \+src\.humo : 0;/);
  assert.match(leer('js/vista3d/escena.js'), /escena\.fog = set && humo \?/);
});

test('el humo no hace sombra, no sale de la sala y no deja puntos negros en la orilla', () => {
  const [m] = conos(V.construir(T, doc(1), info(1)));
  assert.equal(m.castShadow, false); assert.equal(m.receiveShadow, false);
  assert.deepEqual([...m.material.uniforms.sala.value.toArray()], [600, 300, 800]);
  assert.match(m.material.fragmentShader, /discard/); assert.match(m.material.fragmentShader, /pow\(max\(/);
});
test('con humo el rebote se calcula sin chocar con el haz', () => {
  vm.runInContext(leer('js/vista3d/realista.js'), c, { filename: 'realista.js' });
  const g = V.construir(T, doc(1), info(1)); g.updateMatrixWorld(true);
  const s = c.LightingDiagramRealista.crearSorteo(T); assert.ok(s.preparar(g, doc(1).sala) > 0);
  for (let i = 0; i < 64; i++) assert.doesNotThrow(() => s.muestra(i));
});
