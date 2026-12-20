// Validador del catálogo (equipo/*.js): ids, referencias, monturas, rangos y que no se pierda nada del catálogo anterior.
// Catalog validator. Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
// Los archivos del catálogo, en el orden en que index.html los carga.
const ARCHIVOS = [...leer('index.html').matchAll(/<script src="((?:js\/equipo|equipo\/[a-z-]+)\.js)"/g)].map(m => m[1]);
function cargar() {
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ARCHIVOS) vm.runInContext(leer(f), ctx, { filename: f });
  return ctx.LightingDiagramEquipo;
}
const eq = cargar();
const MONTURAS_MOD = new Set(['bowens', 'profoto', 'elinchrom', 'broncolor', 'zapata']);
const TIPOS_MOD = new Set(['softbox', 'octa', 'strip', 'parabolico', 'dish', 'paraguas', 'linterna', 'snoot', 'grid', 'reflector', 'fresnel', 'proyector']);

test('index.html carga el registro y todos los archivos de equipo/', () => {
  assert.equal(ARCHIVOS[0], 'js/equipo.js');
  for (const f of ['camaras', 'lentes', 'flashes', 'estrobos', 'led', 'modificadores']) assert.ok(ARCHIVOS.includes(`equipo/${f}.js`), f);
});

test('ids únicos en todo el catálogo, con formato válido y campos de texto', () => {
  const todos = ['camaras', 'lentes', 'luces', 'modificadores'].flatMap(k => eq[k].map(x => x.id));
  const dup = todos.filter((x, i) => todos.indexOf(x) !== i);
  assert.deepEqual(dup, [], 'ids repetidos');
  for (const k of ['camaras', 'lentes', 'luces', 'modificadores']) for (const x of eq[k]) {
    assert.match(x.id, /^[a-z0-9-]+$/, x.id);
    assert.ok(typeof x.marca === 'string' && x.marca && typeof x.nombre === 'string' && x.nombre, x.id);
  }
});

test('cámaras: sensor en rango y lente de serie de su misma montura', () => {
  const lentes = new Map(eq.lentes.map(l => [l.id, l]));
  for (const c of eq.camaras) {
    assert.ok(c.sensor >= 4 && c.sensor <= 60, `${c.id}: sensor`);
    assert.ok(lentes.has(c.lente), `${c.id}: no existe el lente ${c.lente}`);
    assert.equal(lentes.get(c.lente).montura, c.montura, `${c.id}: el lente de serie es de otra montura`);
  }
  assert.ok(eq.camaras.some(c => c.id === eq.camaraDef), 'camaraDef existe');
});

test('lentes: focales coherentes y cada montura tiene al menos una cámara', () => {
  const conCamara = new Set(eq.camaras.map(c => c.montura));
  for (const l of eq.lentes) {
    assert.ok(l.min >= 4 && l.min <= l.def && l.def <= l.max && l.max <= 2000, `${l.id}: focales`);
    assert.ok(conCamara.has(l.montura), `${l.id}: ninguna cámara usa la montura ${l.montura}`);
    assert.ok(l.corto && l.corto.length <= 30, `${l.id}: texto corto`);
  }
});

test('luces: tipo, potencia, unidad y montura válidos; porTipo existe', () => {
  for (const l of eq.luces) {
    assert.ok(['flash', 'strobe', 'cob', 'tube', 'panel'].includes(l.tipo), `${l.id}: tipo ${l.tipo}`);
    assert.ok(l.potencia > 0 && l.potencia <= 5000, `${l.id}: potencia`);
    assert.ok(l.unidad === (['flash', 'strobe'].includes(l.tipo) ? 'Ws' : 'W'), `${l.id}: unidad ${l.unidad}`);
    assert.ok(l.montura == null || MONTURAS_MOD.has(l.montura), `${l.id}: montura ${l.montura}`);
    if (l.tipo === 'flash') assert.equal(l.montura, 'zapata', `${l.id}: los flashes de zapata usan montura zapata`);
  }
  for (const [tipo, id] of Object.entries(eq.porTipo)) assert.equal(eq.luces.find(l => l.id === id)?.tipo, tipo, `porTipo.${tipo}`);
});

