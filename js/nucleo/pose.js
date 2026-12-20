/*!
 * lighting-diagram — esqueleto de las personas: articulaciones con ángulos, límites y cinemática. Sin 3D: son solo cuentas.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 *
 * Un «rig» es un objeto { articulación: [grados…] }. Unidades: cm para una persona de 1,70 m, frente hacia −Z.
 * Lado 0 = izquierda de la persona (−X), lado 1 = derecha (+X). Las poses de serie están en equipo/poses.js.
 *   huesos(rig, medidas) → puntos y ejes de cada hueso, ya apoyados en el piso (o la cadera en el asiento).
 *   alcanzar(rig, medidas, punto, destino) → rig nuevo en el que esa mano, codo, pie, rodilla… llega hasta donde se pueda.
 */
(function (raiz) {
'use strict';
const PI = Math.PI, rad = g => g * PI / 180, gra = r => r * 180 / PI, lim = (v, a, b) => Math.min(b, Math.max(a, v));
/* ---------- Matrices 3×3 (por filas) y vectores ---------- */
const X = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Y = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Z = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const por = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; }, T = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const ap = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const mas = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], menos = (a, b) => mas(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], largo = a => Math.hypot(...a), uni = a => { const l = largo(a) || 1; return a.map(v => v / l); };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- Articulaciones: [nombre para la gente, [[control, mínimo, máximo]…]] ---------- */
const LADO = ['I', 'D'], NOM = ['izquierda', 'derecha'], NOMO = ['izquierdo', 'derecho'];
const ART = {
  cadera: ['Cuerpo', [['Inclinar al frente', -100, 100], ['Inclinar de lado', -100, 100], ['Girar', -180, 180]]],
  torso: ['Torso', [['Doblar al frente', -30, 75], ['Doblar de lado', -35, 35], ['Girar', -50, 50]]],
  cuello: ['Cabeza', [['Bajar o subir', -45, 50], ['Ladear', -35, 35], ['Girar', -75, 75]]]
};
for (const i of [0, 1]) {
  ART['hombro' + LADO[i]] = ['Hombro ' + NOMO[i], [['Al frente', -55, 180], ['Abrir', -30, 160], ['Girar', -100, 100]]]; ART['codo' + LADO[i]] = ['Codo ' + NOMO[i], [['Doblar', 0, 150]]];
  ART['mano' + LADO[i]] = ['Mano ' + NOM[i], [['Doblar muñeca', -75, 75], ['Girar', -90, 90], ['Cerrar dedos', 0, 100]]];
  ART['pierna' + LADO[i]] = ['Pierna ' + NOM[i], [['Al frente', -35, 125], ['Abrir', -35, 75], ['Girar', -50, 70]]]; ART['rodilla' + LADO[i]] = ['Rodilla ' + NOM[i], [['Doblar', 0, 150]]]; ART['pie' + LADO[i]] = ['Pie ' + NOMO[i], [['Punta abajo', -35, 60], ['Girar', -40, 40]]];
}
ART.altura = ['Altura', [['Despegar del piso', 0, 100]]];
const CERO = Object.fromEntries(Object.entries(ART).map(([k, [, c]]) => [k, c.map(() => 0)])); CERO.manoI = CERO.manoD = [0, 0, 22];
/** Rig completo y dentro de límites a partir de uno parcial (o dañado). */
function limpiar(r, base = CERO) { const o = {}; for (const k in ART) { const v = r && Array.isArray(r[k]) ? r[k] : base[k]; o[k] = ART[k][1].map(([, a, b], i) => { const n = Number(v[i]); return Math.round(lim(Number.isFinite(n) ? n : base[k][i], a, b) * 10) / 10; }); } return o; }
const clave = r => Object.keys(ART).map(k => r[k].join(',')).join(';');

