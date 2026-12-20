// Pruebas de la app de escritorio sin compilarla: configuración de Tauri y el puente js/nativo.js con un Tauri simulado.
// Desktop app tests without building it. Correr / run:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const leer = p => readFileSync(new URL(p, raiz), 'utf8');
const conf = JSON.parse(leer('app/src-tauri/tauri.conf.json'));
const cap = JSON.parse(leer('app/src-tauri/capabilities/default.json'));

test('tauri.conf.json: misma versión que Cargo.toml, ventana principal y sin servidor', () => {
  const cargo = leer('app/src-tauri/Cargo.toml').match(/^version = "([^"]+)"/m)[1];
  assert.equal(conf.version, cargo);
  assert.equal(conf.build.frontendDist, '../dist');
  assert.equal(conf.build.devUrl, undefined, 'la app no usa un servidor de desarrollo');
  assert.equal(conf.app.withGlobalTauri, true, 'los scripts clásicos usan window.__TAURI__');
  assert.deepEqual(conf.app.windows.map(w => w.label), ['main']);
  assert.ok(conf.bundle.targets.includes('nsis'));
});

test('CSP: solo recursos propios (nada de internet); imágenes data:/blob: para exportar PNG', () => {
  const csp = conf.app.security.csp;
  assert.match(csp, /default-src 'self'/); assert.match(csp, /script-src 'self'/); assert.match(csp, /img-src 'self' data: blob:/);
  const externos = [...csp.matchAll(/https?:\/\/[^\s;]+/g)].map(m => m[0]).filter(u => u !== 'http://ipc.localhost');
  assert.deepEqual(externos, ['https://api.github.com'], 'solo GitHub, para buscar actualizaciones cuando lo pides');
});

test('permisos: solo la ventana principal, escritura limitada a Documentos/lighting-diagram', () => {
  assert.deepEqual(cap.windows, ['main']);
  const scope = cap.permissions.find(p => typeof p === 'object' && p.identifier === 'fs:scope');
  assert.deepEqual(scope.allow.map(a => a.path), ['$DOCUMENT/lighting-diagram', '$DOCUMENT/lighting-diagram/**']);
  const fs = cap.permissions.filter(p => typeof p === 'string' && p.startsWith('fs:'));
  assert.ok(fs.every(p => ['fs:allow-write-text-file', 'fs:allow-write-file', 'fs:allow-mkdir'].includes(p)), 'sin leer, borrar ni listar carpetas (el doble clic lo lee el lado nativo)');
  const nombres = cap.permissions.map(p => (typeof p === 'string' ? p : p.identifier));
  assert.ok(!nombres.includes('dialog:allow-open') && !nombres.includes('opener:default'), 'nada que no se use: ni diálogo de abrir ni abrir rutas');
  const op = cap.permissions.find(p => typeof p === 'object' && p.identifier === 'opener:allow-open-url');
  assert.deepEqual(op.allow.map(a => a.url), ['https://*'], 'solo enlaces web seguros');
});

test('permisos: la otra pantalla solo muestra (sin archivos, diálogos ni enlaces)', () => {
  const sal = JSON.parse(leer('app/src-tauri/capabilities/salida.json'));
  assert.deepEqual(sal.windows, ['salida']); assert.deepEqual(sal.permissions, ['core:default']);
});

