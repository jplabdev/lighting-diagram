/*!
 * lighting-diagram — cámaras y lentes: cuerpos esculpidos con volúmenes fundidos y barriles torneados. Sin archivos de modelos.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Cada cuerpo es una «función de distancia»: cajas redondeadas, domos y cortes que se funden con más o menos suavidad según la
 * marca; una malla se tiende sobre esa forma (redes de superficie). Encima van las piezas: montura, diales, zapata, pantalla…
 * Medidas en cm, frente hacia −Z, eje óptico en (0, 0), empuñadura hacia +X. Fichas en equipo/formas.js. Sin logotipos.
 */
(function (raiz) {
'use strict';
const Mo = raiz.LightingDiagramModelos; if (!Mo) return;
const PI = Math.PI, abs = Math.abs, max = Math.max, min = Math.min, lim = (v, a, b) => min(b, max(a, v));

/* ---------- Volúmenes ---------- (f = hacia el frente; z de la escena = FRENTE − f) */
const FRENTE = .35;
const caja = (x, y, f, cx, cy, cf, hx, hy, hf, r) => { const a = abs(x - cx) - hx + r, b = abs(y - cy) - hy + r, c = abs(f - cf) - hf + r; const p = a > 0 ? a : 0, q = b > 0 ? b : 0, s = c > 0 ? c : 0; return Math.sqrt(p * p + q * q + s * s) + min(max(a, b, c), 0) - r; };
const domo = (x, y, f, cx, cy, cf, hx, hy, hf) => { const a = (x - cx) / hx, b = (y - cy) / hy, c = (f - cf) / hf, k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt(a * a / hx / hx + b * b / hy / hy + c * c / hf / hf); return k1 < 1e-9 ? -min(hx, hy, hf) : k0 * (k0 - 1) / k1; };
const une = (a, b, k) => { if (k <= 0) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; }, corta = (a, b, k) => -une(-a, -b, k);
/** Tiende una malla sobre d(x, y, f) = 0. paso = tamaño de celda. Los vértices caen en la superficie y las normales salen de su gradiente. */
function malla(T, d, [x0, x1, y0, y1, f0, f1], paso) {
  const nx = Math.ceil((x1 - x0) / paso) + 1, ny = Math.ceil((y1 - y0) / paso) + 1, nz = Math.ceil((f1 - f0) / paso) + 1, V = new Float32Array(nx * ny * nz).fill(1), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => (k * ny + j) * nx + i;
  // Por bloques: donde la forma queda lejos basta un valor (dentro o fuera); solo se calcula a detalle cerca de la superficie.
  const Q = 5, lejos = Q * paso * 2.4; for (let k = 0; k < nz; k += Q) for (let j = 0; j < ny; j += Q) for (let i = 0; i < nx; i += Q) { const c = (Q - 1) / 2, v = d(x0 + (i + c) * paso, y0 + (j + c) * paso, f0 + (k + c) * paso), fijo = abs(v) > lejos, K = min(nz, k + Q), J = min(ny, j + Q), I2 = min(nx, i + Q); for (let a = k; a < K; a++) for (let b = j; b < J; b++) for (let e = i; e < I2; e++) V[at(e, b, a)] = fijo ? v : d(x0 + e * paso, y0 + b * paso, f0 + a * paso); }
  const P = [], N = [], I = [], e = paso * .35, AR = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of AR) if ((m >> a & 1) !== (m >> b & 1)) { const t = c[a] / (c[a] - c[b]); sx += (a & 1) + t * ((b & 1) - (a & 1)); sy += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); sz += (a >> 2) + t * ((b >> 2) - (a >> 2)); n++; }
    let x = x0 + (i + sx / n) * paso, y = y0 + (j + sy / n) * paso, f = f0 + (k + sz / n) * paso, gx, gy, gz;
    for (let r = 0; r < 2; r++) { gx = d(x + e, y, f) - d(x - e, y, f); gy = d(x, y + e, f) - d(x, y - e, f); gz = d(x, y, f + e) - d(x, y, f - e); const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= l; gy /= l; gz /= l; if (r === 0) { const v = lim(d(x, y, f), -paso, paso); x -= gx * v; y -= gy * v; f -= gz * v; } }
    id[at(i, j, k)] = P.length / 3; P.push(x, y, FRENTE - f); N.push(gx, gy, -gz);
  }
  const quad = (a, b, p, q, inv) => { if (min(a, b, p, q) < 0) return; inv ? I.push(a, p, b, b, p, q) : I.push(a, b, p, b, q, p); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = V[at(i, j, k)] < 0;
    if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], s); if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], !s); if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], s); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

/* ---------- Estilos de cuerpo ----------
 * eje: cuánto se corre el eje óptico hacia el lado sin empuñadura (fracción del ancho) · r: canto del cuerpo · jb/jt: ancho de la joroba abajo y arriba
 * jf: cuánto vuela al frente · fun: qué tan fundida está · emp: ancho de la empuñadura · er: su redondez · bayo: radio de la montura */
