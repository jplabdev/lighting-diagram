// Compartir para ver: el esquema dentro del enlace (js/nucleo/compartir.js) y el código QR (js/nucleo/qr.js).
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8').replace(/\r\n/g, '\n'); // en Windows git puede dejar CRLF
const ctx = { btoa, atob, TextEncoder, TextDecoder, ReadableStream, CompressionStream, DecompressionStream }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(leer('js/nucleo/compartir.js'), ctx); vm.runInContext(leer('js/nucleo/qr.js'), ctx);
const C = ctx.LightingDiagramCompartir, Q = ctx.LightingDiagramQr;

const esquema = n => ({ version: 2, title: 'Retrato «clave alta» ñ', sala: { ancho: 600, largo: 800, alto: 300 }, ajustes: { iso: 100, obturador: 125 },
  items: Array.from({ length: n }, (_, i) => ({ id: i + 1, type: i ? 'strobe' : 'subject', x: 100 + i * 13.37, y: 200 + i * 7.91, z: 170, rot: -45.123, tilt: 10, label: 'Luz ' + i })) });

test('ida y vuelta: el esquema sale igual (números a 1 decimal), con acentos', async () => {
  const p = await C.empaquetar(esquema(8));
  assert.equal(p[0], 'd', 'comprimido');
  assert.match(p, /^[A-Za-z0-9_-]+$/, 'solo caracteres seguros para una dirección');
  const d = JSON.parse(await C.desempaquetar(p));
  assert.equal(d.title, 'Retrato «clave alta» ñ'); assert.equal(d.items.length, 8);
  assert.equal(d.items[1].x, 113.4); assert.equal(d.items[1].rot, -45.1);
});

test('el enlace de un retrato normal cabe en un QR que se lee bien', async () => {
  const url = C.enlace('https://jplabdev.github.io/lighting-diagram/', await C.empaquetar(esquema(8)));
  assert.ok(url.length < 1200, `${url.length} caracteres`);
  const q = Q.qr(url, { nivel: 'M' }); assert.ok(q && q.version <= 25, 'versión ' + (q && q.version));
});

