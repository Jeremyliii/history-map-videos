#!/usr/bin/env python3
"""AudioSet tagging (CED-tiny) of the bed stem in 2 s windows, 1 s hop: which SFX classes occur and how often.

  tag.py CLIP_DIR [...]
Writes tags.json (per-window top labels) and adds a summary to metrics.json["tags"]."""
import json, sys
from pathlib import Path
import numpy as np, librosa, torch
from transformers import AutoModelForAudioClassification, AutoFeatureExtractor

MID = "mispeech/ced-tiny"
fe = AutoFeatureExtractor.from_pretrained(MID, trust_remote_code=True)
model = AutoModelForAudioClassification.from_pretrained(MID, trust_remote_code=True).eval()
labels = {int(k): v for k, v in model.config.id2label.items()}
torch.set_num_threads(8)

SFX_GROUPS = {
    "whoosh": ["Whoosh, swoosh, swish", "Wind", "Rustle", "Swoosh"],
    "impact/boom": ["Boom", "Explosion", "Thump, thud", "Bang", "Slam", "Artillery fire", "Burst, pop", "Cannon"],
    "drum hit": ["Bass drum", "Timpani", "Drum", "Snare drum", "Drum roll", "Cymbal", "Crash cymbal", "Gong"],
    "weapons/battle": ["Gunshot, gunfire", "Machine gun", "Fusillade", "Sword", "Clang", "Clatter"],
    "crowd/people": ["Crowd", "Cheering", "Hubbub, speech noise, speech babble", "Chatter", "Shout", "Battle cry", "Screaming", "Applause", "Laughter"],
    "fire": ["Fire", "Crackle"],
    "nature/ambience": ["Wind", "Rain", "Ocean", "Waves, surf", "Stream", "Bird", "Thunder", "Thunderstorm", "Insect"],
    "animals/horses": ["Horse", "Clip-clop", "Neigh, whinny", "Dog", "Animal"],
    "ui ding/bell": ["Ding", "Bell", "Chime", "Jingle bell", "Tick", "Click", "Beep, bleep", "Ding-dong", "Glockenspiel"],
    "mechanical/vehicles": ["Vehicle", "Engine", "Train", "Aircraft", "Ship", "Mechanisms", "Typing", "Camera", "Single-lens reflex camera"],
    "paper/writing": ["Writing", "Paper rustling", "Scratch", "Rub"],
    "cartoon/comedic": ["Boing", "Cartoon", "Zipper (clothing)", "Squeak", "Slide whistle", "Pop"],
}
name2id = {v: int(k) for k, v in labels.items()}

for arg in sys.argv[1:]:
    d = Path(arg)
    y, _ = librosa.load(d / "stems" / "htdemucs" / "audio" / "no_vocals.wav", sr=16000, mono=True)
    win, hop = 32000, 16000
    chunks = [y[i:i + win] for i in range(0, max(1, len(y) - win), hop)]
    P = []
    with torch.no_grad():
        for b in range(0, len(chunks), 32):
            batch = chunks[b:b + 32]
            inp = fe(batch, sampling_rate=16000, return_tensors="pt")
            out = model(**inp).logits
            P.append(torch.sigmoid(out).numpy() if out.min() < 0 else out.numpy())
    P = np.concatenate(P)
    n = len(P); mins = n / 60  # windows are 1 s apart
    music = P[:, name2id["Music"]]
    summ = {"music_frac": round(float((music > 0.3).mean()), 2), "silence_frac": round(float((P[:, name2id["Silence"]] > 0.3).mean()), 2)}
    LEAK = {"Silence", "Writing", "Rub", "Scissors", "Drip", "Patter", "Walk, footsteps", "Chewing, mastication", "Hiccup", "Sniff",
            "Breathing", "Whispering", "Static", "Noise", "Environmental noise", "Inside, small room", "Inside, large room or hall",
            "Outside, urban or manmade", "Outside, rural or natural", "Field recording", "Sound effect", "Echo", "Reverberation", "Hum", "Buzz", "Mains hum"}
    CROWD = {"Crowd", "Cheering", "Applause", "Shout", "Screaming", "Laughter", "Hubbub, speech noise, speech babble", "Battle cry", "Yell", "Children shouting"}
    sfx_ids = [i for i in range(527) if (283 <= i and labels[i] not in LEAK) or labels[i] in CROWD]
    S = P[:, sfx_ids]
    hit = S.max(1) > 0.2
    summ["sfx_seconds_per_min"] = round(float(hit.mean() * 60), 1)
    summ["sfx_onsets_per_min"] = round(float((np.sum(hit[1:] & ~hit[:-1]) + hit[0]) / mins), 1)
    from collections import Counter
    cnt = Counter(labels[sfx_ids[j]] for i in range(n) for j in np.where(S[i] > 0.2)[0])
    summ["sfx_top"] = cnt.most_common(12)
    grp = {}
    for g, names in SFX_GROUPS.items():
        ids = [name2id[x] for x in names if x in name2id]
        m = P[:, ids].max(1) > 0.15
        # count onsets (runs) per minute
        runs = int(np.sum(m[1:] & ~m[:-1]) + (1 if m[0] else 0))
        if runs: grp[g] = round(runs / mins, 1)
    summ["sfx_groups_per_min"] = grp
    top = []
    for i in range(n):
        idx = np.argsort(-P[i])[:5]
        top.append([i, [(labels[j], round(float(P[i, j]), 2)) for j in idx if P[i, j] > 0.1]])
    (d / "tags.json").write_text(json.dumps(top, ensure_ascii=False))
    M = json.loads((d / "metrics.json").read_text()); M["tags"] = summ; (d / "metrics.json").write_text(json.dumps(M, ensure_ascii=False, indent=1, default=float))
    print(d.name.ljust(22), summ)
