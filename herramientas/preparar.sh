#!/usr/bin/env bash
# lighting-diagram — prepara las librerías de vendor/ / builds the vendor/ libraries.
# Copyright (C) 2026 by.jpfloress — GPL-3.0.
#
# Solo para desarrollar: la app NO necesita esto para funcionar (vendor/ ya va en el repo).
# Development only: the app does NOT need this to run (vendor/ is committed).
#
#  1. Descarga esbuild y three.js del registro de npm, en versiones fijas, sin npm ni sudo.
#  2. Verifica cada descarga con el hash sha512 que publica el registro.
#  3. Empaqueta herramientas/three-entrada.js en vendor/three.min.js (window.THREE).
#  4. Copia pdf.js (para abrir planos en PDF) a vendor/pdf.min.js y vendor/pdf.worker.min.js.
#
# Se puede correr las veces que quieras: reutiliza lo ya descargado y verificado.
# Safe to run repeatedly: reuses what was already downloaded and verified.
set -euo pipefail

THREE_VER="0.187.0"
ESBUILD_VER="0.28.2"
PDFJS_VER="3.11.174"   # la última 3.x: trae scripts clásicos (la 4 solo módulos)

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
CACHE="$RAIZ/herramientas/.cache"
mkdir -p "$CACHE" "$RAIZ/vendor"

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64)  ESB_PKG="@esbuild/linux-x64" ;;
  Linux-aarch64) ESB_PKG="@esbuild/linux-arm64" ;;
  Darwin-arm64)  ESB_PKG="@esbuild/darwin-arm64" ;;
  Darwin-x86_64) ESB_PKG="@esbuild/darwin-x64" ;;
  *) echo "Sistema no soportado: $(uname -s)-$(uname -m)" >&2; exit 1 ;;
esac

# bajar PAQUETE VERSION DESTINO → extrae el paquete verificado en DESTINO
bajar() {
  local pkg="$1" ver="$2" dest="$3"
  local tgz="$CACHE/$(echo "$pkg" | tr '/@' '__')-$ver.tgz"
  local meta integ url
  meta="$(curl -fsS "https://registry.npmjs.org/$pkg/$ver")"
  integ="$(printf '%s' "$meta" | python3 -c 'import json,sys;print(json.load(sys.stdin)["dist"]["integrity"])')"
  url="$(printf '%s' "$meta" | python3 -c 'import json,sys;print(json.load(sys.stdin)["dist"]["tarball"])')"
  local esperado="${integ#sha512-}"
  if [ ! -f "$tgz" ] || [ "$(openssl dgst -sha512 -binary "$tgz" | base64 -w0)" != "$esperado" ]; then
    echo "Descargando $pkg@$ver…"
    curl -fsSL "$url" -o "$tgz.tmp"
    if [ "$(openssl dgst -sha512 -binary "$tgz.tmp" | base64 -w0)" != "$esperado" ]; then
      rm -f "$tgz.tmp"; echo "ERROR: el hash de $pkg@$ver no coincide; no se usa." >&2; exit 1
    fi
    mv "$tgz.tmp" "$tgz"
  fi
  rm -rf "$dest"; mkdir -p "$dest"
  tar -xzf "$tgz" -C "$dest" --strip-components=1
  echo "OK  $pkg@$ver (sha512 verificado)"
}

bajar "$ESB_PKG" "$ESBUILD_VER" "$CACHE/esbuild"
bajar "three" "$THREE_VER" "$CACHE/node_modules/three"
ESBUILD="$CACHE/esbuild/bin/esbuild"
chmod +x "$ESBUILD"

echo "Empaquetando vendor/three.min.js…"
NODE_PATH="$CACHE/node_modules" "$ESBUILD" "$RAIZ/herramientas/three-entrada.js" \
  --bundle --minify --format=iife --global-name=THREE --target=es2020 \
  --legal-comments=eof --log-level=warning \
  --banner:js="/*! three.js r$(echo "$THREE_VER" | cut -d. -f2) (MIT, ver vendor/LICENSE-three.txt) empaquetado para lighting-diagram con herramientas/preparar.sh */" \
  --outfile="$RAIZ/vendor/three.min.js"
cp "$CACHE/node_modules/three/LICENSE" "$RAIZ/vendor/LICENSE-three.txt"

bajar "pdfjs-dist" "$PDFJS_VER" "$CACHE/pdfjs"
cp "$CACHE/pdfjs/build/pdf.min.js" "$CACHE/pdfjs/build/pdf.worker.min.js" "$RAIZ/vendor/"
cp "$CACHE/pdfjs/LICENSE" "$RAIZ/vendor/LICENSE-pdfjs.txt"

printf 'three %s\nesbuild %s\npdfjs-dist %s\n' "$THREE_VER" "$ESBUILD_VER" "$PDFJS_VER" > "$RAIZ/vendor/VERSIONES.txt"
echo "Listo: vendor/three.min.js ($(du -h "$RAIZ/vendor/three.min.js" | cut -f1))"
