#!/usr/bin/env bash
# lighting-diagram — vuelve a dibujar los íconos del equipo (iconos/) a partir de los modelos 3D. Se puede repetir.
# Solo para desarrollar: necesita node y python3 con Pillow. Córrelo tras cambiar equipo/ o js/vista3d/modelos.js.
set -euo pipefail
cd "$(dirname "$0")/.."; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; P=3; ids=()
for i in $(seq 0 $((P-1))); do node herramientas/miniaturas.mjs "$T/$i" "$i" "$P" & ids+=($!); done
for p in "${ids[@]}"; do wait "$p"; done
mkdir -p iconos
python3 - "$T" "$P" <<'PY'
import json, sys
from PIL import Image
t, P, N, C = sys.argv[1], int(sys.argv[2]), 96, 20
claves = json.load(open(f'{t}/0.json')); partes = [open(f'{t}/{i}', 'rb').read() for i in range(P)]; F = -(-len(claves) // C)
hoja = Image.new('RGBA', (N * C, N * F)); b = N * N * 4
for i in range(len(claves)):
    j = i // P; hoja.paste(Image.frombytes('RGBA', (N, N), partes[i % P][j * b:(j + 1) * b]), (i % C * N, i // C * N))
hoja.save('iconos/equipo.webp', quality=86, method=6, alpha_quality=90)
with open('iconos/equipo.js', 'w') as f:
    f.write('/*! lighting-diagram — índice de íconos del equipo (iconos/equipo.webp). Generado por herramientas/miniaturas.sh: no editar. GPL-3.0. */\n')
    f.write('window.LightingDiagramMiniaturas = { columnas: %d, filas: %d, lista: "%s".split(" ") };\n' % (C, F, ' '.join(claves)))
print(len(claves), 'íconos', hoja.size)
PY
ls -l iconos
