#!/usr/bin/env bash
# Все чистовые кадры по очереди, потом webp для сайта
cd "$(dirname "$0")/.." || exit 1
for n in road stairs office; do tools/run.sh scene $n - 90 1.4; done
for n in flat office packing; do tools/run.sh pallet $n - 64 1; done
for k in flat office; do for i in 1 2 3 4 5; do tools/run.sh load $k $i 64 0.8; done; done
tools/run.sh load none 0 64 0.8; tools/run.sh load hare 0 64 0.8
tools/images.sh
