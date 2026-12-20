/*!
 * lighting-diagram — render realista progresivo para la vista 3D (sin librerías extra, en la GPU con WebGL 2).
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Mientras se mueve algo se dibuja una muestra rápida; al quedarse quieto, va sumando muestras y la imagen se limpia:
 *   · cada luz se mueve a un punto al azar de la cara real de su modificador → sombras suaves según su tamaño y distancia;
 *   · un rayo sale de una luz, choca con paredes, piso, techo, reflectores u objetos y ahí nace una luz de rebote → relleno real;
 *   · por una cámara, el punto de vista se mueve dentro de la apertura del lente → desenfoque según focal, f/ y distancia;
 *   · la imagen se corre menos de un píxel cada vez → bordes lisos.
 * La parte de números (Sorteo) no usa GPU: se prueba en node y con herramientas/referencia.mjs.
 */
(function (raiz) {
'use strict';
const PI = Math.PI, rad = g => g * PI / 180;

/** Secuencia de Halton: números «al azar» bien repartidos, siempre los mismos (la imagen no cambia entre corridas). */
function halton(i, base) { let f = 1, r = 0; for (let n = i + 1; n > 0; n = Math.floor(n / base)) { f /= base; r += f * (n % base); } return r; }
const azar = (i, dim, giro = 0) => (halton(i, [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41][dim % 13]) + giro) % 1;
/** Punto parejo dentro de un disco de radio 1. */
function disco(u, v) { const r = Math.sqrt(u), a = 2 * PI * v; return [r * Math.cos(a), r * Math.sin(a)]; }

/* Cuánto refleja cada superficie de la sala (promedio de la pintura o el concreto). */
const REFLEJA = { piso: .42, pared: .72, techo: .6 }, MEDIA = .62;

/** Punto de la cara de una luz para la muestra i, en los ejes de la cabeza (cm). */
function puntoFuente(F, i, n) {
  const u = azar(i, 2, n * .37), v = azar(i, 3, n * .61);
  if (F.forma === 'rect') return [(u - .5) * F.ancho, (v - .5) * F.alto, F.z];
  if (F.forma === 'linea') return [(u - .5) * F.ancho, 0, F.z];
  if (F.forma === 'esfera') { const c = 1 - 2 * u, s = Math.sqrt(1 - c * c), a = 2 * PI * v, R = F.ancho / 2 + 3; return [s * Math.cos(a) * R, s * Math.sin(a) * R, F.z + c * R]; }
  const [x, y] = disco(u, v); return [x * F.ancho / 2, y * F.alto / 2, F.z];
}
/** Flujo que sale de una luz de intensidad I: cono con borde suave (spot) o en todas direcciones. */
function flujo(luz) {
  if (luz.userData && luz.userData.vano) return luz.userData.vano.flujo; // sol por una ventana: solo lo que pasa por el vidrio
  if (luz.isPointLight) return luz.intensity * 4 * PI;
  const a = Math.cos(luz.angle), b = Math.cos(luz.angle * (1 - luz.penumbra)); return luz.intensity * 2 * PI * (1 - (a + b) / 2);
}
/** Dirección local (frente −Z) al azar dentro del haz, con la misma forma del borde suave. */
function direccionHaz(luz, u, v) {
  const a = 2 * PI * v;
  if (luz.isPointLight) { const c = 1 - 2 * u, s = Math.sqrt(1 - c * c); return [s * Math.cos(a), s * Math.sin(a), c]; }
  const c0 = Math.cos(luz.angle), c1 = Math.cos(luz.angle * (1 - luz.penumbra)); let x = 0, y = 1;
  // Se busca el coseno c cuya energía acumulada (desde el borde) es u.
  const total = 1 - (c0 + c1) / 2, acum = c => { if (c >= c1) return (c1 - c0) / 2 + (c - c1); const t = (c - c0) / Math.max(1e-9, c1 - c0); return (c1 - c0) * (t * t * t - t * t * t * t / 2); };
  for (let k = 0; k < 24; k++) { const m = (x + y) / 2, q = c0 + (1 - c0) * m; if (acum(q) < u * total) x = m; else y = m; }
  const c = c0 + (1 - c0) * (x + y) / 2, s = Math.sqrt(Math.max(0, 1 - c * c)); return [s * Math.cos(a), s * Math.sin(a), -c];
}
/** Choque con la caja de la sala desde adentro: { t, n, refleja }. */
function choqueSala(o, d, s) {
  let t = Infinity, n = null, refleja = 0; const lim = [[0, 0, s.ancho], [1, 0, s.alto], [2, 0, s.largo]];
  for (const [e, a, b] of lim) { const v = d[e]; if (Math.abs(v) < 1e-9) continue; const q = ((v > 0 ? b : a) - o[e]) / v; if (q > 1e-3 && q < t) { t = q; n = [0, 0, 0]; n[e] = v > 0 ? -1 : 1; refleja = e === 1 ? (v > 0 ? REFLEJA.techo : REFLEJA.piso) : REFLEJA.pared; } }
  return n ? { t, n, refleja } : null;
}
/** Irradiancia pareja que deja el rebote en toda la sala (para la muestra rápida, antes de afinar). */
function ambiente(flujoTotal, s) { const A = 2 * (s.ancho * s.largo + s.ancho * s.alto + s.largo * s.alto); return flujoTotal * MEDIA / (A * (1 - MEDIA)); }
/** Diámetro de la apertura en cm: focal ÷ número f. */
const apertura = (focalMm, f) => focalMm / Math.max(.7, f) / 10;
/** Corre el punto de vista dentro de la apertura sin mover lo que está a la distancia de foco. */
function correrLente(cam, dx, dy, foco) {
  cam.translateX(dx); cam.translateY(dy); const e = cam.projectionMatrix.elements; e[8] -= e[0] * dx / foco; e[9] -= e[5] * dy / foco;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
}

/* ---------- Sorteo de luces: coloca cada muestra en la escena ---------- */
function crearSorteo(THREE) {
  const rebote = new THREE.SpotLight(0xffffff, 0, 0, PI / 2 * .985, 1, 2), blanco = new THREE.Object3D(), ray = new THREE.Raycaster();
  rebote.castShadow = true; rebote.shadow.mapSize.set(512, 512); rebote.shadow.focus = .84; rebote.shadow.bias = -.002; rebote.shadow.radius = 2; rebote.shadow.camera.near = 4; rebote.shadow.camera.far = 4000;
  rebote.target = blanco; rebote.userData.rebote = true; rebote.shadow.autoUpdate = false;
  let luces = [], cuerpos = [], sala = null, total = 0, o0 = null;
  const V = () => new THREE.Vector3();
  return {
    rebote, blanco,
    /** contenido = grupo de la escena; s = sala en cm. */
    preparar(contenido, s) {
      luces = []; cuerpos = []; sala = s;
      contenido.traverse(o => { if (o.isLight && o.userData.luzSet) luces.push({ luz: o, F: o.userData.fuente, base: o.position.clone(), blanco: o.target ? o.target.position.clone() : null, near: o.shadow ? o.shadow.camera.near : 5 }); else if (o.isMesh && o.castShadow && o.userData.id != null && !o.userData.haz && [].concat(o.material)[0].color) cuerpos.push(o); });
      total = luces.reduce((a, l) => a + flujo(l.luz), 0); return total;
    },
    /** Irradiancia de relleno para la muestra rápida. */
    relleno() { return sala ? ambiente(total, sala) : 0; },
    luces: () => luces,
    /** Muestra i: mueve las luces dentro de su cara y pone una luz de rebote. */
    muestra(i) {
      luces.forEach(({ luz, F, blanco: b, near }, n) => {
        if (!F) return; const p = puntoFuente(F, i, n); luz.position.set(...p); if (b) luz.target.position.set(p[0], p[1], b.z);
        if (luz.shadow && F.forma === 'esfera' && luz.shadow.camera.near !== 2) { luz.shadow.camera.near = 2; luz.shadow.camera.updateProjectionMatrix(); } else if (luz.shadow && F.forma !== 'esfera') luz.shadow.camera.near = near;
        luz.updateMatrixWorld(true); if (luz.target) luz.target.updateMatrixWorld(true);
      });
      rebote.intensity = 0; if (!luces.length || !(total > 0) || !sala) return null;
      // Luz de origen, en proporción a su flujo.
      let q = azar(i, 4) * total, L = luces[0]; for (const l of luces) { const f = flujo(l.luz); if (q <= f) { L = l; break; } q -= f; L = l; }
      const M = L.luz.matrixWorld, o = V().setFromMatrixPosition(M), d = V().set(...direccionHaz(L.luz, azar(i, 5), azar(i, 6))).transformDirection(M), color = L.luz.color.clone(), W = L.luz.userData.vano;
      if (W) { // el sol entra por un punto al azar de la ventana, siempre en la misma dirección
        d.fromArray(W.dir); o.fromArray(W.centro).addScaledVector(V().fromArray(W.lado), (azar(i, 5) - .5) * W.ancho).addScaledVector(d, 2); o.y += (azar(i, 6) - .5) * W.alto;
        if (o.x < 0 || o.y < 0 || o.z < 0 || o.x > sala.ancho || o.y > sala.alto || o.z > sala.largo) return null;
      }
      // Cuántos rebotes da esta muestra: 1 casi siempre, a veces 2 o 3 (cada uno pierde energía).
      const S = 1 / (1 - MEDIA), k = azar(i, 7) < 1 - MEDIA ? 1 : azar(i, 7) < 1 - MEDIA * MEDIA ? 2 : 3; let peso = 1, p = null, n = null;
      for (let r = 0; r < k; r++) {
        const c = choqueSala(o.toArray(), d.toArray(), sala); if (!c) return null;
        let t = c.t, refl = c.refleja; n = V().set(...c.n); let tinte = null;
        ray.set(o, d); ray.near = r ? 1 : 3; ray.far = t; const h = ray.intersectObjects(cuerpos, false)[0];
        if (h && h.face) { t = h.distance; n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(d) > 0) n.negate(); const m = [].concat(h.object.material)[0]; tinte = m.color; refl = Math.max(m.color.r, m.color.g, m.color.b) * (m.map ? .6 : 1) * .9; }
        p = o.clone().addScaledVector(d, t - .5); peso *= refl / MEDIA; if (tinte) { const x = Math.max(tinte.r, tinte.g, tinte.b, .001); color.r *= tinte.r / x; color.g *= tinte.g / x; color.b *= tinte.b / x; }
        if (r < k - 1) { // siguiente dirección, repartida según el coseno
          const [x, y] = disco(azar(i, 8 + r), azar(i, 10 + r)), z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), a = Math.abs(n.y) > .9 ? V().set(1, 0, 0) : V().set(0, 1, 0), tx = a.clone().cross(n).normalize(), ty = n.clone().cross(tx);
          d.copy(tx).multiplyScalar(x).addScaledVector(ty, y).addScaledVector(n, z).normalize(); o.copy(p).addScaledVector(n, 1);
        }
      }
      // Un poco separada de paredes y esquinas: pegada a ellas haría destellos que no existen.
      rebote.position.copy(p).addScaledVector(n, 26); for (const [e, m] of [['x', sala.ancho], ['y', sala.alto], ['z', sala.largo]]) rebote.position[e] = Math.min(m - 34, Math.max(34, rebote.position[e])); blanco.position.copy(rebote.position).add(n); rebote.color.copy(color); rebote.intensity = total * MEDIA * S * peso / PI;
      rebote.updateMatrixWorld(true); blanco.updateMatrixWorld(true); return { p, n, intensidad: rebote.intensity };
    },
    /** Regresa todo a su lugar (muestra rápida). */
    restaurar() { for (const { luz, base, blanco: b, near } of luces) { luz.position.copy(base); if (b) luz.target.position.copy(b); if (luz.shadow) luz.shadow.camera.near = near; luz.updateMatrixWorld(true); } rebote.intensity = 0; }
  };
}