test('enlaces dañados o tramposos no se abren', async () => {
  await assert.rejects(C.desempaquetar('d###'), /dañado/);
  await assert.rejects(C.desempaquetar('x' + 'A'.repeat(10)), /dañado/);
  await assert.rejects(C.desempaquetar('d' + 'A'.repeat(C.MAX_PAQUETE)), /dañado/);
  // Una «bomba»: 4 MB de ceros comprimen a pocos KB; al abrir se corta en 512 KB.
  const ceros = new Uint8Array(4 * 1024 * 1024).fill(32);
  const z = new Uint8Array(await new Response(new Blob([ceros]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  await assert.rejects(C.desempaquetar('d' + C.aBase64url(z)), /demasiado grande/);
  // Bytes que no son UTF-8 válido.
  await assert.rejects(C.desempaquetar('j' + C.aBase64url(Uint8Array.from([0xFF, 0xFE, 0x80]))));
});

test('el «#ver=» se lee de la dirección y solo de ahí', () => {
  assert.equal(C.deHash('#ver=dAbC'), 'dAbC'); assert.equal(C.deHash('#pruebas'), null); assert.equal(C.deHash(''), null);
  assert.equal(C.deHash('#ver=%E0%A4%A'), null, 'un enlace mal copiado no debe tirar la app');
});

test('dirección para compartir: la pública si existe; si no, la del servidor; desde disco o la app, ninguna', () => {
  assert.equal(C.base('https://jplabdev.github.io/lighting-diagram/', null), 'https://jplabdev.github.io/lighting-diagram/');
  assert.equal(C.base('', { protocol: 'http:', hostname: '192.168.1.20', origin: 'http://192.168.1.20:8080', pathname: '/ld/index.html' }), 'http://192.168.1.20:8080/ld/index.html');
  assert.equal(C.base('', { protocol: 'file:', hostname: '', origin: 'null', pathname: '/C:/ld/index.html' }), '');
  assert.equal(C.base('', { protocol: 'http:', hostname: 'tauri.localhost', origin: 'http://tauri.localhost', pathname: '/' }), '', 'la app de Windows');
  assert.equal(C.base('javascript:alert(1)', null), '', 'la pública tiene que ser https');
  assert.equal(leer('js/version.js').match(/const VISOR = '([^']*)'/)[1], '', 'nada público hasta la 1.0');
});

// Referencias hechas con la biblioteca «qrcode» de Python (misma máscara): huella de la matriz fila por fila.
const huella = q => createHash('sha256').update(q.modulos.map(f => f.map(b => (b ? '1' : '0')).join('')).join('')).digest('hex');
test('QR: igual bit por bit a una implementación de referencia (versiones 2, 9 y 15, con bits de versión)', () => {
  const casos = [
    ['lighting-diagram', 'M', 2, 2, 'a04729367494fc312a7576268169dc52a637eedd1f53bf1ef97547cee011ad29'],
    ['https://ejemplo.mx/ld/#ver=d' + 'Ab9_-'.repeat(40), 'L', 5, 9, 'f80e3bd3353ffec8314b613e7af47f0f2b06c87156283fbfba5300ad6180960c'],
    ['Ñandú 📸 '.repeat(30), 'M', 6, 15, 'ed74a2810d6d636a1b083acb83c35ada4b8780492c3e76a777b6920e9abc8777']
  ];
  for (const [t, nivel, mascara, version, h] of casos) {
    const q = Q.qr(t, { nivel, mascara });
    assert.equal(q.version, version, t.slice(0, 20)); assert.equal(huella(q), h, t.slice(0, 20));
  }
});

test('QR: elige la versión más chica que cabe y avisa (null) si no cabe ni en la 40', () => {
  assert.equal(Q.qr('a'.repeat(14), { nivel: 'M' }).version, 1);
  assert.equal(Q.qr('a'.repeat(15), { nivel: 'M' }).version, 2);
  assert.equal(Q.capacidadBytes(40, 'L'), 2953);
  assert.equal(Q.qr('a'.repeat(2954), { nivel: 'L' }), null);
  assert.deepEqual([...Q.posicionesAlineacion(32)], [6, 34, 60, 86, 112, 138]);
});

test('editor: modo «solo ver» bloquea mover, guardar y el teclado, y no borra tu recuperación', () => {
  const ed = leer('js/editor.js'), html = leer('index.html');
  for (const id of ['b-compartir', 'compartir', 'compartir-enlace', 'compartir-qr', 'compartir-probar', 'banda-ver', 'banda-ver-copia', 'banda-ver-salir']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(ed, /function guardar\(auto\) \{\n  if \(modoVer\) return false;/);
  assert.match(ed, /if \(!it \|\| modoVer\) return;\n  pushHist\(\);/, 'soltar en 3D');
  assert.match(ed, /select\(id\);\n  if \(modoVer\) return;/, 'arrastrar en la planta');
  assert.match(ed, /get soloVer\(\) \{ return modoVer; \}/, 'el 3D no deja arrastrar');
  assert.match(ed, /if \(!modoVer\) borrarRecuperacion\(\)/);
});

test('«solo ver» apaga todo lo que cambia el esquema y no ofrece guardar un QR que no existe', () => {
  const ed = leer('js/editor.js'), m = /const EDITAN = '([^']+)'/.exec(ed); assert.ok(m, 'lista de controles que editan');
  for (const s of ['#f-iso', '#f-obt', '#f-humo', '#f-variante', '#b-var-nueva', '#b-marca', '.esq-sala input', '[data-panel="natural"] input', '[data-panel="plano"] input', '[data-panel="resultado"] input']) assert.ok(m[1].includes(s), s);
  assert.match(ed, /document\.querySelectorAll\(EDITAN\)\.forEach\(e => \{ e\.disabled = on; \}\)/);
  assert.match(ed, /if \(id != null && !modoVer\) \{ const i = doc\.items\.findIndex/, 'tocar un elemento no lo pasa al frente');
  assert.match(ed, /\$\('compartir-qr-png'\)\.hidden = /);
});

test('el enlace conserva los tercios de paso de la potencia y la escala de las figuras', () => {
  const d = JSON.parse(C.compactar({ items: [{ x: 120.456, pasos: -4 / 3, s: 1.25 }], natural: { lat: 20.6736 } }));
  assert.deepEqual(d.items[0], { x: 120.5, pasos: -1.333, s: 1.25 }); assert.equal(d.natural.lat, 20.7, 'el lugar, sin más detalle del necesario');
});
