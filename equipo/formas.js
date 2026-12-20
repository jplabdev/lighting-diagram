/*! lighting-diagram — fichas de forma: cómo se ve cada equipo en 3D y en su ícono / shape sheets. GPL-3.0.
 * Medidas en cm, APROXIMADAS (sirven para reconocer el equipo y planear, no para fabricar). Sin logotipos.
 * js/vista3d/modelos.js arma el modelo con la ficha; herramientas/miniaturas.mjs dibuja el ícono con ese mismo modelo.
 * Para sumar equipo: agrega su renglón aquí y corre herramientas/miniaturas.sh. Sin ficha se usa una forma genérica. */
(function (raiz) {
'use strict';
const tabla = (campos, filas) => Object.fromEntries(Object.entries(filas).map(([id, v]) => [id, Object.assign(Object.fromEntries(campos.map((c, i) => [c, v[i]])), v[campos.length] || {})]));

/* Cámaras: ancho, alto, fondo (con empuñadura), estilo.
 * ev = mirrorless con visor al centro · plana = sin joroba · retro = diales arriba · reflex · pro = empuñadura vertical ·
 * cine = plana de video · telemetrica · compacta · medio = formato medio.
 * Extras: visor (ventanita en la esquina), plata (tapa clara), boca (diámetro de la montura), acento. */
const camaras = tabla(['w', 'h', 'd', 'estilo'], {
  'sony-a6100': [12, 6.7, 5.9, 'plana', { visor: 1, boca: 5.6 }], 'sony-a6400': [12, 6.7, 5, 'plana', { visor: 1, boca: 5.6 }],
  'sony-a6700': [12.2, 6.9, 6.4, 'plana', { visor: 1, boca: 5.6, acento: 0xd9822b }], 'sony-zv-e10': [11.5, 6.4, 4.5, 'plana', { boca: 5.6, micro: 1 }],
  'sony-zv-e10-ii': [11.5, 6.8, 5.4, 'plana', { boca: 5.6, micro: 1 }], 'sony-fx30': [13, 7.8, 8.5, 'cine', { boca: 5.8 }],
  'sony-a7-iii': [12.7, 9.6, 7.4, 'ev', { acento: 0xd9822b }], 'sony-a7-iv': [13.1, 9.6, 8, 'ev', { acento: 0xd9822b }], 'sony-a7c-ii': [12.4, 7.1, 6.3, 'plana', { visor: 1, acento: 0xd9822b }],
  'sony-a7r-v': [13.1, 9.7, 8.2, 'ev', { acento: 0xd9822b }], 'sony-a7s-iii': [12.9, 9.7, 8.1, 'ev', { acento: 0xd9822b }], 'sony-fx3': [13, 7.8, 8.5, 'cine'],
  'sony-a9-iii': [13.6, 9.7, 8.3, 'ev', { acento: 0xd9822b, dial: 1 }], 'sony-a1-ii': [13.6, 9.7, 8.3, 'ev', { acento: 0xd9822b, dial: 1 }],
  'canon-r100': [11.6, 8.6, 6.9, 'ev'], 'canon-r50': [11.6, 8.6, 6.9, 'ev'], 'canon-r10': [12.3, 8.8, 8.3, 'ev'], 'canon-r7': [13.2, 9, 9.2, 'ev'], 'canon-r8': [13.3, 8.6, 7, 'ev'],
  'canon-r6-ii': [13.8, 9.8, 8.8, 'ev'], 'canon-r5': [13.9, 9.8, 8.8, 'ev', { lcd: 1 }], 'canon-r5-ii': [13.9, 10.1, 9.4, 'ev', { lcd: 1 }],
  'canon-r3': [15, 14.3, 8.7, 'pro', { lcd: 1 }], 'canon-r1': [15.8, 15, 8.7, 'pro', { lcd: 1 }],
  'canon-90d': [14.1, 10.5, 7.7, 'reflex', { lcd: 1 }], 'canon-6d-ii': [14.4, 11.1, 7.5, 'reflex', { lcd: 1 }], 'canon-5d-iv': [15.1, 11.6, 7.6, 'reflex', { lcd: 1 }],
  'nikon-z30': [12.8, 7.4, 6, 'plana', { rojo: 1, micro: 1 }], 'nikon-z50-ii': [12.7, 9.7, 6.7, 'ev', { rojo: 1 }], 'nikon-zfc': [13.5, 9.4, 4.4, 'retro', { plata: 1 }],
  'nikon-z5': [13.4, 10.1, 7, 'ev', { rojo: 1 }], 'nikon-z5-ii': [13.4, 10.1, 7.2, 'ev', { rojo: 1 }], 'nikon-zf': [14.4, 10.3, 4.9, 'retro'],
  'nikon-z6-iii': [13.9, 10.2, 7.4, 'ev', { rojo: 1, lcd: 1 }], 'nikon-z7-ii': [13.4, 10.1, 7, 'ev', { rojo: 1, lcd: 1 }], 'nikon-z8': [14.4, 11.9, 8.3, 'ev', { rojo: 1, lcd: 1 }], 'nikon-z9': [14.9, 15, 9.1, 'pro', { rojo: 1, lcd: 1 }],
  'nikon-d7500': [13.6, 10.4, 7.3, 'reflex', { rojo: 1, lcd: 1 }], 'nikon-d780': [14.4, 11.6, 7.6, 'reflex', { rojo: 1, lcd: 1 }], 'nikon-d850': [14.6, 12.4, 7.9, 'reflex', { rojo: 1, lcd: 1 }],
  'fuji-x-m5': [11.2, 6.7, 3.8, 'plana', { plata: 1, dial: 1, boca: 5.8 }], 'fuji-x-t30-ii': [11.8, 8.3, 4.7, 'retro', { plata: 1, boca: 5.8 }], 'fuji-x-t50': [12.4, 8.4, 4.9, 'retro', { plata: 1, boca: 5.8 }],
  'fuji-x-s20': [12.8, 8.5, 6.5, 'ev', { boca: 5.8 }], 'fuji-x-t5': [13, 9.1, 6.4, 'retro', { boca: 5.8 }], 'fuji-x-h2': [13.6, 9.3, 8.5, 'ev', { boca: 5.8, lcd: 1 }], 'fuji-x-h2s': [13.6, 9.3, 8.5, 'ev', { boca: 5.8, lcd: 1 }],
  'fuji-x100vi': [12.8, 7.5, 5.5, 'telemetrica', { plata: 1, boca: 5.6 }],
  'fuji-gfx50s-ii': [15, 10.4, 8.7, 'ev', { boca: 8, lcd: 1 }], 'fuji-gfx100s-ii': [15, 10.4, 8.7, 'ev', { boca: 8, lcd: 1 }], 'fuji-gfx100-ii': [15.2, 11.7, 9.9, 'ev', { boca: 8, lcd: 1 }],
  'pana-s9': [12.6, 7.4, 4.7, 'plana'], 'pana-s5-ii': [13.4, 10.2, 9, 'ev', { acento: 0xb3262b }], 'pana-s5-iix': [13.4, 10.2, 9, 'ev'], 'pana-s1-ii': [13.4, 10.2, 9.2, 'ev', { acento: 0xb3262b, dial: 1 }], 'pana-s1r-ii': [13.4, 10.2, 9.2, 'ev', { acento: 0xb3262b, dial: 1 }],
  'sigma-fp': [11.3, 7, 4.5, 'compacta', { boca: 6.6, tornillos: 1 }], 'leica-sl3': [14.1, 10.8, 8.5, 'ev', { acento: 0xc3202a, liso: 1 }],
  'pana-g9-ii': [13.4, 10.2, 9, 'ev', { boca: 5, acento: 0xb3262b }], 'pana-gh6': [13.8, 10, 9.9, 'ev', { boca: 5, acento: 0xb3262b, dial: 1 }], 'pana-gh7': [13.8, 10, 9.9, 'ev', { boca: 5, acento: 0xb3262b, dial: 1 }],
  'om-5': [12.5, 8.5, 5, 'retro', { boca: 5, plata: 1 }], 'om-1-ii': [13.5, 9.2, 7.3, 'ev', { boca: 5 }],
  'hasselblad-x2d': [14.9, 10.6, 7.5, 'medio', { boca: 7.6, acento: 0xe0701c }], 'leica-q3': [13, 8, 5, 'telemetrica', { boca: 6.4, acento: 0xc3202a }], 'ricoh-gr-iii': [10.9, 6.2, 3.3, 'compacta', { boca: 5 }]
});

/* Lentes: diámetro y largo en mm. Extras: aro (color cerca del frente), blanco, pie (collar de trípode), metal, liso. */
const ROJO = 0xb3202a, ORO = 0xb8964a, PLATA = 0xc2c6cc, NAR = 0xd9662b, AZUL = 0x2c56a8;
const lentes = tabla(['dia', 'largo'], {
  'sony-16-50': [64.7, 30, { liso: 1 }], 'sony-18-135': [67, 88], 'sony-16-35-gm2': [87.8, 111.5, { marca: NAR }], 'sony-24-70-gm2': [87.8, 119.9, { marca: NAR }],
  'sony-70-200-gm2': [88, 200, { blanco: 1, pie: 1, marca: NAR }], 'sony-35-14-gm': [76, 96, { marca: NAR }], 'sony-50-18': [68.6, 59.5], 'sony-85-18': [78, 82], 'sony-90-macro': [79, 130.5, { macro: 1 }],
  'tamron-28-200': [74, 117, { base: PLATA }], 'tamron-28-75-g2': [75.8, 117.6, { base: PLATA }], 'sigma-18-50-e': [65.4, 76.5], 'sigma-24-70-e': [87.8, 120.2, { arte: 1 }],
  'ttartisan-35': [50, 44, { metal: 1 }], 'viltrox-75-12-e': [87, 101, { metal: 1, aro: ROJO }], 'samyang-35-150-e': [92.8, 157.4, { aro: ROJO }],
  'canon-rf-s-18-45': [69, 44], 'canon-rf-15-35': [88.5, 126.8, { aro: ROJO }], 'canon-rf-24-70': [88.5, 125.7, { aro: ROJO }], 'canon-rf-24-105': [83.5, 107.3, { aro: ROJO }], 'canon-rf-70-200': [89.9, 146, { blanco: 1, pie: 1, aro: ROJO }],
  'canon-rf-50': [69.2, 40.5], 'canon-rf-85-2': [78, 90.5, { macro: 1 }], 'canon-rf-100-macro': [81.5, 148, { aro: ROJO, macro: 1 }],
  'canon-ef-s-18-135': [77.4, 96, { aro: PLATA }], 'canon-ef-24-70-ii': [88.5, 113, { aro: ROJO }], 'canon-ef-70-200-iii': [88.8, 199, { blanco: 1, pie: 1, aro: ROJO }], 'canon-ef-50-18': [69.2, 39.3], 'canon-ef-85-18': [75, 71.5, { aro: ORO }],
  'nikon-z-dx-16-50': [70, 32, { liso: 1 }], 'nikon-z-14-24': [88.5, 124.5, { oled: 1 }], 'nikon-z-24-70': [89, 126, { oled: 1 }], 'nikon-z-24-120': [84, 118], 'nikon-z-70-200': [89, 220, { oled: 1, pie: 1 }],
  'nikon-z-50': [76, 86.5, { liso: 1 }], 'nikon-z-85-18': [75, 99, { liso: 1 }], 'nikon-z-105-mc': [85, 140, { oled: 1, macro: 1 }],
  'nikon-af-s-dx-18-140': [78, 97, { aro: ORO }], 'nikon-af-s-24-70-e': [88, 154.5, { aro: ORO }], 'nikon-af-s-70-200-e': [88.5, 202.5, { aro: ORO, pie: 1 }], 'nikon-af-s-50-18': [72, 52.5, { aro: ORO }], 'nikon-af-s-85-18': [80, 73, { aro: ORO }],
  'fuji-xf-16-50': [65, 71.4, { fstop: 1 }], 'fuji-xf-18-55': [65, 70.4, { fstop: 1 }], 'fuji-xf-16-55': [83.3, 106, { fstop: 1 }], 'fuji-xf-16-80': [78.3, 88.9, { fstop: 1 }],
  'fuji-xf-23-14': [67, 77.8, { fstop: 1 }], 'fuji-xf-33': [67, 73.5, { fstop: 1 }], 'fuji-xf-56': [79.4, 76, { fstop: 1 }], 'fuji-xf-90': [75, 105, { fstop: 1 }], 'fuji-x100-23': [60, 15, { base: PLATA, metal: 1 }],
  'fuji-gf-32-64': [92.6, 116, { fstop: 1 }], 'fuji-gf-35-70': [84.9, 73.9], 'fuji-gf-80-17': [94.7, 99.2, { fstop: 1 }], 'fuji-gf-110-2': [94.3, 125.5, { fstop: 1 }],
  'pana-s-20-60': [77.4, 87.2], 'pana-s-24-105': [84, 118, { macro: 1 }], 'pana-s-50': [73.6, 82, { liso: 1 }], 'pana-s-85': [73.6, 82, { liso: 1 }], 'sigma-24-70-l': [87.8, 120.2, { arte: 1 }], 'sigma-85-14-l': [82.8, 94.1, { arte: 1, fstop: 1 }],
  'leica-sl-24-70': [88, 123, { metal: 1, liso: 1 }], 'pana-12-60': [66, 71], 'pana-12-35-ii': [67.6, 73.8], 'om-12-40-ii': [69.9, 84, { aro: AZUL }], 'om-45-18': [56, 46, { liso: 1 }], 'pana-25-17': [60.8, 52, { liso: 1 }],
  'hasselblad-xcd-38v': [76, 68, { metal: 1, fstop: 1 }], 'hasselblad-xcd-55v': [76, 68, { metal: 1, fstop: 1 }], 'hasselblad-xcd-90v': [76, 92, { metal: 1, fstop: 1 }],
  'leica-q3-28': [66, 45, { metal: 1, fstop: 1 }], 'ricoh-gr3-18': [45, 10, { liso: 1 }]
});

/* Luces. forma:
 * flash  → cabeza 'rect' | 'redonda' (w, h total, d de la cabeza) · incl y giro: topes de la cabeza en grados (de serie −7…90 y −180…150)
 * bala   → monoluz cilíndrica (w diámetro, l largo) · mono → monoluz de caja (w, h, l) · ladrillo → tipo AD200 · generador → cabeza + pack
 * cob    → cuerpo 'caja' | 'cilindro' | 'torre' | 'mano' (w, h, l) · control: caja de control aparte
 * panel  → w × h × d; tipo 'bolsillo' | 'estudio' | 'visera' | 'poste' | 'flexible' · tubo → largo, dia; tipo 'tubo' | 'barra' | 'vara' */
const GD = 0x9aa0a8, AMB = 0xd9822b, VERDE = 0x3f9b5a, CEL = 0x3b8fd0;
const luces = tabla(['forma', 'w', 'h', 'l'], {
  'godox-ad100pro': ['bala', 7.6, 7.6, 12], 'godox-ad200pro-ii': ['ladrillo', 7.6, 5.6, 16.8], 'godox-ad300pro': ['bala', 9.3, 9.3, 19], 'godox-ad400pro': ['mono', 10.7, 12.9, 22, { bateria: 1 }],
  'godox-ad600pro-ii': ['mono', 12.5, 16, 24.5, { bateria: 1 }], 'godox-ad1200pro': ['generador', 12, 12, 17, { pack: [25.4, 16.8, 13.3] }],
  'godox-ms300': ['mono', 10.5, 12.5, 25, { acento: GD }], 'godox-sk400-ii': ['mono', 12, 14, 29, { acento: GD }], 'godox-qt600-iii': ['mono', 13, 15, 36, { acento: AMB }], 'godox-dp600-iii': ['mono', 14, 17, 37, { acento: GD, cuerpo: 0x55595f }],
  'profoto-a2': ['bala', 7.9, 7.9, 12.9, { banda: GD }], 'profoto-b10': ['bala', 10, 10, 17.5, { banda: GD }], 'profoto-b10x': ['bala', 10, 10, 17.5, { banda: 0x6d737b }], 'profoto-b10x-plus': ['bala', 10, 10, 23.5, { banda: 0x6d737b }],
  'profoto-b1x': ['bala', 14, 14, 31, { banda: GD, bateria: 1 }], 'profoto-d2': ['bala', 13, 13, 30, { banda: GD }], 'profoto-d2-1000': ['bala', 13, 13, 31, { banda: 0x6d737b }], 'profoto-pro-d3': ['bala', 13.5, 13.5, 32, { banda: 0x3b4047 }],
  'profoto-pro-11': ['generador', 11, 11, 22, { pack: [21, 31, 27], banda: GD }],
  'elinchrom-one': ['mono', 9, 11, 19, { cuerpo: 0x2a2c30, acento: CEL, canto: 1 }], 'elinchrom-three': ['mono', 10.5, 13, 20, { cuerpo: 0x2a2c30, acento: CEL, canto: 1 }], 'elinchrom-five': ['mono', 13, 16, 24, { cuerpo: 0x2a2c30, acento: CEL, canto: 1 }],
  'elinchrom-elc-500': ['mono', 14, 17, 28, { cuerpo: 0xd8dadd, acento: 0x33363b }], 'elinchrom-elb-500': ['generador', 9, 9, 20, { pack: [15, 21, 9], cuerpo: 0xd8dadd }], 'elinchrom-d-lite-rx4': ['mono', 13, 17, 26, { cuerpo: 0xd8dadd, acento: CEL }],
  'broncolor-siros-400-l': ['bala', 13.5, 13.5, 29, { bateria: 1, banda: ROJO }], 'broncolor-siros-800-l': ['bala', 13.5, 13.5, 33, { bateria: 1, banda: ROJO }], 'broncolor-siros-400-s': ['bala', 13.5, 13.5, 26, { banda: ROJO }],
  'westcott-fj200': ['bala', 9, 9, 17, { banda: AMB }], 'westcott-fj400': ['mono', 11, 13, 22, { bateria: 1, acento: AMB }], 'westcott-fj400-ii': ['mono', 11, 13, 22, { bateria: 1, acento: 0xe9eaec }],
  'neewer-vision4': ['mono', 11, 13, 21, { bateria: 1, acento: CEL }], 'neewer-q4': ['mono', 11, 13, 22, { bateria: 1, acento: ROJO }], 'jinbei-hd610': ['mono', 12.5, 16, 24, { bateria: 1, acento: ROJO }],
  'flashpoint-xplor-600': ['mono', 12.5, 16, 24.5, { bateria: 1, acento: AMB }], 'flashpoint-xplor-300': ['bala', 9.3, 9.3, 19, { banda: AMB }], 'interfit-s1': ['mono', 13, 15, 27, { bateria: 1, acento: VERDE }], 'nicefoto-ha-300': ['mono', 11, 13, 21, { bateria: 1, acento: AMB }],
  'godox-tt350': ['flash', 6.2, 14, 6.5, { cabeza: 'rect', incl: [-7, 90], giro: [-180, 90] }], 'godox-tt600': ['flash', 6.6, 19, 7.8, { cabeza: 'rect' }], 'godox-tt685-ii': ['flash', 6.6, 19, 7.8, { cabeza: 'rect', base: 7.2 }], 'godox-v860-iii': ['flash', 6.6, 19.2, 7.8, { cabeza: 'rect', perilla: 1, incl: [-7, 120] }],
  'godox-v1': ['flash', 7.6, 19.7, 9.3, { cabeza: 'redonda', incl: [-7, 120] }], 'godox-v1-pro': ['flash', 7.6, 19.7, 9.3, { cabeza: 'redonda', extra: 1, incl: [-7, 120] }], 'godox-it30-pro': ['flash', 5.4, 9.5, 5, { cabeza: 'rect', tactil: 1 }],
  'profoto-a10': ['flash', 7.5, 16.5, 10.5, { cabeza: 'redonda', banda: GD, giro: [-180, 180] }], 'profoto-a1x': ['flash', 7.5, 16.5, 10.5, { cabeza: 'redonda', banda: 0x6d737b, giro: [-180, 180] }],
  'canon-600ex-ii': ['flash', 8, 14.3, 11.8, { cabeza: 'rect', aro: ROJO, giro: [-180, 180] }], 'canon-el-1': ['flash', 8.4, 14.9, 13, { cabeza: 'rect', aro: ROJO, incl: [-7, 120], giro: [-180, 180] }], 'canon-el-5': ['flash', 7.8, 13.8, 11.5, { cabeza: 'rect', incl: [-7, 120], giro: [-180, 180] }],
  'nikon-sb-5000': ['flash', 7.3, 13.7, 10.3, { cabeza: 'rect', incl: [-7, 90], giro: [-180, 180] }], 'nikon-sb-700': ['flash', 7.1, 12.6, 10.4, { cabeza: 'rect', incl: [-7, 90], giro: [-180, 180] }], 'sony-hvl-f60rm2': ['flash', 7.8, 14.3, 10, { cabeza: 'rect', led: 1, banda: 0x565b62, incl: [-8, 150], giro: [-180, 180] }], 'sony-hvl-f46rm': ['flash', 7, 11.5, 8.8, { cabeza: 'rect', banda: 0x565b62, incl: [-8, 150], giro: [-180, 90] }],
  'fuji-ef-60': ['flash', 7.3, 11.6, 9, { cabeza: 'rect', led: 1, giro: [-180, 180] }], 'nissin-i60a': ['flash', 7.3, 11.2, 9.8, { cabeza: 'rect', perillas: 1, giro: [-180, 180] }], 'nissin-mg10': ['flash', 8.5, 20, 11, { cabeza: 'rect', led: 1, giro: [-180, 180] }],
  'neewer-z760': ['flash', 7.6, 19, 8.5, { cabeza: 'rect', tactil: 1 }], 'westcott-fj80-ii': ['flash', 7.6, 19, 9, { cabeza: 'redonda', banda: AMB, incl: [-7, 120] }], 'yongnuo-yn560-iv': ['flash', 6.3, 19, 7.5, { cabeza: 'rect', giro: [-180, 90] }],
  'amaran-cob-60d-s': ['cob', 11, 11, 15, { cuerpo: 'caja', color: 0x3a3d42 }], 'amaran-60x-s': ['cob', 11, 11, 15, { cuerpo: 'caja', color: 0x3a3d42 }], 'amaran-100d': ['cob', 12, 13.5, 20, { cuerpo: 'caja', color: 0x3a3d42 }], 'amaran-150c': ['cob', 13, 14, 20, { cuerpo: 'caja', color: 0xe4e5e7 }],
  'amaran-200d-s': ['cob', 12, 13.5, 21, { cuerpo: 'caja', color: 0x3a3d42 }], 'amaran-200x-s': ['cob', 12, 13.5, 21, { cuerpo: 'caja', color: 0x3a3d42 }], 'amaran-300c': ['cob', 14, 15, 24, { cuerpo: 'caja', color: 0xe4e5e7 }],
  'aputure-ls-300d-ii': ['cob', 14, 14, 24, { cuerpo: 'cilindro', control: 1, acento: ROJO }], 'aputure-ls-600x-pro': ['cob', 19, 25, 32, { cuerpo: 'torre', control: 1, acento: ROJO }], 'aputure-ls-600d-pro': ['cob', 19, 25, 32, { cuerpo: 'torre', control: 1, acento: ROJO }], 'aputure-ls-1200d-pro': ['cob', 24, 30, 38, { cuerpo: 'torre', control: 1, acento: ROJO }],
  'aputure-mc': ['panel', 9.3, 6.1, 1.7, { tipo: 'bolsillo' }], 'aputure-mc-pro': ['panel', 10, 6.8, 2.4, { tipo: 'bolsillo', domo: 1 }], 'amaran-p60c': ['panel', 26.5, 18, 4, { tipo: 'estudio' }], 'aputure-nova-p300c': ['panel', 70, 36, 11, { tipo: 'estudio', grueso: 1 }],
  'amaran-t2c': ['tubo', 60, 4.2, 4.2, { tipo: 'tubo' }], 'amaran-pt4c': ['tubo', 120, 3, 3, { tipo: 'barra' }], 'aputure-infinibar-pb12': ['tubo', 120, 4, 3.4, { tipo: 'barra' }],
  'nanlite-forza-60b': ['cob', 9.5, 11, 13, { cuerpo: 'cilindro' }], 'nanlite-forza-60c': ['cob', 9.5, 11, 14.5, { cuerpo: 'cilindro' }], 'nanlite-forza-150': ['cob', 11.5, 13, 22, { cuerpo: 'cilindro' }], 'nanlite-forza-300b': ['cob', 14, 15, 25, { cuerpo: 'cilindro', control: 1 }], 'nanlite-forza-500b-ii': ['cob', 16, 18, 30, { cuerpo: 'cilindro', control: 1 }],
  'nanlite-fs-150': ['cob', 13, 14, 27, { cuerpo: 'caja', acento: CEL }], 'nanlite-fs-300': ['cob', 14, 16, 30, { cuerpo: 'caja', acento: CEL }],
  'nanlite-pavotube-ii-6c': ['tubo', 25, 4.2, 4.2, { tipo: 'tubo' }], 'nanlite-pavotube-ii-15c': ['tubo', 58, 5, 5, { tipo: 'tubo' }], 'nanlite-pavotube-ii-30c': ['tubo', 116, 5, 5, { tipo: 'tubo' }],
  'nanlite-pavoslim-60c': ['panel', 30, 30, 1.6, { tipo: 'estudio', delgado: 1 }], 'nanlite-lumipad-25': ['panel', 26, 18, 3, { tipo: 'estudio' }], 'nanlite-compac-20': ['panel', 22, 22, 3.5, { tipo: 'estudio' }],
  'godox-ml60': ['cob', 8, 9.5, 14, { cuerpo: 'mano' }], 'godox-ml100bi': ['cob', 8.5, 10, 15, { cuerpo: 'mano' }], 'godox-sl60w': ['cob', 14, 15, 24, { cuerpo: 'caja', acento: GD }], 'godox-sl150-iii': ['cob', 14, 16, 27, { cuerpo: 'caja', acento: GD }], 'godox-sl200-iii': ['cob', 14, 16, 28, { cuerpo: 'caja', acento: AMB }],
  'godox-vl150-ii': ['cob', 12, 14, 23, { cuerpo: 'caja', control: 1, acento: VERDE }], 'godox-knowled-mg1200bi': ['cob', 25, 30, 40, { cuerpo: 'torre', control: 1, acento: AMB }],
  'godox-ldx50r': ['panel', 27, 20, 5, { tipo: 'visera' }], 'godox-tl60': ['tubo', 75, 4.8, 4.8, { tipo: 'tubo' }], 'godox-lc500r': ['tubo', 50, 5, 5, { tipo: 'vara' }],
  'neewer-cb60': ['cob', 11, 12, 18, { cuerpo: 'caja', acento: CEL }], 'neewer-cb200b': ['cob', 13, 14, 25, { cuerpo: 'caja', acento: CEL }], 'neewer-ms150b': ['cob', 10, 11, 16, { cuerpo: 'cilindro', acento: CEL }],
  'neewer-rgb660-pro': ['panel', 24, 19, 4.5, { tipo: 'visera' }], 'neewer-rgb1200': ['panel', 35, 26, 5, { tipo: 'visera' }], 'neewer-tl60-rgb': ['tubo', 60, 4.6, 4.6, { tipo: 'tubo' }], 'neewer-bh40c': ['tubo', 50, 4.6, 4.6, { tipo: 'vara' }],
  'zhiyun-molus-g60': ['cob', 11, 9, 8, { cuerpo: 'mano', color: 0x6b7078 }], 'zhiyun-molus-x100': ['cob', 12, 7.8, 4.6, { cuerpo: 'mano', color: 0x2a2c30 }], 'zhiyun-molus-g200': ['cob', 14, 13, 15, { cuerpo: 'caja', color: 0x6b7078 }],
  'smallrig-rc-120b': ['cob', 12, 13, 20, { cuerpo: 'caja', acento: ROJO }], 'smallrig-rc-220b': ['cob', 13, 14, 23, { cuerpo: 'caja', acento: ROJO }], 'smallrig-rc-350b': ['cob', 15, 16, 26, { cuerpo: 'caja', acento: ROJO }],
  'ulanzi-vl119': ['tubo', 30, 3.6, 3.6, { tipo: 'vara' }], 'ulanzi-vl49': ['panel', 8, 5.5, 3, { tipo: 'bolsillo', zapata: 1 }], 'ulanzi-lt002': ['cob', 7.5, 8.5, 11, { cuerpo: 'mano' }],
  'westcott-solix-bi': ['panel', 18, 18, 9, { tipo: 'estudio', grueso: 1 }], 'westcott-l60-b': ['cob', 11, 12, 17, { cuerpo: 'caja', acento: AMB }], 'westcott-flex-cine-1x1': ['panel', 30, 30, .8, { tipo: 'flexible' }],
  'litepanels-gemini-2x1': ['panel', 64, 31, 11, { tipo: 'estudio', grueso: 1 }], 'litepanels-astra-6x': ['panel', 30, 30, 7, { tipo: 'estudio', grueso: 1 }],
  'elgato-key-light': ['panel', 35, 25, 3, { tipo: 'poste' }], 'elgato-key-light-air': ['panel', 20.5, 20.5, 2.6, { tipo: 'poste' }]
});

/* Modificadores: solo lo que su tipo y medidas no dicen. lados, varillas, interior, tela, color del aro. */
const modificadores = {
  'gen-parabolico-90': { lados: 16 }, 'gen-parabolico-120': { lados: 16 }, 'godox-qr-p90': { lados: 16 }, 'godox-qr-p120': { lados: 16 }, 'broncolor-para-88': { lados: 24, abierto: 1 },
  'glow-parapop-97': { lados: 16 }, 'aputure-light-dome-ii': { lados: 16, acento: ROJO }, 'aputure-light-dome-mini-iii': { lados: 16, acento: ROJO }, 'profoto-rfi-octa-3': { acento: GD }, 'profoto-ocf-softbox-2x3': { acento: GD }, 'profoto-rfi-strip-1x4': { acento: GD },
  'elinchrom-rotalux-octa-100': { acento: CEL }, 'elinchrom-rotalux-deep-octa-70': { acento: CEL }, 'elinchrom-rotalux-strip-35x100': { acento: CEL }, 'westcott-rapid-box-octa-m': { acento: AMB },
  'gen-dish-42': { plata: 1 }, 'gen-dish-70': { rejilla: 1 }, 'gen-paraguas-105-plata': { tela: 'plata' }, 'gen-paraguas-105-traslucido': { tela: 'traslucido' }, 'godox-sb-ubw-95': { paraguas: 1 },
  'gen-domo-zapata': { domo: 1 }, 'profoto-magnum': { hondo: 1 }, 'profoto-zoom-reflector': { banda: GD }, 'aputure-spotlight-36': { acento: ROJO }, 'aputure-fresnel-2x': { acento: ROJO }
};

raiz.LightingDiagramFormas = Object.freeze({ camaras, lentes, luces, modificadores });
})(typeof window !== 'undefined' ? window : globalThis);
