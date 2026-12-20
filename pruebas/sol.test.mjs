// Luz natural: posición del sol (js/nucleo/sol.js), salida y puesta, y el sol que entra por una ventana (planta y 3D).
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(leer('js/nucleo/sol.js'), ctx);
const S = ctx.LightingDiagramSol;
const cerca = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m}: ${a} contra ${b}`);

test('posición: el caso de prueba de SunCalc (5-mar-2013, 50,5° N 30,5° E)', () => {
  // SunCalc: azimut −2,5003 rad desde el sur = 36,74° desde el norte; altura −0,7000 rad = −40,11°.
  const p = S.posicion(new Date('2013-03-05T00:00:00Z'), 50.5, 30.5);
  cerca(p.azimut, 36.74, .05, 'azimut'); cerca(p.altura, -40.11, .05, 'altura');
});

test('posición: mediodía del equinoccio en el ecuador, casi vertical; solsticios en el trópico de Cáncer', () => {
  // 20-mar-2026 a las 12:07 solares en lon 0: sol casi en el cenit.
  cerca(S.posicion(new Date('2026-03-20T12:07:00Z'), 0, 0).altura, 90, 1.5, 'equinoccio');
  // 21-jun a mediodía solar en 23,44° N: el sol en el cenit (±1°); 21-dic: 90 − 46,9 ≈ 43°.
  cerca(S.posicion(new Date('2026-06-21T12:02:00Z'), 23.44, 0).altura, 90, 1, 'junio');
  cerca(S.posicion(new Date('2026-12-21T11:58:00Z'), 23.44, 0).altura, 43.1, 1, 'diciembre');
});

test('día: salida y puesta en el hemisferio norte en diciembre, y noche polar', () => {
  // 21-dic-2026 en 25,87° N −97,5° (UTC−6): salida ~07:13 y puesta ~17:44 (hora estándar).
  const d = S.dia('2026-12-21', 25.87, -97.5, -6);
  assert.match(d.salida, /^07:1\d$/); assert.match(d.puesta, /^17:4\d$/);
  assert.ok(d.doradaTarde < d.puesta && d.doradaManana > d.salida, 'la hora dorada queda dentro del día');
  const polar = S.dia('2026-12-21', 80, 15, 1); assert.equal(polar.salida, null); assert.equal(polar.puesta, null);
});

test('rayos en la planta: con el norte arriba, el sol del sur ilumina hacia arriba de la planta', () => {
  const r = S.rayos({ azimut: 180, altura: 30 }, 0);
  cerca(r.x, 0, 1e-9, 'x'); assert.ok(r.y < 0, 'viajan hacia −y (al norte)'); assert.ok(r.z < 0, 'bajan');
  cerca(Math.hypot(r.x, r.y, r.z), 1, 1e-9, 'unitario');
  // Girar el norte 90° (el norte a la derecha) gira los rayos igual.
  const g = S.rayos({ azimut: 180, altura: 30 }, 90); assert.ok(g.x > .8 && Math.abs(g.y) < 1e-9, 'con el norte a la derecha, los rayos del sur van a la derecha');
});

test('ventana: entra sol solo si los rayos van hacia adentro y el sol está arriba; mancha en el piso', () => {
  // Ventana en la pared de abajo (y = 800) mirando hacia adentro (−y, rot 0). Sol del sur a 30°: entra.
  const v = { x: 300, y: 800, z: 150, rot: 0, ancho: 140 }, r = S.rayos({ azimut: 180, altura: 30 }, 0);
  assert.ok(S.entra(v, r));
  const m = S.parche(v, r);
  assert.equal(m.length, 4); assert.ok(m.every(p => p.y < 800), 'la mancha queda adentro');
  // La orilla de abajo del vidrio (85 cm) cae a 85 / tan 30° ≈ 147 cm de la pared.
  cerca(800 - m[0].y, 85 / Math.tan(30 * Math.PI / 180), .5, 'distancia de la mancha');
  assert.ok(!S.entra(v, S.rayos({ azimut: 0, altura: 30 }, 0)), 'sol del norte: no entra');
  assert.ok(!S.entra(v, S.rayos({ azimut: 180, altura: -5 }, 0)), 'de noche: no entra');
  // Un punto en el haz y uno fuera.
  assert.ok(S.enHaz({ x: 300, y: 650, z: 60 }, v, r)); assert.ok(!S.enHaz({ x: 600, y: 650, z: 60 }, v, r)); assert.ok(!S.enHaz({ x: 300, y: 900, z: 60 }, v, r));
});

test('luz: sol directo fuerte al mediodía y nada de noche; color cálido con el sol bajo', () => {
  assert.ok(S.luxDirecto(70) > 60000 && S.luxDirecto(70) < 90000); assert.equal(S.luxDirecto(-1), 0);
  assert.ok(S.luxDirecto(5) < S.luxDirecto(30));
  assert.ok(S.kelvinSol(3) < 3500 && S.kelvinSol(60) >= 5500); assert.ok(S.cielo(-10) < .05 && S.cielo(60) > .8);
  assert.equal(S.rumbo(225), 'el suroeste'); assert.equal(S.rumbo(359), 'el norte');
});

test('3D: el sol por la ventana es un reflector afuera, alineado con los rayos, solo en «Luz: del set»', () => {
  const c3 = { console }; c3.window = c3; c3.self = c3; vm.createContext(c3);
  for (const f of ['vendor/three.min.js', 'js/vista3d/escena.js']) vm.runInContext(leer(f), c3, { filename: f });
  const doc = { version: 2, sala: { ancho: 600, largo: 800, alto: 300 }, items: [{ id: 1, type: 'window', x: 300, y: 790, z: 150, rot: 0, tilt: 0, s: 1.2, beam: true, len: 300 }] };
  const r = S.rayos({ azimut: 180, altura: 30 }, 0);
  const g = c3.LightingDiagram3D.construir(c3.THREE, doc, () => ({ figura: 'window', color: '#6fb3e8', haz: { ang: 80 }, hit: [86, 13], ancho: 172, sol: { dir: [r.x, r.z, r.y], color: '#fff1dd', rel: 1, dist: 250 } }));
  const sol = []; g.traverse(o => { if (o.isSpotLight && o.userData.sol) sol.push(o); });
  assert.equal(sol.length, 1);
  const L = sol[0]; assert.ok(L.userData.luzSet && L.castShadow);
  assert.ok(L.position.y > 150 && L.position.z > 790, 'afuera y arriba, del lado de donde viene el sol');
  const hacia = L.target.position.clone().sub(L.position).normalize();
  assert.ok(Math.abs(hacia.x - r.x) < 1e-6 && Math.abs(hacia.y - r.z) < 1e-6 && Math.abs(hacia.z - r.y) < 1e-6, 'sigue los rayos');
});

test('editor: la luz natural se guarda con el esquema y se ve en la planta, el fotómetro y el 3D', () => {
  const ed = leer('js/editor.js'), html = leer('index.html');
  assert.ok(html.indexOf('js/nucleo/sol.js') < html.indexOf('js/editor.js'));
  for (const id of ['n-on', 'n-fecha', 'n-hora', 'n-lat', 'n-lon', 'n-utc', 'n-norte', 'n-aqui', 'o-natural']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(ed, /out\.natural = limpiarNatural\(src\.natural\)/, 'cleanDoc lo conserva y lo valida');
  assert.match(ed, /concat\(lucesSol\(puntoModelo\(\)\)\)/, 'el fotómetro cuenta el sol en la cara');
  assert.match(ed, /o\.sol = solVentana3d\(it, sol\)/);
});

test('3D: la mancha de sol tiene la forma de la ventana y su rebote es solo lo que entra por ella', () => {
  const c3 = { console }; c3.window = c3; c3.self = c3; vm.createContext(c3);
  for (const f of ['vendor/three.min.js', 'js/vista3d/realista.js', 'js/vista3d/escena.js']) vm.runInContext(leer(f), c3, { filename: f });
  const T = c3.THREE, doc = { version: 2, sala: { ancho: 600, largo: 800, alto: 300 }, items: [{ id: 1, type: 'window', x: 20, y: 430, z: 150, rot: 90, tilt: 0, s: 1.2 }] };
  const r = S.rayos({ azimut: 231, altura: 30 }, 0), v = { x: 20, y: 430, z: 150, rot: 90, ancho: 168 };
  const g = c3.LightingDiagram3D.construir(T, doc, () => ({ figura: 'window', color: '#6fb3e8', haz: { ang: 80 }, hit: [84, 13], ancho: 168, sol: { dir: [r.x, r.z, r.y], color: '#fff1dd', rel: 1, dist: 250 } })); g.updateMatrixWorld(true);
  let L; g.traverse(o => { if (o.userData.sol) L = o; }); assert.ok(L.map, 'lleva la silueta de la ventana');
  // Se mira la silueta desde el sol en puntos del piso: adentro de la mancha de la planta hay luz y afuera no.
  L.shadow.updateMatrices(L); const { data, width: n } = L.map.image;
  const luz = p => { const q = new T.Vector4(p.x, 0, p.y, 1).applyMatrix4(L.shadow.matrix), x = Math.floor(q.x / q.w * n), y = Math.floor(q.y / q.w * n); return x < 0 || y < 0 || x >= n || y >= n ? 0 : data[(y * n + x) * 4]; };
  const pts = S.parche(v, r), med = { x: pts.reduce((a, p) => a + p.x, 0) / 4, y: pts.reduce((a, p) => a + p.y, 0) / 4 }, hacia = (p, k) => ({ x: med.x + (p.x - med.x) * k, y: med.y + (p.y - med.y) * k });
  assert.equal(luz(med), 255); for (const p of pts) { assert.equal(luz(hacia(p, .85)), 255, 'adentro'); assert.equal(luz(hacia(p, 1.15)), 0, 'afuera'); }
  // La orilla baja en rampa pareja: en una fila o columna siempre hay tonos intermedios (sin dientes de sierra en el piso).
  let bordes = 0, secos = 0; for (let y = 0; y < n; y++) for (let x = 1; x < n; x++) { const a = data[(y * n + x - 1) * 4], b = data[(y * n + x) * 4]; if (a !== b) bordes++; if (Math.abs(a - b) > 130) secos++; }
  assert.ok(bordes > 0); assert.equal(secos, 0, 'saltos de golpe en la orilla: ' + secos);
  const Re = c3.LightingDiagramRealista, so = Re.crearSorteo(T), total = so.preparar(g, doc.sala);
  const E = L.intensity / L.position.distanceToSquared(new T.Vector3(20, 150, 430)), area = 168 * 130 * Math.abs(r.x); assert.ok(Math.abs(total / (E * area) - 1) < .05, 'flujo por el vidrio');
  for (let i = 0; i < 40; i++) { const m = so.muestra(i); if (m) assert.ok(m.p.x >= 0 && m.p.x <= 600 && m.p.y >= 0 && m.p.y <= 300 && m.p.z >= 0 && m.p.z <= 800, 'rebota adentro'); }
});
