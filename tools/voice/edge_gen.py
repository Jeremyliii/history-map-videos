# usage: edge_gen.py OUT.wav VOICE RATE PITCH  -- per-sentence edge-tts, trimmed, joined with 0.55 s gaps
import re, subprocess, sys, os, tempfile, time
out, voice, rate, pitch = sys.argv[1:5]
s = open(os.path.expanduser('~/apps/history-maps/assets/voice_compare/passage.txt')).read().strip()
sents = [x for x in re.split(r'(?<=。)', s) if x.strip()]
E = os.environ.get('EDGE_TTS', 'edge-tts')
td = tempfile.mkdtemp()
subprocess.run(f'ffmpeg -v error -y -f lavfi -i anullsrc=r=48000:cl=mono -t 0.55 {td}/gap.wav', shell=True, check=True)
TRIM = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
with open(f'{td}/cc.txt', 'w') as c:
    for i, t in enumerate(sents):
        for k in range(5):
            r = subprocess.run([E, '--voice', voice, f'--rate={rate}', f'--pitch={pitch}', '--text', t, '--write-media', f'{td}/{i}.mp3'], capture_output=True)
            if r.returncode == 0: break
            time.sleep(2)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{td}/{i}.mp3', '-af', TRIM, '-ar', '48000', '-ac', '1', f'{td}/{i}.wav'], check=True)
        c.write(f"file '{td}/{i}.wav'\n" + (f"file '{td}/gap.wav'\n" if i < len(sents) - 1 else ''))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{td}/cc.txt', out], check=True)
