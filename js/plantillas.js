/*! lighting-diagram — plantillas para empezar (pantalla de inicio). GPL-3.0.
 * Esquemas v2 armados con equipo del catálogo; el editor los valida al abrirlos como cualquier archivo. */
(function (raiz) {
'use strict';
const base = (title, sala, items, extra) => Object.assign({ version: 2, title, grid: true, sala, ajustes: { iso: 100, obturador: 125 }, items, tomas: [] }, extra || {});
// Patrones clásicos de retrato: misma persona, cámara (85 mm) y fondo; cambia dónde va la luz. Alturas y ángulos de los manuales
// de retrato: Rembrandt (45° y arriba: triángulo de luz en la mejilla de sombra), mariposa (de frente y arriba: sombra bajo la
// nariz), loop (30°: la sombra de la nariz hace un rizo), dividida (90°: media cara) y clamshell (arriba y abajo, de frente).
const SALA_P = { ancho: 600, largo: 800, alto: 300 };
const TITULOS = { rembrandt: 'Patrón Rembrandt', mariposa: 'Patrón mariposa (Paramount)', loop: 'Patrón loop', split: 'Patrón dividido (split)', clamshell: 'Clamshell (concha)' };
const P = { 
  retrato: () => base('Retrato clásico (octa + relleno + contra)', { ancho: 600, largo: 800, alto: 300 }, [
    { id: 1, type: 'bg', x: 300, y: 90, z: 0, rot: 0, s: 1.6, label: 'Fondo gris', beam: false },
    { id: 2, type: 'subject', x: 300, y: 330, z: 0, rot: 180, s: 1.4, label: 'Modelo', pose: 'pie', estatura: 170, beam: false },
    { id: 3, type: 'strobe', x: 140, y: 430, z: 200, rot: 60, tilt: -15, s: 1.4, label: 'Principal', model: 'godox-ad600pro-ii', mod: 'gen-octa-120', pasos: -3, soporte: 'pie', beam: true, len: 300 },
    { id: 4, type: 'reflector', x: 450, y: 380, z: 100, rot: -70, s: 1.4, label: 'Relleno', beam: false, soporte: 'pie' },
    { id: 5, type: 'strobe', x: 470, y: 160, z: 210, rot: -130, tilt: -10, s: 1.4, label: 'Contra', model: 'godox-ad200pro-ii', mod: 'gen-strip-30x120', pasos: -4, soporte: 'pie', beam: true, len: 260 },
    { id: 6, type: 'camera', x: 300, y: 680, z: 150, rot: 0, s: 1.4, label: 'Sony A7 IV', model: 'sony-a7-iv', lens: 'sony-85-18', focal: 85, apertura: 8, soporte: 'tripode', beam: true, len: 360 }
  ]),
  producto: () => base('Producto sobre mesa (dos strips + cenital)', { ancho: 500, largo: 500, alto: 300 }, [
    { id: 1, type: 'table', x: 250, y: 230, z: 0, rot: 0, s: 1.3, label: 'Mesa de producto', model: 'mesa-producto', beam: false },
    { id: 2, type: 'table', x: 250, y: 230, z: 80, rot: 0, s: 1.3, label: 'Botella', model: 'botella', padre: 1, beam: false },
    { id: 3, type: 'strobe', x: 110, y: 220, z: 110, rot: 90, s: 1.4, label: 'Strip izquierdo', model: 'godox-ad300pro', mod: 'gen-strip-30x120', pasos: -4, soporte: 'pie', beam: true, len: 240 },
    { id: 4, type: 'strobe', x: 390, y: 220, z: 110, rot: -90, s: 1.4, label: 'Strip derecho', model: 'godox-ad300pro', mod: 'gen-strip-30x120', pasos: -4, soporte: 'pie', beam: true, len: 240 },
    { id: 5, type: 'strobe', x: 250, y: 260, z: 220, rot: 180, tilt: -80, s: 1.4, label: 'Cenital', model: 'godox-ad200pro-ii', mod: 'gen-softbox-60x90', pasos: -5, soporte: 'boom', beam: true, len: 200 },
    { id: 6, type: 'camera', x: 250, y: 430, z: 110, rot: 0, tilt: -8, s: 1.4, label: 'Cámara', model: 'sony-a7-iv', lens: 'sony-90-macro', focal: 90, apertura: 11, soporte: 'tripode', beam: true, len: 260 }
  ]),
  entrevista: () => base('Entrevista a dos cámaras', { ancho: 700, largo: 600, alto: 300 }, [
    { id: 1, type: 'bg', x: 350, y: 70, z: 0, rot: 0, s: 1.6, label: 'Fondo', beam: false },
    { id: 2, type: 'table', x: 300, y: 260, z: 0, rot: 200, s: 1.3, label: 'Silla', model: 'silla', beam: false },
    { id: 3, type: 'subject', x: 300, y: 260, z: 45, rot: 200, s: 1.4, label: 'Invitado', pose: 'sentado', estatura: 172, padre: 2, beam: false },
    { id: 4, type: 'cob', x: 150, y: 360, z: 190, rot: 55, tilt: -15, s: 1.4, label: 'Principal', model: 'aputure-ls-300d-ii', mod: 'gen-linterna-65', pasos: -1, soporte: 'cstand', beam: true, len: 280 },
    { id: 5, type: 'panel', x: 560, y: 330, z: 150, rot: -75, s: 1.4, label: 'Relleno', model: 'nanlite-pavoslim-60c', pasos: -2, soporte: 'pie', beam: true, len: 220 },
    { id: 6, type: 'tube', x: 520, y: 110, z: 120, rot: 200, s: 1.3, label: 'Acento', model: 'nanlite-pavotube-ii-30c', color: '#3a5bff', soporte: 'pie', beam: true, len: 200 },
    { id: 7, type: 'camera', x: 330, y: 520, z: 125, rot: 5, s: 1.4, label: 'Cámara A', model: 'sony-fx3', lens: 'sony-24-70-gm2', focal: 50, apertura: 2.8, soporte: 'tripode', beam: true, len: 320 },
    { id: 8, type: 'camera', x: 520, y: 470, z: 125, rot: -46, s: 1.4, label: 'Cámara B', model: 'sony-fx30', lens: 'sony-18-135', focal: 85, apertura: 4, soporte: 'tripode', beam: true, len: 300 },
    { id: 9, type: 'table', x: 620, y: 520, z: 0, rot: -20, s: 1.3, label: 'Monitor del director', model: 'monitor-27', fuente: 'programa', beam: false }
  ], { ajustes: { iso: 800, obturador: 50 }, tomas: [{ cam: 7, focal: 50, nota: 'Plano medio' }, { cam: 8, focal: 85, nota: 'Primer plano' }] }),
  rembrandt: () => base(TITULOS.rembrandt, SALA_P, [
    { id: 1, type: 'bg', x: 300, y: 170, z: 0, rot: 0, s: 1.6, label: 'Fondo gris', beam: false },
    { id: 2, type: 'subject', x: 300, y: 400, z: 0, rot: 180, s: 1.4, label: 'Modelo', pose: 'pie', estatura: 170, beam: false },
    { id: 3, type: 'camera', x: 300, y: 700, z: 150, rot: 0, s: 1.4, label: 'Cámara', model: 'sony-a6100', lens: 'tamron-28-200', focal: 85, apertura: 8, soporte: 'tripode', beam: true, len: 300 },
    { id: 4, type: 'strobe', x: 194, y: 506, z: 282, rot: 45, tilt: -40, s: 1.4, label: 'Principal · 45°', model: 'godox-ad200pro-ii', mod: 'gen-softbox-60x90', pasos: -1.3333333333333333, soporte: 'pie', beam: true, len: 135 },
    { id: 5, type: 'reflector', x: 395, y: 455, z: 156, rot: -60, tilt: 0, s: 1.4, label: 'Relleno suave', beam: false, soporte: 'pie' }
  ]),
  mariposa: () => base(TITULOS.mariposa, SALA_P, [
    { id: 1, type: 'bg', x: 300, y: 170, z: 0, rot: 0, s: 1.6, label: 'Fondo gris', beam: false },
    { id: 2, type: 'subject', x: 300, y: 400, z: 0, rot: 180, s: 1.4, label: 'Modelo', pose: 'pie', estatura: 170, beam: false },
    { id: 3, type: 'camera', x: 300, y: 700, z: 150, rot: 0, s: 1.4, label: 'Cámara', model: 'sony-a6100', lens: 'tamron-28-200', focal: 85, apertura: 8, soporte: 'tripode', beam: true, len: 300 },
    { id: 4, type: 'strobe', x: 300, y: 530, z: 265, rot: 0, tilt: -40, s: 1.4, label: 'Principal arriba', model: 'godox-ad200pro-ii', mod: 'gen-dish-55', pasos: -2.6666666666666665, soporte: 'boom', beam: true, len: 117 },
    { id: 5, type: 'reflector', x: 300, y: 460, z: 114, rot: 0, tilt: 35, s: 1.4, label: 'Reflector bajo la barbilla', beam: false, soporte: 'pie' }
  ]),
  loop: () => base(TITULOS.loop, SALA_P, [
    { id: 1, type: 'bg', x: 300, y: 170, z: 0, rot: 0, s: 1.6, label: 'Fondo gris', beam: false },
    { id: 2, type: 'subject', x: 300, y: 400, z: 0, rot: 180, s: 1.4, label: 'Modelo', pose: 'pie', estatura: 170, beam: false },
    { id: 3, type: 'camera', x: 300, y: 700, z: 150, rot: 0, s: 1.4, label: 'Cámara', model: 'sony-a6100', lens: 'tamron-28-200', focal: 85, apertura: 8, soporte: 'tripode', beam: true, len: 300 },
    { id: 4, type: 'strobe', x: 225, y: 530, z: 243, rot: 30, tilt: -30, s: 1.4, label: 'Principal · 30°', model: 'godox-ad200pro-ii', mod: 'gen-octa-90', pasos: -2, soporte: 'pie', beam: true, len: 135 },
    { id: 5, type: 'reflector', x: 398, y: 469, z: 156, rot: -55, tilt: 0, s: 1.4, label: 'Relleno', beam: false, soporte: 'pie' }
  ]),
  split: () => base(TITULOS.split, SALA_P, [
    { id: 1, type: 'bg', x: 300, y: 170, z: 0, rot: 0, s: 1.6, label: 'Fondo gris', beam: false },
    { id: 2, type: 'subject', x: 300, y: 400, z: 0, rot: 180, s: 1.4, label: 'Modelo', pose: 'pie', estatura: 170, beam: false },
    { id: 3, type: 'camera', x: 300, y: 700, z: 150, rot: 0, s: 1.4, label: 'Cámara', model: 'sony-a6100', lens: 'tamron-28-200', focal: 85, apertura: 8, soporte: 'tripode', beam: true, len: 300 },
    { id: 4, type: 'strobe', x: 170, y: 400, z: 167, rot: 90, tilt: -5, s: 1.4, label: 'Principal de lado', model: 'godox-ad200pro-ii', mod: 'gen-strip-30x120', pasos: -3, soporte: 'pie', beam: true, len: 117 }
  ]),
  clamshell: () => base(TITULOS.clamshell, SALA_P, [
    { id: 1, type: 'bg', x: 300, y: 170, z: 0, rot: 0, s: 1.6, label: 'Fondo gris', beam: false },
    { id: 2, type: 'subject', x: 300, y: 400, z: 0, rot: 180, s: 1.4, label: 'Modelo', pose: 'pie', estatura: 170, beam: false },
    { id: 3, type: 'camera', x: 300, y: 700, z: 150, rot: 0, s: 1.4, label: 'Cámara', model: 'sony-a6100', lens: 'tamron-28-200', focal: 85, apertura: 8, soporte: 'tripode', beam: true, len: 300 },
    { id: 4, type: 'strobe', x: 300, y: 520, z: 240, rot: 0, tilt: -35, s: 1.4, label: 'Arriba', model: 'godox-ad200pro-ii', mod: 'gen-dish-55', pasos: -3, soporte: 'boom', beam: true, len: 108 },
    { id: 5, type: 'strobe', x: 300, y: 490, z: 114, rot: 0, tilt: 25, s: 1.4, label: 'Abajo (relleno)', model: 'godox-ad200pro-ii', mod: 'gen-strip-30x120', pasos: -5, soporte: 'pie', beam: true, len: 81 }
  ])
};
raiz.LightingDiagramPlantillas = Object.freeze([
  { id: 'retrato', nombre: 'Retrato clásico', detalle: 'Octa principal, reflector de relleno y contra', doc: P.retrato },
  { id: 'producto', nombre: 'Producto en mesa', detalle: 'Dos strips laterales y un cenital en boom', doc: P.producto },
  { id: 'entrevista', nombre: 'Entrevista a 2 cámaras', detalle: 'Linterna, panel de relleno, tubo de acento y monitor', doc: P.entrevista },
  { id: 'rembrandt', grupo: 'Patrones clásicos', nombre: 'Rembrandt', detalle: 'Principal a 45° y arriba: triángulo de luz en la mejilla', doc: P.rembrandt },
  { id: 'mariposa', grupo: 'Patrones clásicos', nombre: 'Mariposa', detalle: 'De frente y arriba: sombra bajo la nariz', doc: P.mariposa },
  { id: 'loop', grupo: 'Patrones clásicos', nombre: 'Loop', detalle: 'A 30°: la sombra de la nariz hace un rizo', doc: P.loop },
  { id: 'split', grupo: 'Patrones clásicos', nombre: 'Dividida (split)', detalle: 'De lado a 90°: media cara en sombra', doc: P.split },
  { id: 'clamshell', grupo: 'Patrones clásicos', nombre: 'Clamshell', detalle: 'Arriba y abajo, de frente: belleza sin sombras', doc: P.clamshell }
]);
})(typeof window !== 'undefined' ? window : globalThis);
