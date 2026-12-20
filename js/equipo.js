/*!
 * lighting-diagram — catálogo de equipo: registro / gear catalog: registry.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Los datos viven en equipo/*.js, un archivo por categoría (cámaras, lentes, flashes, estrobos, LED,
 * modificadores). Cada archivo llama a LightingDiagramEquipo.agregar(categoría, campos, filas).
 * Para sumar equipo: agrega filas al archivo de su categoría (o un archivo nuevo y su <script> en index.html).
 * The data lives in equipo/*.js, one file per category; each calls LightingDiagramEquipo.agregar().
 *
 * Valores de referencia (aproximados): revisa la ficha del fabricante si necesitas el dato exacto.
 * Para tu propio equipo usa objetos-custom.js. / Reference values (approximate). For your own gear use objetos-custom.js.
 *
 * Campos / fields:
 *   camaras:       id, marca, nombre, montura, sensor (ancho en mm), lente (id del lente de serie)
 *   lentes:        id, marca, nombre, corto (texto de la etiqueta), montura, min, max, def (focal en mm)
 *   luces:         id, marca, nombre, tipo (flash | strobe | cob | tube | panel), potencia, unidad (Ws | W), montura
 *   modificadores: id, marca, nombre, tipo, ancho, alto, prof (cm), haz (grados), montura
 *     tipo: softbox | octa | strip | parabolico | dish | paraguas | linterna | snoot | grid | reflector | fresnel | proyector
 *     montura: bowens | profoto | elinchrom | broncolor | zapata (flash de cámara) | null (universal o no se sabe)
 *     perdida (opcional): pasos de luz que pierde respecto al reflector estándar, si se conoce del modelo; si no, el de su tipo
 *   fichas (equipo/fichas.js): por id de luz, número guía, Ws, rango, recarga, color y la fuente de cada dato
 */
(function (raiz) {
'use strict';
const eq = raiz.LightingDiagramEquipo = raiz.LightingDiagramEquipo || {};
for (const k of ['camaras', 'lentes', 'luces', 'modificadores']) if (!Array.isArray(eq[k])) eq[k] = [];
/** agregar('lentes', ['id','marca',…], [[…], […]]) — filas compactas → objetos. */
eq.agregar = function (categoria, campos, filas) {
  const lista = eq[categoria] || (eq[categoria] = []);
  for (const f of filas) { const o = {}; campos.forEach((c, i) => { if (f[i] !== undefined && f[i] !== null) o[c] = f[i]; }); lista.push(o); }
};
// Modelo que se usa al agregar cada tipo de luz y la cámara de serie. / Default model per light type and default camera.
eq.porTipo = { flash: 'godox-tt600', strobe: 'godox-ad200pro-ii', cob: 'amaran-100d', tube: 'ulanzi-vl119', panel: 'aputure-mc' };
eq.camaraDef = 'sony-a6100';
})(typeof window !== 'undefined' ? window : globalThis);
