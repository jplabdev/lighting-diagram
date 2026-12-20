/*!
 * lighting-diagram — núcleo: esquema dentro de un enlace para verlo sin poder cambiarlo («#ver=…»).
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * El esquema viaja en el propio enlace, después del «#»: el navegador no lo manda a ningún servidor, así que no se sube
 * a ningún lado. Se comprime (deflate) y se escribe en base64 para URL. Al abrirlo se descomprime con un tope de tamaño
 * (un enlace no puede inflarse a cientos de MB) y el editor lo valida como cualquier archivo (cleanDoc).
 * The diagram travels inside the link after «#»: browsers don't send it to any server. Deflate + base64url, with a size cap.
 *
 * Paquete: «d» + base64url(deflate-raw(JSON)) o, si el navegador no comprime, «j» + base64url(JSON en UTF-8).
 */
(function (raiz) {
'use strict';

const MAX_JSON = 512 * 1024;   // lo mismo que un archivo de esquema
const MAX_PAQUETE = 64 * 1024; // un enlace más largo ya no es práctico
const CLAVE = 'ver=';

function aBase64url(bytes) {
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return raiz.btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function deBase64url(t) {
  if (!/^[A-Za-z0-9_-]*$/.test(t)) throw new Error('enlace dañado');
  const b = raiz.atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4));
  const out = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

/** Quita lo que no hace falta para ver: números con 1 decimal como máximo, salvo los que con eso cambiarían (tercios de paso, escala). */
const FINOS = new Set(['pasos', 's', 'opacidad']);
function compactar(doc) {
  return JSON.stringify(doc, (k, v) => {
    if (typeof v !== 'number' || Number.isInteger(v)) return v;
    const m = FINOS.has(k) ? 1000 : 10; return Math.round(v * m) / m;
  });
}

async function leerTodo(stream, max) {
  const lector = stream.getReader(), partes = []; let n = 0;
  for (;;) {
    const { done, value } = await lector.read(); if (done) break;
    n += value.length; if (n > max) { try { await lector.cancel(); } catch (_) { } throw new Error('demasiado grande'); }
    partes.push(value);
  }
  const out = new Uint8Array(n); let o = 0; for (const p of partes) { out.set(p, o); o += p.length; }
  return out;
}
const flujo = bytes => new raiz.ReadableStream({ start(c) { c.enqueue(bytes); c.close(); } });

/** Esquema → paquete de texto para el enlace. */
async function empaquetar(doc) {
  const json = new TextEncoder().encode(compactar(doc));
  if (json.length > MAX_JSON) throw new Error('demasiado grande');
  if (typeof raiz.CompressionStream === 'function') {
    const z = await leerTodo(flujo(json).pipeThrough(new raiz.CompressionStream('deflate-raw')), MAX_JSON);
    return 'd' + aBase64url(z);
  }
  return 'j' + aBase64url(json);
}

/** Paquete → texto JSON (sin validar: eso lo hace el editor). Lanza error si está dañado o es demasiado grande. */
async function desempaquetar(p) {
  if (typeof p !== 'string' || p.length < 2 || p.length > MAX_PAQUETE) throw new Error('enlace dañado');
  const bytes = deBase64url(p.slice(1));
  let json;
  if (p[0] === 'd') {
    if (typeof raiz.DecompressionStream !== 'function') throw new Error('este navegador no puede abrir el enlace');
    json = await leerTodo(flujo(bytes).pipeThrough(new raiz.DecompressionStream('deflate-raw')), MAX_JSON);
  } else if (p[0] === 'j') json = bytes;
  else throw new Error('enlace dañado');
  return new TextDecoder('utf-8', { fatal: true }).decode(json);
}

/** El paquete que viene en el «#» de una dirección, o null. */
function deHash(hash) {
  const h = String(hash || '').replace(/^#/, '');
  if (!h.startsWith(CLAVE)) return null;
  try { return decodeURIComponent(h.slice(CLAVE.length)); } catch (_) { return null; } // enlace mal copiado: se ignora y la app arranca normal
}

/**
 * Dónde se puede abrir el enlace: la dirección pública de la app (cuando exista, en la 1.0) o, si la app ya está en un
 * servidor (http/https, como un servidor de tu red), esa misma página. Desde el disco o la app de escritorio no hay
 * dirección que sirva a otra persona: devuelve ''.
 */
function base(publica, loc) {
  if (typeof publica === 'string' && /^https:\/\/[^\s#]+$/.test(publica)) return publica;
  if (loc && /^https?:$/.test(loc.protocol) && !/^(tauri|ipc)\./.test(loc.hostname)) return loc.origin + loc.pathname;
  return '';
}
const enlace = (b, p) => b + '#' + CLAVE + p;

raiz.LightingDiagramCompartir = Object.freeze({ MAX_JSON, MAX_PAQUETE, compactar, empaquetar, desempaquetar, deHash, base, enlace, aBase64url, deBase64url });
})(typeof window !== 'undefined' ? window : globalThis);
