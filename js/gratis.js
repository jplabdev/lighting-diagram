/*!
 * lighting-diagram — lo que trae la versión gratis (la del código público). GPL-3.0.
 * Lighting Diagram Pro (equipo de marca completo, ficha sin marca, esquema desde una foto, planta en 4K e historial
 * completo) es la app de escritorio con licencia y no está en este código. Aquí solo se dice qué queda limitado,
 * con la misma forma que usa js/editor.js (LightingDiagramProConfig y LightingDiagramPro.crear).
 */
(function (raiz) {
'use strict';
raiz.LightingDiagramProConfig = Object.freeze({
  compra: '',
  // Equipo de marca que trae esta versión (ids de equipo/flashes.js y equipo/estrobos.js).
  gratis: Object.freeze([
    'godox-tt350', 'godox-tt600', 'godox-tt685-ii', 'godox-v860-iii', 'godox-v1', 'yongnuo-yn560-iv', 'neewer-z760',
    'godox-ad200pro-ii', 'godox-ad300pro', 'godox-ad400pro', 'godox-ad600pro-ii', 'godox-sk400-ii',
  ]),
  funciones: Object.freeze({ equipoMarca: true, fichaSinMarca: true, referencia: true, exportarGrande: true, historial: true }),
  versionesGratis: 5,
  ladoGratis: 1920,
  ladoPro: 3840,
});
/** Versión gratis: no hay licencia; lo de Pro siempre queda limitado. */
function crear(cfg, marcas) {
  const fn = f => !!(cfg && cfg.funciones && cfg.funciones[f]);
  const api = {
    configurada: true,
    tiene: () => false,
    bloquea: fn,
    esEquipoPro(id) {
      if (!fn('equipoMarca')) return false;
      const m = marcas && marcas(id);
      if (!m || !/^(flash|strobe)$/.test(m.tipo) || !m.marca || m.marca === 'Genérico') return false;
      return !(cfg.gratis || []).includes(id);
    },
    puedeEquipo: id => !api.esEquipoPro(id),
    estado: Object.freeze({ configurada: true, pro: false, llave: null, dias: null, quedan: null, equipo: '' }),
    poner() { }, alCambiar() { },
    maxVersiones: max => (fn('historial') ? Math.min(max, cfg.versionesGratis || 5) : max),
    exportar: () => (fn('exportarGrande') ? { lado: cfg.ladoGratis || 1920, marca: true } : { lado: cfg.ladoPro || 3840, marca: false }),
  };
  return api;
}
raiz.LightingDiagramPro = Object.freeze({ crear, gratis: true });
})(typeof window !== 'undefined' ? window : globalThis);
