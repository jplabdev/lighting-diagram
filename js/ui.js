/*!
 * lighting-diagram — comportamiento de la interfaz de app: menús, módulos, herramientas, tira y atajos. GPL-3.0.
 * El editor (js/editor.js) sigue escuchando sus mismos botones; aquí solo se enlaza la interfaz nueva a ellos.
 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const app = $('esq'); if (!app) return;
const menus = [...document.querySelectorAll('.barra-menu .menu')];

// Menús: uno abierto a la vez; con uno abierto, pasar el mouse por otro lo abre (como en Adobe); un clic en
// una opción, fuera del menú o Esc lo cierra.
menus.forEach(m => {
  m.addEventListener('toggle', () => { if (m.open) menus.forEach(o => { if (o !== m) o.open = false; }); });
  m.querySelector('summary').addEventListener('mouseenter', () => { if (menus.some(o => o.open) && !m.open) m.open = true; });
  m.querySelector('.menu-lista').addEventListener('click', e => { if (e.target.closest('button')) m.open = false; });
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('.barra-menu .menu')) menus.forEach(m => { m.open = false; }); });
// Esc con un menú abierto solo cierra el menú y regresa el foco a su título (para seguir con el teclado).
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const abierto = menus.find(m => m.open); if (!abierto) return;
  abierto.open = false; abierto.querySelector('summary').focus(); e.stopImmediatePropagation(); e.preventDefault();
}, true);

// ¿Se puede usar un atajo de una tecla? No mientras escribes en un campo, con una ventana (diálogo, Inicio o la guía)
// abierta, ni con Espacio o Enter sobre un botón (esas teclas son del botón). Lo usan también js/editor.js y js/guia.js.
function atajoLibre(e) {
  const t = e.target || {}, tag = (t.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return false;
  if (document.querySelector('dialog[open]') || !$('inicio').hidden || document.body.classList.contains('guia-abierta')) return false;
  if ((e.key === ' ' || e.key === 'Enter') && /^(button|summary|a)$/.test(tag)) return false;
  return true;
}
window.LightingDiagramTeclas = { libre: atajoLibre };

// [data-clic="id"]: hace clic en otro botón (menú Editar, barra de herramientas).
document.addEventListener('click', e => {
  const b = e.target.closest('[data-clic]'); if (!b) return;
  const t = $(b.dataset.clic); if (t) t.click();
});
// [data-modulo-menu]: el menú Vista cambia de módulo.
document.querySelectorAll('[data-modulo-menu]').forEach(b => b.addEventListener('click', () => {
  const m = document.querySelector(`.modulos [data-vista="${b.dataset.moduloMenu}"]`); if (m) m.click();
}));
// [data-alternar="casilla"]: botones de la barra de herramientas que prenden o apagan una casilla (mapa, cuadrícula).
const alternadores = [...document.querySelectorAll('[data-alternar]')];
function syncAlternadores() { alternadores.forEach(b => { const c = $(b.dataset.alternar); if (c) b.setAttribute('aria-pressed', String(c.checked)); }); }
alternadores.forEach(b => b.addEventListener('click', () => {
  const c = $(b.dataset.alternar); if (!c) return;
  c.checked = !c.checked; c.dispatchEvent(new Event('change', { bubbles: true })); syncAlternadores();
}));
['grid', 'mapa'].forEach(id => { const c = $(id); if (c) c.addEventListener('change', syncAlternadores); });
setTimeout(syncAlternadores, 0);

// Tira de tomas: se muestra u oculta (y se recuerda).
function ponerTira(abierta) {
  app.classList.toggle('sin-tira', !abierta); $('t-tira').setAttribute('aria-expanded', String(abierta));
  try { localStorage.setItem('lighting-diagram:tira', abierta ? '1' : '0'); } catch (_) { }
}
let tira = true; try { tira = localStorage.getItem('lighting-diagram:tira') !== '0'; } catch (_) { }
ponerTira(tira);
$('t-tira').addEventListener('click', () => ponerTira(app.classList.contains('sin-tira')));

// Atajos: Tab muestra u oculta el catálogo (como en Lightroom) solo si acabas de hacer clic en el visor; si llegas con el
// teclado, Tab sigue pasando de un control a otro. V también es «mover» (como en Photoshop). ? abre la lista de atajos.
const lienzos = $('lienzos');
let tabCatalogo = false;
lienzos.addEventListener('pointerdown', () => { tabCatalogo = true; if (document.activeElement !== lienzos) lienzos.focus({ preventScroll: true }); });
document.addEventListener('focusin', e => { if (e.target !== lienzos) tabCatalogo = false; });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !atajoLibre(e)) return;
  if (e.key === 'Tab') { if (!e.shiftKey && tabCatalogo && document.activeElement === lienzos) { e.preventDefault(); $('t-izq').click(); } }
  else if (e.key === '?') { e.preventDefault(); $('b-atajos').click(); }
  else if (e.key.toLowerCase() === 'v') { const b = document.querySelector('[data-herr="mover"]'); if (b) b.click(); }
});
$('b-atajos').addEventListener('click', () => $('atajos').showModal());
$('atajos-cerrar').addEventListener('click', () => $('atajos').close());

// Barra de estado: la lectura del fotómetro siempre a la vista.
const lectura = () => {
  const t = $('foto-total').textContent, iso = $('f-iso').value, obt = $('f-obt').value;
  $('estado-lectura').textContent = $('foto-datos').hidden || !t || t === '—' ? '' : `Fotómetro ${t} · ISO ${iso} · 1/${obt}`;
};
new MutationObserver(lectura).observe($('foto-total'), { childList: true, characterData: true, subtree: true });
['f-iso', 'f-obt'].forEach(id => $(id).addEventListener('change', lectura));
new MutationObserver(lectura).observe($('foto-datos'), { attributes: true, attributeFilter: ['hidden'] });
lectura();
})();
