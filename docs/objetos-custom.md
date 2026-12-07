# Agregar tu propio equipo · objetos custom

*English: [custom-objects.md](custom-objects.md)*

Todo se hace en **`objetos-custom.js`**, en la raíz del proyecto. El editor lo lee al abrir la página: guarda el archivo y **recarga** (F5).

## 1. Cómo es el archivo

```js
window.LightingDiagram = {
  camera: { ... },     // tu cámara (opcional)
  flashLabel: '...',   // nombre del flash al agregarlo (opcional)
  objects: [ ... ],    // luces, reflectores, difusores y objetos nuevos
  lenses: [ ... ],     // lentes extra
  gels: [ ... ],       // geles extra para el flash y luces que aceptan geles
  lightColors: [ ... ] // colores extra para luces de 360°
};
```

Todo es opcional. Si una entrada tiene un error, se ignora y aparece un aviso arriba del lienzo con el motivo. El resto sigue funcionando.

## 2. Objetos (`objects`)

Cada objeto es un bloque `{ ... }` con estos campos:

| Campo | Obligatorio | Qué es |
|---|---|---|
| `id` | sí | Identificador único: 2 a 40 letras minúsculas, números o guiones. Ejemplo: `'strobe-400'`. **No lo cambies después**: los esquemas guardados lo usan. |
| `kind` | sí | `'light'`, `'light360'`, `'reflector'`, `'diffuser'` u `'object'` (ver abajo). |
| `name` | sí | Nombre en la paleta «Agregar». |
| `label` | no | Nombre en el lienzo al agregarlo. Por defecto es igual a `name`. |
| `shape` | sí | El dibujo, en elementos SVG (ver sección 3). |
| `scale` | no | Tamaño inicial, de 0.5 a 3. Por defecto 1.4. |
| `box` | no | `[medio ancho, medio alto]` del área que se toca y selecciona, en las mismas unidades del dibujo. Por defecto `[40, 20]`. |
| `help` | no | Texto de ayuda que aparece al seleccionarlo. |

### Tipos (`kind`)

**`'light'`: luz con cono** (flash de estudio, panel LED, lámpara…)
```js
beam: { angle: 55, front: 22, reach: 300, color: '#f2a900' },
gels: true,   // opcional: permite elegir gel
```
| Campo de `beam` | Qué es |
|---|---|
| `angle` | Apertura en grados (5 a 300). Desde 150° se dibuja como abanico (sector circular), útil para tubos LED o luces muy abiertas. |
| `front` | Dónde nace el cono: distancia desde el centro del dibujo hacia el frente (arriba), en unidades del dibujo. |
| `reach` | Alcance inicial (80 a 600). Luego se ajusta con «Alcance del haz». |
| `color` | Color de la luz (`#rrggbb`). |

**`'light360'`: luz de 360°**, en todas direcciones (bolas RGB, focos desnudos). El círculo de luz sale del centro. Para un tubo que ilumina solo hacia un lado, usa `'light'` con `angle: 190`.
```js
beam: { reach: 200, color: '#22c7e8' },  // color = color inicial; luego se elige en el panel
```

**`'reflector'`: rebota la luz** que le llega y tapa la luz directa detrás de él.
**`'diffuser'`: difumina la luz** que lo atraviesa: sale más abierta y suave.
```js
halfWidth: 60,  // medio ancho del panel (la línea que rebota o difumina), en unidades del dibujo
```
El panel es una línea horizontal en tu dibujo, de `-halfWidth` a `+halfWidth` sobre `y = 0`. Al girar el objeto en el editor, gira el panel.

**`'object'`: objeto sin luz** (banco, tripié, prop).

## 3. El dibujo (`shape`)

