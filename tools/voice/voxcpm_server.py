# Keeps VoxCPM2 loaded and voices one line per request (tts.py engine "command" calls voxcpm_say.sh).
#   voxcpm_server.py REF.wav [port]   -- REF: a VoxCPM2-designed (synthetic) voice sample, reused so every line has the same voice
import sys, os, json, time, threading
from http.server import BaseHTTPRequestHandler, HTTPServer
import numpy as np, soundfile as sf, torch
torch.set_num_threads(8)
from voxcpm import VoxCPM
REF, PORT = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 8771
STYLE = os.environ.get('VOX_STYLE', '(沉稳低沉的纪录片旁白，语气平静克制)')
m = VoxCPM.from_pretrained(os.path.expanduser('~/tools/voxcpm-models/VoxCPM2'), load_denoiser=False, optimize=False, device='cpu')
SR = m.tts_model.sample_rate
print('ready', flush=True)

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        global LAST; LAST = time.time()
        req = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        t = time.time(); torch.manual_seed(req.get('seed', 3))
        w = np.asarray(m.generate(text=req.get('style', STYLE) + req['text'], reference_wav_path=REF, cfg_value=2.0,
                                  inference_timesteps=10, normalize=True), dtype=np.float32)
        sf.write(req['out'], w, SR)
        print(f"{len(w)/SR:.1f}s audio in {time.time()-t:.0f}s: {req['text'][:20]}", flush=True)
        LAST = time.time()
        self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
    def log_message(self, *a): pass

# The model holds 6-9 GB: quit after 15 idle minutes (free memory when unused). Start it again before voicing.
LAST = time.time()
def _idle():
    while True:
        time.sleep(30)
        if time.time() - LAST > float(os.environ.get('VOX_IDLE_S', 900)):
            print('idle, exiting', flush=True); os._exit(0)
threading.Thread(target=_idle, daemon=True).start()
HTTPServer(('127.0.0.1', PORT), H).serve_forever()
