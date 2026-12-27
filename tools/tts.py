#!/usr/bin/env python3
"""Voice an episode script line by line with edge-tts and build subtitle timings.

Run with the mpt-remotion venv (it has edge-tts 7.3.1; 7.2.x gets 403 from Microsoft):
  ~/apps/mpt-remotion/.venv/bin/python tools/tts.py episodes/ep01-marathon [--only L12,L13] [--voice ...] [--rate +17%]

Reads script.md (lines "- **Lxx** text〔sources〕") and optional pronounce.json {"written": "spoken"} (voice-only
replacements, subtitles keep the written text). Each line is cached in audio/lines/Lxx.mp3 + .json (word boundaries),
re-voiced only when its spoken text changes. Pauses inside a line are shortened (keeps the pace brisk), lines are
joined with short gaps. Writes audio/voice.wav and timings.json (lines + subtitle chunks, seconds).
"""
import argparse, asyncio, hashlib, json, re, subprocess, sys
from pathlib import Path
import edge_tts
import jieba
jieba.setLogLevel(60)

PUNCT = "，。？！：；、,.?!:;"
GAP_LINE, GAP_SECTION = 0.16, 0.42   # silence between lines / at a new section (##)
MAX_PAUSE_PUNCT, MAX_PAUSE_INSIDE = 0.20, 0.05
CHUNK_MAX = 15


QUOTE_VOICE, QUOTE_RATE = "zh-CN-YunjianNeural", "+4%"   # ancient people's own words: deeper voice, a bit slower, light echo


def parse_script(path):
    """Lines "- **Lxx** text〔src〕"; "【引】" marks a quotation (other voice). "🎨 NAME：…" (illustration) and "▶ …" (map shot)
    markers are attached to the next line as `before` (they are not voiced)."""
    lines, section, pending = [], None, []
    for raw in Path(path).read_text().splitlines():
        if raw.startswith("## "):
            section = raw[3:].strip(); pending.append(dict(kind="section", text=section)); continue
        st = raw.strip()
        if st.startswith("🎨"):
            name = re.split(r"[：:\s]", st[1:].strip(), 1)[0]
            pending.append(dict(kind="illus", name=name, text=st)); continue
        if st.startswith("▶"):
            pending.append(dict(kind="map", text=st[1:].strip())); continue
        m = re.match(r"- \*\*(L\d+)\*\*\s*(.+)$", raw)
        if m:
            text = re.split(r"〔", m.group(2))[0].strip()
            quote = text.startswith("【引】")
            text = text.replace("【引】", "").strip()
            lines.append(dict(id=m.group(1), text=text, section=section, quote=quote, before=pending))
            pending = []
    return lines


