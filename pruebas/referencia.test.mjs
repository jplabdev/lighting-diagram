// Esquema desde una foto de referencia (js/nucleo/referencia.js): fotos sintéticas de una cara-esfera con luz conocida.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('js/nucleo/referencia.js', raiz), 'utf8'), ctx);
const R = ctx.LightingDiagramReferencia;

/**
 * Foto de prueba: cara (esfera mate) de radio 60 px en una imagen de 240 × 300, luz principal desde (az, el).
 * dura: borde de sombra nítido (luz chica); suave: la luz «envuelve» y las sombras propias se difuminan.
 * relleno: luz pareja que levanta la sombra. fondo: brillo del fondo. contra: borde claro a la izquierda (−1) o derecha (1).
 */
export function foto({ az = 45, el = 25, dura = true, relleno = .02, fondo = .03, contra = 0 } = {}) {
  const w = 240, h = 300, cx = 120, cy = 130, r = 60, lum = new Float32Array(w * h).fill(fondo);
  const a = az * Math.PI / 180, e = el * Math.PI / 180, L = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  const envolver = dura ? 0 : .7, ancho = dura ? .02 : .35; // ancho: qué tan gradual es el borde de la sombra de la nariz
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (x - cx) / r, ny = -(y - cy) / r, q = nx * nx + ny * ny;
    if (q > 1) continue;
    const nz = Math.sqrt(1 - q), d = nx * L[0] + ny * L[1] + nz * L[2];
    let i = .8 * Math.max(0, (d + envolver) / (1 + envolver));
    // Sombra de la «nariz»: una franja del lado contrario a la luz, con borde nítido o difuso.
    const s = Math.sign(L[0]) || 1, u = -s * nx;
    const sig = t => 1 / (1 + Math.exp(-t / ancho));
    if (Math.abs(L[0]) > .2) i *= 1 - .7 * sig(u - .05) * sig(.4 - u) * sig(ny + .35) * sig(.05 - ny);
    i += relleno;
    if (contra && Math.sign(nx) === contra && q > .88 * .88) i = Math.max(i, .9);
    lum[y * w + x] = Math.min(1, i);
  }
  return { lum, w, h, cara: { x: cx, y: cy, r } };
}
const ver = o => { const f = foto(o); return R.analizar(f.lum, f.w, f.h, f.cara); };

test('de dónde viene la luz: lado y ángulo a ±15°', () => {
  for (const [az, el] of [[45, 25], [-45, 25], [70, 10], [-25, 30], [0, 35], [90, 0]]) {
    const a = ver({ az, el, relleno: .03 });
    assert.ok(Math.abs(a.az - az) <= 15, `az ${az}: salió ${a.az}`);
    assert.ok(Math.abs(a.el - el) <= 15, `el ${el}: salió ${a.el}`);
  }
});

test('contraste: sin relleno es alto; con mucho relleno, bajo', () => {
  const sin = ver({ relleno: .005 }), con = ver({ relleno: .5 });
  assert.ok(sin.pasos >= 3, 'sin relleno ' + sin.pasos);
  assert.ok(con.pasos < 1.6, 'con relleno ' + con.pasos);
  assert.equal(R.proponer(sin).relleno, 'ninguno'); assert.equal(R.proponer(con).relleno, 'luz');
});

test('dureza: bordes nítidos = dura; difusos = suave', () => {
  const d = ver({ dura: true, relleno: .05 }), s = ver({ dura: false, relleno: .05 });
  assert.ok(d.indiceDureza > s.indiceDureza, `${d.indiceDureza} > ${s.indiceDureza}`);
  assert.equal(d.dureza, 'dura'); assert.equal(s.dureza, 'suave');
});

test('fondo claro u oscuro, y contraluces de cada lado', () => {
  assert.equal(ver({ fondo: .7 }).fondo, 'claro'); assert.equal(ver({ fondo: .01 }).fondo, 'oscuro');
  const c = ver({ contra: -1, az: 50 });
  assert.equal(c.contras.izq, true); assert.equal(c.contras.der, false);
  assert.deepEqual({ ...ver({ az: 50 }).contras }, { izq: false, der: false });
});

