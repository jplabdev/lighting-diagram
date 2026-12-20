// lighting-diagram — junta los latest.json de cada sistema (Windows y Linux) en uno solo.
// El actualizador de Tauri revisa el archivo completo, así que tiene que haber uno con todas las plataformas.
// Uso: node herramientas/juntar-latest.mjs SALIDA.json ENTRADA1.json [ENTRADA2.json …]
// No publica nada: el archivo que sale se sube a mano al release cuando JP dé el OK.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Junta varios latest.json de la misma versión. Falla si las versiones no coinciden o una plataforma se repite distinta. */
export function juntar(lista) {
  if (!lista.length) throw new Error('No hay archivos que juntar.');
  const version = lista[0].version, platforms = {};
  for (const l of lista) {
    if (l.version !== version) throw new Error(`Versiones distintas: ${version} y ${l.version}.`);
    for (const [k, v] of Object.entries(l.platforms || {})) {
      if (!v || typeof v.url !== 'string' || typeof v.signature !== 'string') throw new Error(`Plataforma ${k} sin url o firma.`);
      if (platforms[k] && (platforms[k].url !== v.url || platforms[k].signature !== v.signature)) throw new Error(`La plataforma ${k} viene dos veces con datos distintos.`);
      platforms[k] = { signature: v.signature, url: v.url };
    }
  }
  const fechas = lista.map(l => l.pub_date).filter(Boolean).sort();
  return { version, notes: lista[0].notes, pub_date: fechas[fechas.length - 1], platforms };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [salida, ...entradas] = process.argv.slice(2);
  if (!salida || !entradas.length) { console.error('Uso: node herramientas/juntar-latest.mjs SALIDA.json ENTRADA1.json [ENTRADA2.json …]'); process.exit(2); }
  const r = juntar(entradas.map(f => JSON.parse(readFileSync(f, 'utf8'))));
  writeFileSync(salida, JSON.stringify(r, null, 2) + '\n');
  console.log('Listo:', salida, 'versión', r.version, '→', Object.keys(r.platforms).join(', '));
}