async def synth(text, voice, rate, mp3, meta):
    com = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    words = []
    with open(mp3, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append(dict(text=chunk["text"], start=chunk["offset"] / 1e7, end=(chunk["offset"] + chunk["duration"]) / 1e7))
    Path(meta).write_text(json.dumps(dict(text=text, voice=voice, rate=rate, words=words), ensure_ascii=False))


def ffmpeg_wav(src, dst):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-ac", "1", "-ar", "48000", str(dst)], check=True)


def silences(wav, noise="-38dB", d=0.045):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", f"silencedetect=noise={noise}:d={d}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    marks = re.findall(r"silence_(start|end): ([0-9.]+)", err)
    out, start = [], None
    for k, v in marks:
        if k == "start": start = float(v)
        elif start is not None: out.append((start, float(v))); start = None
    return out


def char_times(spoken, words):
    """Map each character index of the spoken text to (start, end) via word boundaries."""
    times = [None] * len(spoken)
    pos = 0
    for w in words:
        t = w["text"]
        i = spoken.find(t, pos)
        if i < 0: continue
        for k in range(i, i + len(t)):
            times[k] = (w["start"], w["end"])
        pos = i + len(t)
    # fill gaps (punctuation) from neighbours
    last = (0.0, 0.0)
    for k in range(len(times)):
        if times[k] is None: times[k] = (last[1], last[1])
        else: last = times[k]
    return times


def chunks_of(text, bounds=None):
    """Split a line into subtitle chunks of at most ~CHUNK_MAX chars: at punctuation first, then (long clauses)
    at the word boundary nearest the middle, so a name is never cut in two. bounds = char indices where words start."""
    parts, pos = [], 0
    for p in [p for p in re.split(r"(?<=[，。？！：；;])", text) if p]:
        parts.append((pos, p)); pos += len(p)
    out = []
    for start, p in parts:
        while len(p.rstrip(PUNCT)) > CHUNK_MAX:
            n = len(p)
            cands = [i for i in range(3, n - 3) if ((start + i) in (bounds or set()) or p[i - 1] == "、") and p[i] not in "”》）、的年" and not p[:i].endswith("公元前") and p[i:i + 2] not in ("左右", "前后") and not (p[i - 1].isdigit() and p[i].isdigit())]
            if not cands:
                cands = [n // 2]
            cut = min(cands, key=lambda i: abs(i - n / 2) - (2 if p[i - 1] == "、" else 0))
            out.append(p[:cut]); p = p[cut:]; start += cut
        if out and len(out[-1].rstrip(PUNCT)) + len(p.rstrip(PUNCT)) <= 10 and not out[-1].endswith(("。", "？", "！", "；", "：")):
            out[-1] += p
        else:
            out.append(p)
    return out


def chunks_en(text, limit=38):
    """English subtitle chunks (voice.json "lang": "en"): clauses first (split after punctuation / at a dash), short
    neighbours joined, long clauses cut into balanced parts at word boundaries, never ending a part on a small word
    (a, the, of, to ...). The pieces joined give the text back exactly."""
    weak = {"a", "an", "the", "of", "to", "at", "in", "on", "and", "or", "with", "by", "for", "from", "its", "his", "their", "my", "this", "that", "over", "into"}
    clauses = [c for c in re.split(r"(?<=[,.;:?!])\s+(?=\S)|(?<=—)", text) if c]
    # keep the separating space with the left piece
    pieces, pos = [], 0
    for c in clauses:
        i = text.index(c, pos); end = i + len(c)
        while end < len(text) and text[end] == " ": end += 1
        pieces.append(text[i:end]); pos = end
    merged = []
    for c in pieces:
        if merged and len((merged[-1] + c).rstrip()) <= limit and not re.search(r"[.?!]\s*$", merged[-1]):
            merged[-1] += c
        else:
            merged.append(c)
    out = []
    for c in merged:
        words = re.findall(r"\S+\s*", c)
        n = len(c.rstrip())
        k = -(-n // limit)
        while k > 1 and len(words) > 1:
            target = n / k
            best, acc = None, 0
            for i in range(1, len(words)):
                acc += len(words[i - 1])
                last = re.sub(r"\W", "", words[i - 1]).lower()
                cost = abs(acc - target) + (9 if last in weak else 0)
                if best is None or cost < best[0]: best = (cost, i)
            i = best[1]
            out.append("".join(words[:i])); words = words[i:]
            n = len("".join(words).rstrip()); k -= 1
        out.append("".join(words))
    return out


# ---- pluggable engines -----------------------------------------------------------------------------------------
# voice.json in the episode folder picks the engine and the pacing, e.g.
#   {"engine": "edge", "voice": "zh-CN-YunjianNeural", "rate": "+5%", "master": "doc", "gap_line": 0.45, ...}
# engine "edge": Microsoft edge-tts (word boundaries for subtitle timing).
# engine "command": any local TTS (CosyVoice, VoxCPM ...): "command": "python gen.py --text {text} --out {out}" must write a
#   wav; subtitle timing then falls back to an even spread over the line (no word boundaries).
def synth_command(cfg, text, voice, rate, mp3, meta, seed=3):
    import shlex, wave as _w
    out = Path(str(mp3).replace(".mp3", ".engine.wav"))
    subprocess.run(cfg["command"].format(text=shlex.quote(text), out=shlex.quote(str(out)), voice=voice, rate=rate, seed=seed), shell=True, check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out), str(mp3)], check=True)
    with _w.open(str(out)) as w: dur = w.getnframes() / w.getframerate()
    n = max(1, len(text)); words = [dict(text=c, start=dur * i / n, end=dur * (i + 1) / n) for i, c in enumerate(text)]
    Path(meta).write_text(json.dumps(dict(text=text, voice=voice, rate=rate, words=words, **({"seed": seed} if seed != 3 else {})), ensure_ascii=False))


DOC_MASTER = ("rubberband=pitch={p}:formant=preserved:pitchq=quality,highpass=f=70,lowshelf=f=120:g=4,"
              "equalizer=f=320:t=q:w=1.2:g=-2,equalizer=f=4000:t=q:w=1.5:g=1.5,deesser=i=0.5:m=0.5:f=0.5,"
              "acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=2")
ROOM_IR = Path(__file__).resolve().parent / "voice" / "room_ir.wav"


def master(src, dst, semis=-1.5, wet=0.10):
    """documentary mastering: slight pitch-down (formants kept), warmth, de-ess, compression, light room"""
    chain = (f"[0:a]{DOC_MASTER.format(p=2 ** (semis / 12))},asplit[d][w];[w][1:a]afir=dry=0:wet=1[r];"
             f"[d][r]amix=inputs=2:weights=1 {wet}:normalize=0[o]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-i", str(ROOM_IR), "-filter_complex", chain, "-map", "[o]",
                    "-ar", "48000", "-ac", "1", str(dst)], check=True)


