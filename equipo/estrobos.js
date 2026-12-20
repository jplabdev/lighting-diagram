/*! lighting-diagram — estrobos y monoluces / strobes and monolights. GPL-3.0. Valores de referencia. Ver js/equipo.js.
 * potencia en Ws. montura: la de sus modificadores (bowens, profoto, elinchrom, broncolor); null = propia o con adaptador. */
LightingDiagramEquipo.agregar('luces', ['id', 'marca', 'nombre', 'tipo', 'potencia', 'unidad', 'montura'], [
  // Godox
  ['godox-ad200pro-ii', 'Godox', 'Godox AD200Pro II', 'strobe', 200, 'Ws', null],
  ['godox-ad300pro', 'Godox', 'Godox AD300Pro', 'strobe', 300, 'Ws', null],
  ['godox-ad400pro', 'Godox', 'Godox AD400Pro', 'strobe', 400, 'Ws', null],
  ['godox-ad600pro-ii', 'Godox', 'Godox AD600Pro II', 'strobe', 600, 'Ws', null],
  ['godox-sk400-ii', 'Godox', 'Godox SK400II', 'strobe', 400, 'Ws', 'bowens'],
  // Profoto
  // Elinchrom
  // Broncolor
  // Otras marcas
]);
