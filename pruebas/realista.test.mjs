// Render realista: la matemática de las muestras, y el visor completo con un WebGL simulado (sin GPU).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { cargar } from '../herramientas/render.mjs';
import { escenaDePrueba } from '../herramientas/escena-prueba.mjs';
const ctx = cargar();
const { THREE, LightingDiagramRealista: R, LightingDiagram3D: V } = ctx, cerca = (a, b, tol, t) => assert.ok(Math.abs(a - b) <= tol, `${t || ''} ${a} ≈ ${b}`);

test('las muestras cubren toda la cara de la luz y se centran en ella', () => {
  for (const F of [{ forma: 'rect', ancho: 60, alto: 120, z: -50 }, { forma: 'disco', ancho: 100, alto: 100, z: -50 }, { forma: 'linea', ancho: 100, alto: 4, z: 0 }]) {
    const p = Array.from({ length: 512 }, (_, i) => R.puntoFuente(F, i, 1)), x = p.map(q => q[0]), y = p.map(q => q[1]);
    cerca(x.reduce((a, b) => a + b) / 512, 0, F.ancho * .02, 'centro x'); assert.ok(Math.max(...x) > F.ancho * .47 && Math.min(...x) < -F.ancho * .47); assert.ok(Math.max(...x) <= F.ancho / 2 && Math.max(...y) <= F.alto / 2); assert.ok(p.every(q => q[2] === F.z));
  }
});
test('el haz sorteado reparte la energía igual que el foco de three.js', () => {
  const luz = new THREE.SpotLight(0xffffff, 10, 0, .6, .9), c0 = Math.cos(.6), c1 = Math.cos(.6 * .1), N = 4000, dentro = c => { let a = 0; for (let k = 0; k < 4000; k++) { const x = c + (1 - c) * (k + .5) / 4000, t = Math.min(1, Math.max(0, (x - c0) / (c1 - c0))); a += t * t * (3 - 2 * t) * (1 - c) / 4000; } return a; };
  const corte = Math.cos(.3); let n = 0; for (let i = 0; i < N; i++) { const d = R.direccionHaz(luz, (i + .5) / N, .3); cerca(Math.hypot(...d), 1, 1e-6); if (-d[2] > corte) n++; }
  cerca(n / N, dentro(corte) / dentro(c0), .01, 'fracción'); cerca(R.flujo(luz), 10 * 2 * Math.PI * dentro(c0), .01, 'flujo');
});
test('los rayos de rebote chocan con la sala desde adentro', () => {
  const s = { ancho: 400, largo: 600, alto: 300 }; assert.equal(R.choqueSala([100, 100, 100], [1, 0, 0], s).t, 300); assert.deepEqual([...R.choqueSala([100, 100, 100], [0, -1, 0], s).n], [0, 1, 0]); assert.equal(R.choqueSala([100, 100, 100], [0, 1, 0], s).refleja, R.REFLEJA.techo);
});
test('la energía de rebote promedio coincide con la teórica', () => {
  const E = escenaDePrueba(ctx), s = { ancho: 500, largo: 500, alto: 300 }, g = V.construir(THREE, { sala: s, items: [E.doc.items[2]] }, E.info); g.updateMatrixWorld(true);
  const S = R.crearSorteo(THREE), total = S.preparar(g, s); let suma = 0; for (let i = 0; i < 600; i++) { const r = S.muestra(i); assert.ok(r, 'siempre hay rebote'); suma += r.intensidad * Math.PI; assert.ok(r.p.y > -1 && r.p.y < 301 && Number.isFinite(r.intensidad)); }
  const razon = suma / 600 / (total * R.MEDIA / (1 - R.MEDIA)); assert.ok(razon > .6 && razon < 1.3, `razón ${razon.toFixed(2)}`);
});
test('el desenfoque deja nítido lo que está a la distancia de foco y abre con la apertura', () => {
  const ver = (z, dx) => { const c = new THREE.PerspectiveCamera(30, 1.5, 1, 1000); c.updateMatrixWorld(true); R.correrLente(c, dx, 0, 200); return new THREE.Vector3(10, 5, -z).project(c).x; };
  cerca(ver(200, 1.5), ver(200, -1.5), 1e-6, 'en foco'); assert.ok(Math.abs(ver(400, 1.5) - ver(400, -1.5)) > .005, 'fuera de foco'); cerca(R.apertura(85, 2.8), 3.04, .01); assert.ok(R.apertura(85, 1.4) > R.apertura(85, 8));
});

