/*!
 * lighting-diagram — ventana de salida (segundo monitor o TV en la misma computadora).
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Recibe del editor, por BroadcastChannel('lighting-diagram-salida'), el esquema ya calculado (info de cada
 * elemento para la vista 3D, estado de la multicámara y la planta en SVG) y lo muestra según el modo:
 *   programa → lo que está «al aire» (la cámara del programa), sin guías;
 *   multi    → la multivista con programa y previa;
 *   planta   → la planta del set.
 * Nada sale de la computadora: BroadcastChannel solo conecta ventanas del mismo navegador o de la app.
 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const canal = 'BroadcastChannel' in window ? new BroadcastChannel('lighting-diagram-salida') : null;
let visor = null, ultimo = null;

function asegurarVisor() {
  if (visor || !window.THREE || !window.LightingDiagram3D) return visor;
  try { visor = window.LightingDiagram3D.crear($('salida-3d'), { modoLuz: 'set' }); }
  catch (e) { $('salida-msg').hidden = false; $('salida-msg').textContent = 'Esta pantalla no tiene 3D (WebGL). Elige «Muestra: planta» en el editor.'; }
  return visor;
}
function mostrar(m) {
  ultimo = m;
  $('salida-msg').hidden = true;
  $('salida-titulo').textContent = m.titulo + ' · ' + { programa: 'Programa', multi: 'Multivista', planta: 'Planta' }[m.modo];
  const planta = m.modo === 'planta';
  $('salida-planta').hidden = !planta; $('salida-3d').hidden = planta;
  if (planta) { const s = $('salida-svg'); s.setAttribute('viewBox', m.planta.viewBox); s.innerHTML = m.planta.svg; return; }
  const v = asegurarVisor(); if (!v) return;
  v.redimensionar();
  v.actualizar(m.doc, null, it => m.infos[it.id] || { figura: 'note' });
  const camaras = v.camaras();
  if (m.modo === 'multi') {
    v.verPorCamara(null); v.multicamara(true);
    if (m.multi.programa != null) v.programa(m.multi.programa); if (m.multi.previa != null) v.previa(m.multi.previa);
  } else {
    v.multicamara(false);
    const prog = m.multi.programa != null && camaras.some(c => c.id === m.multi.programa) ? m.multi.programa : camaras[0] && camaras[0].id;
    if (prog != null) v.verPorCamara(prog, 'ninguna');
    else { v.verPorCamara(null); $('salida-msg').hidden = false; $('salida-msg').textContent = 'El esquema no tiene cámaras: se ve el set.'; }
  }
}
// Dos caminos: el canal compartido y, si el editor abrió esta ventana, sus mensajes directos (sirve con doble clic).
if (canal) { canal.onmessage = e => { if (e.data && e.data.tipo === 'estado') mostrar(e.data); }; canal.postMessage({ tipo: 'hola' }); }
addEventListener('message', e => { if (window.opener && e.source === window.opener && e.data && e.data.tipo === 'estado') mostrar(e.data); });
if (window.opener) try { window.opener.postMessage({ tipo: 'hola' }, '*'); } catch (_) { }
// Pantalla completa y barra que se oculta sola (para que en la TV solo se vea la imagen).
$('salida-full').addEventListener('click', () => { const d = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen && d.requestFullscreen()); });
let t; const despertar = () => { $('salida-barra').classList.remove('oculta'); clearTimeout(t); t = setTimeout(() => $('salida-barra').classList.add('oculta'), 2500); };
addEventListener('mousemove', despertar); addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F') $('salida-full').click(); despertar(); }); despertar();
addEventListener('resize', () => { if (visor) visor.redimensionar(); });
})();
