// Pruebas de la escena 3D sin GPU: se arma con three.js en node y se revisan posiciones y medidas.
// 3D scene tests without a GPU: built with three.js in node; positions and sizes are checked.
// Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const ctx = { console }; ctx.window = ctx; ctx.self = ctx;
vm.createContext(ctx);
for (const f of ['vendor/three.min.js', 'js/vista3d/escena.js']) vm.runInContext(readFileSync(new URL(f, raiz), 'utf8'), ctx, { filename: f });
const { THREE, LightingDiagram3D: V } = ctx;

const sala = { ancho: 600, largo: 800, alto: 300 };
const it = (id, type, extra) => Object.assign({ id, type, x: 300, y: 400, z: 0, rot: 0, tilt: 0, s: 1.4, beam: true, len: 300 }, extra);
const INFO = {
  flash: { figura: 'flash', color: '#f2a900', haz: { ang: 40 }, hit: [25, 36] },
  softbox: { figura: 'softbox', color: '#ffffff', haz: { ang: 65 }, hit: [70, 59] },
  tube: { figura: 'tube', color: '#b44cf0', haz: { ang: 190 }, hit: [60, 12] },
  omni: { figura: 'strobe', color: '#ff0000', haz: { ang: 360, omni: true }, hit: [20, 20] },
  camera: { figura: 'camera', fov: 40, hit: [39, 42] },
  subject: { figura: 'subject', hit: [42, 34] },
  bg: { figura: 'bg', hit: [158, 12] },
  table: { figura: 'mueble', mueble: { ancho: 100, prof: 70, alto: 75, familia: 'mesa' }, hit: [50, 35] },
  reflector: { figura: 'reflector', mitad: 56, hit: [59, 17] },
  diffuser: { figura: 'diffuser', mitad: 56, hit: [59, 14] },
  window: { figura: 'window', color: '#6fb3e8', haz: { ang: 80 }, hit: [86, 13], ancho: 172 },
  note: { figura: 'note', hit: [45, 17] },
  object: { figura: 'object', hit: [30, 20] },
};
const tipos = Object.keys(INFO);
const doc = { version: 2, sala, items: tipos.map((t, i) => it(i + 1, t, { z: ['flash', 'softbox', 'omni', 'tube', 'window'].includes(t) ? 170 : t === 'camera' ? 150 : t === 'reflector' || t === 'diffuser' ? 80 : 0 })) };
const infoDe = x => INFO[tipos[x.id - 1]];

const caja = o => { o.updateMatrixWorld(true); const b = new THREE.Box3(); o.traverse(m => { if (m.isMesh && !m.userData.haz) b.expandByObject(m); }); return b; };
const elementos = g => g.children.find(c => c.userData.elementos);

test('arma la escena con todos los tipos sin errores', () => {
  const g = V.construir(THREE, doc, infoDe);
  assert.equal(elementos(g).children.length, tipos.length - 1, 'todos menos la nota (no se dibuja en 3D)');
});

test('el plano del esquema (x, y) queda en (x, z) de three.js y la altura en y', () => {
  const g = V.construir(THREE, { sala, items: [it(1, 'flash', { x: 120, y: 650, z: 170 })] }, () => INFO.flash);
  const f = elementos(g).children[0];
  assert.deepEqual([f.position.x, f.position.y, f.position.z], [120, 0, 650]);
  const b = caja(f);
  assert.ok(b.max.y > 168 && b.max.y < 180, `la cabeza llega a ~170 cm (max ${b.max.y.toFixed(1)})`);
  assert.ok(b.min.y < 5, 'el pie llega al piso');
});

test('sala: piso del tamaño de la sala y paredes a la altura del techo', () => {
  const g = V.construir(THREE, { sala: { ancho: 450, largo: 520, alto: 260 }, items: [] }, () => ({}));
  const b = caja(g.children[0]);
  assert.equal(Math.round(b.max.x - b.min.x), 450);
  assert.equal(Math.round(b.max.z - b.min.z), 520);
  assert.equal(Math.round(b.max.y), 260);
});

test('mesa de 75 cm y modelo de ~1,6 m', () => {
  const g = V.construir(THREE, doc, infoDe);
  const porId = id => elementos(g).children.find(c => c.userData.id === id);
  assert.equal(Math.round(caja(porId(tipos.indexOf('table') + 1)).max.y), 75);
  const h = caja(porId(tipos.indexOf('subject') + 1)).max.y;
  assert.ok(h > 155 && h < 170, `alto del modelo ${h.toFixed(1)}`);
});

