// Esqueleto: límites, cinemática, espejo, poses de serie y el rig sobre las 14 personas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargar } from '../herramientas/render.mjs';
const ctx = cargar(), { THREE, LightingDiagramPose: P, LightingDiagramPoses: PS, LightingDiagramPersonas: PE, LightingDiagramModelos: M } = ctx;
const d = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), caja = o => { o.updateMatrixWorld(true); return new THREE.Box3().expandByObject(o, true); }, ids = Object.keys(PS);

test('los huesos miden siempre lo mismo y el cuerpo queda apoyado en todas las poses', () => {
  for (const id of ids) { const h = P.huesos(P.dePose(id), P.medidas(id)); for (const b of h.brazos) { assert.ok(Math.abs(d(b.H, b.C) - P.L.brazo) < 1e-6 && Math.abs(d(b.C, b.N) - P.L.ante) < 1e-6, id); } for (const p of h.piernas) assert.ok(Math.abs(d(p.J, p.R) - P.L.muslo) < 1e-6 && Math.abs(d(p.R, p.P) - P.L.pierna) < 1e-6, id); }
  assert.ok(Math.abs(P.huesos(P.dePose('sentado'), P.medidas('sentado')).cad[1] - 12) < 1e-9, 'sentado: la cadera descansa en el asiento');
});
test('un rig dañado se limpia: números dentro de límites y nada de más', () => {
  const r = P.limpiar({ codoD: [900], hombroI: ['x', NaN, -999], torso: 'no', virus: [1], __proto__: { cadera: [5] } }); assert.deepEqual(Object.keys(r).sort(), Object.keys(P.ART).sort()); assert.equal(r.codoD[0], 150); assert.deepEqual([...r.hombroI], [0, 0, -100]); assert.deepEqual([...r.torso], [0, 0, 0]);
  for (const id of ids) for (const [k, [, c]] of Object.entries(P.ART)) c.forEach(([n, a, b], i) => { const v = P.dePose(id)[k][i]; assert.ok(v >= a && v <= b, `${id} ${k} ${n}: ${v}`); });
});
test('jalar una mano o un pie los lleva al punto, o lo más cerca que alcancen', () => {
  const m = P.medidas('pie'), r = P.dePose('pie');
  for (const [c, o] of [['manoD', [30, 130, -25]], ['manoI', [-12, 120, -30]], ['manoD', [20, 165, -12]], ['manoI', [-40, 100, -10]]]) { const h = P.huesos(P.alcanzar(r, m, c, o), m); assert.ok(d(P.puntos(h)[c], o) < 2.5, `${c} a ${o}: quedó a ${d(P.puntos(h)[c], o).toFixed(1)} cm`); }
  const pie = P.huesos(P.alcanzar(r, m, 'pieD', [20, 40, -25]), m); assert.ok(d(P.puntos(pie).pieD, [20, 40, -25]) < 3, `pie ${P.puntos(pie).pieD}`); const lejos = P.huesos(P.alcanzar(r, m, 'manoD', [300, 140, 0]), m).brazos[1]; assert.ok(lejos.N[0] > lejos.H[0] + 45, 'estirada hacia allá');
});
test('agacharse dobla las rodillas, baja la cabeza y deja los pies en el piso', () => {
  const m = P.medidas('pie'), r = P.dePose('pie'), h0 = P.huesos(r, m), p = P.puntos(h0), r1 = P.alcanzar(r, m, 'cadera', [p.cadera[0], p.cadera[1] - 30, p.cadera[2]]), h1 = P.huesos(r1, m);
  assert.ok(r1.rodillaI[0] > 40 && r1.rodillaD[0] > 40); assert.ok(h0.cab[1] - h1.cab[1] > 24 && h0.cab[1] - h1.cab[1] < 36, `bajó ${(h0.cab[1] - h1.cab[1]).toFixed(1)}`); for (const q of h1.piernas) assert.ok(q.P[1] > 4 && q.P[1] < 14, 'pie en el piso');
});
test('espejo: cambia los lados y aplicarlo dos veces regresa a lo mismo', () => {
  for (const id of ids) { const r = P.dePose(id), m = P.medidas(id), e = P.espejo(r); assert.equal(P.clave(P.espejo(e)), P.clave(r)); const a = P.huesos(r, m), b = P.huesos(e, m); assert.ok(d(a.brazos[0].N.map((v, i) => i ? v : -v), b.brazos[1].N) < 1e-6 && d(a.piernas[1].P.map((v, i) => i ? v : -v), b.piernas[0].P) < 1e-6, id); }
});
test('las 14 personas aceptan todas las poses y un rig propio, sin romperse ni hundirse', () => {
  const propio = P.limpiar({ hombroD: [150, 30, 20], codoD: [60], torso: [10, 15, -20], rodillaI: [70], piernaI: [60, 10, 0], cuello: [10, 10, 40] }, P.dePose('pie'));
  for (const per of Object.keys(PE)) { for (const id of ids) { if (id === 'busto') continue; const g = M.persona(THREE, id, null, null, per), b = caja(g); g.traverse(o => { if (o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), `${per} ${id}`); }); if (!PS[id].silla) assert.ok(b.min.y > -7 && b.min.y < (PS[id].rig && PS[id].rig.altura ? 45 : 6), `${per} ${id}: ${b.min.y.toFixed(1)}`); }
    const a = M.persona(THREE, 'pie', null, null, per, propio); assert.notEqual(caja(a).max.y, caja(M.persona(THREE, 'pie', null, null, per)).max.y); }
});
test('la altura de la cara sigue la pose', () => {
  const c = (pose, rig) => P.cara({ pose, rig, estatura: 170 })[1]; assert.ok(Math.abs(c('pie') - 158) < 5, c('pie')); assert.ok(c('cuclillas') < 110 && c('salto') > 165 && c('delado') < 60, [c('cuclillas'), c('salto'), c('delado')].join()); assert.ok(Math.abs(P.cara({ pose: 'pie', estatura: 119 })[1] / c('pie') - .7) < 1e-6);
});
