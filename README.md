# lighting-diagram

**Planea la luz de tu sesión antes de cargar el equipo.** Arma el set con medidas reales, ilumínalo con equipo de verdad y mira por la cámara cómo saldría la foto. Es libre, gratuito y todo corre en tu computadora.

**Plan your lighting before you load the car.** Build the set to real scale, light it with real gear and look through the camera to see how the shot would come out. Free software, no account, and everything runs on your machine. → **[Read this in English](#english)**

**▶ [Úsalo en línea · Try it online](https://jplabdev.github.io/lighting-diagram/)** · [Descargas · Downloads](https://github.com/jplabdev/lighting-diagram/releases) · Licencia [GPL-3.0](LICENSE)

![Retrato en estudio con octabox, stripbox de contra, reflector y cámara en trípode](docs/img/set.png)

<sub>Escena calculada con `herramientas/referencia.mjs`, que usa el mismo método de luz que la app. / Scene computed with `herramientas/referencia.mjs`, which uses the same lighting method as the app.</sub>

---

## Español

### Qué puedes hacer

| | |
|---|---|
| **Armar el set** | Sala a tu medida (2 a 30 m), muebles, fondos y props. Lo que pones sobre una mesa se queda en la mesa y se mueve con ella. |
| **Iluminar con equipo real** | 124 luces con su potencia, 52 modificadores con su tamaño y montura, y soportes: pie, C-stand, boom, trípode o riel. Te avisa si hace falta un adaptador. |
| **Ver la luz** | El 3D se afina solo al soltar el mouse: sombras suaves según el tamaño del modificador y rebote en paredes y reflectores. |
| **Mirar por la cámara** | Encuadre real del sensor y la focal, desenfoque según tu f/ y la exposición que saldría. Se guarda como foto. |
| **Cuidar el set** | Las cosas topan, caen y se apoyan como en la realidad. Si un boom o un pie se puede volcar, te avisa y estima el contrapeso y los sacos de arena. |
| **Medir** | Fotómetro estimado: f/ en la cara, cuánto aporta cada luz, proporción principal/relleno y mapa de luz. |
| **Dirigir a la persona** | 14 personas con cuerpo, peinado y ropa; 27 poses y un esqueleto para hacer las tuyas. |
| **Planear video** | Hasta 8 cámaras en multivista, monitores en el set y una segunda pantalla para el cliente. No controla cámaras reales. |
| **Salir con la lista** | Lista de equipo y plan de tomas, listos para imprimir o copiar. |
| **En español o en inglés** | Ayuda → Idioma (o en la pantalla de inicio). Al abrir por primera vez toma el idioma del sistema. |

![El editor: catálogo, planta y propiedades](docs/img/editor.png)

### Empezar en un minuto

1. Abre la [versión en línea](https://jplabdev.github.io/lighting-diagram/) o instala la app.
2. Elige una plantilla: retrato, producto en mesa o entrevista a dos cámaras.
3. Arrastra equipo del catálogo al set. Busca por nombre: «AD600», «octa», «silla»…
4. Con la cámara elegida, pulsa **Ver por esta cámara**.
5. **Guardar** la deja en este equipo. **Guardar archivo** te da un archivo para respaldar o mandar.

La primera vez, cinco globos te enseñan dónde está cada cosa. Puedes saltarlos y verlos otra vez en **Ayuda → Ver guía otra vez**.

### Instalar

| Dónde | Cómo |
|---|---|
| **Navegador** | Nada que instalar: [ábrelo aquí](https://jplabdev.github.io/lighting-diagram/). Tus esquemas se guardan en tu navegador. |
| **Windows** | Baja `lighting-diagram_…_x64-setup.exe` de [Releases](https://github.com/jplabdev/lighting-diagram/releases) y ábrelo. Se instala solo para tu usuario. |
| **Sin internet** | *Code → Download ZIP*, descomprime y abre `index.html` con doble clic. |
| **En tu red** | `docker compose up -d` y abre `http://localhost:8080`. Solo escucha en tu máquina; para tu red, cambia `127.0.0.1:8080:80` por `8080:80`. |

El instalador de Windows no tiene firma digital, así que SmartScreen puede avisar. Pulsa **Más información → Ejecutar de todas formas**. El 3D necesita WebGL, que casi cualquier equipo tiene; sin él, la planta funciona igual.

### Equipo incluido

![Algunos de los modelos](docs/img/equipo.png)

| Categoría | Cuántos | Ejemplos |
|---|---|---|
| Cámaras | 66 | Sony, Canon, Nikon, Fujifilm, Panasonic, OM System, Leica, Sigma, Hasselblad, Ricoh |
| Lentes | 72 | De cada montura, más Tamron, Sigma, Viltrox, Samyang y TTArtisan |
| Luces | 124 | Flashes, estrobos y LED de Godox, Profoto, Elinchrom, Broncolor, Aputure, Nanlite, Neewer, Westcott… |
| Modificadores | 52 | Softbox, octa, strip, parabólico, beauty dish, paraguas, linterna, grid, snoot, fresnel y proyector |
| Muebles y props | 43 | Mesas, asientos, apple box, plintos, estantes, V-flat, botellas, zapato, reloj… |
| Video | 42 | Monitores, switchers, transmisores, gimbals, sliders, teleprompter y audio |

Cada equipo tiene su propio modelo 3D. La madera, las telas, el cuero y el papel llevan su textura a tamaño real, y el metal y el vidrio reflejan el set. Las medidas y potencias son **aproximadas**: sirven para planear y reconocer el equipo. Si ves un error, abre un *issue*.

### Personas y poses

![Personas en distintas poses](docs/img/personas.png)

Elige una persona y pulsa **P**: jala manos, pies, codos, rodillas, torso o mirada en el 3D, o ajusta cada articulación en Propiedades. Guarda la pose con nombre y úsala con cualquiera. Son figuras genéricas; no representan a nadie.

### Atajos

| Tecla | Acción |
|---|---|
| **V** o **G** · **R** · **H** | Mover · girar · altura |
| **P** | Esqueleto de la persona |
| **1** a **4** | Perspectiva · arriba · frente · lado |
| **Tab** | Después de un clic en el visor: mostrar u ocultar el catálogo. Si no, pasa al siguiente control |
| Flechas · Supr | Mover · borrar |
| Ctrl+Z · Ctrl+S | Deshacer · guardar |
| **Esc** | Cierra el menú, la ventana o la guía; en el celular, el panel. Si no hay nada abierto, suelta la selección |
| **?** | Lista de atajos |
| **1** a **8** · Espacio · Enter | En multicámara: previa · corte · fundido |

Los atajos de una tecla no actúan mientras escribes en un campo ni con una ventana abierta. En el celular, los paneles salen desde abajo, dejan ver el set y se cierran con ✕.

### Qué tan exacto es

Es una herramienta para **planear**. El fotómetro y la imagen parten de la potencia publicada, la distancia y el tamaño del modificador, pero no conocen tu equipo ni tu cuarto. Confirma siempre con tu fotómetro o una foto de prueba.

### Privacidad

Sin cuentas, sin servidor y sin rastreo. Tus esquemas no salen de tu equipo. Solo se conecta a GitHub para buscar versiones nuevas, cuando tú lo pides o si activas «Revisar al abrir».

### Agregar tu propio equipo

- **Para ti:** edita `objetos-custom.js`. Luces, reflectores, lentes, geles y objetos, con una [guía paso a paso](docs/objetos-custom.md) y un [ejemplo completo](ejemplos/objetos-custom.ejemplo.js). Es código que corre en tu navegador, así que pega solo lo que entiendas.
- **Para todos:** agrega un renglón al archivo de su categoría en [`equipo/`](equipo/) y manda un *pull request*. La forma en 3D va en `equipo/formas.js`, las personas en `equipo/personas.js` y las poses en `equipo/poses.js`.

<details>
<summary><b>Formato del esquema (JSON, versión 2)</b></summary>

```json
{ "version": 2, "title": "Retrato", "grid": true,
  "sala": { "ancho": 600, "largo": 800, "alto": 300 },
  "ajustes": { "iso": 100, "obturador": 125 },
  "items": [
    { "id": 1, "type": "strobe", "x": 330, "y": 430, "z": 170, "rot": 72, "tilt": -10, "s": 1.4,
      "label": "Principal", "detail": "", "beam": true, "len": 300,
      "model": "godox-ad600pro-ii", "mod": "gen-octa-120", "pasos": -2, "soporte": "boom" }
] }
```

| Campo | Qué es |
|---|---|
| `sala` | Medidas de la sala en cm |
| `x`, `y`, `z` | Posición en cm: a lo ancho, a lo largo (planta) y altura |
| `rot`, `tilt` | Giro en planta (−180° a 180°) e inclinación (−90° a 90°) |
| `s` | Tamaño de la figura |
| `model` | Cámara, luz o mueble del catálogo |
| `lens`, `focal`, `apertura` | Solo la cámara |
| `mod` | Modificador: `none`, `softbox`, `card` o un id de `equipo/modificadores.js` |
| `pasos` | Potencia: 0 = toda, −1 = la mitad… hasta −7 (1/128) |
| `soporte` | `pie`, `cstand`, `boom`, `tripode`, `techo` o `ninguno` |
| `padre` | Id del mueble sobre el que está apoyado |
| `persona`, `pose`, `rig`, `estatura`, `piel` | Solo la persona; `rig` son los ángulos de una pose propia |
| `fuente` | Monitores: `programa` o el id de una cámara |
| `tomas` | Plan de tomas: `[{ "cam": id, "focal": mm, "nota": "…" }]` |

Los esquemas que te manden son seguros de abrir: solo traen datos y todo el texto se escapa antes de dibujarse.

</details>

### Contribuir

Los errores, el equipo nuevo y las traducciones son bienvenidos. El programa no tiene dependencias al usarse (three.js va incluido) y debe seguir abriendo con doble clic en `index.html`.

```bash
node --test pruebas/               # cálculo, catálogo, modelos, poses y escena 3D, sin GPU
```

```bash
python3 herramientas/navegador.py  # la interfaz en Firefox, con geckodriver
```

```bash
node herramientas/uso.mjs          # guía, teclado y celular (390 y 500 px) en Chromium, con Playwright
```

| Para… | Corre |
|---|---|
| Redibujar los íconos tras cambiar equipo, personas o modelos | `herramientas/miniaturas.sh` |
| Volver a empaquetar three.js | `herramientas/preparar.sh` |
| La app de escritorio ([Tauri 2](https://tauri.app)) | Está en [`app/`](app/) y se compila en GitHub Actions |

### Licencia y marcas

[GPL-3.0](LICENSE) © 2026 [by.jpfloress](https://byjpfloress.com). Puedes usarlo, estudiarlo, modificarlo y compartirlo; si distribuyes una versión modificada, también debe ser GPL-3.0 y con su código. Las texturas son CC0 ([detalle](texturas/LICENCIA.txt)) three.js es MIT ([licencia](vendor/LICENSE-three.txt)) y pdf.js, para abrir planos en PDF, es Apache-2.0 ([licencia](vendor/LICENSE-pdfjs.txt)).

Las marcas y los nombres de producto son de sus dueños y se usan solo para identificar el equipo. Este proyecto no está afiliado a ellas ni cuenta con su respaldo.

---

## English

### What you can do

| | |
|---|---|
| **Build the set** | A room of any size (2 to 30 m), furniture, backdrops and props. What you put on a table stays on the table and moves with it. |
| **Light it with real gear** | 124 lights with their power, 52 modifiers with their size and mount, and supports: stand, C-stand, boom, tripod or ceiling rail. It warns you when you need an adapter. |
| **See the light** | The 3D view refines itself when you let go of the mouse: soft shadows based on modifier size, and bounce from walls and reflectors. |
| **Look through the camera** | Real framing for the sensor and focal length, blur for your f-stop, and the exposure you would get. Save it as a picture. |
| **Keep the set safe** | Things collide, fall and rest like they do in real life. If a boom or stand could tip over, it warns you and estimates the counterweight and sandbags. |
| **Meter** | Estimated light meter: f-stop at the face, how much each light adds, key/fill ratio and a light map. |
| **Direct the person** | 14 people with their own body, hair and clothes; 27 poses, and a skeleton to make your own. |
| **Plan video** | Up to 8 cameras in multiview, on-set monitors and a second screen for the client. It does not control real cameras. |
| **Leave with the list** | Gear list and shot list, ready to print or copy. |
| **In English or Spanish** | Help → Language (or on the start screen). The first time, it follows your system language. |

### Start in a minute

1. Open the [online version](https://jplabdev.github.io/lighting-diagram/) or install the app.
2. Pick a template: portrait, tabletop product or two-camera interview.
3. Drag gear from the catalog into the set. Search by name: "AD600", "octa"…
4. With a camera selected, press **Look through this camera**.
5. **Save** keeps it on this machine. **Save file** gives you a file to back up or share.

The first time, five tips show you where everything is. Skip them, or see them again in **Help → Show the guide again**.

### Shortcuts

**V**/**G**, **R**, **H** move, rotate and raise · **P** skeleton · **1**–**4** perspective, top, front, side · **Tab** after a click in the viewer hides or shows the catalog · arrows and **Delete** move and remove · **Ctrl+Z**/**Ctrl+S** undo and save · **Esc** closes menus, windows, the tour and, on phones, the panel · **?** lists every shortcut. Single-key shortcuts do nothing while you type in a field or have a window open.

### Install

| Where | How |
|---|---|
| **Browser** | Nothing to install: [open it here](https://jplabdev.github.io/lighting-diagram/). Diagrams are stored in your browser. |
| **Windows** | Get `lighting-diagram_…_x64-setup.exe` from [Releases](https://github.com/jplabdev/lighting-diagram/releases) and open it. It installs for your user only. |
| **Offline** | *Code → Download ZIP*, unzip and double-click `index.html`. |
| **On your network** | `docker compose up -d`, then open `http://localhost:8080`. It only listens on your machine; change `127.0.0.1:8080:80` to `8080:80` for your network. |

The Windows installer is not code-signed, so SmartScreen may warn you. Press **More info → Run anyway**. The 3D view needs WebGL, which almost any machine has; without it, the floor plan still works.

### Gear included

66 cameras, 72 lenses, 124 lights, 52 modifiers, 43 pieces of furniture and props, and 42 video items, each with its own 3D model. Wood, fabric, leather and paper carry their texture at real scale, and metal and glass reflect the set. Sizes and power ratings are **approximate**: good enough to plan and to recognize the gear. If you spot a mistake, open an issue.

### People and poses

Select a person and press **P**: pull the hands, feet, elbows, knees, torso or gaze in 3D, or adjust each joint in the properties panel. Name the pose and reuse it on anyone. They are generic figures and don't depict anyone.

### How accurate is it

It's a **planning** tool. The meter and the image start from published power, distance and modifier size, but they don't know your gear or your room. Always confirm with your meter or a test shot.

### Privacy

No accounts, no server, no tracking. Your diagrams never leave your machine. It only connects to GitHub to look for new versions, when you ask or if you turn on «Revisar al abrir» (check on start).

### Add your own gear

- **For yourself:** edit `objetos-custom.js`. Lights, reflectors, lenses, gels and objects, with a [step-by-step guide](docs/custom-objects.md) and a [full example](ejemplos/objetos-custom.ejemplo.js). It's code that runs in your browser, so only paste what you understand.
- **For everyone:** add a row to its category file in [`equipo/`](equipo/) and send a pull request. The 3D shape goes in `equipo/formas.js`, people in `equipo/personas.js` and poses in `equipo/poses.js`.

### Contributing

Bug reports, new gear and translations are welcome. There are no runtime dependencies (three.js is bundled), and it must keep opening with a double click on `index.html`. Run `node --test pruebas/`, `python3 herramientas/navegador.py` and `node herramientas/uso.mjs` before sending changes. The file format is documented [above](#español), in Spanish.

### License and trademarks

[GPL-3.0](LICENSE) © 2026 [by.jpfloress](https://byjpfloress.com). You may use, study, modify and share it; if you distribute a modified version, it must also be GPL-3.0 and include its source. Textures are CC0 ([details](texturas/LICENCIA.txt)), three.js is MIT ([license](vendor/LICENSE-three.txt)) and pdf.js, used to open floor plans in PDF, is Apache-2.0 ([license](vendor/LICENSE-pdfjs.txt)).

Brand and product names belong to their owners and are used only to identify the gear. This project is not affiliated with or endorsed by them.
