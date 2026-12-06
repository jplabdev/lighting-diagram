/*
 * objetos-custom.js — agrega aquí tu propio equipo. / Add your own gear here.
 *
 * Guía completa / Full guide:  docs/objetos-custom.md  ·  docs/custom-objects.md
 * Ejemplo listo para copiar / Ready-to-copy example:  ejemplos/objetos-custom.ejemplo.js
 *
 * Este archivo es código JavaScript que corre en tu navegador: pega solo cosas que entiendas o de fuentes en las que confíes.
 * This file is JavaScript that runs in your browser: only paste things you understand or trust.
 *
 * Si algo está mal escrito, el editor lo ignora y te muestra un aviso arriba del lienzo.
 * If something is wrong, the editor skips it and shows a warning above the canvas.
 */
window.LightingDiagram = {
  // Tu cámara: ancho del sensor en mm y factor de recorte (APS-C Sony: 23.5 y 1.5; full frame: 36 y 1).
  // Your camera: sensor width in mm and crop factor (Sony APS-C: 23.5 and 1.5; full frame: 36 and 1).
  camera: {
    // label: 'Mi cámara',
    // sensorWidth: 23.5,
    // crop: 1.5,
    // defaultLens: 'tamron-28-200',
  },

  // Nombre que aparece al agregar un flash. / Name shown when you add a flash.
  // flashLabel: 'Godox TT600',

  // Luces, modificadores y objetos nuevos. / New lights, modifiers and objects.
  objects: [
    // {
    //   id: 'strobe-400',            // minúsculas, números y guiones / lowercase, numbers and dashes
    //   kind: 'light',               // light | light360 | reflector | diffuser | object
    //   name: 'Strobe 400Ws',        // en la paleta / in the palette
    //   label: 'Strobe 400Ws',       // en el lienzo / on the canvas
    //   scale: 1.4,
    //   box: [22, 26],               // medio ancho y medio alto del área que se toca / half width & height of the hit area
    //   beam: { angle: 55, front: 22, reach: 300, color: '#f2a900' },
    //   gels: true,                  // permite geles / allows gels
    //   shape: '<rect x="-12" y="-4" width="24" height="30" rx="4" fill="#fff" stroke="#1b1d22" stroke-width="2.2"/>' +
    //          '<rect x="-16" y="-22" width="32" height="18" rx="3" fill="#f2a900" stroke="#1b1d22" stroke-width="2.2"/>',
    // },
  ],

  // Lentes extra para la cámara (mm). / Extra camera lenses (mm).
  lenses: [
    // { id: 'sony-50-18', name: 'Sony 50mm f/1.8', short: 'Sony 50mm f/1.8', min: 50, max: 50 },
  ],

  // Geles extra para el flash. / Extra flash gels.
  gels: [
    // { name: 'Verde menta', color: '#7fe3c1', short: 'menta' },
  ],

  // Colores extra para luces de 360°. / Extra colors for 360° lights.
  lightColors: [
    // { name: 'Turquesa', color: '#1fd1c1' },
  ],
};
