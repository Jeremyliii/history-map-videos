# swap the AI pictures of p1/p2 (zh) for the film clips; maps stay
import json,re,sys,os
HM=os.environ.get('HISTORY_MAPS', os.path.expanduser('~/apps/history-maps'))
picks=json.load(open(os.path.expanduser('~/gemini-work/history/clips/picks.json')))
for ep,d in (('p1','ep01-p1'),('p2','ep01-p2')):
    p=f'{HM}/episodes/{d}/timeline.ts'; s=open(p).read()
    s=re.sub(r"^(pics\(.*)$",r"// \1   (AI picture, replaced by film clip 12-17)",s,flags=re.M)
    s=s.replace("I('140_mursili_over_babylon_epic_g', 0, 3.6);","// I('140_mursili_over_babylon_epic_g', 0, 3.6);   (AI picture removed 12-17: the opening stays on the map)")
    add=["// 影视片段（中文和 TikTok 版用影视片段代替 AI 图，片段要对得上台词，别切太碎）"]
    for key in sorted(k for k in picks if k.startswith(ep+'_')):
        ls=key.split('_')[1]; a,b=(ls.split('-')+[ls])[:2]; a,b=int(a[1:]),int(b[1:])
        add.append(f"I('clips/{key}.mp4', st({a}), st({b+1}));")
    s=s.replace("b.chapterCards();","\n".join(add)+"\n\nb.chapterCards();",1)
    open(p,'w').write(s); print(d,len(add)-1)
