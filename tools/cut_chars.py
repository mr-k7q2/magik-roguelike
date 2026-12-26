import numpy as np, cv2, onnxruntime as ort, sys
from PIL import Image
sess=ort.InferenceSession('/home/claude/work/isnet-general.onnx',providers=['CPUExecutionProvider']); iname=sess.get_inputs()[0].name
def isnet(c):
    h,w=c.shape[:2]; x=cv2.resize(c,(1024,1024)).astype(np.float32)/255.-.5; x=x.transpose(2,0,1)[None]
    o=sess.run(None,{iname:x})[0][0,0]; o=(o-o.min())/(o.max()-o.min()+1e-6); return cv2.resize(o,(w,h))
SHEETS={'goggle5':'bb49cef3','mocha5':'9d448c5a','curse5':'95fb0042','yuki4':'5e386c67','neko4':'bacb7c3f','curse4':'769e5e71','hoshi4':'bdbbce14','':'3626cb56','mocha':'0905b826','kinoko':'5ffba0a1','luna':'0ff854cc','goggle':'64cea257'}  # v3（LITTLE HEXES）
CELLS=[('',(0,0,512,505)),('_hurt',(512,0,965,505)),('_down',(965,0,1536,505)),('_cheer',(0,505,768,1024)),('_heal',(768,505,1536,1024))]
HT={'':420,'_hurt':380,'_down':285,'_cheer':380,'_heal':380}
which=[(w if w!='main' else '') for w in sys.argv[1:]] or list(SHEETS)
for cid in which:
    im=np.array(Image.open(f'/mnt/user-data/uploads/{SHEETS[cid]}-image.png').convert('RGB'))
    bg=np.median(np.concatenate([im[:8].reshape(-1,3),im[-8:].reshape(-1,3)]),0)
    for suf,(x0,y0,x1,y1) in CELLS:
        if cid=='neko4' and suf in ('_cheer','_heal'): y0=488
        if cid=='kinoko' and suf=='_hurt': x1=935
        if cid=='kinoko' and suf=='_down': x0=935
        c=im[y0:y1,x0:x1].copy(); D=np.sqrt(((c.astype(np.float32)-bg)**2).sum(2))
        # ラベルの帯を消す: 下から見て、空き行→文字の行→空き行（4行以上）の順に並んでいたら、その文字の行を背景で塗る
        strong=(D>45).sum(1)>2; hh=len(strong); strong[hh-14:]=False; yb=hh-1
        while yb>0 and not strong[yb]: yb-=1
        lab_bot=yb
        while yb>0 and strong[yb]: yb-=1
        lab_top=yb; gap=0; k=yb
        while k>0 and not strong[k]: gap+=1; k-=1
        if lab_bot-lab_top < 70 and gap>=4 and lab_top > hh*.6:
            c[lab_top:lab_bot+1]=bg.astype(np.uint8); D[lab_top:lab_bot+1]=0
        m=(D>14).astype(np.uint8); m2=(D>38).astype(np.uint8); k2,l2,st2,_=cv2.connectedComponentsWithStats(m2,8); big2=1+np.argmax(st2[1:,4]); mb2=st2[big2,1]+st2[big2,3]; k,l,st,_=cv2.connectedComponentsWithStats(m,8)
        big=1+np.argmax(st[1:,4]); mb=st[big,1]+st[big,3]
        keep=np.zeros_like(m); sep=np.zeros_like(m)
        for i in range(1,k):
            cy=st[i,1]+st[i,3]/2; dark=c[l==i].mean() < 120
            if st[i,4]<4000 and dark and cy > c.shape[0]*.8: continue   # ラベルの文字（暗くて小さい・セルの下のほう）
            if st[i,4]<4000 and st[i,1] > mb2+4 and i!=big: continue   # 本体（影を除く）より下の小さなもの＝ラベル
            if st[i,4]>25 and st[i,1] < mb-6:   # ラベル（本体の下）を外す
                keep[l==i]=1
                if i!=big and st[i,4]<6000: sep[l==i]=1   # 怒りマーク・ハートなど離れた小物
        ys,xs=np.where(keep); bx0,bx1,by0,by1=max(0,xs.min()-6),min(c.shape[1],xs.max()+7),max(0,ys.min()-6),min(c.shape[0],ys.max()+7)
        cc=c[by0:by1,bx0:bx1]; a1=isnet(cc); Dc=D[by0:by1,bx0:bx1]; kp=cv2.dilate(keep[by0:by1,bx0:bx1],np.ones((7,7),np.uint8))
        col=np.clip((Dc-8)/14,0,1)
        a=np.maximum(np.minimum(a1*2.0,1)*col, np.clip((a1-.8)/.12,0,1))*kp
        a=np.maximum(a, col*cv2.dilate(sep[by0:by1,bx0:bx1],np.ones((3,3),np.uint8))); a=cv2.GaussianBlur(a.astype(np.float32),(3,3),0)
        A=(a*255).astype(np.uint8)
        kk,ll,ss,_=cv2.connectedComponentsWithStats((A>12).astype(np.uint8),8)
        if kk>2:
            bi=1+np.argmax(ss[1:,4]); bb=ss[bi,1]+ss[bi,3]
            for i in range(1,kk):
                if i!=bi and ss[i,1] > bb-4 and ss[i,4] < ss[bi,4]*.08: A[cv2.dilate((ll==i).astype(np.uint8),np.ones((5,5),np.uint8))>0]=0   # 本体より下の小さなもの（ラベル・影）を消す
        ys,xs=np.where(A>16); rg=np.dstack([cc,A])[ys.min():ys.max()+1,xs.min():xs.max()+1]
        h=HT[suf]; w=round(rg.shape[1]*h/rg.shape[0]); out=Image.fromarray(rg).resize((w,h),Image.LANCZOS)
        cn=cid.replace('4','').replace('5',''); out.save(f'v3_hero{"_"+cn if cn else ""}{suf}.png')
    print(cid,'ok')
