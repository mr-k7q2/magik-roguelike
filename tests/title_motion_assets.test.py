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
global.window={D:require('./docs/data.js')}; require('./docs/ritual.js'); const R=window.RIT;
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
        # The still and wind artwork must share the physical feet and scale. This
        # is independent of the DOM rectangle, and catches a visible jump when a
        # slow network swaps the still to a newly decoded wind sheet.
        scale,dx,dy=g['windFit']
        def opaque(img): return img.getchannel('A').point(lambda x:255 if x>128 else 0)
        def foot_x(mask,bb):
            data=mask.crop((0,bb[3]-70,mask.width,bb[3]))
            pts=[i%mask.width for i,v in enumerate(data.getdata()) if v]
            return sum(pts)/len(pts)
        with Image.open(MOTION/(g['wait']+'.webp')) as still:
            a=opaque(still); sa=a.getbbox()
        b=opaque(frames[0]);wb=b.getbbox()
        assert abs(wb[1]*scale+dy-sa[1])<5,(g['id'],'head',sa,wb)
        assert abs(wb[3]*scale+dy-sa[3])<4,(g['id'],'feet',sa,wb)
        # For the trio, a 3%-wide residual is needed to prevent clipping the
        # outer cape in the strongest wind frames. All feet remain grounded.
        assert abs(foot_x(b,wb)*scale+dx-foot_x(a,sa))< (14 if g['id']=='trio' else 6),g['id']
        if g['id']=='blue':
            # The previously mismatched still/sheet had a noticeably different height
            # and foot position. Constant display-only fit anchors these to the still.
            scale,dx,dy=g['windFit']
            with Image.open(MOTION/(g['wait']+'.webp')) as still:
                a=still.getchannel('A').point(lambda x:255 if x>128 else 0)
            assert set(g['windOrder'])=={0,1,7}
            # Both boots stay on the floor during reach AND after actual contact.
            for name in ['hero_title_ground_reach','hero_title_ground_catch']:
                with Image.open(MOTION/(name+'.webp')) as grounded:
                    a2=grounded.getchannel('A').point(lambda x:255 if x>128 else 0)
                    assert abs(a2.getbbox()[3]-a.getbbox()[3])<=3,(name,a2.getbbox(),a.getbbox())
            assert [n for _,n in g['poses']][:3]==['hero_title_ground_reach','hero_title_ground_catch','hero_title_mount_broom']
            b=frames[0].getchannel('A').point(lambda x:255 if x>128 else 0)
            sa,wb=a.getbbox(),b.getbbox()
            assert abs((wb[1]*scale+dy)-sa[1])<4
            assert abs((wb[3]*scale+dy)-sa[3])<3
            # Pixel centroid of the bottom (boots), not the waving cape.
            def foot_x(mask,bb):
                y0=bb[3]-70; data=mask.crop((0,y0,mask.width,bb[3]))
                pts=[i%mask.width for i,v in enumerate(data.getdata()) if v]
                return sum(pts)/len(pts)
            assert abs(foot_x(b,wb)*scale+dx-foot_x(a,sa))<5
with Image.open(MOTION/'hero_title_broom.webp') as im:
    assert im.size == (448,248) and 'A' in im.getbands()
print('OK 全姿と風3組8コマ、透明・寸法・別コマを確認')
# Opaque overlap checks. Examine every source wind frame, not just phase 0.
for layout in d['layouts']:
    W,H = layout['w'],layout['h']
    masks = {}
    backdrop=Image.open(ASSETS/('ground_bg_nevra_tall.webp' if W<=H else 'ground_bg_nevra_wide.webp'))
    assert backdrop.size==((844,1500) if W<=H else (1600,900))
    assert backdrop.mode=='RGB'
    assert layout['c']==layout['gate']
    # The actual art has a deep cool-violet opening, not a separate image. Check
    # that the chosen entrance is in its dark interior, not on a bright clay lip.
    cx,cy=layout['c']
    px=round(cx/W*(backdrop.width-1));py=round(cy/(H*layout['groundFit'])*(backdrop.height-1))
    r,g,b=backdrop.getpixel((px,py))
    assert b>r and b>g, (W,H,(r,g,b),px,py)
    print(f'OK baked fissure entrance center {px},{py} on {backdrop.size}: sky depth RGB={r,g,b}')
    for g in d['groups']:
        w,h=g['size']; x,y,k=layout['groups'][g['id']]
        p=Image.open(MOTION/(g['wind']+'.webp')).convert('RGBA')
        frames=[]
        for i in range(8):
            scale,dx,dy=g.get('windFit',[1,0,0])
            f=p.crop((i*w,0,(i+1)*w,h)).resize((round(w*k*scale),round(h*k*scale)))
            l=round(x*W-w*k/2+dx*k); t=round(y*H-h*k+dy*k)
            a=f.getchannel('A').point(lambda x:255 if x>128 else 0); bb=a.getbbox()
            # Canvas content is clipped to its stable original full-size anchor; no
            # significant (opaque) part of the shifted source may be lost.
            assert bb[0]+dx*k>=-1 and bb[1]+dy*k>=-1 and bb[2]+dx*k<=w*k+1 and bb[3]+dy*k<=h*k+1,(g['id'],i,bb)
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
