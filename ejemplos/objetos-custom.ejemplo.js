/*
 * Ejemplo completo de objetos-custom.js. Para usarlo, copia este archivo encima de ../objetos-custom.js
 * Complete objetos-custom.js example. To use it, copy this file over ../objetos-custom.js
 *
 *   cp ejemplos/objetos-custom.ejemplo.js objetos-custom.js
 */
const TRAZO = 'stroke="#1b1d22" stroke-width="2.2" stroke-linejoin="round"';

window.LightingDiagram = {
  camera: { label: 'Sony A6100', sensorWidth: 23.5, crop: 1.5, defaultLens: 'tamron-28-200' },
  flashLabel: 'Godox TT600',

  objects: [
    // Luz con cono, que acepta geles. / Cone light that accepts gels.
    {
      id: 'strobe-400', kind: 'light', name: 'Strobe 400Ws', label: 'Strobe 400Ws',
      scale: 1.4, box: [18, 26],
      beam: { angle: 55, front: 22, reach: 320, color: '#f2a900' },
      gels: true,
      shape: `<rect x="-12" y="-4" width="24" height="30" rx="4" fill="#fff" ${TRAZO}/>` +
             `<rect x="-16" y="-22" width="32" height="18" rx="3" fill="{{color}}" ${TRAZO}/>`,
      help: 'Flash de estudio. El alcance es la distancia útil del cono.',
    },
    // Panel LED: luz continua de cono abierto, color fijo. / LED panel: wide continuous light, fixed color.
    {
      id: 'panel-led', kind: 'light', name: 'Panel 5600K', label: 'Panel LED 5600K',
      scale: 1.3, box: [34, 10],
      beam: { angle: 90, front: 6, reach: 240, color: '#f2c94c' },
      shape: `<rect x="-32" y="-6" width="64" height="12" rx="2" fill="#1b1d22"/><rect x="-28" y="-6" width="56" height="4" fill="{{color}}"/>`,
    },
    // Luz de 360° con color elegible. {{color}} se cambia por el color elegido.
    // 360° light with selectable color. {{color}} is replaced by the chosen color.
    {
      id: 'bola-rgb', kind: 'light360', name: 'Bola RGB', label: 'Bola RGB',
      scale: 1.2, box: [16, 16],
      beam: { reach: 200, color: '#22c7e8' },
      shape: `<circle r="14" fill="{{color}}" ${TRAZO}/><circle r="6" fill="#fff" fill-opacity=".7"/>`,
    },
    // Reflector grande (V-flat): rebota la luz. halfWidth = medio ancho del panel que rebota.
    // Big reflector (V-flat): bounces light. halfWidth = half width of the bouncing panel.
    {
      id: 'v-flat', kind: 'reflector', name: 'V-flat', label: 'V-flat blanco',
      scale: 1.3, box: [62, 10], halfWidth: 60,
      shape: `<rect x="-60" y="-4" width="120" height="8" fill="#fff" ${TRAZO}/><line x1="0" y1="-4" x2="0" y2="4" ${TRAZO}/>`,
    },
    // Difusor grande (scrim). / Big diffuser (scrim).
    {
      id: 'scrim-2m', kind: 'diffuser', name: 'Scrim 2 m', label: 'Scrim 2 × 2 m',
      scale: 1.2, box: [82, 10], halfWidth: 80,
      shape: `<rect x="-80" y="-4" width="160" height="8" rx="2" fill="#f7f8fb" ${TRAZO}/><line x1="-74" y1="0" x2="74" y2="0" stroke="#c3c8d1" stroke-width="4" stroke-dasharray="3 5"/>`,
    },
    // Objeto sin luz. / Object without light.
    {
      id: 'banco', kind: 'object', name: 'Banco', label: 'Banco',
      scale: 1.2, box: [20, 20],
      shape: `<circle r="18" fill="#e9e3d8" ${TRAZO}/><circle r="10" fill="none" stroke="#7b8391" stroke-width="2"/>`,
    },
  ],

  lenses: [
    { id: 'sony-50-18', name: 'Sony 50mm f/1.8', short: 'Sony 50mm f/1.8', min: 50, max: 50 },
    { id: 'sigma-18-50', name: 'Sigma 18-50mm f/2.8', short: 'Sigma 18-50', min: 18, max: 50, default: 35 },
  ],

  gels: [
    { name: 'Verde menta', color: '#7fe3c1', short: 'menta' },
  ],

  lightColors: [
    { name: 'Turquesa', color: '#1fd1c1' },
  ],
};
