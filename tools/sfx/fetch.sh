#!/bin/bash
# usage: fetch.sh picks.txt
S=${SFX_TMP:-/tmp/sfx}
DL=$S/sfx_dl/raw; OUT=$HOME/apps/history-maps/assets/sfx; mkdir -p $DL $OUT
META=$S/sfx_work/meta.tsv
i=0; prev=""
while IFS='|' read c s d st md; do
  line=$(grep -F "$s" $S/sfx_dl/all.tsv | head -1)
  id=$(cut -f1 <<<"$line"); path=$(cut -f2 <<<"$line"); size=$(cut -f3 <<<"$line")
  [ "$c" != "$prev" ] && i=0; prev=$c; i=$((i+1))
  ext=${path##*.}; raw=$DL/$(echo -n "$path" | md5sum | cut -c1-12).$ext
  url="https://archive.org/download/$id/$(python3 -I -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$path")"
  rng=""
  if [ "$md" != 0 ]; then need=$(( (st+md+3)*800000 )); [ $size -gt $need ] && rng="-r 0-$need"; fi
  [ -s $raw ] || curl -sfL $rng --retry 3 -o $raw "$url" || { echo "FAIL $c $s"; continue; }
  base=$(basename "$path" .$ext | tr -c 'A-Za-z0-9._-' '_' | sed 's/__*/_/g; s/_$//' | cut -c1-60)
  out="$c/$(printf '%02d' $i)_$base.wav"; mkdir -p $OUT/$c
  af="silenceremove=start_periods=1:start_threshold=-60dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-65dB:start_silence=0.05,areverse"
  trim=""; [ "$md" != 0 ] && trim="-ss $st -t $md"
  ch=$(ffprobe -v error -select_streams a:0 -show_entries stream=channels -of csv=p=0 $raw); ac=""; [ "$ch" -gt 2 ] && ac="-ac 2"
  ffmpeg -v error -y $trim -i $raw $ac -af "$af" -ar 48000 -c:a pcm_s24le $S/sfx_work/tmp.wav || { echo "FFFAIL $c $s"; continue; }
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $S/sfx_work/tmp.wav)
  fade=""; if [ "$md" != 0 ]; then fo=$(python3 -I -c "print(max(0,$dur-1.5))"); fade="afade=t=in:d=0.3,afade=t=out:st=$fo:d=1.5,"; fi
  tp=$(ffmpeg -nostats -i $S/sfx_work/tmp.wav -af ebur128=peak=true -f null - 2>&1 | grep -A1 'True peak' | grep Peak | awk '{print $2}' | tail -1)
  g=$(python3 -I -c "print(round(-1.0-($tp),2))")
  ffmpeg -v error -y -i $S/sfx_work/tmp.wav -af "${fade}volume=${g}dB" -ar 48000 -c:a pcm_s24le "$OUT/$out"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$out")
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$out" "$c" "$dur" "$d" "$url" "$id" "$path" >> $META
  echo "ok $out ${dur}s tp=$tp g=$g"
done < "$1"
