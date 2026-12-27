# usage: cosy_gen.py ref|clone|instruct OUTDIR
import sys, time, os
sys.path.insert(0, os.path.expanduser('~/tools/cosyvoice/repo'))
sys.path.insert(0, os.path.expanduser('~/tools/cosyvoice/repo/third_party/Matcha-TTS'))
os.chdir(os.path.expanduser('~/tools/cosyvoice/repo'))
import torch, torchaudio
from cosyvoice.cli.cosyvoice import AutoModel
mode, out = sys.argv[1], sys.argv[2]
PASSAGE = open(os.path.expanduser('~/apps/history-maps/assets/voice_compare/passage.txt')).read().strip()
REF_TEXT = '在很久很久以前，这片土地上生活着许多古老的民族，他们的故事，一直流传到今天。'
def save(gen, path, sr):
    wavs = [j['tts_speech'] for j in gen]
    w = torch.cat(wavs, dim=1)
    torchaudio.save(path, w, sr)
    return w.shape[1] / sr
t0 = time.time()
if mode == 'ref':
    m = AutoModel(model_dir='pretrained_models/CosyVoice-300M-SFT')
    tl = time.time()
    d = save(m.inference_sft(REF_TEXT, '中文男', stream=False), f'{out}/ref_zhongwennan.wav', m.sample_rate)
    d2 = save(m.inference_sft(PASSAGE, '中文男', stream=False), f'{out}/sft300m_zhongwennan.wav', m.sample_rate)
    d += d2
else:
    m = AutoModel(model_dir='pretrained_models/Fun-CosyVoice3-0.5B')
    tl = time.time()
    ref = sys.argv[3] if len(sys.argv) > 3 else f'{out}/ref_zhongwennan.wav'
    tag = sys.argv[4] if len(sys.argv) > 4 else ''
    if mode == 'clone':
        d = save(m.inference_zero_shot(PASSAGE, 'You are a helpful assistant.<|endofprompt|>' + REF_TEXT, ref, stream=False), f'{out}/cosy3_clone.wav', m.sample_rate)
    else:
        import re
        parts = [x for x in re.split(r'(?<=。)', PASSAGE) if x.strip()]
        ws = []
        for ptxt in parts:
            ws += [j['tts_speech'] for j in m.inference_instruct2(ptxt, 'You are a helpful assistant. 请用低沉、沉稳、富有磁性的纪录片旁白语气，语速适中。<|endofprompt|>', ref, stream=False)]
            ws.append(torch.zeros(1, int(0.55 * m.sample_rate)))
        w = torch.cat(ws, dim=1); torchaudio.save(f'{out}/cosy3_instruct{tag}.wav', w, m.sample_rate); d = w.shape[1] / m.sample_rate
t1 = time.time()
print(f'RESULT mode={mode} load={tl-t0:.0f}s gen={t1-tl:.0f}s audio={d:.1f}s speed={d/((t1-tl)/60):.1f} s_audio/min')
