/*!
 * lighting-diagram — ficha del set: una hoja con planta, vista 3D, ajustes de cada luz, cámaras y equipo.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Dibuja en un contexto 2D de canvas (no toca la página): el editor arma los datos y las imágenes, llama a dibujar()
 * y guarda el resultado como PNG o, con js/nucleo/pdf.js, como PDF. Así también se prueba con un contexto simulado.
 * Draws on a 2D canvas context only. The editor gathers the data and images, then saves PNG or PDF.
 *
 * datos: { titulo, sub, lectura, luces: [{ n, nombre, mod, potencia, altura, distancia, lectura, color }],
 *          camaras: [texto], equipo: [[grupo, [[texto, cantidad], …]], …], tomas: [texto], pie }
 * imagenes: { planta, vista3d, resultado } (cualquier cosa que acepte drawImage, con width y height) o null.
 */
(function (raiz) {
'use strict';
const FUENTE = "-apple-system,'Segoe UI',Inter,Roboto,Arial,Helvetica,sans-serif";
const TINTA = '#1d2025', GRIS = '#5f6672', LINEA = '#d9dce1', ACENTO = '#f2a900', FONDO_T = '#f3f4f6';
/** Tamaño de la hoja en píxeles: A4 vertical a 150 ppp. / Page size: A4 portrait at 150 dpi. */
const ANCHO = 1240, ALTO = 1754;

/** Corta el texto para que quepa en «max» píxeles (con «…»). */
function cortar(ctx, t, max) {
  t = String(t == null ? '' : t);
  if (ctx.measureText(t).width <= max) return t;
  let a = 0, b = t.length;
  while (a < b) { const m = Math.ceil((a + b) / 2); if (ctx.measureText(t.slice(0, m) + '…').width <= max) a = m; else b = m - 1; }
  return t.slice(0, a) + '…';
}
/** Parte un texto en renglones de «max» píxeles. */
function renglones(ctx, t, max) {
  const out = []; let r = '';
  for (const p of String(t || '').split(/\s+/)) {
    const prueba = r ? r + ' ' + p : p;
    if (ctx.measureText(prueba).width > max && r) { out.push(r); r = p; } else r = prueba;
  }
  if (r) out.push(r);
  return out;
}
function letra(ctx, px, peso = 400) { ctx.font = `${peso} ${px}px ${FUENTE}`; }

/** Pone la imagen dentro de la caja sin deformarla, con marco y título. */
function caja(ctx, img, x, y, w, h, titulo) {
  ctx.fillStyle = FONDO_T; ctx.fillRect(x, y, w, h);
  if (img && img.width && img.height) {
    const k = Math.min((w - 16) / img.width, (h - 40) / img.height), iw = img.width * k, ih = img.height * k;
    ctx.drawImage(img, x + (w - iw) / 2, y + 32 + (h - 40 - ih) / 2, iw, ih);
  } else {
    letra(ctx, 18); ctx.fillStyle = GRIS; ctx.textAlign = 'center';
    ctx.fillText('Abre la vista 3D para incluirla', x + w / 2, y + h / 2); ctx.textAlign = 'left';
  }
  ctx.strokeStyle = LINEA; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  letra(ctx, 17, 600); ctx.fillStyle = GRIS; ctx.fillText(titulo.toUpperCase(), x + 12, y + 22);
}

/**
 * Dibuja la ficha completa. Devuelve { omitidas } con cuántas filas no cupieron (para avisar).
 */
function dibujar(ctx, datos, imagenes = {}) {
  const M = 64, W = ANCHO - 2 * M;
  let omitidas = 0;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  // Cabecera
  ctx.fillStyle = ACENTO; ctx.fillRect(M, M - 8, 56, 6);
  letra(ctx, 40, 700); ctx.fillStyle = TINTA; ctx.fillText(cortar(ctx, datos.titulo || 'Esquema de iluminación', W - 260), M, M + 38);
  // Versión gratis: el nombre de la app arriba y una marca abajo. Pro: solo «ficha del set».
  letra(ctx, 18); ctx.fillStyle = GRIS; ctx.textAlign = 'right'; ctx.fillText(imagenes.gratis ? 'lighting-diagram · ficha del set' : 'ficha del set', M + W, M + 30); ctx.textAlign = 'left';
  letra(ctx, 20); ctx.fillStyle = GRIS; ctx.fillText(cortar(ctx, datos.sub || '', W), M, M + 72);
  if (datos.lectura) { letra(ctx, 22, 600); ctx.fillStyle = TINTA; ctx.fillText(cortar(ctx, datos.lectura, W), M, M + 104); }
  let y = M + 128;
  // Planta y 3D
  // Con pocas luces y poco equipo las imágenes crecen; con muchas, dejan sitio a la tabla.
  const filas = (datos.luces || []).length + (datos.equipo || []).reduce((n, g) => n + 1 + g[1].length, 0) / 2;
  const hImg = filas <= 10 ? 600 : filas <= 16 ? 520 : 440;
  // A la derecha, la foto del resultado si la hay (es lo que más sirve en el set); si no, la vista 3D.
  const derecha = imagenes.resultado || imagenes.vista3d;
  if (derecha) {
    const w2 = (W - 20) / 2;
    caja(ctx, imagenes.planta, M, y, w2, hImg, 'Planta');
    caja(ctx, derecha, M + w2 + 20, y, w2, hImg, imagenes.resultado ? 'Foto del resultado' : 'Vista 3D');
  } else caja(ctx, imagenes.planta, M, y, W, hImg, 'Planta');
  y += hImg + 44;
  // Luces: tabla
  const col = [['#', 34], ['Luz', 300], ['Modificador', 230], ['Potencia', 110], ['Altura · incl.', 150], ['Distancia', 106], ['Lectura', 182]];
  const fin = ALTO - M - 40;
  letra(ctx, 24, 700); ctx.fillStyle = TINTA; ctx.fillText('Luces', M, y); y += 14;
  ctx.fillStyle = FONDO_T; ctx.fillRect(M, y, W, 32);
  letra(ctx, 16, 600); ctx.fillStyle = GRIS;
  let x = M + 8; for (const [t, w] of col) { ctx.fillText(t.toUpperCase(), x, y + 22); x += w; }
  y += 32;
  const luces = datos.luces || [];
  if (!luces.length) { letra(ctx, 18); ctx.fillStyle = GRIS; ctx.fillText('El esquema no tiene luces.', M + 8, y + 28); y += 40; }
  luces.forEach((l, i) => {
    if (y + 38 > fin - 260) { omitidas++; return; }
    letra(ctx, 18); ctx.fillStyle = TINTA;
    const celdas = [String(l.n), l.nombre, l.mod || '—', l.potencia || '—', l.altura || '—', l.distancia || '—', l.lectura || '—'];
    x = M + 8;
    celdas.forEach((c, j) => {
      if (j === 0 && l.color) { ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(x + 9, y + 22, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = TINTA; }
      ctx.font = `${j === 1 ? 600 : 400} 18px ${FUENTE}`;
      ctx.fillText(cortar(ctx, j === 0 && l.color ? '' : c, col[j][1] - 12), x, y + 28);
      if (j === 0 && l.color) { letra(ctx, 13, 700); ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.fillText(c, x + 9, y + 27); ctx.textAlign = 'left'; ctx.fillStyle = TINTA; }
      x += col[j][1];
    });
    ctx.strokeStyle = LINEA; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(M, y + 40); ctx.lineTo(M + W, y + 40); ctx.stroke();
    y += 40;
  });
  if (omitidas) { letra(ctx, 16); ctx.fillStyle = GRIS; ctx.fillText(`y ${omitidas} luz${omitidas === 1 ? '' : 'es'} más (no cupieron en la hoja)`, M + 8, y + 22); y += 30; }
  y += 30;
  // Cámaras, equipo y tomas, en dos columnas
  const izq = M, der = M + W / 2 + 10, anchoCol = W / 2 - 10;
  let yi = y, yd = y;
  const titulo = (t, xx, yy) => { letra(ctx, 22, 700); ctx.fillStyle = TINTA; ctx.fillText(t, xx, yy); return yy + 30; };
  const linea = (t, xx, yy, w, max) => {
    letra(ctx, 17); ctx.fillStyle = TINTA;
    for (const r of renglones(ctx, t, w)) { if (yy > max) { omitidas++; return yy; } ctx.fillText(r, xx, yy); yy += 24; }
    return yy + 4;
  };
  if ((datos.camaras || []).length) { yi = titulo('Cámaras', izq, yi); for (const c of datos.camaras) yi = linea(c, izq, yi, anchoCol, fin); yi += 14; }
  if ((datos.tomas || []).length) { yi = titulo('Plan de tomas', izq, yi); datos.tomas.forEach((t, i) => { yi = linea(`${i + 1}. ${t}`, izq, yi, anchoCol, fin); }); yi += 14; }
  if ((datos.equipo || []).length) {
    yd = titulo('Equipo para llevar', der, yd);
    // Cada grupo en un párrafo («2 × Pie de luz · 3 × Saco de arena»): cabe mucho más que un renglón por cosa.
    let fuera = 0;
    for (const [g, filas] of datos.equipo) {
      if (yd > fin - 40) { fuera++; continue; }
      letra(ctx, 15, 700); ctx.fillStyle = GRIS; ctx.fillText(String(g).toUpperCase(), der, yd); yd += 22;
      yd = linea(filas.map(([t, n]) => `${n} × ${t}`).join(' · '), der, yd, anchoCol, fin - 30) + 4;
    }
    if (fuera) { omitidas += fuera; letra(ctx, 15); ctx.fillStyle = GRIS; ctx.fillText(`y ${fuera} grupo${fuera === 1 ? '' : 's'} más: ver «Lista de equipo»`, der, Math.min(yd, fin)); }
  }
  // Pie
  letra(ctx, 15); ctx.fillStyle = GRIS;
  ctx.fillText(cortar(ctx, datos.pie || 'Lecturas estimadas para planear: confírmalas con el fotómetro en el set.', imagenes.gratis ? W * .55 : W), M, ALTO - M);
  if (imagenes.gratis) { ctx.textAlign = 'right'; ctx.fillStyle = '#9aa1ab'; ctx.fillText('Hecho con Lighting Diagram · versión gratis', M + W, ALTO - M); ctx.textAlign = 'left'; }
  return { omitidas };
}

raiz.LightingDiagramFicha = Object.freeze({ ANCHO, ALTO, dibujar, cortar, renglones });
})(typeof window !== 'undefined' ? window : globalThis);