- Se escribe con elementos SVG: `<rect>`, `<circle>`, `<ellipse>`, `<path>`, `<line>`, `<polygon>`…
- **Vista desde arriba**, con el **centro en (0, 0)** y el **frente hacia arriba** (y negativa). Hacia ahí sale el cono de las luces.
- Unidades: el lienzo mide 1200×800. Un flash integrado mide unos 26×42 antes de aplicar `scale`.
- **`{{color}}`** se reemplaza por el color de la luz:
  - en `light360`, por el color que elijas en el panel;
  - en `light` con `gels: true`, por el gel (o el color de la luz si no lleva gel).
- **Truco:** pon el trazo en una constante para no repetirlo:

```js
const TRAZO = 'stroke="#1b1d22" stroke-width="2.2" stroke-linejoin="round"';
// ...
shape: `<rect x="-12" y="-4" width="24" height="30" rx="4" fill="#fff" ${TRAZO}/>` +
       `<rect x="-16" y="-22" width="32" height="18" rx="3" fill="{{color}}" ${TRAZO}/>`,
```

El dibujo va sobre papel blanco: usa trazos oscuros.

## 4. Lentes (`lenses`)

```js
lenses: [
  { id: 'sony-50-18', name: 'Sony 50mm f/1.8', short: 'Sony 50mm f/1.8', min: 50, max: 50 },
  { id: 'sigma-18-50', name: 'Sigma 18-50mm f/2.8', short: 'Sigma 18-50', min: 18, max: 50, default: 35 },
]
```

| Campo | Qué es |
|---|---|
| `min`, `max` | Rango focal en mm. Si son iguales, es un lente fijo y se oculta el control de focal. |
| `short` | Texto en la etiqueta del lienzo. |
| `default` | Focal inicial. |
| `mount` | Opcional: `sony-e`, `canon-rf`, `nikon-z`, `fuji-x` o `l-mount`. Con montura, el lente solo aparece en las cámaras de esa montura; sin ella, en todas. |

Tus lentes salen en la lista bajo «Mis lentes». El ángulo de visión se calcula con el **ancho del sensor** de la cámara elegida.

## 5. Cámara (`camera`)

El catálogo ([js/equipo.js](../js/equipo.js)) ya trae 26 cámaras. Si la tuya no está, defínela aquí: aparece como **«Mi equipo»** en el selector «Modelo», es la cámara de serie al agregar una y **acepta cualquier lente**.

```js
camera: { label: 'Canon R6', sensorWidth: 36, crop: 1, defaultLens: 'sony-50-18' }
```

`crop` es opcional: si no lo pones, se calcula como 36 / `sensorWidth`.

| Sensor | `sensorWidth` | `crop` |
|---|---|---|
| Full frame | 36 | 1 |
| APS-C Sony, Nikon o Fuji | 23.5 | 1.5 |
| APS-C Canon | 22.3 | 1.6 |
| Micro 4/3 | 17.3 | 2 |

## 6. Geles y colores

```js
gels: [ { name: 'Verde menta', color: '#7fe3c1', short: 'menta' } ],  // short = texto en la etiqueta («gel menta»)
lightColors: [ { name: 'Turquesa', color: '#1fd1c1' } ],
```

## 7. Probarlo

1. Guarda `objetos-custom.js` y recarga la página.
2. Tus objetos aparecen al final de «Agregar», con **borde punteado**.
3. Si no aparecen, revisa el aviso arriba del lienzo o la consola del navegador (F12).

¿Quieres un punto de partida? Copia el ejemplo completo:
```bash
cp ejemplos/objetos-custom.ejemplo.js objetos-custom.js
```

## Compartir esquemas que usan objetos custom

El `.json` guarda el `id` de cada objeto, no su dibujo. Si alguien abre tu esquema sin tu `objetos-custom.js`, esos elementos se omiten y el editor avisa cuántos. Para compartir, manda también tu `objetos-custom.js`, o exporta un PNG.

## Seguridad

`objetos-custom.js` es JavaScript y corre en tu navegador. El dibujo (`shape`) se inserta tal cual en la página. Usa solo archivos que escribiste tú o que vengan de alguien en quien confíes. Los esquemas `.json` sí son seguros de abrir: solo traen datos validados, y su texto se escapa antes de dibujarse.
