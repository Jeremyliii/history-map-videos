# chosen candidates -> picks.json; a window that overlaps one already used in the same video moves to that video's next best window
import json,sys,numpy as np,glob,os
exec(open('match.py').read().split("V={}")[0].split("P=json.load")[0])
P={f"{r['ep']}_{r['lines']}":[r['desc']] for r in json.load(open('film_spec.json'))+json.load(open('lines_spec.json'))}; C=json.load(open('cands_film.json')); choice=json.load(open(sys.argv[1]))
V={}
BLOCK=set(json.load(open('blocked.json')))
for f in glob.glob('emb/*.npz'):
    if os.path.basename(f)[:-4] in BLOCK: continue
    z=np.load(f); V[os.path.basename(f)[:-4]]=(z['e'],z['b'],z['t'])
OLDP=json.load(open('picks.v3-lines.json')); picks={k:v for k,v in OLDP.items() if choice.get(k)=='OLD' or k not in choice}
used={}
for k,pp in picks.items(): used.setdefault(pp['vid'],[]).append((pp['start'],pp['start']+pp['dur']))
for key,sel in choice.items():
    if sel=='OLD': continue
    OLD=json.load(open('cands.json'))
    if isinstance(sel,str): c=C[key]['ABCD'.index(sel)]
    elif isinstance(sel,dict): c={'vid':sel['vid'],'start':sel['start'],'dur':C[key][0]['dur']}
    else:
        pool=OLD if sel[0].startswith('G:') else C; src=pool[sel[0][2:] if sel[0].startswith('G:') else sel[0]]['ABCD'.index(sel[1])]
        c=dict(src); c['dur']=C[key][0]['dur']
    vid,D=c['vid'],c['dur']
    if vid not in V:
        z=np.load(f'emb/{vid}.npz'); V[vid]=(z['e'],z['b'],z['t'])
    e,b,t=V[vid]
    def free(s0): return all(s0+D<u0 or s0>u1 for u0,u1 in used.get(vid,[]))
    if not free(c['start']):
        s=(e@txt(P[key]).T).max(1); k=max(2,int(round(D/2))); best=None
        for i in range(3,len(s)-k-4):
            if free(t[i]-1.0) and (best is None or s[i:i+k].mean()>best[0]): best=(s[i:i+k].mean(),float(t[i]-1.0))
        print(key,'moved',c['start'],'->',best[1] if best else None); c=dict(c,start=round(best[1],2))
    used.setdefault(vid,[]).append((c['start'],c['start']+D)); picks[key]={'vid':vid,'start':c['start'],'dur':D}
json.dump(picks,open('picks.json','w'),indent=1); print(len(picks),'picks')
