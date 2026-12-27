#!/usr/bin/env bash
# gemini_listen.sh <episode id>  -- an independent listener (Gemini) hears every voiced line and reports misreadings,
# extra/missing syllables, odd sounds and unnatural pauses (a doubled syllable once slipped through, so every
# finished voice is re-checked by a second model before it is rendered/sent). Writes EP/audio/gemini_listen.md and
# gemini_listen.json; exit 1 when Gemini reports a problem or gives no usable answer.
set -euo pipefail
ID=$1; EP=$HOME/apps/history-maps/episodes/$ID; W=$HOME/gemini-work/history/listen/$ID
rm -rf "$W"; mkdir -p "$W"
python3 - "$EP" "$W" <<'PY'
import json, subprocess, sys
ep, w = sys.argv[1], sys.argv[2]
rows = []
for l in json.load(open(ep + "/timings.json"))["lines"]:
    # cut each line out of the assembled voice track (pauses already shortened), not the raw engine take
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(max(0, l["start"] - 0.05)), "-t", str(l["end"] - l["start"] + 0.1), "-i", f"{ep}/audio/voice_dry.wav", "-b:a", "96k", f"{w}/{l['id']}.mp3"], check=True)
    rows.append(f"{l['id']}｜{l['text']}")
open(w + "/script.txt", "w").write("\n".join(rows) + "\n")
PY
cat > "$W/TASK.md" <<'T'
# 任务：逐句听配音，找读错的地方

script.txt 每行是“行号｜这句的稿子”。同名的 mp3（L01.mp3、L02.mp3……）是这句的配音。请你**真的去听每一个 mp3**（不要根据稿子猜），逐句核对：
- 有没有读错字、多字、少字、重复音节（比如把“叙利亚”读成“叙利利亚”“叙利lia”）；
- 有没有怪音、外语腔的音、吞音；
- 有没有词语中间断开、或明显不自然的停顿；
- 数字、年份、外国地名人名读得对不对。

把结果写进 listen.json：`{"L01": {"heard": "你听到的逐字内容", "problems": ["问题描述", ...]}, ...}`，每一行都要有；没问题的行 problems 写空数组。只有确实听到的问题才写，不要挑语气、情感这类主观问题。
再写一个 listen.md：只列有问题的行（行号、稿子、听到的、问题），最后一句话总评。
只读写本目录文件，不要运行命令。如果有音频你听不了，在 listen.json 里对应行写 "problems": ["听不了"]。
T
cd "$W" && timeout 1500 agyp --model gemini-4-neon-high --mode accept-edits -p "读 TASK.md，照做。只读写本目录里的文件，不要运行命令。" > agent.out 2>&1 || true
test -s listen.json || { echo "STOP: Gemini gave no listen.json"; tail -3 agent.out; exit 1; }
cp listen.json "$EP/audio/gemini_listen.json"; cp listen.md "$EP/audio/gemini_listen.md" 2>/dev/null || true
python3 - "$W/listen.json" "$W/script.txt" <<'PY'
import json, sys
d = json.load(open(sys.argv[1])); ids = [l.split("｜")[0] for l in open(sys.argv[2]) if l.strip()]
missing = [i for i in ids if i not in d]; bad = {i: d[i]["problems"] for i in ids if i in d and d[i].get("problems")}
for i, p in bad.items(): print(i, "；".join(p), "| 听到:", d[i].get("heard", ""))
print(f"Gemini listened to {len(ids) - len(missing)} of {len(ids)} lines; {len(bad)} with problems; missing: {missing}")
sys.exit(1 if bad or missing else 0)
PY