test('espejo: refleja lo que manda la ley de la reflexión, también con el lente corrido', () => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 160), new THREE.MeshBasicMaterial()); m.position.set(20, 80, -40); m.rotation.set(0, .4, 0); m.updateMatrixWorld(true);
  const c = new THREE.PerspectiveCamera(40, 1.5, 2, 20000); c.position.set(60, 130, 260); c.lookAt(20, 80, -40); c.updateMatrixWorld(true); c.setViewOffset(600, 400, .3, -.2, 600, 400); R.correrLente(c, 1.2, -.8, 300);
  const v = new THREE.PerspectiveCamera(), M4 = new THREE.Matrix4(); assert.equal(R.camaraEspejo(THREE, c, m, v, M4), true); v.updateMatrixWorld(true);
  const ojo = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld), n = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld);
  for (const [x, y] of [[0, 0], [-25, 60], [20, -70]]) {
    const X = new THREE.Vector3(x, y, 0).applyMatrix4(m.matrixWorld), q = X.clone().addScaledVector(X.clone().sub(ojo).normalize().reflect(n), 170).project(v), t = new THREE.Vector4(x, y, 0, 1).applyMatrix4(M4);
    cerca(t.x / t.w, (q.x + 1) / 2, 1e-4, 'u'); cerca(t.y / t.w, (q.y + 1) / 2, 1e-4, 'v'); assert.ok(q.z > -1 && q.z < 1, 'lo de enfrente sí entra');
  }
  assert.ok(new THREE.Vector3(20, 80, -40).addScaledVector(n, -30).project(v).z < -1, 'lo que está detrás del espejo no sale');
  c.position.set(-60, 80, -300); c.lookAt(20, 80, -40); c.updateMatrixWorld(true); assert.equal(R.camaraEspejo(THREE, c, m, v, M4), false, 'por atrás no refleja');
});

