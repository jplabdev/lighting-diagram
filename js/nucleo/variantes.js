/*!
 * lighting-diagram — núcleo: variantes de la luz dentro de un mismo esquema (A, B, C…) para compararlas.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Lo «común» (persona, cámara, fondo, muebles…) es uno solo; cada variante guarda sus luces, reflectores y difusores, y su ISO y
 * obturador. Cambiar de variante guarda las luces de la actual y pone las de la otra junto a lo común.
 * Common items are shared; each variant keeps its own lights, reflectors/diffusers and ISO/shutter.
 *
 * doc.variantes = [{ nombre, luces: [elementos], ajustes }], doc.varActual = índice de la que está en pantalla.
 */
(function (raiz) {
'use strict';
const MAX = 6, MAX_ITEMS = 150;
const NOMBRES = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Separa los elementos en comunes y de luz según «esDeLuz(elemento)». */
function separar(items, esDeLuz) {
  const comunes = [], luces = [];
  for (const it of items) (esDeLuz(it) ? luces : comunes).push(it);
  return { comunes, luces };
}

/**
 * Junta lo común con las luces de una variante. Las luces reciben ids nuevos (después del mayor de lo común) para que no
 * choquen; su «padre» (el mueble donde están) se queda solo si sigue existiendo entre lo común.
 */
function combinar(comunes, luces) {
  const ids = new Set(comunes.map(i => i.id));
  let n = comunes.reduce((m, i) => Math.max(m, +i.id || 0), 0);
  const nuevas = luces.map(l => Object.assign({}, l, { id: ++n, padre: l.padre != null && ids.has(l.padre) ? l.padre : null }));
  return comunes.map(i => Object.assign({}, i)).concat(nuevas);
}

/** Lista válida de variantes (lo dañado se descarta; los elementos se validan al ponerlos, como cualquier esquema). */
function limpiar(v, actual) {
  if (!Array.isArray(v)) return { variantes: [], actual: 0 };
  const out = v.filter(x => x && typeof x === 'object' && !Array.isArray(x)).slice(0, MAX).map((x, i) => ({
    nombre: typeof x.nombre === 'string' && x.nombre.trim() ? x.nombre.trim().slice(0, 30) : NOMBRES[i],
    luces: (Array.isArray(x.luces) ? x.luces : []).filter(l => l && typeof l === 'object' && !Array.isArray(l)).slice(0, MAX_ITEMS),
    ajustes: x.ajustes && typeof x.ajustes === 'object' ? { iso: +x.ajustes.iso || 100, obturador: +x.ajustes.obturador || 125 } : { iso: 100, obturador: 125 }
  }));
  const a = Number.isInteger(actual) && actual >= 0 && actual < out.length ? actual : 0;
  return { variantes: out, actual: a };
}

/** Nombre libre para una variante nueva: la siguiente letra que no se use. */
function nombreNuevo(variantes) {
  const usados = new Set(variantes.map(v => v.nombre));
  return NOMBRES.find(n => !usados.has(n)) || 'Variante ' + (variantes.length + 1);
}

raiz.LightingDiagramVariantes = Object.freeze({ MAX, separar, combinar, limpiar, nombreNuevo });
})(typeof window !== 'undefined' ? window : globalThis);
