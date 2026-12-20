// Hoja de revisión: node herramientas/hoja.mjs salida.rgba tam columnas clase id id id…  (o «clase *» para todos)
import { writeFileSync } from 'node:fs';
import { cargar, dibujar } from './render.mjs';
import { crearModelo, entradas } from './lista-modelos.mjs';
const [, , salida, tam, cols, clase, ...ids] = process.argv, n = +tam, C = +cols, ctx = cargar();
const lista = entradas(ctx).filter(e => (clase === '*' || e.clase === clase) && (!ids.length || ids.includes('*') || ids.includes(e.id)));
const filas = Math.ceil(lista.length / C), W = n * C, buf = Buffer.alloc(W * n * filas * 4); let maxT = 0, quien = '';
lista.forEach((e, i) => { const { g, vista } = crearModelo(ctx, e), px = dibujar(ctx.THREE, g, n, Object.assign({ ss: 2 }, vista)); if (px.triangulos > maxT) { maxT = px.triangulos; quien = e.id; } const x = (i % C) * n, y = Math.floor(i / C) * n; for (let f = 0; f < n; f++) buf.set(px.subarray(f * n * 4, (f + 1) * n * 4), ((y + f) * W + x) * 4); });
writeFileSync(salida, buf); console.log(`${W} ${n * filas}`); console.error(lista.length, 'modelos · máx', maxT, 'triángulos', quien); console.error(lista.map(e => e.id).join(' '));
