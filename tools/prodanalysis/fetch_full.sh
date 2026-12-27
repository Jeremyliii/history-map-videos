#!/bin/bash
# usage: fetch_full.sh name url  -> downloads whole video (<=480p), keeps first 240 s as clip.mp4
name=$1; url=$2
d=~/apps/history-maps/research/prod/$name; mkdir -p "$d"
yt-dlp -q --no-playlist -N 4 -f "bv*[height<=480][vcodec^=avc1]+ba/bv*[height<=480]+ba/b" --merge-output-format mp4 -o "$d/full.%(ext)s" "$url" \
 && ffmpeg -v error -y -t 240 -i "$d/full.mp4" -c copy "$d/clip.mp4" && rm -f "$d/full.mp4" && echo "OK $name" || echo "FAIL $name"
