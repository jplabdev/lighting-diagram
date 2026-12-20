// Plano del lugar como fondo: validación, planta (SVG) y piso del 3D girados igual.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
const JPG = 'data:image/jpeg;base64,' + readFileSync(new URL('pruebas/exif.test.mjs', raiz), 'utf8').match(/Buffer\.from\('([A-Za-z0-9+/=]+)'/)[1];

test('3D: el plano va en el piso, del tamaño y en el lugar de la planta, con el mismo giro', () => {
  const c = { console }; c.window = c; c.self = c; c.Image = class { set src(v) { this._s = v; } }; vm.createContext(c);
  for (const f of ['vendor/three.min.js', 'js/vista3d/escena.js']) vm.runInContext(leer(f), c, { filename: f });
  const T = c.THREE, plano = { img: JPG, ancho: 200, alto: 100, x: 0, y: 0, rot: 90, opacidad: .5 };
  const g = c.LightingDiagram3D.construir(T, { version: 2, sala: { ancho: 600, largo: 800, alto: 300 }, items: [], plano }, () => ({}));
  const m = g.children.find(o => o.userData.plano); assert.ok(m, 'hay plano');
  assert.equal(m.material.opacity, .5); assert.ok(m.position.y > 0 && m.position.y < 1, 'apenas arriba del piso');
  // La esquina de arriba a la izquierda de la imagen, girada 90° como en el SVG (rotate), cae en (150, −50) de la planta.
  m.updateMatrixWorld(true);
  const p = new T.Vector3(-100, 50, 0).applyMatrix4(m.matrixWorld);
  assert.ok(Math.abs(p.x - 150) < 1e-6 && Math.abs(p.z + 50) < 1e-6, `${p.x}, ${p.z}`);
});

test('editor: el plano se valida, va debajo de la cuadrícula y no viaja en versiones ni en el enlace', () => {
  const ed = leer('js/editor.js'), html = leer('index.html');
  for (const id of ['pl-archivo', 'pl-ancho', 'pl-x', 'pl-y', 'pl-rot', 'pl-op', 'pl-sala', 'pl-quitar']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(ed, /out\.plano = limpiarPlano\(src\.plano\)/);
  assert.match(ed, /<g clip-path="url\(#recorte-sala\)">\$\{planoSvg\(\)\}<\/g>` \+ cuad/, 'debajo de la cuadrícula');
  assert.match(ed, /plano: Object\.assign\(\{\}, copia\.plano, \{ img: null \}\)/);
  assert.match(ed, /delete d\.resultado; delete d\.plano;/);
  assert.match(ed, /comprimirImagen\(im, 1600, 220000\)/, 'plano y foto caben juntos en un archivo de 512 KB');
});
