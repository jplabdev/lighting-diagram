// lighting-diagram — arma latest.json para el actualizador de la app (Tauri) después de «tauri build» con firma.
// Cada sistema (Windows, Linux) deja el suyo; herramientas/juntar-latest.mjs los junta en uno solo.
// Lee la versión de app/src-tauri/tauri.conf.json y las firmas (.sig) que deja la compilación, y escribe
// app/src-tauri/target/release/bundle/latest.json. No publica nada: ese archivo y los instaladores se suben a mano
// al release (o a la página) que diga plugins.updater.endpoints, cuando JP dé el OK.
// Uso: node herramientas/latest-json.mjs [base-de-descarga] [notas]
//   base por defecto: https://github.com/jplabdev/lighting-diagram/releases/download/v<versión>
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const conf = JSON.parse(readFileSync(join(raiz, 'app/src-tauri/tauri.conf.json'), 'utf8'));
const version = conf.version;
const bundle = join(raiz, 'app/src-tauri/target/release/bundle');
const base = (process.argv[2] || `https://github.com/jplabdev/lighting-diagram/releases/download/v${version}`).replace(/\/+$/, '');
const notas = process.argv[3] || `Versión ${version} de lighting-diagram.`;

// El instalador de un tipo con su firma: [archivo, firma] o null.
function buscar(carpeta, fin) {
  const dir = join(bundle, carpeta);
  if (!existsSync(dir)) return null;
  const f = readdirSync(dir).find(n => n.endsWith(fin) && n.includes(version));
  if (!f || !existsSync(join(dir, f + '.sig'))) return null;
  return [f, readFileSync(join(dir, f + '.sig'), 'utf8').trim()];
}
const plataforma = ([f, firma]) => ({ signature: firma, url: `${base}/${encodeURIComponent(f)}` });

const nsis = buscar('nsis', '-setup.exe'), msi = buscar('msi', '.msi'), appimage = buscar('appimage', '.AppImage');
if (!nsis && !msi && !appimage) { console.error('No hay instaladores firmados de la versión ' + version + ' (¿se compiló con la llave?).'); process.exit(1); }
const platforms = {};
// El actualizador busca primero «windows-x86_64-<instalador>» (el tipo con que se instaló) y luego «windows-x86_64».
if (nsis) { platforms['windows-x86_64-nsis'] = plataforma(nsis); platforms['windows-x86_64'] = plataforma(nsis); }
if (msi) { platforms['windows-x86_64-msi'] = plataforma(msi); if (!nsis) platforms['windows-x86_64'] = plataforma(msi); }
// En Linux solo el AppImage se actualiza solo (.deb y .rpm usan el aviso de siempre: lib.rs no busca si no hay APPIMAGE).
if (appimage) { platforms['linux-x86_64-appimage'] = plataforma(appimage); platforms['linux-x86_64'] = plataforma(appimage); }
const salida = { version, notes: notas, pub_date: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'), platforms };
writeFileSync(join(bundle, 'latest.json'), JSON.stringify(salida, null, 2) + '\n');
console.log('Listo: latest.json para la versión', version, '→', Object.keys(platforms).join(', '));
