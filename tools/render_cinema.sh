#!/usr/bin/env bash
# Documentary-mode render of one episode folder: voice (voice.json engine + mastering), timeline audio plan,
# 720p picture with the grade layer, 4-layer mix (tools/mix_cinema.py), a <30 MB phone copy and a ~10 MB small copy.
#   tools/render_cinema.sh ep01-v4c
set -euo pipefail
ID=$1; ROOT=$HOME/apps/history-maps; EP=$ROOT/episodes/$ID
cd $ROOT
flock ~/tools/heavy-job.lock bash -c "
  set -e; cd $ROOT; START=\$(date +%s); rm -f $EP/out/video_noaudio.mp4
  ~/apps/mpt-remotion/.venv/bin/python tools/tts.py $EP 2>&1 | tail -1
  python3 tools/illus_avail.py $EP
  # gate: listen back to every line (a syllable said twice / dropped / misread, e.g. 叙利利亚). ASR_OK=1 to skip
  [ \"\${ASR_OK:-0}\" = 1 ] || { ~/apps/mpt-remotion/.venv/bin/python tools/asr_lines.py $EP > $EP/audio/asr_check.txt 2>&1; ASR_RC=\$?; tail -8 $EP/audio/asr_check.txt; [ \$ASR_RC = 0 ] || { echo 'STOP: a line is misread'; exit 1; }; }
  # gate: no pause inside a word (卡|死). Fix with tools/fix_breaks.py or rewrite the line; BREAKS_OK=1 to skip
  [ \"\${BREAKS_OK:-0}\" = 1 ] || ~/apps/mpt-remotion/.venv/bin/python tools/check_breaks.py $EP --json $EP/audio/breaks.json 2>&1 | grep -v Warn | tail -12
  [ \"\${BREAKS_OK:-0}\" = 1 ] || ~/apps/mpt-remotion/.venv/bin/python -c \"import json,sys; sys.exit(1 if json.load(open('$EP/audio/breaks.json')) else 0)\" || { echo 'STOP: broken words in the voice'; exit 1; }
  cd render
  node_modules/.bin/esbuild $EP/timeline.ts --bundle --platform=node --format=cjs --outfile=/tmp/plan_$ID.cjs --log-level=error
  # gate: every picture once, none longer than 6.5 s (SHOTS_OK=1 to skip)
  [ \"\${SHOTS_OK:-0}\" = 1 ] || node $ROOT/tools/check_shots.js /tmp/plan_$ID.cjs || { echo 'STOP: a picture is reused or stays too long'; exit 1; }
  node -e \"const {spec}=require('/tmp/plan_$ID.cjs'); require('fs').writeFileSync('$EP/audio_plan.json', JSON.stringify(spec.audio, null, 1))\" 2>/dev/null
  npx remotion render src/index.ts $ID $EP/out/video_noaudio.mp4 --public-dir=$EP/public --concurrency=\${CONC:-8} \
    --codec=h264 --crf=16 --muted --log=error --gl=angle 2>&1 | grep -v 'missing illustration\|gap filled' || true
  echo render $ID: \$(( \$(date +%s) - START ))s"
test -s $EP/out/video_noaudio.mp4
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $EP/out/video_noaudio.mp4)
.venv/bin/python tools/mix_cinema.py $EP --duration $DUR
cd $EP/out
VB=$(python3 -c "print(int(27.5*8*1024*1024/float('$DUR')/1000) - 160)")
ffmpeg -v error -y -i video_noaudio.mp4 -c:v libx264 -preset slow -b:v ${VB}k -pass 1 -an -f mp4 -passlogfile /tmp/x264_$ID /dev/null
ffmpeg -v error -y -i video_noaudio.mp4 -i ../audio/final.wav -map 0:v -map 1:a -c:v libx264 -preset slow -b:v ${VB}k -pass 2 -passlogfile /tmp/x264_$ID \
  -c:a aac -b:a 160k -shortest -movflags +faststart ${ID}_720p.mp4
ffmpeg -v error -y -i video_noaudio.mp4 -i ../audio/final.wav -map 0:v -map 1:a -c:v libx264 -preset slow -b:v ${SMALLV:-330}k -maxrate 450k -bufsize 700k \
  -c:a aac -b:a 80k -shortest -movflags +faststart ${ID}_small.mp4
ls -la ${ID}_720p.mp4 ${ID}_small.mp4