test('preparar-web copia todo lo que index.html carga', () => {
  const lista = leer('app/preparar-web.mjs').match(/const COPIAR = \[([^\]]+)\]/)[1];
  const copiados = [...lista.matchAll(/'([^']+)'/g)].map(m => m[1]);
  const usados = [...(leer('index.html') + leer('salida.html')).matchAll(/(?:src|href)="([^"#:]+\.(?:js|css|svg))"/g)].map(m => m[1]);
  for (const u of usados) assert.ok(copiados.some(c => u === c || u.startsWith(c + '/')), 'no se copia ' + u);
  assert.ok(copiados.includes('vendor/three.min.js'), 'three.js (se carga al abrir el 3D)');
  assert.ok(copiados.includes('texturas'), 'texturas (se cargan al abrir el 3D)');
});

function puente(tauri) {
  const doc = { addEventListener() {}, documentElement: { classList: { add() {} } } };
  const ctx = { document: doc, __TAURI__: tauri }; ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(leer('js/nativo.js'), ctx);
  return ctx.LightingDiagramNativo;
}

test('en el navegador el puente queda apagado', () => {
  assert.equal(puente(undefined).activo, false);
});

test('en la app: Guardar como escribe texto o bytes en la ruta elegida; cancelar no escribe', async () => {
  const hechos = [];
  const tauri = {
    path: { documentDir: async () => 'C:/Users/x/Documents', join: async (...p) => p.join('/') },
    fs: { mkdir: async d => hechos.push(['mkdir', d]), writeTextFile: async (r, t) => hechos.push(['texto', r, t]), writeFile: async (r, b) => hechos.push(['bytes', r, b.length]) },
    dialog: { save: async o => (o.defaultPath.endsWith('cancelar.json') ? null : o.defaultPath.replace('Documents', 'Escritorio')) },
  };
  const N = puente(tauri);
  assert.equal(N.activo, true);
  assert.equal(await N.guardarComo('{"a":1}', 'retrato.json', 'json'), 'C:/Users/x/Escritorio/lighting-diagram/retrato.json');
  assert.equal(await N.guardarComo(new Uint8Array(5), 'retrato.png', 'png'), 'C:/Users/x/Escritorio/lighting-diagram/retrato.png');
  assert.equal(await N.guardarComo('x', 'cancelar.json', 'json'), null);
  assert.deepEqual(hechos.filter(h => h[0] !== 'mkdir'), [['texto', 'C:/Users/x/Escritorio/lighting-diagram/retrato.json', '{"a":1}'], ['bytes', 'C:/Users/x/Escritorio/lighting-diagram/retrato.png', 5]]);
  hechos.length = 0;
  assert.equal(await N.respaldo('retrato-abc.json', '{}'), 'C:/Users/x/Documents/lighting-diagram/esquemas');
  assert.deepEqual(hechos, [['mkdir', 'C:/Users/x/Documents/lighting-diagram/esquemas'], ['texto', 'C:/Users/x/Documents/lighting-diagram/esquemas/retrato-abc.json', '{}']]);
});

test('permisos declarados existen en los plugins (si están descargados en herramientas/.cache)', () => {
  const base = new URL('herramientas/.cache/tauri-ref/', raiz);
  if (!existsSync(base)) return;
  const PLUG = { fs: 'tauri-plugin-fs', dialog: 'tauri-plugin-dialog', opener: 'tauri-plugin-opener' };
  for (const p of cap.permissions.map(p => (typeof p === 'string' ? p : p.identifier))) {
    const [plug, perm] = p.split(':'); if (!PLUG[plug] || perm === 'scope') continue;
    const dir = new URL(PLUG[plug] + '/permissions/', base);
    const cmd = perm.replace(/^allow-/, '').replace(/-/g, '_');
    const ok = perm === 'default' ? existsSync(new URL('default.toml', dir)) : existsSync(new URL(`autogenerated/commands/${cmd}.toml`, dir));
    assert.ok(ok, `no existe el permiso ${p}`);
  }
});

test('doble clic: .ldiagram asociado a la app, una sola instancia y el archivo se pasa a la interfaz', async () => {
  assert.deepEqual(conf.bundle.fileAssociations.map(f => f.ext), [['ldiagram']]);
  const rs = leer('app/src-tauri/src/lib.rs');
  assert.match(rs, /tauri_plugin_single_instance::init/); assert.match(rs, /fn archivo_inicial/); assert.match(rs, /512 \* 1024/);
  assert.match(leer('app/src-tauri/Cargo.toml'), /tauri-plugin-single-instance/);
  let oyente = null; const recibidos = [];
  const N = puente({ path: { documentDir: async () => '', join: async (...p) => p.join('/') }, fs: {}, dialog: {},
    core: { invoke: async c => (c === 'archivo_inicial' ? ['retrato.ldiagram', '{"title":"R"}'] : null) },
    event: { listen: (n, f) => { oyente = f; } } });
  await N.alAbrirArchivo((nombre, texto) => recibidos.push([nombre, texto]));
  oyente({ payload: ['otro.ldiagram', '{}'] });
  assert.deepEqual(recibidos, [['retrato.ldiagram', '{"title":"R"}'], ['otro.ldiagram', '{}']]);
});

test('versión única: js/version.js = tauri.conf.json = Cargo.toml; comparar versiones y buscar', async () => {
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(leer('js/version.js'), ctx);
  const V = ctx.LightingDiagramVersion;
  assert.equal(V.VERSION, conf.version);
  assert.equal(V.comparar('v0.10.0', '0.9.3'), 1); assert.equal(V.comparar('0.5.0-prueba', 'v0.5.0'), 0); assert.equal(V.comparar('0.4.9', '0.5.0'), -1);
  assert.equal(V.comparar('1.0.0', '1.0.0-1'), 1, 'la 1.0.0 final es más nueva que la 1.0.0-1'); assert.equal(V.comparar('1.0.0-2', '1.0.0-1'), 1); assert.equal(V.comparar('1.0.0-rc1', '1.0.0'), -1);
  const resp = (status, json) => async () => ({ status, ok: status === 200, json: async () => json });
  assert.equal((await V.buscar(resp(404))).estado, 'sin-publicar');
  const n = await V.buscar(resp(200, { tag_name: 'v9.0.0', html_url: 'https://x/rel', assets: [{ name: 'lighting-diagram_9.0.0_x64-setup.exe', browser_download_url: 'https://x/setup.exe' }] }));
  assert.equal(n.estado, 'nueva'); assert.equal(n.instalador, 'https://x/setup.exe');
  assert.equal((await V.buscar(resp(200, { tag_name: 'v' + V.VERSION, assets: [] }))).estado, 'al-dia');
  assert.equal((await V.buscar(async () => { throw new Error('x'); })).estado, 'error');
});

test('plantillas: abren como esquemas v2 con ids, modelos y padres coherentes', () => {
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(leer('js/plantillas.js'), ctx);
  for (const m of [...leer('index.html').matchAll(/<script src="((?:js\/equipo|equipo\/[a-z-]+)\.js)"/g)]) vm.runInContext(leer(m[1]), ctx);
  const eq = ctx.LightingDiagramEquipo, ids = new Set(['camaras', 'lentes', 'luces', 'modificadores', 'muebles'].flatMap(k => eq[k].map(x => x.id)));
  for (const p of ctx.LightingDiagramPlantillas) {
    const d = p.doc();
    assert.equal(d.version, 2, p.id);
    for (const it of d.items) {
      if (it.model) assert.ok(ids.has(it.model), `${p.id}: modelo ${it.model}`);
      if (it.mod) assert.ok(ids.has(it.mod), `${p.id}: modificador ${it.mod}`);
      if (it.lens) assert.ok(ids.has(it.lens), `${p.id}: lente ${it.lens}`);
      if (it.padre != null) assert.ok(d.items.some(o => o.id === it.padre), `${p.id}: padre ${it.padre}`);
    }
  }
});

test('texturas reales: archivo liviano, cinco materiales con color, licencia CC0', () => {
  const js = leer('texturas/texturas.js');
  assert.ok(js.length < 2.5e6, `pesa ${(js.length / 1e6).toFixed(1)} MB`);
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(js, ctx);
  const T = ctx.LightingDiagramTexturas;
  assert.deepEqual(Object.keys(T).sort(), ['concreto', 'madera', 'papel', 'tela', 'yeso']);
  for (const [n, m] of Object.entries(T)) { assert.match(m.color, /^data:image\/jpeg;base64,/, n); assert.match(m.normal, /^data:image\/jpeg;base64,/, n); }
  assert.match(leer('texturas/LICENCIA.txt'), /CC0/);
});

test('plantilla Entrevista: las dos cámaras ven al invitado, sin estorbos, y la silla mira como él', () => {
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(leer('js/plantillas.js'), ctx);
  const { items } = ctx.LightingDiagramPlantillas.find(p => p.id === 'entrevista').doc(), yo = items.find(i => i.type === 'subject'), silla = items.find(i => i.id === yo.padre);
  assert.equal(silla.rot, yo.rot, 'sentado, la persona mira hacia donde mira la silla');
  for (const [c, medio] of items.filter(i => i.type === 'camera').map(i => [i, i.model === 'sony-fx30' ? Math.atan(11.75 / i.focal) : Math.atan(18 / i.focal)])) {
    const dx = yo.x - c.x, dy = yo.y - c.y, d = Math.hypot(dx, dy), giro = Math.atan2(dx, -dy) - c.rot * Math.PI / 180;
    assert.ok(Math.abs(giro) < medio * .75, `${c.label}: el invitado queda fuera de cuadro`);
    for (const o of items.filter(i => i !== c && i !== yo && i !== silla && i.type !== 'bg')) { const t = ((o.x - c.x) * dx + (o.y - c.y) * dy) / d, lado = Math.abs((o.x - c.x) * dy - (o.y - c.y) * dx) / d; assert.ok(t < 0 || t > d || lado > 60, `${c.label}: ${o.label} tapa al invitado`); }
  }
});
test('la salida «Programa» muestra solo la imagen y el botón de multicámara se lee', () => {
  assert.match(leer('css/salida.css'), /\.salida \.esq-marco span[^{]*\{[^}]*display: none/); assert.match(leer('css/salida.css'), /\.salida \.esq-marco \{[^}]*box-shadow: 0 0 0 9999px #000/);
  assert.doesNotMatch(leer('css/estilo.css'), /#b-multi\[aria-pressed="true"\][^}]*background: #e5484d/);
});

test('en la app: preguntar espera la respuesta de Windows; si falla, pregunta la interfaz (nunca cuenta como «sí»)', async () => {
  const base = { path: { documentDir: async () => '', join: async (...p) => p.join('/') }, fs: {} };
  const dichos = []; let r = true;
  const N = puente({ ...base, dialog: { confirm: async (t, o) => { dichos.push([t, o.okLabel, o.cancelLabel]); if (r === 'falla') throw new Error('not allowed by ACL'); return r; } } });
  assert.equal(await N.preguntar('¿Borrar?', 'Borrar'), true); r = false; assert.equal(await N.preguntar('¿Borrar?', 'Borrar'), false);
  r = 'falla'; assert.equal(await N.preguntar('¿Borrar?'), null, 'sin respuesta de Windows no se borra nada: devuelve null');
  assert.match(readFileSync(new URL('../js/editor.js', import.meta.url), 'utf8'), /r === null \? preguntaPropia\(texto, si\) : r/, 'y la interfaz pregunta con su propio cuadro');
  assert.deepEqual(dichos, [['¿Borrar?', 'Borrar', 'Cancelar'], ['¿Borrar?', 'Borrar', 'Cancelar'], ['¿Borrar?', 'Continuar', 'Cancelar']]);
  assert.ok(cap.permissions.includes('dialog:allow-message'), 'sin este permiso Windows no muestra la pregunta');
});

test('en la app: con dos preguntas a la vez, la segunda cuenta como «no»', async () => {
  let soltar; const N = puente({ path: {}, fs: {}, dialog: { confirm: () => new Promise(r => { soltar = r; }) } });
  const a = N.preguntar('uno'); assert.equal(await N.preguntar('dos'), false); soltar(true); assert.equal(await a, true);
});

test('en la app: la ventana espera la respuesta antes de cerrar', async () => {
  let alCerrar; const N = puente({ path: {}, fs: {}, dialog: {}, window: { getCurrentWindow: () => ({ onCloseRequested: f => { alCerrar = f; } }) } });
  const cierra = async resp => { let no = false; N.alCerrar(() => resp); await alCerrar({ preventDefault() { no = true; } }); return !no; };
  assert.equal(await cierra(Promise.resolve(false)), false); assert.equal(await cierra(Promise.resolve(true)), true); assert.equal(await cierra(true), true);
});

test('ninguna pregunta usa window.confirm directo: en la app devuelve una promesa y siempre cuenta como «sí»', () => {
  const js = leer('js/editor.js') + leer('js/ui.js');
  assert.equal((js.match(/window\.confirm\(/g) || []).length, 1, 'solo dentro de confirmar()');
  assert.doesNotMatch(js, /[^t] confirmar(SiSucio)?\(|!confirmar(SiSucio)?\(/, 'siempre con await');
});

test('Linux sin carpeta Documentos: la copia va a la carpeta personal, con permiso solo ahí', async () => {
  const hechos = [];
  const N = puente({ path: { documentDir: async () => { throw new Error('unknown path'); }, homeDir: async () => '/home/x', join: async (...p) => p.join('/') },
    fs: { mkdir: async d => hechos.push(d), writeTextFile: async r => hechos.push(r) }, dialog: { save: async o => o.defaultPath } });
  assert.equal(await N.respaldo('a.ldiagram', '{}'), '/home/x/lighting-diagram/esquemas');
  assert.equal(await N.guardarComo('{}', 'b.ldiagram', 'json'), '/home/x/lighting-diagram/b.ldiagram');
  assert.ok(hechos.includes('/home/x/lighting-diagram/esquemas/a.ldiagram'));
  const lin = JSON.parse(leer('app/src-tauri/capabilities/linux.json'));
  assert.deepEqual([lin.platforms, lin.windows], [['linux'], ['main']]); assert.equal(lin.permissions.length, 1);
  assert.deepEqual(lin.permissions[0].allow.map(a => a.path), ['$HOME/lighting-diagram', '$HOME/lighting-diagram/**']);
});

test('Linux: .deb y .rpm registran el tipo .ldiagram para el doble clic', () => {
  const l = JSON.parse(leer('app/src-tauri/tauri.linux.conf.json')).bundle.linux, destino = '/usr/share/mime/packages/lighting-diagram.xml';
  for (const p of ['deb', 'rpm']) assert.ok(leer('app/src-tauri/' + l[p].files[destino]).includes(`type="${conf.bundle.fileAssociations[0].mimeType}"`), p);
  assert.match(leer('app/src-tauri/linux/lighting-diagram.xml'), /glob pattern="\*\.ldiagram"/);
});

test('«Dividida»: el 3D llena todo el alto; el informe no inventa la gráfica en Linux', () => {
  assert.match(leer('css/app.css'), /@media \(min-width: 900px\) \{ \.esq-lienzos\[data-vista="ambas"\] \.esq-3d \{ height: auto; \} \}/);
  const nombreGpu = vm.runInNewContext('(' + leer('js/editor.js').match(/const nombreGpu = (.+);/)[1] + ')');
  assert.match(nombreGpu('Apple GPU', 'Apple Inc.', 'X11; Ubuntu; Linux x86_64'), /WebKit no la dice/);
  assert.equal(nombreGpu('Apple GPU', 'Apple Inc.', 'Macintosh'), 'Apple GPU (Apple Inc.)'); assert.equal(nombreGpu('', '', 'Linux'), '¿?');
});
