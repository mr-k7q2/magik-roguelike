import numpy as np, cv2, onnxruntime as ort, json
from PIL import Image
sess=ort.InferenceSession('/home/claude/work/isnet-general.onnx',providers=['CPUExecutionProvider']); iname=sess.get_inputs()[0].name
def isnet(c):
    h,w=c.shape[:2]; x=cv2.resize(c,(1024,1024)).astype(np.float32)/255.-.5; x=x.transpose(2,0,1)[None]
    o=sess.run(None,{iname:x})[0][0,0]; o=(o-o.min())/(o.max()-o.min()+1e-6); return cv2.resize(o,(w,h))
SH={'curse':'4658f47d'}
POSE={'curse':'95fb0042'}
def alpha(c,bg):
    D=np.sqrt(((c.astype(np.float32)-bg)**2).sum(2)); m=(D>14).astype(np.uint8)
    k,l,st,_=cv2.connectedComponentsWithStats(m,8); keep=np.zeros_like(m)
    for i in range(1,k):
        if st[i,4]>40: keep[l==i]=1
    a1=isnet(c); col=np.clip((D-8)/14,0,1)
    a=np.maximum(np.minimum(a1*2,1)*col, np.clip((a1-.8)/.12,0,1))*cv2.dilate(keep,np.ones((7,7),np.uint8))
    a=cv2.GaussianBlur(a.astype(np.float32),(3,3),0); A=(a*255).astype(np.uint8)
    kk,ll,ss,_=cv2.connectedComponentsWithStats((A>12).astype(np.uint8),8)
    if kk>2:
        bi=1+np.argmax(ss[1:,4]); bb=ss[bi,1]+ss[bi,3]
        for i in range(1,kk):
            if i!=bi and ss[i,1]>bb-4 and ss[i,4]<ss[bi,4]*.08: A[ll==i]=0
    return A
meta={}
for cid,sid in SH.items():
    im=np.array(Image.open(f'/mnt/user-data/uploads/{sid}-image.png').convert('RGB'))
    bg=np.median(np.concatenate([im[:8].reshape(-1,3),im[-8:].reshape(-1,3)]),0)
    cells=[(c*512,r*512,(c+1)*512,(r+1)*512) for r in range(2) for c in range(3)]
    fr=[]
    for (x0,y0,x1,y1) in cells:
        c=im[y0:y1,x0:x1]; A=alpha(c,bg); fr.append((c,A))
    ys=[np.where(A>16)[0] for _,A in fr]; xs=[np.where(A>16)[1] for _,A in fr]
    Y0=min(y.min() for y in ys); Y1=max(y.max() for y in ys); X0=min(x.min() for x in xs); X1=max(x.max() for x in xs)
    H=Y1-Y0+1
    # 立ち絵の高さ（同じ抜き方）と比べて、頭の大きさがそろう倍率
    pim=np.array(Image.open(f'/mnt/user-data/uploads/{POSE[cid]}-image.png').convert('RGB')); pc=pim[0:470,0:512]; pa=alpha(pc,bg); py=np.where(pa>16)[0]; ph=py.max()-py.min()+1
    out_h=420; sc=out_h/H
    for i,(c,A) in enumerate(fr):
        rg=np.dstack([c,A])[Y0:Y1+1,X0:X1+1]
        Image.fromarray(rg).resize((round(rg.shape[1]*sc),out_h),Image.LANCZOS).save(f'hero_{cid}_run{i}.png')
    meta[cid]={'k':round(H/ph,3)}
    print(cid,'union',(X0,Y0,X1,Y1),'idleH',ph,'k',meta[cid])
json.dump(meta,open('meta.json','w'))
