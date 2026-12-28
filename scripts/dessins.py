"""Passe le fond des dessins RepDB en blanc uniforme, sans détourage : seule la couleur du fond est corrigée.

Usage : python3 dessins.py <images/flat de github.com/sergei-argutin/exercise-dataset> public/ex noms.txt
"""
import cv2,numpy as np,json,os,sys
from PIL import Image
R=sys.argv[1]+'/'; O=sys.argv[2]; os.makedirs(O,exist_ok=True)
names=open(sys.argv[3]).read().split(); bad=[]
for n in names:
    a=np.asarray(Image.open(R+n+'.webp').convert('RGB')).astype(np.float32); h,w,_=a.shape
    # fond : pixels clairs et bleutés, ajustés par une surface lisse
    lum=a.min(2); m=(a[...,2]>225)&(a[...,0]>195)&(a[...,2]-a[...,0]>4)&(a[...,2]-a[...,0]<55)
    yy,xx=np.mgrid[0:h,0:w]; X=np.stack([np.ones(h*w),xx.ravel()/w,yy.ravel()/h,(xx.ravel()/w)**2,(yy.ravel()/h)**2,(xx*yy).ravel()/(w*h)],1).astype(np.float32)
    bg=np.empty_like(a); s=np.flatnonzero(m.ravel())[::37]
    for c in range(3):
        y=a[...,c].ravel(); q=s
        for _ in range(3):
            k,*_r=np.linalg.lstsq(X[q],y[q],rcond=None); r=y[s]-X[s]@k; q=s[np.abs(r)<max(2,2*np.median(np.abs(r)))]
        bg[...,c]=(X@k).reshape(h,w)
    o=a*(255/np.clip(bg,150,255))
    # derniers écarts du fond ramenés au blanc
    d=255-o.min(2); t=np.clip((d-4)/8,0,1)[...,None]; o=np.clip(255-(255-o)*t,0,255).astype(np.uint8)
    e=np.concatenate([o[:3].reshape(-1,3),o[-3:].reshape(-1,3),o[:,:3].reshape(-1,3),o[:,-3:].reshape(-1,3)]); bad.append((float((e.min(1)<250).mean()),n))
    Image.fromarray(o).save(f'{O}/{n}.webp',quality=84,method=5)
bad.sort(reverse=True); print(len(names),bad[:14])
