// Dibuja los íconos del catálogo con los modelos 3D: node miniaturas.mjs salida.rgba parte total  (lo llama miniaturas.sh)
import { writeFileSync } from 'node:fs';
import { cargar, dibujar } from './render.mjs';
import { crearModelo, entradas } from './lista-modelos.mjs';
const N = 96, [, , salida, parte, total] = process.argv, ctx = cargar(), l = entradas(ctx), F = ctx.LightingDiagramFormas.lentes, L = ctx.LightingDiagramEquipo.lentes;
// En el ícono la cámara lleva el lente más corto de su montura, para que se vea el cuerpo.
const corto = m => L.filter(x => x.montura === m).sort((a, b) => F[a.id].largo * F[a.id].dia - F[b.id].largo * F[b.id].dia)[0];
const mios = l.map((e, i) => [e, i]).filter(([, i]) => i % +total === +parte), buf = Buffer.alloc(mios.length * N * N * 4);
mios.forEach(([e], j) => { const x = e.clase === 'cam' ? Object.assign({}, e, { e: Object.assign({}, e.e, { lente: corto(e.e.montura).id }) }) : e, { g, vista } = crearModelo(ctx, x); buf.set(dibujar(ctx.THREE, g, N, Object.assign({ ss: 4, margen: .05 }, vista)), j * N * N * 4); });
writeFileSync(salida, buf); if (+parte === 0) writeFileSync(salida + '.json', JSON.stringify(l.map(e => e.clase + ':' + e.id)));
