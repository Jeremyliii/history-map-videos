#!/usr/bin/env bash
# Mux the rendered video with the final mix, make a 720p phone copy and check frames.
#   tools/finish.sh episodes/<id> <name>
set -euo pipefail
EP=$1; NAME=${2:-preview}
OUT=$EP/out
ffmpeg -v error -y -i $OUT/video_noaudio.mp4 -i $EP/audio/final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart $OUT/$NAME.mp4
ffmpeg -v error -y -i $OUT/$NAME.mp4 -vf scale=1280:720:flags=lanczos -c:v libx264 -preset medium -crf 23 -c:a aac -b:a 128k -movflags +faststart $OUT/${NAME}_720p.mp4
rm -rf $OUT/frames && mkdir -p $OUT/frames
ffmpeg -v error -i $OUT/$NAME.mp4 -vf "fps=1/6,scale=960:-1" -q:v 3 $OUT/frames/t%04d.jpg
ls -la $OUT
