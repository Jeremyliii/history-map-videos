# pick, for every line group, the film window that best matches its picture prompts (CLIP), no segment used twice
import json,glob,os,numpy as np,torch,subprocess
from transformers import CLIPModel, CLIPProcessor
HM=os.environ.get('HISTORY_MAPS', os.path.expanduser('~/apps/history-maps'))
M='openai/clip-vit-base-patch16'; m=CLIPModel.from_pretrained(M).eval(); p=CLIPProcessor.from_pretrained(M)
def txt(ts):
    with torch.no_grad():
        e=m.get_text_features(**p(text=ts,return_tensors='pt',padding=True)); e=getattr(e,'pooler_output',e)
    return (e/e.norm(dim=-1,keepdim=True)).numpy()
NEG=txt(["text and subtitles on screen","a person being interviewed in a modern room","a modern city with cars","a cartoon animation","a video game screenshot","a map","a black screen","a youtube channel logo end screen","a museum display case","a lecture slide","modern buildings and streets","a modern boat or ship with engines","soldiers with guns and modern uniforms","people wearing modern clothes","a modern office or room","a car or truck","a photo of an archaeologist","a computer graphic diagram"])
P=json.load(open('prompts_en.json')); man=json.load(open('manifest.json'))
EP={'p1':'ep01-p1','p2':'ep01-p2'}
def dur_of(key):
    ep,ls=key.split('_'); a,b=(ls.split('-')+[ls])[:2]
    L=json.load(open(f'{HM}/episodes/{EP[ep]}/timings.json'))['lines']; ids=[l['id'] for l in L]
    i,j=ids.index(a),ids.index(b); end=L[j+1]['start'] if j+1<len(L) else L[j]['end']+0.5
    return end-L[i]['start']+1.2
V={}
for f in glob.glob('emb/*.npz'):
    z=np.load(f); V[os.path.basename(f)[:-4]]=(z['e'],z['b'],z['t'])
negs={k:(e@NEG.T).max(1) for k,(e,b,t) in V.items()}
used={}; picks={}; uses={}
keys=[k for k in P if k in man]
for key in keys:
    D=dur_of(key); k=max(2,int(round(D/2))); pos=txt(P[key])
    own={v['id'] for v in man[key]['vids'] if v.get('ok')}
    best=None
    for vid,(e,b,t) in V.items():
        s=(e@pos.T).max(1)-0.5*negs[vid]-np.where(b<25,0.05,0)
        n=len(s)
        for i in range(3,n-k-4):
            if any(not(t[i]+D<u0 or t[i]>u1) for (u0,u1) in used.get(vid,[])): continue
            sc=s[i:i+k].mean()+(0.01 if vid in own else 0)-0.015*uses.get(vid,0)
            if best is None or sc>best[0]: best=(sc,vid,float(t[i]-1.0),D)
    if best:
        sc,vid,t0,D=best; used.setdefault(vid,[]).append((t0,t0+D)); uses[vid]=uses.get(vid,0)+1
        picks[key]={'vid':vid,'start':round(t0,2),'dur':round(D,2),'score':round(float(sc),4)}
        print(key,picks[key],flush=True)
json.dump(picks,open('picks.json','w'),indent=1)
# review sheet: 4 frames per pick
os.makedirs('review',exist_ok=True); rows=[]
for key,pk in picks.items():
    fr=[]
    for q in (0.15,0.4,0.65,0.9):
        o=f"review/{key}_{int(q*100)}.jpg"; subprocess.run(['ffmpeg','-v','error','-y','-ss',str(pk['start']+pk['dur']*q),'-i',f"src/{pk['vid']}.mp4",'-frames:v','1','-vf','scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2',o]); fr.append(o)
    rows.append((key,fr))
json.dump(rows,open('review/rows.json','w'))
