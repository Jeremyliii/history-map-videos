# top-3 candidate windows (different videos) per group, with a labelled contact sheet per episode for Gemini to choose from
import json,glob,os,numpy as np,torch,subprocess
from PIL import Image,ImageDraw,ImageFont
from transformers import CLIPModel, CLIPProcessor
HM=os.environ.get('HISTORY_MAPS', os.path.expanduser('~/apps/history-maps'))
exec(open('match.py').read().split("V={}")[0].split("P=json.load")[0])   # model + txt() + NEG
P={f"{r['ep']}_{r['lines']}":[r['desc']] for r in json.load(open('film_spec.json'))}
EP={'p1':'ep01-p1','p2':'ep01-p2'}
def dur_of(key):
    ep,ls=key.split('_'); a,b=(ls.split('-')+[ls])[:2]
    L=json.load(open(f'{HM}/episodes/{EP[ep]}/timings.json'))['lines']; ids=[l['id'] for l in L]
    i,j=ids.index(a),ids.index(b); end=L[j+1]['start'] if j+1<len(L) else L[j]['end']+0.5
    return end-L[i]['start']+1.2
V={}
BLOCK=set(json.load(open('blocked.json')))
FILM={g['id'] for v in json.load(open('film_dl.json')).values() for g in v if g.get('ok')}
for f in glob.glob('emb/*.npz'):
    if os.path.basename(f)[:-4] in BLOCK or os.path.basename(f)[:-4] not in FILM: continue
    z=np.load(f); V[os.path.basename(f)[:-4]]=(z['e'],z['b'],z['t'])
negs={k:(e@NEG.T).max(1) for k,(e,b,t) in V.items()}
out={}
for key in P:
    D=dur_of(key); k=max(2,int(round(D/2))); pos=txt(P[key]); per=[]
    for vid,(e,b,t) in V.items():
        s=(e@pos.T).max(1)-0.5*negs[vid]-np.where(b<25,0.05,0); best=None
        for i in range(3,len(s)-k-4):
            sc=float(s[i:i+k].mean())
            if best is None or sc>best[0]: best=(sc,vid,float(t[i]-1.0),D)
        if best: per.append(best)
    per.sort(reverse=True); out[key]=[{'vid':v,'start':round(st,2),'dur':round(d,2),'score':round(sc,4)} for sc,v,st,d in per[:4]]
json.dump(out,open('cands_film.json','w'),indent=1)
font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',20)
L={ep:{l['id']:l['text'] for l in json.load(open(f'{HM}/episodes/{d}/timings.json'))['lines']} for ep,d in EP.items()}
for ep in EP:
    keys=[k for k in out if k.startswith(ep)]; W,H=4*240+20,len(keys)*3*(135+4)+len(keys)*70
    sheets=[]; 
    for part in [keys[i:i+8] for i in range(0,len(keys),8)]:
        img=Image.new('RGB',(4*240+40,sum(70+4*139 for _ in part)),'white'); d=ImageDraw.Draw(img); y=0
        for key in part:
            ls=key.split('_')[1]; a,b=(ls.split('-')+[ls])[:2]; ids=[x for x in L[ep] if a<=x<=b]
            d.text((5,y+2),f"{key}: "+"".join(L[ep][x] for x in ids)[:60],fill='black',font=font); d.text((5,y+36),"".join(L[ep][x] for x in ids)[60:120],fill='black',font=font); y+=70
            for ci,c in enumerate(out[key]):
                d.text((5,y+50),'ABCD'[ci],fill='red',font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',40))
                for q in range(4):
                    os.makedirs("/tmp/history-maps",exist_ok=True); f="/tmp/history-maps/c.jpg"
                    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(c['start']+c['dur']*(0.1+0.27*q)),'-i',f"src/{c['vid']}.mp4",'-frames:v','1','-vf','scale=232:130:force_original_aspect_ratio=decrease,pad=232:130:(ow-iw)/2:(oh-ih)/2',f])
                    try: img.paste(Image.open(f),(40+q*240,y))
                    except Exception: pass
                y+=139
        sheets.append(img)
    for i,s in enumerate(sheets): s.save(f'lf_{ep}_{i+1}.jpg',quality=85); print(f'cand_{ep}_{i+1}.jpg',s.size)
