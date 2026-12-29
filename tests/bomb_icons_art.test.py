"""Each dedicated bomb asset has a clean, full visible silhouette on transparency."""
from pathlib import Path
from PIL import Image
import hashlib
A=Path(__file__).resolve().parent.parent/'docs/assets'
names=['seal','starf','stitch','meteor','root','meteor_legend']
hashes=set()
for k in names:
    p=A/('bo_'+k+'.webp')
    with Image.open(p) as im:
        assert im.size==(320,320) and im.mode=='RGBA', k
        alpha=im.getchannel('A')
        assert alpha.getextrema()==(0,255),k
        x,y,z,w=alpha.point(lambda v:255 if v>20 else 0).getbbox()
        assert min(x,y,im.width-z,im.height-w)>=16,k
        assert max(z-x,w-y)>=260,k
    digest=hashlib.sha256(p.read_bytes()).hexdigest()
    assert digest not in hashes,k
    hashes.add(digest)
assert len(hashes)==6
print('OK six bomb illustrations: RGBA, 320×320, ≥16px safety margins, distinctive files')