/* ---------- Espejos planos ---------- */
/** Pone la cámara «v» donde estaría el reflejo de «cam» en el plano del espejo (malla que mira a su +Z) y deja en «M4» cómo
 *  pasar de un punto de la malla a su lugar en esa imagen. Lo que está detrás del espejo queda fuera (plano cercano inclinado).
 *  false si el espejo se ve por atrás. Sirve con cualquier proyección: encuadre corrido, lente descentrado. */
function camaraEspejo(THREE, cam, malla, v, M4) {
  const V = () => new THREE.Vector3(), ojo = V().setFromMatrixPosition(cam.matrixWorld), c = V().setFromMatrixPosition(malla.matrixWorld), n = V().set(0, 0, 1).transformDirection(malla.matrixWorld);
  const lejos = ojo.clone().sub(c).dot(n); if (lejos <= .5) return false;
  const gira = d => d.transformDirection(cam.matrixWorld).reflect(n), mira = gira(V().set(0, 0, -1));
  v.position.copy(ojo).addScaledVector(n, -2 * lejos); v.up.copy(gira(V().set(0, 1, 0))); v.lookAt(v.position.clone().add(mira));
  v.near = cam.near; v.far = cam.far; v.projectionMatrix.copy(cam.projectionMatrix); v.updateMatrixWorld(true);
  M4.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse).multiply(malla.matrixWorld);
  // Plano cercano inclinado (Lengyel): el corte pasa justo por la cara del espejo.
  const p = new THREE.Plane().setFromNormalAndCoplanarPoint(n, c.addScaledVector(n, .05)).applyMatrix4(v.matrixWorldInverse), e = v.projectionMatrix.elements, w = new THREE.Vector4(p.normal.x, p.normal.y, p.normal.z, p.constant);
  const q = new THREE.Vector4((Math.sign(w.x) + e[8]) / e[0], (Math.sign(w.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); w.multiplyScalar(2 / w.dot(q));
  e[2] = w.x; e[6] = w.y; e[10] = w.z + 1; e[14] = w.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert(); return true;
}
const VERT_ESP = 'uniform mat4 lugar; varying vec4 vLugar; void main() { vLugar = lugar * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG_ESP = 'uniform sampler2D img; uniform vec3 tinte; varying vec4 vLugar; void main() { gl_FragColor = vec4(texture2DProj(img, vLugar).rgb * tinte, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }';
/** Espejos que reflejan la escena de verdad: se dibuja desde el punto de vista reflejado, una vez por espejo a la vista (hasta 3).
 *  Solo llevan el reflejo mientras se dibuja; después recuperan su material, que es el que ven los rayos y la foto de 360°. */
function crearEspejos(THREE, renderer, MAX = 3) {
  const v = new THREE.PerspectiveCamera(), corte = new THREE.Frustum(), PV = new THREE.Matrix4(), tam = new THREE.Vector2(), sitios = []; let lista = [];
  const sitio = i => sitios[i] || (sitios[i] = { rt: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), mat: new THREE.ShaderMaterial({ name: 'espejo-plano', vertexShader: VERT_ESP, fragmentShader: FRAG_ESP, uniforms: { img: { value: null }, lugar: { value: new THREE.Matrix4() }, tinte: { value: new THREE.Color(.9, .92, .92) } } }) });
  return {
    /** Busca los espejos de la escena. */
    preparar(contenido) { lista = []; if (contenido) contenido.traverse(o => { if (o.isMesh && o.userData.espejo) lista.push(o); }); },
    /** Llama a «dibujar» con los espejos reflejando lo que ve «cam». escala: tamaño del reflejo respecto a la imagen (0 = sin reflejo). */
    con(escena, cam, escala, dibujar) {
      const puestos = [];
      if (lista.length && escala > 0) {
        escena.updateMatrixWorld(); if (!cam.parent) cam.updateMatrixWorld(); corte.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        const visible = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }, antes = renderer.getRenderTarget(), ojo = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), cerca = o => ojo.distanceToSquared(new THREE.Vector3().setFromMatrixPosition(o.matrixWorld));
        renderer.getDrawingBufferSize(tam); const W = Math.max(1, Math.round(tam.x * escala)), H = Math.max(1, Math.round(tam.y * escala));
        for (const o of lista.filter(m => visible(m) && corte.intersectsObject(m)).sort((a, b) => cerca(a) - cerca(b))) {
          if (puestos.length >= MAX) break; const s = sitio(puestos.length); if (!camaraEspejo(THREE, cam, o, v, s.mat.uniforms.lugar.value)) continue;
          if (s.rt.width !== W || s.rt.height !== H) s.rt.setSize(W, H);
          o.visible = false; try { renderer.setRenderTarget(s.rt); renderer.render(escena, v); } finally { o.visible = true; renderer.setRenderTarget(antes); }
          s.mat.uniforms.img.value = s.rt.texture; puestos.push([o, o.material, s.mat]);
        }
      }
      for (const [o, , m] of puestos) o.material = m;
      try { return dibujar(); } finally { for (const [o, m] of puestos) o.material = m; }
    },
    liberar() { for (const s of sitios) { s.rt.dispose(); s.mat.dispose(); } sitios.length = 0; lista = []; }
  };
}

