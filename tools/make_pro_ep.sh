#!/bin/bash
# make_pro_ep.sh p1 -- voice gate, draw the pictures this episode still needs, render, cut two small parts for sending
cd ~/apps/history-maps; N=$1; EP=episodes/ep01-$N
heavy-run bash tools/fix_breaks_regen.sh ep01-$N 4 2>&1 | grep -E "CLEAN|STILL|try"
NAMES=$(grep -o "I('[0-9a-z_]*'" $EP/timeline.ts | sed "s/I('//;s/'//" | sort -u | paste -sd,)
heavy-run python3 tools/illustrate.py episodes/ep01-bronze-collapse "$NAMES" 2>&1 | tail -30
heavy-run env CONC=8 bash tools/render_cinema.sh ep01-$N 2>&1 | grep -E "STOP|REUSED|TOO LONG|problem|broken|render ep" | tail -12
cd $EP/out && test -s ep01-${N}_small.mp4 || { echo "NO VIDEO $N"; exit 1; }
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 ep01-${N}_small.mp4); H=$(python3 -c "print(float('$D')/2)")
ffmpeg -v error -y -i ep01-${N}_small.mp4 -t $H -c:v libx264 -b:v 240k -c:a aac -b:a 64k part1.mp4
ffmpeg -v error -y -ss $H -i ep01-${N}_small.mp4 -c:v libx264 -b:v 240k -c:a aac -b:a 64k part2.mp4
ffmpeg -v error -y -i ep01-${N}_small.mp4 -vf "fps=1/12,scale=320:-1,tile=4x4" -frames:v 1 sheet.jpg; ls -la part*.mp4; echo "DONE $N $D s"
