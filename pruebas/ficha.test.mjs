// Ficha del set: la hoja (js/ficha.js) con un lienzo simulado y el PDF de una página (js/nucleo/pdf.js).
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(leer('js/ficha.js'), ctx); vm.runInContext(leer('js/nucleo/pdf.js'), ctx);
const FI = ctx.LightingDiagramFicha, PDF = ctx.LightingDiagramPdf;

// Lienzo que anota cada texto y dónde se pintó. Ancho de letra aproximado: 0,55 del tamaño.
function lienzo() {
  const textos = [], imagenes = [];
  const c = { font: '16px x', fillStyle: '', strokeStyle: '', lineWidth: 1, textAlign: 'left', textBaseline: '',
    measureText(t) { const px = +(/(\d+)px/.exec(this.font) || [0, 16])[1]; return { width: String(t).length * px * .55 }; },
    fillText(t, x, y) { textos.push({ t: String(t), x, y, font: this.font }); }, drawImage(...a) { imagenes.push(a); },
    fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {} };
  return { c, textos, imagenes };
}
const luz = n => ({ n, nombre: `Godox AD600Pro II · Luz ${n}`, mod: 'Octabox 120 cm', potencia: '1/4', altura: '2,10 m · −20°', distancia: '1,80 m', lectura: 'f/8', color: '#f2a900' });
const datos = (nl, ng = 3) => ({ titulo: 'Retrato de prueba', sub: '19 de diciembre de 2026 · ISO 100 · 1/125', lectura: 'Lectura en la cara: f/8',
  luces: Array.from({ length: nl }, (_, i) => luz(i + 1)), camaras: ['CAM 1 · Sony A6100 · f/8'],
  equipo: Array.from({ length: ng }, (_, i) => [`Grupo ${i}`, [['Pie de luz', 2], ['Saco de arena', 3]]]), tomas: ['Plano medio', 'Detalle de manos'] });

test('ficha: lleva título, cada luz con sus ajustes, cámaras, equipo, tomas y el aviso de que es una estimación', () => {
  const { c, textos } = lienzo();
  const r = FI.dibujar(c, datos(3), { planta: { width: 1200, height: 800 }, vista3d: { width: 1600, height: 900 } });
  const todo = textos.map(t => t.t).join('\n');
  assert.equal(r.omitidas, 0);
  for (const t of ['Retrato de prueba', 'Luces', 'Octabox 120 cm', '1/4', '2,10 m · −20°', '1,80 m', 'f/8', 'Cámaras', 'CAM 1 · Sony A6100 · f/8', 'Equipo para llevar', '2 × Pie de luz', 'Plan de tomas', '2. Detalle de manos', 'confírmalas con el fotómetro']) assert.ok(todo.includes(t), t);
  for (const n of ['1', '2', '3']) assert.ok(textos.some(t => t.t === n), 'número de luz ' + n);
});

test('ficha: nada se sale de la hoja y lo que no cabe se cuenta', () => {
  for (const [nl, ng] of [[0, 0], [4, 2], [12, 8], [40, 30]]) {
    const { c, textos } = lienzo();
    const r = FI.dibujar(c, datos(nl, ng), { planta: { width: 800, height: 800 } });
    for (const t of textos) assert.ok(t.y > 0 && t.y <= FI.ALTO - 40 && t.x >= 0 && t.x < FI.ANCHO, `${nl} luces: «${t.t}» en ${t.x},${t.y}`);
    if (nl === 40) assert.ok(r.omitidas > 0, 'con 40 luces algo no cabe y se avisa');
  }
});

test('ficha: sin vista 3D la planta ocupa todo el ancho y se dice cómo incluirla', () => {
  const { c, imagenes } = lienzo();
  FI.dibujar(c, datos(2), { planta: { width: 1000, height: 1000 }, vista3d: null });
  assert.equal(imagenes.length, 1);
  const con = lienzo(); FI.dibujar(con.c, datos(2), { planta: null, vista3d: null });
  assert.ok(con.textos.some(t => /Abre la vista 3D/.test(t.t)));
});

