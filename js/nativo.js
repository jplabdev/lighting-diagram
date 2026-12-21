/*!
 * lighting-diagram — puente con la app de escritorio (Tauri). En el navegador no hace nada.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * En la app (window.__TAURI__ existe) ofrece:
 *   guardarComo(contenido, nombre, tipo) → diálogo «Guardar» de Windows y escribe el archivo (texto o bytes).
 *   respaldo(nombre, texto)              → copia en Documentos/lighting-diagram/esquemas (cada «Guardar»).
 *   abrirEnlace(url)                     → abre http(s) en el navegador del sistema, no dentro de la app.
 *   preguntar(texto, si)                 → pregunta de Windows; true si se aceptó, false si no, null si no se pudo preguntar.
 *   alCerrar(fn)                         → fn() decide (o promete) si se puede cerrar la ventana (cambios sin guardar).
 *   buscarActualizacion()                → versión nueva firmada o null (actualizador de Tauri).
 *   instalarActualizacion(avance)        → la baja, comprueba su firma, la instala y reinicia la app.
 * Bridge to the desktop app (Tauri). Does nothing in a browser.
 */
(function (raiz) {
'use strict';
const T = raiz.__TAURI__;
const api = { activo: !!(T && T.dialog && T.fs && T.path) };

if (api.activo) {
  // En un Linux sin carpeta Documentos configurada (xdg-user-dirs), documentDir falla: se usa la carpeta personal (capabilities/linux.json).
  const documentos = async () => { try { return await T.path.documentDir(); } catch (_) { return T.path.homeDir(); } };
  const carpeta = async (...partes) => T.path.join(await documentos(), 'lighting-diagram', ...partes);
  const _t = (raiz.LightingDiagramIdioma || { t: x => x }).t;
  const FILTROS = { png: [{ name: _t('Imagen PNG'), extensions: ['png'] }], json: [{ name: _t('Esquema de luz'), extensions: ['ldiagram', 'json'] }], txt: [{ name: _t('Texto'), extensions: ['txt'] }], pdf: [{ name: _t('Documento PDF'), extensions: ['pdf'] }] };

  api.guardarComo = async function (contenido, nombre, tipo) {
    let defaultPath = nombre;
    try { await T.fs.mkdir(await carpeta(), { recursive: true }); defaultPath = await carpeta(nombre); } catch (_) { /* sin carpeta: el diálogo abre donde quiera */ }
    const ruta = await T.dialog.save({ defaultPath, filters: FILTROS[tipo] || FILTROS.json });
    if (!ruta) return null; // canceló
    if (typeof contenido === 'string') await T.fs.writeTextFile(ruta, contenido);
    else await T.fs.writeFile(ruta, contenido);
    return ruta;
  };

  api.respaldo = async function (nombre, texto) {
    const dir = await carpeta('esquemas');
    await T.fs.mkdir(dir, { recursive: true });
    await T.fs.writeTextFile(await T.path.join(dir, nombre), texto);
    return dir;
  };

  // Ventana nativa para la otra pantalla (se puede arrastrar al segundo monitor y poner en pantalla completa).
  api.abrirSalida = async function () {
    const W = T.webviewWindow && T.webviewWindow.WebviewWindow;
    if (!W) throw new Error('sin ventanas nativas');
    const ya = await W.getByLabel('salida');
    if (ya) { await ya.setFocus(); return ya; }
    return new W('salida', { url: 'salida.html', title: _t('lighting-diagram · Salida'), width: 1280, height: 760 });
  };

  // Esquema abierto con doble clic (.ldiagram): al arrancar y, si la app ya estaba abierta, cuando llega otro.
  api.alAbrirArchivo = async function (fn) {
    try { const a = await T.core.invoke('archivo_inicial'); if (a) fn(a[0], a[1]); } catch (_) { }
    if (T.event && T.event.listen) T.event.listen('abrir-archivo', e => { if (Array.isArray(e.payload)) fn(e.payload[0], e.payload[1]); });
  };

  // Actualizaciones firmadas (lib.rs): buscar → { version, actual, notas } o null; 'sin-llave' si esta compilación no se actualiza sola.
  api.buscarActualizacion = () => T.core.invoke('buscar_actualizacion');
  // Baja e instala la versión encontrada; avance(bajado, total) mientras baja. Al terminar, la app se cierra y vuelve a abrir.
  api.instalarActualizacion = async function (avance) {
    let quitar = null;
    if (avance && T.event && T.event.listen) quitar = await T.event.listen('actualizacion-avance', e => { if (Array.isArray(e.payload)) avance(e.payload[0], e.payload[1]); });
    try { await T.core.invoke('instalar_actualizacion'); } finally { if (quitar) quitar(); }
  };


  api.abrirEnlace = url => (T.opener && /^https:\/\//i.test(url) ? T.opener.openUrl(url) : Promise.resolve());

  // Dentro de la app window.confirm devuelve una promesa, que en un «if» siempre cuenta como «sí»: se pregunta por aquí y se
  // espera la respuesta. Si ya hay otra pregunta abierta, cuenta como «no». Si Windows no puede preguntar, devuelve null y la
  // interfaz pregunta con su propio cuadro (así la ventana se puede cerrar aunque falle el diálogo del sistema).
  let preguntando = false;
  api.preguntar = async function (texto, si) {
    if (preguntando) return false; preguntando = true;
    try { return (await T.dialog.confirm(texto, { title: 'lighting-diagram', kind: 'warning', okLabel: _t(si || 'Continuar'), cancelLabel: _t('Cancelar') })) === true; }
    catch (_) { return null; } finally { preguntando = false; }
  };

  api.alCerrar = function (puedeCerrar) {
    const w = T.window && T.window.getCurrentWindow && T.window.getCurrentWindow();
    if (!w || !w.onCloseRequested) return;
    w.onCloseRequested(async e => { if (!(await puedeCerrar())) e.preventDefault(); });
  };

  // Los enlaces externos (pie de página) se abren en el navegador; dentro de la app reemplazarían el editor.
  raiz.document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (a && /^https?:\/\//i.test(a.getAttribute('href'))) { e.preventDefault(); api.abrirEnlace(a.href); }
  });
  raiz.document.documentElement.classList.add('app-escritorio');
}

raiz.LightingDiagramNativo = Object.freeze(api);
})(typeof window !== 'undefined' ? window : globalThis);
