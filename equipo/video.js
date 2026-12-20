/*! lighting-diagram — video y monitoreo / video and monitoring gear. GPL-3.0. Medidas de referencia.
 * Se colocan como muebles (huella ancho × prof, alto en cm) y se pueden apoyar sobre mesas o carritos.
 * familia «monitor»: su pantalla puede mostrar en vivo una cámara del esquema (panel → «Muestra»).
 * Placed like furniture; «monitor» screens can show a diagram camera live. */
LightingDiagramEquipo.agregar('muebles', ['id', 'marca', 'nombre', 'familia', 'ancho', 'prof', 'alto', 'grupo'], [
  // Monitores de campo y grabadores
  ['atomos-ninja-v-plus', 'Atomos', 'Atomos Ninja V+ (5")', 'monitor', 15, 4, 9, 'Video y monitoreo'],
  ['atomos-shinobi-ii', 'Atomos', 'Atomos Shinobi II (5")', 'monitor', 14, 3, 9, 'Video y monitoreo'],
  ['atomos-ninja-ultra', 'Atomos', 'Atomos Ninja Ultra (5")', 'monitor', 15, 4, 9, 'Video y monitoreo'],
  ['smallhd-indie-7', 'SmallHD', 'SmallHD Indie 7', 'monitor', 20, 3, 13, 'Video y monitoreo'],
  ['smallhd-ultra-7', 'SmallHD', 'SmallHD Ultra 7', 'monitor', 20, 4, 13, 'Video y monitoreo'],
  ['feelworld-f6-plus', 'Feelworld', 'Feelworld F6 Plus (5,5")', 'monitor', 15, 3, 10, 'Video y monitoreo'],
  ['feelworld-lut7', 'Feelworld', 'Feelworld LUT7 (7")', 'monitor', 19, 3, 13, 'Video y monitoreo'],
  ['portkeys-bm7', 'Portkeys', 'Portkeys BM7 II (7")', 'monitor', 19, 3, 13, 'Video y monitoreo'],
  ['lilliput-a7s', 'Lilliput', 'Lilliput A7S (7")', 'monitor', 18, 3, 12, 'Video y monitoreo'],
  ['bm-video-assist-7', 'Blackmagic', 'Blackmagic Video Assist 7" 12G', 'monitor', 20, 5, 13, 'Video y monitoreo'],
  // Monitores de estudio / referencia y TV
  ['feelworld-s17', 'Feelworld', 'Feelworld 17" de estudio', 'monitor', 40, 6, 26, 'Video y monitoreo'],
  ['smallhd-cine-24', 'SmallHD', 'SmallHD Cine 24', 'monitor', 56, 6, 34, 'Video y monitoreo'],
  ['monitor-27', 'Genérico', 'Monitor 27" en pie', 'monitor', 62, 20, 45, 'Video y monitoreo'],
  ['tv-55-carrito', 'Genérico', 'TV 55" en carrito (cliente)', 'monitor', 124, 60, 170, 'Video y monitoreo'],
  // Switchers y control
  ['atem-mini', 'Blackmagic', 'Blackmagic ATEM Mini', 'caja', 24, 9, 4, 'Video y monitoreo'],
  ['atem-mini-pro', 'Blackmagic', 'Blackmagic ATEM Mini Pro', 'caja', 24, 9, 4, 'Video y monitoreo'],
  ['atem-mini-extreme', 'Blackmagic', 'Blackmagic ATEM Mini Extreme', 'caja', 41, 13, 5, 'Video y monitoreo'],
  ['roland-v-8hd', 'Roland', 'Roland V-8HD', 'caja', 39, 19, 8, 'Video y monitoreo'],
  ['rgblink-mini-pro', 'RGBlink', 'RGBlink mini-pro', 'caja', 25, 14, 5, 'Video y monitoreo'],
  // Transmisores inalámbricos (TX + RX)
  ['hollyland-mars-400s', 'Hollyland', 'Hollyland Mars 400S Pro', 'caja', 10, 7, 3, 'Video y monitoreo'],
  ['hollyland-pyro-s', 'Hollyland', 'Hollyland Pyro S', 'caja', 9, 6, 3, 'Video y monitoreo'],
  ['accsoon-cineeye-2s', 'Accsoon', 'Accsoon CineEye 2S Pro', 'caja', 8, 6, 3, 'Video y monitoreo'],
  ['dji-sdr-transmission', 'DJI', 'DJI SDR Transmission', 'caja', 11, 7, 4, 'Video y monitoreo'],
  ['teradek-bolt-6', 'Teradek', 'Teradek Bolt 6', 'caja', 10, 7, 4, 'Video y monitoreo'],
  // Soportes de cámara para video
  ['dji-rs4', 'DJI', 'DJI RS 4 (gimbal)', 'caja', 20, 18, 42, 'Video y monitoreo'],
  ['dji-rs4-pro', 'DJI', 'DJI RS 4 Pro (gimbal)', 'caja', 22, 19, 46, 'Video y monitoreo'],
  ['zhiyun-crane-4', 'Zhiyun', 'Zhiyun Crane 4 (gimbal)', 'caja', 22, 19, 45, 'Video y monitoreo'],
  ['slider-80', 'Genérico', 'Slider 80 cm', 'plano', 80, 10, 8, 'Video y monitoreo'],
  ['edelkrone-sliderplus', 'Edelkrone', 'Edelkrone SliderPLUS', 'plano', 60, 10, 9, 'Video y monitoreo'],
  ['dolly-pista', 'Genérico', 'Dolly con pista 3 m', 'plano', 300, 60, 25, 'Video y monitoreo'],
  ['jib-grua', 'Genérico', 'Jib / grúa', 'caja', 40, 40, 180, 'Video y monitoreo'],
  ['tripode-video', 'Manfrotto', 'Trípode de video con cabeza fluida', 'cilindro', 60, 60, 150, 'Video y monitoreo'],
  ['sachtler-flowtech', 'Sachtler', 'Sachtler flowtech 75', 'cilindro', 65, 65, 155, 'Video y monitoreo'],
  // Teleprompter y tethering
  ['teleprompter-glide', 'Glide Gear', 'Teleprompter Glide Gear TMP100', 'monitor', 45, 40, 40, 'Video y monitoreo'],
  ['teleprompter-elgato', 'Elgato', 'Elgato Prompter', 'monitor', 30, 25, 25, 'Video y monitoreo'],
  ['mesa-tethering', 'Tether Tools', 'Mesa de tethering', 'mesa', 60, 45, 105, 'Video y monitoreo'],
  ['laptop', 'Genérico', 'Laptop (tethering)', 'monitor', 34, 24, 22, 'Video y monitoreo'],
  // Audio
  ['rode-ntg5-boom', 'Rode', 'Rode NTG5 en pértiga', 'plano', 300, 4, 200, 'Video y monitoreo'],
  ['rode-wireless-pro', 'Rode', 'Rode Wireless PRO (lavalier)', 'caja', 5, 2, 5, 'Video y monitoreo'],
  ['dji-mic-2', 'DJI', 'DJI Mic 2 (lavalier)', 'caja', 5, 2, 5, 'Video y monitoreo'],
  ['sennheiser-mke-600', 'Sennheiser', 'Sennheiser MKE 600', 'cilindro', 3, 3, 26, 'Video y monitoreo'],
  ['zoom-f3', 'Zoom', 'Zoom F3 (grabador)', 'caja', 8, 5, 5, 'Video y monitoreo'],
  ['zoom-h6', 'Zoom', 'Zoom H6essential (grabador)', 'caja', 8, 4, 16, 'Video y monitoreo'],
]);