test('cortar y renglones: el texto cabe en su ancho', () => {
  const { c } = lienzo(); c.font = '400 20px x';
  const t = FI.cortar(c, 'Un nombre de luz larguísimo que no cabe en la columna', 200);
  assert.ok(c.measureText(t).width <= 200 && t.endsWith('…'));
  for (const r of FI.renglones(c, 'uno dos tres cuatro cinco seis siete ocho nueve diez', 120)) assert.ok(c.measureText(r).width <= 120 || !r.includes(' '));
});

// JPEG mínimo: SOI, APP0 corto, SOF0 de 300 × 200 con 3 componentes, EOI. No es una imagen que se pueda ver, pero el PDF
// solo necesita sus medidas; la imagen real la prueba herramientas (y el visor de PDF).
const jpeg = Uint8Array.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x04, 0x00, 0x00, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0xC8, 0x01, 0x2C, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xFF, 0xD9]);

test('pdf: lee las medidas del JPEG y rechaza lo que no es JPEG', () => {
  const m = PDF.medidasJpeg(jpeg);
  assert.equal(m.ancho, 300); assert.equal(m.alto, 200); assert.equal(m.componentes, 3);
  assert.equal(PDF.medidasJpeg(Uint8Array.from([0x89, 0x50, 0x4E, 0x47])), null);
  assert.throws(() => PDF.pdfDeJpeg(new Uint8Array(10)));
});

test('pdf: una página A4, la imagen ajustada y la tabla xref con las posiciones exactas', () => {
  const b = PDF.pdfDeJpeg(jpeg, { titulo: 'Ficha «Retrato» (prueba)' });
  const s = Buffer.from(b).toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4')); assert.ok(s.trimEnd().endsWith('%%EOF'));
  assert.match(s, /\/MediaBox \[0 0 595\.28 841\.89\]/);
  assert.match(s, /\/Width 300 \/Height 200 \/ColorSpace \/DeviceRGB \/BitsPerComponent 8 \/Filter \/DCTDecode \/Length 29/);
  // La imagen cabe a lo ancho (595,28 pt) y queda centrada a lo alto.
  assert.match(s, /q 595\.28 0 0 396\.85 0 222\.52 cm \/Im0 Do Q/);
  const xref = +/startxref\n(\d+)/.exec(s)[1];
  assert.ok(s.slice(xref).startsWith('xref\n0 7'));
  const pos = s.slice(xref).split('\n').slice(3, 9).map(l => +l.slice(0, 10));
  pos.forEach((p, i) => assert.ok(s.slice(p).startsWith(`${i + 1} 0 obj`), `objeto ${i + 1} en ${p}`));
  assert.match(s, /\/Title \(Ficha Retrato \\\(prueba\\\)\)/, 'título sin acentos ni comillas raras, paréntesis escapados');
  const contenido = /5 0 obj\n<< \/Length (\d+) >>\nstream\n([\s\S]*?)endstream/.exec(s);
  assert.equal(+contenido[1], contenido[2].length);
});

test('editor: Archivo tiene la ficha en PDF y PNG, y la app guarda PDF', () => {
  const html = leer('index.html'), ed = leer('js/editor.js'), nat = leer('js/nativo.js');
  for (const id of ['b-ficha-pdf', 'b-ficha-png', 'lista-ficha']) assert.match(html, new RegExp(`id="${id}"`));
  assert.ok(html.indexOf('js/ficha.js') < html.indexOf('js/editor.js') && html.indexOf('js/nucleo/pdf.js') < html.indexOf('js/editor.js'));
  assert.match(nat, /pdf: \[\{ name: _t\('Documento PDF'\), extensions: \['pdf'\] \}\]/);
  assert.match(ed, /blob\.type === 'application\/pdf'/);
});
