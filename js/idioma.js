/*!
 * lighting-diagram — idioma de la interfaz (español e inglés) / interface language (Spanish and English). GPL-3.0.
 *
 * El español es el texto de origen: está escrito tal cual en index.html y en el código. Cada idioma más es un
 * archivo en js/idiomas/ (en.js) con pares «texto en español» → «traducción». Spanish is the source text; each
 * other language is a file in js/idiomas/ that maps the Spanish text to its translation.
 *
 * Claves con huecos: «Rebote en {}» → «Bounce off {}». Lo que va en cada {} se traduce también (si tiene traducción).
 * En la traducción, {} toma los huecos en orden y {0}, {1}… los elige por número (para cambiar el orden).
 * Keys with gaps: {} takes the gaps in order; {0}, {1}… pick them by number.
 *
 * Cómo se aplica / how it is applied:
 *  - LightingDiagramIdioma.t(texto) traduce un texto (en el código se usa como _t) (lo usa el código para avisos, lienzos y diálogos del sistema).
 *  - Con un idioma distinto del español, todo el texto que aparece en la página (y title, placeholder, aria-label y alt)
 *    se traduce solo al aparecer, con un MutationObserver. Un elemento con data-sin-traducir (y lo de adentro) se deja igual.
 *  - El idioma se guarda en localStorage («lighting-diagram:idioma»). Si no hay, se usa el del sistema:
 *    español si empieza con «es», inglés si no.
 * Sin dependencias ni internet. Se carga antes que todo lo demás (después de js/idiomas/*.js).
 */
