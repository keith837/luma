#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
cd "$ROOT"
export ELECTRON_MIRROR="${ELECTRON_MIRROR:-https://npmmirror.com/mirrors/electron/}"
export ELECTRON_CUSTOM_DIR="v{{ version }}"
VERSION="$(node -p "require('./package.json').version")"
OUT="$ROOT/dist"
ARCH="arm64"
APP_OUT="$OUT/Luma-darwin-$ARCH/Luma.app"
echo "▸ Packaging Luma $VERSION for macOS ($ARCH) …"
./node_modules/.bin/electron-packager . Luma \
  --platform=darwin --arch="$ARCH" --out="$OUT" --overwrite --asar \
  --icon=assets/icon.icns --app-bundle-id=com.luma.desktop \
  --app-version="$VERSION" --build-version=1 --prune=true \
  --ignore='^/(scripts|docs|dist)($|/)' \
  --ignore='^/assets/icon\.iconset($|/)' \
  --ignore='^/README\.md$' \
  --ignore='^/node_modules/(lucide-static|@electron/packager|@electron/get|@electron/osx-sign|@electron/universal|electron-osx-sign|electron-winstaller|@types)($|/)' \
  >/tmp/luma-pack.log 2>&1 || { tail -30 /tmp/luma-pack.log; exit 1; }
if [ ! -d "$APP_OUT" ]; then echo "missing $APP_OUT"; tail -30 /tmp/luma-pack.log; exit 1; fi
echo "▸ Ad-hoc signing …"
codesign --force --deep --sign - "$APP_OUT" >/dev/null 2>&1 || codesign --force --deep --sign - "$APP_OUT"
codesign --verify --deep --strict "$APP_OUT" && echo "  signature OK"
echo "▸ Creating zip …"
ZIP="$OUT/Luma-$VERSION-$ARCH.zip"
rm -f -- "$ZIP"
( cd "$ROOT/dist/Luma-darwin-$ARCH" && ditto -c -k --sequesterRsrc --keepParent Luma.app "$ZIP" )
echo "▸ Creating DMG …"
DMG="$OUT/Luma-$VERSION-$ARCH.dmg"
STAGE="$OUT/dmg-stage"
if [ -d "$STAGE" ]; then
  case "$STAGE" in "$ROOT/dist/dmg-stage") rm -rf -- "$STAGE";; *) echo 'bad stage path'; exit 1;; esac
fi
mkdir -p "$STAGE"
cp -R "$APP_OUT" "$STAGE/Luma.app"
ln -s /Applications "$STAGE/Applications"
rm -f -- "$DMG"
hdiutil create -volname "Luma $VERSION" -srcfolder "$STAGE" -ov -format UDZO "$DMG" >/tmp/luma-dmg.log 2>&1 || { tail -10 /tmp/luma-dmg.log; exit 1; }
case "$STAGE" in "$ROOT/dist/dmg-stage") rm -rf -- "$STAGE";; esac
echo "✓ Done"
echo "  app: $APP_OUT"
echo "  zip: $ZIP"
echo "  dmg: $DMG"
du -sh "$APP_OUT" "$ZIP" "$DMG"
