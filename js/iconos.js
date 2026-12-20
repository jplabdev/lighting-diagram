/*!
 * lighting-diagram — juego de íconos de línea (24 × 24, trazo 1,6, puntas redondas). GPL-3.0.
 * Hechos para este programa, sin librerías. Uso: <span data-icono="mover"></span> se reemplaza al cargar,
 * o LightingDiagramIconos.svg('mover', 'clase') desde el código.
 */
(function (raiz) {
'use strict';
// Cada ícono: contenido SVG dentro de un viewBox 0 0 24 24 (solo trazos, sin colores: hereda currentColor).
const I = {
  // Herramientas
  mover: '<path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  girar: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/><circle cx="12" cy="12" r="1.4"/>',
  esqueleto: '<circle cx="12" cy="4" r="2"/><path d="M12 6v8M12 8.5L6.5 11.5 5 16M12 8.5l5.5-2.5L19 2.5M12 14l-3.5 3.5L9 22M12 14l4 3-1 5"/><circle cx="6.5" cy="11.5" r=".9"/><circle cx="17.5" cy="6" r=".9"/><circle cx="8.5" cy="17.5" r=".9"/><circle cx="16" cy="17" r=".9"/>',
  altura: '<path d="M12 3v18"/><path d="M8.5 6.5L12 3l3.5 3.5M8.5 17.5L12 21l3.5-3.5"/><path d="M5 21h14" opacity=".55"/>',
  mano: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v6M14 10.5V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6 7-2.6 0-4-1.5-5.5-4L4 14.3a1.5 1.5 0 0 1 2.4-1.8L8 14"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/>',
  medir: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  etiqueta: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.4"/>',
  rejilla: '<path d="M4 4h16v16H4zM4 10h16M4 16h16M10 4v16M16 4v16" opacity=".9"/>',
  mapa: '<path d="M4 20c2-6 4-9 8-9s6 3 8 9"/><circle cx="12" cy="7" r="3"/><path d="M8 20c1-3 2-4.5 4-4.5s3 1.5 4 4.5" opacity=".6"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  bombilla: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.8.6 1.1 1.4 1.1 2.2h5c0-.8.3-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  capas: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5" opacity=".75"/>',
  centrar: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.5"/>',
  // Archivo y edición
  nuevo: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 11v6M9 14h6"/>',
  abrir: '<path d="M3 7V5a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v2"/><path d="M3 9h18l-2 10H5z"/>',
  guardar: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
  exportar: '<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M5 13v7h14v-7"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.6"/>',
  deshacer: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  duplicar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  borrar: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  inicio: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  actualizar: '<path d="M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9"/><path d="M18 3v4.5h-4.5M6 21v-4.5h4.5"/>',
  buscar: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  estrella: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  abajo: '<path d="M6 9l6 6 6-6"/>',
  panel_izq: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  panel_der: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  panel_abajo: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15h18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  ajustes: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  // Módulos y video
  planta: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h7v12M10 14h11"/>',
  cubo: '<path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="M4 7.4l8 4.6 8-4.6M12 12v9.2"/>',
  dividida: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
  multicam: '<rect x="3" y="4" width="18" height="11" rx="1.5"/><path d="M3 18h5M10 18h4M16 18h5"/><path d="M3 20.5h5M10 20.5h4M16 20.5h5" opacity=".5"/>',
  pantalla: '<rect x="2" y="4" width="20" height="13" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
  corte: '<path d="M6 4v16M18 4v16M6 12h12"/>',
  fundido: '<path d="M4 18L20 6"/><rect x="3" y="4" width="18" height="16" rx="2"/>',
  tomas: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M3 9h18M3 15h18M7 6v3M11 6v3M15 6v3M7 15v3M11 15v3M15 15v3"/>',
  // Categorías y equipo
  camara: '<path d="M3.5 8.2h4.3l1.5-3h5.4l1.5 3h1.3a3 3 0 0 1 3 2.6V17a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3 17V9.4c0-.7.2-1.2.5-1.2z"/><circle cx="12" cy="13" r="4"/><circle cx="12" cy="13" r="1.8"/><path d="M10.5 5.2V4h3v1.2M4.8 8V6.9h2V8M18 11v5"/>',
  lente: '<path d="M3 8.2h3.5L9 6.5h11v11H9l-2.5-1.7H3z"/><path d="M20 7.5c1.4 2.8 1.4 6.2 0 9M11 6.5v11M12.8 6.5v11M14.6 6.5v11M17.5 6.5v11M5 8.2v7.6"/>',
  flash: '<path d="M6 3h11v5.5H6zM6 4.8H4v2h2"/><path d="M10 8.5v1.8h5V8.5M9 10.3h7V19H9zM10.8 19v2h3.4v-2"/><path d="M10.8 12.3h3.4v2.4h-3.4zM12.5 17h.01"/>',
  estrobo: '<path d="M10 8h10.5v8H10zM10 9.2L8 10v4l2 .8M8 10L3 6v12l5-4M13 8V5.8h4.5V8"/><path d="M14.2 16v2h2v3M18 10.5v3M16.3 10.5v3"/>',
  cob: '<path d="M10.5 7H20v8.5h-9.5zM10.5 8.5L8.5 9.5v3.5l2 1M8.5 9.5L3 6v10.5l5.5-3.5"/><path d="M14 9.3v4M15.8 9.3v4M17.6 9.3v4M14.5 11v7h3v-7M16 18v3"/>',
  panel: '<rect x="4.5" y="4" width="15" height="11" rx="1.2"/><path d="M6.5 6h11v7h-11zM3 9.5v8h18v-8M3 9.5h1.5M19.5 9.5H21M12 17.5V21"/>',
  tubo: '<rect x="2" y="10" width="20" height="4" rx="2"/><path d="M6 10v4" opacity=".6"/>',
  softbox: '<path d="M3 4l12 2.5v11L3 20z"/><path d="M15 6.5l4 3.5v4l-4 3.5M19 10.5h2.5v3H19M3 4l3 2.8v10.4L3 20"/>',
  octa: '<path d="M8 3h5l4 4.5v9L13 21H8l-4-4.5v-9z"/><path d="M13 3l6 6v6l-6 6M19 10.5h2.5v3H19M10.5 12h.01"/>',
  strip: '<rect x="8" y="2.5" width="8" height="19" rx="1"/><path d="M12 6v12" opacity=".5"/>',
  paraguas: '<path d="M3 12C4 6 8 3 12 3s8 3 9 9c-1.5-1.2-3-1.2-4.5 0-1.5-1.2-3-1.2-4.5 0-1.5-1.2-3-1.2-4.5 0C6 10.8 4.5 10.8 3 12z"/><path d="M12 3v18M12 3c-2.5 2.5-4 5.5-4.5 9M12 3c2.5 2.5 4 5.5 4.5 9"/>',
  dish: '<ellipse cx="10" cy="12" rx="6" ry="9"/><ellipse cx="10" cy="12" rx="2" ry="3"/><path d="M11 3c4 1 6 4 7 6v6c-1 2-3 5-7 6M18 10h3v4h-3"/>',
  linterna: '<circle cx="12" cy="10" r="7"/><path d="M5 10h14M12 3v14" opacity=".5"/><path d="M10 17v4h4v-4"/>',
  snoot: '<path d="M4 9h6v6H4zM10 10l10-2v8l-10-2"/>',
  grid: '<rect x="4" y="4" width="16" height="16" rx="8"/><path d="M4 12h16M12 4v16M6.3 6.3l11.4 11.4M17.7 6.3L6.3 17.7" opacity=".55"/>',
  fresnel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="3"/>',
  proyector: '<rect x="3" y="8" width="11" height="8" rx="1.5"/><path d="M14 10l7-3v10l-7-3"/><circle cx="8.5" cy="12" r="2"/>',
  reflector: '<ellipse cx="12" cy="12" rx="9" ry="9"/><path d="M5 9a8 8 0 0 1 6-5" opacity=".6"/>',
  difusor: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h8M8 11h8M8 15h8" opacity=".45" stroke-dasharray="1.5 2"/>',
  ventana: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M12 3v18M3 12h18"/>',
  modelo: '<circle cx="12" cy="4.6" r="2.4"/><path d="M10.8 7v1.4C8.8 8.7 7.5 9.6 7.2 11.5L6.5 15M13.2 7v1.4c2 .3 3.3 1.2 3.6 3.1l.7 3.5M9.3 11l.5 4-1 6.5M14.7 11l-.5 4 1 6.5M12 15.5v2"/>',
  fondo: '<path d="M4 3h16M4 3v18M20 3v18M3 21h2M19 21h2"/><path d="M7 4v9c0 3-1 4.5-2.5 6h15c-1.5-1.5-2.5-3-2.5-6V4"/>',
  mesa: '<path d="M3 9h18M5 9v11M19 9v11M3 9l2-3h14l2 3"/>',
  silla: '<path d="M7 3v9h10M7 12v9M17 12v9M7 16h10"/>',
  sofa: '<path d="M4 10V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2 11a2 2 0 0 1 4 0v3h12v-3a2 2 0 0 1 4 0v6H2zM5 17v3M19 17v3"/>',
  caja: '<path d="M3 8l9-4 9 4v9l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v9"/>',
  estante: '<path d="M5 3v18M19 3v18M5 8h14M5 13h14M5 18h14"/>',
  planta_deco: '<path d="M8 15h8l-1 6H9z"/><path d="M12 15V8M12 11c-3 0-5-2-5-5 3 0 5 2 5 5zM12 9c0-3 2-5 5-5 0 3-2 5-5 5z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/><path d="M6 7l4 3-4 3" opacity=".55"/>',
  switcher: '<rect x="2" y="7" width="20" height="10" rx="1.5"/><circle cx="6" cy="12" r="1.4"/><circle cx="10" cy="12" r="1.4"/><circle cx="14" cy="12" r="1.4"/><path d="M18 9.5v5"/>',
  gimbal: '<path d="M12 3v4M7 7h10v5H7z"/><path d="M12 12v4M9 21l3-5 3 5"/>',
  microfono: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>',
  nota: '<path d="M5 3h10l4 4v14H5z"/><path d="M8 10h8M8 14h8M8 18h5"/>',
  cuadro: '<rect x="4" y="4" width="16" height="16" rx="2"/>'
};
function svg(nombre, clase) {
  const c = I[nombre] || I.cuadro;
  return `<svg class="ico-svg${clase ? ' ' + clase : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c}</svg>`;
}
function pintar(raizDom) {
  (raizDom || raiz.document).querySelectorAll('[data-icono]').forEach(el => { if (!el.firstElementChild || !el.firstElementChild.classList.contains('ico-svg')) el.insertAdjacentHTML('afterbegin', svg(el.dataset.icono)); });
}
raiz.LightingDiagramIconos = Object.freeze({ svg, pintar, nombres: Object.keys(I) });
if (raiz.document && raiz.document.readyState !== 'loading') pintar(); else if (raiz.document) raiz.document.addEventListener('DOMContentLoaded', () => pintar());
})(typeof window !== 'undefined' ? window : globalThis);
