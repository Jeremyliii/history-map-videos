# CLIP embeddings of every downloaded clip, one frame every 2 s (cached per video)
import os,glob,subprocess,numpy as np,torch,sys
from PIL import Image
from transformers import CLIPModel, CLIPProcessor
torch.set_num_threads(8)
M='openai/clip-vit-base-patch16'; m=CLIPModel.from_pretrained(M).eval(); p=CLIPProcessor.from_pretrained(M)
os.makedirs('emb',exist_ok=True)
for f in sorted(glob.glob('src/*.mp4')):
    vid=os.path.basename(f)[:-4]; out=f'emb/{vid}.npz'
    if os.path.exists(out) or vid.startswith('test'): continue
    tmp=f'/tmp/history-maps/fr_{vid}'; os.makedirs(tmp,exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-vf','fps=0.5,scale=320:-2',f'{tmp}/%05d.jpg'])
    fs=sorted(glob.glob(f'{tmp}/*.jpg'))
    if not fs: continue
    embs=[];bright=[]
    for i in range(0,len(fs),32):
        ims=[Image.open(x).convert('RGB') for x in fs[i:i+32]]
        bright+= [float(np.asarray(im.convert('L')).mean()) for im in ims]
        with torch.no_grad():
            e=m.get_image_features(**p(images=ims,return_tensors='pt'))
            e=getattr(e,'pooler_output',e); e=e/e.norm(dim=-1,keepdim=True)
        embs.append(e.numpy())
    np.savez(out,e=np.concatenate(embs),b=np.array(bright),t=np.arange(len(fs))*2.0+1.0)
    subprocess.run(['rm','-rf',tmp]); print(vid,len(fs),flush=True)
