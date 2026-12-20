// lighting-diagram — renderizador por software (sin GPU) para ver los modelos 3D y hacer los íconos. GPL-3.0.
// Solo para desarrollar. Respeta FrontSide/BackSide como WebGL, así que una cara al revés se nota aquí.
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
/** Carga el programa en este mismo proceso. En un contexto aislado de vm cada cuenta cuesta de 3 a 4 veces más. */
export function cargar() {
  const ctx = globalThis; ctx.window = ctx; ctx.self = ctx;
  const fs = ['vendor/three.min.js', 'js/equipo.js', ...readdirSync(new URL('equipo/', raiz)).filter(f => f.endsWith('.js')).map(f => 'equipo/' + f), 'js/nucleo/pose.js', 'js/nucleo/cabeza.js', 'js/vista3d/modelos.js', 'js/vista3d/camaras.js', 'js/vista3d/persona.js', 'js/vista3d/realista.js', 'js/vista3d/escena.js'];
  for (const f of fs) vm.runInThisContext(readFileSync(new URL(f, raiz), 'utf8'), { filename: f });
  return ctx;
}
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Estudio: dos softboxes, una franja de contra y piso claro (lo que reflejan metales y vidrios). Dirección en ejes de cámara.
function entorno(x, y, z) {
  let e = .42 + .34 * y; const caja = (cx, cy, r, f) => { const d = Math.hypot(x - cx, y - cy); return z > -.2 && d < r ? f * Math.min(1, (r - d) * 5) : 0; };
  return Math.max(.06, e) + caja(-.55, .62, .42, 2.6) + caja(.8, .25, .26, 1.5) + (z < -.1 && Math.abs(y - .5) < .25 ? 1.2 : 0);
}
const K = norm([-.5, .75, .62]), F = norm([.85, .15, .55]), B = norm([.35, .55, -.75]);
// Relieve de granitos (celdas al azar): hacia dónde se inclina la superficie en (x, y) cm.
function granito(x, y) { const e = 11; x *= e; y *= e; const i = Math.floor(x), j = Math.floor(y); let d = 9, gx = 0, gy = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const h = Math.sin((i + a) * 127.1 + (j + b) * 311.7) * 43758.5453, r1 = h - Math.floor(h), r2 = h * 7.13 - Math.floor(h * 7.13), dx = x - (i + a + r1), dy = y - (j + b + r2), q = dx * dx + dy * dy; if (q < d) { d = q; gx = dx; gy = dy; } } return [gx * 1.5, gy * 1.5]; }
/** Dibuja un grupo de three.js. vista = { az, el } en grados desde el frente (−Z). Devuelve RGBA (n × n). */
export function dibujar(THREE, grupo, n, { az = 32, el = 18, ss = 3, margen = .06 } = {}) {
  const N = n * ss, A = az * Math.PI / 180, E = el * Math.PI / 180;
  const ojo = new THREE.Vector3(Math.sin(A) * Math.cos(E), Math.sin(E), -Math.cos(A) * Math.cos(E));
  const V = new THREE.Matrix4().lookAt(ojo, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).invert();
  grupo.updateMatrixWorld(true);
  const mallas = [], caja = new THREE.Box3();
  grupo.traverse(o => { if (o.isMesh && !o.userData.haz && o.visible) { mallas.push(o); caja.expandByObject(o, true); } });
  const centro = caja.getCenter(new THREE.Vector3()), radio = caja.getSize(new THREE.Vector3()).length() / 2, dist = radio * 5.2;
  const tris = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const a = new THREE.Vector3();
  for (const o of mallas) {
    const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, idx = g.index, mw = o.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(mw), m = Array.isArray(o.material) ? o.material[0] : o.material;
    const gr = m.userData && m.userData.grano, U = gr ? g.attributes.uv.array : null, P = new Float32Array(p.count * 3), Q = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).applyMatrix4(mw).sub(centro).applyMatrix4(V); const w = dist / (dist - a.z), X = a.x * w, Y = a.y * w; P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = a.z; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
      if (q) { a.fromBufferAttribute(q, i).applyMatrix3(nm).transformDirection(V); Q[i * 3] = a.x; Q[i * 3 + 1] = a.y; Q[i * 3 + 2] = a.z; }
    }
    tris.push({ P, Q, idx: idx ? idx.array : null, n: idx ? idx.count : p.count, m, gr, U, det: mw.determinant() < 0 ? -1 : 1 });
  }
  const esc = N * (1 - 2 * margen) / Math.max(x1 - x0, y1 - y0), ox = N / 2 - esc * (x0 + x1) / 2, oy = N / 2 + esc * (y0 + y1) / 2;
  const Z = new Float32Array(N * N).fill(-1e9), C = new Float32Array(N * N * 3), NZ = new Float32Array(N * N * 3);
  let descartados = 0, total = 0;
  for (const transp of [false, true]) for (const { P, Q, idx, n: cnt, m, gr, U, det } of tris) {
    const tr = m.transparent && m.opacity < 1; if (tr !== transp) continue;
    const basico = m.isMeshBasicMaterial, c = [m.color.r, m.color.g, m.color.b], me = m.metalness || 0, ro = Math.max(.05, m.roughness == null ? 1 : m.roughness), em = m.emissive ? [m.emissive.r, m.emissive.g, m.emissive.b].map(v => v * (m.emissiveIntensity || 0)) : [0, 0, 0];
    const f0 = c.map(v => .04 * (1 - me) + v * me), alfa = ro * ro, a2 = alfa * alfa, op = tr ? m.opacity : 1;
    for (let t = 0; t < cnt; t += 3) {
      const i = idx ? idx[t] : t, j = idx ? idx[t + 1] : t + 1, k = idx ? idx[t + 2] : t + 2;
      const ax = P[i * 3] * esc + ox, ay = oy - P[i * 3 + 1] * esc, bx = P[j * 3] * esc + ox, by = oy - P[j * 3 + 1] * esc, cx = P[k * 3] * esc + ox, cy = oy - P[k * 3 + 1] * esc;
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-9) continue;
      const frente = area * det < 0; total++; if ((m.side === THREE.FrontSide && !frente) || (m.side === THREE.BackSide && frente)) { descartados++; continue; }
      const X0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5)), X1 = Math.min(N - 1, Math.floor(Math.max(ax, bx, cx) - .5)), Y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - .5)), Y1 = Math.min(N - 1, Math.floor(Math.max(ay, by, cy) - .5));
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const px = x + .5, py = y + .5, u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
        const z = u * P[i * 3 + 2] + v * P[j * 3 + 2] + w * P[k * 3 + 2], o = y * N + x; if (z <= Z[o]) continue;
        let nx = u * Q[i * 3] + v * Q[j * 3] + w * Q[k * 3], ny = u * Q[i * 3 + 1] + v * Q[j * 3 + 1] + w * Q[k * 3 + 1], nz = u * Q[i * 3 + 2] + v * Q[j * 3 + 2] + w * Q[k * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (!frente) { nx = -nx; ny = -ny; nz = -nz; }
        if (gr) { const a = granito((u * U[i * 2] + v * U[j * 2] + w * U[k * 2]) * gr[0], (u * U[i * 2 + 1] + v * U[j * 2 + 1] + w * U[k * 2 + 1]) * gr[0]), f = gr[1] * .3; nx += a[0] * f; ny += a[1] * f; const s = Math.hypot(nx, ny, nz); nx /= s; ny /= s; nz /= s; }
        const col = [0, 0, 0];
        if (basico) { col[0] = c[0]; col[1] = c[1]; col[2] = c[2]; }
        else {
          const nv = Math.max(.02, nz), fr = Math.pow(1 - nv, 5), rz = 2 * nz * nz - 1, rx = 2 * nz * nx, ry = 2 * nz * ny;
          const liso = entorno(rx, ry, rz), rug = .5 + .3 * ry, ev = liso * (1 - Math.min(1, ro * 1.25)) + rug * Math.min(1, ro * 1.25), amb = .5 + .28 * ny;
          let dif = amb, spe = 0;
          for (const [L, I] of [[K, 1.9], [F, .55], [B, .9]]) { const nl = nx * L[0] + ny * L[1] + nz * L[2]; if (nl <= 0) continue; dif += nl * I * .8; const h = norm([L[0], L[1], L[2] + 1]), nh = Math.max(0, nx * h[0] + ny * h[1] + nz * h[2]), d = nh * nh * (a2 - 1) + 1; spe += nl * I * Math.min(6, a2 / (Math.PI * d * d) * .25 / Math.max(.15, nl * nv)); }
          for (let q = 0; q < 3; q++) { const f = f0[q] + (Math.max(1 - ro, f0[q]) - f0[q]) * fr; col[q] = c[q] * (1 - me) * dif * .85 + f * (ev * 1.15 + spe) + em[q] * .55; }
        }
        for (let q = 0; q < 3; q++) C[o * 3 + q] = tr && Z[o] > -1e8 ? C[o * 3 + q] * (1 - op) + col[q] * op : col[q];
        if (tr && Z[o] > -1e8) continue; // lo translúcido no tapa lo que sigue
        Z[o] = z; NZ[o * 3] = nx; NZ[o * 3 + 1] = ny; NZ[o * 3 + 2] = nz;
      }
    }
  }
  // Oclusión ambiental: oscurece los rincones comparando profundidades cercanas.
  const R = Math.max(2, N * .022), out = new Uint8Array(n * n * 4), dirs = Array.from({ length: 12 }, (_, i) => [Math.cos(i * 2.4) * R * (.25 + .75 * (i + 1) / 12), Math.sin(i * 2.4) * R * (.25 + .75 * (i + 1) / 12)]);
  for (let Y = 0; Y < n; Y++) for (let X = 0; X < n; X++) {
    let r = 0, g = 0, b = 0, al = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const x = X * ss + sx, y = Y * ss + sy, o = y * N + x; if (Z[o] < -1e8) continue; let oc = 0; const r0 = R / esc;
      for (const [dx, dy] of dirs) { const x2 = Math.round(x + dx), y2 = Math.round(y + dy); if (x2 < 0 || y2 < 0 || x2 >= N || y2 >= N) continue; const z2 = Z[y2 * N + x2], vx = dx / esc, vy = -dy / esc, vz = z2 - Z[o]; if (z2 < -1e8) continue; const h = (NZ[o * 3] * vx + NZ[o * 3 + 1] * vy + NZ[o * 3 + 2] * vz) / Math.hypot(vx, vy, vz); if (h > .12) oc += h * Math.min(1, r0 * 2.5 / (Math.abs(vz) + 1e-6)); }
      const k = Math.max(.35, 1 - oc / 12 * 1.5), ac = v => { v *= k * .82; return Math.min(1, (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14)); };
      r += ac(C[o * 3]); g += ac(C[o * 3 + 1]); b += ac(C[o * 3 + 2]); al++;
    }
    const i = (Y * n + X) * 4; if (!al) continue; const s = v => Math.round(255 * Math.pow(v / al, 1 / 2.2)); out[i] = s(r); out[i + 1] = s(g); out[i + 2] = s(b); out[i + 3] = Math.round(255 * al / ss / ss);
  }
  return Object.assign(out, { triangulos: total, piezas: mallas.length });
}
