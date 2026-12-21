// lighting-diagram — revisa el inglés en Chromium sin pantalla (Playwright): abre la app en inglés, pasa por menús,
// ventanas, paneles, catálogo, guía y avisos, y lista todo texto que se haya quedado en español. GPL-3.0.
// Solo para desarrollar: necesita Playwright con Chromium (no es dependencia del programa). Tarda menos de un minuto.
// Uso:  node herramientas/idioma.mjs            (LD_CHROMIUM=/ruta/a/chrome si Playwright no trae su Chromium)
//       CAPTURAS=carpeta node herramientas/idioma.mjs   también guarda capturas de la app en inglés.
// Sale con 1 si queda texto en español o si hubo errores en la página.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';

let chromium;
try { ({ chromium } = createRequire(join(process.cwd(), 'x.js'))('playwright')); }
catch (_) { try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.error('Falta Playwright (npm i -g playwright). No se probó nada.'); process.exit(2); } }

const BASE = pathToFileURL(fileURLToPath(new URL('../index.html', import.meta.url))).href;
const CAPT = process.env.CAPTURAS || '';
if (CAPT) mkdirSync(CAPT, { recursive: true });
const nav = await chromium.launch(process.env.LD_CHROMIUM
  ? { executablePath: process.env.LD_CHROMIUM, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--no-zygote'] } : {});

// ¿Parece español? Letras propias del español o palabras que en inglés no existen.
const LISTA = 'de|del|la|las|el|los|con|sin|para|una|uno|por|que|más|esta|este|esto|luz|luces|esquema|esquemas|cámara|cámaras|guardar|abrir|elige|agrega|quitar|toca|arrastra|pulsa|ver|todo|todas|todos|aquí|también|sobre|hacia|desde|hasta|entre|mesa|fondo|sala|pie|piso|techo|pared|nuevo|nueva|otra|otro|cerrar|borrar|cambia|planta|equipo|lente|lentes|potencia|altura|giro|relleno|principal|contra|persona|personas|modelo|ninguno|nada|sí|rebote|muestras|cuadros|pasos|foto|sombras|paso|elementos|elemento|ventana|ventanas|izquierda|derecha|arriba|abajo|frente|lado|cara|toma|tomas|ficha|guion|nota'.split('|');
// En minúsculas o con mayúscula inicial (así «EL-1» o «Del», la tecla, no cuentan).
const PALABRAS = new RegExp('(?<![\\p{L}\\d-])(' + LISTA.flatMap(w => [w, w[0].toUpperCase() + w.slice(1)]).join('|') + ')(?![\\p{L}\\d-])', 'u');
const pareceEspanol = t => /[áéíóúñ¿¡«»]/i.test(t) || PALABRAS.test(t);
// Nombres propios y cosas que son iguales en los dos idiomas.
const IGNORAR = /^(lighting-diagram|lighting|-diagram|by\.jpfloress|GPL-3\.0|Español|English|Del|[\d\s.,:×x/°%+−–\-—·()f≈▲★☆✓✗#|]*)$/i;

async function textos(p) {
  return p.evaluate(() => {
    const vis = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { if (e.hidden || e.hasAttribute('data-sin-traducir')) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; if (e.tagName === 'DIALOG' && !e.open) return false; if (e.tagName === 'DETAILS' && !e.open && e !== el && !el.closest('summary')) { /* contenido de un menú cerrado */ if (!e.querySelector('summary').contains(el)) return false; } } return true; };
    const out = new Set();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t && !/^(SCRIPT|STYLE|KBD)$/.test(n.parentNode.nodeName) && vis(n.parentNode)) out.add(t); }
    for (const el of document.querySelectorAll('[title],[placeholder],[aria-label],[alt]')) if (vis(el)) for (const a of ['title', 'placeholder', 'aria-label', 'alt']) { const v = el.getAttribute(a); if (v) out.add(v.trim()); }
    for (const o of document.querySelectorAll('select option')) if (vis(o.parentElement)) out.add(o.textContent.trim());
    out.add(document.title);
    return [...out];
  });
}
const pendientes = new Map();
async function revisar(p, donde) {
  for (const t of await textos(p)) if (!IGNORAR.test(t) && pareceEspanol(t)) { if (!pendientes.has(t)) pendientes.set(t, donde); }
}
const captura = async (p, nombre) => { if (CAPT) await p.screenshot({ path: join(CAPT, nombre + '.png') }); };

const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
const p = await ctx.newPage(), errores = [];
p.on('pageerror', e => errores.push(e.message));
// Las preguntas del sistema (confirm) se aceptan; su texto también se revisa.
p.on('dialog', d => { if (pareceEspanol(d.message())) pendientes.set(d.message(), 'pregunta del sistema'); d.accept(); });
// Se elige inglés como lo haría alguien (guardado en el navegador) y se vuelve a abrir.
await p.goto(BASE + '#pruebas'); await p.waitForTimeout(500);
await p.evaluate(() => { localStorage.setItem('lighting-diagram:idioma', 'en'); localStorage.setItem('lighting-diagram:guia', '1'); });
await p.reload(); await p.waitForTimeout(1500);
const lang = await p.evaluate(() => document.documentElement.lang);
console.log(lang === 'en' ? 'bien   la página abre en inglés' : 'FALLA  la página no abrió en inglés: ' + lang);

const clic = sel => p.evaluate(s => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);
// 1. El ejemplo (abre solo con #pruebas) y la pantalla de inicio con sus secciones
await revisar(p, 'ejemplo'); await captura(p, '3-ejemplo-3d');
await clic('#b-inicio'); await p.waitForTimeout(400);
await revisar(p, 'inicio'); await captura(p, '1-inicio');
for (const s of ['recientes', 'plantillas']) { await clic(`#inicio .inicio-nav [data-seccion="${s}"]`); await p.waitForTimeout(200); await revisar(p, 'inicio · ' + s); }
await captura(p, '2-plantillas');
await clic('#inicio-cerrar'); await p.waitForTimeout(300);

// 2. Menús
for (const m of await p.$$('.barra-menu .menu > summary')) { await m.click(); await p.waitForTimeout(150); await revisar(p, 'menú ' + (await m.textContent())); }
await captura(p, '4-menu-ayuda');
await p.keyboard.press('Escape');

// 3. Cada elemento del ejemplo: su panel de propiedades
const ids = await p.evaluate(() => window.__ld ? window.__ld.doc.items.map(i => i.id) : []);
for (const v of ['ambas']) { await p.click(`.modulos [data-vista="${v}"]`); await p.waitForTimeout(800); }
for (const id of ids) { await p.evaluate(i => { const g = document.querySelector(`#svg [data-id="${i}"]`); if (g) g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 0, clientY: 0 })); window.dispatchEvent(new PointerEvent('pointerup')); }, id); await p.waitForTimeout(250); await revisar(p, 'propiedades #' + id); }
await captura(p, '5-propiedades');

