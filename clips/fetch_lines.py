import json,subprocess,os,threading
from concurrent.futures import ThreadPoolExecutor
Y=os.path.expanduser('~/tools/yt-dlp-venv/bin/yt-dlp')
R=json.load(open('lines_spec.json')); lock=threading.Lock()
log=json.load(open('lines_dl.json')) if os.path.exists('lines_dl.json') else {}
def one(q):
    if q in log: return
    try: out=subprocess.run([Y,'--flat-playlist','--print','%(id)s|%(duration)s|%(title)s',f"ytsearch4:{q}"],capture_output=True,text=True,timeout=120).stdout
    except Exception: out=''
    got=[]
    for line in out.splitlines():
        try: i,d,t=line.split('|',2); d=float(d)
        except Exception: continue
        if 15<=d<=480:
            f=f"src/{i}.mp4"
            if not os.path.exists(f):
                try: subprocess.run([Y,'-q','--no-progress','--js-runtimes','node','-N','4','-f','bv*[height<=720][fps<=30]+ba/b[height<=720]','--merge-output-format','mp4','-o',f"src/{i}.%(ext)s",'https://www.youtube.com/watch?v='+i],timeout=600)
                except Exception: pass
            got.append({'id':i,'title':t,'ok':os.path.exists(f)})
        if len(got)>=1: break
    with lock:
        log[q]=got; json.dump(log,open('lines_dl.json','w'),ensure_ascii=False,indent=1)
    print(q,'|',' / '.join(g['title'][:40] for g in got),flush=True)
qs=[q for r in R for q in r['queries']]
with ThreadPoolExecutor(5) as ex: list(ex.map(one,qs))
print('ALL DONE',flush=True)