test('el papel del fondo cae hacia el modelo, no hacia la pared', () => {
  // Fondo arriba en la planta (y = 140) y el modelo abajo (y mayor): la caída debe ir hacia y mayor.
  const g = V.construir(THREE, { sala, items: [it(1, 'bg', { x: 300, y: 140, beam: false })] }, () => INFO.bg);
  const b = caja(elementos(g).children[0]);
  assert.ok(b.max.z > 140 + 100, `la caída llega a y=${b.max.z.toFixed(0)}`);
  assert.ok(b.min.z > 130, 'no se mete hacia la pared');
});

test('muebles: cada familia con su alto; lo apoyado en la mesa no lleva pie desde el piso', () => {
  for (const familia of ['mesa', 'asiento', 'respaldo', 'sofa', 'cilindro', 'estante', 'cama', 'plano', 'planta', 'caja']) {
    const g = V.construir(THREE, { sala, items: [it(1, 'table', { beam: false })] }, () => ({ figura: 'mueble', mueble: { ancho: 80, prof: 60, alto: 90, familia } }));
    const b = caja(elementos(g).children[0]);
    assert.ok(b.min.y > -.5 && b.max.y >= 89, `${familia}: de 0 a ${b.max.y.toFixed(0)} cm`);
  }
  const g = V.construir(THREE, { sala, items: [it(1, 'flash', { z: 90, beam: false })] }, () => Object.assign({}, INFO.flash, { base: 75 }));
  assert.ok(caja(elementos(g).children[0]).min.y >= 74, 'el flash sobre la mesa arranca en la superficie');
});

test('maniquí: la estatura y la pose cambian la altura', () => {
  const alto = (info, z = 0) => caja(elementos(V.construir(THREE, { sala, items: [it(1, 'subject', { z, beam: false })] }, () => Object.assign({ figura: 'subject' }, info))).children[0]).max.y;
  const pie = alto({ pose: 'pie', estatura: 170 }), alta = alto({ pose: 'pie', estatura: 190 });
  assert.ok(pie > 162 && pie < 175, `de pie 1,70 → ${pie.toFixed(0)} cm`);
  assert.ok(Math.abs(alta / pie - 190 / 170) < .02, 'escala con la estatura');
  const silla = alto({ pose: 'sentado', estatura: 170, base: 45 }, 45);
  assert.ok(silla > 120 && silla < 135, `sentado en silla de 45 cm → ${silla.toFixed(0)} cm`);
  assert.ok(alto({ pose: 'sentado', estatura: 170 }) < 95, 'sentado en el piso');
  assert.ok(alto({ pose: 'acostado', estatura: 170 }) < 35, 'acostado');
});

test('soportes: boom y C-stand con el poste detrás; riel llega al techo; sin soporte, nada', () => {
  const ext = soporte => { const g = V.construir(THREE, { sala, items: [it(1, 'strobe', { x: 300, y: 400, z: 200, rot: 0, beam: false })] }, () => Object.assign({}, INFO.flash, { figura: 'strobe', soporte, techo: 300 })); return caja(elementos(g).children[0]); };
  assert.ok(ext('boom').max.z > 400 + 120, 'el poste del boom queda ~1,4 m detrás de la cabeza');
  assert.ok(ext('cstand').max.z > 400 + 40, 'el C-stand queda detrás');
  assert.ok(Math.round(ext('techo').max.y) >= 299 && ext('techo').min.y > 150, 'el riel cuelga del techo');
  assert.ok(ext('ninguno').min.y > 150, 'sin soporte no llega al piso');
  assert.ok(ext('pie').min.y < 2, 'el pie llega al piso');
});

test('girar 90° en planta apunta el frente hacia +x (derecha de la planta)', () => {
  const g = V.construir(THREE, { sala, items: [it(1, 'flash', { rot: 90, z: 170, beam: false })] }, () => INFO.flash);
  const f = elementos(g).children[0]; f.updateMatrixWorld(true);
  const cabeza = f.children[f.children.length - 1];
  const frente = new THREE.Vector3(0, 0, -1).applyQuaternion(cabeza.getWorldQuaternion(new THREE.Quaternion()));
  assert.ok(frente.x > .99, `frente ${frente.toArray().map(v => v.toFixed(2))}`);
});

