// Idioma de la interfaz: español (origen) e inglés. Revisa que no quede texto sin traducir y que la traducción funcione.
// Interface language: Spanish (source) and English. Checks that no UI text is left untranslated.
// Correr / run:  node --test pruebas/      (en un navegador de verdad: node herramientas/idioma.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { cadenasJS, partesHTML, pareceTextoEspanol } from './textos.mjs';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');

function idioma({ lang = 'en', guardado = null } = {}) {
  const ctx = { localStorage: { getItem: () => guardado, setItem() { } }, navigator: { languages: [lang], language: lang } };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(leer('js/idioma.js'), ctx); vm.runInContext(leer('js/idiomas/en.js'), ctx);
  return ctx.LightingDiagramIdioma;
}
const I = idioma();
// Todas las claves del inglés, para revisar que cada texto de la interfaz tenga la suya.
function claves() {
  const ks = [];
  const ctx = { LightingDiagramIdioma: { agregar: (l, o) => { for (const [k, v] of Object.entries(o)) ks.push([k, v]); } } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(leer('js/idiomas/en.js'), ctx);
  return ks;
}
const KS = claves();
const norm = s => s.replace(/\s+/g, ' ').trim();
const TODO = '\u0000' + KS.map(([k]) => norm(k)).join('\u0000') + '\u0000';

// Lo que no es para traducir: textos de desarrollo que no ve quien usa la app.
const NO_ES_INTERFAZ = [
  /^\[lighting-diagram\]/,          // consola
  /^-apple-system/,                 // fuente
  /gl_FragColor|void main/,         // sombreadores del 3D
  /^%PDF/,                          // cabecera del PDF
  /^(Escape|Delete|Backspace|Enter|Tab|Arrow\w+)$/, // nombres de teclas (se comparan, no se muestran)
  /^modelo maniqui gente$/,         // palabras extra para la búsqueda del catálogo
];
// Marcas y monturas: son nombres propios, iguales en los dos idiomas.
const MARCAS = (() => {
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const m of leer('index.html').matchAll(/<script src="((?:js\/equipo|equipo\/[a-z-]+)\.js)"/g)) vm.runInContext(leer(m[1]), ctx);
  const eq = ctx.LightingDiagramEquipo, s = new Set(['Bowens', 'Profoto', 'Elinchrom', 'Broncolor', 'Español', 'English']);
  for (const k of Object.keys(eq)) if (Array.isArray(eq[k])) for (const x of eq[k]) if (x.marca && x.marca !== 'Genérico') s.add(x.marca);
  return s;
})();
const ARCHIVOS = ['js/' + 'editor.js', 'js/ui.js', 'js/guia.js', 'js/ficha.js', 'js/nativo.js', 'js/plantillas.js', 'js/salida.js', 'js/version.js', 'js/plano-pdf.js',
  ...readdirSync(new URL('js/nucleo/', raiz)).map(f => 'js/nucleo/' + f), ...['escena.js', 'persona.js'].map(f => 'js/vista3d/' + f),
  ...readdirSync(new URL('equipo/', raiz)).filter(f => f.endsWith('.js')).map(f => 'equipo/' + f)];

/** ¿Tiene traducción? Exacta, por patrón, o cada pedazo fijo (lo que no es {}) aparece dentro de alguna clave. */
function cubierto(p) {
  const k = norm(p);
  if (MARCAS.has(k) || MARCAS.has(k.split(' ')[0]) && !/[áéíóúñ]/.test(k) && !/ (de|con|en|para|del) /.test(k)) return true;
  if (!k.includes('{}') && I.t(k) !== k) return true;
  if (KS.some(([c]) => norm(c) === k)) return true;
  return k.split('{}').map(x => x.replace(/^[\s·,;:.—–-]+|[\s·,;:—–-]+$/g, '')).filter(x => pareceTextoEspanol(x)).every(x => TODO.includes(x));
}

test('idioma: toda clave tiene traducción y los huecos {} coinciden', () => {
  const vistos = new Map();
  for (const [k, v] of KS) {
    assert.equal(typeof v, 'string', k);
    assert.ok(v.trim(), 'traducción vacía: ' + k);
    const huecos = (k.match(/\{\}/g) || []).length, usados = (v.match(/\{\d*\}/g) || []).length;
    assert.equal(usados, huecos, `huecos distintos en «${k}» → «${v}»`);
    if (vistos.has(norm(k))) assert.equal(vistos.get(norm(k)), v, 'la misma clave con dos traducciones: ' + k);
    vistos.set(norm(k), v);
  }
  assert.ok(KS.length > 1000, 'hay ' + KS.length + ' claves');
});

