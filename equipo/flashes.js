/*! lighting-diagram — flashes de zapata / speedlights. GPL-3.0. Valores de referencia. Ver js/equipo.js.
 * potencia en Ws, aproximada (los fabricantes suelen dar número guía, no Ws). El fotómetro usa el número guía de equipo/fichas.js
 * cuando existe; estos Ws solo cuentan si no hay ficha. montura «zapata»: modificadores de flash. */
LightingDiagramEquipo.agregar('luces', ['id', 'marca', 'nombre', 'tipo', 'potencia', 'unidad', 'montura'], [
  ['godox-tt350', 'Godox', 'Godox TT350', 'flash', 36, 'Ws', 'zapata'],
  ['godox-tt600', 'Godox', 'Godox TT600', 'flash', 60, 'Ws', 'zapata'],
  ['godox-tt685-ii', 'Godox', 'Godox TT685 II', 'flash', 60, 'Ws', 'zapata'],
  ['godox-v860-iii', 'Godox', 'Godox V860III', 'flash', 76, 'Ws', 'zapata'],
  ['godox-v1', 'Godox', 'Godox V1', 'flash', 76, 'Ws', 'zapata'],
  ['neewer-z760', 'Neewer', 'Neewer Z760', 'flash', 76, 'Ws', 'zapata'],
  ['yongnuo-yn560-iv', 'Yongnuo', 'Yongnuo YN560 IV', 'flash', 50, 'Ws', 'zapata'],
]);
