#!/usr/bin/env bash
# Один кадр Blender: tools/run.sh <скрипт> <аргументы…>. Только по одному за раз: памяти на два не хватит
P=$(cd "$(dirname "$0")/.." && pwd); mkdir -p "$P/tools/out"; s=$1; shift
L="$P/tools/out/$s-$1-$2.log"
nice -n 10 flatpak run --filesystem="$P" --command=blender org.blender.Blender --background --factory-startup --python-exit-code 1 --python "$P/tools/$s.py" -- "$P/tools/out" "$@" >"$L" 2>&1 || { grep -E 'Error|line [0-9]' "$L" | tail -5; exit 1; }
