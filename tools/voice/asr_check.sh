#!/bin/bash
# whisper transcript per file (catches misreadings / dropped text)
S=$(mktemp -d)
for f in "$@"; do
  ffmpeg -v error -y -i "$f" -ar 16000 -ac 1 $S/a.wav
  echo "== $(basename $f): $(~/tools/whisper.cpp/build/bin/whisper-cli -m ~/models/whisper/ggml-large-v3-turbo-q8_0.bin -l zh -t 4 -nt -np --prompt '以下是普通话的句子。' -f $S/a.wav 2>/dev/null | tr -d '\n ')"
done
