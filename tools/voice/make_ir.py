# small-room impulse response (0.35 s decay), CC0 self-made
import numpy as np, soundfile as sf, sys
sr=48000; n=int(0.45*sr); t=np.arange(n)/sr
rng=np.random.default_rng(1)
ir=rng.standard_normal(n)*np.exp(-t/0.07)            # RT60 ~0.35 s
ir=np.convolve(ir, np.ones(6)/6, mode='same')         # soften highs
ir[:int(0.012*sr)]=0                                  # 12 ms pre-delay
ir/=np.abs(ir).max()
sf.write(sys.argv[1], np.stack([ir],1).astype(np.float32), sr)
