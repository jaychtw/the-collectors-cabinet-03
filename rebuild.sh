#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ -z "${BLENDER:-}" ]; then
  if command -v blender >/dev/null 2>&1; then BLENDER=blender; else BLENDER=/Applications/Blender.app/Contents/MacOS/Blender; fi
fi
case "${1:-}" in
 --regenerate) "$BLENDER" -b --factory-startup --python-exit-code 1 -P studio/build.py ;;
 "") "$BLENDER" -b studio/Cameras.blend --python-exit-code 1 -P studio/build.py -- --export-only ;;
 *) echo "Run sh rebuild.sh to export current edits or add --regenerate to replace the scene." >&2; exit 1 ;;
esac
python3 studio/pack.py
