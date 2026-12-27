#!/usr/bin/env bash
# 1080p master of an episode already rendered (and checked) with render_cinema.sh: same plan, picture at --scale=1.5,
# sound = the mixed audio/final.wav.   tools/render_1080.sh ep01-p1   ->  out/<id>_1080p.mp4
set -euo pipefail
ID=$1; ROOT=$HOME/apps/history-maps; EP=$ROOT/episodes/$ID
cd $ROOT/render
flock ~/tools/heavy-job.lock npx remotion render src/index.ts $ID $EP/out/video_1080_noaudio.mp4 --public-dir=$EP/public --concurrency=${CONC:-6} \
  --codec=h264 --crf=17 --scale=1.5 --muted --log=error --gl=angle 2>&1 | grep -v 'missing illustration\|gap filled' || true
test -s $EP/out/video_1080_noaudio.mp4
ffmpeg -v error -y -i $EP/out/video_1080_noaudio.mp4 -i $EP/audio/final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart $EP/out/${ID}_1080p.mp4
rm -f $EP/out/video_1080_noaudio.mp4
ffprobe -v error -show_entries stream=width,height,duration -of csv=p=0 $EP/out/${ID}_1080p.mp4 | head -1; ls -la $EP/out/${ID}_1080p.mp4