def main():
    global GAP_LINE, GAP_SECTION, MAX_PAUSE_PUNCT, MAX_PAUSE_INSIDE, QUOTE_VOICE, QUOTE_RATE
    ap = argparse.ArgumentParser()
    ap.add_argument("episode"); ap.add_argument("--voice", default="zh-CN-YunyangNeural"); ap.add_argument("--rate", default="+17%")
    ap.add_argument("--only")
    a = ap.parse_args()
    ep = Path(a.episode)
    cfg = json.loads((ep / "voice.json").read_text()) if (ep / "voice.json").exists() else {}
    a.voice = cfg.get("voice", a.voice); a.rate = cfg.get("rate", a.rate)
    QUOTE_VOICE = cfg.get("quote_voice", QUOTE_VOICE); QUOTE_RATE = cfg.get("quote_rate", QUOTE_RATE)
    GAP_LINE = cfg.get("gap_line", GAP_LINE); GAP_SECTION = cfg.get("gap_section", GAP_SECTION)
    MAX_PAUSE_PUNCT = cfg.get("pause_comma", MAX_PAUSE_PUNCT); MAX_PAUSE_INSIDE = cfg.get("pause_inside", MAX_PAUSE_INSIDE)
    PAUSE_FULL = cfg.get("pause_full", MAX_PAUSE_PUNCT)
    engine = cfg.get("engine", "edge")
    lines = parse_script(ep / "script.md")
    pron = json.loads((ep / "pronounce.json").read_text()) if (ep / "pronounce.json").exists() else {}
    ldir = ep / "audio" / "lines"; ldir.mkdir(parents=True, exist_ok=True)
    if (ep / "names.txt").exists():
        for n_ in (ep / "names.txt").read_text().split():
            jieba.add_word(n_, freq=200000)
    only = set(a.only.split(",")) if a.only else None
    for ln in lines:
        spoken = ln["text"]
        for k, v in pron.items():
            spoken = spoken.replace(k, v)
        spoken = spoken.replace("“", "").replace("”", "").replace("《", "").replace("》", "")
        ln["spoken"] = spoken
        mp3, meta = ldir / f"{ln['id']}.mp3", ldir / f"{ln['id']}.json"
        voice_, rate_ = (QUOTE_VOICE, QUOTE_RATE) if ln.get("quote") else (a.voice, a.rate)
        key = dict(text=spoken, voice=voice_, rate=rate_)
        if ln["id"] in cfg.get("seed", {}): key["seed"] = cfg["seed"][ln["id"]]   # voice.json {"seed": {"L02": 5}}: re-take a line (tools/fix_breaks.py)
        cached = json.loads(meta.read_text()) if meta.exists() else {}
        if (only and ln["id"] in only) or {k: cached.get(k) for k in key} != key:
            for attempt in range(4):
                try:
                    if engine == "edge": asyncio.run(synth(spoken, voice_, rate_, mp3, meta))
                    else: synth_command(cfg, spoken, voice_, rate_, mp3, meta, key.get("seed", 3))
                    break
                except Exception as e:
                    print("retry", ln["id"], e, file=sys.stderr)
            else:   # every attempt failed: stop, never fall back to the old take of another text
                sys.exit(f"STOP: could not voice {ln['id']} (engine failed 4 times); old audio left untouched")
            print("voiced", ln["id"], file=sys.stderr)
    # assemble: per line wav, trim + shorten pauses, concat with gaps
    import numpy as np, wave
    sr = 48000
    out, t, prev_section, result = [], 0.0, None, []
    for ln in lines:
        mp3, meta = ldir / f"{ln['id']}.mp3", ldir / f"{ln['id']}.json"
        wav = ldir / f"{ln['id']}.wav"
        ffmpeg_wav(mp3, wav)
        if ln.get("quote") and cfg.get("master") == "doc":   # the ancient voice: lower, bigger room
            tmp = wav.with_suffix(".dry.wav"); wav.rename(tmp)
            master(tmp, wav, semis=cfg.get("quote_semis", -3.0), wet=cfg.get("quote_wet", 0.28))
            tmp.unlink()
        elif ln.get("quote"):   # light room echo on quotations
            tmp = wav.with_suffix(".dry.wav"); wav.rename(tmp)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", "aecho=0.8:0.5:45:0.18,volume=1.05",
                            "-ar", "48000", "-ac", "1", str(wav)], check=True)
            tmp.unlink()
        with wave.open(str(wav)) as w:
            pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
        words = json.loads(meta.read_text())["words"]
        sil = silences(wav)
        dur = len(pcm) / sr
        # punctuation moments (end of words followed by punctuation in spoken text)
        ctimes = char_times(ln["spoken"], words)
        punct_t = [ctimes[i][1] for i, c in enumerate(ln["spoken"]) if c in PUNCT]
        full_t = [ctimes[i][1] for i, c in enumerate(ln["spoken"]) if c in "。？！?!；;"]
        cuts = []
        for s, e in sil:
            if s <= 0.01:                     # leading silence: keep 0.03 s
                cuts.append((0.0, max(0.0, e - 0.03))); continue
            if e >= dur - 0.01:               # trailing
                cuts.append((s + 0.06, dur)); continue
            near = any(s - 0.25 <= p <= e + 0.25 for p in punct_t)
            full = any(s - 0.25 <= p <= e + 0.25 for p in full_t)
            keep = PAUSE_FULL if full else MAX_PAUSE_PUNCT if near else MAX_PAUSE_INSIDE
            if e - s > keep + 0.02:
                mid = s + keep * 0.5
                cuts.append((mid, mid + (e - s - keep)))
        def remap(x):
            shift = 0.0
            for cs, ce in cuts:
                if x >= ce: shift += ce - cs
                elif x > cs: shift += x - cs
            return x - shift
        keep_mask = np.ones(len(pcm), bool)
        for cs, ce in cuts:
            keep_mask[int(cs * sr):int(ce * sr)] = False
        seg = pcm[keep_mask]
        # 5 ms fades at each splice are implicit (cuts are in silence)
        gap = GAP_SECTION if (prev_section is not None and ln["section"] != prev_section) else (GAP_LINE if out else 0.0)
        if out and (ln.get("quote") or result and result[-1].get("quote")):
            gap = max(gap, 0.32)   # a breath around quotations
        gap += cfg.get("extra_gap", {}).get(ln["id"], 0.0)   # voice.json {"extra_gap": {"L05": 3.0}}: held silence before a line
        prev_section = ln["section"]
        out.append(np.zeros(int(gap * sr), np.float32)); t += gap
        start = t
        ct = [(remap(a_) + start, remap(b_) + start) for a_, b_ in ctimes]
        # subtitle chunks: map written text -> spoken positions by proportional index when lengths differ
        chunks, ci = [], 0
        written = ln["text"]
        sp = ln["spoken"]
        # word starts in the written text (jieba + the episode's names.txt, so names are never cut)
        bounds, k = set(), 0
        for tok in jieba.cut(written):
            k += len(tok); bounds.add(k)
        for q in ("“", "《", "（"):   # never leave an opening quote at the end of a chunk
            for i_, c_ in enumerate(written):
                if c_ == q: bounds.discard(i_ + 1)
        for ch in (chunks_en(written) if cfg.get("lang") == "en" else chunks_of(written, bounds)):
            i0, i1 = ci, ci + len(ch); ci = i1
            j0 = round(i0 * len(sp) / len(written)); j1 = max(j0 + 1, round(i1 * len(sp) / len(written)))
            s0 = ct[min(j0, len(ct) - 1)][0]; s1 = ct[min(j1, len(ct)) - 1][1]
            chunks.append(dict(text=ch.strip().rstrip("，。；：、;,.") if cfg.get("lang") == "en" else ch.rstrip("，。；：、;"), start=round(s0, 3), end=round(s1, 3)))
        seg_dur = len(seg) / sr
        for k in range(len(chunks)):   # chunks run back to back until the next starts
            chunks[k]["end"] = round(chunks[k + 1]["start"] if k + 1 < len(chunks) else start + seg_dur, 3)
        out.append(seg); t += seg_dur
        result.append(dict(id=ln["id"], text=written, section=ln["section"], start=round(start, 3), end=round(t, 3), chunks=chunks,
                           quote=bool(ln.get("quote")), before=ln.get("before", [])))
    audio = np.concatenate(out + [np.zeros(int(1.0 * sr), np.float32)])
    (ep / "audio").mkdir(exist_ok=True)
    vpath = ep / "audio" / ("voice_dry.wav" if cfg.get("master") == "doc" else "voice.wav")
    with wave.open(str(vpath), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(np.clip(audio, -32768, 32767).astype(np.int16).tobytes())
    if cfg.get("master") == "doc":   # whole narration through the documentary chain (duration unchanged)
        master(vpath, ep / "audio" / "voice.wav", semis=cfg.get("semis", -1.5), wet=cfg.get("wet", 0.10))
    (ep / "timings.json").write_text(json.dumps(dict(duration=round(len(audio) / sr, 3), lines=result), ensure_ascii=False, indent=1))
    print(f"voice {len(audio)/sr:.1f}s, {len(result)} lines", file=sys.stderr)


if __name__ == "__main__":
    main()
