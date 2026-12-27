# usage: pace_post.py IN.wav OUT_BASENAME [--nopace]
# writes OUT_BASENAME_raw.wav (paced to ~4.2 syllables/s) and OUT_BASENAME_post.wav (documentary chain)
import subprocess, sys, re, os
inp, base = sys.argv[1], sys.argv[2]; nopace = '--nopace' in sys.argv
SYL = 94; TARGET = 4.2
IR = os.path.expanduser('~/apps/history-maps/tools/voice/room_ir.wav')
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
def speech_time(f):
    e = subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=n=-40dB:d=0.25','-f','null','-'],capture_output=True,text=True).stderr
    sil = sum(float(x) for x in re.findall(r'silence_duration: ([\d.]+)', e))
    return dur(f) - sil
TRIM = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
tmp = base + '_trim.wav'
subprocess.run(['ffmpeg','-v','error','-y','-i',inp,'-af',TRIM,'-ar','48000','-ac','1',tmp],check=True)
st = speech_time(tmp); rate = SYL / st
tempo = 1.0 if nopace else min(1.25, max(0.8, TARGET / rate))
paced = f'rubberband=tempo={tempo:.4f}:formant=preserved:pitchq=quality,' if abs(tempo - 1) > 0.03 else ''
raw = base + '_raw.wav'
subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-af',(paced or 'anull'),'-ar','48000',raw],check=True)
post_chain = (f'[0:a]rubberband=pitch={2**(-1.5/12):.4f}:formant=preserved:pitchq=quality,'
    'highpass=f=70,lowshelf=f=120:g=4,equalizer=f=320:t=q:w=1.2:g=-2,equalizer=f=4000:t=q:w=1.5:g=1.5,'
    'deesser=i=0.5:m=0.5:f=0.5,acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=2,asplit[d][w];'
    '[w][1:a]afir=dry=0:wet=1[r];[d][r]amix=inputs=2:weights=1 0.10:normalize=0[o]')
post = base + '_post.wav'
subprocess.run(['ffmpeg','-v','error','-y','-i',raw,'-i',IR,'-filter_complex',post_chain,'-map','[o]','-ar','48000',post],check=True)
os.remove(tmp)
print(f'{os.path.basename(base)}: rate_before={rate:.2f} syl/s tempo={tempo:.3f} raw={dur(raw):.1f}s rate_after={SYL/speech_time(raw):.2f}')