/* Visor completo con GPU simulada: cuenta los cuadros y revisa que todo vuelva a su lugar. */
function simular({ flotante = true, gpu = 255, extra = {}, opciones = {} } = {}) {
  const cuadros = [], tiempos = new Map(); let idT = 0, reloj = 0; const el = () => { const e = { dataset: {}, style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, children: [], oyentes: {}, hidden: false, clientWidth: 600, clientHeight: 400, offsetLeft: 0, offsetTop: 0, offsetWidth: 600, offsetHeight: 400, addEventListener(t, f) { (e.oyentes[t] = e.oyentes[t] || []).push(f); }, removeEventListener() {}, setAttribute() {}, appendChild(x) { e.children.push(x); }, remove() {}, getRootNode: () => e, ownerDocument: null, getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 400 }), setPointerCapture() {}, releasePointerCapture() {}, getContext: () => null, width: 600, height: 400 }; e.ownerDocument = e; return e; };
  const reg = { dib: 0, destinos: [], sombras: 0, alDibujar: null, pantallas: 0 }, avanzar = ms => { reloj += ms; };
  class Destino extends THREE.WebGLRenderTarget { constructor(w, h, o) { super(w, h, o); if (w === 320 && h === 180) { reg.pantallas++; this.addEventListener('dispose', () => { reg.pantallas--; }); } } }
  class Falso { constructor() { this.domElement = el(); this.shadowMap = {}; this.capabilities = { isWebGL2: true }; } getContext() { return { texStorage2D() {}, getExtension: n => (flotante ? {} : null) }; } setPixelRatio() {} setSize() {} getSize(v) { return v.set(600, 400); } getDrawingBufferSize(v) { return v.set(600, 400); } setRenderTarget(t) { this.t = t; } getRenderTarget() { return this.t || null; } setScissorTest() {} setScissor() {} setViewport() {} setClearColor() {} clear() {} dispose() {} readRenderTargetPixels(t, x, y, w, h, px) { px.fill(gpu); } render(e, c) { e.updateMatrixWorld(); if (!c.parent) c.updateMatrixWorld(); reg.dib++; if (e.background) { if (reg.alDibujar) reg.alDibujar(e, avanzar); reg.destinos.push(this.t ? 'textura' : 'pantalla'); if (this.shadowMap.needsUpdate) { reg.sombras++; this.shadowMap.needsUpdate = false; } reg.escena = e; assert.ok(c.matrixWorld.elements.every(Number.isFinite) && c.projectionMatrix.elements.every(Number.isFinite)); } } }
  class Pm { fromScene() { return { texture: null }; } dispose() {} }
  const T3 = Object.assign({}, THREE, { WebGLRenderer: Falso, PMREMGenerator: Pm, WebGLRenderTarget: Destino }, extra), c = Object.assign({}, { console, THREE: T3, devicePixelRatio: 1, performance: { now: () => reloj }, document: { createElement: el }, addEventListener() {}, requestAnimationFrame: f => { cuadros.push(f); return cuadros.length; }, cancelAnimationFrame() {}, setTimeout: f => { tiempos.set(++idT, f); return idT; }, clearTimeout: i => tiempos.delete(i), LightingDiagramEquipo: ctx.LightingDiagramEquipo, LightingDiagramFormas: ctx.LightingDiagramFormas, LightingDiagramPersonas: ctx.LightingDiagramPersonas, LightingDiagramPoses: ctx.LightingDiagramPoses }); c.window = c; c.self = c; vm.createContext(c);
  for (const f of ['js/nucleo/pose.js', 'js/vista3d/modelos.js', 'js/vista3d/camaras.js', 'js/vista3d/persona.js', 'js/vista3d/realista.js', 'js/vista3d/escena.js']) vm.runInContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), c, { filename: f });
  const correr = (max = 2000) => { while ((cuadros.length || tiempos.size) && max--) { if (cuadros.length) { reloj += 16; cuadros.shift()(reloj); } else { const [k, f] = tiempos.entries().next().value; tiempos.delete(k); f(); } } };
  return { v: c.LightingDiagram3D.crear(el(), Object.assign({ modoLuz: 'set' }, opciones)), reg, correr, cuadros, tiempos };
}
const E = escenaDePrueba(ctx), luces = e => { const l = []; e.traverse(o => { if (o.isLight && o.userData.luzSet) l.push(o.position.toArray()); }); return JSON.stringify(l); };
test('visor: al quedarse quieto afina hasta la meta y devuelve las luces a su lugar', () => {
  const { v, reg, correr, cuadros } = simular(); v.actualizar(E.doc, null, E.info); while (cuadros.length) cuadros.shift()(1); const antes = luces(reg.escena); correr();
  const e = v.estadoRender(); assert.deepEqual([e.realista, e.afinando, e.muestras, e.meta], [true, false, 96, 96]); assert.equal(luces(reg.escena), antes); assert.ok(reg.destinos.every(d => d === 'textura')); assert.ok(reg.sombras >= 96, 'sombras nuevas en cada muestra');
});
test('visor: calidades, modo trabajo, cámara, multicámara y cambio a media imagen', () => {
  const { v, reg, correr, cuadros, tiempos } = simular(); v.actualizar(E.doc, 2, E.info); correr();
  v.calidad('alta'); correr(); assert.equal(v.estadoRender().muestras, 256); v.modoLuz('trabajo'); correr(); assert.equal(v.estadoRender().muestras, 256); v.modoLuz('set');
  v.verPorCamara(6, 'tercios'); correr(); let haces = 0; reg.escena.traverse(o => { if ((o.userData.haz || o.userData.guia) && o.visible) haces++; }); assert.equal(haces, 0, 'sin ayudas en la foto');
  v.verPorCamara(null); v.calidad('auto'); while (cuadros.length) cuadros.shift()(1); [...tiempos.values()].forEach(f => f()); tiempos.clear(); for (let i = 0; i < 20; i++) cuadros.shift()(i * 16); assert.ok(v.estadoRender().afinando); v.seleccionar(3); cuadros.forEach(f => f(0)); assert.equal(v.estadoRender().afinando, false, 'un cambio lo detiene');
  v.calidad('baja'); correr(); reg.destinos.length = 0; v.centrar(); correr(); assert.deepEqual([...new Set(reg.destinos)], ['pantalla']); v.multicamara(true); correr(); v.multicamara(false); correr(); v.destruir();
});
test('visor: el espejo se dibuja desde su reflejo en cada muestra y luego recupera su material', () => {
  const correrCon = (espejo, cal) => {
    const doc = { ...E.doc, items: [...E.doc.items] }, info = espejo ? it => (it.id === 99 ? { figura: 'mueble', mueble: ctx.LightingDiagramEquipo.muebles.find(m => m.id === 'espejo-cuerpo') } : E.info(it)) : E.info, s = E.doc.sala;
    if (espejo) doc.items.push({ id: 99, type: 'mueble', x: s.ancho / 2, y: s.largo * .3, z: 0, rot: 180, tilt: 0, s: 1 });
    const { v, reg, correr } = simular(); v.calidad(cal); let vistos = 0; reg.alDibujar = e => e.traverse(o => { if (o.userData.espejo && o.material.name === 'espejo-plano') vistos++; });
    v.actualizar(doc, null, info); v.vistaRapida('frente'); correr(); const malos = []; let n = 0; reg.escena.traverse(o => { if (o.userData.espejo) { n++; if (o.material.name !== 'espejo') malos.push(o.material.name); } }); const dib = reg.destinos.length; v.destruir(); return { vistos, n, malos, dib };
  };
  const con = correrCon(true, 'auto'), sin = correrCon(false, 'auto'), baja = correrCon(true, 'baja');
  assert.equal(con.n, 1); assert.ok(con.vistos >= 96, 'reflejo en las muestras: ' + con.vistos); assert.deepEqual(con.malos, []); assert.ok(con.dib >= sin.dib + 96); assert.equal(sin.vistos, 0); assert.equal(baja.vistos, 0, 'en baja no cuesta nada');
});
test('visor: sin texturas flotantes se queda el dibujo normal', () => { const { v, reg, correr } = simular({ flotante: false }); v.actualizar(E.doc, null, E.info); correr(); assert.equal(v.estadoRender().realista, false); assert.ok(reg.destinos.length && reg.destinos.every(d => d === 'pantalla')); });
test('visor: si la autoprueba de la GPU sale mal, usa el dibujo normal en vez de quedarse en negro', () => { const { v, reg, correr } = simular({ gpu: 0 }); v.actualizar(E.doc, null, E.info); correr(); assert.equal(v.estadoRender().realista, false); assert.ok(reg.destinos.length && reg.destinos.every(d => d === 'pantalla')); });

