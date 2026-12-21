// lighting-diagram — prueba de uso en Chromium sin pantalla (Playwright): guía de la primera vez, teclado y celular. GPL-3.0.
// Solo para desarrollar: necesita Playwright con Chromium (no es dependencia del programa). Tarda menos de un minuto.
// Uso:  node herramientas/uso.mjs          (LD_CHROMIUM=/ruta/a/chrome si Playwright no trae su Chromium)
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

let chromium;
try { ({ chromium } = createRequire(join(process.cwd(), 'x.js'))('playwright')); }
catch (_) { try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.error('Falta Playwright (npm i -g playwright). No se probó nada.'); process.exit(2); } }

const BASE = pathToFileURL(fileURLToPath(new URL('../index.html', import.meta.url))).href;
const nav = await chromium.launch(process.env.LD_CHROMIUM ? { executablePath: process.env.LD_CHROMIUM, args: ['--no-sandbox', '--use-angle=swiftshader'] } : {});
let fallas = 0, total = 0;
function revisar(nombre, ok, detalle = '') { total++; if (!ok) fallas++; console.log(`${ok ? 'bien ' : 'FALLA'}  ${nombre}${!ok && detalle ? ' · ' + detalle : ''}`); }
async function pagina(opc = {}, hash = '#pruebas') {
  // En español aunque el sistema esté en otro idioma (la app toma el del sistema si no hay uno guardado).
  const ctx = await nav.newContext(Object.assign({ locale: 'es-MX' }, opc)), p = await ctx.newPage(), errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('dialog', d => { if (d.type() === 'beforeunload') return d.accept(); errores.push('diálogo: ' + d.message()); d.dismiss(); });
  await p.goto(BASE + hash); await p.waitForTimeout(700);
  return { ctx, p, errores };
}
const estado = p => p.evaluate(() => ({
  herr: document.querySelector('[data-herr][aria-pressed="true"]')?.dataset.herr,
  n: document.querySelectorAll('#svg [data-id]').length,
  catalogo: !document.getElementById('esq').classList.contains('sin-izq'),
  atajos: document.getElementById('atajos').open,
  guia: !!(window.LightingDiagramGuia && window.LightingDiagramGuia.abierta()),
}));

// ---------- 1. Guía de la primera vez ----------
{
  const { ctx, p, errores } = await pagina({ viewport: { width: 1280, height: 800 } }, '');
  revisar('guía: no sale mientras está la pantalla de inicio', !(await estado(p)).guia && await p.isVisible('#inicio'));
  await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  revisar('guía: sale sola la primera vez, al cerrar el inicio', (await estado(p)).guia);
  const pasos = [];
  for (let i = 0; i < 5; i++) {
    pasos.push(await p.evaluate(() => ({ t: document.getElementById('guia-titulo').textContent, paso: document.getElementById('guia-paso').textContent,
      blanco: !!document.querySelector('.guia-blanco'), dentro: (() => { const r = document.getElementById('guia').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })() })));
    if (i < 4) await p.click('#guia-sig');
  }
  revisar('guía: 5 globos en orden', pasos.map(x => x.t).join(' · ') === 'Catálogo · Planta y 3D · Propiedades · Ver por esta cámara · Ayuda', pasos.map(x => x.t).join(' · '));
  revisar('guía: cada globo señala algo y cabe en la pantalla', pasos.every(x => x.blanco && x.dentro));
  revisar('guía: el último botón dice «Listo»', (await p.textContent('#guia-sig')) === 'Listo');
  await p.click('#guia-sig'); await p.waitForTimeout(200);
  revisar('guía: «Listo» la cierra y quita el resaltado', !(await estado(p)).guia && !(await p.$('.guia-blanco')));
  await p.reload(); await p.waitForTimeout(700); await p.keyboard.press('Escape'); await p.waitForTimeout(700);
  revisar('guía: no vuelve a salir sola', !(await estado(p)).guia);
  await p.click('summary:has-text("Ayuda")'); await p.click('#b-guia'); await p.waitForTimeout(200);
  revisar('guía: Ayuda → Ver guía otra vez la abre', (await estado(p)).guia);
  await p.keyboard.press('v'); await p.keyboard.press('Delete');
  revisar('guía: con la guía abierta los atajos no actúan', (await estado(p)).n === 6);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  revisar('guía: Esc la cierra', !(await estado(p)).guia);
  revisar('guía: sin errores de la página', !errores.length, errores.join(' | '));
  await ctx.close();
  // «Saltar la guía» también cuenta como vista.
  const b = await pagina({ viewport: { width: 1280, height: 800 } }, '');
  await b.p.keyboard.press('Escape'); await b.p.waitForTimeout(600); await b.p.click('#guia-saltar');
  await b.p.reload(); await b.p.waitForTimeout(700); await b.p.keyboard.press('Escape'); await b.p.waitForTimeout(700);
  revisar('guía: después de «Saltar» no vuelve a salir', !(await estado(b.p)).guia);
  await b.ctx.close();
}

