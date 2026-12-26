#!/usr/bin/env bash
cd "$(dirname "$0")/.." || exit 1
mkdir -p web/public/img
for n in road stairs office; do
  magick tools/out/$n.png -quality 82 web/public/img/$n.webp
  magick tools/out/$n.png -resize 900x -quality 80 web/public/img/$n-s.webp
done
for f in tools/out/{flat,office}-[1-5].png tools/out/pallet-*.png tools/out/none-0.png tools/out/hare-0.png; do magick "$f" -channel A -level 9%,100% +channel -quality 84 "web/public/img/$(basename "$f" .png).webp"; done
