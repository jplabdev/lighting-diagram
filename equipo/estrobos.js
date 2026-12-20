/*! lighting-diagram — estrobos y monoluces / strobes and monolights. GPL-3.0. Valores de referencia. Ver js/equipo.js.
 * potencia en Ws. montura: la de sus modificadores (bowens, profoto, elinchrom, broncolor); null = propia o con adaptador. */
LightingDiagramEquipo.agregar('luces', ['id', 'marca', 'nombre', 'tipo', 'potencia', 'unidad', 'montura'], [
  // Godox
  ['godox-ad100pro', 'Godox', 'Godox AD100Pro', 'strobe', 100, 'Ws', null],
  ['godox-ad200pro-ii', 'Godox', 'Godox AD200Pro II', 'strobe', 200, 'Ws', null],
  ['godox-ad300pro', 'Godox', 'Godox AD300Pro', 'strobe', 300, 'Ws', null],
  ['godox-ad400pro', 'Godox', 'Godox AD400Pro', 'strobe', 400, 'Ws', null],
  ['godox-ad600pro-ii', 'Godox', 'Godox AD600Pro II', 'strobe', 600, 'Ws', null],
  ['godox-ad1200pro', 'Godox', 'Godox AD1200Pro', 'strobe', 1200, 'Ws', null],
  ['godox-ms300', 'Godox', 'Godox MS300', 'strobe', 300, 'Ws', 'bowens'],
  ['godox-sk400-ii', 'Godox', 'Godox SK400II', 'strobe', 400, 'Ws', 'bowens'],
  ['godox-qt600-iii', 'Godox', 'Godox QT600IIIM', 'strobe', 600, 'Ws', 'bowens'],
  ['godox-dp600-iii', 'Godox', 'Godox DP600III', 'strobe', 600, 'Ws', 'bowens'],
  // Profoto
  ['profoto-a2', 'Profoto', 'Profoto A2', 'strobe', 100, 'Ws', null],
  ['profoto-b10', 'Profoto', 'Profoto B10', 'strobe', 250, 'Ws', 'profoto'],
  ['profoto-b10x', 'Profoto', 'Profoto B10X', 'strobe', 250, 'Ws', 'profoto'],
  ['profoto-b10x-plus', 'Profoto', 'Profoto B10X Plus', 'strobe', 500, 'Ws', 'profoto'],
  ['profoto-b1x', 'Profoto', 'Profoto B1X', 'strobe', 500, 'Ws', 'profoto'],
  ['profoto-d2', 'Profoto', 'Profoto D2 500', 'strobe', 500, 'Ws', 'profoto'],
  ['profoto-d2-1000', 'Profoto', 'Profoto D2 1000', 'strobe', 1000, 'Ws', 'profoto'],
  ['profoto-pro-d3', 'Profoto', 'Profoto Pro-D3 750', 'strobe', 750, 'Ws', 'profoto'],
  ['profoto-pro-11', 'Profoto', 'Profoto Pro-11', 'strobe', 2400, 'Ws', 'profoto'],
  // Elinchrom
  ['elinchrom-one', 'Elinchrom', 'Elinchrom ONE', 'strobe', 131, 'Ws', 'elinchrom'],
  ['elinchrom-three', 'Elinchrom', 'Elinchrom THREE', 'strobe', 261, 'Ws', 'elinchrom'],
  ['elinchrom-five', 'Elinchrom', 'Elinchrom FIVE', 'strobe', 522, 'Ws', 'elinchrom'],
  ['elinchrom-elc-500', 'Elinchrom', 'Elinchrom ELC 500', 'strobe', 522, 'Ws', 'elinchrom'],
  ['elinchrom-elb-500', 'Elinchrom', 'Elinchrom ELB 500 TTL', 'strobe', 500, 'Ws', 'elinchrom'],
  ['elinchrom-d-lite-rx4', 'Elinchrom', 'Elinchrom D-Lite RX 4', 'strobe', 400, 'Ws', 'elinchrom'],
  // Broncolor
  ['broncolor-siros-400-l', 'Broncolor', 'Broncolor Siros 400 L', 'strobe', 400, 'Ws', 'broncolor'],
  ['broncolor-siros-800-l', 'Broncolor', 'Broncolor Siros 800 L', 'strobe', 800, 'Ws', 'broncolor'],
  ['broncolor-siros-400-s', 'Broncolor', 'Broncolor Siros 400 S', 'strobe', 400, 'Ws', 'broncolor'],
  // Otras marcas
  ['westcott-fj200', 'Westcott', 'Westcott FJ200', 'strobe', 200, 'Ws', null],
  ['westcott-fj400', 'Westcott', 'Westcott FJ400', 'strobe', 400, 'Ws', 'bowens'],
  ['westcott-fj400-ii', 'Westcott', 'Westcott FJ400 II', 'strobe', 400, 'Ws', 'bowens'],
  ['neewer-vision4', 'Neewer', 'Neewer Vision 4', 'strobe', 300, 'Ws', 'bowens'],
  ['neewer-q4', 'Neewer', 'Neewer Q4', 'strobe', 400, 'Ws', 'bowens'],
  ['jinbei-hd610', 'Jinbei', 'Jinbei HD-610', 'strobe', 600, 'Ws', 'bowens'],
  ['flashpoint-xplor-600', 'Flashpoint', 'Flashpoint XPLOR 600 Pro', 'strobe', 600, 'Ws', null],
  ['flashpoint-xplor-300', 'Flashpoint', 'Flashpoint XPLOR 300 Pro', 'strobe', 300, 'Ws', null],
  ['interfit-s1', 'Interfit', 'Interfit S1', 'strobe', 500, 'Ws', 'profoto'],
  ['nicefoto-ha-300', 'Nicefoto', 'Nicefoto HA-300', 'strobe', 300, 'Ws', 'bowens'],
]);