test('visor: el esqueleto muestra sus manijas y cambia la pose sin rehacer la escena', () => {
  const { v, reg, correr } = simular(); v.actualizar(E.doc, 2, E.info); correr(); const P = ctx.LightingDiagramPose; assert.equal(v.esqueleto(2, 'manoD'), 2); correr();
  const alto = () => { let h = 0; reg.escena.traverse(o => { if (o.userData.huesos) h = o.userData.huesos.cab[1]; }); return h; }, antes = alto(); v.posar(2, P.limpiar({ piernaI: [80, 0, 0], rodillaI: [120], piernaD: [80, 0, 0], rodillaD: [120] }, P.dePose('pie'))); correr(); assert.ok(alto() < antes - 15, `${antes} → ${alto()}`); assert.equal(v.estadoRender().muestras, 96); assert.equal(v.esqueleto(null), null); correr(); v.destruir();
});

/* Calidad automática y cambios en la escena. */
const unCuadro = cuadros => { const n = cuadros.length; for (let i = 0; i < n; i++) cuadros.shift()(0); };
test('calidad auto: las pausas de carga no bajan la calidad, un equipo lento sí', () => {
  const girar = costo => { const { v, reg, cuadros } = simular(); v.actualizar(E.doc, null, E.info); let n = 0; reg.alDibujar = (_, avanzar) => avanzar(costo(n++)); for (let i = 0; i < 40; i++) { v.centrar(); unCuadro(cuadros); } return v.calidad().nivel; };
  assert.equal(girar(n => (n === 3 || n === 15 || n === 16 ? 1200 : 4)), 2, 'compilar shaders no es ser lento');
  assert.ok(girar(() => 60) < 2, 'todos los cuadros lentos: baja');
});
test('al editar, lo anterior se libera hasta después de dibujar lo nuevo (así no se recompilan los shaders)', () => {
  const { v, reg, correr } = simular(); v.actualizar(E.doc, null, E.info); correr(); const orden = [], viejo = reg.escena.children.find(g => g.children.some(c => c.userData.elementos));
  let m = null; viejo.traverse(o => { if (!m && o.isMesh && o.material && !o.material.userData.compartido) m = o.material; }); m.addEventListener('dispose', () => orden.push('libera'));
  reg.alDibujar = () => { if (!orden.includes('dibuja')) orden.push('dibuja'); }; v.actualizar(E.doc, null, E.info); correr(); assert.deepEqual(orden, ['dibuja', 'libera']);
});
test('la imagen de los monitores se libera al rehacer la escena', () => {
  const mu = ctx.LightingDiagramEquipo.muebles.find(m => m.id === 'monitor-27'), doc = { sala: E.doc.sala, items: [...E.doc.items, { id: 99, type: 'mueble', x: 500, y: 600, z: 0, rot: 0, tilt: 0, s: 1 }] }, info = it => (it.id === 99 ? { figura: 'mueble', mueble: mu, fuente: 'programa' } : E.info(it));
  const { v, reg, correr } = simular(); for (let i = 0; i < 5; i++) { v.actualizar(doc, null, info); correr(); } assert.equal(reg.pantallas, 1); v.destruir();
});

