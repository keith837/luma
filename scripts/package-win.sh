#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
cd "$ROOT"
export ELECTRON_MIRROR="${ELECTRON_MIRROR:-https://npmmirror.com/mirrors/electron/}"
VERSION="$(node -p "require('./package.json').version")"
OUT="$ROOT/dist-win"
if [ -d "$OUT" ]; then
  case "$OUT" in "$ROOT/dist-win") rm -rf -- "$OUT";; *) echo "refuse to clean $OUT"; exit 1;; esac
fi
mkdir -p "$OUT"
echo "▸ Packaging Luma $VERSION for Windows x64 …"
./node_modules/.bin/electron-packager . Luma \
  --platform=win32 --arch=x64 --out="$OUT" --overwrite --asar \
  --icon=assets/icon.ico --app-version="$VERSION" --build-version=1 --prune=true \
  --ignore='^/(scripts|docs|dist|dist-win|assets/icon\.iconset)($|/)' \
  --ignore='^/README\.md$' \
  --ignore='^/node_modules/(lucide-static|@electron/packager|@electron/get|@electron/osx-sign|@electron/universal|electron-osx-sign|electron-winstaller|@types)($|/)' \
  > "$OUT/pack.log" 2>&1 || { tail -30 "$OUT/pack.log"; exit 1; }
APP="$OUT/Luma-win32-x64"
if [ ! -f "$APP/Luma.exe" ]; then echo "missing Luma.exe"; tail -30 "$OUT/pack.log"; exit 1; fi
cat > "$APP/README-Windows.txt" <<'TXT'
Luma for Windows (portable)
===========================
Run Luma.exe to start. No installation required.

- Landscape-style desktop layout with a frameless window and custom minimize / maximize / close buttons.
- Pure viewing mode: no login, registration, favourites, playlists, history or VIP.
- Requires an internet connection. Media playback uses the bundled Chromium (Electron) and the content CDN.
- First launch may take a few seconds while the session is warmed up.

Build: Luma 1.0.1 (win32-x64). Source: desktop/luma.
TXT
echo "▸ Creating portable zip …"
ZIP="$OUT/Luma-$VERSION-win32-x64.zip"
rm -f -- "$ZIP"
( cd "$OUT" && zip -q -r "$ZIP" Luma-win32-x64 )
echo "  zip: $ZIP"
if command -v makensis >/dev/null 2>&1; then
  echo "▸ Building NSIS installer …"
  makensis -V2 -DPROJECT_DIR="$ROOT" scripts/installer.nsi > "$OUT/nsis.log" 2>&1 || { tail -20 "$OUT/nsis.log"; exit 1; }
  echo "  setup: $OUT/Luma-$VERSION-win32-x64-setup.exe"
else
  echo "  (makensis not found — skipped installer; portable zip is ready)"
fi
echo "✓ Done"
du -sh "$APP" "$ZIP" "$OUT"/Luma-*-setup.exe 2>/dev/null || true
