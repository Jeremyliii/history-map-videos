#!/bin/bash
# fix_breaks_regen.sh ep01-g1 [tries]  -- for cloud voices that differ per take: re-voice flagged lines until check_breaks is clean
cd ~/apps/history-maps; EP=episodes/$1; PY=~/apps/mpt-remotion/.venv/bin/python
for i in $(seq 1 ${2:-4}); do
  STRICT_GAP=${STRICT_GAP:-0.2} $PY tools/check_breaks.py $EP --json $EP/audio/breaks.json 2>&1 | grep -v Warn | tail -8
  L=$($PY -c "import json;print(','.join(sorted({k for v in json.load(open('$EP/audio/breaks.json')).values() for k in v})))")
  [ -z "$L" ] && { echo "CLEAN $1 after $i check(s)"; exit 0; }
  echo "try $i: redo $L"; $PY tools/tts.py $EP --only $L 2>&1 | tail -1
done; echo "STILL BROKEN $1: $L"; exit 1
