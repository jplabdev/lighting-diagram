/*! lighting-diagram — personas para el set / people for the set. GPL-3.0. Figuras genéricas: no representan a nadie.
 * Para sumar una: agrega su renglón y corre herramientas/miniaturas.sh. Campos (todos opcionales menos nombre):
 *   estatura (cm) · piel · cuerpo { hombros, pecho, cintura, cadera, busto, grosor, cabeza, mandibula } (1 = promedio)
 *   pelo: corto | entradas | largo | corte (melena corta) | recogido | coleta | rizado | ninguno; colorPelo · barba
 *   arriba: playera | camisa | saco | sudadera | tirantes | vestido; colorA · camisa, corbata (bajo el saco)
 *   abajo: pantalon | short | falda; colorB · zapatos: tenis | vestir | tacon; colorZ · ojos */
(function (raiz) {
'use strict';
const ELLA = { hombros: .88, pecho: .88, cintura: .84, cadera: 1, busto: 1, grosor: .86, cabeza: .96, mandibula: 1.18 };
raiz.LightingDiagramPersonas = {
  'hombre-casual': { nombre: 'Hombre casual', estatura: 174, piel: 0xcf9f80, pelo: 'corto', colorPelo: 0x2a1e17, arriba: 'playera', colorA: 0x4d5a66, colorB: 0x2b3444 },
  'mujer-casual': { nombre: 'Mujer casual', estatura: 164, piel: 0xd9ab8c, cuerpo: ELLA, pelo: 'largo', colorPelo: 0x3a2418, arriba: 'playera', colorA: 0xe4ded2, colorB: 0x3d5470, ojos: 0x4a3320 },
  'hombre-traje': { nombre: 'Hombre de traje', estatura: 178, piel: 0xc99673, cuerpo: { hombros: 1.04 }, pelo: 'corto', colorPelo: 0x17120f, arriba: 'saco', colorA: 0x262c38, camisa: 0xf0f0ee, corbata: 0x6e2430, colorB: 0x262c38, zapatos: 'vestir', colorZ: 0x1b1512 },
  'mujer-ejecutiva': { nombre: 'Mujer ejecutiva', estatura: 167, piel: 0xb98563, cuerpo: ELLA, pelo: 'corte', colorPelo: 0x1d1511, arriba: 'saco', colorA: 0x8a8378, camisa: 0xf2efe9, colorB: 0x2c2a2b, zapatos: 'tacon', colorZ: 0x1a1718 },
  'mujer-vestido': { nombre: 'Mujer con vestido', estatura: 168, piel: 0xdcb094, cuerpo: ELLA, pelo: 'recogido', colorPelo: 0x6b4226, arriba: 'vestido', colorA: 0x7a2336, zapatos: 'tacon', colorZ: 0x2a1c1c, ojos: 0x3f5a4a },
  'hombre-barba': { nombre: 'Hombre con barba', estatura: 180, piel: 0xd3a283, cuerpo: { hombros: 1.07, pecho: 1.12, cintura: 1.22, cadera: 1.08, grosor: 1.1, mandibula: .85 }, pelo: 'corto', colorPelo: 0x4a2c19, barba: 1, arriba: 'camisa', colorA: 0x6d3a2c, colorB: 0x33363b, zapatos: 'vestir', colorZ: 0x5a3a22 },
  'mujer-rizos': { nombre: 'Mujer de pelo rizado', estatura: 165, piel: 0x7d5238, cuerpo: Object.assign({}, ELLA, { cadera: 1.06 }), pelo: 'rizado', colorPelo: 0x17100d, arriba: 'sudadera', colorA: 0xc98a2b, colorB: 0x24262b },
  'hombre-atleta': { nombre: 'Atleta', estatura: 183, piel: 0x6b4530, cuerpo: { hombros: 1.1, pecho: 1.1, cintura: .95, grosor: 1.13 }, pelo: 'entradas', colorPelo: 0x120e0c, arriba: 'tirantes', colorA: 0xd8dadc, abajo: 'short', colorB: 0x1f2226, colorZ: 0xc33a2c },
  'mujer-atleta': { nombre: 'Mujer deportista', estatura: 169, piel: 0xc08c6a, cuerpo: Object.assign({}, ELLA, { hombros: .93, grosor: .92 }), pelo: 'coleta', colorPelo: 0x241811, arriba: 'tirantes', colorA: 0x1f5f6b, colorB: 0x1d1f24, colorZ: 0xe6e7e8 },
  'hombre-mayor': { nombre: 'Hombre mayor', estatura: 170, piel: 0xd6a78d, cuerpo: { hombros: .96, pecho: 1.02, cintura: 1.2, cadera: 1.04 }, pelo: 'entradas', colorPelo: 0xb9b7b2, arriba: 'camisa', colorA: 0x8fa3b5, colorB: 0x6b6252, zapatos: 'vestir', colorZ: 0x3a281c, ojos: 0x4b6478 },
  'mujer-mayor': { nombre: 'Mujer mayor', estatura: 158, piel: 0xdab096, cuerpo: Object.assign({}, ELLA, { hombros: .9, pecho: .98, cintura: 1.08, cadera: 1.1, grosor: .95 }), pelo: 'corte', colorPelo: 0xc9c6c1, arriba: 'camisa', colorA: 0x7b6a8c, colorB: 0x3a3d45, zapatos: 'vestir', colorZ: 0x2b2422 },
  'nino': { nombre: 'Niño', estatura: 122, piel: 0xd3a07f, cuerpo: { hombros: .82, pecho: .85, cintura: .98, cadera: .86, grosor: .86, cabeza: 1.3, mandibula: 1.1 }, pelo: 'corto', colorPelo: 0x35241a, arriba: 'playera', colorA: 0x2f7d5b, abajo: 'short', colorB: 0x3b4658, colorZ: 0x2b3f7a },
  'nina': { nombre: 'Niña', estatura: 118, piel: 0xb17c5a, cuerpo: { hombros: .78, pecho: .83, cintura: .95, cadera: .88, grosor: .82, cabeza: 1.3, mandibula: 1.2 }, pelo: 'coleta', colorPelo: 0x1c1310, arriba: 'vestido', colorA: 0xd9a441, colorZ: 0xf0efec },
  'maniqui': { nombre: 'Maniquí neutro', estatura: 175, piel: 0xbfbab2, liso: 1 }
};
})(typeof window !== 'undefined' ? window : globalThis);
