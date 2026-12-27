#!/bin/bash
# usage: fetch.sh name url [start-end]
name=$1; url=$2; sec=${3:-0-240}
d=~/apps/history-maps/research/prod/$name
mkdir -p "$d"
yt-dlp -q --no-playlist -f "bv*[height<=720][vcodec^=avc1]+ba/bv*[height<=720]+ba/b" \
  --download-sections "*$sec" --merge-output-format mp4 \
  -o "$d/clip.%(ext)s" "$url" && echo "OK $name" || echo "FAIL $name"
