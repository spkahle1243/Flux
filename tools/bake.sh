#!/bin/sh
# rebuild the art: paintings (slow, only when named), parts, then the light
# needs: python with bpy, numpy, scipy, opencv-python-headless, scikit-image, embreex; gcc for the painter
PY=${PY:-python3}; MAT=${MAT:-/tmp/flux-paint}
[ -f art/painter.so ] || gcc -O3 -march=native -ffast-math -shared -fPIC art/painter.c -o art/painter.so -lm
[ -n "$1" ] && (cd art && $PY materials.py $MAT "$@") && $PY tools/pack.py $MAT assets/paint
$PY art/kit/kit.py assets/city.kit | tail -1; DUMP=/tmp/scene.json node tools/lookshot.mjs 2>&1 | grep -v "proxy\|host\|accounts\|404\|^- \|Allowed\|Use the"; $PY art/kit/lightbake.py /tmp/scene.json assets/city.kit assets/high.vol
