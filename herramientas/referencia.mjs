// lighting-diagram — imagen de referencia del render realista, trazando rayos en el procesador (sin GPU). GPL-3.0.
// Usa el mismo sorteo de muestras que la app (js/vista3d/realista.js). Uso:
//   node referencia.mjs salida.f32 ancho alto muestras parte total [vista=camara|sala] [doc.json]
import { writeFileSync } from 'node:fs';
import { cargar } from './render.mjs';
import { escenaDePrueba } from './escena-prueba.mjs';
const [, , salida, an, al, ns, parte, partes, vista = 'camara'] = process.argv, W = +an, H = +al, N = +ns;
const ctx = cargar();
const { THREE, LightingDiagram3D: V, LightingDiagramRealista: Re } = ctx, E = escenaDePrueba(ctx), g = V.construir(THREE, E.doc, E.info); g.updateMatrixWorld(true);
const cam = new THREE.PerspectiveCamera(40, W / H, 2, 20000); let lente = 0, foco = 300, expo = 1;
const camG = g.children[1].children.find(f => f.userData.focal); let ojo; camG.traverse(o => { if (o.userData.ojo) ojo = o; });
if (vista === 'camara') { ojo.getWorldPosition(cam.position); ojo.getWorldQuaternion(cam.quaternion); cam.fov = ojo.userData.ojo.fovV; lente = Re.apertura(camG.userData.focal, ojo.userData.ojo.apertura) / 2; foco = E.foco; camG.visible = false; expo = 2 ** (ojo.userData.ojo.expo || 0); }
else { const s = E.doc.sala; cam.position.set(s.ancho * .5 + 190, 210, s.largo * .98); cam.lookAt(s.ancho / 2 - 10, 110, s.largo * .42); cam.fov = 52; }
cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
// Triángulos en espacio de mundo + BVH
const T = [], mats = []; g.traverseVisible(o => {
  if (!o.isMesh || o.userData.haz) return; const p = o.geometry.attributes.position, q = o.geometry.attributes.normal, ix = o.geometry.index, m = o.material, mi = mats.push({ c: [m.color.r, m.color.g, m.color.b], e: m.isMeshBasicMaterial ? [m.color.r * .4, m.color.g * .4, m.color.b * .4] : [m.emissive.r, m.emissive.g, m.emissive.b].map(v => v * (m.userData.radiancia || (m.emissiveIntensity || 0))), ro: m.roughness == null ? 1 : m.roughness, me: m.metalness || 0, side: m.side, cast: o.castShadow, op: m.transparent ? m.opacity : 1 }) - 1;
  const nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), v = new THREE.Vector3(), n = ix ? ix.count : p.count;
  for (let t = 0; t < n; t += 3) { const r = { m: mi, p: [], n: [] }; for (let k = 0; k < 3; k++) { const i = ix ? ix.getX(t + k) : t + k; v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); r.p.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); r.n.push(v.x, v.y, v.z); } T.push(r); } });