const EST = {
  sony: { eje: .09, r: .4, jb: 4.9, jt: 2.7, jf: .35, fun: .12, emp: 3.5, er: 1.05, eb: .5, bayo: 3.1, aro: 'plata' }, canon: { eje: .115, r: .95, jb: 5.4, jt: 2.5, jf: .1, fun: 1.5, emp: 3.4, er: 1.35, eb: 1, bayo: 3.45 },
  reflexC: { eje: .03, r: 1.1, jb: 6.4, jt: 3, jf: .9, fun: 1.7, emp: 3.7, er: 1.4, eb: 1.1, bayo: 3.4 }, reflexN: { eje: .04, r: .9, jb: 6, jt: 3.1, jf: 1, fun: 1.1, emp: 3.7, er: 1.3, eb: .9, bayo: 3.2 },
  nikon: { eje: .125, r: .5, jb: 5.5, jt: 3, jf: .75, fun: .3, emp: 3.4, er: 1.15, eb: .5, bayo: 3.55 }, fuji: { eje: .05, r: .32, jb: 4.5, jt: 2.3, jf: .15, fun: .1, emp: 2.7, er: .8, eb: .35, bayo: 2.95 },
  pana: { eje: .085, r: .55, jb: 5.6, jt: 3.4, jf: .5, fun: .35, emp: 3.5, er: 1.15, eb: .6, bayo: 3.4 }, leica: { eje: .07, r: .85, jb: 5.4, jt: 4, jf: .1, fun: .25, emp: 3.4, er: 1.2, eb: 1.2, bayo: 3.45 },
  om: { eje: .07, r: .42, jb: 4.7, jt: 2.6, jf: .25, fun: .15, emp: 3, er: 1, eb: .45, bayo: 2.75 }, hass: { eje: .08, r: .7, jb: 5.6, jt: 4.6, jf: 0, fun: .25, emp: 3.4, er: 1.1, eb: .6, bayo: 3.9 }, gfx: { eje: .09, r: .5, jb: 5.6, jt: 3.7, jf: .3, fun: .25, emp: 3.6, er: 1.15, eb: .5, bayo: 4.05 }
};
function estiloDe(id, f) { const m = id.split('-')[0]; if (f.estilo === 'reflex') return m === 'nikon' ? 'reflexN' : 'reflexC'; if (/gfx/.test(id)) return 'gfx'; return { sony: 'sony', canon: 'canon', nikon: 'nikon', fuji: 'fuji', pana: 'pana', sigma: 'sony', leica: 'leica', om: 'om', hasselblad: 'hass', ricoh: 'fuji' }[m] || 'sony'; }

