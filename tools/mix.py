#!/usr/bin/env python3
"""Mix voice + looped background music and normalise to -14 LUFS (gain + true-peak limiter).

  mix.py EPISODE_DIR --bgm FILE [--lead 0.6] [--duration SEC] [--under 17]

The music sits `--under` LU below the voice (typical: ~17-19 dB under the voice) and is ducked a
little more while the voice speaks (sidechain compressor). Writes audio/final.wav."""
import argparse, json, re, subprocess
from pathlib import Path


def lufs(path, extra=()):
    err = subprocess.run(["ffmpeg", "-hide_banner", *extra, "-i", str(path), "-af", "ebur128=framelog=quiet", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", err)[-1])


ap = argparse.ArgumentParser(); ap.add_argument("episode"); ap.add_argument("--bgm", required=True)
ap.add_argument("--lead", type=float, default=0.6); ap.add_argument("--duration", type=float); ap.add_argument("--under", type=float, default=17)
a = ap.parse_args()
ep = Path(a.episode)
voice = ep / "audio" / "voice.wav"
dur = a.duration or json.loads((ep / "timings.json").read_text())["duration"] + a.lead + 1.6
lv, lb = lufs(voice), lufs(a.bgm)
gain = (lv - a.under) - lb
fc = (f"[0:a]adelay={int(a.lead * 1000)}:all=1,apad,atrim=0:{dur:.3f},asplit=2[v][sc];"
      f"[1:a]atrim=0:{dur:.3f},volume={gain:.2f}dB,afade=t=in:d=1.5,afade=t=out:st={dur - 3.5:.3f}:d=3.5[m];"
      f"[m][sc]sidechaincompress=threshold=0.02:ratio=3:attack=30:release=500:makeup=1[md];"
      f"[v][md]amix=inputs=2:normalize=0:duration=first[mix]")
pre = ep / "audio" / "premix.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(voice), "-stream_loop", "-1", "-i", a.bgm, "-filter_complex", fc, "-map", "[mix]",
                "-ar", "48000", "-ac", "2", str(pre)], check=True)
# gain to -14 LUFS, then a true-peak limiter at -1.5 dBTP (loudnorm's linear mode can't reach -14 with the voice's peaks);
# one correction pass because the limiter takes off a little loudness
out = ep / "audio" / "final.wav"
g = -14.0 - lufs(pre)
for _ in range(4):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(pre), "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=false",
                    "-ar", "48000", str(out)], check=True)
    g += -14.0 - lufs(out)
print(f"voice {lv:.1f} LUFS, bgm {lb:.1f} LUFS -> gain {gain:.1f} dB; final {lufs(out):.1f} LUFS, {dur:.1f}s -> {out}")
