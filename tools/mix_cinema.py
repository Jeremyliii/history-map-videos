#!/usr/bin/env python3
"""Documentary 4-layer mix: voice + music (per act, envelope from timings.json) + ambience beds + spot SFX.

  mix_cinema.py EPISODE_DIR [--duration SEC]

Reads EP/audio/voice.wav, EP/timings.json and EP/audio_plan.json (exported from the timeline: sfx, beds, music acts,
reveals). Levels follow research/production.md:
  * music: -18 dB under the voice while it speaks, swelling ~+12 dB into pauses >= 0.5 s and +15 dB in act breaths;
    before each reveal it decays ~25 dB over 4 s, then the next act comes in on the hit (河西走廊 trick);
  * beds -26..-36 dB, faded 0.5 s; SFX at their plan gains (peak-normalised files);
  * final -14 LUFS integrated, true-peak limiter at -1.5 dBTP.
Asset folders: assets/sfx, assets/music (licences in their LICENSES/CREDITS files). Writes EP/audio/final.wav and
EP/audio/mix_report.json (levels, SFX per minute, music credits used).
"""
import argparse, json, re, subprocess
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SFX, MUS = ROOT / "assets" / "sfx", ROOT / "assets" / "music"
SR = 48000


def load(path, start=0.0, dur=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{start:.3f}", "-i", str(path)]
    if dur: cmd += ["-t", f"{dur:.3f}"]
    cmd += ["-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def lufs(path):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128=framelog=quiet", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", err)[-1])


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def db(g):
    return 10 ** (g / 20)


def smooth(env, attack, release):
    """one-pole smoothing of a gain curve (dB), separate rise/fall times, at 100 Hz control rate"""
    out = np.empty_like(env); y = env[0]
    a_up, a_dn = np.exp(-1 / (attack * 100)), np.exp(-1 / (release * 100))
    for i, v in enumerate(env):
        k = a_up if v > y else a_dn
        y = k * y + (1 - k) * v; out[i] = y
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("episode"); ap.add_argument("--duration", type=float)
    a = ap.parse_args()
    ep = Path(a.episode)
    plan = json.loads((ep / "audio_plan.json").read_text())
    tim = json.loads((ep / "timings.json").read_text())
    lead = plan.get("lead", 0.6)
    T = a.duration or plan["end"]
    N = int(T * SR)
    mix = np.zeros((N, 2), np.float32)

    # ---- voice: normalise speech to -20 dBFS rms (reference level for everything else) ----
    v = load(ep / "audio" / "voice.wav")
    speech = np.concatenate([v[int(l["start"] * SR):int(l["end"] * SR)] for l in tim["lines"]])
    v *= db(-20 - rms_db(speech))
    off = int(lead * SR); n = min(len(v), N - off)
    voice = np.zeros((N, 2), np.float32); voice[off:off + n] = v[:n]

    # ---- music envelope (dB, 100 Hz) ----
    C = int(T * 100) + 1
    vj = ep / "voice.json"; UNDER = float(json.loads(vj.read_text()).get("music_under", -18)) if vj.exists() else -18.0
    env = np.full(C, UNDER)                                   # under the voice (voice.json "music_under")
    lines = [(l["start"] + lead, l["end"] + lead) for l in tim["lines"]]
    talking = np.zeros(C, bool)
    for s, e in lines: talking[int(s * 100):int(e * 100)] = True
    i = 0
    while i < C:                                              # pauses: swell
        if not talking[i]:
            j = i
            while j < C and not talking[j]: j += 1
            gap = (j - i) / 100
            sw = plan.get("swell", [12, 15])                     # documentary cut uses a gentler swell
            if gap >= 0.5: env[i:j] = UNDER + (sw[1] if gap >= 1.8 else sw[0])
            i = j
        else: i += 1
    env[:int(lines[0][0] * 100)] = -6                         # before the first word
    env[int(lines[-1][1] * 100):] = -4                        # after the last word
    env = smooth(env, attack=0.35, release=0.18)              # rise slowly into pauses, duck fast under the voice
    for r in plan.get("reveals", []):                         # silence before the reveal: ~4 s decay of ~25 dB, hit on the cut
        a0, a1 = int((r - 4.0) * 100), int(r * 100)
        if a0 > 0:
            ramp = np.linspace(0, -25, a1 - a0)
            env[a0:a1] = np.minimum(env[a0:a1], env[a0:a1] + ramp)
    gain = (10 ** (np.interp(np.arange(N) / SR, np.arange(C) / 100, env) / 20)).astype(np.float32)

    # ---- music acts: each segment loudness-matched to -20 dBFS rms, 1.2 s crossfades (hard on reveals) ----
    acts = plan.get("music", [])
    music = np.zeros((N, 2), np.float32)
    used = []
    for k, m in enumerate(acts):
        t0 = m["t0"]; t1 = acts[k + 1]["t0"] if k + 1 < len(acts) else T
        hard = any(abs(t0 - r) < 0.2 for r in plan.get("reveals", []))
        xf = 0.05 if hard else 1.2
        dur = t1 - t0 + (1.2 if k + 1 < len(acts) else 0)
        if not m["file"]: continue                            # an act without a file = no music (silence until the next act)
        seg = load(MUS / m["file"], m.get("offset", 0), dur)
        if not len(seg): continue
        seg *= db(-20 - rms_db(seg) + m.get("gain", 0))
        fi = int(xf * SR); fo = int(1.2 * SR)
        seg[:fi] *= np.linspace(0, 1, fi)[:, None]
        if k + 1 < len(acts) and len(seg) > fo: seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
        s0 = int(t0 * SR); n = min(len(seg), N - s0)
        music[s0:s0 + n] += seg[:n]
        used.append(m["file"])
    music *= gain[:, None]
    if len(music): music[-int(2.5 * SR):] *= np.linspace(1, 0, int(2.5 * SR))[:, None]

    # ---- beds (looped, 0.5 s fades) ----
    beds = np.zeros((N, 2), np.float32)
    for bd in plan.get("beds", []):
        t0, t1 = max(0, bd["t0"]), min(T, bd["t1"])
        if t1 - t0 < 0.3: continue
        src = load(SFX / bd["file"])
        if not len(src): continue
        src *= db(-20 + bd["gain"] - rms_db(src) + 0)          # gain relative to the voice level
        n = int((t1 - t0) * SR); reps = int(np.ceil(n / len(src)))
        seg = np.tile(src, (reps, 1))[:n]
        f = min(int(0.5 * SR), n // 2)
        seg[:f] *= np.linspace(0, 1, f)[:, None]; seg[-f:] *= np.linspace(1, 0, f)[:, None]
        s0 = int(t0 * SR); beds[s0:s0 + n] += seg[:N - s0]

    # ---- spot SFX: peak-normalised, gain in dB below full scale (voice peaks sit near -6 dBFS) ----
    fx = np.zeros((N, 2), np.float32)
    cache = {}
    for e in plan.get("sfx", []):
        t = e["t"]
        if t < 0 or t >= T: continue
        if e["file"] not in cache:
            x = load(SFX / e["file"])
            cache[e["file"]] = x / (np.abs(x).max() + 1e-9)
        x = cache[e["file"]][: int(8 * SR)] * db(e["gain"])
        s0 = int(t * SR); n = min(len(x), N - s0)
        f = min(int(0.3 * SR), n)
        x = x[:n].copy(); x[-f:] *= np.linspace(1, 0, f)[:, None]
        fx[s0:s0 + n] += x

    out = voice + music + beds + fx
    pre = ep / "audio" / "premix_cinema.wav"
    import soundfile as sf
    sf.write(pre, out, SR, subtype="FLOAT")
    final = ep / "audio" / "final.wav"
    g = -14.0 - lufs(pre)
    for _ in range(4):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(pre), "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=false",
                        "-ar", str(SR), str(final)], check=True)
        g += -14.0 - lufs(final)
    # report
    def seg_rms(x, mask):
        return round(float(rms_db(x[mask])), 1) if mask.any() else None
    tmask = np.repeat(talking, SR // 100)[:N]
    if len(tmask) < N: tmask = np.pad(tmask, (0, N - len(tmask)))
    rep = dict(final_lufs=round(lufs(final), 1), duration=round(T, 1),
               voice_rms_speaking=seg_rms(voice, tmask), music_rms_speaking=seg_rms(music, tmask), music_rms_pauses=seg_rms(music, ~tmask),
               beds_rms=seg_rms(beds, np.abs(beds).sum(1) > 0), sfx_count=len(plan.get("sfx", [])),
               sfx_per_min=round(len(plan.get("sfx", [])) / T * 60, 1), music_used=sorted(set(used)))
    (ep / "audio" / "mix_report.json").write_text(json.dumps(rep, indent=1))
    print(json.dumps(rep, indent=1))


if __name__ == "__main__":
    main()
