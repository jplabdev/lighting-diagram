/*! lighting-diagram — modificadores / light modifiers. GPL-3.0. Valores de referencia. Ver js/equipo.js.
 * ancho × alto × prof en cm (frente de la tela y fondo); haz = ángulo aproximado de la luz que sale (sin grid).
 * montura: bowens | profoto | elinchrom | broncolor | zapata | null (universal). Si no coincide con la de la luz, el
 * panel avisa que hace falta un adaptador. / If it doesn't match the light's mount, the panel warns about an adapter.
 * perdida (opcional): pasos que pierde respecto al reflector estándar cuando hay dato del modelo o de su tipo exacto; si no, el
 * de su tipo (js/nucleo/fotometria.js, EFICIENCIA). Fuentes: Profoto (fichas técnicas a 2 m), broncolor (catálogo de sistema),
 * Elinchrom (grids), scantips.com y provideocoalition.com (paraguas medidos con fotómetro). */
LightingDiagramEquipo.agregar('modificadores', ['id', 'marca', 'nombre', 'tipo', 'ancho', 'alto', 'prof', 'haz', 'montura', 'perdida'], [
  // Genéricos (montura Bowens, la más común)
  ['gen-softbox-60', 'Genérico', 'Softbox 60 × 60 cm', 'softbox', 60, 60, 45, 70, 'bowens'],
  ['gen-softbox-60x90', 'Genérico', 'Softbox 60 × 90 cm', 'softbox', 60, 90, 50, 70, 'bowens'],
  ['gen-softbox-80', 'Genérico', 'Softbox 80 × 80 cm', 'softbox', 80, 80, 55, 72, 'bowens'],
  ['gen-softbox-90x120', 'Genérico', 'Softbox 90 × 120 cm', 'softbox', 90, 120, 60, 75, 'bowens'],
  ['gen-octa-90', 'Genérico', 'Octabox 90 cm', 'octa', 90, 90, 55, 75, 'bowens'],
  ['gen-octa-120', 'Genérico', 'Octabox 120 cm', 'octa', 120, 120, 65, 78, 'bowens'],
  ['gen-octa-150', 'Genérico', 'Octabox 150 cm', 'octa', 150, 150, 75, 80, 'bowens'],
  ['gen-strip-30x120', 'Genérico', 'Stripbox 30 × 120 cm', 'strip', 30, 120, 40, 60, 'bowens'],
  ['gen-strip-35x160', 'Genérico', 'Stripbox 35 × 160 cm', 'strip', 35, 160, 45, 60, 'bowens'],
  ['gen-parabolico-90', 'Genérico', 'Parabólico profundo 90 cm', 'parabolico', 90, 90, 70, 50, 'bowens'],
  ['gen-parabolico-120', 'Genérico', 'Parabólico profundo 120 cm', 'parabolico', 120, 120, 85, 50, 'bowens'],
  ['gen-dish-42', 'Genérico', 'Beauty dish 42 cm', 'dish', 42, 42, 15, 60, 'bowens'],
  ['gen-dish-55', 'Genérico', 'Beauty dish 55 cm', 'dish', 55, 55, 18, 60, 'bowens'],
  ['gen-dish-70', 'Genérico', 'Beauty dish 70 cm', 'dish', 70, 70, 22, 65, 'bowens'],
  ['gen-paraguas-85-blanco', 'Genérico', 'Paraguas blanco 85 cm', 'paraguas', 85, 85, 30, 95, null],
  ['gen-paraguas-105-blanco', 'Genérico', 'Paraguas blanco 105 cm', 'paraguas', 105, 105, 35, 100, null],
  ['gen-paraguas-105-plata', 'Genérico', 'Paraguas plata 105 cm', 'paraguas', 105, 105, 35, 80, null, 0],
  ['gen-paraguas-105-traslucido', 'Genérico', 'Paraguas traslúcido 105 cm', 'paraguas', 105, 105, 35, 140, null, 1.8],
  ['gen-paraguas-150-blanco', 'Genérico', 'Paraguas blanco 150 cm', 'paraguas', 150, 150, 50, 105, null],
  ['gen-linterna-65', 'Genérico', 'Linterna (lantern) 65 cm', 'linterna', 65, 65, 65, 240, 'bowens'],
  ['gen-reflector-18', 'Genérico', 'Reflector estándar 18 cm', 'reflector', 18, 18, 12, 55, 'bowens'],
  ['gen-grid-20', 'Genérico', 'Reflector con grid 20°', 'grid', 18, 18, 14, 20, 'bowens', 0.6],
  ['gen-grid-40', 'Genérico', 'Reflector con grid 40°', 'grid', 18, 18, 14, 40, 'bowens', 0.5],
  ['gen-snoot', 'Genérico', 'Snoot', 'snoot', 8, 8, 25, 15, 'bowens'],
  ['gen-fresnel', 'Genérico', 'Lente Fresnel', 'fresnel', 20, 20, 15, 30, 'bowens'],
  ['gen-proyector', 'Genérico', 'Proyector óptico (gobo)', 'proyector', 12, 12, 35, 20, 'bowens'],
  // Para flash de zapata
  ['gen-softbox-zapata-40', 'Genérico', 'Softbox de flash 40 × 40 cm', 'softbox', 40, 40, 30, 70, 'zapata'],
  ['gen-octa-zapata-60', 'Genérico', 'Octa de flash 60 cm', 'octa', 60, 60, 40, 72, 'zapata'],
  ['gen-domo-zapata', 'Genérico', 'Domo difusor de flash', 'reflector', 8, 6, 8, 120, 'zapata'],
  ['gen-snoot-zapata', 'Genérico', 'Snoot de flash', 'snoot', 6, 6, 18, 15, 'zapata'],
  // Godox
  ['godox-qr-p90', 'Godox', 'Godox QR-P90 parabólico', 'parabolico', 90, 90, 60, 55, 'bowens'],
  ['godox-qr-p120', 'Godox', 'Godox QR-P120 parabólico', 'parabolico', 120, 120, 70, 55, 'bowens'],
  ['godox-bdr-w55', 'Godox', 'Godox BDR-W55 beauty dish', 'dish', 55, 55, 18, 60, 'bowens'],
  ['godox-cs-65d', 'Godox', 'Godox CS-65D linterna', 'linterna', 65, 65, 65, 240, 'bowens'],
  ['godox-sb-ubw-95', 'Godox', 'Godox SB-UBW95 paraguas softbox', 'octa', 95, 95, 45, 80, null],
  // Profoto
  ['profoto-ocf-softbox-2x3', 'Profoto', 'Profoto OCF Softbox 2×3\'', 'softbox', 60, 90, 45, 70, 'profoto'],
  ['profoto-rfi-octa-3', 'Profoto', 'Profoto RFi Octa 3\'', 'octa', 90, 90, 55, 75, 'profoto', 0.9],
  ['profoto-rfi-strip-1x4', 'Profoto', 'Profoto RFi Strip 1×4\'', 'strip', 30, 120, 40, 60, 'profoto'],
  ['profoto-umbrella-deep-m', 'Profoto', 'Profoto Umbrella Deep White M', 'paraguas', 105, 105, 50, 85, null],
  ['profoto-magnum', 'Profoto', 'Profoto Magnum Reflector', 'reflector', 33, 33, 25, 40, 'profoto'],
  ['profoto-zoom-reflector', 'Profoto', 'Profoto Zoom Reflector', 'reflector', 18, 18, 12, 55, 'profoto'],
  // Elinchrom
  ['elinchrom-rotalux-octa-100', 'Elinchrom', 'Elinchrom Rotalux Octa 100 cm', 'octa', 100, 100, 55, 75, 'elinchrom'],
  ['elinchrom-rotalux-deep-octa-70', 'Elinchrom', 'Elinchrom Rotalux Deep Octa 70 cm', 'octa', 70, 70, 50, 65, 'elinchrom'],
  ['elinchrom-rotalux-strip-35x100', 'Elinchrom', 'Elinchrom Rotalux Strip 35 × 100 cm', 'strip', 35, 100, 40, 60, 'elinchrom'],
  // Broncolor
  ['broncolor-para-88', 'Broncolor', 'Broncolor Para 88', 'parabolico', 88, 88, 65, 50, 'broncolor', 0.95],
  // Westcott, Glow, Aputure
  ['westcott-rapid-box-octa-m', 'Westcott', 'Westcott Rapid Box Switch Octa-M 91 cm', 'octa', 91, 91, 50, 75, 'bowens'],
  ['glow-parapop-97', 'Glow', 'Glow ParaPop 97 cm', 'parabolico', 97, 97, 60, 55, 'bowens'],
  ['aputure-light-dome-ii', 'Aputure', 'Aputure Light Dome II 89 cm', 'parabolico', 89, 89, 60, 55, 'bowens'],
  ['aputure-light-dome-mini-iii', 'Aputure', 'Aputure Light Dome Mini III 60 cm', 'parabolico', 60, 60, 40, 60, 'bowens'],
  ['aputure-lantern-66', 'Aputure', 'Aputure Lantern 66 cm', 'linterna', 66, 66, 66, 240, 'bowens'],
  ['aputure-spotlight-36', 'Aputure', 'Aputure Spotlight Mount 36°', 'proyector', 14, 14, 40, 36, 'bowens'],
  ['aputure-fresnel-2x', 'Aputure', 'Aputure F10 Fresnel', 'fresnel', 25, 25, 20, 25, 'bowens'],
]);
