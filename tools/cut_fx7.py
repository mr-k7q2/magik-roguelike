import numpy as np, cv2, sys
from PIL import Image
a=np.array(Image.open(sys.argv[1]).convert('RGBA'))
boxes={'fx_tornado':(25,5,545,505),'fx_sat':(590,80,990,478),'fx_chain':(1040,110,1505,452),'fx_blade':(255,500,740,975),'fx_pebble':(912,595,1208,868)}
out=[]
for n,(x0,y0,x1,y1) in boxes.items():
    c=a[y0:y1,x0:x1].copy(); A=c[...,3].astype(np.float32)
    A=np.clip((A-40)/(250-40),0,1)            # 低いアルファのにじみを消す
    m=(A>.5).astype(np.uint8); k,l,st,_=cv2.connectedComponentsWithStats(m,8)
    keep=np.zeros_like(m)
    for i in range(1,k):
        if st[i,4]>300: keep[l==i]=1
    keep=cv2.dilate(keep,np.ones((5,5),np.uint8)); A=A*keep
    c[...,3]=(A*255).astype(np.uint8); ys,xs=np.where(c[...,3]>10); c=c[ys.min():ys.max()+1,xs.min():xs.max()+1]
    hh,ww=c.shape[:2]; S=int(max(hh,ww)*1.04); can=np.zeros((S,S,4),np.uint8); can[(S-hh)//2:(S-hh)//2+hh,(S-ww)//2:(S-ww)//2+ww]=c
    Image.fromarray(can).resize((256,256),Image.LANCZOS).save(n+'.png'); out.append(Image.open(n+'.png')); print(n,(ww,hh))
for nm,bg in [('chk_dark.png',(60,40,60,255)),('chk_forest.png',(70,95,50,255))]:
    W=Image.new('RGBA',(256*5,256),bg)
    for i,o in enumerate(out): W.alpha_composite(o,(i*256,0))
    W.save(nm)