test('propuesta: patrón con nombre y luces colocadas apuntando a la cara', () => {
  assert.match(R.patron(45, 25), /Rembrandt/); assert.match(R.patron(0, 35), /mariposa/); assert.match(R.patron(-90, 0), /dividida/);
  const p = R.proponer(ver({ az: 45, el: 25, fondo: .8 }));
  assert.ok(p.fondo); assert.ok(p.texto.length >= 4);
  // Luz a la derecha de la foto (az +): en la planta, a la derecha (+x) del modelo y hacia la cámara (+y).
  const k = R.colocar(45, 25, 150, 300, 400, 150);
  assert.ok(k.x > 300 && k.y > 400 && k.z > 150); assert.equal(k.rot, -45); assert.equal(k.tilt, -25);
  // rot = −az apunta a la cara: frente(rot) = (sen rot, −cos rot) va de la luz al modelo.
  const f = [Math.sin(k.rot * Math.PI / 180), -Math.cos(k.rot * Math.PI / 180)], v = [300 - k.x, 400 - k.y], n = Math.hypot(...v);
  assert.ok(Math.abs(f[0] - v[0] / n) < .02 && Math.abs(f[1] - v[1] / n) < .02);
});

test('luminancia lineal de sRGB', () => {
  assert.equal(R.luminancia(0, 0, 0), 0); assert.ok(Math.abs(R.luminancia(255, 255, 255) - 1) < 1e-9);
  assert.ok(Math.abs(R.luminancia(119, 119, 119) - .184) < .01, 'gris medio ≈ 18 %');
});

