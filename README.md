# lighting-diagram

**Editor libre de esquemas de iluminación para fotografía.** Arma tu set visto desde arriba: luces, modificadores, reflectores, difusores, cámara y lente. Después exporta una imagen para tu cliente o tu equipo.

**Free lighting diagram editor for photographers.** Build your setup from above with lights, modifiers, reflectors, diffusers, camera and lens, then export an image for your client or crew. → [English below](#english)

**▶ Úsalo en línea · Try it online: <https://jplabdev.github.io/lighting-diagram/>**

![Editor en modo claro](docs/captura-claro.png)

---

## Español

### Qué hace

- **Lienzo de 1200×800** con cuadrícula opcional, y el título y la fecha impresos en la imagen.
- **Elementos incluidos:** cámara, flash, softbox, sombrilla, beauty dish, tubo RGB, reflector, difusor, ventana, modelo, fondo, mueble y nota.
- **La luz se comporta como luz:**
  - **Reflector:** si un cono de luz le pega, rebota (como un espejo, un poco abierto). Detrás de él no pasa la luz directa.
  - **Difusor:** la luz sale del otro lado más abierta y suave.
- **Cámara con lentes reales:** el cono es el **ángulo de visión horizontal** del lente a esa focal. Trae Tamron 28-200, kit 16-50 y TTArtisan 35 mm f/1.4, y puedes agregar los tuyos.
- **Flash:**
  - **Modificadores:** directo, softbox montado o tarjeta de rebote.
  - **Geles:** CTO, ½ CTO, CTB, ½ CTB, colores o uno libre.
- **Tubo RGB:** cualquier color del círculo cromático (presets de 2500K, 5600K, 9000K y RGB). Ilumina hacia el frente en un abanico de unos 190°.
- **Edición:** arrastrar con el dedo o el mouse, girar, tamaño, alcance del haz, nombre y detalle (potencia, ángulo, distancia), duplicar, eliminar y deshacer.
- **Atajos:**

  | Tecla | Acción |
  |---|---|
  | Flechas | Mover (con Mayús, más rápido) |
  | Supr | Borrar |
  | Ctrl+Z | Deshacer |
  | Ctrl+S | Guardar |

- **Mis esquemas:** se guardan en tu navegador; desde ahí los abres, duplicas o borras.
- **Archivos:** exporta **PNG de 2400×1600** sobre blanco y guarda o abre **archivos JSON**.
- **Modo claro u oscuro**, según tu sistema. El papel siempre es blanco.
- **Sin instalación, sin cuentas, sin internet y sin rastreo.** Es un solo HTML con JavaScript, sin dependencias.

![Modo oscuro](docs/captura-oscuro.png)

### Cómo instalarlo

**Sin instalar nada:** ábrelo en <https://jplabdev.github.io/lighting-diagram/> desde la computadora, el celular o la tablet. Tus esquemas se guardan en tu propio navegador; no se suben a ningún servidor. Si prefieres tenerlo en tu equipo:

**Opción 1. Descargar y abrir (la más fácil)**
1. En GitHub, pulsa **Code → Download ZIP** y descomprímelo.
2. Abre `index.html` con doble clic. Funciona en Chrome, Edge, Firefox y Safari, sin internet.

**Opción 2. Con git**
```bash
git clone https://github.com/jplabdev/lighting-diagram.git
```
Luego abre `lighting-diagram/index.html`. Para actualizar, usa `git pull` dentro de la carpeta.

**Opción 3. Como página en tu red (para usarlo desde el celular o la tablet)**

Con Docker:
```bash
docker compose up -d
```
Abre `http://localhost:8080`. El `compose.yml` incluido solo escucha en tu propia máquina. Para entrar desde otros dispositivos de tu red, cambia `127.0.0.1:8080:80` por `8080:80`.

Sirve también cualquier servidor de archivos estáticos (nginx, Caddy, Apache, GitHub Pages…). No necesita nada del lado del servidor.

### Dónde quedan tus esquemas

- **«Guardar»** los guarda en tu navegador (`localStorage`). Si borras los datos del navegador, o usas otro navegador o equipo, no estarán.
- **«Guardar archivo»** descarga un `.json` que puedes respaldar, mandar o abrir en otra máquina con **«Abrir archivo»**.
- **«Exportar PNG»** descarga la imagen para tu cliente.

### Agregar tu propio equipo (objetos custom)

Edita **`objetos-custom.js`**, en la raíz del proyecto. Ahí puedes agregar:

| Qué | Para qué |
|---|---|
| `objects` con `kind: 'light'` | Luces con cono (estrobos, paneles LED…), con o sin geles |
| `objects` con `kind: 'light360'` | Luces de 360° con color elegible |
| `objects` con `kind: 'reflector'` / `'diffuser'` | Reflectores y difusores que **sí afectan la luz** |
| `objects` con `kind: 'object'` | Cualquier objeto sin luz (bancos, tripiés, props) |
| `lenses` | Lentes con su rango focal |
| `gels`, `lightColors` | Geles y colores extra |
| `camera` | Ancho del sensor y factor de recorte de tu cámara, y lente por defecto |

👉 **Guía paso a paso:** [docs/objetos-custom.md](docs/objetos-custom.md). El ejemplo completo está en [ejemplos/objetos-custom.ejemplo.js](ejemplos/objetos-custom.ejemplo.js).

![Ejemplo con objetos custom](docs/ejemplo-objetos-custom.png)

Si algo está mal escrito, el editor **lo ignora y te avisa** arriba del lienzo qué y por qué.

> `objetos-custom.js` es código que corre en tu navegador. Pega solo cosas que entiendas o que vengan de alguien en quien confíes. Los esquemas `.json` que te manden son seguros de abrir: solo traen datos, y todo el texto se escapa antes de dibujarse.

### Formato del esquema (JSON)

```json
{ "title": "Retrato", "grid": true, "items": [
  { "id": 1, "type": "flash", "x": 330, "y": 430, "rot": 72, "s": 1.4,
    "label": "Godox TT600", "detail": "1/8 · 45°", "beam": true, "len": 300,
    "mod": "softbox", "color": "#6fa8f0" }
] }
```

| Campo | Qué es |
|---|---|
| `x`, `y` | Posición dentro del lienzo de 1200×800 |
| `rot` | Giro, de −180° a 180° |
| `s` | Tamaño, de 0.5 a 3 |
| `len` | Alcance del haz, de 80 a 600 |
| `lens`, `focal` | Solo la cámara |
| `mod` | Solo el flash: `none`, `softbox` o `card` |
| `color` | Gel del flash, o color del tubo RGB o de una luz de 360° |

### Contribuir

¿Encontraste un error o quieres un elemento nuevo? Abre un *issue* o un *pull request*. Mantén el editor **sin dependencias** y funcionando con doble clic en `index.html`.

### Licencia

[GPL-3.0](LICENSE) © 2026 [by.jpfloress](https://byjpfloress.com). Puedes usarlo, estudiarlo, modificarlo y compartirlo. Si distribuyes una versión modificada, también debe ser GPL-3.0 y con su código disponible.

---

## English

### What it does

- **1200×800 canvas** with an optional grid, and the title and date printed on the image.
- **Built-in items:** camera, flash, softbox, umbrella, beauty dish, RGB tube, reflector, diffuser, window, model, background, furniture and note.
- **Light behaves like light:**
  - **Reflector:** a light cone hitting it bounces off (mirror-like, slightly spread), and direct light is blocked behind it.
  - **Diffuser:** light comes out the other side wider and softer.
- **Camera with real lenses:** the cone is the lens's **horizontal angle of view** at the chosen focal length. Ships with Tamron 28-200, the 16-50 kit and TTArtisan 35mm f/1.4; you can add your own.
- **Flash:**
  - **Modifiers:** bare, mounted softbox or bounce card.
  - **Gels:** CTO, ½ CTO, CTB, ½ CTB, colors or any custom color.
- **RGB tube:** any color on the color wheel (2500K, 5600K, 9000K and RGB presets). It lights forward in a fan of about 190°.
- **Editing:** drag with finger or mouse, rotate, resize, beam reach, name and detail (power, angle, distance), duplicate, delete and undo.
- **Shortcuts:**

  | Key | Action |
  |---|---|
  | Arrows | Move (hold Shift for bigger steps) |
  | Del | Delete |
  | Ctrl+Z | Undo |
  | Ctrl+S | Save |

- **My diagrams:** saved in your browser, where you can open, duplicate or delete them.
- **Files:** export a **2400×1600 PNG** on white, and save or open **JSON files**.
- **Light or dark mode**, following your system. The paper is always white.
- **No install, no accounts, no internet and no tracking.** It is a single HTML page with plain JavaScript and no dependencies.

> The user interface is in Spanish for now. Translations are welcome.

### Install

**Nothing to install:** open <https://jplabdev.github.io/lighting-diagram/> on your computer, phone or tablet. Your diagrams are saved in your own browser and are never uploaded. If you prefer a local copy:

**Option 1. Download and open (easiest)**
1. On GitHub, click **Code → Download ZIP** and unzip it.
2. Double-click `index.html`. It works offline in Chrome, Edge, Firefox and Safari.

**Option 2. With git**
```bash
git clone https://github.com/jplabdev/lighting-diagram.git
```
Then open `lighting-diagram/index.html`. To update, run `git pull` inside the folder.

**Option 3. As a page on your network (to use it from your phone or tablet)**

With Docker:
```bash
docker compose up -d
```
Open `http://localhost:8080`. The included `compose.yml` only listens on your own machine. To reach it from other devices on your network, change `127.0.0.1:8080:80` to `8080:80`.

Any static file server works too (nginx, Caddy, Apache, GitHub Pages…). Nothing runs on the server side.

### Where your diagrams live

- **"Guardar"** (Save) stores them in your browser (`localStorage`). Clearing browser data, or switching browser or device, means they won't be there.
- **"Guardar archivo"** (Save file) downloads a `.json` you can back up, share, or open elsewhere with **"Abrir archivo"** (Open file).
- **"Exportar PNG"** (Export PNG) downloads the image for your client.

### Add your own gear (custom objects)

Edit **`objetos-custom.js`** in the project root. You can add:

| What | For |
|---|---|
| `objects` with `kind: 'light'` | Cone lights (strobes, LED panels…), with or without gels |
| `objects` with `kind: 'light360'` | 360° lights with a selectable color |
| `objects` with `kind: 'reflector'` / `'diffuser'` | Reflectors and diffusers that **actually affect light** |
| `objects` with `kind: 'object'` | Any object without light (stools, stands, props) |
| `lenses` | Lenses with their focal range |
| `gels`, `lightColors` | Extra gels and colors |
| `camera` | Your camera's sensor width, crop factor and default lens |

👉 **Step-by-step guide:** [docs/custom-objects.md](docs/custom-objects.md). The full example is in [ejemplos/objetos-custom.ejemplo.js](ejemplos/objetos-custom.ejemplo.js).

If something is wrong, the editor **skips it and tells you** what and why, above the canvas.

> `objetos-custom.js` is code that runs in your browser. Only paste things you understand or that come from someone you trust. Diagram `.json` files from others are safe to open: they only carry data, and all text is escaped before drawing.

### Contributing

Found a bug or want a new item? Open an issue or a pull request. Please keep the editor **dependency-free** and working by double-clicking `index.html`.

### License

[GPL-3.0](LICENSE) © 2026 [by.jpfloress](https://byjpfloress.com). You may use, study, modify and share it. If you distribute a modified version, it must also be GPL-3.0 with its source code available.
