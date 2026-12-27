#!/usr/bin/env python3
"""Production-layer metrics for one reference clip.

  analyze.py CLIP_DIR [--lang en|zh]

CLIP_DIR holds clip.mp4. Writes stems/ (demucs vocals / no_vocals), metrics.json, sheet_*.jpg.
Measures: hard cuts, how much of the time the picture moves, loudness of voice vs bed, ducking,
transient events in the non-voice stem (SFX candidates), music drops/changes, speech rate, pauses, pitch range."""
import argparse, json, re, subprocess, sys
from pathlib import Path
import numpy as np

ap = argparse.ArgumentParser(); ap.add_argument("dir"); ap.add_argument("--lang", default="en")
ap.add_argument("--skip-demucs", action="store_true")
a = ap.parse_args()
d = Path(a.dir).resolve(); clip = d / "clip.mp4"
M = {"name": d.name}


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


dur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(clip)]).stdout)
M["duration"] = dur

# ---------- video: hard cuts (scene score) ----------
for thr in (0.3,):
    err = run(["ffmpeg", "-hide_banner", "-i", str(clip), "-vf", f"select='gt(scene,{thr})',showinfo", "-an", "-f", "null", "-"]).stderr
    cuts = [float(x) for x in re.findall(r"pts_time:([0-9.]+)", err)]
    cuts = [c for i, c in enumerate(cuts) if i == 0 or c - cuts[i - 1] > 0.25]  # merge flicker
    M["cuts"] = cuts
    shots = np.diff([0] + cuts + [dur])
    M["cuts_per_min"] = round(len(cuts) / dur * 60, 1)
    M["shot_median_s"] = round(float(np.median(shots)), 2)
    M["shot_p90_s"] = round(float(np.percentile(shots, 90)), 2)

# ---------- video: motion (fraction of time the picture is changing) ----------
W, H, FPS = 96, 54, 10
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(clip), "-vf", f"fps={FPS},scale={W}:{H},format=gray",
                                                     "-f", "rawvideo", "-"], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
diff = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
M["static_frac"] = round(float((diff < 0.35).mean()), 3)  # practically frozen frames
M["motion_median"] = round(float(np.median(diff)), 2)
# longest stretch with no visible change
st = (diff < 0.35).astype(int); best = cur = 0
for v in st:
    cur = cur + 1 if v else 0; best = max(best, cur)
M["longest_static_s"] = round(best / FPS, 1)
# soft shot changes (dissolves): frame vs 0.5 s earlier, correlation drop
fz = fr - fr.mean(axis=(1, 2), keepdims=True); fz /= (np.sqrt((fz ** 2).mean(axis=(1, 2), keepdims=True)) + 1e-6)
K = 5
corr = (fz[K:] * fz[:-K]).mean(axis=(1, 2))
soft = []
for i in range(1, len(corr) - 1):
    t = (i + K) / FPS
    if corr[i] < 0.5 and corr[i] <= corr[i - 1] and corr[i] <= corr[i + 1] and (not soft or t - soft[-1] > 1.0):
        soft.append(t)
allc = sorted(set([round(c, 1) for c in M["cuts"]] + [round(s - 0.25, 1) for s in soft]))
merged = []
for c in allc:
    if not merged or c - merged[-1] > 1.0: merged.append(c)
M["shot_changes"] = merged
M["shot_changes_per_min"] = round(len(merged) / dur * 60, 1)
sh2 = np.diff([0] + merged + [dur])
M["shot2_median_s"] = round(float(np.median(sh2)), 2)
# "visual beats": bursts of change (element pops in, cut, zoom start) — runs of diff > 2.0, separated by >= 0.5 s
act = diff > 2.0; beats = []; last = -99
for i, v in enumerate(act):
    if v and not (i and act[i - 1]) and i / FPS - last >= 0.5:
        beats.append(i / FPS); last = i / FPS
M["visual_beats_per_min"] = round(len(beats) / dur * 60, 1)
gaps_b = np.diff([0] + beats + [dur])
M["visual_beat_gap_median_s"] = round(float(np.median(gaps_b)), 2)
M["visual_beat_gap_p90_s"] = round(float(np.percentile(gaps_b, 90)), 2)
# slow continuous motion (Ken Burns / map drift): frames with 0.35 <= diff < 2
M["slow_motion_frac"] = round(float(((diff >= 0.35) & (diff < 2.0)).mean()), 3)

