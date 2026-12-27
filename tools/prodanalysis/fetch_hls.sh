#!/bin/bash
# usage: fetch_hls.sh name url [sec]  (HLS formats avoid the 403s on dash https)
name=$1; url=$2; sec=${3:-0-240}
d=~/apps/history-maps/research/prod/$name; mkdir -p "$d"
yt-dlp -q --no-playlist -f "231+234/232+234/b" --download-sections "*$sec" --merge-output-format mp4 -o "$d/clip.%(ext)s" "$url" && echo "OK $name" || echo "FAIL $name"
