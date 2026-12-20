/*! lighting-diagram — flashes de zapata / speedlights. GPL-3.0. Valores de referencia. Ver js/equipo.js.
 * potencia en Ws, aproximada (los fabricantes suelen dar número guía, no Ws). El fotómetro usa el número guía de equipo/fichas.js
 * cuando existe; estos Ws solo cuentan si no hay ficha. montura «zapata»: modificadores de flash. */
LightingDiagramEquipo.agregar('luces', ['id', 'marca', 'nombre', 'tipo', 'potencia', 'unidad', 'montura'], [
  ['godox-tt350', 'Godox', 'Godox TT350', 'flash', 36, 'Ws', 'zapata'],
  ['godox-tt600', 'Godox', 'Godox TT600', 'flash', 60, 'Ws', 'zapata'],
  ['godox-tt685-ii', 'Godox', 'Godox TT685 II', 'flash', 60, 'Ws', 'zapata'],
  ['godox-v860-iii', 'Godox', 'Godox V860III', 'flash', 76, 'Ws', 'zapata'],
  ['godox-v1', 'Godox', 'Godox V1', 'flash', 76, 'Ws', 'zapata'],
  ['godox-v1-pro', 'Godox', 'Godox V1Pro', 'flash', 76, 'Ws', 'zapata'],
  ['godox-it30-pro', 'Godox', 'Godox iT30 Pro', 'flash', 30, 'Ws', 'zapata'],
  ['profoto-a10', 'Profoto', 'Profoto A10', 'flash', 76, 'Ws', 'zapata'],
  ['profoto-a1x', 'Profoto', 'Profoto A1X', 'flash', 76, 'Ws', 'zapata'],
  ['canon-600ex-ii', 'Canon', 'Canon Speedlite 600EX II-RT', 'flash', 70, 'Ws', 'zapata'],
  ['canon-el-1', 'Canon', 'Canon Speedlite EL-1', 'flash', 70, 'Ws', 'zapata'],
  ['canon-el-5', 'Canon', 'Canon Speedlite EL-5', 'flash', 60, 'Ws', 'zapata'],
  ['nikon-sb-5000', 'Nikon', 'Nikon SB-5000', 'flash', 60, 'Ws', 'zapata'],
  ['nikon-sb-700', 'Nikon', 'Nikon SB-700', 'flash', 45, 'Ws', 'zapata'],
  ['sony-hvl-f60rm2', 'Sony', 'Sony HVL-F60RM2', 'flash', 60, 'Ws', 'zapata'],
  ['sony-hvl-f46rm', 'Sony', 'Sony HVL-F46RM', 'flash', 45, 'Ws', 'zapata'],
  ['fuji-ef-60', 'Fujifilm', 'Fujifilm EF-60', 'flash', 60, 'Ws', 'zapata'],
  ['nissin-i60a', 'Nissin', 'Nissin i60A', 'flash', 60, 'Ws', 'zapata'],
  ['nissin-mg10', 'Nissin', 'Nissin MG10', 'flash', 165, 'Ws', 'zapata'],
  ['neewer-z760', 'Neewer', 'Neewer Z760', 'flash', 76, 'Ws', 'zapata'],
  ['westcott-fj80-ii', 'Westcott', 'Westcott FJ80 II', 'flash', 80, 'Ws', 'zapata'],
  ['yongnuo-yn560-iv', 'Yongnuo', 'Yongnuo YN560 IV', 'flash', 50, 'Ws', 'zapata'],
]);
