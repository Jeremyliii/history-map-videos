#!/usr/bin/env python3
"""Transcribe each voiced line (faster-whisper large-v3-turbo) and compare pinyin with the script, flagging misreadings.

  ~/apps/mpt-remotion/.venv/bin/python tools/check_voice.py episodes/ep01-marathon [--final audio/final.wav]

Per line: tone-less pinyin of what whisper heard vs what was meant (homophones written differently are fine).
--final additionally transcribes the finished mix in one go (gate before reporting).
"""
import argparse, difflib, json, re, sys
from pathlib import Path
from faster_whisper import WhisperModel
from pypinyin import lazy_pinyin

ap = argparse.ArgumentParser(); ap.add_argument("episode"); ap.add_argument("--final"); ap.add_argument("--only")
a = ap.parse_args()
ep = Path(a.episode)
tim = json.loads((ep / "timings.json").read_text())
model = WhisperModel("mobiuslabsgmbh/faster-whisper-large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=12)
norm = lambda s: re.sub(r"[^一-鿿0-9a-zA-Z]", "", s)
py = lambda s: lazy_pinyin(norm(s))
report, bad = [], 0
only = set(a.only.split(",")) if a.only else None
for ln in tim["lines"]:
    if only and ln["id"] not in only: continue
    wav = ep / "audio" / "lines" / f"{ln['id']}.wav"
    segs, _ = model.transcribe(str(wav), language="zh", beam_size=5, initial_prompt="以下是普通话的句子。")
    heard = "".join(s.text for s in segs)
    want = ln["text"]
    pw, ph = py(want), py(heard)
    ratio = difflib.SequenceMatcher(None, pw, ph).ratio()
    diffs = []
    sm = difflib.SequenceMatcher(None, pw, ph)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op != "equal":
            diffs.append(f"{op}: {' '.join(pw[i1:i2])} -> {' '.join(ph[j1:j2])}")
    flag = ratio < 0.97
    bad += flag
    report.append(dict(id=ln["id"], ok=not flag, ratio=round(ratio, 3), want=want, heard=heard, diffs=diffs))
    print(("  " if not flag else "!!"), ln["id"], round(ratio, 3), heard if flag else "", "|", "; ".join(diffs) if flag else "", flush=True)
(ep / "audio" / "voice_check.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
if a.final:
    segs, _ = model.transcribe(str(ep / a.final), language="zh", beam_size=5, initial_prompt="以下是普通话的句子。")
    text = "\n".join(f"[{s.start:7.2f}] {s.text}" for s in segs)
    (ep / "audio" / "final_transcript.txt").write_text(text)
    whole_want = py("".join(l["text"] for l in tim["lines"]))
    whole_heard = py(text)
    print("final mix pinyin match:", round(difflib.SequenceMatcher(None, whole_want, whole_heard, autojunk=False).ratio(), 4))
print(f"{bad} lines flagged", file=sys.stderr)