const nT = T.length, P = new Float64Array(nT * 9), cen = new Float64Array(nT * 3), ord = new Int32Array(nT).map((_, i) => i); T.forEach((t, i) => { P.set(t.p, i * 9); for (let e = 0; e < 3; e++) cen[i * 3 + e] = (t.p[e] + t.p[3 + e] + t.p[6 + e]) / 3; });
const nodos = [], cajas = []; (function arma(a, b) { const id = nodos.length; nodos.push(null); const q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = a; i < b; i++) for (let k = 0; k < 9; k++) { const v = P[ord[i] * 9 + k], e = k % 3; if (v < q[e]) q[e] = v; if (v > q[e + 3]) q[e + 3] = v; } cajas.push(...q.map((v, k) => v + (k < 3 ? -1e-3 : 1e-3))); if (b - a <= 4) { nodos[id] = [a, b, -1]; return id; } const d = [q[3] - q[0], q[4] - q[1], q[5] - q[2]], e = d.indexOf(Math.max(...d)), s = Array.from(ord.subarray(a, b)).sort((x, y) => cen[x * 3 + e] - cen[y * 3 + e]); ord.set(s, a); const m = (a + b) >> 1; arma(a, m); nodos[id] = [0, 0, arma(m, b)]; return id; })(0, nT);
const C = new Float64Array(cajas), A0 = new Int32Array(nodos.map(n => n[0])), B0 = new Int32Array(nodos.map(n => n[1])), D0 = new Int32Array(nodos.map(n => n[2])), pila = new Int32Array(128); let hu = 0, hv = 0;
function traza(ox, oy, oz, dx, dy, dz, tmin, tmax, sombra) {
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0, mejor = -1; pila[sp++] = 0;
  while (sp) { const n = pila[--sp], c = n * 6; let a = (C[c] - ox) * ix, b = (C[c + 3] - ox) * ix, lo = Math.min(a, b), hi = Math.max(a, b); a = (C[c + 1] - oy) * iy; b = (C[c + 4] - oy) * iy; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); a = (C[c + 2] - oz) * iz; b = (C[c + 5] - oz) * iz; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); if (!(hi >= Math.max(lo, tmin)) || lo > tmax) continue;
    if (D0[n] >= 0) { pila[sp++] = D0[n]; pila[sp++] = n + 1; continue; }
    for (let i = A0[n]; i < B0[n]; i++) { const t = ord[i], k = t * 9, m = mats[T[t].m]; if (sombra && !m.cast) continue; const e1x = P[k + 3] - P[k], e1y = P[k + 4] - P[k + 1], e1z = P[k + 5] - P[k + 2], e2x = P[k + 6] - P[k], e2y = P[k + 7] - P[k + 1], e2z = P[k + 8] - P[k + 2], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue; if (!sombra && m.side !== 2 && (m.side === 0 ? det < 0 : det > 0)) continue; const q = 1 / det, tx = ox - P[k], ty = oy - P[k + 1], tz = oz - P[k + 2], u = (tx * px + ty * py + tz * pz) * q; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * q; if (v < 0 || u + v > 1) continue; const s = (e2x * qx + e2y * qy + e2z * qz) * q; if (s > tmin && s < tmax) { if (sombra) return 1; tmax = s; mejor = t; hu = u; hv = v; } } }
  hit.t = tmax; return sombra ? 0 : mejor;
}
const hit = { t: 0 }, sorteo = Re.crearSorteo(THREE); sorteo.preparar(g, E.doc.sala); const acc = new Float32Array(W * H * 3), suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, O = new THREE.Vector3(), D = new THREE.Vector3(); let cuenta = 0;
for (let i = +parte; i < N; i += +partes) {
  sorteo.muestra(i); const L = sorteo.luces().map(l => l.luz).concat(sorteo.rebote).filter(l => l.intensity > 0).map(l => { const p = new THREE.Vector3().setFromMatrixPosition(l.matrixWorld), d = l.target ? new THREE.Vector3().setFromMatrixPosition(l.target.matrixWorld).sub(p).normalize() : null; return { p, d, I: l.intensity, c: l.color, c0: d ? Math.cos(l.angle) : -2, c1: d ? Math.cos(l.angle * (1 - l.penumbra)) : -1.5, near: l.shadow.camera.near }; });
  const c = cam.clone(); c.updateMatrixWorld(true); c.setViewOffset(W, H, Re.azar(i, 0) - .5, Re.azar(i, 1) - .5, W, H); if (lente) { const [x, y] = Re.disco(Re.azar(i, 11), Re.azar(i, 12)); Re.correrLente(c, x * lente, y * lente, foco); }
  c.getWorldPosition(O);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    D.set((x + .5) / W * 2 - 1, 1 - (y + .5) / H * 2, .5).applyMatrix4(c.projectionMatrixInverse).applyMatrix4(c.matrixWorld).sub(O).normalize(); const k = traza(O.x, O.y, O.z, D.x, D.y, D.z, 2, 1e5, 0); if (k < 0) continue; const tr = T[k], m = mats[tr.m], w = 1 - hu - hv, t = hit.t; let nx = tr.n[0] * w + tr.n[3] * hu + tr.n[6] * hv, ny = tr.n[1] * w + tr.n[4] * hu + tr.n[7] * hv, nz = tr.n[2] * w + tr.n[5] * hu + tr.n[8] * hv; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; if (nx * D.x + ny * D.y + nz * D.z > 0) { nx = -nx; ny = -ny; nz = -nz; }
    const X = O.x + D.x * t, Y = O.y + D.y * t, Z = O.z + D.z * t, nv = Math.max(.02, -(nx * D.x + ny * D.y + nz * D.z)), a2 = Math.max(.002, m.ro ** 4), r = [...m.e], amb = .03 + .06 * (ny * .5 + .5);
    const suma = (lx, ly, lz, e, col, esp) => { const nl = nx * lx + ny * ly + nz * lz; if (nl <= 0) return; let hx = lx - D.x, hy = ly - D.y, hz = lz - D.z; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl; const nh = nx * hx + ny * hy + nz * hz, d = nh * nh * (a2 - 1) + 1, sp = esp ? Math.min(40, a2 / (Math.PI * d * d) / (4 * Math.max(.1, nl * nv)) * nl / (nl + .3)) : 0, fr = (1 - Math.max(0, hx * lx + hy * ly + hz * lz)) ** 5; for (let q = 0; q < 3; q++) { const f0 = .04 * (1 - m.me) + m.c[q] * m.me; r[q] += e * nl * col[q] * (m.c[q] * (1 - m.me) / Math.PI + (f0 + (1 - f0) * fr) * sp); } };
    for (const s of L) { let lx = s.p.x - X, ly = s.p.y - Y, lz = s.p.z - Z; const d = Math.hypot(lx, ly, lz); lx /= d; ly /= d; lz /= d; let at = 1; if (s.d) { at = suave(s.c0, s.c1, -(lx * s.d.x + ly * s.d.y + lz * s.d.z)); if (!at) continue; } if (nx * lx + ny * ly + nz * lz <= 0) continue; if (traza(X + nx * .15, Y + ny * .15, Z + nz * .15, lx, ly, lz, .1, d - s.near, 1)) continue; suma(lx, ly, lz, Math.min(400, s.I * at / (d * d)), [s.c.r, s.c.g, s.c.b], true); }
    for (let q = 0; q < 3; q++) { r[q] += m.c[q] * amb * (m.me ? 1.2 : .5); acc[(y * W + x) * 3 + q] += Math.min(24, r[q]); }
  }
  cuenta++;
}
for (let i = 0; i < acc.length; i++) acc[i] *= expo / cuenta; writeFileSync(salida, Buffer.from(acc.buffer)); console.error(nT, 'triángulos', cuenta, 'muestras, exposición', expo.toFixed(2), 'lente', lente.toFixed(2), 'foco', foco);