/* ---------- Acumulador en la GPU ---------- */
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const SUMA = 'uniform sampler2D antes; uniform sampler2D nueva; uniform float peso; varying vec2 vUv; void main() { vec3 c = texture2D(nueva, vUv).rgb; c = min(max(c, vec3(0.0)), vec3(24.0)); gl_FragColor = vec4(mix(texture2D(antes, vUv).rgb, c, peso), 1.0); }';
const BRILLO = 'uniform sampler2D img; uniform vec2 paso; uniform float corte; varying vec2 vUv; void main() { vec3 s = vec3(0.0); float t = 0.0; for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) / 14.0); vec3 c = texture2D(img, vUv + paso * float(i)).rgb; s += w * max(c - vec3(corte), vec3(0.0)); t += w; } gl_FragColor = vec4(s / t, 1.0); }';
const FINAL = 'uniform sampler2D img; uniform sampler2D halo; uniform float luz; uniform float halo_f; uniform float vineta; varying vec2 vUv; float grano(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); } void main() { vec3 c = texture2D(img, vUv).rgb + texture2D(halo, vUv).rgb * halo_f; vec2 q = vUv - 0.5; c *= luz * (1.0 - vineta * dot(q, q)); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.rgb += (grano(gl_FragCoord.xy) - 0.5) / 255.0; }';

