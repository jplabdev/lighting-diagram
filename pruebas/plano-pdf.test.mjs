// Plano en PDF: js/plano-pdf.js y la copia local de pdf.js en vendor/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const leer = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

function cargar() {
  const c = vm.createContext({ window: {}, document: {}, Promise, Uint8Array, Error });
  vm.runInContext(leer('js/plano-pdf.js'), c, { filename: 'js/plano-pdf.js' });
  return c.window.LightingDiagramPlanoPdf;
}

test('esPdf reconoce el tipo o la extensión', () => {
  const P = cargar();
  assert.equal(P.esPdf({ type: 'application/pdf', name: 'x' }), true);
  assert.equal(P.esPdf({ type: '', name: 'Plano Salón.PDF' }), true);
  assert.equal(P.esPdf({ type: 'image/png', name: 'plano.png' }), false);
  assert.equal(P.esPdf(null), false);
});

test('escala: el lado mayor queda en el tamaño pedido, con límites', () => {
  const P = cargar();
  assert.equal(P.escala(1190, 842, 2380), 2);
  assert.equal(P.escala(100, 50, 100000), 8);
  assert.equal(P.escala(20000, 100, 2400), .5);
  assert.equal(P.escala(0, 0, 2400), 1);
});

test('pdf.js va completo en vendor/, sin mapas ni direcciones de red al cargar', () => {
  const P = cargar();
  for (const f of P.ARCHIVOS) {
    const s = leer(f);
    assert.ok(s.length > 100000, f);
    assert.ok(!/sourceMappingURL/.test(s), f + ' sin mapa');
  }
  assert.match(leer('vendor/pdf.min.js'), /pdfjsVersion\s*=\s*"3\.11\.174"|"3\.11\.174"/);
  assert.match(leer('vendor/LICENSE-pdfjs.txt'), /Apache License/);
  assert.match(leer('vendor/VERSIONES.txt'), /pdfjs-dist 3\.11\.174/);
});

test('se abre sin ejecutar código del PDF', () => {
  const s = leer('js/plano-pdf.js');
  assert.match(s, /isEvalSupported:\s*false/);
  assert.match(s, /enableXfa:\s*false/);
});

test('la app de escritorio lleva pdf.js y la página lo carga', () => {
  const prep = leer('app/preparar-web.mjs');
  for (const f of ['vendor/pdf.min.js', 'vendor/pdf.worker.min.js', 'vendor/LICENSE-pdfjs.txt']) assert.ok(prep.includes(`'${f}'`), f);
  const html = leer('index.html');
  assert.match(html, /<script src="js\/plano-pdf\.js"><\/script>/);
  assert.match(html, /id="pl-archivo"[^>]*accept="[^"]*application\/pdf/);
  assert.ok(!/<script src="vendor\/pdf/.test(html), 'pdf.js se carga solo al usarlo');
});