test('idioma: ningún texto en español de index.html se queda sin traducir', () => {
  for (const f of ['index.html', 'salida.html']) {
    const html = leer(f).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
    const textos = [...partesHTML(html), ...[...html.matchAll(/<meta name="description" content="([^"]*)"/g)].map(m => m[1])];
    const faltan = [...new Set(textos.filter(t => pareceTextoEspanol(t) && !cubierto(t)))];
    assert.deepEqual(faltan, [], `${f}: textos sin traducir`);
  }
});

test('idioma: ningún texto en español del código se queda sin traducir', () => {
  const faltan = [];
  for (const f of ARCHIVOS) for (const { texto, linea } of cadenasJS(leer(f))) {
    if (NO_ES_INTERFAZ.some(re => re.test(texto))) continue;
    for (const p of partesHTML(texto)) if (pareceTextoEspanol(p) && !cubierto(p)) faltan.push(`${f}:${linea}  ${p}`);
  }
  assert.deepEqual(faltan, [], 'agrega su traducción en js/idiomas/en.js');
});

test('idioma: frases armadas, plurales, números y renglones', () => {
  const casos = [
    ['Archivo', 'File'],
    ['  Guardar  ', '  Save  '],
    ['Rebote en el fondo · f/5,6 −⅓', 'Bounce off the background · f/5.6 −⅓'],
    ['Al modelo: 2,50 m. Enfocado de 2,30 m a 2,74 m (0,44 m).', 'To the model: 2.50 m. In focus from 2.30 m to 2.74 m (0.44 m).'],
    ['y 3 luces más (no cupieron en la hoja)', 'and 3 more lights (didn’t fit on the sheet)'],
    ['y 1 luz más (no cupieron en la hoja)', 'and 1 more light (didn’t fit on the sheet)'],
    ['Paso 2 de 5', 'Step 2 of 5'],
    ['9 pasos (0,1–76 Ws)', '9 stops (0.1–76 Ws)'],
    ['Guion:\n1. · Girar y acercar el 3D', 'Script:\n1. · Orbit and zoom the 3D view'],
    ['Esquema: 6 elementos · sala 12 × 8 m · alto 3 m · física sí', 'Diagram: 6 items · room 12 × 8 m · 3 m high · physics yes'],
  ];
  for (const [es, en] of casos) assert.equal(I.t(es), en, es);
  assert.equal(I.t('Variante {}', 'B'), 'Variant B', 'huecos desde el código');
});

test('idioma: marcas y modelos no se traducen; el equipo genérico sí', () => {
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const m of leer('index.html').matchAll(/<script src="((?:js\/equipo|equipo\/[a-z-]+)\.js)"/g)) vm.runInContext(leer(m[1]), ctx);
  const eq = ctx.LightingDiagramEquipo;
  for (const x of [...eq.camaras, ...eq.lentes, ...eq.luces, ...eq.modificadores]) {
    if (x.marca !== 'Genérico') assert.equal(I.t(x.marca), x.marca, 'una marca no se traduce: ' + x.marca);
    if (/^(Sony|Canon|Nikon|Godox|Profoto|Aputure|Amaran|Nanlite|Elinchrom)\b/.test(x.nombre) && !/[áéíóúñ]|paraguas|linterna|parabólico/i.test(x.nombre)) assert.equal(I.t(x.nombre), x.nombre, 'un modelo no se traduce: ' + x.nombre);
  }
  assert.equal(I.t('Genérico'), 'Generic');
  assert.equal(I.t('Paraguas plata 105 cm'), 'Silver umbrella 105 cm');
});

test('idioma: el español es el de origen y el del sistema decide si no hay uno guardado', () => {
  assert.equal(idioma({ lang: 'es-MX' }).actual, 'es');
  assert.equal(idioma({ lang: 'es' }).actual, 'es');
  assert.equal(idioma({ lang: 'en-US' }).actual, 'en');
  assert.equal(idioma({ lang: 'fr-FR' }).actual, 'en', 'otro idioma: inglés');
  assert.equal(idioma({ lang: 'en-US', guardado: 'es' }).actual, 'es', 'lo guardado gana');
  const es = idioma({ lang: 'es-MX' });
  assert.equal(es.t('Archivo'), 'Archivo', 'en español no cambia nada');
  assert.equal(es.t('Variante {}', 'A'), 'Variante A');
  assert.equal(es.locale, 'es-MX'); assert.equal(I.locale, 'en-US');
});

test('idioma: se carga antes que todo y hay selector en Ayuda y en Inicio', () => {
  const html = leer('index.html');
  const primero = html.indexOf('<script src="js/idioma.js">'), en = html.indexOf('<script src="js/idiomas/en.js">');
  assert.ok(primero > 0 && en > primero, 'js/idioma.js y luego js/idiomas/en.js');
  assert.ok([...html.matchAll(/<script src="([^"]+)"/g)].every(m => m.index >= primero), 'nada se carga antes del idioma');
  assert.match(html, /id="f-idioma"[^>]*>.*value="es".*value="en"/);
  assert.match(html, /id="inicio-idioma"[^>]*>.*value="es".*value="en"/);
  assert.match(leer('salida.html'), /<script src="js\/idiomas\/en.js">/, 'la otra pantalla también');
});