/* ---------- Medidas y cinemática directa ---------- */
const L = { espina: 50, brazo: 25, ante: 24.3, muslo: 42.5, pierna: 41, tobillo: 8 };
const MED = { hom: 17.2, cadera: 1, cabeza: 1, asiento: false };
const giro3 = ([f, l, g]) => por(Y(rad(-g)), por(X(rad(-f)), Z(rad(-l))));         // al frente, de lado (a su derecha), girar (a su derecha)
const miembro = ([f, a, g], s) => por(X(rad(f)), por(Z(rad(s * a)), Y(rad(s * g)))); // frente, abrir, girar hacia afuera/adentro
function espina(Rc, t3, cad) { // curva de la columna: se dobla entre la cintura y el pecho
  const en = t => por(Rc, giro3(t3.map(v => v * suave(.05, .62, t)))), N = 20, p = [cad]; for (let i = 0; i < N; i++) p.push(mas(p[i], ap(en((i + .5) / N), [0, L.espina / N, 0])));
  return t => { const R = en(lim(t, 0, 1)); if (t <= 0) return { R, c: mas(cad, ap(R, [0, L.espina * t, 0])) }; if (t >= 1) return { R, c: mas(p[N], ap(R, [0, L.espina * (t - 1), 0])) }; const k = t * N, i = Math.min(N - 1, Math.floor(k)); return { R, c: mas(p[i], menos(p[i + 1], p[i]), k - i) }; };
}
function huesos(rig, med) {
  const r = rig, m = Object.assign({}, MED, med), Rc = giro3(r.cadera), cad = [0, 0, 0], es = espina(Rc, r.torso, cad), { c: cue, R: Rt } = es(1), Rh = por(Rt, giro3(r.cuello)), cab = mas(mas(cue, ap(Rt, [0, 3, .3])), ap(Rh, [0, 12 + 9.5 * (m.cabeza - 1), -1.8]));
  const brazos = [0, 1].map(i => { const s = i ? 1 : -1, l = LADO[i], Ru = por(Rt, miembro(r['hombro' + l], s)), Rf = por(Ru, X(rad(r['codo' + l][0]))), [w, g] = r['mano' + l], Rm = por(Rf, por(Y(rad(s * g)), Z(rad(-s * w)))), H = mas(cue, ap(Rt, [s * m.hom, -5, .6])), C = mas(H, ap(Ru, [0, -L.brazo, 0])), N = mas(C, ap(Rf, [0, -L.ante, 0])); return { s, H, C, N, Ru, Rf, Rm, punta: mas(N, ap(Rm, [0, -15, 0])) }; });
  const piernas = [0, 1].map(i => { const s = i ? 1 : -1, l = LADO[i], Ru = por(Rc, miembro(r['pierna' + l], s)), Rf = por(Ru, X(rad(-r['rodilla' + l][0]))), [p, g] = r['pie' + l], Rp = por(Rf, por(Y(rad(-s * g)), X(rad(-p)))), J = mas(cad, ap(Rc, [s * 8.7 * m.cadera, -2, 1])), R = mas(J, ap(Ru, [0, -L.muslo, 0])), P = mas(R, ap(Rf, [0, -L.pierna, 0])); return { s, J, R, P, Ru, Rf, Rp }; });
  // Apoyo: lo más bajo del cuerpo toca el piso; en una silla, la cadera descansa en el asiento.
  let baja; const ini = m.asiento ? 6 : 0;
  if (m.asiento) baja = -12; else {
    baja = Math.min(cad[1] - 12, cue[1] - 10, es(.5).c[1] - 11, cab[1] - 10.5 * m.cabeza); for (const b of brazos) baja = Math.min(baja, b.C[1] - 4.2, b.N[1] - 3, b.punta[1] - 2, b.H[1] - 6);
    if (!m.busto) for (const q of piernas) baja = Math.min(baja, q.R[1] - 7, q.J[1] - 9, mas(q.P, ap(q.Rp, [0, -8, 8]))[1], mas(q.P, ap(q.Rp, [0, -8, -18]))[1]); else baja = cad[1] - 93;
  }
  const d = [0, r.altura[0] - baja, ini], mv = v => mas(v, d); brazos.forEach(b => { for (const k of ['H', 'C', 'N', 'punta']) b[k] = mv(b[k]); }); piernas.forEach(q => { for (const k of ['J', 'R', 'P']) q[k] = mv(q[k]); });
  return { cad: mv(cad), cue: mv(cue), cab: mv(cab), Rc, Rt, Rh, brazos, piernas, espina: t => { const q = es(t); return { c: mv(q.c), R: q.R }; } };
}

