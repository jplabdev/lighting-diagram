/*! lighting-diagram — muebles, set y props / furniture, set pieces and props. GPL-3.0. Genéricos, medidas típicas.
 * ancho × prof × alto en cm (huella en la planta y altura). La cara de arriba es la superficie donde se apoyan cosas.
 * familia decide la forma en 3D: mesa, asiento, respaldo (silla), sofa, caja, cilindro, estante, cama, plano, planta.
 * Medidas de los apple box: estándar de 20" × 12" (50,8 × 30,5 cm). */
LightingDiagramEquipo.agregar('muebles', ['id', 'marca', 'nombre', 'familia', 'ancho', 'prof', 'alto', 'grupo'], [
  // Mesas
  ['mesa-generica', 'Genérico', 'Mesa', 'mesa', 100, 70, 75, 'Mesas'],
  ['mesa-producto', 'Genérico', 'Mesa de producto con curva', 'mesa', 130, 70, 80, 'Mesas'],
  ['mesa-plegable', 'Genérico', 'Mesa plegable 180 cm', 'mesa', 180, 75, 74, 'Mesas'],
  ['mesa-centro', 'Genérico', 'Mesa de centro', 'mesa', 100, 55, 45, 'Mesas'],
  ['escritorio', 'Genérico', 'Escritorio', 'mesa', 140, 70, 75, 'Mesas'],
  ['mesa-alta', 'Genérico', 'Mesa alta / barra', 'mesa', 60, 60, 105, 'Mesas'],
  // Asientos
  ['taburete', 'Genérico', 'Taburete', 'cilindro', 40, 40, 65, 'Asientos'],
  ['taburete-alto', 'Genérico', 'Taburete alto', 'cilindro', 40, 40, 75, 'Asientos'],
  ['banco-pose', 'Genérico', 'Banco de pose', 'asiento', 90, 40, 45, 'Asientos'],
  ['silla', 'Genérico', 'Silla', 'respaldo', 45, 50, 45, 'Asientos'],
  ['sillon', 'Genérico', 'Sillón', 'sofa', 85, 85, 42, 'Asientos'],
  ['sofa-2', 'Genérico', 'Sofá de 2 plazas', 'sofa', 150, 85, 42, 'Asientos'],
  ['sofa-3', 'Genérico', 'Sofá de 3 plazas', 'sofa', 210, 90, 42, 'Asientos'],
  ['puf', 'Genérico', 'Puf', 'cilindro', 50, 50, 40, 'Asientos'],
  // Apple box y cubos (se apilan)
  ['apple-full', 'Genérico', 'Apple box completo (acostado)', 'caja', 50.8, 30.5, 20.3, 'Apple box'],
  ['apple-full-lado', 'Genérico', 'Apple box completo (de lado)', 'caja', 50.8, 20.3, 30.5, 'Apple box'],
  ['apple-full-pie', 'Genérico', 'Apple box completo (de pie)', 'caja', 30.5, 20.3, 50.8, 'Apple box'],
  ['apple-half', 'Genérico', 'Apple box ½', 'caja', 50.8, 30.5, 10.2, 'Apple box'],
  ['apple-quarter', 'Genérico', 'Apple box ¼', 'caja', 50.8, 30.5, 5.1, 'Apple box'],
  ['apple-pancake', 'Genérico', 'Apple box pancake', 'caja', 50.8, 30.5, 2.5, 'Apple box'],
  ['cubo-acrilico-30', 'Genérico', 'Cubo de acrílico 30 cm', 'caja', 30, 30, 30, 'Apple box'],
  // Pedestales
  ['plinto', 'Genérico', 'Plinto', 'caja', 50, 50, 90, 'Pedestales'],
  ['columna', 'Genérico', 'Columna', 'cilindro', 30, 30, 110, 'Pedestales'],
  ['pedestal-joyeria', 'Genérico', 'Pedestal de joyería', 'caja', 25, 25, 100, 'Pedestales'],
  ['base-giratoria', 'Genérico', 'Base giratoria', 'cilindro', 40, 40, 8, 'Pedestales'],
  // Guardado
  ['estante', 'Genérico', 'Estante', 'estante', 80, 35, 180, 'Guardado'],
  ['librero', 'Genérico', 'Librero', 'estante', 100, 30, 200, 'Guardado'],
  ['carrito-equipo', 'Genérico', 'Carrito de equipo', 'caja', 80, 50, 90, 'Guardado'],
  ['rack', 'Genérico', 'Rack', 'estante', 60, 40, 120, 'Guardado'],
  // Escenografía
  ['cama', 'Genérico', 'Cama matrimonial', 'cama', 140, 190, 50, 'Escenografía'],
  ['cortina', 'Genérico', 'Cortina', 'plano', 300, 10, 280, 'Escenografía'],
  ['planta-grande', 'Genérico', 'Planta grande', 'planta', 60, 60, 160, 'Escenografía'],
  ['espejo-cuerpo', 'Genérico', 'Espejo de cuerpo entero', 'plano', 60, 5, 170, 'Escenografía'],
  ['pared-falsa', 'Genérico', 'Pared falsa (flat)', 'plano', 240, 10, 240, 'Escenografía'],
  ['v-flat', 'Genérico', 'V-flat', 'plano', 120, 10, 240, 'Escenografía'],
  // Props de producto (medidas editables con «Tamaño»)
  ['botella', 'Genérico', 'Botella', 'cilindro', 8, 8, 30, 'Producto'],
  ['frasco', 'Genérico', 'Frasco', 'cilindro', 7, 7, 12, 'Producto'],
  ['taza', 'Genérico', 'Taza', 'cilindro', 9, 9, 10, 'Producto'],
  ['caja-producto', 'Genérico', 'Caja de producto', 'caja', 20, 15, 10, 'Producto'],
  ['zapato', 'Genérico', 'Zapato', 'caja', 30, 11, 12, 'Producto'],
  ['reloj', 'Genérico', 'Reloj', 'cilindro', 5, 5, 2, 'Producto'],
  ['figura-generica', 'Genérico', 'Figura genérica', 'caja', 20, 20, 40, 'Producto'],
]);
