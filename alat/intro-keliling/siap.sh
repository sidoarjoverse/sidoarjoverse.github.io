#!/bin/bash
# Bongkar montase perkenalan (dunia Keliling Sidoarjo) dadi frame: video/_intro/<shot>/0000.jpg
set -e
cd "$(dirname "$0")/../.."; O=video/_intro; M=alat/intro-keliling/montase.mp4
[ -f "$O/.siap" ] && [ "$O/.siap" -nt "$M" ] && exit 0
rm -rf "$O"; a=0
for q in alun2:64 stadion:36 stasiun:36 alun:50 gajah:82; do n=${q%:*}; j=${q#*:}; mkdir -p "$O/$n"
  ffmpeg -v error -y -i "$M" -vf "trim=start_frame=$a:end_frame=$((a+j)),setpts=PTS-STARTPTS" -fps_mode passthrough -start_number 0 -q:v 2 "$O/$n/%04d.jpg"; a=$((a+j)); done
touch "$O/.siap"; echo "montase perkenalan siap ($a frame)"
