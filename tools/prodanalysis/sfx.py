#!/usr/bin/env python3
"""SFX / sting candidates in the bed stem, robust to demucs sibilant leakage.

  sfx.py CLIP_DIR [CLIP_DIR ...]

Works on the 60-4000 Hz band of no_vocals (voice leakage from demucs is mostly >4 kHz sibilance).
Event = band level jumps >= LIFT dB above its own median of the previous 1.5 s, within 120 ms (sharp attack),
events >= 0.5 s apart. Risers = band level climbing >= 12 dB over 0.7-3 s and ending in a peak.
Our own episode (no SFX, steady BGM) is the negative control for the thresholds."""
import json, sys
from pathlib import Path
import numpy as np, librosa
from scipy.ndimage import median_filter

SR, HOP = 22050, 256
fps = SR / HOP
for arg in sys.argv[1:]:
    d = Path(arg); st = d / "stems" / "htdemucs" / "audio"
    bed, _ = librosa.load(st / "no_vocals.wav", sr=SR, mono=True)
    voc, _ = librosa.load(st / "vocals.wav", sr=SR, mono=True)
    S = np.abs(librosa.stft(bed, n_fft=2048, hop_length=HOP)) ** 2
    f = librosa.fft_frequencies(sr=SR, n_fft=2048)
    band = 10 * np.log10(S[(f > 60) & (f < 4000)].sum(0) + 1e-10)
    low = 10 * np.log10(S[(f > 30) & (f < 150)].sum(0) + 1e-10)
    hi = 10 * np.log10(S[(f > 4000)].sum(0) + 1e-10)
    vr = 20 * np.log10(librosa.feature.rms(y=voc, hop_length=HOP)[0] + 1e-6)
    n = min(len(band), len(vr)); band, low, hi, vr = band[:n], low[:n], hi[:n], vr[:n]
    dur = n / fps
    W = int(1.5 * fps); A = int(0.12 * fps)
    out = {}
    for LIFT in (8, 10, 12):
        ev = []; last = -9
        for i in range(W, n - A):
            base = np.median(band[i - W:i])
            if band[i:i + A].max() - base >= LIFT and band[i] - base < LIFT / 2 and (i / fps - last) >= 0.5:
                j = i + int(np.argmax(band[i:i + A]))
                lowlift = low[j] - np.median(low[i - W:i]); hilift = hi[j] - np.median(hi[i - W:i])
                kind = "boom" if lowlift >= LIFT else ("hit/sting" if hilift < LIFT else "crash/whoosh")
                ev.append((round(j / fps, 2), kind)); last = i / fps
        out[LIFT] = ev
    # risers: 0.7-3 s monotone-ish climbs of >= 12 dB in the band (smoothed)
    sm = np.convolve(band, np.ones(int(0.2 * fps)) / int(0.2 * fps), mode="same")
    ris = []; i = 0
    while i < n - int(3 * fps):
        for L in (int(0.7 * fps), int(1.5 * fps), int(3 * fps)):
            seg = sm[i:i + L]
            if seg[-1] - seg[0] >= 12 and np.all(np.diff(seg[::max(1, L // 6)]) > -1.5):
                ris.append(round((i + L) / fps, 1)); i += L; break
        else:
            i += int(0.1 * fps); continue
    speech = vr > np.percentile(vr, 95) - 25
    ev10 = out[10]
    in_pause = sum(1 for t, _ in ev10 if not speech[min(n - 1, int(t * fps))])
    kinds = {}
    for _, k in ev10: kinds[k] = kinds.get(k, 0) + 1
    R = {"events_per_min@8": round(len(out[8]) / dur * 60, 1), "events_per_min@10": round(len(ev10) / dur * 60, 1),
         "events_per_min@12": round(len(out[12]) / dur * 60, 1), "kinds@10": kinds, "in_pauses@10": in_pause,
         "risers_per_min": round(len(ris) / dur * 60, 1), "events@10": ev10, "risers": ris}
    M = json.loads((d / "metrics.json").read_text()); M["sfx"] = R; (d / "metrics.json").write_text(json.dumps(M, ensure_ascii=False, indent=1, default=float))
    print(d.name.ljust(22), {k: v for k, v in R.items() if not isinstance(v, list)})
