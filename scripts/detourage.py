"""Photos d'exercices détourées : la personne et le matériel en gris sur fond blanc.

Photos : free-exercise-db (domaine public). Modèles : isnet-general-use.onnx et u2net_human_seg.onnx,
à télécharger depuis github.com/danielgatis/rembg/releases (v0.0.0) dans le dossier courant.
Usage : python3 detourage.py public/ex ids.txt   (un identifiant d'exercice par ligne)
"""
import numpy as np, cv2, os, subprocess, sys
RAW='https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'
import openvino as ov
_c=ov.Core(); S={k:_c.compile_model(f,'CPU',{'PERFORMANCE_HINT':'LATENCY'}) for k,f in (('isnet','isnet-general-use.onnx'),('u2','u2net_human_seg.onnx'))}
def fetch(i,k):
    f=f'src/{i}_{k}.jpg'; os.makedirs('src',exist_ok=True)
    if not os.path.exists(f): subprocess.run(['curl','-s','-f','-m','30','-o',f,f'{RAW}{i}/{k}.jpg'])
    return cv2.imread(f)
def mask(im,m):
    n=1024 if m=='isnet' else 320
    x=cv2.cvtColor(cv2.resize(im,(n,n),interpolation=cv2.INTER_AREA if im.shape[0]>n else cv2.INTER_CUBIC),cv2.COLOR_BGR2RGB).astype(np.float32); x/=x.max()
    x=(x-.5) if m=='isnet' else (x-np.array([.485,.456,.406],np.float32))/np.array([.229,.224,.225],np.float32)
    s=S[m]; y=s(np.ascontiguousarray(x.transpose(2,0,1)[None]))[0][0,0].copy()
    y=(y-y.min())/(y.max()-y.min()+1e-6); return cv2.resize(y,(im.shape[1],im.shape[0]))
import sys
W,H=720,540
def smooth(a,lo,hi): t=np.clip((a-lo)/(hi-lo),0,1); return t*t*(3-2*t)
def clean(a):
    # garde le sujet et ce qui y touche, enlève les fantômes isolés
    b=(a>.45).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(b)
    if n<2: return a
    big=st[1:,4].max(); keep=np.isin(l,[k for k in range(1,n) if st[k,4]>big*.02]).astype(np.uint8)
    near=cv2.dilate(keep,np.ones((9,9),np.uint8)); return a*near
def render(i,ghost=.17):
    ims=[fetch(i,k) for k in (0,1)]; ims=[x for x in ims if x is not None]
    if not ims: return []
    A=[np.maximum(smooth(clean(mask(x,'isnet')),.12,.6),smooth(clean(mask(x,'u2')),.45,.8)) for x in ims]
    same=all(x.shape==ims[0].shape for x in ims)
    def box(a):
        ys,xs=np.where(a>.5); 
        return (xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else (0,0,a.shape[1],a.shape[0])
    B=[box(a) for a in A]
    if same: u=(min(b[0] for b in B),min(b[1] for b in B),max(b[2] for b in B),max(b[3] for b in B)); B=[u]*len(B)
    out=[]
    for x,a,(x0,y0,x1,y1) in zip(ims,A,B):
        g=cv2.cvtColor(x,cv2.COLOR_BGR2GRAY).astype(np.float32)
        lo,hi=np.percentile(g[a>.8],(1,99)) if (a>.8).sum()>500 else (0,255)
        g=np.clip((g-lo)/(max(hi-lo,60))*222+22,0,250)
        s=min(W*.9/(x1-x0+1),H*.92/(y1-y0+1)); cx,cy=(x0+x1)/2,(y0+y1)/2
        M=np.array([[s,0,W/2-s*cx],[0,s,H/2-s*cy]],np.float32)
        f=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC
        g=cv2.warpAffine(g,M,(W,H),flags=f,borderValue=255); a=np.clip(cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_LINEAR,borderValue=0),0,1)
        inside=cv2.warpAffine(np.ones(x.shape[:2],np.float32),M,(W,H),borderValue=0)
        e=48; inside[:e]*=np.linspace(0,1,e)[:,None]; inside[-e:]*=np.linspace(1,0,e)[:,None]; inside[:,:e]*=np.linspace(0,1,e); inside[:,-e:]*=np.linspace(1,0,e)
        inside=cv2.GaussianBlur(cv2.erode(inside,np.ones((41,41))),(0,0),20)
        bg=255-(255-cv2.GaussianBlur(g,(0,0),1.2))*ghost*inside
        out.append(np.clip(g*a+bg*(1-a),0,255).astype(np.uint8))
    return out
def save(i,d):
    r=render(i)
    for k,x in enumerate(r): cv2.imwrite(f'{d}/{i}_{k}.webp',x,[cv2.IMWRITE_WEBP_QUALITY,72])
    return len(r)
if __name__=='__main__':
    if sys.argv[1]=='test':
        T=sys.argv[2:]; rows=[]
        for i in T: rows.append(np.hstack([cv2.resize(x,(360,270),interpolation=cv2.INTER_AREA) for x in render(i)][:2]))
        rows=[r if r.shape[1]==720 else np.hstack([r,r]) for r in rows]
        while len(rows)%3: rows.append(np.full((270,720),255,np.uint8))
        cv2.imwrite('/tmp/mk.jpg',np.vstack([np.hstack(rows[k:k+3]) for k in range(0,len(rows),3)]))
    else:
        d=sys.argv[1]; os.makedirs(d,exist_ok=True)
        for i in open(sys.argv[2]).read().split():
            if os.path.exists(f'{d}/{i}_0.webp'): continue
            try: n=save(i,d)
            except Exception as e: n=str(e)[:80]
            print(i,n,flush=True)
