#!/usr/bin/env python3
"""
lighting-diagram — prepara las texturas 3D (texturas/texturas.js) desde materiales CC0 de ambientCG.
Copyright (C) 2026 by.jpfloress — GPL-3.0. Las texturas son CC0 (dominio público): ver texturas/LICENCIA.txt.

Solo para desarrollar. Baja cada material en versión fija, verifica su sha256, toma color, relieve (normal)
y rugosidad, los achica y los guarda como imágenes dentro de un .js (data: URL). Así el 3D las usa sin
internet y también abriendo index.html con doble clic (los navegadores no dejan usar imágenes sueltas de
file:// como texturas WebGL). Se puede correr las veces que quieras. Necesita Pillow.
"""
import base64, hashlib, io, json, sys, urllib.request, zipfile
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
CACHE = RAIZ / 'herramientas' / '.cache' / 'texturas'
SALIDA = RAIZ / 'texturas' / 'texturas.js'

# nombre: (id de ambientCG, sha256 del zip 1K-JPG, tamaño del color, gris = se tiñe con el color del objeto)
MATERIALES = {
    'concreto': ('Concrete034', '5839d284d94ffb8d2a56df742ec522b13dd311c52dbd42b8fd33f0409ceedb81', 1024, False),
    'yeso':     ('PaintedPlaster017', 'bae0380d82b6ccac8943b4980417cb3c9de5c896218339c108056f1dfb8e886c', 512, True),
    'madera':   ('Wood049', '74ec51bcf5ddfc2e9af6205dc5cbcc90ad51c22117e013ff8b1c7258f8ecbc69', 1024, False),
    'tela':     ('Fabric062', '9d7a17762001afdd369cd1cad4d698b5dfa7e8bc527d9c9a4a8c0470f8a16a6d', 512, True),
    'papel':    ('Paper006', 'cd21850eb598b374f16c4ff2eaf2e22d8b56e0fe0b4b94d83db807a928bfce57', 512, True),
}

def bajar(asset, sha):
    CACHE.mkdir(parents=True, exist_ok=True)
    z = CACHE / f'{asset}_1K-JPG.zip'
    if not z.exists() or hashlib.sha256(z.read_bytes()).hexdigest() != sha:
        print('Descargando', asset)
        with urllib.request.urlopen(f'https://ambientcg.com/get?file={asset}_1K-JPG.zip', timeout=120) as r:
            datos = r.read()
        if hashlib.sha256(datos).hexdigest() != sha:
            sys.exit(f'ERROR: el sha256 de {asset} no coincide; no se usa.')
        z.write_bytes(datos)
    return zipfile.ZipFile(z)

def jpg(im, lado, gris=False, calidad=80):
    im = im.convert('L' if gris else 'RGB').resize((lado, lado), Image.LANCZOS)
    if gris:  # promedio ~88 %: la textura solo matiza y el color de cada objeto manda al teñirla
        prom = sum(i * c for i, c in enumerate(im.histogram())) / (lado * lado)
        im = im.point(lambda v: max(0, min(255, round(v * 225 / max(prom, 1)))))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=calidad, optimize=True, progressive=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()

salida = {}
for nombre, (asset, sha, lado, gris) in MATERIALES.items():
    z = bajar(asset, sha)
    def mapa(sufijo):
        n = next((x for x in z.namelist() if x.endswith(f'_{sufijo}.jpg') and '/' not in x), None)
        return Image.open(io.BytesIO(z.read(n))) if n else None
    color, normal, rugo = mapa('Color'), mapa('NormalGL'), mapa('Roughness')
    salida[nombre] = {'color': jpg(color, lado, gris), 'normal': jpg(normal, min(lado, 512)) if normal else None,
                      'rugosidad': jpg(rugo, 256) if rugo else None, 'fuente': f'https://ambientcg.com/a/{asset}'}
    print(f'OK  {nombre:9} ← {asset}')

js = ('/*! lighting-diagram — texturas 3D (CC0, ambientCG: ver texturas/LICENCIA.txt). Generado por herramientas/texturas.py; no editar. */\n'
      'window.LightingDiagramTexturas = ' + json.dumps(salida, separators=(',', ':')) + ';\n')
SALIDA.write_text(js)
print(f'Listo: {SALIDA.relative_to(RAIZ)} ({len(js) / 1024 / 1024:.1f} MB)')
