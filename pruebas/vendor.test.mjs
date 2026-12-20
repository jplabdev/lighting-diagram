// Pruebas de vendor/three.min.js: carga como script clásico y trae lo que la app va a usar.
// Tests for vendor/three.min.js: loads as a classic script and exposes what the app will use.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const codigo = readFileSync(new URL('vendor/three.min.js', raiz), 'utf8');

function cargarThree() {
  const ctx = { console };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(codigo, ctx, { filename: 'three.min.js' });
  return ctx.THREE;
}

test('se carga como script clásico y deja window.THREE', () => {
  const THREE = cargarThree();
  assert.ok(THREE, 'window.THREE existe');
  const ver = readFileSync(new URL('vendor/VERSIONES.txt', raiz), 'utf8').match(/three 0\.(\d+)\./)[1];
  assert.equal(THREE.REVISION, ver, 'la revisión coincide con VERSIONES.txt');
});

test('no usa import/export (abre con doble clic desde file://)', () => {
  assert.doesNotMatch(codigo.slice(0, 2000), /^\s*(import|export)\s/m);
});

test('trae el núcleo y los complementos de three-entrada.js', () => {
  const THREE = cargarThree();
  for (const n of ['Scene', 'PerspectiveCamera', 'WebGLRenderer', 'Mesh', 'BoxGeometry', 'MeshStandardMaterial',
    'SpotLight', 'PointLight', 'RectAreaLight', 'DirectionalLight', 'Color',
    'OrbitControls', 'TransformControls', 'RectAreaLightUniformsLib', 'RoundedBoxGeometry']) {
    assert.ok(THREE[n], n);
  }
});

test('arma una escena sin GPU (geometría y medidas)', () => {
  const THREE = cargarThree();
  const escena = new THREE.Scene();
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(120, 75, 60), new THREE.MeshStandardMaterial());
  mesa.position.set(0, 37.5, 0);
  escena.add(mesa);
  const caja = new THREE.Box3().setFromObject(mesa);
  assert.equal(Math.round(caja.max.y), 75, 'la cara de arriba de la mesa queda a 75 cm');
  const cam = new THREE.PerspectiveCamera(40, 3 / 2, 1, 5000);
  assert.ok(cam.isPerspectiveCamera);
});

test('el empaquetado lleva la licencia MIT de three.js', () => {
  const lic = readFileSync(new URL('vendor/LICENSE-three.txt', raiz), 'utf8');
  assert.match(lic, /MIT License/);
  assert.match(codigo.slice(0, 300), /three\.js r\d+ \(MIT/);
});
