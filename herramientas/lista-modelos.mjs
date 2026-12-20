// Qué modelos hay y desde dónde se ve mejor cada uno (para íconos y hojas de revisión). GPL-3.0.
export function entradas(ctx) {
  const E = ctx.LightingDiagramEquipo, l = [];
  for (const e of E.camaras) l.push({ clase: 'cam', id: e.id, e });
  for (const e of E.lentes) l.push({ clase: 'lente', id: e.id, e });
  for (const e of E.luces) l.push({ clase: 'luz', id: e.id, e });
  for (const e of E.modificadores) l.push({ clase: 'mod', id: e.id, e });
  for (const e of E.muebles || []) l.push({ clase: 'mueble', id: e.id, e });
  for (const id of Object.keys(ctx.LightingDiagramPersonas)) l.push({ clase: 'persona', id });
  for (const id of ['softbox', 'umbrella', 'dish', 'window', 'reflector', 'diffuser', 'bg']) l.push({ clase: 'tipo', id });
  return l;
}
const LUZ = '#fff1d6';
const GEN = { softbox: { tipo: 'softbox', ancho: 60, alto: 60, prof: 45 }, umbrella: { tipo: 'paraguas', ancho: 105, alto: 105, prof: 35 }, dish: { tipo: 'dish', ancho: 55, alto: 55, prof: 18 } };
export function crearModelo(ctx, { clase, id, e }) {
  const { THREE, LightingDiagramModelos: M, LightingDiagram3D: V } = ctx; let g, vista = { az: 32, el: 18 };
  if (clase === 'cam') { g = M.camara(THREE, id, e.lente); vista = { az: -24, el: 16 }; }
  else if (clase === 'lente') { g = M.lente(THREE, id); vista = { az: -52, el: 22 }; }
  else if (clase === 'luz') { g = M.luz(THREE, id, e.tipo, null, LUZ); vista = e.tipo === 'tube' ? { az: 30, el: 34 } : e.tipo === 'panel' ? { az: -26, el: 12 } : e.tipo === 'flash' ? { az: -32, el: 12 } : { az: -48, el: 16 }; }
  else if (clase === 'mod') { g = M.modificador(THREE, e, LUZ); vista = ['snoot', 'proyector', 'fresnel'].includes(e.tipo) ? { az: -48, el: 16 } : ['paraguas', 'dish', 'grid', 'reflector'].includes(e.tipo) ? { az: -36, el: 14 } : { az: -56, el: 14 }; }
  else if (clase === 'persona') { g = M.persona(THREE, 'pie', null, null, id); vista = { az: -18, el: 4 }; }
  else if (clase === 'mueble') { g = M.mueble(THREE, e) || V.mueble(THREE, e); vista = { az: -30, el: 20 }; }
  else if (GEN[id]) { g = M.luz(THREE, null, 'strobe', GEN[id], LUZ); vista = id === 'umbrella' ? { az: -58, el: 14 } : { az: -48, el: 14 }; }
  else {
    const info = { softbox: { figura: 'softbox' }, umbrella: { figura: 'umbrella' }, dish: { figura: 'dish' }, window: { figura: 'window', ancho: 140 }, reflector: { figura: 'reflector', mitad: 50 }, diffuser: { figura: 'diffuser', mitad: 60 }, subject: { figura: 'subject' }, bg: { figura: 'bg', hit: [135, 12] } }[id];
    g = V.figura(THREE, { id: 1, type: id, x: 0, y: 0, z: id === 'subject' || id === 'bg' ? 0 : 150, rot: 0, tilt: 0, s: 1, beam: false }, Object.assign({ color: LUZ, hit: [40, 30], soporte: ['window', 'softbox', 'umbrella', 'dish'].includes(id) ? 'ninguno' : 'pie' }, info));
    vista = id === 'bg' ? { az: 152, el: 14 } : { az: -32, el: 10 };
  }
  return { g, vista };
}
