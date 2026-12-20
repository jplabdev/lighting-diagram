/*! lighting-diagram — versión del programa y búsqueda de actualizaciones. GPL-3.0.
 * La versión debe coincidir con app/src-tauri/tauri.conf.json y Cargo.toml (lo revisa una prueba).
 * Buscar actualizaciones es lo ÚNICO que usa internet, y solo cuando lo pides (o si activas «revisar al
 * iniciar»): pregunta a GitHub cuál es la última versión publicada en el repositorio público. No envía datos tuyos.
 * Checking for updates is the ONLY network use, and only when you ask: it asks GitHub for the latest public release. */
(function (raiz) {
'use strict';
const VERSION = '1.0.0-1';
const REPO = 'jplabdev/lighting-diagram';
/** Dirección pública donde se abren los enlaces «solo ver» (Compartir). Vacía hasta publicar la 1.0 con el OK de JP. */
const VISOR = '';

/** Compara «1.2.3» con «v1.10.0-prueba»: −1, 0 o 1 (ignora la «v»). Una versión previa (1.0.0-1, -rc2, -beta) va antes
 *  de la final (1.0.0); «-prueba» es la misma versión publicada para probar y cuenta igual. */
function comparar(a, b) {
  const partes = v => { const [num, pre = ''] = String(v).replace(/^v/i, '').split(/-(.*)/s); return { n: num.split('.').map(x => parseInt(x, 10) || 0), pre: /^prueba$/i.test(pre) ? '' : pre }; };
  const x = partes(a), y = partes(b);
  for (let i = 0; i < 3; i++) { if ((x.n[i] || 0) !== (y.n[i] || 0)) return (x.n[i] || 0) > (y.n[i] || 0) ? 1 : -1; }
  if (x.pre === y.pre) return 0;
  if (!x.pre || !y.pre) return x.pre ? -1 : 1; // la final gana a la previa
  const p = parseInt(x.pre.replace(/\D+/g, ''), 10) || 0, q = parseInt(y.pre.replace(/\D+/g, ''), 10) || 0;
  return p === q ? 0 : p > q ? 1 : -1;
}

/**
 * Pregunta a GitHub por la última versión publicada. Devuelve
 *   { estado: 'nueva' | 'al-dia' | 'sin-publicar' | 'error', actual, ultima, notas, pagina, instalador, detalle }
 * «instalador» es el .exe de Windows si existe en ese release.
 */
async function buscar(fetchFn) {
  const f = fetchFn || (raiz.fetch && raiz.fetch.bind(raiz));
  const base = { actual: VERSION, pagina: `https://github.com/${REPO}/releases` };
  if (!f) return Object.assign(base, { estado: 'error', detalle: 'sin conexión' });
  try {
    const r = await f(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (r.status === 404) return Object.assign(base, { estado: 'sin-publicar' });
    if (!r.ok) return Object.assign(base, { estado: 'error', detalle: 'GitHub respondió ' + r.status });
    const d = await r.json(), ultima = String(d.tag_name || '').replace(/^v/i, '');
    const exe = (d.assets || []).find(a => /x64-setup\.exe$/i.test(a.name || ''));
    return Object.assign(base, { estado: comparar(ultima, VERSION) > 0 ? 'nueva' : 'al-dia', ultima, notas: String(d.body || '').slice(0, 1200),
      pagina: d.html_url || base.pagina, instalador: exe ? exe.browser_download_url : null });
  } catch (e) { return Object.assign(base, { estado: 'error', detalle: 'no se pudo conectar' }); }
}

raiz.LightingDiagramVersion = Object.freeze({ VERSION, REPO, VISOR, comparar, buscar });
})(typeof window !== 'undefined' ? window : globalThis);
