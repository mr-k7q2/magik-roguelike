import numpy as np, cv2, onnxruntime as ort, sys
from PIL import Image
sess=ort.InferenceSession('/home/claude/work/isnet-general.onnx',providers=['CPUExecutionProvider']); iname=sess.get_inputs()[0].name
def isnet(c):
    h,w=c.shape[:2]; x=cv2.resize(c,(1024,1024)).astype(np.float32)/255.-.5; x=x.transpose(2,0,1)[None]
    o=sess.run(None,{iname:x})[0][0,0]; o=(o-o.min())/(o.max()-o.min()+1e-6); return cv2.resize(o,(w,h))
SHEETS={'yuki':'485a5bd0','kinoko':'e5150dce','luna':'0033519d','goggle':'fdc73078','neko':'bef9840a','hoshi':'11145eba','mocha':'9d4e7a3d'}
CELLS=[('',(0,0,512,505)),('_hurt',(512,0,965,505)),('_down',(965,0,1536,505)),('_cheer',(0,505,768,1024)),('_heal',(768,505,1536,1024))]
HT={'':420,'_hurt':380,'_down':285,'_cheer':380,'_heal':380}
which=sys.argv[1:] or list(SHEETS)
for cid in which:
    im=np.array(Image.open(f'/mnt/user-data/uploads/{SHEETS[cid]}-image.png').convert('RGB'))
    bg=np.median(np.concatenate([im[:8].reshape(-1,3),im[-8:].reshape(-1,3)]),0)
    for suf,(x0,y0,x1,y1) in CELLS:
        c=im[y0:y1,x0:x1]; D=np.sqrt(((c.astype(np.float32)-bg)**2).sum(2))
        m=(D>14).astype(np.uint8); k,l,st,_=cv2.connectedComponentsWithStats(m,8)
        big=1+np.argmax(st[1:,4]); mb=st[big,1]+st[big,3]
        keep=np.zeros_like(m); sep=np.zeros_like(m)
        for i in range(1,k):
            if st[i,4]>25 and st[i,1] < mb-6:   # ラベル（本体の下）を外す
                keep[l==i]=1
                if i!=big and st[i,4]<6000: sep[l==i]=1   # 怒りマーク・ハートなど離れた小物
        ys,xs=np.where(keep); bx0,bx1,by0,by1=max(0,xs.min()-6),min(c.shape[1],xs.max()+7),max(0,ys.min()-6),min(c.shape[0],ys.max()+7)
        cc=c[by0:by1,bx0:bx1]; a1=isnet(cc); Dc=D[by0:by1,bx0:bx1]; kp=cv2.dilate(keep[by0:by1,bx0:bx1],np.ones((7,7),np.uint8))
        col=np.clip((Dc-8)/14,0,1)
        a=np.maximum(np.minimum(a1*2.0,1)*col, np.clip((a1-.8)/.12,0,1))*kp
        a=np.maximum(a, col*cv2.dilate(sep[by0:by1,bx0:bx1],np.ones((3,3),np.uint8))); a=cv2.GaussianBlur(a.astype(np.float32),(3,3),0)
        A=(a*255).astype(np.uint8); ys,xs=np.where(A>16); rg=np.dstack([cc,A])[ys.min():ys.max()+1,xs.min():xs.max()+1]
        h=HT[suf]; w=round(rg.shape[1]*h/rg.shape[0]); out=Image.fromarray(rg).resize((w,h),Image.LANCZOS)
        out.save(f'hero_{cid}{suf}.png')
    print(cid,'ok')
