#!/usr/bin/env python3
"""Find phrasing breaks: a pause that falls INSIDE a word (卡|死, 港|口) instead of between words or at punctuation.

  ~/apps/mpt-remotion/.venv/bin/python tools/check_breaks.py EPISODE_DIR [EPISODE_DIR ...] [--json OUT]

Per line wav (audio/lines/Lxx.wav): faster-whisper char timestamps + ffmpeg silencedetect. Each silence >= MIN_GAP
is placed at the nearest char boundary; if the two chars on either side belong to one jieba word of the transcript
(episode names.txt added), it is a broken word. Also flags a char stretched > STRETCH s before a non-punctuation
boundary inside a word (a drawn-out "卡——死" with no full silence). Exit code 1 if anything is flagged."""
import sys, re, json, subprocess, os
from pathlib import Path
import jieba, difflib
from pypinyin import lazy_pinyin
from faster_whisper import WhisperModel
jieba.setLogLevel(60)

MIN_GAP, STRETCH = 0.07, 0.55
STRICT = float(os.environ.get("STRICT_GAP", 0))   # >0: also flag a pause this long BETWEEN words where the script has no punctuation
PUNCT = "，。？！：；、,.?!:;"
model = WhisperModel("mobiuslabsgmbh/faster-whisper-large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=12)


def silences(wav):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", f"silencedetect=n=-38dB:d={MIN_GAP}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    e = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    return list(zip(s, e))


def chars_of(wav):
    """[(char, start, end, punct_after)] -- whisper words split into chars (numbers kept whole)"""
    segs, _ = model.transcribe(str(wav), language="zh", beam_size=5, word_timestamps=True, initial_prompt="以下是普通话的句子。")
    out = []
    for s in segs:
        for w in s.words:
            txt = w.word.strip()
            core = txt.rstrip(PUNCT); p = len(core) < len(txt)
            if not core:
                if out: out[-1] = out[-1][:3] + (True,) + out[-1][4:]
                continue
            toks = re.findall(r"\d+|.", core)
            n = len(toks)
            for i, c in enumerate(toks):
                out.append((c, w.start + (w.end - w.start) * i / n, w.start + (w.end - w.start) * (i + 1) / n, p and i == n - 1, i == 0))
    return out


def ctx(ch, b):
    return "".join(c[0] for c in ch[max(0, b - 4):b + 1]) + "|" + "".join(c[0] for c in ch[b + 1:b + 5])


def check_line(wav, script=None):
    """script: the spoken text of the line (audio/lines/Lxx.json "text"); its punctuation and jieba words are the truth,
    whisper only gives the timing (chars aligned by tone-less pinyin)"""
    ch = chars_of(wav)
    if len(ch) < 2: return []
    text = "".join(c[0] for c in ch)
    if script:
        sc = [c for c in re.findall(r"\d+|.", script)]
        sc_chars = [c for c in sc if c not in PUNCT and c.strip()]
        punct_after = []; j = -1
        for c in sc:
            if c in PUNCT or not c.strip():
                if punct_after: punct_after[-1] = True
            else: punct_after.append(False)
        wid = []
        for wi, tok in enumerate(jieba.cut("".join(sc_chars))):
            wid += [wi] * len(re.findall(r"\d+|.", tok))
        py = lambda xs: [lazy_pinyin(x)[0] if x.strip() else x for x in xs]
        sm = difflib.SequenceMatcher(None, py([c[0] for c in ch]), py(sc_chars), autojunk=False)
        m = {}
        for blk in sm.get_matching_blocks():
            for q in range(blk.size): m[blk.a + q] = blk.b + q
        def same_word(b, gap=0.0):   # whisper chars b, b+1 -> script chars; same word and no punctuation between
            if b not in m or b + 1 not in m or m[b + 1] != m[b] + 1: return False
            k = m[b]
            r = 2 if gap >= 0.15 else 1 if gap < 0.09 else 0
            if any(punct_after[q] for q in range(max(0, k - r), min(len(punct_after), k + r + 1))):
                return False   # a long pause next to punctuation is that punctuation's pause, placed a char off by whisper
            return not punct_after[k] and (wid[k] == wid[k + 1] or (STRICT > 0 and gap >= STRICT))
    else:
        word_id = []
        for wi, tok in enumerate(jieba.cut(text)):
            word_id += [wi] * len(re.findall(r"\d+|.", tok))
        if len(word_id) != len(ch): return []
        same_word = lambda b, gap=0.0: not ch[b][3] and word_id[b] == word_id[b + 1]
    dur = ch[-1][2]
    hits = []
    for s, e in silences(wav):
        if s < 0.05 or e > dur + 0.05: continue           # leading / trailing silence
        # whisper hangs a silence on the word after it: the pause sits just before the whisper word whose span holds its start
        # (never between the chars of one whisper word -- those are split evenly by us, not timed)
        # whisper hangs a silence on a neighbouring word; we only trust word edges (chars inside one whisper word are
        # split evenly by us, not timed): a silence starting in the first part of a word sits before it, else after it
        ws = [i for i in range(len(ch)) if i == 0 or ch[i][4]]                  # whisper-word start indices
        spans = [(i, (ws + [len(ch)])[n + 1]) for n, i in enumerate(ws)]         # [start, end) char ranges
        w = next(((i, j) for i, j in spans if ch[i][1] <= s < ch[j - 1][2]), None)
        if w:
            i, j = w
            b = i - 1 if s - ch[i][1] < ch[j - 1][2] - s else j - 1
        else:
            b = min([i - 1 for i in ws if i > 0], key=lambda q: abs(ch[q][2] - (s + e) / 2), default=-1)
        if b < 0 or b >= len(ch) - 1: continue
        if same_word(b, e - s):
            hits.append(dict(kind="pause", at=round(s, 2), gap=round(e - s, 2), word=ch[b][0] + "|" + ch[b + 1][0], ctx=ctx(ch, b)))
    for b in range(len(ch) - 1):
        if ch[b][2] - ch[b][1] > STRETCH and ch[b + 1][4] and same_word(b, ch[b][2] - ch[b][1]):
            hits.append(dict(kind="stretch", at=round(ch[b][1], 2), gap=round(ch[b][2] - ch[b][1], 2), word=ch[b][0] + "|" + ch[b + 1][0], ctx=ctx(ch, b)))
    return hits


def main():
    args = sys.argv[1:]; jout = None
    if "--json" in args: i = args.index("--json"); jout = args[i + 1]; del args[i:i + 2]
    report, bad = {}, 0
    for ep in map(Path, args):
        if (ep / "names.txt").exists():
            for n_ in (ep / "names.txt").read_text().split(): jieba.add_word(n_, freq=200000)
        for wav in sorted((ep / "audio" / "lines").glob("L[0-9]*.wav")):
            if wav.stem.count(".") or not re.fullmatch(r"L\d+", wav.stem): continue
            meta = wav.with_suffix(".json")
            h = check_line(wav, json.loads(meta.read_text()).get("text") if meta.exists() else None)
            if h:
                report.setdefault(ep.name, {})[wav.stem] = h; bad += 1
                for x in h: print(f"{ep.name} {wav.stem} {x['kind']} {x['gap']}s at {x['at']}s  {x['ctx']}", flush=True)
    if jout: Path(jout).write_text(json.dumps(report, ensure_ascii=False, indent=1))
    print(f"{bad} line(s) with broken words", flush=True)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
