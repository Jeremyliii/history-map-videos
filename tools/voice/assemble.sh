#!/bin/bash
# assemble compare.mp3 from list file: each line "path|label"
set -e
cd ~/apps/history-maps/assets/voice_compare
E=${EDGE_TTS:-edge-tts}
NUMS=(零 一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五)
rm -rf work/seg; mkdir -p work/seg
ffmpeg -v error -y -f lavfi -i "sine=frequency=1000:duration=0.15" -ar 48000 -ac 1 work/seg/beep.wav
ffmpeg -v error -y -f lavfi -i "anullsrc=r=48000:cl=mono" -t 0.6 work/seg/sil.wav
: > work/seg/concat.txt; : > key.txt
echo "历史地图解说 声音对比 —— 每段先一声“滴”+ 念编号，然后读同一段文字" >> key.txt
i=0
while IFS='|' read -r f label; do
  [ -z "$f" ] && continue; i=$((i+1))
  $E --voice zh-CN-XiaoxiaoNeural --rate=+10% --text "${NUMS[$i]}号" --write-media work/seg/n$i.mp3 >/dev/null 2>&1
  ffmpeg -v error -y -i work/seg/n$i.mp3 -ar 48000 -ac 1 work/seg/n$i.wav
  # loudness-match every voice to -16 LUFS so the comparison is fair
  ffmpeg -v error -y -i "$f" -af "loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 -ac 1 work/seg/v$i.wav
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 work/seg/v$i.wav)
  printf "%s\n" "file 'beep.wav'" "file 'sil.wav'" "file 'n$i.wav'" "file 'sil.wav'" "file 'v$i.wav'" "file 'sil.wav'" "file 'sil.wav'" >> work/seg/concat.txt
  printf "%2d号  %s  (%.1fs)\n" $i "$label" $d >> key.txt
done < "$1"
ffmpeg -v error -y -f concat -safe 0 -i work/seg/concat.txt -c:a libmp3lame -b:a 192k compare.mp3
ffprobe -v error -show_entries format=duration -of csv=p=0 compare.mp3
cat key.txt