function armarCamara(k, f, id) {
  const T3 = k.T, en = estiloDe(id, f), S = EST[en], e = f.estilo, pro = e === 'pro', plana = ['plana', 'cine', 'compacta', 'telemetrica'].includes(e), retro = e === 'retro', tele = e === 'telemetrica', mini = e === 'compacta', reflex = e === 'reflex', clasica = retro || tele || f.plata;
  const w = f.w, hb = plana ? f.h - .25 : pro ? f.h * .845 : reflex ? f.h * .735 : retro ? f.h * .79 : f.h * .795, ht = hb + (plana ? 0 : f.h - hb - .25), T = f.d * (tele ? .72 : mini ? .78 : plana ? .56 : reflex ? .66 : retro ? .66 : .49), sale = mini ? .55 : tele ? .7 : retro ? min(1.5, f.d * .25) : max(.9, (f.d - T) * .86);
  const cx = w * (tele ? .02 : mini ? .03 : plana ? .075 : S.eje), y0 = pro ? -(hb - S.bayo - 1.55) : -hb * .5 - (plana ? .05 : .1), y1 = y0 + hb, xd = cx + w / 2, xi = cx - w / 2, gw = min(S.emp, w * (mini || tele ? .2 : .285)) * (pro ? 1.08 : 1), gx = xd - gw / 2, r = tele ? T * .46 : mini ? .6 : clasica ? .32 : S.r, B = f.boca ? min(S.bayo, f.boca / 2 + .25) : S.bayo;
  const suaveE = retro || tele || mini ? .25 : S.eb, gy1 = y1 - (retro || tele || mini ? hb * .2 : .25), incl = retro || tele || mini ? 0 : .3;
  const base = (x, y, p) => { // cuerpo sin joroba
    let d = caja(x, y, p, cx, (y0 + y1) / 2, -T / 2, w / 2, hb / 2, T / 2, min(r, T * .48)); if (en === 'sony' && !plana) d = corta(d, (y - y1 + (p + .5) * .9) * .743, .1); // bisel delantero de la tapa
    if (!tele || sale > .3) { // empuñadura: más saliente arriba, con el dorso fundido y la cara superior inclinada
      const t = lim((y - y0) / hb, 0, 1), ade = sale * (mini ? 1 : .84 + .16 * Math.sin(t * PI * .9)), er = min(S.er, gw * .46, (T + ade) / 2 - .05) * (retro || mini ? .8 : 1); let g = caja(x, y, p, gx + .02, (y0 + gy1) / 2 + .03, (ade - T) / 2, gw / 2 * (1 + .03 * (1 - t)), (gy1 - y0) / 2, (T + ade) / 2, er); if (incl) g = corta(g, (y - gy1 + (p - sale * .05) * incl) / Math.hypot(1, incl), .5); d = une(d, g, suaveE); }
    if (pro) { d = une(d, caja(x, y, p, cx, y0 + 1.5, (sale * .34 - T) / 2, w * .5, 1.5, (T + sale * .34) / 2, 1), 1.1); }
    if (!mini && !tele) d = une(d, domo(x, y, p, xd - w * .12, y1 - hb * .34, -T - .05, w * .1, hb * .22, .55), .6); return d; // descanso del pulgar
  };
  const joroba = (x, y, p) => {
    const hj = ht - hb, t = lim((y - y1) / hj, 0, 1.2), y2 = y1 + hj; let d;
    if (reflex) { d = domo(x, y, p, 0, y1 - .7, -T * .5, S.jb * .6, hj + .75, T * .62 + S.jf * .6); d = une(d, caja(x, y, p, 0, y1 + hj * .4, -T * .4, S.jt * .6, hj * .56, T * .46 + S.jf * .8, .8), .9); return corta(d, y - y2 + .05, .5); }
    const media = S.jb / 2 + (S.jt / 2 - S.jb / 2) * (en === 'leica' || en === 'hass' ? t * t * .9 + t * .1 : t), L = Math.hypot(hj, (S.jb - S.jt) / 2), lado = (abs(x) - media) * hj / L, fr = S.jf - t * (en === 'fuji' || en === 'om' ? 1.5 : .9) * (en === 'leica' || en === 'hass' ? .4 : 1), at = -T - (en === 'hass' || en === 'leica' ? .2 : .55);
    d = corta(corta(lado, y - y2, en === 'canon' ? 1 : en === 'leica' || en === 'hass' ? .5 : .3), corta(p - fr, at - p, .1), en === 'canon' ? .9 : .28); return corta(d, y1 - 1.2 - y, 0);
  };
  const entero = plana ? base : (x, y, p) => une(base(x, y, p), joroba(x, y, p), S.fun), hondo = min(T * .6, 1.7);
  const cuerpo = (x, y, p) => { const d = entero(x, y, p), q = Math.sqrt(x * x + y * y); return max(d, -max(q - B * 1.1, -.02 - p), -max(q - B * .78, -hondo - p)); };
  const caj = [xi - .4, xd + .5, y0 - .4, ht + y0 + .5, -T - (reflex ? 2.2 : 1.1), max(sale, S.jf) + (reflex ? 1.6 : .6)], paso = max(.21, w / 56);
  const pint = e === 'cine' ? 'grisCam' : en === 'hass' ? 'grafito' : 'camara', tapaM = f.plata ? 'plataCam' : 'camara';
  // Zonas: piel sintética, tapa (en las clásicas) y resto
  const yT = y1 - hb * (tele ? .24 : .2), yB = y0 + hb * (clasica ? .07 : 0), limite = xi + w * .02;
  const zona = clasica ? (x, y, p) => max(y - yT, yB - y, -p - T * .86) : (x, y, p) => max(en === 'canon' || en === 'reflexC' || en === 'reflexN' || en === 'pana' ? y - (y1 - hb * .2) - (x > gx - gw * .6 ? .55 : 0) : y - (gy1 - .75), y0 + .18 - y, (en === 'sony' || e === 'cine' || en === 'nikon' && !pro ? gx - gw * .62 : limite) - x, -p - T * (en === 'sony' ? .8 : .7));
  const hueco = (x, y) => Math.hypot(x, y) - B * 1.14; // la piel deja libre la montura
  k.pon(malla(T3, (x, y, p) => max(cuerpo(x, y, p), clasica ? yT - .03 - y : -99), caj, paso), clasica ? tapaM : pint); if (clasica) { k.pon(malla(T3, (x, y, p) => max(cuerpo(x, y, p), y - yB - .03), caj, paso), tapaM); k.pon(malla(T3, (x, y, p) => max(cuerpo(x, y, p) + .03, y - yT - .1, yB - .1 - y), caj, paso), 'camara'); }
  k.pon(malla(T3, (x, y, p) => max(cuerpo(x, y, p) - .045, zona(x, y, p), -hueco(x, y)), caj, paso), 'piel');

  /* Piezas: se apoyan en la superficie real */
  const cae = (g, a, b) => { let t = a; for (let i = 0; i < 60 && t > b; i++) { const v = g(t); if (v < .01) break; t -= max(.015, v * .8); } return t; }, arriba = (x, p) => cae(y => cuerpo(x, y, p), ht + y0 + .5, y0), adel = (x, y) => cae(p => cuerpo(x, y, p), sale + 1.2, -T), atras = (x, y) => -cae(p => cuerpo(x, y, -p), T + 1.4, 0), Z = p => FRENTE - p;
  const md = f.plata ? 'plataCam' : 'satinado', dial = (x, p, R, h, mat = md, marcas = true) => { const y = arriba(x, p) - .06; k.cy(R * .93, R * .93, y - .1, y + .12, 'oscuro', x, Z(p), 30); estria(k, R, y + .1, y + h, mat, 56, 'y', x, Z(p)); k.cy(R * .92, R * .86, y + h, y + h + .07, mat, x, Z(p), 40); if (marcas) for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.caja(.07, .02, R * .2, 'rotulo', x + Math.sin(a) * R * .68, y + h + .075, Z(p) + Math.cos(a) * R * .68, 0).rotation.y = a; } return y + h; };
  const boton = (x, p, R = .27, mat = 'satinado') => { const y = arriba(x, p); k.cy(R * 1.25, R * 1.25, y - .1, y + .03, 'oscuro', x, Z(p), 20); k.cy(R, R * .92, y, y + .12, mat, x, Z(p), 20); }, botonB = (x, y, R = .29, mat = 'satinado') => { const p = atras(x, y); k.cz(R * 1.2, R * 1.2, Z(p) - .1, Z(p) + .03, 'oscuro', x, y, 20); k.cz(R, R * .94, Z(p), Z(p) + .13, mat, x, y, 20); };
  // Disparador sobre la empuñadura y rueda delantera
  const sx = gx + (clasica || mini ? 0 : gw * .02), sp = retro ? -T * .28 : tele || mini ? -T * .3 : sale * .52, sy = arriba(sx, sp); k.cy(.95, 1, sy - .25, sy + .1, md, sx, Z(sp), 34); estria(k, .86, sy + .08, sy + .3, md, 40, 'y', sx, Z(sp)); k.cy(.58, .6, sy + .25, sy + .42, en === 'hass' ? 'naranja' : f.plata ? 'plata' : 'satinado', sx, Z(sp), 30); if (en === 'pana' && f.acento) k.cy(1.02, 1.02, sy + .06, sy + .12, 'rojoCam', sx, Z(sp), 40); if (clasica) k.cy(.16, .16, sy + .4, sy + .44, 'oscuro', sx, Z(sp), 12);
  if (!mini && !tele) { const ry = min(gy1 - 1.05, sy - .72), rp = adel(gx, ry) - .5, m = estria(k, .72, -.5, .5, 'satinado', 40, 'y', 0, 0); m.rotation.z = PI / 2; m.position.set(gx, ry, Z(rp)); k.caja(1.25, 1.05, .5, 'oscuro', gx, ry, Z(rp - .18), .3); }
  // Diales de la tapa, según el tipo de cámara
  const at = -T * .56, a1 = gx - gw * .5 - .35;
  if (retro) { dial(a1 + .1, at, 1.12, .62); dial(gx + .15, at - T * .1, .92, .5); dial(xi + 1.7, at, 1.2, .7); k.cy(.42, .42, arriba(a1 + .1, at) + .6, arriba(a1 + .1, at) + .78, md, a1 + .1, Z(at), 18); }
  else if (tele) { dial(gx - gw * .72, at, 1.02, .55); dial(gx + .25, at - .2, .88, .5); }
  else if (mini) { dial(gx - gw * .95, at, .86, .35); boton(gx - gw * 1.5, at, .24); }
  else if (reflex) { dial(xi + 2, at, 1.2, .72); const y = arriba(gx + .1, at - .5); k.caja(3.1, .14, 2.1, 'oscuro', gx - .25, y + .02, Z(at - .35), .4); k.caja(2.8, .1, 1.7, 'lcd', gx - .25, y + .08, Z(at - .35), .2); for (let i = 0; i < 4; i++) boton(gx - 1.2 + i * .72, sale * .02 - .1, .2); }
  else { if (f.lcd) { const y = arriba(gx - .2, at - .4); k.caja(2.5, .14, 1.8, 'oscuro', gx - .25, y + .03, Z(at - .4), .4); k.caja(2.2, .1, 1.45, 'lcd', gx - .25, y + .09, Z(at - .4), .2); } else dial(a1 + .25, at, 1.02, .68); dial(gx + .5, -T + .75, .82, .42, 'satinado', false); if (!f.lcd && !plana) dial(gx - 1, -T + .7, .72, .36, 'satinado', false); boton(gx - .95, -T * .12, .24); boton(gx + .85, -T * .16, .24); if (e === 'ev' && (f.dial || en === 'canon' || en === 'nikon' || en === 'pana')) dial(xi + 1.5, at, en === 'nikon' ? 1.1 : .86, .5, 'satinado', en !== 'canon'); if (plana) boton(a1 - 1.4, at, .3, e === 'cine' ? 'rojoCam' : 'satinado'); }
  // Zapata
  const zx = plana ? -.2 : 0, zp = plana ? -T * .55 : -T * .5, zy = arriba(zx, zp) - (plana ? 0 : .06); k.caja(2.2, .34, 2.1, 'camara', zx, zy - .13, Z(zp), .2); k.caja(2.15, .16, 2.05, 'acero', zx, zy + .02, Z(zp), 0); for (const a of [-1, 1]) { k.caja(.14, .3, 2, 'plata', zx + a * 1, zy + .17, Z(zp), 0); k.caja(.4, .07, 2, 'plata', zx + a * .86, zy + .33, Z(zp), 0); } for (const [a, b] of [[0, 0], [-.28, .45], [.28, .45], [-.28, .72], [.28, .72]]) k.cy(a || b ? .07 : .16, a || b ? .07 : .16, zy + .08, zy + .13, 'cromo', zx + a, Z(zp) + b, 12);
  if (e === 'cine') { for (const x of [xi + 1.4, xi + 4, gx - 2.6]) { const y = arriba(x, -T * .3); k.cy(.32, .36, y - .05, y + .05, 'plata', x, Z(-T * .3), 20); k.cy(.18, .18, y, y + .06, 'oscuro', x, Z(-T * .3), 14); } for (let i = 0; i < 8; i++) k.caja(.06, .14, T * .55, 'oscuro', xi - .01, y0 + 1.6 + i * .42, Z(-T * .5), 0); }
  if (f.micro) for (const a of [-1, 1]) for (let i = 0; i < 5; i++) { const x = zx + a * 1.9 + (i - 2) * .26, y = arriba(x, zp); k.caja(.12, .05, 1.1, 'oscuro', x, y + .01, Z(zp), .4); }
  // Montura: aro de color, brida con tornillos, boca y contactos
  if (f.acento && en === 'sony') k.torno([[B * 1.03, 0], [B * 1.075, 0], [B * 1.08, .04], [B * 1.08, FRENTE + .2]], 'm2#' + f.acento.toString(16).padStart(6, '0'), 0, 0, 0, 72); k.torno([[B * .8, -.1], [B * 1.0, -.1], [B * 1.035, -.02], [B * 1.035, FRENTE + .25]], mini || tele && !f.plata ? 'satinado2' : 'plata2', 0, 0, 0, 72); k.torno([[B * .8, -.1], [B * .79, .5], [B * .6, 1.1]], 'oscuro2', 0, 0, 0, 56); k.cz(B * .8, B * .8, 1.15, 1.2, 'oscuro', 0, 0, 40); k.caja(min(3.6, B * 1.15), min(2.4, B * .77), .06, 'sensor', 0, 0, 1.1, 0); for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * .13; k.cz(.06, .06, .1, .3, 'dorado', Math.cos(a) * B * .7, Math.sin(a) * B * .7, 8); }
  for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .5; k.cz(.13, .13, -.125, -.05, 'acero', Math.cos(a) * B * .91, Math.sin(a) * B * .91, 12); } k.cz(.11, .11, -.14, -.05, en === 'canon' || en === 'reflexC' ? 'rojoCam' : 'blanco', 0, B * .91, 12);
  if (!mini && !tele) { const c = en === 'canon' || en === 'reflexC' || en === 'nikon' || en === 'reflexN' ? [-B * 1.16, -B * .25, .62] : [B * .9, -B * .86, .42], p = adel(c[0], c[1]); k.cz(c[2], c[2] * 1.08, Z(p) - .28, Z(p) + .2, 'satinado', c[0], c[1], 28); if (en === 'nikon' || en === 'canon' || en === 'pana') for (const [a, q] of [[B * 1.17, B * .02], [B * 1.12, -B * .42]]) { const z = adel(a, q); k.caja(.5, .85, .3, 'satinado', a, q, Z(z), .45, [0, 0, .3 * Math.sign(q - .1)]); } }
  // Frente: luz de enfoque, plaquita del modelo y ventanilla del visor directo
  if (!mini) { const x = min(gx - gw * .62, B * .92), y = y1 - hb * (clasica ? .29 : .13), p = adel(x, y); k.cz(.24, .26, Z(p) - .03, Z(p) + .1, 'oscuro', x, y, 18); k.cz(.15, .16, Z(p) - .05, Z(p) + .1, 'ambarCam', x, y, 16); }
  if (tele) { const y = y1 - hb * .13, p = adel(xi + 2.2, y); k.caja(2.3, 1.15, .2, 'oscuro', xi + 2.2, y, Z(p), .3); k.caja(1.9, .82, .22, 'vidrio', xi + 2.2, y, Z(p) - .02, .3); k.caja(1, .6, .2, 'vidrio', 0, y, Z(adel(0, y)), .3); }
  if (f.rojo && !plana) { const y = gy1 - .62 - hb * .08, x = gx - gw * .26, p = adel(x, y); k.caja(.55, .4, .12, 'rojoCam', x, y, Z(p), .2, [0, -.35, -.5]); } if (f.acento && en === 'leica') k.cz(.48, .5, Z(adel(0, y1 - .7)) - .06, Z(adel(0, y1 - .7)) + .1, 'rojoCam', 0, plana ? y1 - .75 : y1 + .35, 26);
  // Espalda: ocular, pantalla abatible, botones, palanquita y rueda
  if (!plana) { const y = y1 + (ht - hb) * .28, p = atras(0, y), a = reflex ? 3.5 : 3.3, h = reflex ? 2.5 : 2.2; k.caja(a, h, 1.1, 'goma', 0, y, Z(p) + .35, .32); k.caja(a * .72, h * .66, .3, 'oscuro', 0, y, Z(p) + .84, .4); k.caja(a * .46, h * .44, .1, 'vidrio', 0, y, Z(p) + .98, .4); estria(k, .34, -.18, .18, 'satinado', 18, 'y', 0, 0).position.set(a / 2 + .1, y + .3, Z(p) - .1); }
  else if (f.visor) { const x = xi + 1.9, y = y1 - 1.15; k.caja(2.5, 1.7, .9, 'goma', x, y, Z(atras(x, y)) + .25, .35); k.caja(1.4, .9, .1, 'vidrio', x, y, Z(atras(x, y)) + .69, .4); }
  const pw = min(7.9, w * .57), ph = min(5.4, hb * .68), px = cx - w * .5 + pw / 2 + w * .05, py = y0 + ph / 2 + hb * .08, zb = Z(-T); k.caja(pw, ph, .5, 'camara', px, py, zb + .12, .18); k.caja(pw - .35, ph - .35, .1, 'pantalla', px, py, zb + .37, .25); k.caja(.16, ph * .7, .3, 'oscuro', px - pw / 2 - .05, py, zb + .1, .3);
  const bx = (px + pw / 2 + xd) / 2 - .1; { const y = py - ph * .06; k.cz(1.02, 1.02, zb - .1, zb + .12, 'oscuro', bx, y, 40); estria(k, .98, zb + .05, zb + .3, 'satinado', 50, 'z', bx, y); k.cz(.5, .52, zb + .1, zb + .34, 'camara', bx, y, 28); for (const q of [-1, 1]) for (const s of [0, 1]) k.caja(s ? .05 : .2, s ? .2 : .05, .04, 'rotulo', bx + (s ? 0 : q * .74), y + (s ? q * .74 : 0), zb + .31, 0); }
  for (const [x, y] of [[bx - .55, py + ph * .24], [bx + .5, py + ph * .24], [bx - .5, py - ph * .33], [bx + .45, py - ph * .33]]) botonB(x, y, .25); botonB(bx + .1, py + ph * .42, .24); { const x = bx - .05, y = py + ph * .31, p = atras(x, y); k.cz(.3, .34, Z(p), Z(p) + .28, 'goma', x, y, 18); } if (!plana) for (const x of [xi + 1.1, xi + 2.1]) botonB(x, y1 - .55, .25);
  // Costado: puertas, tarjeta, anillas; abajo, rosca
  for (const [y, h] of [[y0 + hb * .62, hb * .26], [y0 + hb * .3, hb * .3]]) if (!mini) k.caja(.12, h, T * .5, 'goma', xi - .015, y, Z(-T * .52), .4); if (!mini) k.caja(.12, hb * .5, T * .34, 'camara', xd - .02, y0 + hb * .42, Z(-T * .72), .3);
  for (const [x, s] of [[xi, -1], [xd, 1]]) { const y = y1 - hb * .12; k.cx(.28, s < 0 ? x - .22 : x - .1, s < 0 ? x + .1 : x + .22, 'acero', y, Z(-T * .52), 16); const a = k.pon(new T3.TorusGeometry(.42, .075, 8, 3), 'cromo', x + s * .28, y - .34, Z(-T * .52), 0, PI / 2, 0); a.rotation.z = PI / 2; }
  k.cy(.62, .62, y0 - .03, y0 + .1, 'acero', 0, Z(-T * .5), 26); k.cy(.32, .32, y0 - .04, y0 + .1, 'oscuro', 0, Z(-T * .5), 18);
  return { abajo: -y0, boca: B };
}
/** Anillo o dial con estrías finas de verdad. eje 'y' o 'z'. */
function estria(k, R, a, b, mat, n, eje, x, q, hondo = .022) {
  const T = k.T, h = b - a, pos = [], idx = [], m = n * 2, c = min(.05, h * .12), ni = [[a, R * (1 - hondo) - c], [a + c, 0], [b - c, 0], [b, R * (1 - hondo) - c]]; for (const [z, rr] of ni) for (let i = 0; i < m; i++) { const t = i / m * 2 * PI, l = rr || R - (i % 2 ? 0 : min(.09, R * hondo)); pos.push(Math.sin(t) * l, z - (a + b) / 2, Math.cos(t) * l); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < m; i++) { const p = j * m + i, s = j * m + (i + 1) % m; idx.push(p, s, p + m, s, s + m, p + m); } for (const [j, s] of [[0, 1], [3, 0]]) { const o = pos.length / 3; pos.push(0, ni[j][0] - (a + b) / 2, 0); for (let i = 0; i < m; i++) { const p = j * m + i, t = j * m + (i + 1) % m; s ? idx.push(o, t, p) : idx.push(o, p, t); } }
  const g0 = new T.BufferGeometry(); g0.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g0.setIndex(idx); const g = g0.toNonIndexed(); g.computeVertexNormals(); if (eje === 'z') g.rotateX(PI / 2); return eje === 'z' ? k.pon(g, mat, x, q, (a + b) / 2) : k.pon(g, mat, x, (a + b) / 2, q);
}

