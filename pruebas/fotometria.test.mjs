// Pruebas de la fotometría aproximada: números guía conocidos, ley del cuadrado inverso, tercios, LED y rebote.
// Approximate photometry tests. Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('../js/nucleo/fotometria.js', import.meta.url), 'utf8'), ctx);
const F = ctx.LightingDiagramFoto;
const AJ = { iso: 100, obturador: 125 };
const P = { x: 0, y: 0, z: 150 };
// Luz a d metros delante del punto, apuntándole (frente hacia −y = rot 0, la luz está en +y).
const luz = (d, extra) => Object.assign({ id: 1, x: 0, y: d * 100, z: 150, rot: 0, tilt: 0, clase: 'flash', potencia: 600, ang: 55, efic: 1 }, extra);
const N = l => Math.sqrt(F.energia(l, P, AJ));

test('estrobo de 600 Ws con reflector: GN ≈ 88 (f/22 a 4 m, f/11 a 8 m)', () => {
  assert.ok(Math.abs(N(luz(1)) - 88) < 1, `GN ${N(luz(1)).toFixed(1)}`);
  assert.equal(F.textoF(N(luz(4))), 'f/22');
});

test('cuadrado inverso: el doble de distancia, 2 pasos menos (la mitad del f/)', () => {
  assert.ok(Math.abs(N(luz(2)) / N(luz(4)) - 2) < 1e-9);
});

test('potencia: 1/4 es 2 pasos menos; ISO 400 son 2 pasos más', () => {
  assert.ok(Math.abs(N(luz(3)) / N(luz(3, { pasos: -2 })) - 2) < 1e-9);
  assert.ok(Math.abs(Math.sqrt(F.energia(luz(3), P, { iso: 400, obturador: 125 })) / N(luz(3)) - 2) < 1e-9);
});

test('el softbox pierde ~1,5 pasos frente al reflector estándar', () => {
  const pasos = 2 * Math.log2(N(luz(2)) / N(luz(2, { efic: F.EFICIENCIA.softbox, ang: 70 })));
  assert.ok(pasos > 1.4 && pasos < 2.3, `${pasos.toFixed(2)} pasos`);
});

test('fuera del eje: en el borde del haz, 1 paso menos; detrás, casi nada', () => {
  assert.ok(Math.abs(F.fueraDeEje(27.5, 55) - .5) < 1e-9);
  assert.ok(F.fueraDeEje(150, 55) < .01);
  const deEspaldas = N(luz(2, { rot: 180 }));
  assert.ok(deEspaldas < N(luz(2)) / 30, 'una luz que mira al otro lado casi no ilumina');
});

test('LED: Amaran 100d (130 W, COB) a 1 m ≈ 14 000 lux; f/ depende del obturador', () => {
  const led = luz(1, { clase: 'cont', potencia: 130, tipo: 'cob' });
  const lx = F.lux(led, P);
  assert.ok(lx > 12000 && lx < 16000, `${Math.round(lx)} lux`);
  const a125 = Math.sqrt(F.energia(led, P, { iso: 100, obturador: 125 })), a30 = Math.sqrt(F.energia(led, P, { iso: 100, obturador: 30 }));
  assert.ok(Math.abs(a30 / a125 - Math.sqrt(125 / 30)) < 1e-9);
});

test('lectura: dos luces suman energía; proporción y pasos entre principal y relleno', () => {
  const clave = luz(2, { id: 'k' }), relleno = luz(2, { id: 'r', pasos: -2 });
  const l = F.lectura([clave, relleno], P, AJ, null);
  assert.equal(l.clave, 'k'); assert.equal(l.relleno, 'r');
  assert.ok(Math.abs(l.pasos - 2) < 1e-9 && Math.abs(l.proporcion - 4) < 1e-9);
  assert.ok(Math.abs(l.total - Math.sqrt(N(clave) ** 2 + N(relleno) ** 2)) < 1e-9);
});

test('domo del fotómetro hacia la cámara: una luz de contra casi no cuenta en el total', () => {
  const camara = { x: 0, y: 300, z: 150 };
  const frente = luz(2, { id: 'f' }), contra = Object.assign(luz(2, { id: 'c' }), { y: -200, rot: 180 });
  const l = F.lectura([frente, contra], P, AJ, camara);
  assert.ok(Math.abs(l.total - N(frente)) / N(frente) < .01, 'el total es casi solo la de frente');
  assert.ok(l.porLuz.find(x => x.id === 'c').N > 10, 'pero la lectura de la contra (apuntando a ella) sí aparece');
});

