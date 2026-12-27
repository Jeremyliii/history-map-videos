# usage: voxcpm_gen.py OUTDIR   -- VoxCPM2 voice design (no reference audio, fully synthetic voice)
import sys, os, time
import numpy as np, soundfile as sf, torch
torch.set_num_threads(8)
from voxcpm import VoxCPM
out = sys.argv[1]
PASSAGE = open(os.path.expanduser('~/apps/history-maps/assets/voice_compare/passage.txt')).read().strip()
t0 = time.time()
m = VoxCPM.from_pretrained(os.path.expanduser('~/tools/voxcpm-models/VoxCPM2'), load_denoiser=False, optimize=False, device='cpu')
sr = m.tts_model.sample_rate
print(f'loaded in {time.time()-t0:.0f}s sr={sr}', flush=True)
jobs = [
  ('voxcpm2_design_a', '(中年男性，低沉浑厚，富有磁性，纪录片旁白，沉稳，语速适中，句末停顿)', 7),
  ('voxcpm2_design_b', '(电影预告片解说男声，嗓音深沉有力，语气庄重，带一点悬念感，语速偏慢)', 11),
]
if len(sys.argv) > 2: jobs = jobs[:int(sys.argv[2])]
for name, style, seed in jobs:
    t = time.time()
    torch.manual_seed(seed); np.random.seed(seed)
    w = m.generate(text=style + PASSAGE, cfg_value=2.0, inference_timesteps=10, normalize=True)
    sf.write(f'{out}/{name}.wav', np.asarray(w, dtype=np.float32), sr)
    g = time.time() - t; d = len(w) / sr
    print(f'RESULT {name} gen={g:.0f}s audio={d:.1f}s speed={d/(g/60):.1f} s_audio/min', flush=True)