// ---------- 2. Teclado ----------
{
  const { ctx, p, errores } = await pagina({ viewport: { width: 1280, height: 800 } });
  // Escribir en un campo no dispara atajos.
  await p.click('#title'); await p.keyboard.type('r h v p ? 1 2'); await p.keyboard.press('Delete');
  let e = await estado(p);
  revisar('teclado: escribir en el título no cambia herramienta ni abre nada', e.herr === 'mover' && !e.atajos && e.n === 6 && (await p.inputValue('#title')).includes('r h v p'));
  // Tab desde un botón pasa al siguiente control (no esconde el catálogo).
  await p.focus('#b-multi'); await p.keyboard.press('Tab');
  e = await estado(p);
  revisar('teclado: Tab pasa al siguiente control', e.catalogo && (await p.evaluate(() => document.activeElement.id)) !== 'b-multi');
  // Tab después de un clic en el visor: muestra u oculta el catálogo (como en Lightroom).
  await p.click('.modulos [data-vista="2d"]'); await p.waitForTimeout(200);
  await p.mouse.click(900, 600); await p.keyboard.press('Tab');
  revisar('teclado: Tab tras un clic en el visor oculta el catálogo', !(await estado(p)).catalogo);
  await p.keyboard.press('Tab');
  revisar('teclado: y otra vez lo muestra', (await estado(p)).catalogo);
  // Foco visible.
  await p.keyboard.press('Shift+Tab'); await p.focus('#b-undo').catch(() => {});
  await p.keyboard.press('Escape');
  await p.focus('.modulos [data-vista="3d"]'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
  const anillo = await p.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a); return { id: a.textContent.trim(), ancho: parseFloat(s.outlineWidth), estilo: s.outlineStyle }; });
  revisar('teclado: el foco se ve (contorno)', anillo.ancho >= 2 && anillo.estilo !== 'none', JSON.stringify(anillo));
  // ? abre los atajos; con la ventana abierta, Supr no borra.
  await p.click('#svg [data-id]'); await p.keyboard.press('?');
  revisar('teclado: ? abre la lista de atajos', (await estado(p)).atajos);
  await p.keyboard.press('Delete'); await p.keyboard.press('r');
  e = await estado(p);
  revisar('teclado: con una ventana abierta, Supr y R no actúan', e.n === 6 && e.herr === 'mover');
  await p.keyboard.press('Escape');
  revisar('teclado: Esc cierra la ventana de atajos', !(await estado(p)).atajos);
  // Esc cierra un menú y regresa el foco a su título.
  await p.click('summary:has-text("Archivo")'); await p.keyboard.press('Escape');
  const menu = await p.evaluate(() => ({ abierto: !!document.querySelector('.menu[open]'), foco: document.activeElement.textContent.trim() }));
  revisar('teclado: Esc cierra el menú y deja el foco en «Archivo»', !menu.abierto && menu.foco === 'Archivo', JSON.stringify(menu));
  // Enter sobre un botón con la multicámara abierta hace clic en el botón (no funde).
  const lista = await p.evaluate(() => [...document.querySelectorAll('#atajos dt')].map(d => d.textContent).join(' '));
  revisar('teclado: la lista de atajos trae Esc, Tab y ?', /Esc/.test(lista) && /Tab/.test(lista) && /\?/.test(lista));
  revisar('teclado: sin errores de la página', !errores.length, errores.join(' | '));
  await ctx.close();
}

