# cut picked windows into 1080p30 silent clips.
# - 24/25 fps sources are motion-interpolated to 30 (frame duplication made pans judder)
# - watermarks/logos/subtitles are removed, never a reason to drop a clip:
#   pick['marks'] = [[x,y,w,h], ...] in fractions of the full source frame. Marks in an edge band are cropped away,
#   others are blurred out with delogo.
import json,subprocess,os,re,sys
from concurrent.futures import ThreadPoolExecutor
picks=json.load(open(sys.argv[1])); out=os.path.expanduser('~/apps/history-maps/episodes/ep01-bronze-collapse/clips')
only=set(sys.argv[2:])
def probe(src):
    r=subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height,r_frame_rate','-of','json',src],capture_output=True,text=True).stdout
    s=json.loads(r)['streams'][0]; a,b=(s['r_frame_rate'].split('/')+['1'])[:2]; return s['width'],s['height'],float(a)/float(b)
EDGE=0.16
def one(item):
    key,pk=item
    if only and key not in only: return
    src=f"src/{pk['vid']}.mp4"; dur=pk['dur']+1.8; dst=f"{out}/{key}.mp4"
    W,H,fps=probe(src)
    r=subprocess.run(['ffmpeg','-ss',str(pk['start']),'-i',src,'-t',str(min(dur,6)),'-vf','cropdetect=24:2:0','-f','null','-'],capture_output=True,text=True).stderr
    m=re.findall(r'crop=(\d+):(\d+):(\d+):(\d+)',r)
    cw,ch,cx,cy=map(int,m[-1]) if m else (W,H,0,0)
    # picture area after letterbox removal, trimmed 3% per side
    L,T,R,B=cx+0.03*cw,cy+0.03*ch,cx+0.97*cw,cy+0.97*ch
    delogo=[]
    for x,y,w,h in pk.get('marks',[]):
        X0,Y0,X1,Y1=x*W,y*H,(x+w)*W,(y+h)*H
        if X1<=L or X0>=R or Y1<=T or Y0>=B: continue          # already outside the picture
        opts=[]   # how much each edge would have to move to drop the mark
        if X1-cx<=EDGE*cw: opts.append(('L',X1+4-L))
        if cx+cw-X0<=EDGE*cw: opts.append(('R',R-(X0-4)))
        if Y1-cy<=EDGE*ch: opts.append(('T',Y1+4-T))
        if cy+ch-Y0<=EDGE*ch: opts.append(('B',B-(Y0-4)))
        if opts:
            side,_=min(opts,key=lambda o:o[1]/(cw if o[0] in 'LR' else ch))
            if side=='L': L=X1+4
            if side=='R': R=X0-4
            if side=='T': T=Y1+4
            if side=='B': B=Y0-4
        else:
            bx,by=max(1,int(X0)-4),max(1,int(Y0)-4); bw,bh=min(W-bx-2,int(X1-X0)+8),min(H-by-2,int(Y1-Y0)+8)
            delogo.append(f"delogo=x={bx}:y={by}:w={bw}:h={bh}")
    L,T,R,B=int(L)//2*2,int(T)//2*2,int(R)//2*2,int(B)//2*2
    vf=",".join(delogo+[f"crop={R-L}:{B-T}:{L}:{T}"])
    mi='' if abs(fps-30)<0.5 else ',minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=fdiff'
    vf+=mi+",scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,setsar=1,eq=gamma=1.15:saturation=1.05"
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(pk['start']),'-i',src,'-t',str(dur),'-an','-vf',vf,'-c:v','libx264','-crf','18','-preset','fast','-pix_fmt','yuv420p',dst])
    print(key,'ok' if os.path.exists(dst) else 'FAIL',vf[:120],flush=True)
with ThreadPoolExecutor(6) as ex: list(ex.map(one,picks.items()))