(function (raiz) {
'use strict';
const CLAVE = 'lighting-diagram:idioma';
const NOMBRES = { es: 'Español', en: 'English' };
const dic = {};              // idioma -> { exactos: Map, patrones: [] }

function preparar(lang) {
  return dic[lang] || (dic[lang] = { exactos: new Map(), patrones: [] });
}
const norm = s => s.replace(/\s+/g, ' ').trim();
const escapar = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** agregar('en', { 'Archivo': 'File', 'Rebote en {}': 'Bounce off {}' }) */
function agregar(lang, pares) {
  const d = preparar(lang);
  for (const [es, tr] of Object.entries(pares)) {
    const k = norm(es);
    if (!k.includes('{}')) { d.exactos.set(k, tr); continue; }
    const trozos = k.split('{}');
    const literal = trozos.join('');
    // Un patrón tiene que tener texto propio; «{} · {}» no sirve como clave.
    if (!/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(literal)) continue;
    const re = new RegExp('^' + trozos.map(escapar).join('(.+?)') + '$', 's');
    // Los patrones con más texto fijo se prueban primero (son más específicos).
    d.patrones.push({ re, tr, peso: literal.length, huecos: trozos.length - 1, primero: trozos.reduce((a, b) => (b.length > a.length ? b : a), '') });
  }
  d.patrones.sort((a, b) => b.peso - a.peso);
  d.cache = new Map();
}

function rellenar(tr, vals) {
  let i = 0;
  return tr.replace(/\{(\d*)\}/g, (_, n) => { const v = vals[n === '' ? i++ : +n]; return v === undefined ? '' : v; });
}

let actual = 'es';
function detectar() {
  try { const g = raiz.localStorage && raiz.localStorage.getItem(CLAVE); if (g && NOMBRES[g]) return g; } catch (_) { }
  const nav = raiz.navigator || {};
  const pref = (nav.languages && nav.languages[0]) || nav.language || 'es';
  return /^es\b/i.test(pref) ? 'es' : 'en';
}

/** Traduce un texto completo (con sus espacios de los lados) al idioma actual. Si no hay traducción, lo deja igual. */
function t(texto, ...vals) {
  if (texto == null) return texto;
  let s = String(texto);
  if (vals.length) s = rellenar(s, vals.map(String));
  if (actual === 'es') return s;
  // En inglés el decimal es con punto: «1,50 m» → «1.50 m», «f/5,6» → «f/5.6» (el programa no usa comas de miles).
  return traducirEn(actual, s, 0).replace(/(\d),(\d)/g, '$1.$2');
}

function traducirEn(lang, s, prof) {
  const d = dic[lang]; if (!d) return s;
  // Texto de varios renglones (informes, listas): renglón por renglón.
  if (s.indexOf('\n') >= 0 && /\S[^\S\n]*\n[^\S\n]*\S/.test(s)) return s.split('\n').map(r => traducirEn(lang, r, prof)).join('\n');
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  const cuerpo = m[2]; if (!cuerpo) return s;
  const k = cuerpo.indexOf('\n') >= 0 || cuerpo.indexOf('  ') >= 0 ? norm(cuerpo) : cuerpo;
  const ex = d.exactos.get(k);
  if (ex !== undefined) return m[1] + ex + m[3];
  if (prof > 3 || !/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(k)) return s;
  const c = d.cache.get(k);
  if (c !== undefined) return m[1] + c + m[3];
  let res = null;
  for (const p of d.patrones) {
    if (p.primero && k.indexOf(p.primero) < 0) continue;
    const r = p.re.exec(k); if (!r) continue;
    // Un hueco no se traga otra frase: «Al modelo: {}.» no debe tomar «2 m. Exposición…» completo.
    if (r.slice(1).some(v => FRASE.test(v))) continue;
    res = rellenar(p.tr, r.slice(1).map(v => numero(traducirEn(lang, v, prof + 1))));
    break;
  }
  // Textos armados con varias frases o con partes «a · b»: se traduce cada parte por separado.
  if (res === null) res = porPartes(lang, k, /(?<=[.!?»)])\s+(?=[¿¡«(]?[A-ZÁÉÍÓÚÑ])/, ' ', prof);
  if (res === null) res = porPartes(lang, k, / · /, ' · ', prof);
  if (res === null) res = porPartes(lang, k, / — /, ' — ', prof);
  if (res === null) res = porPartes(lang, k, /, (?=\d)/, ', ', prof);
  if (d.cache.size > 4000) d.cache.clear();
  d.cache.set(k, res === null ? k : res);
  return m[1] + (res === null ? k : res) + m[3];
}

const FRASE = /[.:!?»)]\s+[¿¡«(]?[A-ZÁÉÍÓÚÑ]/;
function porPartes(lang, k, sep, junta, prof) {
  const partes = k.split(sep); if (partes.length < 2) return null;
  let cambio = false;
  const tr = partes.map(x => { const y = traducirEn(lang, x, prof + 1); if (y !== x) cambio = true; return y; });
  return cambio ? tr.join(junta) : null;
}
// En inglés el decimal es con punto: «2,5 m» → «2.5 m» (solo en lo que llena un hueco y parece número con unidad).
function numero(v) {
  return actual !== 'es' && /\d,\d/.test(v) && /^[^A-Za-zÁÉÍÓÚáéíóúñ]*[A-Za-zµ°%]{0,4}[^A-Za-zÁÉÍÓÚáéíóúñ]*$/.test(v) ? v.replace(/(\d),(\d)/g, '$1.$2') : v;
}

/** ¿Tiene traducción este texto? (exacta o por patrón). Lo usan las pruebas. */
function tiene(lang, texto) {
  const d = dic[lang]; if (!d) return false;
  const k = norm(String(texto));
  if (d.exactos.has(k)) return true;
  return d.patrones.some(p => p.re.test(k));
}

// ---------- Página: traducir lo que aparece ----------
const ATRIBUTOS = ['title', 'placeholder', 'aria-label', 'alt', 'aria-description'];
const SALTAR = /^(SCRIPT|STYLE|TEXTAREA|CODE)$/;
const saltar = el => !el || el.closest && el.closest('[data-sin-traducir]');

function traducirNodo(n) {
  if (!n) return;
  if (n.nodeType === 3) {
    const p = n.parentNode;
    if (!p || SALTAR.test(p.nodeName) || saltar(p)) return;
    const v = n.nodeValue, nv = t(v);
    if (nv !== v) n.nodeValue = nv;
    return;
  }
  if (n.nodeType !== 1 && n.nodeType !== 9 && n.nodeType !== 11) return;
  if (n.nodeType === 1) {
    if (SALTAR.test(n.nodeName) || n.hasAttribute('data-sin-traducir')) return;
    for (const a of ATRIBUTOS) {
      const v = n.getAttribute(a); if (!v) continue;
      const nv = t(v); if (nv !== v) n.setAttribute(a, nv);
    }
    if (n.nodeName === 'INPUT' && (n.type === 'button' || n.type === 'submit') && n.value) { const nv = t(n.value); if (nv !== n.value) n.value = nv; }
  }
  const doc = n.ownerDocument || n;
  const w = doc.createTreeWalker(n, 5 /* elementos y texto */, {
    acceptNode: x => (x.nodeType === 1 && (x.hasAttribute('data-sin-traducir') || SALTAR.test(x.nodeName)) ? 2 : 1),
  });
  let x = w.nextNode();
  while (x) { traducirNodo1(x); x = w.nextNode(); }
}
function traducirNodo1(x) {
  if (x.nodeType === 3) {
    if (!x.parentNode || x.parentNode.nodeName === 'CODE') return;
    const v = x.nodeValue, nv = t(v); if (nv !== v) x.nodeValue = nv; return;
  }
  for (const a of ATRIBUTOS) {
    const v = x.getAttribute(a); if (!v) continue;
    const nv = t(v); if (nv !== v) x.setAttribute(a, nv);
  }
}

let observador = null;
function vigilar(doc) {
  if (actual === 'es' || !doc || !raiz.MutationObserver) return;
  const raizDoc = doc.documentElement; if (!raizDoc) return;
  traducirNodo(raizDoc);
  if (observador) return;
  observador = new raiz.MutationObserver(cambios => {
    for (const c of cambios) {
      if (c.type === 'characterData') { if (!saltar(c.target.parentNode)) traducirNodo(c.target); }
      else if (c.type === 'attributes') { const el = c.target; if (saltar(el)) continue; const v = el.getAttribute(c.attributeName); if (v) { const nv = t(v); if (nv !== v) el.setAttribute(c.attributeName, nv); } }
      else for (const a of c.addedNodes) { if (a.nodeType === 3 ? !saltar(a.parentNode) : !saltar(a)) traducirNodo(a); }
    }
  });
  observador.observe(raizDoc, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
}

function poner(lang, recargar) {
  if (!NOMBRES[lang]) return false;
  try { raiz.localStorage.setItem(CLAVE, lang); } catch (_) { }
  if (recargar && lang !== actual && raiz.location) { raiz.location.reload(); return true; }
  return true;
}

actual = detectar();
const api = raiz.LightingDiagramIdioma = {
  get actual() { return actual; },
  /** Formato de fechas y horas del idioma actual. */
  get locale() { return actual === 'en' ? 'en-US' : 'es-MX'; },
  nombres: NOMBRES,
  idiomas: () => Object.keys(NOMBRES),
  agregar, t, tiene, poner,
  /** Traduce un nodo y lo que tiene dentro (para HTML armado fuera de la página, como la otra pantalla). */
  traducir: traducirNodo,
  vigilar,
  /** Para las pruebas: cambia el idioma sin guardar ni recargar. */
  _usar(lang) { actual = NOMBRES[lang] ? lang : 'es'; },
};

if (raiz.document) {
  raiz.document.documentElement && raiz.document.documentElement.setAttribute('lang', actual);
  // Se vigila desde ya (lo que el navegador va armando se traduce al aparecer) y se repasa todo al terminar de cargar.
  // Las traducciones (js/idiomas/*.js) se cargan justo después de este archivo, antes de que haya texto en la página.
  vigilar(raiz.document);
  raiz.document.addEventListener('DOMContentLoaded', () => { if (actual !== 'es') traducirNodo(raiz.document.documentElement); }, { once: true });
}
})(typeof window !== 'undefined' ? window : globalThis);
