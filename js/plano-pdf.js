/*
 * lighting-diagram — abre un plano en PDF y dibuja su primera página en un canvas.
 * Usa pdf.js (Mozilla, Apache-2.0) guardado en vendor/: se carga solo la primera vez
 * que se elige un PDF, corre en la misma página (sin worker ni servidor) y nunca
 * ejecuta código del PDF (isEvalSupported: false, sin formularios XFA ni scripts).
 *
 * Opens a floor-plan PDF and renders its first page to a canvas, with the local
 * pdf.js copy in vendor/ (loaded on first use, no worker, no network, no PDF scripts).
 */
(function () {
  'use strict';
  const ARCHIVOS = ['vendor/pdf.min.js', 'vendor/pdf.worker.min.js'];
  let cargando = null;

  function script(src) {
    return new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = src; s.async = false;
      s.onload = () => ok();
      s.onerror = () => mal(new Error('No se pudo cargar ' + src));
      document.head.appendChild(s);
    });
  }

  // Carga pdf.js y su "worker" como scripts normales: con window.pdfjsWorker presente,
  // pdf.js trabaja en la misma página, que es lo único que funciona al abrir con doble clic.
  function cargar() {
    if (window.pdfjsLib && window.pdfjsWorker) return Promise.resolve(window.pdfjsLib);
    if (!cargando) {
      cargando = ARCHIVOS.reduce((p, f) => p.then(() => script(f)), Promise.resolve())
        .then(() => {
          if (!window.pdfjsLib || !window.pdfjsWorker) throw new Error('pdf.js no quedó disponible');
          return window.pdfjsLib;
        })
        .catch(e => { cargando = null; throw e; });
    }
    return cargando;
  }

  // Escala para que el lado mayor de la página quede en `lado` píxeles (entre 0,5 y 8 veces).
  function escala(ancho, alto, lado) {
    const m = Math.max(ancho, alto);
    if (!(m > 0)) return 1;
    return Math.min(8, Math.max(.5, lado / m));
  }

  // datos: ArrayBuffer o Uint8Array del PDF. Devuelve { canvas, paginas, ancho, alto } (ancho y alto en puntos del PDF).
  async function primeraPagina(datos, lado) {
    const lib = await cargar();
    const bytes = datos instanceof Uint8Array ? datos : new Uint8Array(datos);
    const tarea = lib.getDocument({
      data: bytes,
      isEvalSupported: false,
      enableXfa: false,
      disableAutoFetch: true,
      disableStream: true,
      disableFontFace: false,
      useSystemFonts: true,
      stopAtErrors: false,
    });
    const pdf = await tarea.promise;
    try {
      const pag = await pdf.getPage(1);
      const base = pag.getViewport({ scale: 1 });
      const vista = pag.getViewport({ scale: escala(base.width, base.height, lado || 2400) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vista.width));
      canvas.height = Math.max(1, Math.floor(vista.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await pag.render({ canvasContext: ctx, viewport: vista, background: '#ffffff' }).promise;
      return { canvas, paginas: pdf.numPages, ancho: base.width, alto: base.height };
    } finally {
      tarea.destroy();
    }
  }

  // ¿Parece PDF? Por tipo o por extensión (algunos sistemas no ponen el tipo).
  function esPdf(f) {
    return !!f && (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || ''));
  }

  window.LightingDiagramPlanoPdf = { cargar, primeraPagina, escala, esPdf, ARCHIVOS };
})();
