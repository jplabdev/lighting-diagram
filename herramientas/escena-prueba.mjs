// Retrato de prueba para revisar el render: octa principal, relleno con reflector, contra y cámara 85 mm f/2,8.
export function escenaDePrueba(ctx) {
  const E = ctx.LightingDiagramEquipo, mod = i => E.modificadores.find(m => m.id === i), mu = i => E.muebles.find(m => m.id === i), sala = { ancho: 600, largo: 700, alto: 300 };
  const luz = (id, tipo, rel, dist, ang, m, color = '#fffaf2') => ({ figura: 'strobe', color, hit: [20, 20], soporte: 'pie', haz: { ang }, luz: { rel, dist, sombra: true }, equipo: { id, tipo, mod: m && mod(m) } });
  const l = [
    [{ x: 300, y: 110, z: 0, rot: 0 }, { figura: 'bg', hit: [135, 12] }],
    [{ x: 300, y: 290, z: 0, rot: 180 }, { figura: 'subject', pose: 'pie', estatura: 168, persona: 'mujer-casual' }],
    [{ x: 175, y: 400, z: 195, rot: 49, tilt: -18 }, luz('godox-ad600pro-ii', 'strobe', 1, 170, 78, 'gen-octa-120')],
    [{ x: 470, y: 170, z: 210, rot: -125, tilt: -18 }, luz('godox-ad400pro', 'strobe', .45, 210, 40, 'gen-strip-30x120')],
    [{ x: 395, y: 335, z: 130, rot: -70 }, { figura: 'reflector', mitad: 45 }],
    [{ x: 300, y: 560, z: 150, rot: 0, focal: 85 }, { figura: 'camera', fov: 23.9, fovV: 16, focal: 85, apertura: 2.8, expo: 0, num: 1, hit: [30, 30], soporte: 'tripode', equipo: { id: 'sony-a7-iv', lente: 'sony-85-18' } }],
    [{ x: 90, y: 170, z: 0, rot: 0 }, { figura: 'mueble', mueble: mu('planta-grande') }], [{ x: 500, y: 440, z: 0, rot: -50 }, { figura: 'mueble', mueble: mu('silla') }]];
  const doc = { sala, items: l.map(([i], k) => Object.assign({ id: k + 1, type: l[k][1].figura, tilt: 0, s: 1, beam: false, len: 300 }, i)) };
  return { doc, info: it => l[it.id - 1][1], foco: 262 };
}