test('editor: la foto se lee en el equipo, se puede corregir y arma el esquema con las luces de la propuesta', () => {
  const leer = p => readFileSync(new URL(p, raiz), 'utf8'), html = leer('index.html'), ed = leer('js/editor.js');
  assert.ok(html.indexOf('js/nucleo/referencia.js') < html.indexOf('js/editor.js'));
  for (const id of ['b-referencia', 'referencia', 'ref-archivo', 'ref-lienzo', 'ref-radio', 'ref-az', 'ref-el', 'ref-dureza', 'ref-relleno', 'ref-fondo', 'ref-contra-izq', 'ref-contra-der', 'ref-crear']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /no se guarda ni se sube/);
  assert.doesNotMatch(ed.slice(ed.indexOf('Esquema desde una foto'), ed.indexOf('Plan de tomas: cámara')), /fetch\(|localStorage\.setItem/, 'la foto no sale del equipo ni se guarda');
  for (const m of ['gen-octa-120', 'gen-softbox-60x90', 'gen-reflector-18', 'gen-strip-30x120']) assert.ok(readFileSync(new URL('equipo/modificadores.js', raiz), 'utf8').includes(`'${m}'`), m);
});

test('plantillas de patrones clásicos: la luz principal está donde dice su nombre y apunta a la cara', () => {
  const c = {}; c.window = c; vm.createContext(c); vm.runInContext(readFileSync(new URL('js/plantillas.js', raiz), 'utf8'), c);
  const esperado = { rembrandt: /Rembrandt/, mariposa: /mariposa/, loop: /loop/, split: /dividida/, clamshell: /mariposa/ };
  for (const [id, patron] of Object.entries(esperado)) {
    const p = c.LightingDiagramPlantillas.find(x => x.id === id); assert.ok(p, id); assert.equal(p.grupo, 'Patrones clásicos');
    const d = p.doc(), m = d.items.find(i => i.type === 'subject'), k = d.items.find(i => i.type === 'strobe');
    const cara = { x: m.x, y: m.y, z: 156 }, dx = k.x - cara.x, dy = k.y - cara.y, h = Math.hypot(dx, dy);
    const az = Math.atan2(dx, dy) * 180 / Math.PI, el = Math.atan2(k.z - cara.z, h) * 180 / Math.PI;
    assert.match(R.patron(az, el), patron, `${id}: az ${az.toFixed(0)} el ${el.toFixed(0)}`);
    // Apunta a la cara: el frente (rot, tilt) va de la luz a la cara, a menos de 3°.
    const r = k.rot * Math.PI / 180, t = (k.tilt || 0) * Math.PI / 180, f = [Math.sin(r) * Math.cos(t), -Math.cos(r) * Math.cos(t), Math.sin(t)];
    const v = [cara.x - k.x, cara.y - k.y, cara.z - k.z], n = Math.hypot(...v), ang = Math.acos(Math.min(1, (f[0] * v[0] + f[1] * v[1] + f[2] * v[2]) / n)) * 180 / Math.PI;
    assert.ok(ang < 3, `${id}: se desvía ${ang.toFixed(1)}°`);
  }
});

// Cara con pelo oscuro a los lados y cejas, a colores, sobre una pared clara (como un retrato real).
function retrato(esc = 1, az = 30) {
  const w = 240 * esc, h = 300 * esc, cx = 120 * esc, cy = 130 * esc, r = 60 * esc, d = new Uint8ClampedArray(w * h * 4), s = v => { v = Math.min(1, Math.max(0, v)); return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055); };
  const a = az * Math.PI / 180, L = [Math.sin(a) * .9, .43, Math.cos(a) * .9];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (x - cx) / r, ny = -(y - cy) / r, q = nx * nx + ny * ny; let c = [.7, .62, .58];
    if (Math.abs(nx) < 1.25 && ny > -1.6 && ny < 1.1) c = [.035, .017, .008];
    if ((nx / .72) ** 2 + (ny / .92) ** 2 < 1) { const i = .25 + .6 * Math.max(0, nx * L[0] + ny * L[1] + Math.sqrt(Math.max(0, 1 - q)) * L[2]); c = [.75 * i, .45 * i, .32 * i]; if (Math.abs(ny - .3) < .05 && Math.abs(Math.abs(nx) - .3) < .2) c = [.03, .018, .012]; }
    const k = (y * w + x) * 4; d[k] = s(c[0]); d[k + 1] = s(c[1]); d[k + 2] = s(c[2]); d[k + 3] = 255;
  }
  return { d, w, h, cara: { x: cx, y: cy, r } };
}
test('retrato a colores: el pelo y las cejas no cuentan como sombra', () => {
  const f = retrato(), lum = R.deRgba(f.d, f.w, f.h), m = R.piel(f.d, f.w, f.h, f.cara), a = R.analizar(lum, f.w, f.h, f.cara, m);
  assert.equal(m[130 * 240 + 120], 1, 'la nariz es piel'); assert.equal(m[130 * 240 + 120 + 55], 0, 'el pelo no');
  assert.ok(a.pasos < 2, 'contraste de la piel, no del pelo: ' + a.pasos); assert.ok(Math.abs(a.az - 30) <= 15, 'az ' + a.az);
  assert.deepEqual({ ...a.contras }, { izq: false, der: false }, 'una pared clara no es contraluz'); assert.notEqual(a.dureza, 'dura');
});
test('la lectura no depende del tamaño de la foto', () => {
  const l = e => { const f = retrato(e); return R.analizar(R.deRgba(f.d, f.w, f.h), f.w, f.h, f.cara, R.piel(f.d, f.w, f.h, f.cara)); }, a = l(1), b = l(3);
  assert.ok(Math.abs(a.pasos - b.pasos) <= .3, a.pasos + ' y ' + b.pasos); assert.equal(a.dureza, b.dureza); assert.ok(Math.abs(a.az - b.az) <= 4);
});
test('editor: al leer la foto se descarta lo que no es piel', () => assert.match(readFileSync(new URL('js/editor.js', raiz), 'utf8'), /RF\.analizar\(ref\.lum, ref\.w, ref\.h, ref\.cara, RF\.piel\(/));
