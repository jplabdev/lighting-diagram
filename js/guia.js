/*!
 * lighting-diagram — guía de la primera vez: cinco globos que señalan lo principal. GPL-3.0.
 * Sale una sola vez (al cerrar la pantalla de inicio, o al abrir si esa pantalla está apagada). Se puede saltar,
 * y no vuelve a salir sola; «Ayuda → Ver guía otra vez» la repite. Esc la cierra. No usa nada de internet.
 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
if (!$('esq')) return;
const CLAVE = 'lighting-diagram:guia';
const visible = el => {
  if (!el || el.hidden || el.closest('[hidden]')) return false;
  const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).display !== 'none';
};
// Si el panel está oculto (o en el celular), el globo señala el botón que lo abre.
const primero = (...sel) => { for (const s of sel) { const el = document.querySelector(s); if (visible(el)) return el; } return null; };
const PASOS = [
  { titulo: 'Catálogo', texto: 'Aquí está el equipo: cámaras, lentes, luces, modificadores, muebles y personas. Toca uno para agregarlo o arrástralo al visor.',
    blanco: () => primero('#panel-izq', '.herramientas-v [data-clic="t-izq"]') },
  { titulo: 'Planta y 3D', texto: 'Cambia entre la planta (el set visto desde arriba), el 3D y la vista dividida. Lo que muevas en una se mueve en la otra.',
    blanco: () => primero('.modulos') },
  { titulo: 'Propiedades', texto: 'Elige algo en el visor y aquí cambias su modelo, altura, giro, potencia, color y modificador.',
    blanco: () => primero('#panel-der', '.herramientas-v [data-clic="t-der"]') },
  { titulo: 'Ver por esta cámara', texto: 'Elige una cámara en el visor y, en Propiedades, pulsa «Ver por esta cámara» para ver el encuadre con su lente y focal.',
    blanco: () => primero('#b-vercam', '#lienzos') },
  { titulo: 'Ayuda', texto: 'En Ayuda están los atajos de teclado (también con la tecla ?), «Probar este equipo» y esta guía, por si quieres verla otra vez.',
    blanco: () => primero('.barra-menu .menu:last-child > summary') },
];

let paso = -1, globo = null, marcado = null, antes = null;
function crear() {
  globo = document.createElement('div');
  globo.className = 'guia'; globo.id = 'guia';
  globo.setAttribute('role', 'dialog'); globo.setAttribute('aria-labelledby', 'guia-titulo'); globo.setAttribute('aria-describedby', 'guia-texto');
  globo.innerHTML = '<p class="guia-paso" id="guia-paso"></p><h2 id="guia-titulo"></h2><p id="guia-texto"></p>' +
    '<div class="guia-botones"><button type="button" class="guia-saltar" id="guia-saltar">Saltar la guía</button>' +
    '<button type="button" id="guia-ant">Anterior</button><button type="button" class="primario" id="guia-sig">Siguiente</button></div>';
  document.body.appendChild(globo);
  $('guia-saltar').addEventListener('click', () => cerrar());
  $('guia-ant').addEventListener('click', () => ir(paso - 1));
  $('guia-sig').addEventListener('click', () => (paso >= PASOS.length - 1 ? cerrar() : ir(paso + 1)));
}
function colocar() {
  if (!globo || paso < 0) return;
  const el = PASOS[paso].blanco(), m = 12, vw = innerWidth, vh = innerHeight;
  if (marcado && marcado !== el) marcado.classList.remove('guia-blanco');
  marcado = el; if (el) el.classList.add('guia-blanco');
  const g = globo.getBoundingClientRect(), w = g.width, h = g.height;
  let x = (vw - w) / 2, y = (vh - h) / 2;
  if (el) {
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2;
    // Abajo, arriba, a la derecha o a la izquierda del blanco: donde quepa sin taparlo.
    if (r.bottom + m + h <= vh) { y = r.bottom + m; x = cx - w / 2; }
    else if (r.top - m - h >= 0) { y = r.top - m - h; x = cx - w / 2; }
    else if (r.right + m + w <= vw) { x = r.right + m; y = r.top + r.height / 2 - h / 2; }
    else if (r.left - m - w >= 0) { x = r.left - m - w; y = r.top + r.height / 2 - h / 2; }
    else { y = vh - h - m; } // el blanco ocupa casi todo (el visor): el globo va abajo
  }
  globo.style.left = Math.round(Math.max(m, Math.min(vw - w - m, x))) + 'px';
  globo.style.top = Math.round(Math.max(m, Math.min(vh - h - m, y))) + 'px';
}
function ir(n) {
  paso = Math.max(0, Math.min(PASOS.length - 1, n));
  const p = PASOS[paso];
  $('guia-paso').textContent = `Paso ${paso + 1} de ${PASOS.length}`;
  $('guia-titulo').textContent = p.titulo; $('guia-texto').textContent = p.texto;
  $('guia-ant').hidden = paso === 0;
  $('guia-sig').textContent = paso === PASOS.length - 1 ? 'Listo' : 'Siguiente';
  colocar(); $('guia-sig').focus({ preventScroll: true });
}
function abrir() {
  if (paso >= 0) return;
  antes = document.activeElement;
  document.querySelectorAll('.barra-menu .menu[open]').forEach(m => { m.open = false; });
  if (!globo) crear();
  globo.hidden = false; document.body.classList.add('guia-abierta');
  ir(0);
}
function cerrar() {
  if (paso < 0) return;
  paso = -1; globo.hidden = true; document.body.classList.remove('guia-abierta');
  if (marcado) { marcado.classList.remove('guia-blanco'); marcado = null; }
  try { localStorage.setItem(CLAVE, 'vista'); } catch (_) { }
  if (antes && antes.focus && document.contains(antes)) antes.focus({ preventScroll: true });
}
const yaVista = () => { try { return localStorage.getItem(CLAVE) === 'vista'; } catch (_) { return true; } };

document.addEventListener('keydown', e => {
  if (paso < 0) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); }
  else if (e.key === 'ArrowRight' && !/^(input|textarea|select)$/i.test(e.target.tagName || '')) { e.preventDefault(); $('guia-sig').click(); }
  else if (e.key === 'ArrowLeft' && paso > 0 && !/^(input|textarea|select)$/i.test(e.target.tagName || '')) { e.preventDefault(); ir(paso - 1); }
}, true);
addEventListener('resize', () => requestAnimationFrame(colocar));
$('b-guia').addEventListener('click', () => setTimeout(abrir));

// Primera vez: después de la pantalla de inicio (si está a la vista) o al abrir. En modo de pruebas (#pruebas) no sale sola.
function primeraVez() {
  if (yaVista() || location.hash === '#pruebas') return;
  const inicio = $('inicio');
  if (inicio && !inicio.hidden) {
    const obs = new MutationObserver(() => { if (inicio.hidden) { obs.disconnect(); setTimeout(abrir, 250); } });
    obs.observe(inicio, { attributes: true, attributeFilter: ['hidden'] });
  } else setTimeout(abrir, 400);
}
primeraVez();
window.LightingDiagramGuia = { abrir, cerrar, pasos: PASOS.map(p => p.titulo), abierta: () => paso >= 0, paso: () => paso };
})();
