"""Offline verification of the approved title image sheets and opaque layout.
This is a static compositing check (not a real browser rendering).
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
import subprocess, json, itertools
ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'docs/assets'
MOTION = ASSETS / 'title-motion-v2'
geometry = subprocess.check_output(['node','-e',"""
global.window={}; require('./docs/ritual.js'); const R=window.RIT;
console.log(JSON.stringify({groups:R.GROUPS, layouts:[[390,844],[360,640],[1280,720],[844,390]].map(([w,h])=>({...R.geometry(w,h),w,h}))}));
"""], cwd=ROOT)
d = json.loads(geometry)
# Each phase and all the wind frames are authored for the same group canvas.
for g in d['groups']:
    w,h = g['size']
    for n in [g['wait']] + [x[1] for x in g['poses']]:
        with Image.open(MOTION/(n+'.webp')) as im:
            assert im.size == (w,h) and 'A' in im.getbands() and im.getchannel('A').getbbox(), n
    with Image.open(MOTION/(g['wind']+'.webp')) as im:
        assert im.size == (w*8,h) and 'A' in im.getbands()
        frames = [im.crop((i*w,0,(i+1)*w,h)) for i in range(8)]
        assert all(f.getchannel('A').getbbox() for f in frames)
        assert len(set(f.tobytes() for f in frames)) == 8
with Image.open(MOTION/'hero_title_broom.webp') as im:
    assert im.size == (448,248) and 'A' in im.getbands()
print('OK 全姿と風3組8コマ、透明・寸法・別コマを確認')
# Opaque overlap checks. Examine every source wind frame, not just phase 0.
for layout in d['layouts']:
    W,H = layout['w'],layout['h']
    masks = {}
    gate=Image.open(ASSETS/'c_mirror_sacred.webp').convert('RGBA').resize((round(layout['gw']),round(layout['gh'])))
    q=Image.new('RGBA',(W,H))
    q.alpha_composite(gate,(round(layout['gate'][0]-gate.width/2),round(layout['gate'][1]-gate.height/2)))
    masks['gate']=[q.getchannel('A').point(lambda x:255 if x>128 else 0)]
    for g in d['groups']:
        w,h=g['size']; x,y,k=layout['groups'][g['id']]
        p=Image.open(MOTION/(g['wind']+'.webp')).convert('RGBA')
        frames=[]
        for i in range(8):
            f=p.crop((i*w,0,(i+1)*w,h)).resize((round(w*k),round(h*k)))
            l=round(x*W-f.width/2); t=round(y*H-f.height)
            a=f.getchannel('A').point(lambda x:255 if x>128 else 0); bb=a.getbbox()
            assert l+bb[0]>=0 and t+bb[1]>=0 and l+bb[2]<=W and t+bb[3]<=H,(W,H,g['id'],i)
            q=Image.new('L',(W,H)); q.paste(a,(l,t)); frames.append(q)
        masks[g['id']]=frames
    mx=0
    for a,b in itertools.combinations(masks,2):
        for aa,bb in itertools.product(masks[a],masks[b]):
            ab=ImageChops.multiply(aa,bb)
            ratio=ImageStat.Stat(ab).sum[0]/max(1,min(ImageStat.Stat(aa).sum[0],ImageStat.Stat(bb).sum[0]))*100
            mx=max(ratio,mx)
    assert mx<=5,(W,H,mx)
    print(f'OK {W}×{H} 全8コマの人物シルエットが画面内、最大重複{mx:.2f}%（静的確認）')
