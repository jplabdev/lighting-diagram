// Detalles de uso de la 0.9: guía de la primera vez, textos de aviso, teclado y celular.
// Lo que necesita un navegador (clics, medidas en 390 y 500 px) está en herramientas/uso.mjs (Chromium sin pantalla).
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
const html = leer('index.html'), editor = leer('js/editor.js'), ui = leer('js/ui.js'), guia = leer('js/guia.js'), css = leer('css/app.css');
const existe = sel => {
  const id = sel.match(/#([\w-]+)/); if (id) return html.includes(`id="${id[1]}"`);
  const cl = sel.match(/\.([\w-]+)/); return cl ? new RegExp(`class="[^"]*\\b${cl[1]}\\b`).test(html) : false;
};

// Corre js/guia.js con un DOM mínimo para leer sus pasos sin navegador.
function pasosGuia() {
  const el = () => ({ hidden: false, addEventListener() {}, classList: { add() {}, remove() {} }, closest: () => null, getBoundingClientRect: () => ({ width: 0, height: 0 }) });
  const ctx = { location: { hash: '#pruebas' }, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, getComputedStyle: () => ({ display: 'block' }),
    document: { getElementById: el, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, body: { classList: { add() {}, remove() {} } } },
    MutationObserver: class { observe() {} }, setTimeout() {}, requestAnimationFrame() {} };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(guia, ctx);
  return ctx.LightingDiagramGuia;
}

test('guía: se carga después del editor y Ayuda tiene «Ver guía otra vez»', () => {
  assert.ok(html.indexOf('js/guia.js') > html.indexOf('js/editor.js'), 'guia.js va después de editor.js');
  assert.match(html, /<script src="js\/guia.js" defer><\/script>/);
  assert.match(html, /id="b-guia"[^>]*>.*Ver guía otra vez/);
});

test('guía: cinco globos (catálogo, planta/3D, propiedades, «Ver por esta cámara», Ayuda) que señalan cosas que existen', () => {
  const g = pasosGuia();
  assert.deepEqual([...g.pasos], ['Catálogo', 'Planta y 3D', 'Propiedades', 'Ver por esta cámara', 'Ayuda']);
  assert.equal(g.abierta(), false, 'en #pruebas no sale sola');
  const sels = [...guia.matchAll(/primero\(([^)]*)\)/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]));
  assert.ok(sels.length >= 8);
  for (const s of sels) assert.ok(existe(s) || s.startsWith('.barra-menu .menu'), 'no existe en index.html: ' + s);
});

test('guía: se puede saltar, no vuelve a salir sola y Esc la cierra', () => {
  assert.match(guia, /Saltar la guía/);
  assert.match(guia, /localStorage\.setItem\(CLAVE, 'vista'\)/, 'cerrarla (saltar, Listo o Esc) la marca como vista');
  assert.match(guia, /if \(yaVista\(\) \|\| location\.hash === '#pruebas'\) return;/);
  assert.match(guia, /e\.key === 'Escape'[^\n]*cerrar\(\)/);
});

