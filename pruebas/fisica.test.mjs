// Física del set: choques, gravedad, estabilidad y luz tapada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = {}; ctx.window = ctx; vm.createContext(ctx); for (const f of ['js/nucleo/apilado.js', 'js/nucleo/fisica.js']) vm.runInContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
const { LightingDiagramFisica: F, LightingDiagramApilado: A } = ctx, yo = (x = 0, y = 0) => [F.circulo(x, y, 20, 0, 170)];
const libre = (m, x, y, v) => !F.empuje(F.circulo(x + m.dx, y + m.dy, 19.5, 0, 170), v);

test('topa con una pared falsa y no la atraviesa, aunque el movimiento sea enorme', () => { const v = F.caja(200, 0, 0, 10, 400, 0, 240), m = F.mover(yo(), 5000, 0, [{ id: 9, vols: [v] }]); assert.ok(m.dx > 170 && m.dx < 176, m.dx); assert.deepEqual([...m.toca], [9]); });
test('resbala a lo largo de lo que toca', () => { const v = F.caja(200, 0, 0, 10, 4000, 0, 240), m = F.mover(yo(), 300, 120, [{ id: 1, vols: [v] }]); assert.ok(m.dx < 176 && m.dy > 115, `${m.dx}, ${m.dy}`); });
test('rodea a una persona sin encimarse y no se sale de la sala', () => { const v = F.circulo(80, 4, 20, 0, 170); for (const dy of [-30, 0, 12, 40]) { const m = F.mover(yo(), 200, dy, [{ id: 1, vols: [v] }]); assert.ok(libre(m, 0, 0, v)); } const m = F.mover(yo(50, 50), -400, 900, [], { ancho: 600, largo: 600 }); assert.ok(Math.abs(m.dx + 30) < .1 && m.dy <= 530.1); });
test('pasa por debajo si las alturas no se tocan, y lo ya encimado se puede separar', () => { const arriba = F.caja(100, 0, 0, 60, 60, 200, 230); assert.equal(Math.round(F.mover(yo(), 200, 0, [{ id: 1, vols: [arriba] }]).dx), 200); assert.equal(Math.round(F.mover(yo(), 90, 0, [{ id: 1, vols: [F.circulo(5, 0, 20, 0, 170)] }]).dx), 90); });
test('gravedad: lo que se queda sin mueble cae al piso o a lo que tenga debajo', () => {
  const D = { 1: { ancho: 100, prof: 70, alto: 75 }, 2: { ancho: 30, prof: 30, alto: 20 } }, dims = it => D[it.id] || null, items = [{ id: 1, x: 0, y: 0, z: 0, rot: 0 }, { id: 2, x: 10, y: 0, z: 75, rot: 0, padre: 1 }, { id: 3, x: 10, y: 0, z: 95, rot: 0, padre: 2 }], base = () => 0, piso = () => 0;
  assert.deepEqual([...F.asentar(items, dims, A, base, piso)], []); items[0].x = 300; assert.deepEqual([...F.asentar(items, dims, A, base, piso)], [2, 3].filter(i => i === 2)); assert.equal(items[1].z, 0);
  const sin = [{ id: 3, x: 0, y: 0, z: 95, rot: 0, padre: 77 }]; assert.deepEqual([...F.asentar(sin, dims, A, base, piso)], [3]); assert.equal(sin[0].padre, null); assert.equal(sin[0].z, 0);
});
test('caída: empieza arriba, nunca cruza el piso y termina', () => { let fin = 0; for (let t = 0; t < 2; t += .005) { const h = F.caida(75, t); if (h == null) { fin = t; break; } assert.ok(h >= -1e-9 && h <= 75); } assert.ok(fin > .35 && fin < .8, fin); assert.equal(F.caida(75, 0), 75); });
test('estabilidad: avisa con boom y con mucho peso arriba; un flash en pie normal está firme', () => {
  const e = (soporte, alto, kg, area) => F.estabilidad({ soporte, alto, kg, area }); assert.equal(e('pie', 170, 1, .1).nivel, 0); assert.equal(e('tripode', 150, 1.6).nivel, 0); assert.equal(e('techo', 250, 8, 2).nivel, 0); const b = e('boom', 200, 3.2, 1); assert.ok(b.nivel === 2 && b.contrapeso >= 5 && b.contrapeso <= 6 && /contrapeso/.test(b.texto)); assert.ok(e('pie', 290, 5, 1.4).nivel >= 1); assert.ok(e('pie', 290, 5, 1.4).saco >= e('pie', 260, 3, 1).saco);
  const p = F.peso({ tipo: 'strobe', potencia: 600 }, { tipo: 'octa', ancho: 120, alto: 120 }); assert.ok(p.total > 4 && p.total < 5.5, p.total);
});
test('luz tapada: nada, en parte o del todo', () => { const l = { x: 0, y: 0, z: 180, rot: 90, tilt: 0, ancho: 100, alto: 100 }, c = { x: 300, y: 0, z: 150 }; assert.equal(F.visible(l, c, []), 1); assert.equal(F.visible(l, c, [F.caja(150, 200, 0, 10, 50, 0, 240)]), 1); assert.equal(F.visible(l, c, [F.caja(150, 0, 0, 10, 300, 0, 240)]), 0); const p = F.visible(l, c, [F.caja(150, 0, 0, 10, 300, 0, 160)]); assert.ok(p > .2 && p < .9, p); });
