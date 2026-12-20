// Foto del resultado: lectura de EXIF (js/nucleo/exif.js) con una foto real hecha con Pillow (Python) y archivos dañados.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(leer('js/nucleo/exif.js'), ctx);
const E = ctx.LightingDiagramExif;
// JPEG de 8 × 8 con EXIF en orden Motorola: SONY ILCE-6100, 1/125, f/8, ISO 100, 85 mm (127 en 35 mm), flash, lente Tamron A071.
const FOTO = Uint8Array.from(Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/4QD2RXhpZgAATU0AKgAAAAgAAwEPAAIAAAAFAAAAMgEQAAIAAAAKAAAAOIdpAAQAAAABAAAAQgAAAABTT05ZAABJTENFLTYxMDAAAAiCmgAFAAAAAQAAAKiCnQAFAAAAAQAAALCIJwADAAAAAQBkAACQAwACAAAAFAAAALiSCQADAAAAAQABAACSCgAFAAAAAQAAAMykBQADAAAAAQB/AACkNAACAAAAGQAAANQAAAAAAAAAAQAAAH0AAAAIAAAAATIwMjY6MTI6MTggMTc6NDI6MDUAAAAAVQAAAAFFIDI4LTIwMG1tIEYyLjgtNS42IEEwNzEAAP/bAEMAEAsMDgwKEA4NDhIREBMYKBoYFhYYMSMlHSg6Mz08OTM4N0BIXE5ARFdFNzhQbVFXX2JnaGc+TXF5cGR4XGVnY//bAEMBERISGBUYLxoaL2NCOEJjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY//AABEIAAgACAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/AKdFFFZmp//Z', 'base64'));

test('lee cámara, lente, focal, f/, obturador, ISO, flash y fecha', () => {
  const e = E.leer(FOTO);
  assert.equal(e.marca, 'SONY'); assert.equal(e.modelo, 'ILCE-6100'); assert.equal(e.lente, 'E 28-200mm F2.8-5.6 A071');
  assert.equal(e.focal, 85); assert.equal(e.focal35, 127); assert.equal(e.f, 8); assert.equal(e.iso, 100);
  assert.ok(Math.abs(e.exposicion - 1 / 125) < 1e-12); assert.equal(e.flash, true); assert.equal(e.fecha, '2026-12-18 17:42');
  assert.equal(E.textoExposicion(e.exposicion), '1/125 s'); assert.equal(E.textoExposicion(2.5), '2,5 s');
});

test('lo que no es JPEG, no trae EXIF o viene roto no truena', () => {
  assert.equal(E.leer(new Uint8Array([0x89, 0x50, 0x4E, 0x47])), null);
  assert.equal(E.leer(new Uint8Array([0xFF, 0xD8, 0xFF, 0xD9])), null);
  // Cortado a la mitad del bloque EXIF, y con un puntero que apunta fuera del archivo.
  for (const n of [12, 40, 80, 150]) assert.doesNotThrow(() => E.leer(FOTO.slice(0, n)));
  const raro = FOTO.slice(); raro[30] = 0xFF; raro[31] = 0xFF; assert.doesNotThrow(() => E.leer(raro));
});

test('nombres de cámara del EXIF contra el catálogo y rango focal del lente', () => {
  const pares = [['ILCE-6100', 'Sony A6100'], ['ILCE-7M4', 'Sony A7 IV'], ['ILME-FX30', 'Sony FX30'], ['ZV-E10M2', 'Sony ZV-E10 II'], ['Canon EOS R6m2', 'Canon EOS R6 Mark II'], ['NIKON Z 6_3', 'Nikon Z6 III']];
  for (const [a, b] of pares) assert.equal(E.claveModelo(a), E.claveModelo(b), a);
  assert.notEqual(E.claveModelo('ILCE-7M3'), E.claveModelo('Sony A7 IV'));
  assert.deepEqual([...E.rangoFocal('E 28-200mm F2.8-5.6 A071')], [28, 200]); assert.deepEqual([...E.rangoFocal('FE 50mm F1.8')], [50, 50]); assert.equal(E.rangoFocal('sin dato'), null);
});

test('editor: la foto va con el esquema pero no en las versiones ni en el enlace para compartir', () => {
  const ed = leer('js/editor.js'), html = leer('index.html');
  for (const id of ['r-archivo', 'r-img', 'r-exif', 'r-aplicar', 'r-quitar']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(ed, /out\.resultado = limpiarResultado\(src\.resultado\)/);
  assert.match(ed, /\^data:image\\\/jpeg;base64,/, 'solo JPEG en data:, nada de direcciones');
  assert.match(ed, /resultado: Object\.assign\(\{\}, copia\.resultado, \{ img: null \}\)/, 'versiones sin la imagen');
  assert.match(ed, /delete d\.resultado;[^\n]*paquete = await CO\.empaquetar\(d\)/, 'el enlace no lleva la foto');
});
