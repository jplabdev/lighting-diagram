// lighting-diagram — prueba de esquemas dañados o maliciosos en Chromium sin pantalla (Playwright). GPL-3.0.
// Solo para desarrollar: necesita Playwright con Chromium instalado (no es dependencia del programa).
// Abre index.html del disco, carga cada archivo por «Abrir archivo…» y revisa que no haya errores, diálogos
// ni código inyectado, y que la app arranque aunque el último esquema guardado esté dañado.
// Uso:  node herramientas/seguridad.mjs   (LD_CHROMIUM=/ruta/a/chrome si Playwright no trae su Chromium)
import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

let chromium;
try { ({ chromium } = createRequire(join(process.cwd(), 'x.js'))('playwright')); }
catch (_) { try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.error('Falta Playwright (npm i -g playwright). No se probó nada.'); process.exit(2); } }

const URL_APP = pathToFileURL(fileURLToPath(new URL('../index.html', import.meta.url))).href + '#pruebas';
// Corto a propósito: los nombres se recortan a 40 caracteres y la carga tiene que llegar entera.
const X = '<img src=x onerror=__xss=1>';
const sala = { ancho: 600, largo: 800, alto: 300 };
// [nombre, contenido, elementos que deben quedar (null = no se abre y queda el ejemplo)]
const CASOS = [
  ['claves del prototipo', { version: 2, sala, items: [
    { type: '__proto__', x: 1, y: 1 }, { type: 'constructor' }, { type: 'toString' },
    { id: 4, type: 'camera', x: 300, y: 600, model: 'constructor', lens: '__proto__', apertura: 'x' },
    { id: 5, type: 'table', x: 300, y: 300, model: 'toString' },
    { id: 6, type: 'strobe', x: 200, y: 300, model: 'hasOwnProperty', mod: 'constructor', soporte: 'constructor' },
    { id: 7, type: 'subject', x: 300, y: 400, piel: 'constructor', persona: '__proto__', pose: 'constructor', padre: 5 },
    { id: 8, type: 'flash', x: 100, y: 100, model: 'valueOf', mod: '__proto__', color: 'red' }] }, 5],
  ['texto con HTML', { version: 2, title: X, sala, items: [
    { id: 1, type: 'subject', x: 300, y: 400, label: X, detail: X }, { id: 2, type: 'camera', x: 300, y: 600, label: X, detail: X },
    { id: 3, type: 'strobe', x: 200, y: 300, label: X, detail: X, color: '#ff0000"><script>window.__xss=9</script>' }],
    tomas: [{ cam: 2, focal: 50, nota: X }] }, 3],
  ['números absurdos', { version: 99, sala: { ancho: 1e308, largo: -5, alto: 'NaN' }, ajustes: { iso: {}, obturador: [] }, items: [null, 5, 'x', [],
    { type: 'camera', x: 'Infinity', y: -1e9, z: 1e9, rot: 'abc', tilt: 1e6, s: 1e9, len: -1, focal: 1e9 },
    { type: 'subject', rig: { codoD: 'x', torso: [1e9, NaN] }, estatura: 1e9 }], tomas: 'x' }, 2],
  ['esquema v1 (compatibilidad)', { title: 'v1', items: [{ id: 1, type: 'flash', x: 300, y: 200, rot: 45 }, { id: 2, type: 'subject', x: 600, y: 400 }, { id: 3, type: 'camera', x: 600, y: 700 }] }, 3],
  ['no es esquema: lista', [], null], ['no es esquema: null', null, null], ['no es esquema: texto', 'hola', null],
  ['no es esquema: otro JSON', { name: 'paquete', version: '1.0.0' }, null],
  ['demasiado grande', { version: 2, sala, items: [], relleno: 'x'.repeat(600 * 1024) }, null],
];

const dir = mkdtempSync(join(tmpdir(), 'ld-seg-'));
const nav = await chromium.launch(process.env.LD_CHROMIUM ? { executablePath: process.env.LD_CHROMIUM, args: ['--no-sandbox', '--use-angle=swiftshader'] } : {});
let fallas = 0;
async function pagina() {
  const p = await nav.newPage({ locale: 'es-MX' }), errores = []; // en español, como lo revisan los avisos
  p.on('pageerror', e => errores.push(e.message));
  p.on('dialog', d => { if (!['confirm', 'beforeunload'].includes(d.type())) errores.push('diálogo: ' + d.message()); d.accept(); });
  return [p, errores];
}
for (const [nombre, d, esperado] of CASOS) {
  const [p, errores] = await pagina();
  await p.goto(URL_APP); await p.waitForTimeout(300);
  const ruta = join(dir, 'caso.json'); writeFileSync(ruta, JSON.stringify(d));
  await p.setInputFiles('#file', ruta); await p.waitForTimeout(500);
  for (const v of ['2d', 'ambas', '3d']) { await p.click(`.modulos [data-vista="${v}"]`).catch(() => {}); await p.waitForTimeout(150); }
  await p.click('#b-lista').catch(() => {});
  // «Ver por esta cámara»: el visor escribe el nombre de la cámara.
  await p.evaluate(() => { const v = window.__ld && window.__ld.v3d, c = v && v.camaras()[0]; if (c) v.verPorCamara(c.id); }).catch(() => {}); await p.waitForTimeout(200);
  const r = await p.evaluate(() => ({ xss: window.__xss || 0, n: document.querySelectorAll('#svg [data-id]').length, titulo: document.getElementById('title').value }));
  const n = esperado == null ? 6 : esperado; // si no se abre, queda el ejemplo (6 elementos)
  const ok = !errores.length && !r.xss && r.n === n && (esperado != null || r.titulo.includes('ejemplo'));
  if (!ok) fallas++;
  console.log(ok ? '✓' : '✗', nombre, ok ? '' : JSON.stringify({ r, errores }));
  await p.close();
}
{ // Un enlace «#ver=» mal copiado: la app arranca normal.
  const [p, errores] = await pagina();
  await p.goto(URL_APP.replace('#pruebas', '#ver=%E0%A4%A')); await p.waitForTimeout(1200);
  const n = await p.evaluate(() => document.querySelectorAll('#svg [data-id]').length);
  const ok = !errores.length && n >= 1; if (!ok) fallas++;
  console.log(ok ? '✓' : '✗', 'arranca con un enlace «#ver=» dañado', ok ? '' : JSON.stringify({ n, errores }));
  await p.close();
}
{ // El último esquema guardado está dañado: la app tiene que arrancar igual.
  const [p, errores] = await pagina();
  await p.goto(URL_APP);
  await p.evaluate(() => { localStorage.setItem('lighting-diagram:ultimo', 'malo'); localStorage.setItem('lighting-diagram:biblioteca:v1', JSON.stringify([{ id: 'malo', doc: { version: 2, items: [{ type: 'camera', model: 'constructor', x: 1, y: 1 }, { type: '__proto__' }] }, updated: 1 }])); });
  await p.reload(); await p.waitForTimeout(800);
  const n = await p.evaluate(() => document.querySelectorAll('#svg [data-id]').length);
  const ok = !errores.length && n >= 1; if (!ok) fallas++;
  console.log(ok ? '✓' : '✗', 'arranca con el último esquema dañado', ok ? '' : JSON.stringify({ n, errores }));
  await p.close();
}
await nav.close();
console.log(fallas ? `${fallas} caso(s) fallaron.` : 'Todo bien.');
process.exit(fallas ? 1 : 0);
