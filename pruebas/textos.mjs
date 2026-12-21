// Saca los textos de la interfaz de los archivos (sin dependencias): cadenas y plantillas de JS, y el texto de index.html.
// Lo usan pruebas/idioma.test.mjs y quien quiera listar lo que falta traducir:  node pruebas/textos.mjs
// Extracts UI texts from the sources (no dependencies). Used by pruebas/idioma.test.mjs.
import { readFileSync } from 'node:fs';

const PREVIO_REGEX = /^(?:[(,=:[!&|?{};+\-*%<>~^]|=>|return|typeof|case|in|of|delete|void|throw|new|do|else|yield|await)$/;
/** Cadenas de un archivo JS: [{ texto, linea }]. Las plantillas `a ${x} b` salen como «a {} b». */
export function cadenasJS(src) {
  const out = []; let i = 0, linea = 1, prev = '';
  const pila = []; // plantillas abiertas: { partes, llaves }
  const sig = () => { const c = src[i++]; if (c === '\n') linea++; return c; };
  const escape = () => {
    const c = sig();
    if (c === 'n') return '\n'; if (c === 't') return '\t'; if (c === 'r') return '\r'; if (c === '\n') return '';
    if (c === 'u') { if (src[i] === '{') { const f = src.indexOf('}', i); const v = String.fromCodePoint(parseInt(src.slice(i + 1, f), 16)); i = f + 1; return v; } const v = String.fromCharCode(parseInt(src.slice(i, i + 4), 16)); i += 4; return v; }
    if (c === 'x') { const v = String.fromCharCode(parseInt(src.slice(i, i + 2), 16)); i += 2; return v; }
    return c;
  };
  const plantilla = (partes, l0) => { // sigue leyendo una plantilla hasta ` o ${
    let s = '';
    while (i < src.length) {
      const c = sig();
      if (c === '\\') { s += escape(); continue; }
      if (c === '`') { partes.push(s); out.push({ texto: partes.join('{}'), linea: l0 }); prev = 'cadena'; return; }
      if (c === '$' && src[i] === '{') { i++; partes.push(s); pila.push({ partes, llaves: 0, l0 }); prev = '{'; return; }
      s += c;
    }
  };
  while (i < src.length) {
    const c = src[i];
    if (c === '\n' || c === ' ' || c === '\t' || c === '\r') { sig(); continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const f = src.indexOf('*/', i + 2); for (; i < f + 2; ) sig(); continue; }
    if (c === '"' || c === "'") {
      const l0 = linea; sig(); let s = '';
      while (i < src.length && src[i] !== c) { if (src[i] === '\\') { sig(); s += escape(); } else s += sig(); }
      sig(); out.push({ texto: s, linea: l0 }); prev = 'cadena'; continue;
    }
    if (c === '`') { sig(); plantilla([], linea); continue; }
    if (c === '/' && PREVIO_REGEX.test(prev || '(')) { // expresión regular
      sig(); let clase = false;
      while (i < src.length) { const d = sig(); if (d === '\\') { sig(); continue; } if (d === '[') clase = true; else if (d === ']') clase = false; else if (d === '/' && !clase) break; }
      while (/[a-z]/i.test(src[i] || '')) i++;
      prev = 'regex'; continue;
    }
    if (c === '{') { if (pila.length) pila[pila.length - 1].llaves++; sig(); prev = '{'; continue; }
    if (c === '}') {
      if (pila.length && pila[pila.length - 1].llaves === 0) { sig(); const p = pila.pop(); plantilla(p.partes, p.l0); continue; }
      if (pila.length) pila[pila.length - 1].llaves--; sig(); prev = '}'; continue;
    }
    if (/[A-Za-z_$\d]/.test(c) || c > '\u007f') { let w = ''; while (i < src.length && (/[A-Za-z_$\d.]/.test(src[i]) || src[i] > '\u007f')) w += sig(); prev = /^\d/.test(w) ? 'num' : w; continue; }
    if (c === '=' && src[i + 1] === '>') { i += 2; prev = '=>'; continue; }
    sig(); prev = c;
  }
  return out;
}

const ent = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, '\u00a0');
/** Partes visibles de un texto que puede traer HTML: texto entre etiquetas y title/aria-label/alt/placeholder. */
export function partesHTML(s) {
  const out = [];
  if (/<[a-zA-Z\/!]/.test(s)) {
    for (const m of s.matchAll(/\b(?:title|aria-label|alt|placeholder)="([^"]*)"/g)) out.push(ent(m[1]));
    s.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').split(/<[^>]*>/).forEach(p => out.push(ent(p)));
  } else out.push(s);
  return out.map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

const LISTA = 'de|del|la|las|el|los|con|sin|para|una|uno|por|que|más|esta|este|esto|luz|luces|esquema|esquemas|cámara|cámaras|guardar|abrir|elige|agrega|quitar|toca|arrastra|pulsa|ver|todo|todas|todos|aquí|también|sobre|hacia|desde|hasta|entre|mesa|fondo|sala|pie|piso|techo|pared|nuevo|nueva|otra|otro|cerrar|borrar|cambia|planta|equipo|lente|lentes|potencia|altura|giro|relleno|principal|contra|persona|personas|modelo|ninguno|nada|sí|y|o|a|en|al|es|se|no|hay|lo|le|su|sus'.split('|');
const PALABRAS = new RegExp('(?<![\\p{L}\\d-])(' + LISTA.flatMap(w => [w, w[0].toUpperCase() + w.slice(1)]).join('|') + ')(?![\\p{L}\\d-])', 'u');
/** ¿Es texto para personas y en español? (no código, rutas, selectores, colores, formatos ni nombres de marca). */
export function pareceTextoEspanol(s) {
  const sin = s.replace(/\{\}/g, ' ').trim();
  if (!/\p{L}{2}/u.test(sin)) return false;
  if (/^(https?:|data:|#|\.|url\(|rgba?\(|M[\d-]|[a-z-]+:[^ ]|[\w-]+\.(js|css|html|json|png|svg|md|ldiagram|txt|pdf)\b)/.test(sin)) return false;
  if (/[áéíóúñ¿¡«»]/i.test(sin)) return true;
  // Una sola palabra: en mayúscula inicial es un texto (Guardar, Ventana); en minúsculas suele ser una clave del código.
  if (!/\s/.test(sin)) return /^[A-ZÑ][a-zñ]{2,}[.…]?$/.test(sin) || PALABRAS.test(sin) && /^[A-Z]/.test(sin);
  return PALABRAS.test(sin);
}

// Uso directo: lista los textos en español de los archivos dados (o de todos).
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const f of process.argv.slice(2)) {
    const src = readFileSync(f, 'utf8');
    const t = f.endsWith('.html') ? partesHTML(src.replace(/<script[\s\S]*?<\/script>/g, '')).map(texto => ({ texto, linea: 0 })) : cadenasJS(src);
    for (const { texto, linea } of t) for (const p of partesHTML(texto)) if (pareceTextoEspanol(p)) console.log(`${f}:${linea}  ${p}`);
  }
}
