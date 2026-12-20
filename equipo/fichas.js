/*! lighting-diagram — fichas técnicas de flashes y estrobos, con su fuente. GPL-3.0. Ver js/equipo.js.
 * Datos revisados el 19 de diciembre de 2026 en la página o el manual del fabricante y, si no lo publica, en una tienda grande
 * («de» dice cuál). null = el fabricante no lo publica o no se encontró: no se inventa.
 *   gn    número guía en metros a ISO 100; zoom = posición del zoom en mm (flash de zapata); ref = con qué reflector (estrobos)
 *   gn35  número guía a 35 mm (cuando el fabricante da la tabla), el que más se parece al reflector estándar de 55°
 *   ws    energía en Ws (J) si el fabricante la da · f2m = [reflector, f/ a 2 m e ISO 100] (Profoto y broncolor lo publican así)
 *   rango de potencia · recarga a plena potencia en s · k = temperatura de color
 * Sheets for flashes and strobes with their source, checked on 19 Dec 2026. null = not published or not found. */
LightingDiagramEquipo.fichas = Object.assign(LightingDiagramEquipo.fichas || {}, {
  'godox-tt350': { gn: 36, zoom: 105, ref: null, gn35: null, ws: null, f2m: null, rango: "1/1–1/128", recarga: 2.2, k: null, fuente: "https://godox.com/Downloads/Godox_Photography_Lighting_Catalogue_EN.pdf", de: "fabricante" },
  'godox-tt600': { gn: 60, zoom: 200, ref: null, gn35: null, ws: null, f2m: null, rango: "1/1–1/128", recarga: 2.6, k: "5600±200", fuente: "https://godox.com/Downloads/Godox_Photography_Lighting_Catalogue_EN.pdf", de: "fabricante" },
  'godox-tt685-ii': { gn: 60, zoom: 200, ref: null, gn35: null, ws: null, f2m: null, rango: "1/1–1/128", recarga: 2.6, k: null, fuente: "https://godox.com/Downloads/Godox_Photography_Lighting_Catalogue_EN.pdf", de: "fabricante" },
  'godox-v860-iii': { gn: 60, zoom: 200, ref: null, gn35: null, ws: 76, f2m: null, rango: null, recarga: 1.5, k: null, fuente: "https://godox.com/Downloads/Godox_Photography_Lighting_Catalogue_EN.pdf", de: "fabricante" },
  'godox-v1': { gn: null, zoom: null, ref: null, gn35: null, ws: 76, f2m: null, rango: null, recarga: 1.5, k: "5600±200", fuente: "https://godox.com/static/upload/file/20241031/1730366989936857.pdf", de: "fabricante" },
  'neewer-z760': { gn: 60, zoom: 200, ref: null, gn35: null, ws: 76, f2m: null, rango: "1/1–1/256", recarga: 1.5, k: "5600±200", fuente: "https://neewer.com/products/neewer-z760-n-ttl-camera-flash-speedlite-for-nikon-66603696", de: "fabricante" },
  'yongnuo-yn560-iv': { gn: 58, zoom: 105, ref: null, gn35: null, ws: null, f2m: null, rango: "1/1–1/128", recarga: 3, k: "5600", fuente: "https://www.bhphotovideo.com/c/product/1101196-REG/yongnuo_yn_560iv_yn560_iv_speedlite.html", de: "tienda" },
  'godox-ad200pro-ii': { gn: 52, zoom: null, ref: "cabeza H200 II a 35 mm", gn35: null, ws: 200, f2m: null, rango: "1/1–1/512", recarga: 1.8, k: "5800±200", fuente: "https://godox.com/product-b/Flash/AD200ProII.html", de: "fabricante" },
  'godox-ad300pro': { gn: null, zoom: null, ref: null, gn35: null, ws: 300, f2m: null, rango: "1/1–1/256 (9 pasos)", recarga: 1.5, k: null, fuente: "https://www.bhphotovideo.com/c/product/1578646-REG/godox_ad300pro_outdoor_flash.html", de: "tienda" },
  'godox-ad400pro': { gn: 72, zoom: null, ref: "reflector estándar", gn35: null, ws: 400, f2m: null, rango: "1/1–1/256", recarga: 0.9, k: "5600±200", fuente: "https://www.focuscamera.com/godox-ad400pro-witstro-all-in-one-outdoor-flash.html", de: "tienda" },
  'godox-ad600pro-ii': { gn: 87, zoom: null, ref: "reflector estándar", gn35: null, ws: 600, f2m: null, rango: "1/1–1/512", recarga: 0.9, k: "5800±200", fuente: "https://godox.com/product-b/Flash/AD600ProII.html", de: "fabricante" },
  'godox-sk400-ii': { gn: 65, zoom: null, ref: "reflector estándar", gn35: null, ws: 400, f2m: null, rango: "1/1–1/16", recarga: 1, k: "5600±200", fuente: "https://www.bhphotovideo.com/c/product/1341784-REG/godox_sk400ii_400w_monolight_studio", de: "tienda" },

});
