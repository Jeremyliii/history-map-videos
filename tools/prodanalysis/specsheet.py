#!/usr/bin/env python3
"""Spectrogram sheet of the non-voice stem (music + SFX) with voice activity and cuts marked.

  specsheet.py CLIP_DIR START DUR [OUT.png]

Rows of 30 s. Top of each row: bed (no_vocals) mel spectrogram; strip below: voice RMS (blue) and bed RMS (orange) in dB,
grey ticks = shot changes. Whooshes show as broadband diagonal smears, impacts as full-height vertical lines with a
low-end blob, dings as short bright high horizontal dashes, music as sustained horizontal harmonics."""
import json, sys
from pathlib import Path
import numpy as np
import librosa, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

d = Path(sys.argv[1]); start = float(sys.argv[2]); dur = float(sys.argv[3])
out = Path(sys.argv[4]) if len(sys.argv) > 4 else d / f"spec_{int(start)}.png"
st = d / "stems" / "htdemucs" / "audio"
SR = 22050; HOP = 256
bed, _ = librosa.load(st / "no_vocals.wav", sr=SR, mono=True, offset=start, duration=dur)
voc, _ = librosa.load(st / "vocals.wav", sr=SR, mono=True, offset=start, duration=dur)
M = json.loads((d / "metrics.json").read_text())
cuts = [c - start for c in M.get("shot_changes", M.get("cuts", [])) if start <= c < start + dur]
S = librosa.power_to_db(librosa.feature.melspectrogram(y=bed, sr=SR, hop_length=HOP, n_mels=96, fmax=11000), ref=1.0, top_db=None)
vr = 20 * np.log10(librosa.feature.rms(y=voc, hop_length=HOP)[0] + 1e-6)
br = 20 * np.log10(librosa.feature.rms(y=bed, hop_length=HOP)[0] + 1e-6)
fps = SR / HOP
rows = int(np.ceil(dur / 30))
fig, axes = plt.subplots(rows * 2, 1, figsize=(18, 3.2 * rows), gridspec_kw={"height_ratios": [3, 1] * rows})
for r in range(rows):
    a0, a1 = int(r * 30 * fps), int(min(dur, (r + 1) * 30) * fps)
    ax = axes[2 * r]; ax.imshow(S[:, a0:a1], origin="lower", aspect="auto", cmap="magma", vmin=-80, vmax=-10,
                                extent=[start + r * 30, start + r * 30 + (a1 - a0) / fps, 0, 96])
    ax.set_yticks([]); ax.set_title(f"{d.name}  bed (music+SFX) {start + r * 30:.0f}-{start + r * 30 + 30:.0f}s", fontsize=9, loc="left")
    for c in cuts:
        if r * 30 <= c < (r + 1) * 30: ax.axvline(start + c, color="cyan", lw=0.6, alpha=0.7)
    ax2 = axes[2 * r + 1]; t = start + np.arange(a0, a1) / fps
    ax2.plot(t, vr[a0:a1], lw=0.6, color="tab:blue"); ax2.plot(t, br[a0:a1], lw=0.6, color="tab:orange")
    ax2.set_ylim(-70, -5); ax2.set_xlim(t[0], start + r * 30 + 30); ax2.grid(alpha=0.3); ax2.tick_params(labelsize=7)
    ax2.set_xticks(np.arange(start + r * 30, start + r * 30 + 31, 2))
plt.tight_layout(); plt.savefig(out, dpi=80); print(out)