/** null si el equipo no puede dibujar en texturas de punto flotante (se queda el dibujo normal). */
function crearAcumulador(THREE, renderer) {
  const gl = renderer.getContext(); if (!renderer.capabilities.isWebGL2 && typeof gl.texStorage2D !== 'function') return null;
  const flotante = !!gl.getExtension('EXT_color_buffer_float'); if (!flotante && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const rt = (tipo, extra) => new THREE.WebGLRenderTarget(4, 4, Object.assign({ type: tipo, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, extra));
  const cercano = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, fino = flotante ? THREE.FloatType : THREE.HalfFloatType;
  const toma = rt(THREE.HalfFloatType, { depthBuffer: true, samples: 4 }), halos = [rt(THREE.HalfFloatType), rt(THREE.HalfFloatType)]; let a = rt(fino, cercano), b = rt(fino, cercano), n = 0, W = 0, H = 0;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const esc = new THREE.Scene(); esc.add(quad);
  const mat = (frag, u, tono) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: !!tono });
  const suma = mat(SUMA, { antes: null, nueva: null, peso: 1 }), brillo = mat(BRILLO, { img: null, paso: new THREE.Vector2(), corte: 0 }), final = mat(FINAL, { img: null, halo: null, luz: 1, halo_f: .05, vineta: 0 }, true);
  const pinta = (m, destino) => { quad.material = m; renderer.setRenderTarget(destino); renderer.render(esc, cam); };
  return {
    get n() { return n; },
    reiniciar() { n = 0; },
    tam(w, h) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (w === W && h === H) return; W = w; H = h; n = 0; [toma, a, b].forEach(t => t.setSize(w, h)); halos.forEach(t => t.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2))); },
    /** Dibuja la escena con «camara» y la promedia con lo que ya había. */
    sumar(escena, camara) { renderer.setRenderTarget(toma); renderer.render(escena, camara); suma.uniforms.antes.value = a.texture; suma.uniforms.nueva.value = toma.texture; suma.uniforms.peso.value = 1 / (n + 1); pinta(suma, b); const t = a; a = b; b = t; n++; renderer.setRenderTarget(null); },
    /** Muestra el promedio en pantalla: resplandor, exposición (pasos de luz en «luz»), curva de película y viñeta. */
    mostrar({ luz = 1, vineta = 0, destino = null } = {}) {
      const w = halos[0].width, h = halos[0].height; brillo.uniforms.corte.value = 1.1 / Math.max(.05, luz); brillo.uniforms.img.value = a.texture; brillo.uniforms.paso.value.set(1.6 / w, 0); pinta(brillo, halos[0]);
      brillo.uniforms.corte.value = 0; brillo.uniforms.img.value = halos[0].texture; brillo.uniforms.paso.value.set(0, 1.6 / h); pinta(brillo, halos[1]);
      final.uniforms.img.value = a.texture; final.uniforms.halo.value = halos[1].texture; final.uniforms.luz.value = luz; final.uniforms.vineta.value = vineta; pinta(final, destino); if (destino) renderer.setRenderTarget(null);
    },
    /** Autoprueba en la GPU de quien lo usa: un cuadro blanco tiene que salir blanco. Si no, se usa el dibujo normal. */
    sano() {
      const antes = renderer.debug && renderer.debug.onShaderError; let error = false; if (renderer.debug) renderer.debug.onShaderError = () => { error = true; };
      const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })), c = new THREE.PerspectiveCamera(40, 1, .1, 10), p = new THREE.WebGLRenderTarget(8, 8), px = new Uint8Array(4); m.position.z = -2; s.add(m);
      try { this.tam(8, 8); this.sumar(s, c); this.sumar(s, c); this.mostrar({ destino: p }); renderer.readRenderTargetPixels(p, 4, 4, 1, 1, px); } catch (_) { error = true; }
      renderer.setRenderTarget(null); if (renderer.debug) renderer.debug.onShaderError = antes || null; m.geometry.dispose(); m.material.dispose(); p.dispose(); n = 0;
      return !error && px[0] > 200 && px[1] > 200 && px[2] > 200;
    },
    liberar() { [toma, a, b, ...halos].forEach(t => t.dispose()); [suma, brillo, final].forEach(m => m.dispose()); quad.geometry.dispose(); }
  };
}

raiz.LightingDiagramRealista = Object.freeze({ halton, azar, disco, puntoFuente, flujo, direccionHaz, choqueSala, ambiente, apertura, correrLente, camaraEspejo, crearEspejos, crearSorteo, crearAcumulador, REFLEJA, MEDIA });
})(typeof window !== 'undefined' ? window : globalThis);