// 4. Catálogo: cada categoría
for (const c of await p.$$('#panel-izq [data-cat]')) { await c.click().catch(() => { }); await p.waitForTimeout(150); await revisar(p, 'catálogo ' + (await c.getAttribute('data-cat'))); }
await captura(p, '6-catalogo');

// 5. Ventanas (diálogos)
for (const [boton, nombre] of [['#b-atajos', 'atajos'], ['#b-lista', 'lista'], ['#b-versiones', 'versiones'], ['#b-compartir', 'compartir'], ['#b-referencia', 'referencia'], ['#b-diag', 'diag'], ['#b-biblio', 'biblio']]) {
  await p.evaluate(b => document.querySelector(b) && document.querySelector(b).click(), boton); await p.waitForTimeout(500);
  await revisar(p, 'ventana ' + nombre); await captura(p, '7-' + nombre);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await p.keyboard.press('Escape');
}
// Comparar variantes
await p.evaluate(() => document.getElementById('b-var-nueva').click()); await p.waitForTimeout(300);
await p.evaluate(() => document.getElementById('b-var-comparar').click()); await p.waitForTimeout(800);
await revisar(p, 'comparar variantes'); await captura(p, '8-comparar');
await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));

// 6. Guía de la primera vez
await p.evaluate(() => document.getElementById('b-guia').click()); await p.waitForTimeout(300);
for (let i = 0; i < 5; i++) { await revisar(p, 'guía ' + (i + 1)); if (i === 0) await captura(p, '9-guia'); await p.evaluate(() => document.getElementById('guia-sig').click()); await p.waitForTimeout(200); }

// 7. Plantillas: se abren en inglés (título y nombres)
await clic('#b-inicio'); await p.waitForTimeout(300);
await clic('#inicio .inicio-nav [data-seccion="plantillas"]'); await p.waitForTimeout(200);
await clic('[data-plantilla="retrato"]'); await p.waitForTimeout(1200);
const titulo = await p.inputValue('#title');
console.log(/^[A-Za-z ()+]+$/.test(titulo) ? 'bien   la plantilla abre con título en inglés: ' + titulo : 'FALLA  título de la plantilla: ' + titulo);
await revisar(p, 'plantilla retrato'); await captura(p, '10-plantilla');

// 8. Regresar a español con el selector: la página se recarga en español
await p.evaluate(() => { const s = document.getElementById('f-idioma'); s.value = 'es'; s.dispatchEvent(new Event('change', { bubbles: true })); });
await p.waitForFunction(() => document.documentElement.lang === 'es' && document.readyState === 'complete', null, { timeout: 15000 }).catch(() => { });
await p.waitForTimeout(800);
const vuelta = await p.evaluate(() => ({ lang: document.documentElement.lang, archivo: document.querySelector('.barra-menu .menu > summary').textContent }));
console.log(vuelta.lang === 'es' && vuelta.archivo === 'Archivo' ? 'bien   el selector regresa a español' : 'FALLA  el selector no regresó a español: ' + JSON.stringify(vuelta));

await nav.close();
if (errores.length) { console.log('\nErrores en la página:'); for (const e of errores) console.log('  ' + e); }
if (pendientes.size) { console.log(`\nTexto en español que quedó (${pendientes.size}):`); for (const [t, d] of pendientes) console.log(`  [${d}] ${t}`); }
else console.log('bien   no quedó texto en español');
process.exit(pendientes.size || errores.length ? 1 : 0);