/* ---------- Cinemática inversa ---------- */
/** Ángulos de un miembro para que su hueso de arriba vaya hacia u y el de abajo hacia l (mundo). Rp = ejes de donde nace. */
function angulos(Rp, u, l, s, pierna) {
  const a = ap(T(Rp), uni(u)), ab = Math.asin(lim(s * a[0], -1, 1)), f = Math.abs(a[0]) > .9995 ? 0 : Math.atan2(-a[2], -a[1]), M = por(X(f), Z(s * ab)), q = ap(T(M), ap(T(Rp), uni(l))), e = Math.acos(lim(-q[1], -1, 1));
  const g = Math.hypot(q[0], q[2]) < .06 ? 0 : s * (pierna ? Math.atan2(q[0], q[2]) : Math.atan2(-q[0], -q[2])); return { alza: [gra(f), gra(ab), gra(g)], dobla: [gra(e)] };
}
/** Dónde queda la articulación de en medio para que la punta llegue a «fin»; polo = hacia dónde apunta el codo o la rodilla. */
function dosHuesos(o, fin, a, b, polo) {
  const v = menos(fin, o), n = uni(v), d = lim(largo(v), Math.abs(a - b) + 4, a + b - .05), k = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k)); let p = mas(polo, n, -dot(polo, n)); if (largo(p) < 1e-3) { p = cruz(n, [1, 0, 0]); if (largo(p) < 1e-3) p = [0, 0, 1]; }
  const c = mas(mas(o, n, k), uni(p), h); return { medio: c, fin: mas(o, n, d) };
}
const copia = r => JSON.parse(JSON.stringify(r));
const poloDe = (o, c, f, def) => { const n = uni(menos(f, o)), v = menos(c, o), p = mas(v, n, -dot(v, n)); return largo(p) > 1.2 ? p : def; };
/** Puntos que se pueden jalar en el 3D, con la articulación que se elige al tocarlos. */
const PUNTOS = { cabeza: 'cuello', pecho: 'torso', cadera: 'cadera', codoI: 'hombroI', codoD: 'hombroD', manoI: 'manoI', manoD: 'manoD', rodillaI: 'piernaI', rodillaD: 'piernaD', pieI: 'pieI', pieD: 'pieD' };
function puntos(h) { const [a, b] = h.brazos, [c, d] = h.piernas; return { cabeza: mas(h.cab, ap(h.Rh, [0, 0, -17])), pecho: mas(h.cue, ap(h.Rt, [0, -8, -15])), cadera: mas(h.cad, ap(h.Rc, [0, 0, -15])), codoI: a.C, codoD: b.C, manoI: a.N, manoD: b.N, rodillaI: c.R, rodillaD: d.R, pieI: c.P, pieD: d.P }; }
/** El pie conserva su orientación en el mundo aunque se mueva la pierna. */
function conservarPie(r, i, Rp, med) { const h = huesos(r, med).piernas[i], q = por(T(h.Rf), Rp), s = i ? 1 : -1, f = [-q[2], -q[5], -q[8]]; r['pie' + LADO[i]] = [gra(Math.asin(lim(-f[1], -1, 1))), gra(Math.atan2(s * f[0], -f[2]))]; }
function ponerPierna(r, i, o, fin, polo, Rc) { const l = LADO[i], q = dosHuesos(o, fin, L.muslo, L.pierna, polo), a = angulos(Rc, menos(q.medio, o), menos(q.fin, q.medio), i ? 1 : -1, true); r['pierna' + l] = a.alza; r['rodilla' + l] = a.dobla; }
function alcanzar(rig, med, cual, destino) {
  let r = copia(rig); const h = huesos(r, med), i = cual.endsWith('D') ? 1 : 0, l = LADO[i], s = i ? 1 : -1, b = h.brazos[i], p = h.piernas[i];
  if (cual.startsWith('mano')) { // prueba varias posiciones del codo y se queda con la que llega sin pasarse de los límites (a igualdad, la más parecida a la actual)
    const n = uni(menos(destino, b.H)), act = poloDe(b.H, b.C, b.N, ap(h.Rt, [s * .5, -.5, .8])), perp = v => { const p = mas(v, n, -dot(v, n)); return largo(p) < .05 ? null : uni(p); }, ref = perp(act); let mejor = null;
    for (const c of [act, ...[[.5, -1, .4], [1, -.6, 0], [1, 0, .4], [.4, -.8, -.6], [1, .2, -.4], [0, -1, 0], [.3, 0, 1], [1, .8, 0]].map(([x, y, z]) => ap(h.Rt, [s * x, y, z]))]) {
      const q = dosHuesos(b.H, destino, L.brazo, L.ante, c), a = angulos(h.Rt, menos(q.medio, b.H), menos(q.fin, q.medio), s), t = limpiar(Object.assign(copia(r), { ['hombro' + l]: a.alza, ['codo' + l]: a.dobla })), p = perp(c);
      const e = largo(menos(huesos(t, med).brazos[i].N, mas(b.N, menos(q.fin, b.N)))) + (p && ref ? (1 - dot(p, ref)) * 1.5 : 0); if (!mejor || e < mejor.e - 1e-6) mejor = { e, t };
    }
    r = mejor.t;
  }
  else if (cual.startsWith('codo')) { const a = angulos(h.Rt, menos(destino, b.H), menos(b.N, b.C), s); r['hombro' + l] = a.alza; r['codo' + l] = a.dobla; }
  else if (cual.startsWith('pie')) { ponerPierna(r, i, p.J, destino, poloDe(p.J, p.R, p.P, ap(h.Rc, [s * .12, 0, -1])), h.Rc); r = limpiar(r); conservarPie(r, i, p.Rp, med); }
  else if (cual.startsWith('rodilla')) { const a = angulos(h.Rc, menos(destino, p.J), menos(p.P, p.R), s, true); r['pierna' + l] = a.alza; r['rodilla' + l] = a.dobla; r = limpiar(r); conservarPie(r, i, p.Rp, med); }
  else if (cual === 'cadera') { // agacharse o pararse: baja el cuerpo y los pies se quedan donde están
    const d = destino[1] - puntos(h).cadera[1]; for (const j of [0, 1]) { const q = h.piernas[j]; ponerPierna(r, j, mas(q.J, [0, d, 0]), q.P, poloDe(q.J, q.R, q.P, ap(h.Rc, [j ? .25 : -.25, 0, -1])), h.Rc); } r = limpiar(r); for (const j of [0, 1]) conservarPie(r, j, h.piernas[j].Rp, med); }
  else if (cual === 'pecho') { const v = ap(T(h.Rc), menos(mas(destino, ap(h.Rt, [0, 8, 15])), h.cad)); r.torso = [gra(Math.atan2(-v[2], Math.max(5, v[1]))) * 1.35, gra(Math.atan2(v[0], Math.max(5, v[1]))) * 1.35, r.torso[2]]; }
  else if (cual === 'cabeza') { const v = uni(ap(T(h.Rt), menos(destino, h.cab))); r.cuello = [gra(Math.asin(lim(-v[1], -1, 1))), r.cuello[1], gra(Math.atan2(v[0], -v[2]))]; }
  return limpiar(r);
}
/** Cambia izquierda por derecha. */
function espejo(r) { const o = copia(r); for (const k of ['hombro', 'codo', 'mano', 'pierna', 'rodilla', 'pie']) { o[k + 'I'] = r[k + 'D'].slice(); o[k + 'D'] = r[k + 'I'].slice(); } for (const k of ['cadera', 'torso', 'cuello']) o[k] = [r[k][0], -r[k][1], -r[k][2]]; return o; }

