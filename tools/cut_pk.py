import numpy as np, cv2
from PIL import Image
def comps(path, names, order):
    a=np.array(Image.open(path).convert('RGBA')); A=a[...,3].astype(np.float32)
    A=np.clip((A-40)/(250-40),0,1)
    m=(A>.5).astype(np.uint8); k,l,st,_=cv2.connectedComponentsWithStats(m,8)
    big=[i for i in range(1,k) if st[i,4]>3000]
    print(path, [(tuple(st[i,:4])) for i in big])
    return a,A,l,st,big
out=[]
def save(a,A,box,name):
    x0,y0,x1,y1=box; c=a[y0:y1,x0:x1].copy(); al=A[y0:y1,x0:x1]
    m=(al>.5).astype(np.uint8); k,l,st,_=cv2.connectedComponentsWithStats(m,8)
    keep=np.zeros_like(m)
    for i in range(1,k):
        if st[i,4]>200: keep[l==i]=1
    keep=cv2.dilate(keep,np.ones((5,5),np.uint8)); al=al*keep
    c[...,3]=(al*255).astype(np.uint8); ys,xs=np.where(c[...,3]>10); c=c[ys.min():ys.max()+1,xs.min():xs.max()+1]
    hh,ww=c.shape[:2]; S=int(max(hh,ww)*1.06); can=np.zeros((S,S,4),np.uint8); can[(S-hh)//2:(S-hh)//2+hh,(S-ww)//2:(S-ww)//2+ww]=c
    im=Image.fromarray(can).resize((256,256),Image.LANCZOS); im.save(name+'.png'); out.append(im)
a,A,_,_,_=comps('/mnt/user-data/uploads/2ee25fd8-image.png',0,0)
H,W=A.shape
for nm,b in [('pk_fire',(0,0,W//2,H//2)),('pk_metal',(W//2,0,W,H//2)),('pk_time',(0,H//2,W//2,H)),('pk_boom',(W//2,H//2,W,H))]: save(a,A,b,nm)
a,A,_,_,_=comps('/mnt/user-data/uploads/b95c70ee-image.png',0,0)
H,W=A.shape
for i,nm in enumerate(['pk_dbl','pk_spd','pk_heal']): save(a,A,(W*i//3,0,W*(i+1)//3,H),nm)
for bg,nm in [((70,95,50,255),'chk_f.png'),((60,40,60,255),'chk_d.png')]:
    T=Image.new('RGBA',(256*7,256),bg)
    for i,o in enumerate(out): T.alpha_composite(o,(i*256,0))
    T.save(nm)
    # 24px
    S=Image.new('RGBA',(40*7,40),bg)
    for i,o in enumerate(out): S.alpha_composite(o.resize((24,24),Image.LANCZOS),(i*40+8,8))
    S.resize((40*7*3,120),Image.NEAREST).save('s24_'+nm)
