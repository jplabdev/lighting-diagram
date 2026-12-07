# Add your own gear · custom objects

*Español: [objetos-custom.md](objetos-custom.md)*

Everything goes in **`objetos-custom.js`** in the project root. The editor reads it when the page opens: save the file and **reload** (F5).

## 1. File layout

```js
window.LightingDiagram = {
  camera: { ... },     // your camera (optional)
  flashLabel: '...',   // flash name when added (optional)
  objects: [ ... ],    // new lights, reflectors, diffusers and objects
  lenses: [ ... ],     // extra lenses
  gels: [ ... ],       // extra gels for the flash and gel-enabled lights
  lightColors: [ ... ] // extra colors for 360° lights
};
```

Everything is optional. An entry with an error is skipped and a warning appears above the canvas with the reason. Everything else keeps working.

## 2. Objects (`objects`)

Each object is a `{ ... }` block with these fields:

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique id: 2–40 lowercase letters, numbers or dashes. Example: `'strobe-400'`. **Don't change it later**: saved diagrams refer to it. |
| `kind` | yes | `'light'`, `'light360'`, `'reflector'`, `'diffuser'` or `'object'` (see below). |
| `name` | yes | Name in the «Agregar» (Add) palette. |
| `label` | no | Name on the canvas when added. Defaults to `name`. |
| `shape` | yes | The drawing, as SVG elements (see section 3). |
| `scale` | no | Initial size, 0.5–3. Default 1.4. |
| `box` | no | `[half width, half height]` of the touch/selection area, in drawing units. Default `[40, 20]`. |
| `help` | no | Help text shown when the item is selected. |

### Kinds

**`'light'`: cone light** (studio strobe, LED panel, lamp…)
```js
beam: { angle: 55, front: 22, reach: 300, color: '#f2a900' },
gels: true,   // optional: enables gel selection
```
| `beam` field | Meaning |
|---|---|
| `angle` | Opening in degrees (5–300). From 150° on it is drawn as a fan (circular sector), handy for LED tubes or very wide lights. |
| `front` | Where the cone starts: distance from the drawing's center toward its front (up), in drawing units. |
| `reach` | Initial reach (80–600). Adjustable later with «Alcance del haz». |
| `color` | Light color (`#rrggbb`). |

**`'light360'`: 360° light**, in every direction (RGB orbs, bare bulbs). The light circle comes from the center. For a tube that lights only one side, use `'light'` with `angle: 190`.
```js
beam: { reach: 200, color: '#22c7e8' },  // color = initial color; then chosen in the panel
```

**`'reflector'`: bounces incoming light** and blocks direct light behind it.
**`'diffuser'`: diffuses light passing through**: it comes out wider and softer.
```js
halfWidth: 60,  // half width of the panel (the line that bounces or diffuses), in drawing units
```
The panel is a horizontal line in your drawing, from `-halfWidth` to `+halfWidth` at `y = 0`. Rotating the item in the editor rotates the panel.

**`'object'`: an object without light** (stool, stand, prop).

## 3. The drawing (`shape`)

- Written with SVG elements: `<rect>`, `<circle>`, `<ellipse>`, `<path>`, `<line>`, `<polygon>`…
- **Top-down view**, with the **center at (0, 0)** and the **front pointing up** (negative y). Light cones come out that way.
- Units: the canvas is 1200×800. A built-in flash is about 26×42 before `scale`.
- **`{{color}}`** is replaced by the light color:
  - in `light360`, by the color you choose in the panel;
  - in `light` with `gels: true`, by the gel (or the light color without a gel).
- **Tip:** keep the stroke in a constant so you don't repeat it:

```js
const TRAZO = 'stroke="#1b1d22" stroke-width="2.2" stroke-linejoin="round"';
// ...
shape: `<rect x="-12" y="-4" width="24" height="30" rx="4" fill="#fff" ${TRAZO}/>` +
       `<rect x="-16" y="-22" width="32" height="18" rx="3" fill="{{color}}" ${TRAZO}/>`,
```

The drawing sits on white paper: use dark strokes.

## 4. Lenses (`lenses`)

```js
lenses: [
  { id: 'sony-50-18', name: 'Sony 50mm f/1.8', short: 'Sony 50mm f/1.8', min: 50, max: 50 },
  { id: 'sigma-18-50', name: 'Sigma 18-50mm f/2.8', short: 'Sigma 18-50', min: 18, max: 50, default: 35 },
]
```

| Field | Meaning |
|---|---|
| `min`, `max` | Focal range in mm. If they're equal it's a prime, and the focal slider is hidden. |
| `short` | Text on the canvas label. |
| `default` | Initial focal length. |
| `mount` | Optional: `sony-e`, `canon-rf`, `nikon-z`, `fuji-x` or `l-mount`. With a mount, the lens only shows up for cameras with that mount; without one, for all of them. |

Your lenses are listed under «Mis lentes». The angle of view uses the **sensor width** of the selected camera.

## 5. Camera (`camera`)

The catalog ([js/equipo.js](../js/equipo.js)) already has 26 cameras. If yours isn't there, define it here: it shows up as **«Mi equipo»** in the «Modelo» picker, it's the default camera when you add one, and it **takes any lens**.

```js
camera: { label: 'Canon R6', sensorWidth: 36, crop: 1, defaultLens: 'sony-50-18' }
```

`crop` is optional: if you leave it out, it's 36 / `sensorWidth`.

| Sensor | `sensorWidth` | `crop` |
|---|---|---|
| Full frame | 36 | 1 |
| Sony, Nikon or Fuji APS-C | 23.5 | 1.5 |
| Canon APS-C | 22.3 | 1.6 |
| Micro Four Thirds | 17.3 | 2 |

## 6. Gels and colors

```js
gels: [ { name: 'Mint green', color: '#7fe3c1', short: 'mint' } ],  // short = label text ("gel mint")
lightColors: [ { name: 'Turquoise', color: '#1fd1c1' } ],
```

## 7. Try it

1. Save `objetos-custom.js` and reload the page.
2. Your items appear at the end of the «Agregar» palette, with a **dashed border**.
3. If they don't show up, check the warning above the canvas or the browser console (F12).

Want a starting point? Copy the full example:
```bash
cp ejemplos/objetos-custom.ejemplo.js objetos-custom.js
```

## Sharing diagrams that use custom objects

The `.json` stores each item's `id`, not its drawing. If someone opens your diagram without your `objetos-custom.js`, those items are skipped and the editor says how many. To share, send your `objetos-custom.js` too, or export a PNG.

## Security

`objetos-custom.js` is JavaScript that runs in your browser, and the `shape` drawing is inserted into the page as-is. Only use files you wrote or that come from someone you trust. Diagram `.json` files are safe to open: they only carry validated data, and their text is escaped before drawing.
