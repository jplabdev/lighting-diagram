// Zonas quemadas e histograma (js/nucleo/zonas.js) y su conexión con «Ver por esta cámara».
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(leer('js/nucleo/zonas.js'), ctx);
const Z = ctx.LightingDiagramZonas;
// Cuadro de 10 × 10: 20 píxeles blancos, 10 negros, 70 grises medios; uno rojo saturado (quemado en un canal).
function cuadro() {
  const d = new Uint8ClampedArray(400);
  for (let i = 0; i < 100; i++) { const v = i < 20 ? 255 : i < 30 ? 0 : 118; d.set([v, v, v, 255], i * 4); }
  d.set([255, 40, 40, 255], 99 * 4);
  return d;
}

test('cuenta lo quemado (cualquier canal al tope) y lo negro, con su máscara', () => {
  const a = Z.analizar(cuadro(), 10, 10);
  assert.equal(a.quemado, .21); assert.equal(a.negro, .1);
  assert.equal(a.mascara[0], 1); assert.equal(a.mascara[25], 2); assert.equal(a.mascara[50], 0); assert.equal(a.mascara[99], 1, 'rojo saturado = quemado');
});

test('histograma de 64 columnas normalizado; el gris medio cae a la mitad', () => {
  const a = Z.analizar(cuadro(), 10, 10);
  assert.equal(a.hist.length, 64); assert.equal(Math.max(...a.hist), 1);
  assert.equal(a.hist.indexOf(1), Math.floor(118 / 256 * 64));
  assert.ok(a.hist[63] > 0 && a.hist[0] > 0);
});

test('texto para la esquina del cuadro', () => {
  assert.equal(Z.texto({ quemado: .034, negro: 0 }), 'Quemado: 3 % · Sin detalle en sombras: 0 %');
  assert.match(Z.texto({ quemado: .004, negro: .2 }), /menos de 1 %.*20 %/);
});

test('escena y editor: el cuadro se copia justo al dibujar y el botón «Zonas» sale solo viendo por una cámara', () => {
  const es = leer('js/vista3d/escena.js'), ed = leer('js/editor.js'), html = leer('index.html');
  assert.match(es, /soltarViejos\(\); avisarCuadro\(false\);/, 'después de cada cuadro');
  assert.match(es, /detener\(\); avisarCuadro\(true\);/, 'al terminar de afinar');
  assert.match(es, /zonas\(fn\) \{ alCuadro = typeof fn === 'function' \? fn : null;/);
  assert.match(html, /id="b-zonas"[^>]*hidden/);
  assert.match(ed, /\$\('b-zonas'\)\.hidden = id == null;|= \$\('b-zonas'\)\.hidden = id == null;/);
});

test('3D: se marca como quemado lo que en la escena pasa del blanco, aunque la curva de la imagen lo suavice', () => {
  // Curva ACES de three.js para un gris de valor 1 (blanco), pasada a sRGB.
  const v = 1 / .6, y = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081), s = 255 * (1.055 * Math.pow(y, 1 / 2.4) - .055);
  assert.ok(Math.abs(Z.BLANCO_3D - s) <= 2, Z.BLANCO_3D + ' y ' + s.toFixed(1));
  assert.match(leer('js/editor.js'), /ZO\.analizar\(img\.data, img\.width, img\.height, \{ alto: ZO\.BLANCO_3D \}\)/);
});