test('modificadores: tipo, medidas, haz y montura válidos', () => {
  for (const m of eq.modificadores) {
    assert.ok(TIPOS_MOD.has(m.tipo), `${m.id}: tipo ${m.tipo}`);
    for (const k of ['ancho', 'alto', 'prof']) assert.ok(m[k] > 0 && m[k] <= 400, `${m.id}: ${k}`);
    assert.ok(m.haz >= 5 && m.haz <= 300, `${m.id}: haz`);
    assert.ok(m.montura == null || MONTURAS_MOD.has(m.montura), `${m.id}: montura`);
  }
});

test('no se pierde ningún modelo del catálogo anterior (los esquemas guardados lo usan)', () => {
  const viejo = new URL('herramientas/.cache/equipo-main.js', raiz);
  if (!existsSync(viejo)) return; // solo se compara si está la copia de main (git show main:js/equipo.js)
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(readFileSync(viejo, 'utf8'), ctx);
  const v = ctx.LightingDiagramEquipo;
  for (const k of ['camaras', 'lentes', 'luces']) {
    const ahora = new Map(eq[k].map(x => [x.id, x]));
    for (const x of v[k]) {
      assert.ok(ahora.has(x.id), `${k}: falta ${x.id}`);
      if (k === 'luces') assert.equal(ahora.get(x.id).tipo, x.tipo, `${x.id}: cambió de tipo`);
      if (k === 'camaras') assert.equal(ahora.get(x.id).montura, x.montura, `${x.id}: cambió de montura`);
    }
  }
});

test('tamaño del catálogo', () => {
  const n = k => eq[k].length;
  console.log(`  catálogo: ${n('camaras')} cámaras, ${n('lentes')} lentes, ${n('luces')} luces, ${n('modificadores')} modificadores`);
  assert.ok(n('camaras') >= 60 && n('lentes') >= 70 && n('luces') >= 70 && n('modificadores') >= 50);
});

// ---- 1.0: fichas del fabricante (equipo/fichas.js) ----
test('fichas: cada una es de una luz del catálogo, con números sensatos y una fuente https', () => {
  const luces = new Map(eq.luces.map(l => [l.id, l]));
  const f = eq.fichas; assert.ok(f && Object.keys(f).length >= 12, 'al menos 12 fichas');
  for (const [id, x] of Object.entries(f)) {
    assert.ok(luces.has(id), `${id}: no está en el catálogo`);
    assert.match(x.fuente, /^https:\/\/[^\s"<>]+$/, `${id}: fuente`);
    assert.ok(['fabricante', 'manual', 'tienda'].includes(x.de), `${id}: de`);
    for (const k of ['gn', 'gn35']) if (x[k] != null) assert.ok(x[k] > 5 && x[k] < 200, `${id}: ${k}`);
    if (x.gn35 != null && x.gn != null && x.zoom) assert.ok(x.gn35 < x.gn, `${id}: el GN a 35 mm es menor que el del zoom largo`);
    if (x.zoom != null) assert.equal(luces.get(id).tipo, 'flash', `${id}: solo los flashes de zapata llevan zoom`);
    if (x.ws != null && luces.get(id).unidad === 'Ws') assert.equal(luces.get(id).potencia, x.ws, `${id}: los Ws del catálogo son los del fabricante`);
  }
});

test('fichas: el Godox TT600 de JP tiene su GN del fabricante', () => {
  const t = eq.fichas['godox-tt600'];
  assert.equal(t.gn, 60); assert.equal(t.zoom, 200); assert.equal(t.de, 'fabricante');
  assert.match(t.fuente, /godox\.com/);
});

test('modificadores: «perdida» por modelo, en pasos y en un rango creíble', () => {
  const con = eq.modificadores.filter(m => m.perdida != null);
  assert.ok(con.length >= 5);
  for (const m of con) assert.ok(m.perdida >= -2 && m.perdida <= 4, m.id);
  assert.equal(eq.modificadores.find(m => m.id === 'gen-paraguas-105-plata').perdida, 0, 'el plateado da 1 paso más que el blanco (−1)');
});
