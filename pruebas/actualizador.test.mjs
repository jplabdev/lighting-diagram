// Actualizaciones firmadas de la app de escritorio (Tauri): configuración, lado de Rust, puente y compilación.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const conf = JSON.parse(leer('app/src-tauri/tauri.conf.json'));

test('config: busca en direcciones https públicas, instala sin pedir permiso de administrador', () => {
  const u = conf.plugins.updater;
  assert.ok(u.endpoints.length >= 1);
  for (const e of u.endpoints) assert.match(e, /^https:\/\/[^/]+\/.+latest\.json$/);
  assert.ok(u.endpoints.some(e => e.startsWith('https://github.com/jplabdev/lighting-diagram/releases/')), 'releases del repo público');
  assert.equal(u.windows.installMode, 'passive');
  assert.notEqual(conf.bundle.createUpdaterArtifacts, true, 'las firmas se piden solo en la compilación con llave');
  assert.ok(!conf.plugins.updater.dangerousInsecureTransportProtocol);
});

test('Rust: plugin, dos comandos y la llave pública fuera del código', () => {
  const rs = leer('app/src-tauri/src/lib.rs'), cargo = leer('app/src-tauri/Cargo.toml');
  assert.match(cargo, /^tauri-plugin-updater = "2"$/m);
  assert.match(rs, /include_str!\("\.\.\/llave-actualizaciones\.pub"\)/);
  assert.match(rs, /starts_with\("PENDIENTE"\)/);
  assert.match(rs, /generate_handler!\[\s*archivo_inicial,\s*buscar_actualizacion,\s*instalar_actualizacion,/);
  assert.match(rs, /Err\("sin-llave"\.into\(\)\)/);
  const caps = leer('app/src-tauri/capabilities/default.json');
  assert.doesNotMatch(caps, /updater:/, 'la página no llama al plugin directo: solo a los dos comandos');
});

test('llave pública: una línea; nunca una llave privada en el repo', () => {
  const pub = leer('app/src-tauri/llave-actualizaciones.pub').trim();
  assert.ok(pub.startsWith('PENDIENTE') || /^[A-Za-z0-9+/=]{40,}$/.test(pub), 'PENDIENTE o la llave pública en base64');
  assert.doesNotMatch(pub, /secret key|private/i);
});

test('puente y pantalla de inicio: busca, instala con avance y vuelve al aviso de siempre sin llave', () => {
  const nat = leer('js/nativo.js'), ed = leer('js/editor.js');
  assert.match(nat, /invoke\('buscar_actualizacion'\)/);
  assert.match(nat, /invoke\('instalar_actualizacion'\)/);
  assert.match(nat, /'actualizacion-avance'/);
  assert.match(ed, /if \(m === 'sin-llave'\) actNativa = false;/);
  assert.match(ed, /'Instalar y reiniciar'/);
  assert.match(ed, /if \(dirty\) guardarRecuperacion\(\);/, 'los cambios sin guardar se recuperan al volver a abrir');
  assert.match(ed, /function revisarAlAbrir\(\)/);
});

test('compilación: firma solo con los secretos y deja latest.json; nada se publica', () => {
  const wf = leer('.github/workflows/app-windows.yml');
  assert.match(wf, /secrets\.TAURI_SIGNING_PRIVATE_KEY \}\}/);
  assert.match(wf, /createUpdaterArtifacts:true/);
  assert.match(wf, /node \.\.\/herramientas\/latest-json\.mjs/);
  assert.match(wf, /bundle\/latest\.json/);
  assert.doesNotMatch(wf, /releases|gh release|softprops/i, 'el workflow no crea releases');
  const lj = leer('herramientas/latest-json.mjs');
  assert.match(lj, /windows-x86_64-nsis/); assert.match(lj, /windows-x86_64-msi/);
});

test('Linux: paquetes, compilación en Ubuntu 22.04 y un solo latest.json', () => {
  const lin = JSON.parse(leer('app/src-tauri/tauri.linux.conf.json'));
  assert.deepEqual([...lin.bundle.targets].sort(), ['appimage', 'deb', 'rpm']);
  assert.ok(conf.bundle.targets.includes('nsis') && !conf.bundle.targets.includes('deb'), 'Windows no cambia');
  const wf = leer('.github/workflows/app-windows.yml');
  assert.match(wf, /\n  linux:\n    runs-on: ubuntu-22\.04/);
  assert.match(wf, /libwebkit2gtk-4\.1-dev/);
  assert.match(wf, /name: lighting-diagram-linux/);
  assert.match(wf, /needs: \[windows, linux\]/);
  assert.match(wf, /node herramientas\/juntar-latest\.mjs/);
  const lj = leer('herramientas/latest-json.mjs');
  assert.match(lj, /linux-x86_64-appimage/);
  const rs = leer('app/src-tauri/src/lib.rs');
  assert.match(rs, /#\[cfg\(target_os = "linux"\)\]\s*if std::env::var_os\("APPIMAGE"\)\.is_none\(\) \{\s*return Err\("sin-llave"\.into\(\)\);/, '.deb y .rpm usan el aviso de siempre');
  assert.match(rs, /\/proc\/driver\/nvidia\/version/, 'ventana en blanco con NVIDIA: se apaga DMABUF solo ahí');
  assert.match(rs, /var_os\("WEBKIT_DISABLE_DMABUF_RENDERER"\)\.is_none\(\)/, 'respeta lo que ya pidió la persona');
});

test('juntar-latest: une Windows y Linux, y rechaza versiones distintas', async () => {
  const { juntar } = await import('../herramientas/juntar-latest.mjs');
  const w = { version: '1.0.0', notes: 'n', pub_date: '2026-12-19T10:00:00Z', platforms: { 'windows-x86_64': { url: 'https://x/w.exe', signature: 'a' } } };
  const l = { version: '1.0.0', notes: 'n', pub_date: '2026-12-19T10:05:00Z', platforms: { 'linux-x86_64': { url: 'https://x/l.AppImage', signature: 'b' } } };
  const r = juntar([w, l]);
  assert.deepEqual(Object.keys(r.platforms).sort(), ['linux-x86_64', 'windows-x86_64']);
  assert.equal(r.pub_date, '2026-12-19T10:05:00Z');
  assert.throws(() => juntar([w, { ...l, version: '1.0.1' }]), /Versiones distintas/);
  assert.throws(() => juntar([w, { ...w, platforms: { 'windows-x86_64': { url: 'https://x/otro.exe', signature: 'c' } } }]), /dos veces/);
});