test('rebote: un reflector frente a una luz devuelve algo de relleno, menos que la luz', () => {
  const l1 = Object.assign(luz(2, { id: 'k' }), { x: -200, y: 0, rot: 90 }); // a la izquierda, apunta a +x (al modelo y más allá)
  const refl = { id: 'r', x: 150, y: 0, z: 150, rot: -90, radio: 56, albedo: .7 };   // a la derecha, mirando a −x
  const l = F.lectura([l1], P, AJ, null, [refl]);
  const nr = l.rebotes[0].N, nk = l.porLuz[0].N;
  assert.ok(nr > 0 && nr < nk, `rebote f/${nr.toFixed(1)} < luz f/${nk.toFixed(1)}`);
});

test('textos: f/ en tercios, potencia 1/8 y porcentaje, Kelvin a color', () => {
  assert.equal(F.textoF(5.6), 'f/5,6'); assert.equal(F.textoF(6.3), 'f/5,6 +⅓'); assert.equal(F.textoF(7.1), 'f/8 −⅓'); assert.equal(F.textoF(0), '—');
  assert.equal(F.textoPotencia(-3, 'flash'), '1/8'); assert.equal(F.textoPotencia(-3 + 1 / 3, 'flash'), '1/8 +⅓'); assert.equal(F.textoPotencia(-1, 'cont'), '50 %');
  assert.match(F.kelvinAHex(3200), /^#ff[a-f0-9]{4}$/); assert.equal(F.kelvinAHex(6600).slice(0, 3), '#ff');
  assert.ok(parseInt(F.kelvinAHex(9000).slice(5), 16) === 255, 'luz fría: azul al máximo');
});

// ---- 1.0: número guía de la ficha del fabricante ----
test('ficha: GN a 35 mm del fabricante si lo da; si no, el máximo × 0,57 marcado como estimado', () => {
  assert.equal(F.gnDeFicha({ gn: 55, zoom: 200, gn35: 34.5 }).gn, 34.5);
  const e = F.gnDeFicha({ gn: 60, zoom: 200 });
  assert.equal(e.estimado, true); assert.ok(Math.abs(e.gn - 34.2) < .01); assert.match(e.texto, /estimado/);
  const s = F.gnDeFicha({ gn: 87, ref: 'reflector estándar' });
  assert.equal(s.gn, 87); assert.equal(s.estimado, false); assert.match(s.texto, /reflector estándar/);
  assert.equal(F.gnDeFicha({ gn: null, ws: 250 }), null);
  assert.equal(F.gnDeFicha(null), null);
});

test('ficha: la razón 0,57 sale de las tablas publicadas (Nikon, Sony, Nissin)', () => {
  const pares = [[34.5, 55], [30, 60], [26, 46], [47, 80]];
  const media = pares.reduce((s, [a, b]) => s + a / b, 0) / pares.length;
  assert.ok(Math.abs(media - F.RAZON_35) < .01, media.toFixed(3));
});

test('ficha: con GN de la ficha la lectura es GN/d; sin ficha sigue con 3,6·√Ws', () => {
  assert.ok(Math.abs(N(luz(1, { gn: 87 })) - 87) < 1e-9, 'AD600Pro: GN 87 a 1 m');
  assert.equal(F.textoF(N(luz(4, { gn: 87 }))), 'f/22');
  // El AD600Pro II y su fórmula vieja coinciden: 3,6 · √600 ≈ 88.
  assert.ok(Math.abs(N(luz(1)) - 87) < 2);
});

test('modificadores: los pasos que pierden según las fuentes', () => {
  const pasos = k => -Math.log2(F.EFICIENCIA[k]);
  assert.ok(Math.abs(pasos('octa') - 1) < .01); assert.ok(Math.abs(pasos('grid') - .51) < .02);
  assert.ok(Math.abs(pasos('fresnel') - 1) < .01); assert.ok(pasos('softbox') > 1.4 && pasos('softbox') < 1.6);
  assert.equal(F.deperdida(1), .5); assert.equal(F.deperdida(0), 1);
});
