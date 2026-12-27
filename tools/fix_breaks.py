#!/usr/bin/env python3
"""Re-take lines that check_breaks.py flags (a pause inside a word) with other VoxCPM seeds; keep the first clean take.

  python3 tools/fix_breaks.py gen  EPISODE BREAKS.json [seeds=4,5,6,7,8]   # needs voxcpm_server.py running
  ~/apps/mpt-remotion/.venv/bin/python tools/fix_breaks.py pick EPISODE BREAKS.json
gen writes audio/takes/Lxx_sN.wav; pick checks every take, installs the cleanest as the line (mp3 + meta with its seed)
and records it in voice.json "seed", so tts.py keeps it. Lines with no clean take are listed (rewrite those)."""
import sys, json, subprocess, urllib.request
from pathlib import Path

mode, ep, breaks = sys.argv[1], Path(sys.argv[2]), json.loads(Path(sys.argv[3]).read_text())
flagged = sorted(breaks.get(ep.name, {}))
takes = ep / "audio" / "takes"; takes.mkdir(exist_ok=True)
lines = ep / "audio" / "lines"

if mode == "gen":
    seeds = [int(x) for x in (sys.argv[4] if len(sys.argv) > 4 else "4,5,6,7,8").split(",")]
    for lid in flagged:
        text = json.loads((lines / f"{lid}.json").read_text())["text"]
        for sd in seeds:
            out = takes / f"{lid}_s{sd}.wav"
            if out.exists(): continue
            urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8771", json.dumps(
                {"text": text, "out": str(out.resolve()), "seed": sd}).encode()), timeout=900).read()
            print("take", lid, sd, flush=True)
    sys.exit(0)

sys.path.insert(0, str(Path(__file__).parent))
import check_breaks as cb
import jieba
if (ep / "names.txt").exists():
    for n_ in (ep / "names.txt").read_text().split(): jieba.add_word(n_, freq=200000)
cfg_p = ep / "voice.json"; cfg = json.loads(cfg_p.read_text()); cfg.setdefault("seed", {})
left = []
for lid in flagged:
    meta = json.loads((lines / f"{lid}.json").read_text())
    best = None
    for tk in sorted(takes.glob(f"{lid}_s*.wav"), key=lambda p: int(p.stem.split("_s")[1])):
        h = cb.check_line(tk, meta["text"])
        print(lid, tk.stem, len(h), [x["ctx"] for x in h], flush=True)
        if best is None or len(h) < best[1]: best = (tk, len(h))
        if not h: break
    if not best or best[1]:
        left.append(lid)
    if best and best[1] < len(breaks[ep.name][lid]):
        tk, sd = best[0], int(best[0].stem.split("_s")[1])
        eng = lines / f"{lid}.engine.wav"; eng.write_bytes(tk.read_bytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(eng), str(lines / f"{lid}.mp3")], check=True)
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(eng)],
                                   capture_output=True, text=True).stdout)
        n = max(1, len(meta["text"]))
        meta.update(seed=sd, words=[dict(text=c, start=dur * i / n, end=dur * (i + 1) / n) for i, c in enumerate(meta["text"])])
        (lines / f"{lid}.json").write_text(json.dumps(meta, ensure_ascii=False))
        cfg["seed"][lid] = sd
        print("installed", lid, "seed", sd, "hits", best[1], flush=True)
cfg_p.write_text(json.dumps(cfg, ensure_ascii=False, indent=1))
print("still broken:", left)
