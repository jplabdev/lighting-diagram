// Pruebas de la app actual: lo que ya funciona debe seguir igual mientras se construye el 3D.
// Tests for the current app: what works today must keep working while 3D is built.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');

test('index.html: todo script y hoja de estilo local existe', () => {
  const html = leer('index.html');
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+\.(?:js|css))"/g)].map(m => m[1]);
  assert.ok(refs.length >= 3, 'encuentra los recursos');
  for (const r of refs) assert.ok(existsSync(new URL(r, raiz)), 'falta ' + r);
});

test('index.html: no carga nada de internet (todo local)', () => {
  // Los enlaces <a> a GitHub o a la web están bien; lo que no debe haber es scripts, estilos,
  // imágenes o fuentes cargados de fuera. / <a> links are fine; no external scripts, styles, images or fonts.
  const html = leer('index.html');
  assert.doesNotMatch(html, /<(?:script|img|iframe|source|video|audio)\b[^>]*\bsrc="(?:https?:)?\/\//i);
  assert.doesNotMatch(html, /<link\b[^>]*\bhref="(?:https?:)?\/\//i);
  assert.doesNotMatch(html, /@import|url\(\s*["']?(?:https?:)?\/\//i);
});

function equipo() {
  const ctx = {}; ctx.window = ctx;
  vm.createContext(ctx);
  for (const m of leer('index.html').matchAll(/<script src="((?:js\/equipo|equipo\/[a-z-]+)\.js)"/g)) vm.runInContext(leer(m[1]), ctx);
  return ctx.LightingDiagramEquipo;
}

test('catálogo: ids únicos y con formato válido', () => {
  const eq = equipo();
  const ids = [...eq.camaras, ...eq.lentes, ...eq.luces].map(x => x.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
  for (const id of ids) assert.match(id, /^[a-z0-9-]+$/, id);
});

test('catálogo: referencias entre cámaras, lentes y luces', () => {
  const eq = equipo();
  const lentes = new Map(eq.lentes.map(l => [l.id, l]));
  for (const c of eq.camaras) {
    assert.ok(lentes.has(c.lente), `${c.id}: lente ${c.lente} no existe`);
    assert.equal(lentes.get(c.lente).montura, c.montura, `${c.id}: montura distinta a su lente`);
    assert.ok(c.sensor > 10 && c.sensor < 60, `${c.id}: sensor fuera de rango`);
  }
  for (const l of eq.lentes) assert.ok(l.min <= l.def && l.def <= l.max, `${l.id}: focal por defecto fuera de rango`);
  const luces = new Map(eq.luces.map(l => [l.id, l]));
  for (const [tipo, id] of Object.entries(eq.porTipo)) assert.equal(luces.get(id)?.tipo, tipo, `porTipo.${tipo}`);
  assert.ok(eq.camaras.some(c => c.id === eq.camaraDef), 'camaraDef existe');
});

test('ejemplo de objetos custom es JavaScript válido', () => {
  for (const f of ['objetos-custom.js', 'ejemplos/objetos-custom.ejemplo.js']) {
    const ctx = {}; ctx.window = ctx;
    vm.createContext(ctx);
    assert.doesNotThrow(() => vm.runInContext(leer(f), ctx), f);
  }
});
