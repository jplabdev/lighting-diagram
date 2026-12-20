/*!
 * lighting-diagram — la persona del set: cuerpo vestido con proporciones reales, con esqueleto (js/nucleo/pose.js). Sin archivos de modelos.
 * Copyright (C) 2026 by.jpfloress — GPL-3.0 (ver LICENSE / see LICENSE).
 * Cada persona es un renglón de equipo/personas.js (cuerpo, peinado, ropa). Figuras genéricas: no representan a nadie.
 * LightingDiagramModelos.persona(THREE, pose, estatura, piel, id, rig) → grupo con los pies en y = 0 (o la cadera sobre el asiento), frente a −Z.
 */
(function (raiz) {
'use strict';
const M = raiz.LightingDiagramModelos; if (!M) return;
const PI = Math.PI, suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, campana = (x, s) => Math.exp(-x * x / (2 * s * s));
const DEF = 'hombre-casual';
const ULTIMOS = []; // cuerpos de poses propias ya armados: se guardan pocos, para no llenar la memoria al mover el esqueleto
function persona(THREE, pose, alto, piel, id, rig, sinSilla) {
  const Ps = raiz.LightingDiagramPose, lista = raiz.LightingDiagramPersonas || {}, cual = lista[id] ? id : DEF, F = lista[cual] || {}, B = Object.assign({ hombros: 1, pecho: 1, cintura: 1, cadera: 1, busto: 0, grosor: 1, cabeza: 1, mandibula: 1 }, F.cuerpo), hs = B.cabeza, liso = F.liso;
  alto = alto || F.estatura || 170; const e = alto / (170 + 20 * (hs - 1)), R0 = Ps.rigDe({ pose, rig }), md = Object.assign(Ps.medidas(pose, B), sinSilla ? { asiento: false } : null), q = Ps.huesos(R0, md);
  const tono = new THREE.Color(piel == null ? F.piel || 0xd8a78c : piel).multiplyScalar(.74).getHex(); /* la piel real refleja menos que el color del botón */
  const base = `persona:${cual}:${alto}:${tono}`, kc = `${base}:${pose === 'busto' ? 'b' : md.asiento ? 's' : 'p'}:${Ps.clave(R0)}`, caida = q.Rh[4] > .55; // ¿la cabeza está derecha? (para el pelo largo)
  const out = new THREE.Group(), cuerpo = M.modelo(THREE, kc, k => armar(k, false)), cabeza = M.modelo(THREE, `${base}:cabeza:${caida ? 1 : 0}`, k => armar(k, true));
  if (rig) { const i = ULTIMOS.indexOf(kc); if (i >= 0) ULTIMOS.splice(i, 1); ULTIMOS.push(kc); if (ULTIMOS.length > 16) M.olvidar(THREE, ULTIMOS.shift()); }
  const mr = q.Rh; cabeza.position.set(...q.cab.map(v => v * e)); cabeza.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(mr[0], mr[1], mr[2], 0, mr[3], mr[4], mr[5], 0, mr[6], mr[7], mr[8], 0, 0, 0, 0, 1));
  out.add(cuerpo, cabeza); out.userData.huesos = q; out.userData.escala = e; out.userData.rig = R0; out.userData.med = md; out.userData.arg = [pose, alto, piel, id, sinSilla]; return out;

  function armar(k, soloCabeza) {
    const V = a => new THREE.Vector3(...a), g = new THREE.Group(), mp = M.material(THREE, tono), tela = c => (liso ? mp : 't#' + (c == null ? 0x55595f : c).toString(16).padStart(6, '0')), oscuro = (c, k) => new THREE.Color(c == null ? 0x55595f : c).multiplyScalar(k).getHex(), camisa = tela(F.colorA), pant = tela(F.arriba === 'vestido' ? F.colorA : F.colorB), borde = tela(oscuro(F.colorA, .8)), larga = ['camisa', 'saco', 'sudadera'].includes(F.arriba), saco = F.arriba === 'saco', sinManga = F.arriba === 'tirantes' || F.arriba === 'vestido', vestido = F.arriba === 'vestido', corto = F.abajo === 'short' || vestido || F.abajo === 'falda', G = B.grosor; mp.roughness = liso ? .6 : .5; k.g.add(g); g.scale.setScalar(e);
    const pon = (geo, mat) => { const m = new THREE.Mesh(geo, mat && mat.isMaterial ? mat : M.material(THREE, mat)); g.add(m); return m; };
    /** Piel de anillos: secciones { c (centro), w, d (medio ancho y fondo), r, f (ejes derecha y frente) } unidas con suavidad. */
    const funda = (sec, mat, n = 28, tapas = true, pasos = 4, pliegue = 0) => {
      const an = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < pasos + (i === sec.length - 2 ? 1 : 0); j++) { const t = j / pasos, A = sec[Math.max(0, i - 1)], B = sec[i], C = sec[i + 1], D = sec[Math.min(sec.length - 1, i + 2)], x = f => cr(f(A), f(B), f(C), f(D), t); an.push({ c: new THREE.Vector3(x(s => s.c.x), x(s => s.c.y), x(s => s.c.z)), w: Math.max(.1, x(s => s.w)), d: Math.max(.1, x(s => s.d)), t: B.t == null ? 0 : B.t + (C.t - B.t) * t, r: B.r.clone().lerp(C.r, t).normalize(), f: B.f.clone().lerp(C.f, t).normalize() }); }
      const pos = [], idx = [], N = an.length;
      an.forEach((s, i) => { for (let j = 0; j < n; j++) { const a = j / n * 2 * PI, c = Math.cos(a), z = Math.sin(a), p = 2.35, l = Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(z), p), -1 / p), o = 1 + pliegue * (Math.sin(i * 1.7 + Math.sin(a * 2) * 2.2) * .5 + Math.sin(i * .8 + a * 3) * .5); pos.push(...s.c.clone().addScaledVector(s.r, c * l * s.w * o).addScaledVector(s.f, z * l * s.d * o).toArray()); } });
      const der = an[Math.min(3, N - 1)].c.clone().sub(an[0].c), gir = an[0].r.clone().cross(an[0].f).dot(der) < 0; const tri = (a, b, c) => idx.push(...(gir ? [a, c, b] : [a, b, c]));
      for (let i = 0; i < N - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; tri(a, b, a + n); tri(b, b + n, a + n); }
      if (tapas) { const a = pos.length / 3; pos.push(...an[0].c.toArray(), ...an[N - 1].c.toArray()); for (let j = 0; j < n; j++) { tri(a, (j + 1) % n, j); tri(a + 1, (N - 1) * n + j, (N - 1) * n + (j + 1) % n); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const malla = pon(geo, mat); malla.userData.an = an; return malla;
    };
    const ejes = (a, b, ref) => { const z = b.clone().sub(a).normalize(), f = ref.clone().addScaledVector(z, -ref.dot(z)); if (f.lengthSq() < 1e-4) f.set(1, 0, 0); f.normalize(); return { f, r: z.clone().cross(f).normalize() }; };
    /** Brazo o pierna: perfil [[t, ancho, fondo, corrimiento al frente]…] a lo largo del hueso a → b. */
    const hueso = (a, b, perfil, mat, ref, pl) => { const x = ejes(a, b, ref); return funda(perfil.map(([t, w, d = w, o = 0]) => ({ c: a.clone().lerp(b, t).addScaledVector(x.f, o), w, d, ...x })), mat, 22, true, 4, pl); };
    const barraP = (a, b, r, mat) => { const m = pon(new THREE.CapsuleGeometry(r, a.distanceTo(b), 4, 8), mat); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(V([0, 1, 0]), b.clone().sub(a).normalize()); return m; };
    /** Dos huesos seguidos (a → b → c) en una sola pieza que se dobla suave en la articulación. t va de 0 a 2. */
    const secs = (a, b, c, perfil, ref, ref2) => { // ref y ref2: el frente de cada hueso
      const u = ejes(a, b, ref), v = ejes(b, c, ref2 || u.f), la = a.distanceTo(b), lb = b.distanceTo(c), R = 7;
      return perfil.map(([t, w, d = w, o = 0]) => {
        const x = t <= 1 ? (t - 1) * la : (t - 1) * lb, m = suave(-R, R, x), A = a.clone().lerp(b, Math.min(1, t)), p0 = t <= 1 ? A : b.clone().lerp(c, t - 1);
        // cerca de la articulación el eje sigue una curva y no un pico
        if (Math.abs(x) < R) { const k = (1 - Math.abs(x) / R) * .25, i = b.clone().addScaledVector(a.clone().sub(b).normalize(), R), j = b.clone().addScaledVector(c.clone().sub(b).normalize(), R); p0.lerp(i.lerp(j, .5), k); }
        const f = u.f.clone().lerp(v.f, m).normalize(), rr = u.r.clone().lerp(v.r, m).normalize(); return { c: p0.addScaledVector(f, o), w, d, r: rr, f };
      });
    };
    const cadena = (a, b, c, perfil, mat, ref, pl, ref2) => funda(secs(a, b, c, perfil, ref, ref2), mat, 24, true, 4, pl);
    const bola = (c, r, mat, s = [1, 1, 1]) => { const m = pon(new THREE.SphereGeometry(r, 24, 18), mat); m.position.copy(c); m.scale.set(...s); return m; };
    const eje = R => ({ r: V([-R[0], -R[3], -R[6]]), f: V([-R[2], -R[5], -R[8]]), u: V([R[1], R[4], R[7]]) }), P = B.pecho, I = B.cintura, K = B.cadera; // r apunta a su izquierda
    const E = t => { const x = q.espina(t), j = eje(x.R); return { c: V(x.c), r: j.r, f: j.f }; }, T = (t, o = 0) => { const x = E(t); return x.c.addScaledVector(x.f, o); };
    const S = (t, w, d, o) => { const x = E(t); return { c: x.c.addScaledVector(x.f, o), w, d, r: x.r, f: x.f, t }; };
    if (!soloCabeza) {
    // Torso: playera hasta la cadera y pantalón debajo.
    const bu = B.busto * 2.1, ho = saco || F.arriba === 'sudadera' ? 1.05 : 1;
    if (!vestido) funda([S(-.17, 11 * K, 9.5 * K, -1), S(-.08, 16.6 * K, 11.6 * K, -1), S(.04, 17 * K, 11.8 * K, -.8), S(.14, 15.8 * I, 11 * I, -.4)], pant, 36, true, 4);
    const baja = saco ? -.13 : F.arriba === 'sudadera' ? -.02 : 0;
    const torso = funda([S(baja, 17.9 * K * ho, 12.9 * K * ho, -.8), S(.12, 17 * (K + I) / 2 * ho, 12.1 * (K + I) / 2 * ho, -.5), S(.32, 14.7 * I * ho, 10.5 * I * ho, 0), S(.52, 15.8 * (P + I) / 2 * ho, 11 * (P + I) / 2 * ho + bu * .3, .2 + bu * .3), S(.68, 17.6 * P * ho, 11.8 * P * ho + bu * .55, .4 + bu * .6), S(.86, 18.8 * B.hombros * ho, 11 * P * ho, 0), S(.94, 17.2 * B.hombros, 9.2, -.3), S(.985, 11.6, 7.6, -.4), S(1.005, 8.4, 6.9, -.35)], camisa, 44, true, 6, liso ? 0 : .008);
    // Punto sobre la tela: t a lo largo del torso, x cm hacia un lado, o cm hacia afuera
    const anillos = torso.userData.an.map(x => ({ x, t: x.t }));
    const sobre = (t, x, o = .25) => { let i = 0; while (i < anillos.length - 2 && t > anillos[i + 1].t) i++; const A = anillos[i], C2 = anillos[i + 1], u = Math.min(1, Math.max(0, (t - A.t) / Math.max(1e-6, C2.t - A.t))), w = A.x.w + (C2.x.w - A.x.w) * u, d = A.x.d + (C2.x.d - A.x.d) * u, c = Math.min(.985, Math.abs(x) / w), z = Math.pow(1 - Math.pow(c, 2.35), 1 / 2.35) * d; return A.x.c.clone().lerp(C2.x.c, u).addScaledVector(A.x.f, z * 1.008 + o).addScaledVector(A.x.r, Math.sign(x) * Math.min(Math.abs(x), w * .985)); };
    /** Tira pegada al torso: puntos [[t, x]…] a la izquierda y a la derecha. */
    const tira = (izq, der, mat, o = .3) => { const pos = [], idx = [], n = 14, en = (l, u) => { const k = u * (l.length - 1), i = Math.min(l.length - 2, Math.floor(k)), f = k - i; return [l[i][0] + (l[i + 1][0] - l[i][0]) * f, l[i][1] + (l[i + 1][1] - l[i][1]) * f]; }; for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) { const a = en(izq, i / n), b = en(der, i / n), v = j / 4; pos.push(...sobre(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, o + .18 * Math.sin(v * PI)).toArray()); } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const nn = geo.attributes.normal, m = new THREE.Vector3().fromBufferAttribute(nn, 32); if (m.dot(E(izq[0][0]).f) < 0) { for (let i = 0; i < idx.length; i += 3) { const x = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = x; } geo.setIndex(idx); geo.computeVertexNormals(); } return pon(geo, mat); };
    const cuello = (w, d, t0, t1, mat) => funda([S(t0, w, d, -.2), S(t1, w * .93, d * .95, -.1)], mat, 32, true, 2);
    if (!liso) {
      if (F.arriba === 'playera') cuello(7.3, 6.7, .99, 1.022, borde);
      if (F.arriba === 'camisa') { cuello(7, 6.5, .99, 1.075, camisa); tira([[.0, -1.3], [.97, -1.3]], [[.0, 1.3], [.97, 1.3]], camisa, .12); for (let i = 0; i < 7; i++) bola(sobre(.1 + i * .13, 0, .45), .5, 'hueso'); for (const s of [-1, 1]) tira([[1.0, s * .4], [.9, s * 3.6]], [[1.0, s * 5.6], [.945, s * 6.4]], camisa, .5); tira([[.78, 5], [.63, 5]], [[.78, 11], [.63, 11]], borde, .05); }
      if (saco) {
        const c2 = tela(F.camisa == null ? 0xf0f0ee : F.camisa); cuello(7, 6.5, .985, 1.07, c2); tira([[1.0, -5.5], [.72, -4.6], [.42, -.5]], [[1.0, 5.5], [.72, 4.6], [.42, .5]], c2, .14); for (const s of [-1, 1]) tira([[1.0, s * .5], [.91, s * 3.2]], [[1.0, s * 5.5], [.955, s * 6]], c2, .5);
        if (F.corbata != null) { tira([[.985, -1.5], [.93, -1.1]], [[.985, 1.5], [.93, 1.1]], tela(F.corbata), 1); tira([[.93, -1.1], [.62, -2.3], [.42, -2.4]], [[.93, 1.1], [.62, 2.3], [.42, 2.4]], tela(F.corbata), .6); }
        for (const s of [-1, 1]) tira([[1.0, s * 5.2], [.74, s * 4.4], [.42, s * .3]], [[1.0, s * 7.6], [.8, s * 10.2], [.42, s * .9]], tela(oscuro(F.colorA, .86)), .7); tira([[.42, -.35], [-.11, -2.4]], [[.42, .35], [-.11, 2.4]], pant, .06); for (const t of [.36, .22]) bola(sobre(t, -2, .4), .9, 'negro'); for (const s of [-1, 1]) tira([[.1, s * 6], [.055, s * 6]], [[.1, s * 13.5], [.055, s * 13.5]], borde, .35); tira([[.76, 6], [.735, 6]], [[.765, 11.5], [.74, 11.5]], borde, .3);
      }
      if (F.arriba === 'sudadera') { cuello(7.4, 6.8, .99, 1.04, borde); funda([S(-.05, 17.6 * K, 12.6 * K, -.8), S(.0, 18.3 * K, 13.2 * K, -.8), S(.03, 18.3 * K, 13.2 * K, -.8)], borde, 40, true, 3); tira([[.3, -7], [.06, -10.5]], [[.3, 7], [.06, 10.5]], camisa, .5); // capucha caída en la espalda y cordones
        funda([S(.86, 8, 2, -11.5 * P), S(.93, 12, 3.6, -11 * P), S(1.02, 11, 3.4, -7.6), S(1.07, 8.4, 1.6, -6)], camisa, 30, true, 5, .02); for (const s of [-1, 1]) barraP(sobre(.95, s * 3.2, .7), sobre(.76, s * 3.6, .9), .28, 'hueso'); }
      if (sinManga) { // piel del escote y tirantes
        funda([S(.87, 19.2 * B.hombros, 11.5 * P, 0), S(.94, 17.75 * B.hombros, 9.75, -.3), S(.985, 11.75, 7.75, -.4), S(1.01, 8.2, 6.9, -.3)], mp, 44, true, 6); for (const s of [-1, 1]) for (const [x, y, z, w] of [[7.5, 10.6, 1, vestido ? 1.1 : 2.3]]) tira([[1.0, s * (x - w * .4)], [.93, s * x], [.83, s * (x + .6)]], [[1.0, s * (x + w * .9)], [.93, s * (x + 2 * w)], [.83, s * (x + 2.2 * w + 1)]], camisa, .75);
      }
    }
    // Cuello
    const et = eje(q.Rt), eh = eje(q.Rh); hueso(V(q.cue).addScaledVector(et.f, -.5), V(q.cab).addScaledVector(eh.f, -2), [[-.15, 6.6, 6.4], [.15, 5.5, 5.6], [.5, 5.15, 5.4], [.9, 5.3, 5.7]].map(([t, w, d]) => [t, w * (.45 + .55 * G), d * (.45 + .55 * G)]), mp, et.f);
    // Cabeza: esfera modelada (cejas, ojos cerrados, nariz, labios, mentón)
    } else {
    const cab = V([0, 0, 0]), up = V([0, 1, 0]), fr = V([0, 0, -1]), rr = V([-1, 0, 0]);
    const forma = (dx, dy, dz) => { // dz > 0 = cara; devuelve [x, y, z] en cm
      const cara = suave(.05, .75, dz), ay = dy, jaw = suave(.15, -.95, dy) * B.mandibula; let x = dx * 7.5 * (1 - .3 * jaw), y = dy * 11.2, z = dz * (dz > 0 ? 9.2 : 10) * (1 - (dz > 0 ? .06 : .34) * jaw);
      const s = (cx, cy, sx, sy) => campana(dx - cx, sx) * campana(ay - cy, sy) * cara, par = (cx, cy, sx, sy) => s(cx, cy, sx, sy) + s(-cx, cy, sx, sy);
      z += 1.95 * s(0, -.15, .085, .085) + 1.15 * s(0, .03, .06, .13) - .5 * s(0, -.3, .12, .05);           // nariz
      z += .55 * par(.085, -.17, .05, .045);                                                             // aletas
      z += -1.25 * par(.36, .12, .13, .09) + .75 * par(.36, .1, .085, .055) + .55 * par(.34, .27, .19, .05); // cuencas, párpados, cejas
      z += .75 * s(0, -.385, .15, .035) + .85 * s(0, -.475, .13, .04) - .45 * s(0, -.43, .17, .016);      // labios
      z += 1.1 * s(0, -.74, .17, .1) - .35 * s(0, -.58, .16, .05); x += Math.sign(dx) * .45 * campana(Math.abs(dx) - .62, .18) * campana(ay + .08, .16) * cara; // mentón y pómulos
      return [x * hs, y * hs, z * hs];
    };
    const enCara = (o, l) => cab.clone().addScaledVector(rr, -o[0] * l).addScaledVector(up, o[1] * l).addScaledVector(fr, o[2] * l);
    const cabeza = (mat, transf, nh = 88, nv = 64) => { const geo = new THREE.SphereGeometry(1, nh, nv), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i), o = transf(forma(dx, dy, dz), dx, dy, dz), w = cab.clone().addScaledVector(rr, -o[0]).addScaledVector(up, o[1]).addScaledVector(fr, o[2]); p.setXYZ(i, w.x, w.y, w.z); } const ix = geo.index.array; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), t = nh * 3 * nv, v = t - t % 3; a.fromBufferAttribute(p, ix[v]); b.fromBufferAttribute(p, ix[v + 1]); c.fromBufferAttribute(p, ix[v + 2]); const nn = b.clone().sub(a).cross(c.clone().sub(a)), cc = a.clone().add(b).add(c).divideScalar(3).sub(cab); if (nn.dot(cc) < 0) for (let i = 0; i < ix.length; i += 3) { const x = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = x; }
      geo.computeVertexNormals(); const nr = geo.attributes.normal, col = nh + 1; for (let f = 0; f <= nv; f++) { const i = f * col, j = i + nh, x = nr.getX(i) + nr.getX(j), y = nr.getY(i) + nr.getY(j), z = nr.getZ(i) + nr.getZ(j), l = Math.hypot(x, y, z) || 1; nr.setXYZ(i, x / l, y / l, z / l); nr.setXYZ(j, x / l, y / l, z / l); } return pon(geo, mat); };
    cabeza(mp, o => o);
    /** Pieza fina sobre la cara, con su propia malla: centro (cx, cy), medio ancho a y alto b; arco la curva; punta la afila. */
    const parche = (cx, cy, a, b, alza, mat, { arco = 0, punta = .5, nx = 16, ny = 6, corte = 9 } = {}) => {
      const pos = [], idx = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const u = i / nx * 2 - 1, v = j / ny * 2 - 1, al = Math.pow(Math.max(0, 1 - u * u), punta), dx = cx + u * a, dy = Math.min(corte, cy + v * b * al) + arco * (1 - u * u), dz = Math.sqrt(Math.max(.01, 1 - dx * dx - dy * dy)), o = forma(dx, dy, dz), l = Math.hypot(...o); pos.push(...enCara(o, 1 + alza * hs / l).toArray()); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q0 = i * (ny + 1) + j; idx.push(q0, q0 + 1, q0 + ny + 1, q0 + 1, q0 + ny + 2, q0 + ny + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); if (new THREE.Vector3().fromBufferAttribute(geo.attributes.normal, Math.floor(nx / 2) * (ny + 1) + (ny >> 1)).dot(fr) < 0) { for (let i = 0; i < idx.length; i += 3) { const x = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = x; } geo.setIndex(idx); geo.computeVertexNormals(); } return pon(geo, mat);
    };
    const peloDe = c => (liso ? mp : 'p#' + (c == null ? 0x2a1e17 : c).toString(16).padStart(6, '0')), pelo = peloDe(F.colorPelo), ella = B.mandibula > 1.1;
    if (!liso) {
      const labio = new THREE.Color(tono).multiply(new THREE.Color(ella ? 0xe08a86 : 0xe6aaa0)).getHex(), ceja = peloDe(oscuro(F.colorPelo == null ? 0x2a1e17 : F.colorPelo, .8));
      for (const s of [-1, 1]) { // ojos con brillo, iris, pupila, pestaña y ceja
        const x = s * .355, y = .105; parche(x, y, .15, .052, .05, 'ojo', { punta: .6 }); parche(x, y + .004, .063, .043, .085, 'g#' + (F.ojos || 0x3b2515).toString(16).padStart(6, '0'), { nx: 12, corte: y + .04 }); parche(x, y + .004, .028, .019, .105, 'pupila', { nx: 8 });
        parche(x, y + .046, .165, .012, .12, pelo, { arco: .018, nx: 14, ny: 2 }); parche(s * .35, ella ? .255 : .245, .185, ella ? .014 : .022, .1, ceja, { arco: ella ? .045 : .022, nx: 14, ny: 3 });
      }
      parche(0, -.39, .225, .03, .05, labio, { arco: .012 }); parche(0, -.462, .195, .046, .06, labio, { arco: -.014, punta: .7 });
    }
    // Peinado: casquete con línea de nacimiento; h dice cuánto pelo hay en cada punto de la cabeza
    const casco = (linea, grueso, onda) => cabeza(pelo, (o, dx, dy, dz) => { const l = linea(dx, dy, dz), h = suave(l - .03, l + .09, dy), s = h > .02 ? 1 + grueso(dx, dy, dz) * h / 10 + onda(dx, dy, dz) * h / 10 : .93; return o.map(v => v * s); }, ...(tp === 'rizado' ? [96, 64] : [72, 48]));
    const oreja = dx => suave(.5, .95, Math.abs(dx)), hilos = (dx, dy, dz) => .12 * Math.sin(dx * 46 + dz * 13), tp = F.pelo || 'corto';
    if (!liso && tp !== 'ninguno') {
      if (tp === 'corto') casco((dx, dy, dz) => dz > 0 ? .52 - .12 * Math.abs(dx) + .03 * Math.sin(dx * 9) - oreja(dx) * .42 : -.22 - .2 * suave(0, -.8, dz), (dx, dy) => 1 + .9 * suave(.2, 1, dy), hilos);
      if (tp === 'entradas') casco((dx, dy, dz) => dz > 0 ? .68 + .16 * campana(Math.abs(dx) - .45, .16) - oreja(dx) * .62 : -.2 - .15 * suave(0, -.8, dz), () => .45, (dx, dy, dz) => hilos(dx, dy, dz) * .4);
      if (tp === 'rizado') casco((dx, dy, dz) => dz > 0 ? .5 - .1 * Math.abs(dx) - oreja(dx) * .5 : -.42, (dx, dy, dz) => 4.6 + 1.2 * suave(0, .9, dy) - 1.6 * suave(.2, 1, dz), (dx, dy, dz) => .55 * Math.sin(dx * 19 + dy * 7) * Math.sin(dy * 21 + 1) + .45 * Math.sin(dz * 23 + dx * 11) * Math.cos(dy * 17));
      if (['largo', 'corte', 'recogido', 'coleta'].includes(tp)) {
        const atado = tp === 'recogido' || tp === 'coleta'; casco((dx, dy, dz) => dz > 0 ? (atado ? .56 : .6) - .18 * Math.pow(Math.abs(dx), 1.5) - oreja(dx) * .42 : atado ? -.3 : -.5, (dx, dy) => (atado ? .7 : 1.1) + .6 * suave(.3, 1, dy), (dx, dy, dz) => hilos(dx, dy, dz) * .7);
        const ej = { r: rr, f: fr }, Pn = (y, z) => cab.clone().addScaledVector(up, y * hs).addScaledVector(fr, z * hs);
        if (!atado) { const L = tp === 'largo', abajo = L ? caida ? -27 : -15 : -11.5; // cortina atrás y a los lados, abierta al frente
          const pos = [], idx = [], n = 34, m = 14; for (let c = 0; c < 2; c++) for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const t = i / m, a = (-1 + 2 * j / n) * (2.12 - .25 * t), y = 6.4 + (abajo - 6.4) * t, k = suave(0, .28, t), w = (6.9 + 1.7 * k + (L ? 1.9 : 1.1) * Math.sin(t * PI * .62)) - c * 1.3, d = (7.8 + 2.9 * k - (L ? 2.6 * t : 0)) - c * 1.4, o = .22 * Math.sin(j * 2.1 + t * 3) + .12 * Math.sin(j * 4.7), cur = L ? 0 : 1.3 * suave(.6, 1, t), x = Math.sin(a) * (w + o - cur), z = -Math.cos(a) * (d + o - cur) + (Math.cos(a) < 0 ? -1 * t : 0); pos.push(...Pn(y, z).addScaledVector(rr, x * hs).toArray()); }
          const N = (m + 1) * (n + 1), tri = (a, b, c) => idx.push(a, b, c), de = (c, i, j) => c * N + i * (n + 1) + j; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { tri(de(0, i, j), de(0, i + 1, j), de(0, i, j + 1)); tri(de(0, i, j + 1), de(0, i + 1, j), de(0, i + 1, j + 1)); tri(de(1, i, j), de(1, i, j + 1), de(1, i + 1, j)); tri(de(1, i, j + 1), de(1, i + 1, j + 1), de(1, i + 1, j)); } for (let j = 0; j < n; j++) { tri(de(0, m, j), de(1, m, j), de(0, m, j + 1)); tri(de(0, m, j + 1), de(1, m, j), de(1, m, j + 1)); } for (const j of [0, n]) for (let i = 0; i < m; i++) { const x = [de(0, i, j), de(1, i, j), de(0, i + 1, j), de(1, i + 1, j)]; if (j) { tri(x[0], x[2], x[1]); tri(x[1], x[2], x[3]); } else { tri(x[0], x[1], x[2]); tri(x[1], x[3], x[2]); } }
          const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const med = de(0, 4, n / 2), nr = new THREE.Vector3().fromBufferAttribute(geo.attributes.normal, med); if (nr.dot(fr) > 0) { for (let i = 0; i < idx.length; i += 3) { const x = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = x; } geo.setIndex(idx); geo.computeVertexNormals(); } pon(geo, pelo); }
        if (tp === 'recogido') { const c = Pn(6.2, -10.4); bola(c, 4 * hs, pelo, [1, .92, .88]); const a = pon(new THREE.TorusGeometry(2.9 * hs, 1.15 * hs, 10, 28), pelo); a.position.copy(Pn(6.2, -11.6)); a.quaternion.setFromUnitVectors(V([0, 0, 1]), fr.clone().negate()); }
        if (tp === 'coleta') { const p = !caida ? [[4.5, -10.6, 1.9], [4, -12.6, 2.6], [-2, -12.6, 2.7], [-10, -12, 2.2], [-15, -11.6, .7]] : [[4.5, -10.2, 1.9], [3.6, -14.4, 2.7], [-2, -15.6, 2.9], [-10, -14.6, 2.4], [-17, -14, .6]]; funda(p.map(([y, z, w]) => ({ c: Pn(y, z), w: w * hs, d: w * .85 * hs, ...ej })), pelo, 20, true, 5, .03); const a = pon(new THREE.TorusGeometry(1.9 * hs, .6 * hs, 8, 24), 'negro'); a.position.copy(Pn(4.5, -10.4)); a.quaternion.setFromUnitVectors(V([0, 0, 1]), fr.clone().negate()); }
      }
      if (F.barba) cabeza(pelo, (o, dx, dy, dz) => { const borde2 = -.2 - .2 * campana(dx, .2) + .28 * oreja(dx), boca = campana(dx, .17) * campana(dy + .42, .075), h = suave(borde2 + .05, borde2 - .07, dy) * suave(-.25, .05, dz) * (1 - suave(.45, .8, boca)); const s = h > .05 ? 1 + (.75 + .12 * Math.sin(dx * 50 + dy * 30)) * h / 10 : .93; return o.map(v => v * s); });
    }
    for (const s of [-1, 1]) { const c = cab.clone().addScaledVector(rr, s * 7.35 * hs).addScaledVector(up, -.4 * hs).addScaledVector(fr, -.9 * hs), m = bola(c, hs, mp, [.7, 2.8, 1.8]); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rr.clone().negate(), up, fr.clone())); }
    } if (!soloCabeza) {
    // Brazos: manga corta, antebrazo y mano con dedos
    const et = eje(q.Rt), ep = eje(q.Rc);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, br = q.brazos[i], H = V(br.H), C = V(br.C), N = V(br.N), ref = eje(br.Ru).f, ref2 = eje(br.Rf).f;
      const Hi = H.clone().addScaledVector(et.r, s * 8).addScaledVector(et.u, .4); const esc = l => l.map(([t, w, d, o]) => [t, w * G, d * G, o]), hombro = [[0, 3.2, 4.2], [.45, 4.6, 5.6], [.8, 5.4, 6.1], [1.04, 5.8, 6.2]];
      const antebrazo = [[.65, 4.3, 4.6], [.85, 3.95, 4.1], [1, 3.8, 3.9], [1.12, 4, 4.1], [1.28, 4.15, 4.2], [1.55, 3.5, 3.5], [1.85, 2.6, 2.3], [2, 2.7, 2]];
      if (sinManga && !liso) funda([...secs(Hi, H, C, esc([...hombro.map(([t, w, d]) => [t, w * .93, d * .93]), [1.2, 5.1, 5.4], [1.42, 4.6, 4.9]]), ref, ref), ...secs(H, C, N, esc(antebrazo), ref, ref2)], mp, 24, true, 4);
      else if (larga && !liso) { const W2 = C.clone().lerp(N, .93); funda([...secs(Hi, H, C, esc([...hombro, [1.25, 5.7, 6], [1.45, 5.4, 5.7]]), ref, ref), ...secs(H, C, W2, esc([[.7, 5, 5.3], [1, 4.7, 4.9], [1.2, 4.7, 4.9], [1.6, 4.2, 4.3], [1.9, 3.7, 3.7], [2, 3.8, 3.8]]), ref, ref2)], camisa, 24, true, 4, .016); if (F.arriba === 'sudadera') hueso(C.clone().lerp(N, .86), C.clone().lerp(N, .95), esc([[0, 3.6, 3.5], [.5, 3.9, 3.8], [1, 3.4, 3.3]]), borde, ref2); if (saco) hueso(C.clone().lerp(N, .9), C.clone().lerp(N, .965), esc([[0, 3.3, 3.2], [1, 3.4, 3.3]]), tela(F.camisa == null ? 0xf0f0ee : F.camisa), ref2); }
      else cadena(Hi, H, C, esc([...hombro, [1.2, 5.7, 6], [1.4, 5.6, 5.8], [1.6, 5.7, 5.9]]), camisa, ref, liso ? 0 : .012, ref);
      const W = C.clone().lerp(N, .96); if (liso || !(sinManga || larga)) cadena(H, C, N, esc([[.4, 4.6, 4.8], [.65, 4.3, 4.6], [.85, 3.95, 4.1], [1, 3.8, 3.9], [1.12, 4, 4.1], [1.28, 4.15, 4.2], [1.55, 3.5, 3.5], [1.85, 2.6, 2.3], [2, 2.7, 2]]), mp, ref, 0, ref2); else if (larga) hueso(C.clone().lerp(N, .8), N, esc([[0, 2.7, 2.5], [1, 2.7, 2]]), mp, ref2);
      const mk = .4 + .6 * G, em = eje(br.Rm), dir = em.u.clone().negate(), lado = em.r.clone().multiplyScalar(-s), adelante = em.f, dedos = R0['mano' + (i ? 'D' : 'I')][2], en = (l, a, o) => W.clone().addScaledVector(dir, l * mk).addScaledVector(adelante, a * mk).addScaledVector(lado, o * mk); // palma hacia el cuerpo
      funda([[0, 2.4, 1.7], [3, 3.6, 1.6], [6, 4.1, 1.5], [8.8, 3.9, 1.2]].map(([l, w, d]) => ({ c: en(l, 0, 0), w: w * mk, d: d * mk, r: adelante, f: lado })), mp, 20, true, 3);
      for (let f = 0; f < 4; f++) { const a = 2.9 - f * 1.95, l = [6.6, 7.4, 7, 5.6][f]; const g1 = dedos * .9 * PI / 180, g2 = dedos * 1.9 * PI / 180, p0 = en(8, a, 0), p1 = en(8 + l * .52 * Math.cos(g1), a * .97, -l * .52 * Math.sin(g1)), p2 = en(8 + l * (.52 * Math.cos(g1) + .48 * Math.cos(g2)), a * .9, -l * (.52 * Math.sin(g1) + .48 * Math.sin(g2))); for (const [x, y, r] of [[p0, p1, .92], [p1, p2, .82]]) { const m = pon(new THREE.CapsuleGeometry(r * mk, x.distanceTo(y), 4, 8), mp); m.position.copy(x).lerp(y, .5); m.quaternion.setFromUnitVectors(V([0, 1, 0]), y.clone().sub(x).normalize()); } }
      { const a = en(2, 3.2, -.4), b = en(6.6, 5.3, -1.5), m = pon(new THREE.CapsuleGeometry(1.1 * mk, a.distanceTo(b), 4, 8), mp); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(V([0, 1, 0]), b.clone().sub(a).normalize()); }
      if (pose === 'busto') continue;
      // Piernas: pantalón recto y tenis
      const pn = q.piernas[i], J = V(pn.J), R = V(pn.R), P = V(pn.P), rm = eje(pn.Ru).f, rp = eje(pn.Rf).f;
      if (corto && !liso) { // pierna a la vista; el short o la falda va aparte
        cadena(J, R, P, esc([[0, 8.4, 9.2], [.3, 8, 8.8], [.7, 6.4, 6.9], [.92, 5.5, 5.9], [1.02, 5.2, 5.7], [1.15, 5, 5.4], [1.35, 5.2, 6, -.9], [1.6, 4.3, 4.8, -.5], [1.88, 3.3, 3.7], [2.03, 3.4, 4]]), mp, rm, 0, rp);
        if (F.abajo === 'short') { bola(J, 9.4 * K, pant, [.95, 1, 1.02]); hueso(J, R, [[0, 9.5 * K, 10.6 * K], [.3, 9.6 * K, 10.5 * K], [.66, 9.3 * K, 9.8 * K], [.7, 9 * K, 9.5 * K]], pant, rm, .012); }
      } else bola(J, 9.2 * K, pant, [.95, 1, 1.02]), cadena(J, R, P, [[0, 9.1, 10.2], [.25, 8.9, 9.8], [.6, 7.8, 8.3], [.85, 7, 7.3], [1, 6.8, 7.1], [1.15, 6.6, 6.9], [1.35, 6.6, 7.1, -.4], [1.65, 6, 6.3, -.2], [1.92, 5.9, 6.3], [2.02, 6, 6.4]].map(([t, w, d, o]) => { const g2 = (K * .6 + G * .4) + (1 - (K * .6 + G * .4)) * suave(.6, 1.9, t) * .4; return [t, w * g2, d * g2, o]; }), pant, rm, liso ? 0 : .01, rp);
      const ez = eje(pn.Rp), sube = ez.u, punta = ez.f, lat = ez.r;
      const pz = (l, y) => P.clone().addScaledVector(punta, l).addScaledVector(sube, y - 8), seccion = (l, y, w, h) => ({ c: pz(l, y), w, d: h, r: lat, f: sube });
      const cz = tela(F.colorZ == null ? 0xd9dadb : F.colorZ), zp = F.zapatos || 'tenis', zk = .45 + .55 * (hs > 1.1 ? 1.1 : G), sec = (l, y, w, h) => seccion(l * zk, y, w * zk, h);
      if (liso) funda([sec(-6.5, 3.6, 2.6, 3), sec(-4, 4.6, 3.4, 4.4), sec(1, 5, 3.6, 4.6), sec(7, 3.2, 4.2, 3), sec(13, 2, 4.2, 1.9), sec(17, 1.5, 2.6, 1.2)], mp, 24, true, 4);
      else if (zp === 'tacon') { funda([sec(-6, 7.4, 2, 2), sec(-4, 7.2, 2.9, 2.6), sec(1, 5.4, 2.8, 1.5), sec(6, 3, 3.5, 1.5), sec(11, 2.1, 4, 1.6), sec(15.5, 1.6, 2.4, 1.1), sec(17.5, 1.3, .7, .6)], cz, 22, true, 4); funda([sec(-6.5, 7, 3, 1.6), sec(-2, 7.6, 3, 1.8), sec(5, 4.6, 3.3, 1.9), sec(10, 3, 3.5, 1.4)], mp, 20, true, 3); const h0 = pz(-4.8 * zk, 6.4), h1 = pz(-5.2 * zk, .1); hueso(h0, h1, [[0, 1.5, 1.5], [.5, .7, .7], [1, .6, .6]], cz, punta); }
      else if (zp === 'vestir') { funda([sec(-7.4, 4, 2.4, 2.2), sec(-5.6, 4.6, 3.5, 3.2), sec(-1, 5.2, 3.8, 4), sec(5, 4, 4, 3), sec(11, 2.9, 4.5, 2), sec(16, 2.4, 4, 1.5), sec(19.4, 2, 2, .9)], cz, 24, true, 4); funda([sec(-7.6, .9, 2.8, .9), sec(-5, .9, 3.9, .9), sec(4, 1, 4.1, .7), sec(11, 1, 4.8, .7), sec(16.6, 1, 4.3, .7), sec(20, 1.1, 2, .6)], 'oscuro', 24, true, 3); for (let i = 0; i < 4; i++) barraP(pz((2.5 + i * 1.6) * zk, 7.3 - i * .55).addScaledVector(lat, -1.5), pz((2.5 + i * 1.6) * zk, 7.3 - i * .55).addScaledVector(lat, 1.5), .2, 'negro'); }
      else { funda([sec(-7.6, 4.6, 2.6, 2.4), sec(-6, 5.2, 3.9, 3.9), sec(-1, 5.6, 4.2, 4.6), sec(5, 4.6, 4.5, 3.6), sec(11, 3.6, 5, 2.6), sec(16, 3, 4.5, 2), sec(18.8, 2.6, 2.6, 1.2)], cz, 24, true, 4); funda([sec(-8, 1.2, 2.8, 1.2), sec(-5.6, 1.2, 4.2, 1.3), sec(4, 1.2, 4.6, 1.3), sec(11, 1.2, 5.3, 1.3), sec(16.4, 1.3, 4.7, 1.2), sec(19.4, 1.5, 2.6, 1)], 'suela', 24, true, 3); for (let i = 0; i < 5; i++) barraP(pz((3 + i * 1.7) * zk, 8.4 - i * .62).addScaledVector(lat, -2), pz((3 + i * 1.7) * zk, 8.4 - i * .62).addScaledVector(lat, 2), .28, 'suela'); }
    }
    const separadas = q.piernas[0].R && (() => { const [a, b] = q.piernas, u = p => V(p.R).sub(V(p.J)).normalize(); return u(a).dot(u(b)) < .88; })();
    if (pose !== 'busto' && !liso && separadas && (vestido || F.abajo === 'falda')) { // piernas abiertas: la tela envuelve cada muslo y se tensa entre los dos
      const [a, b] = q.piernas; funda([S(.3, 14.9 * I, 10.7 * I, 0), S(.14, 17 * (K + I) / 2, 12.2 * (K + I) / 2, -.5), S(-.06, 18.3 * K, 13 * K, -1), S(-.17, 14 * K, 11.5 * K, -1)], pant, 44, true, 5, .015);
      for (const p of [a, b]) { bola(V(p.J), 10.6 * K, pant); hueso(V(p.J), V(p.R), [[0, 10.4 * K, 11.4 * K], [.4, 10.2 * K, 11 * K], [.8, 9.6 * K, 10 * K], [1, 9.4 * K, 9.8 * K], [1.12, 9.6 * K, 9.8 * K]], pant, eje(p.Ru).f, .02); }
    }
    if (pose !== 'busto' && !liso && !separadas && (vestido || F.abajo === 'falda')) { // falda: de la cintura a las rodillas, sigue la pose
      const K0 = V(q.piernas[0].R), K1 = V(q.piernas[1].R), mid = K0.clone().lerp(K1, .5), sep = K0.distanceTo(K1) / 2, cd = T(-.06, -1), x = ejes(cd, mid, eje(q.piernas[0].Ru).f.add(eje(q.piernas[1].Ru).f)); if (x.r.dot(ep.r) < 0) x.r.negate(); const fin = cd.clone().lerp(mid, 1.02), ce = (t, w, d) => ({ c: cd.clone().lerp(fin, t), w, d, ...x });
      funda([S(.3, 14.9 * I, 10.7 * I, 0), S(.14, 17 * (K + I) / 2, 12.2 * (K + I) / 2, -.5), { c: cd, w: 18.3 * K, d: 13 * K, r: ep.r.clone().lerp(x.r, .5).normalize(), f: ep.f.clone().lerp(x.f, .5).normalize() }, ce(.35, 18.6 * K, 12.6 * K), ce(.7, Math.max(18.9 * K, sep + 8.5), 12.4 * K), ce(1, Math.max(19.6 * K, sep + 9.5), 12.8 * K)], pant, 56, true, 6, .02);
    }
    }
    return {};
  }
}
M.persona = persona; M.personaDef = DEF;
})(typeof window !== 'undefined' ? window : globalThis);