/* ================= Lentes ================= */
// Tramos del barril de la montura (0) al frente (1): [de, a, radio de 0 a 1, qué]. liso | goma (estriado) | metal | aro
const BARRIL = {
  sonyZ: [[0, .07, .8, 'liso'], [.07, .155, .86, 'anillo'], [.155, .31, .9, 'liso'], [.31, .57, .955, 'goma'], [.57, .67, .97, 'liso'], [.67, .83, .985, 'goma'], [.83, 1, 1, 'liso']], sonyF: [[0, .09, .82, 'liso'], [.09, .24, .88, 'anillo'], [.24, .42, .95, 'liso'], [.42, .76, .985, 'goma'], [.76, 1, 1, 'liso']],
  canonZ: [[0, .1, .84, 'liso'], [.1, .25, .9, 'liso'], [.25, .5, .95, 'goma'], [.5, .6, .965, 'liso'], [.6, .75, .975, 'goma'], [.75, .86, .985, 'liso'], [.86, .93, .995, 'anillo'], [.93, 1, 1, 'liso']], canonF: [[0, .16, .9, 'liso'], [.16, .48, .97, 'liso'], [.48, .82, .99, 'anillo'], [.82, 1, 1, 'liso']],
  nikonZ: [[0, .06, .84, 'metal'], [.06, .17, .9, 'anillo'], [.17, .36, .95, 'liso'], [.36, .62, .975, 'goma'], [.62, .7, .985, 'liso'], [.7, .86, .99, 'goma'], [.86, 1, 1, 'liso']], nikonF: [[0, .07, .86, 'metal'], [.07, .22, .97, 'liso'], [.22, .74, 1, 'fino'], [.74, 1, .99, 'liso']],
  fujiZ: [[0, .08, .9, 'liso'], [.08, .2, .95, 'anillo'], [.2, .3, .95, 'liso'], [.3, .62, .975, 'goma'], [.62, .68, .985, 'liso'], [.68, .85, .99, 'goma'], [.85, 1, 1, 'liso']], fujiF: [[0, .1, .9, 'liso'], [.1, .27, .95, 'anillo'], [.27, .38, .95, 'liso'], [.38, .78, .985, 'fino'], [.78, 1, 1, 'liso']],
  artZ: [[0, .06, .84, 'metal'], [.06, .2, .9, 'liso'], [.2, .34, .945, 'liso'], [.34, .6, .965, 'goma'], [.6, .68, .975, 'metal'], [.68, .84, .985, 'goma'], [.84, 1, 1, 'liso']], artF: [[0, .07, .84, 'metal'], [.07, .2, .88, 'anillo'], [.2, .36, .95, 'liso'], [.36, .76, .985, 'goma'], [.76, 1, 1, 'liso']],
  tele: [[0, .05, .62, 'liso'], [.05, .12, .74, 'liso'], [.12, .2, .82, 'collar'], [.2, .32, .84, 'liso'], [.32, .52, .88, 'goma'], [.52, .62, .9, 'liso'], [.62, .78, .94, 'goma'], [.78, .86, .98, 'liso'], [.86, 1, 1, 'liso']], pan: [[0, .22, .9, 'liso'], [.22, .68, 1, 'goma'], [.68, 1, .98, 'liso']], metal: [[0, .12, .86, 'plata'], [.12, .34, .94, 'anillo'], [.34, .46, .93, 'metal'], [.46, .78, 1, 'fino'], [.78, 1, .97, 'metal']]
};
function barrilDe(id, f, zoom) { const m = id.split('-')[0]; if (f.largo < 36 && !f.metal) return BARRIL.pan; if (f.pie || f.largo > 180) return BARRIL.tele; if (f.metal) return BARRIL.metal; const fam = f.arte || m === 'sigma' ? 'art' : m === 'canon' ? 'canon' : m === 'nikon' ? 'nikon' : m === 'fuji' || m === 'om' ? 'fuji' : m === 'pana' || m === 'leica' ? 'nikon' : 'sony'; return BARRIL[fam + (zoom ? 'Z' : 'F')]; }
function armarLente(k, f, zoom, id, bayo) {
  const R = f.dia / 20, L = f.largo / 10, u = t => -L * t, b = barrilDe(id, f, zoom), corto = L < 3.6, pin = f.blanco ? 'marfil' : f.base && f.metal ? 'plataCam' : 'barril', rb = min(bayo * .97, R * .98), rad = q => min(R, max(rb * .96, R * q)), RR = b.map(s => (s[0] === 0 ? min(rb, R * .97) : rad(s[2])));
  k.torno([[rb * .86, .42], [rb * .97, .42], [rb * .97, .02], [rb * .9, 0]].reverse(), 'plata2', 0, 0, 0, 56);
  b.forEach(([a, z, , q], i) => { const r1 = RR[i], r0 = i ? RR[i - 1] : r1, za = u(z), zb = u(a), m = f.blanco && z === 1 ? 'barril' : q === 'plata' ? (f.base || /ttart|hassel/.test(id) ? 'plataCam' : 'barrilMetal') : q === 'metal' && pin === 'barril' ? 'barrilMetal' : pin, bis = min(.07, (zb - za) * .2), salto = r1 - r0 > .03 ? min((zb - za) * .45, (r1 - r0) * 1.5) : bis; // el barril crece en rampa, no en escalón
    if (q === 'goma' || q === 'fino' || q === 'anillo') { estria(k, r1 + .015, za + .03, zb - .03, q === 'goma' ? 'gomaLente' : f.base && f.metal ? 'plataCam' : q === 'anillo' && f.metal ? 'barrilMetal' : 'gomaFina', Math.round(R * (q === 'goma' ? 30 : 44)), 'z', 0, 0, q === 'goma' ? .02 : .011); k.cz(r1 * .985, r1 * .985, za - .01, zb + .01, 'oscuro', 0, 0, 56); }
    else k.torno([[r1 - bis, za], [r1, za + bis], [r1, zb - salto], [max(r0, r1 - .5) - (i ? 0 : bis), zb]], m + '2', 0, 0, 0, 72);
    if (q === 'anillo' && !corto) for (let j = 0; j < 9; j++) { const t = -.9 + j * .225, rr = (i ? RR[i - 1] : r1) + .012; k.caja(j % 2 ? .07 : .22, .02, .16, 'rotulo', Math.sin(t) * rr, Math.cos(t) * rr, zb + .16, 0, [0, 0, -t]); }
    if (q === 'collar') { k.cz(r1 + .16, r1 + .16, za, zb, pin, 0, 0, 60); k.caja(1.7, 2.4, 1.5, pin, 0, -r1 - 1.2, (za + zb) / 2, .3); k.caja(2.3, .75, L * .3, pin, 0, -r1 - 2.6, (za + zb) / 2 - L * .06, .4); estria(k, .85, r1 + .25, r1 + 1, 'goma', 18, 'y', 0, (za + zb) / 2, .08); } });
  const en = t => { const i = max(0, b.findIndex(s => t >= s[0] && t <= s[1])); return RR[i]; }; // radio en un punto
  if (!corto && !f.metal) { // panel de interruptores, botón de retención y marca de montaje
    const i = b.findIndex(s => s[3] === 'liso' && s[0] > .05 && s[1] - s[0] > .08), s = i < 0 ? null : b[i]; if (s) { const c = u((s[0] + s[1]) / 2), l = min(1.9, L * (s[1] - s[0]) * .72), r = RR[i]; const g = new Mo.Kit(k.T); g.caja(.12, 1.25, l, 'oscuro', 0, 0, 0, .3); for (const q of zoom ? [-.3, .3] : [0]) { g.caja(.1, .3, l * .5, 'satinado', .06, q, 0, .4); g.caja(.12, .26, l * .2, 'gris', .1, q, l * .1, .4); } g.g.position.set(-r * .985, .1, c); g.g.rotation.z = PI; k.g.add(g.g); if (/sony.*gm|sony-90|tamron|sigma/.test(id)) k.cx(.34, r * .97, r + .07, 'satinado', 0, c, 20); } }
  if (f.marca) { const r = en(.9) + .01; k.caja(.62, .05, .62, f.marca, -r * .62, r * .785, u(.9), .1, [0, 0, .67]); } if (f.arte) { const r = en(.28); k.cx(.42, -r - .02, -r + .1, 'plata', 0, u(.27), 24); } if (f.oled) { const r = en(.28); k.caja(2.1, .06, .95, 'oscuro', 0, r, u(.26), .2); k.caja(1.7, .06, .6, 'pantalla', 0, r + .02, u(.26), 0); }
  if (f.aro) { const t = b[b.length - 1][0] + .012, r = en(.97) + .012; k.cz(r, r, u(t) - .16, u(t), f.aro, 0, 0, 72, true); }
  // Frente: filo con rosca, aro del nombre, escalones negros y vidrio curvo
  const z1 = u(1), gr = R * (corto ? .42 : f.dia > 80 ? .72 : f.largo < 60 ? .52 : .63), hon = min(L * .22, R * .34), rf = R * .955; k.torno([[gr + (rf - gr) * .28, z1 + hon * .72], [gr + (rf - gr) * .3, z1 + hon * .45], [rf * .94, z1 + hon * .3], [rf * .955, z1 + .06], [R - .05, z1], [R, z1 + .05], [R, z1 + .12]].reverse().reverse(), 'barril2', 0, 0, 0, 72);
  for (let i = 0; i < 4; i++) k.aro(rf * .948, .022, 'oscuro', 0, 0, z1 + .07 + i * .07, 64); const nr = (rf * .94 + gr + (rf - gr) * .3) / 2; for (let i = 0; i < 46; i++) { if (i % 23 > 15) continue; const a = -PI * .42 + i * .058 + (i > 22 ? PI - .42 : 0); k.caja(.085, i % 3 ? .15 : .2, .015, 'rotulo', Math.sin(a) * nr, Math.cos(a) * nr, z1 + hon * .375 - .035, 0, [0, 0, -a]); }
  for (let i = 0; i < 3; i++) k.torno([[gr * (1.02 - i * .0) + (rf - gr) * (.28 - i * .09) - (rf - gr) * .09, z1 + hon * (.8 + i * .09)], [gr + (rf - gr) * (.28 - i * .09), z1 + hon * (.72 + i * .09)]], 'oscuro2', 0, 0, 0, 64);
  k.cz(rf * .97, rf * .97, z1 + hon * 1.35, z1 + hon * 1.4, 'oscuro', 0, 0, 48); const zv = z1 + hon * 1.05, al = gr * (f.dia > 80 ? .3 : .22), cup = q => zv - al * (1 - q * q); k.torno(Array.from({ length: 15 }, (_, i) => [gr * 1.02 * i / 14, cup(i / 14)]), 'cristal1', 0, 0, 0, 64);
  // Dentro del vidrio: elementos apenas visibles, el tono del recubrimiento y el diafragma
  const anillo = (r0, r1, mat) => k.torno(Array.from({ length: 5 }, (_, i) => { const q = r0 + (r1 - r0) * i / 4; return [q * gr, cup(q) - .006 - .004 * Math.sin(PI * i / 4)]; }), mat + '2', 0, 0, 0, 64);
  anillo(.86, .9, 'negroV'); anillo(.66, .84, 'recA'); anillo(.6, .63, 'negroV'); anillo(.34, .56, 'recB'); anillo(.0, .2, 'iris');
}