test('reflejos del set: el metal y el vidrio reflejan una foto del set; lo mate no, y en calidad baja no se toma', () => {
  let fotos = 0; const tex = [];
  class Cubo { constructor(t) { this.width = t; this.texture = {}; } dispose() {} }
  class CamCubo { constructor() { this.position = new THREE.Vector3(); } updateMatrixWorld() {} update() { fotos++; } }
  class Pm { fromScene() { return { texture: null }; } fromCubemap() { const t = { texture: { n: tex.length } }; t.dispose = () => { t.libre = true; }; tex.push(t); return t; } dispose() {} }
  const { v, reg, correr } = simular({ extra: { WebGLCubeRenderTarget: Cubo, CubeCamera: CamCubo, PMREMGenerator: Pm } }); v.actualizar(E.doc, null, E.info); correr();
  const mats = () => { const m = new Set(); reg.escena.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(x => m.add(x)); }); return [...m]; };
  assert.ok(fotos >= 1, 'se tomó la foto'); const con = mats().filter(m => m.envMap), sin = mats().filter(m => !m.envMap && m.isMeshStandardMaterial);
  assert.ok(con.length && con.every(m => m.metalness >= .5 || m.userData.vidrio || m.roughness <= .16), 'solo lo brillante refleja');
  assert.ok(con.some(m => m.roughness > .2) && con.filter(m => m.roughness > .2 && !m.userData.vidrio).every(m => m.envMapIntensity <= .35), 'el metal satinado no sale quemado'); assert.ok(sin.some(m => m.roughness > .5), 'lo mate no recibe la foto'); assert.ok(con.every(m => m.envMap === tex[tex.length - 1].texture), 'todos con la foto más nueva');
  const antes = fotos; v.modoLuz('trabajo'); correr(); assert.ok(fotos > antes, 'cambiar la luz vuelve a tomarla'); assert.ok(tex.slice(0, -1).every(t => t.libre), 'las viejas se liberan');
  v.calidad('baja'); correr(); assert.ok(mats().every(m => !m.envMap), 'en baja: sin reflejos del set'); v.destruir();
});

test('visor: si la gráfica suelta el contexto de WebGL, se detiene el afinado y se avisa para rearmar la vista', () => {
  let avisos = 0; const { v, cuadros } = simular({ opciones: { alPerderContexto: () => { avisos++; } } });
  v.actualizar(E.doc, null, E.info); while (cuadros.length) cuadros.shift()(1);
  assert.equal(v.perdido, false);
  let evitado = false; for (const f of v.renderer.domElement.oyentes.webglcontextlost || []) f({ preventDefault() { evitado = true; } });
  assert.ok(evitado, 'preventDefault: el contexto se puede recuperar');
  assert.equal(v.perdido, true); assert.equal(avisos, 1); assert.equal(v.estadoRender().afinando, false);
  for (const f of v.renderer.domElement.oyentes.webglcontextrestored || []) f({});
  assert.equal(v.perdido, false, 'si el contexto vuelve, se rearma ahí mismo');
});

test('editor: rearma el 3D al perder el contexto y el informe no abre otro lienzo con el 3D abierto', () => {
  const ed = readFileSync(new URL('../js/editor.js', import.meta.url), 'utf8');
  assert.match(ed, /alPerderContexto: rearmar3d/);
  assert.match(ed, /function rearmar3d\(\) \{[\s\S]{0,400}viejo\.destruir\(\)[\s\S]{0,120}abrir3d\(\)/);
  assert.match(ed, /const s = d \? \{ webgl2: d\.webgl2, webgl: true, gpu: d\.gpu, marca: d\.marca \} : sondaWebgl\(\);/);
});