# ---------- frame sheets ----------
for name, start, step, n in (("sheet_overview", 0, max(4, int(dur // 30)), 30), ("sheet_dense", 60, 1, 30)):
    if start + step * n > dur + step:
        start = max(0, dur - step * n)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-i", str(clip), "-vf",
                    f"fps=1/{step},scale=320:-2,drawtext=text='%{{pts\\:hms}}':x=4:y=4:fontsize=14:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=6x5",
                    "-frames:v", "1", str(d / f"{name}.jpg")])
    M[name] = {"start": start, "step": step}

# ---------- audio ----------
wav = d / "audio.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(clip), "-ac", "2", "-ar", "44100", str(wav)], check=True)
stems = d / "stems"
if not a.skip_demucs and not (stems / "htdemucs" / "audio" / "no_vocals.wav").exists():
    subprocess.run([sys.executable, "-m", "demucs", "--two-stems=vocals", "-n", "htdemucs", "-o", str(stems), str(wav)], check=True,
                   capture_output=True)
voc_p, bed_p = stems / "htdemucs" / "audio" / "vocals.wav", stems / "htdemucs" / "audio" / "no_vocals.wav"


def lufs(p):
    err = run(["ffmpeg", "-hide_banner", "-i", str(p), "-af", "ebur128=framelog=quiet", "-f", "null", "-"]).stderr
    I = float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", err)[-1]); LRA = float(re.findall(r"LRA:\s+([0-9.]+) LU", err)[-1])
    return I, LRA


M["mix_lufs"], M["mix_lra"] = lufs(wav)
M["voice_lufs"], _ = lufs(voc_p)
M["bed_lufs"], M["bed_lra"] = lufs(bed_p)
M["voice_minus_bed_lu"] = round(M["voice_lufs"] - M["bed_lufs"], 1)

import librosa
SR = 22050; HOP = 512
voc, _ = librosa.load(voc_p, sr=SR, mono=True)
bed, _ = librosa.load(bed_p, sr=SR, mono=True)
fps_a = SR / HOP


def db(x):
    r = librosa.feature.rms(y=x, frame_length=2048, hop_length=HOP)[0]
    return 20 * np.log10(r + 1e-6)


vdb, bdb = db(voc), db(bed)
n = min(len(vdb), len(bdb)); vdb, bdb = vdb[:n], bdb[:n]
vthr = np.percentile(vdb, 95) - 25
speaking = vdb > vthr
# smooth speaking mask: >0.4 s gaps count as pauses
from scipy.ndimage import binary_closing, binary_opening, median_filter
sp = binary_closing(speaking, np.ones(int(0.25 * fps_a)))
M["speech_frac"] = round(float(sp.mean()), 3)
# ducking: bed level while speaking vs in pauses >=0.6 s (exclude 0.15 s around edges)
from scipy.ndimage import label
lab, nl = label(~sp)
gaps = [(lab == i) for i in range(1, nl + 1)]
gap_mask = np.zeros(n, bool)
for g in gaps:
    idx = np.where(g)[0]
    if len(idx) / fps_a >= 0.6:
        e = int(0.15 * fps_a); gap_mask[idx[e:len(idx) - e]] = True
inner_sp = binary_opening(sp, np.ones(int(0.3 * fps_a)))
if gap_mask.sum() > 20:
    M["bed_db_speaking"] = round(float(np.median(bdb[inner_sp])), 1)
    M["bed_db_pauses"] = round(float(np.median(bdb[gap_mask])), 1)
    M["ducking_db"] = round(M["bed_db_pauses"] - M["bed_db_speaking"], 1)
M["voice_db_speaking"] = round(float(np.median(vdb[inner_sp])), 1)
M["voice_over_bed_db_speaking"] = round(M["voice_db_speaking"] - M.get("bed_db_speaking", np.nan), 1)

# pauses (speech gaps) distribution
pl = [len(np.where(lab == i)[0]) / fps_a for i in range(1, nl + 1)]
pl = [p for p in pl if p >= 0.25]
M["pauses_per_min"] = round(len([p for p in pl if p >= 0.5]) / dur * 60, 1)
M["pause_median_s"] = round(float(np.median(pl)), 2) if pl else None
M["pauses_ge_1s"] = len([p for p in pl if p >= 1.0])
M["pause_long_list"] = [round(p, 1) for p in pl if p >= 1.0][:30]

# bed: silences / drops (bed falls >=15 dB under its rolling median for >=0.4 s while not just fading out)
roll = median_filter(bdb, size=int(6 * fps_a))
drop = bdb < roll - 15
lab2, n2 = label(binary_closing(drop, np.ones(int(0.1 * fps_a))))
drops = []
for i in range(1, n2 + 1):
    idx = np.where(lab2 == i)[0]
    if len(idx) / fps_a >= 0.4:
        drops.append(round(idx[0] / fps_a, 1))
M["bed_drops"] = drops
# near-silent bed stretches (bed quieter than -50 dBFS RMS)
quiet = bdb < -50
M["bed_silent_frac"] = round(float(quiet.mean()), 3)

# ---------- transient events in the bed (SFX candidates) ----------
# onset envelope; event = onset peak that also lifts the bed's short RMS >= 6 dB above its 3 s median
oenv = librosa.onset.onset_strength(y=bed, sr=SR, hop_length=HOP)[:n]
r3 = median_filter(bdb, size=int(3 * fps_a))
peaks = librosa.util.peak_pick(oenv, pre_max=5, post_max=5, pre_avg=40, post_avg=40, delta=np.percentile(oenv, 90) * 0.8, wait=int(0.35 * fps_a))
S = np.abs(librosa.stft(bed, n_fft=2048, hop_length=HOP))[:, :n]
freqs = librosa.fft_frequencies(sr=SR, n_fft=2048)
cent = (freqs[:, None] * S).sum(0) / (S.sum(0) + 1e-9)
flat = librosa.feature.spectral_flatness(S=S)[0]
events = []
for p in peaks:
    lift = bdb[p:p + int(0.25 * fps_a)].max() - r3[p]
    if lift < 6: continue
    # rise before: riser/whoosh if level grows over the previous 0.6 s
    pre = bdb[max(0, p - int(0.6 * fps_a)):p]
    rise = float(bdb[p] - pre.min()) if len(pre) else 0
    lo = S[freqs < 200, p:p + 6].sum() / (S[:, p:p + 6].sum() + 1e-9)
    kind = "impact/low" if lo > 0.45 else ("bright/ding" if cent[p] > 3000 and flat[p] < 0.05 else ("noise/whoosh" if flat[p] > 0.08 else "mid/hit"))
    events.append({"t": round(p / fps_a, 2), "lift_db": round(float(lift), 1), "kind": kind, "cent": int(cent[p]), "rise_db": round(rise, 1)})
M["bed_events"] = events
M["bed_events_per_min"] = round(len(events) / dur * 60, 1)
kinds = {}
for e in events: kinds[e["kind"]] = kinds.get(e["kind"], 0) + 1
M["bed_event_kinds"] = kinds
# events near cuts (within 0.4 s): SFX tied to edits
near = sum(any(abs(e["t"] - c) < 0.4 for c in M["cuts"]) for e in events)
M["events_on_cuts_frac"] = round(near / len(events), 2) if events else None
M["cuts_with_event_frac"] = round(sum(any(abs(e["t"] - c) < 0.4 for e in events) for c in M["cuts"]) / len(M["cuts"]), 2) if M["cuts"] else None

# ---------- music changes: novelty on chroma+mfcc of the bed (big jumps = track/act change) ----------
ch = librosa.feature.chroma_stft(S=S ** 2, sr=SR, hop_length=HOP)
mf = librosa.feature.mfcc(S=librosa.power_to_db(librosa.feature.melspectrogram(S=S ** 2, sr=SR)), n_mfcc=13)
F = np.vstack([ch, mf / 50])
# 2 s blocks
B = int(2 * fps_a); nb = F.shape[1] // B
blk = np.stack([F[:, i * B:(i + 1) * B].mean(1) for i in range(nb)], 1)
blk = (blk - blk.mean(1, keepdims=True)) / (blk.std(1, keepdims=True) + 1e-9)
nov = np.array([np.linalg.norm(blk[:, max(0, i - 4):i].mean(1) - blk[:, i:i + 4].mean(1)) if 2 <= i <= nb - 2 else 0 for i in range(nb)])
thr = np.median(nov) + 2.0 * nov.std()
chg = [i * 2.0 for i in range(1, nb - 1) if nov[i] > thr and nov[i] >= nov[i - 1] and nov[i] >= nov[i + 1]]
M["music_change_candidates"] = chg

# ---------- voice: speech rate, pitch ----------
from faster_whisper import WhisperModel
model = WhisperModel("small", device="cpu", compute_type="int8")
y_w, _ = librosa.load(voc_p, sr=16000, mono=True)
segs, info = model.transcribe(y_w, language=a.lang, word_timestamps=True, vad_filter=True)
words = []; text = []
for s in segs:
    text.append(s.text)
    for w in (s.words or []):
        words.append((w.start, w.end, w.word))
txt = "".join(text)
(d / "transcript.txt").write_text(txt)
if words:
    talk = sum(e - s for s, e, _ in words)
    span = words[-1][1] - words[0][0]
    if a.lang == "zh":
        units = len(re.findall(r"[\u4e00-\u9fff]", txt)); M["units"] = "chars"
    else:
        units = len(words); M["units"] = "words"
    M["rate_overall"] = round(units / span, 2)  # incl. pauses
    M["rate_per_min"] = round(units / span * 60)
    gapsw = [words[i + 1][0] - words[i][1] for i in range(len(words) - 1)]
    M["word_gaps_ge_0.5"] = sum(g >= 0.5 for g in gapsw)
    M["first_word_s"] = round(words[0][0], 2)

y16, _ = librosa.load(voc_p, sr=16000, mono=True, offset=20, duration=60)
f0, vf, _ = librosa.pyin(y16, fmin=60, fmax=400, sr=16000, frame_length=1024)
f0 = f0[vf & ~np.isnan(f0)]
if len(f0) > 50:
    st = 12 * np.log2(f0 / np.median(f0))
    M["f0_median_hz"] = round(float(np.median(f0)))
    M["pitch_range_st_p10_p90"] = round(float(np.percentile(st, 90) - np.percentile(st, 10)), 1)
    M["pitch_sd_st"] = round(float(st.std()), 2)

(d / "metrics.json").write_text(json.dumps(M, ensure_ascii=False, indent=1, default=float))
short = {k: v for k, v in M.items() if not isinstance(v, (list, dict))}
print(json.dumps(short, ensure_ascii=False, default=float))