test('textos: cada aviso de error dice qué pasó y qué hacer', () => {
  const errores = [...editor.matchAll(/(?:toast\(|textContent = |msg3d\()\s*[`']((?:No se pudo|No se abrió|Este navegador o equipo)[^`']*)/g)].map(m => m[1]);
  assert.ok(errores.length >= 12, 'encuentra los avisos: ' + errores.length);
  const accion = /\b(Usa|usa|Prueba|prueba|Elige|Borra|Cierra|Revisa|Agrega|agrégalo|Actualiza|Deja|Escribe|guarda)\b|para tener|sigue en/;
  // El texto puede seguir después de una variable (${…}); se junta el renglón completo para buscar la acción.
  for (const e of errores) {
    const renglon = editor.split('\n').find(l => l.includes(e));
    assert.match(renglon, accion, 'aviso sin qué hacer: ' + e);
  }
  assert.doesNotMatch(editor, /toast\([^)]*\(s\)/, 'sin «elemento(s)»: se escribe singular o plural');
});

test('textos: los límites dicen el máximo y cómo seguir', () => {
  assert.doesNotMatch(editor, /toast\(`Máximo/);
  assert.match(editor, /el máximo por esquema\. Borra alguno/);
  assert.match(editor, /Ya hay 60 tomas, el máximo\. Borra alguna/);
});

test('teclado: todos los atajos de una tecla pasan por la misma revisión (campo, ventana abierta, botón)', () => {
  assert.match(ui, /function atajoLibre\(e\)/);
  assert.match(ui, /tag === 'input' \|\| tag === 'textarea' \|\| tag === 'select' \|\| t\.isContentEditable/);
  assert.match(ui, /dialog\[open\]/); assert.match(ui, /guia-abierta/);
  assert.match(ui, /\(e\.key === ' ' \|\| e\.key === 'Enter'\) && \/\^\(button\|summary\|a\)\$\//, 'Espacio y Enter son del botón enfocado');
  // Cada escucha de teclado del editor sobre window usa atajoLibre, salvo la de Esc de la pantalla de inicio.
  const escuchas = [...editor.matchAll(/window\.addEventListener\('keydown', e => \{([\s\S]*?)\n?\}(?:, true)?\);/g)].map(m => m[1]);
  assert.ok(escuchas.length >= 4);
  for (const c of escuchas) if (!/!\$\('inicio'\)\.hidden\) \{ e\.stopPropagation\(\); cerrarInicio\(\)/.test(c)) assert.match(c, /atajoLibre\(e\)/, c.slice(0, 80));
  const docUi = [...ui.matchAll(/document\.addEventListener\('keydown', e => \{([\s\S]*?)\n\}\);/g)].map(m => m[1]);
  for (const c of docUi) assert.match(c, /atajoLibre\(e\)/, c.slice(0, 80));
});

test('teclado: Tab solo esconde el catálogo después de un clic en el visor', () => {
  assert.match(html, /id="lienzos"[^>]*tabindex="0"/);
  assert.match(ui, /e\.key === 'Tab'\) \{ if \(!e\.shiftKey && tabCatalogo && document\.activeElement === lienzos\)/);
  assert.match(ui, /focusin[^\n]*tabCatalogo = false/);
});

test('teclado: Esc cierra menús, paneles en el celular y luego suelta la selección; ? abre los atajos', () => {
  assert.match(ui, /abierto\.open = false; abierto\.querySelector\('summary'\)\.focus\(\)/);
  assert.match(editor, /k === 'escape'\) \{[\s\S]{0,300}ponerPanel\(panel, false\)[\s\S]{0,120}select\(null\)/);
  assert.match(ui, /e\.key === '\?'\) \{ e\.preventDefault\(\); \$\('b-atajos'\)\.click\(\)/);
});

test('teclado: la lista de atajos trae cada tecla que usa la app', () => {
  const lista = html.match(/<dialog id="atajos"[\s\S]*?<\/dialog>/)[0];
  for (const k of ['V · G', 'R', 'H', '1 · 2 · 3 · 4', 'P', 'Tab', 'Flechas', 'Supr', 'Ctrl Z · Ctrl S', 'Esc', '?', 'Alt + arrastrar', 'Doble clic', '1–8 · Espacio · Enter'])
    assert.ok(lista.includes(`<dt>${k}</dt>`), 'falta ' + k);
  assert.match(html, /Atajos de teclado<kbd>\?<\/kbd>/);
});

test('teclado: foco visible en botones, menús, campos y la guía', () => {
  assert.match(css, /\.app button:focus-visible, \.app summary:focus-visible[^{]*\{ outline: 2px solid/);
  assert.match(css, /\.app input:focus-visible, \.app select:focus-visible \{ outline: 2px solid/);
  assert.match(css, /\.esq-lienzos:focus-visible \{ outline: 2px solid/);
});

test('celular: en pantallas táctiles todo lo que se toca mide al menos 44 px', () => {
  const tactil = css.match(/@media \(pointer: coarse\) \{([\s\S]*?)\n\}/g).join('\n');
  assert.match(tactil, /\.app button:not\(\.esq-rig button\), \.app summary, \.app select[\s\S]*?\{ min-height: 44px; \}/);
  assert.match(tactil, /\.herramientas-v button \{ width: 44px; height: 44px; \}/);
  assert.match(tactil, /\.app input\[type=range\] \{ min-height: 44px; \}/);
});

test('celular: los paneles dejan ver el visor, se cierran con ✕ y los avisos quedan encima', () => {
  const angosta = css.match(/@media \(max-width: 900px\) \{([\s\S]*?)\n\}/)[1];
  const alto = +angosta.match(/\.panel \{[^}]*max-height: (\d+)vh/)[1];
  assert.ok(alto <= 50, 'un panel abierto deja ver al menos la mitad del visor: ' + alto);
  assert.match(angosta, /\.esq-toast \{ z-index: 70/);
  assert.equal((html.match(/class="panel-cerrar"/g) || []).length, 2);
  assert.match(css, /@media \(max-width: 440px\) \{ \.barra-menu \.marca \{ display: none; \} \}/);
  assert.match(angosta, /\.menu-lista \{ position: fixed; left: 8px; right: 8px;/);
});
