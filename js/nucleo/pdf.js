/*!
 * lighting-diagram — núcleo: PDF de una página con una imagen JPEG (para la ficha del set). Sin dependencias.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * El PDF lleva la imagen tal cual (filtro DCTDecode, el mismo JPEG), ocupando toda la hoja. Se escribe a mano: cabecera,
 * cinco objetos (catálogo, páginas, página, imagen, contenido), tabla xref con las posiciones exactas y trailer.
 * One-page PDF holding a JPEG (DCTDecode) that fills the page. Hand-written: header, five objects, exact xref, trailer.
 */
(function (raiz) {
'use strict';

/** Tamaños de hoja en puntos (1/72 pulgada). / Page sizes in points. */
const HOJAS = Object.freeze({ A4: [595.28, 841.89], CARTA: [612, 792] });

/** Lee ancho y alto del JPEG (marcador SOF). Devuelve null si no es un JPEG. / Reads width and height from the SOF marker. */
function medidasJpeg(b) {
  if (!b || b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xFF) { i++; continue; }
    const m = b[i + 1];
    if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
    const largo = (b[i + 2] << 8) | b[i + 3];
    // SOF0–SOF15 menos DHT (C4), JPG (C8) y DAC (CC).
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
      return { alto: (b[i + 5] << 8) | b[i + 6], ancho: (b[i + 7] << 8) | b[i + 8], componentes: b[i + 9] };
    }
    i += 2 + largo;
  }
  return null;
}

const ascii = s => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 0xFF; return a; };
const num = v => (Math.round(v * 100) / 100).toString();
/** Texto para el diccionario Info: solo ASCII imprimible, con ( ) y \ escapados. */
const textoPdf = s => '(' + String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, '').replace(/([\\()])/g, '\\$1').slice(0, 120) + ')';

/**
 * PDF de una página con el JPEG ocupando la hoja (se ajusta sin deformar y se centra).
 * jpeg: Uint8Array. opciones: { hoja: 'A4' | 'CARTA', titulo }. Devuelve Uint8Array.
 */
function pdfDeJpeg(jpeg, opciones = {}) {
  const md = medidasJpeg(jpeg);
  if (!md || !md.ancho || !md.alto) throw new Error('no es un JPEG');
  const [W, H] = HOJAS[opciones.hoja] || HOJAS.A4;
  const k = Math.min(W / md.ancho, H / md.alto), w = md.ancho * k, h = md.alto * k, x = (W - w) / 2, y = (H - h) / 2;
  const color = md.componentes === 1 ? '/DeviceGray' : md.componentes === 4 ? '/DeviceCMYK' : '/DeviceRGB';
  const contenido = `q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(y)} cm /Im0 Do Q\n`;
  const partes = [], pos = [];
  let largo = 0;
  const poner = p => { const a = typeof p === 'string' ? ascii(p) : p; partes.push(a); largo += a.length; };
  poner('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const obj = (n, cuerpo) => { pos[n] = largo; poner(`${n} 0 obj\n${cuerpo}\nendobj\n`); };
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(W)} ${num(H)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  pos[4] = largo;
  poner(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${md.ancho} /Height ${md.alto} /ColorSpace ${color} /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  poner(jpeg); poner('\nendstream\nendobj\n');
  obj(5, `<< /Length ${contenido.length} >>\nstream\n${contenido}endstream`);
  obj(6, `<< /Title ${textoPdf(opciones.titulo || 'Ficha del set')} /Producer (lighting-diagram) >>`);
  const xref = largo;
  let tabla = 'xref\n0 7\n0000000000 65535 f \n';
  for (let n = 1; n <= 6; n++) tabla += String(pos[n]).padStart(10, '0') + ' 00000 n \n';
  poner(tabla + `trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(largo); let o = 0;
  for (const p of partes) { out.set(p, o); o += p.length; }
  return out;
}

raiz.LightingDiagramPdf = Object.freeze({ HOJAS, medidasJpeg, pdfDeJpeg });
})(typeof window !== 'undefined' ? window : globalThis);