// ---------- 3. Celular (390 y 500 px, pantalla táctil) ----------
for (const w of [390, 500]) {
  const { ctx, p, errores } = await pagina({ viewport: { width: w, height: 844 }, hasTouch: true, isMobile: true });
  const medir = () => p.evaluate(() => {
    const chicos = [...document.querySelectorAll('button, summary, select, input, a, label.casilla')]
      .filter(el => el.checkVisibility() && !el.closest('.esq-rig') && el.type !== 'checkbox')
      .map(el => [el, el.getBoundingClientRect()])
      .filter(([, r]) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth)
      .filter(([el, r]) => r.height < 43.5 || (r.width < 43.5 && el.tagName !== 'INPUT'))
      .map(([el, r]) => `${el.id || el.textContent.trim().slice(0, 14) || el.title} ${Math.round(r.width)}×${Math.round(r.height)}`);
    const v = document.querySelector('.app-centro').getBoundingClientRect();
    const paneles = [...document.querySelectorAll('.panel')].filter(x => x.checkVisibility()).map(x => x.getBoundingClientRect());
    const tapado = paneles.reduce((t, r) => t + Math.max(0, Math.min(v.bottom, r.bottom) - Math.max(v.top, r.top)), 0);
    return { ancho: document.documentElement.scrollWidth, chicos, libre: (v.height - tapado) / v.height };
  });
  let m = await medir();
  revisar(`${w} px: nada se sale a lo ancho`, m.ancho <= w, `ancho ${m.ancho}`);
  revisar(`${w} px: todo lo que se toca mide 44 px o más`, !m.chicos.length, m.chicos.join(', '));
    // Con algo elegido (desde la planta) para que Propiedades muestre sus controles.
  await p.locator('.modulos [data-vista="2d"]').tap(); await p.waitForTimeout(200);
  await p.locator('#svg [data-id]').first().tap(); await p.waitForTimeout(200);
  for (const [boton, panel] of [['t-izq', 'el catálogo'], ['t-der', 'las propiedades']]) {
    await p.locator(`.herramientas-v [data-clic="${boton}"]`).tap(); await p.waitForTimeout(250);
    m = await medir();
    revisar(`${w} px: con ${panel} abierto se ve al menos el 40 % del visor`, m.libre >= 0.4, `libre ${Math.round(m.libre * 100)} %`);
    revisar(`${w} px: dentro de ${panel} todo mide 44 px o más`, !m.chicos.length, m.chicos.slice(0, 8).join(', '));
    revisar(`${w} px: ${panel} tiene botón para cerrar`, await p.locator('.panel .panel-cerrar').filter({ visible: true }).count() === 1);
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    revisar(`${w} px: Esc cierra ${panel}`, await p.evaluate(() => [...document.querySelectorAll('.panel')].every(x => !x.checkVisibility())));
  }
  await p.locator('summary', { hasText: 'Ayuda' }).tap(); await p.waitForTimeout(200);
  const menu = await p.evaluate(() => { const r = document.querySelector('.menu[open] .menu-lista').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
  revisar(`${w} px: los menús caben en la pantalla`, menu);
  await p.locator('#b-guia').tap(); await p.waitForTimeout(250);
  let dentro = true;
  for (let i = 0; i < 5; i++) {
    dentro = dentro && await p.evaluate(() => { const r = document.getElementById('guia').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
    await p.locator('#guia-sig').tap(); await p.waitForTimeout(100);
  }
  revisar(`${w} px: los cinco globos de la guía caben en la pantalla`, dentro);
  revisar(`${w} px: sin errores de la página`, !errores.length, errores.join(' | '));
  await ctx.close();
}

await nav.close();
console.log(`\n${total - fallas} de ${total} bien.`);
process.exit(fallas ? 1 : 0);
