#!/usr/bin/env python3
"""Listen back to every voiced line with whisper.cpp and compare (tone-less pinyin) with the script: catches a syllable
said twice, dropped or misread ("叙利利亚", 2026-12-15).  asr_lines.py <episode dir> [--only L01,L05]  -> exit 1 when a line differs.
Run before every render/send (render_cinema.sh does)."""
import json, re, subprocess, sys, tempfile, os
from pathlib import Path
from pypinyin import lazy_pinyin
ep = Path(sys.argv[1]); only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 and sys.argv[2] == "--only" else None
pron = json.loads((ep / "pronounce.json").read_text()) if (ep / "pronounce.json").exists() else {}
W = os.path.expanduser("~/tools/whisper.cpp/build/bin/whisper-cli"); MODEL = os.path.expanduser("~/models/whisper/ggml-large-v3-turbo-q8_0.bin")
DIG = dict(zip("0123456789", "零一二三四五六七八九"))
def cn(n):   # 3200 -> 三千二百, enough for comparing sounds
    n = int(n); u = ["", "十", "百", "千", "万"]; s = ""
    if n >= 100000: return "".join(DIG[c] for c in str(n))
    d = str(n)
    for i, c in enumerate(d):
        p = len(d) - i - 1
        if c != "0": s += DIG[c] + u[p]
        elif s and not s.endswith("零") and any(x != "0" for x in d[i:]): s += "零"
    return s or "零"
def norm(t):
    t = re.sub(r"\d+", lambda m: cn(m.group()), t)
    t = t.replace("ABC", "诶比西").replace("abc", "诶比西")
    same = {"lian": "er", "du": "dou"}   # 两/二 (3200 = 三千两百), 都 dou/du; in/ing and en/eng count as the same too
    return [same.get(q, q) for q in (x.rstrip("g") for x in lazy_pinyin(re.sub(r"[^\u4e00-\u9fff]", "", t)))]
bad = []
for ln in json.loads((ep / "timings.json").read_text())["lines"]:
    if only and ln["id"] not in only: continue
    src = ep / "audio" / "lines" / f"{ln['id']}.engine.wav"
    if not src.exists(): src = ep / "audio" / "lines" / f"{ln['id']}.wav"
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-ar", "16000", "-ac", "1", tmp + "/a.wav"], check=True)
        heard = subprocess.run([W, "-m", MODEL, "-l", "zh", "-t", "6", "-nt", "-np", "--prompt", "以下是普通话的句子。", "-f", tmp + "/a.wav"], capture_output=True, text=True).stdout.replace("\n", "").strip()
    a, b = norm(ln["text"]), norm(heard)
    if a != b:
        bad.append(ln["id"]); print(f"{ln['id']} DIFF\n   稿子: {ln['text']}\n   听到: {heard}")
print(f"{len(bad)} line(s) differ: {','.join(bad)}"); sys.exit(1 if bad else 0)