const lentes = () => (raiz.LightingDiagramFormas || { lentes: {} }).lentes, camaras = () => (raiz.LightingDiagramFormas || { camaras: {} }).camaras;
const dato = (l, id) => { const E = raiz.LightingDiagramEquipo; return E && E[l] && E[l].find(x => x.id === id); };
const BAYO = { 'sony-e': 3.1, 'canon-rf': 3.45, 'canon-ef': 3.4, 'nikon-z': 3.55, 'nikon-f': 3.2, 'fuji-x': 2.95, 'fuji-gfx': 4.05, 'l-mount': 3.4, m43: 2.75, 'hasselblad-x': 3.9, 'fija-x100': 2.8, 'fija-q3': 3.2, 'fija-gr3': 2.3 };
function lente(THREE, id) { const f = lentes()[id]; if (!f) return null; const d = dato('lentes', id), z = d ? d.min !== d.max : true, b = (d && BAYO[d.montura]) || 3.2; return Mo.modelo(THREE, 'lente:' + id, k => { armarLente(k, f, z, id, b); }); }
function camara(THREE, id, idLente) {
  const f = camaras()[id]; if (!f) return null; const g = new THREE.Group(), c = Mo.modelo(THREE, 'camara:' + id, k => armarCamara(k, f, id)); g.add(c); g.userData.abajo = c.userData.abajo;
  const l = idLente && lente(THREE, idLente); if (l) { l.position.z = -.12; g.add(l); } return g;
}
Object.assign(Mo, { camara, lente });
})(typeof window !== 'undefined' ? window : globalThis);