/* ---------- Poses de serie ---------- */
const armadas = {};
/** Rig de una pose de equipo/poses.js: parte de otra («de»), cambia ángulos y lleva muñecas, codos o tobillos a un punto. */
function dePose(id) {
  const P = raiz.LightingDiagramPoses || {}; if (!P[id]) id = 'pie'; if (armadas[id]) return armadas[id]; const p = P[id]; if (!p) return limpiar(null);
  let r = limpiar(p.rig, p.de ? dePose(p.de) : CERO); const med = medidas(id);
  for (const [k, v] of Object.entries(p.lleva || {})) { const i = k.endsWith('D') ? 1 : 0, s = i ? 1 : -1; let h = huesos(r, med); // [x, y, z, polo?]
    if (k.startsWith('mano')) { const b = h.brazos[i], q = dosHuesos(b.H, v.slice(0, 3), L.brazo, L.ante, v[3] || [s, -.6, .4]), a = angulos(h.Rt, menos(q.medio, b.H), menos(q.fin, q.medio), s); r['hombro' + LADO[i]] = a.alza; r['codo' + LADO[i]] = a.dobla; r = limpiar(r); } else r = alcanzar(r, med, k, mas(h.cad, v)); } // pies: medidos desde la cadera
  return (armadas[id] = r);
}
const enSilla = id => { const p = (raiz.LightingDiagramPoses || {})[id]; return !!(p && p.silla); };
const medidas = (id, B) => ({ hom: MED.hom * ((B && B.hombros) || 1), cadera: (B && B.cadera) || 1, cabeza: (B && B.cabeza) || 1, asiento: enSilla(id), busto: id === 'busto' });
/** Rig que se usa: el propio del elemento si tiene, o el de su pose. */
const rigDe = it => (it && it.rig ? limpiar(it.rig, dePose(it.pose)) : dePose((it && it.pose) || 'pie'));
/** Punto de la cara respecto a los pies: [x, y, z] en cm reales para esa estatura. */
function cara(it, B, sinSilla) { const m = Object.assign(medidas(it.pose || 'pie', B), sinSilla ? { asiento: false } : null), h = huesos(rigDe(it), m), e = (it.estatura || 170) / (170 + 20 * (m.cabeza - 1)); return mas(h.cab, ap(h.Rh, [0, 0, -9])).map(v => v * e); }

raiz.LightingDiagramPose = Object.freeze({ ART, PUNTOS, LADO, limpiar, clave, huesos, puntos, alcanzar, espejo, dePose, enSilla, medidas, rigDe, cara, L });
})(typeof window !== 'undefined' ? window : globalThis);
