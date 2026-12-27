# usage: voxcpm_sent.py REF.wav OUT.wav  -- reuse a VoxCPM2-designed (synthetic) voice as reference, per sentence, 0.55 s gaps, slower style
import sys, os, re, time
import numpy as np, soundfile as sf, torch
torch.set_num_threads(8)
from voxcpm import VoxCPM
ref, out = sys.argv[1], sys.argv[2]
PASSAGE = open(os.path.expanduser('~/apps/history-maps/assets/voice_compare/passage.txt')).read().strip()
m = VoxCPM.from_pretrained(os.path.expanduser('~/tools/voxcpm-models/VoxCPM2'), load_denoiser=False, optimize=False, device='cpu')
sr = m.tts_model.sample_rate; t = time.time(); pieces = []
sents = [x for x in re.split(r'(?<=。)', PASSAGE) if x.strip()]
for i, s in enumerate(sents):
    torch.manual_seed(3)
    pieces.append(np.asarray(m.generate(text='(语速缓慢，沉稳低沉的纪录片旁白)' + s, reference_wav_path=ref, cfg_value=2.0, inference_timesteps=10, normalize=True), dtype=np.float32))
    if i < len(sents) - 1: pieces.append(np.zeros(int(0.55 * sr), dtype=np.float32))
w = np.concatenate(pieces); sf.write(out, w, sr)
g = time.time() - t; print(f'RESULT {os.path.basename(out)} gen={g:.0f}s audio={len(w)/sr:.1f}s speed={len(w)/sr/(g/60):.1f} s_audio/min')
