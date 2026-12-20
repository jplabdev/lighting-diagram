// lighting-diagram — copia la interfaz web a app/dist para empaquetarla en la app de escritorio.
// Se puede correr las veces que quieras: borra app/dist y lo vuelve a armar. Uso: node app/preparar-web.mjs
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(raiz, 'app', 'dist');
// Solo lo que la app usa: nada de herramientas, pruebas, grafo ni respaldos.
const COPIAR = ['index.html', 'salida.html', 'objetos-custom.js', 'LICENSE', 'css', 'js', 'equipo', 'iconos', 'vendor/three.min.js', 'vendor/LICENSE-three.txt', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js', 'vendor/LICENSE-pdfjs.txt', 'texturas', 'docs/icono.svg'];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
for (const p of COPIAR) {
  const de = join(raiz, p);
  if (!existsSync(de)) throw new Error('Falta ' + p);
  cpSync(de, join(dist, p), { recursive: true });
}
console.log('Listo: app/dist con', COPIAR.length, 'entradas');