test('inclinación positiva levanta el frente', () => {
  const g = V.construir(THREE, { sala, items: [it(1, 'flash', { tilt: 30, z: 170, beam: false })] }, () => INFO.flash);
  const f = elementos(g).children[0]; f.updateMatrixWorld(true);
  const cabeza = f.children[f.children.length - 1];
  const frente = new THREE.Vector3(0, 0, -1).applyQuaternion(cabeza.getWorldQuaternion(new THREE.Quaternion()));
  assert.ok(Math.abs(frente.y - .5) < .01, `sube sen(30°) = 0,5 (salió ${frente.y.toFixed(3)})`);
});

test('haces: cono para la luz, encuadre para la cámara; sin haz si está apagado', () => {
  const conHaz = o => { let n = 0; o.traverse(m => { if (m.userData.haz && m !== o) n++; }); return n; };
  const g = V.construir(THREE, doc, infoDe), e = elementos(g);
  const de = t => e.children.find(c => c.userData.id === tipos.indexOf(t) + 1);
  assert.ok(conHaz(de('flash')) >= 1 && conHaz(de('camera')) >= 1 && conHaz(de('omni')) >= 1 && conHaz(de('tube')) >= 1);
  const apagado = V.construir(THREE, { sala, items: [it(1, 'flash', { beam: false })] }, () => INFO.flash);
  assert.equal(conHaz(elementos(apagado).children[0]), 0);
});

test('luz real: spot hacia el frente con intensidad según la lectura; omni como puntual; sin dato, sin luz', () => {
  const luces = g => { const out = []; g.traverse(o => { if (o.isLight && o.userData.luzSet) out.push(o); }); return out; };
  const g1 = V.construir(THREE, { sala, items: [it(1, 'flash', { z: 170 })] }, () => Object.assign({}, INFO.flash, { luz: { rel: 1, dist: 300, sombra: true } }));
  const [s] = luces(g1);
  assert.ok(s && s.isSpotLight && s.castShadow, 'spot con sombra');
  assert.equal(Math.round(s.intensity), 3 * 300 * 300);
  assert.ok(s.target && s.target.position.z < 0, 'apunta hacia el frente (−Z local)');
  const g2 = V.construir(THREE, { sala, items: [it(1, 'tube', { z: 120 })] }, () => Object.assign({}, INFO.tube, { luz: { rel: .5, dist: 200 } }));
  assert.ok(luces(g2)[0].isPointLight, 'el tubo (190°) es luz puntual');
  assert.equal(luces(V.construir(THREE, { sala, items: [it(1, 'flash', { z: 170 })] }, () => INFO.flash)).length, 0);
});

test('modelos finos: ninguna pieza mueve ni gira el grupo de su cabeza', () => {
  for (const figura of ['flash', 'strobe', 'cob', 'softbox', 'umbrella', 'dish']) {
    const g = V.construir(THREE, { sala, items: [it(1, 'strobe', { z: 170, beam: false })] }, () => ({ figura, color: '#ffffff', haz: { ang: 60 }, hit: [20, 20], tam: figura === 'softbox' ? { ancho: 90, alto: 90, prof: 55, lados: 8 } : undefined }));
    const f = elementos(g).children[0], cabeza = f.children[f.children.length - 1];
    assert.equal(cabeza.position.y, 170, figura); assert.equal(cabeza.position.x, 0, figura);
    const b = caja(f); assert.ok(b.max.y > 170 && b.max.y < 240, `${figura}: alto ${b.max.y.toFixed(0)}`);
  }
});

test('una luz sin gel ilumina en blanco aunque su haz se dibuje ámbar; un gel sí tiñe', () => {
  const luz = { rel: 1, dist: 200 }, ver = color => { const f = elementos(V.construir(THREE, { sala, items: [it(1, 'flash', { z: 170 })] }, () => Object.assign({}, INFO.flash, { color, luz }))).children[0]; let l, h; f.traverse(o => { if (o.isLight) l = o; if (o.userData.haz && o.material) h = o; }); return [l.color.getHexString(), h.material.color.getHexString()]; };
  assert.deepEqual(ver('#f2a900'), ['ffffff', 'f2a900']); assert.deepEqual(ver('#f2c94c'), ['ffffff', 'f2c94c'], 'tubo neutro 5600K');
  assert.deepEqual(ver('#3a5bff'), ['3a5bff', '3a5bff']);
});
