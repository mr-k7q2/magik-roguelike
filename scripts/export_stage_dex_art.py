"""Package the 14 actual native-engine screenshots captured by
NATIVE_CANVAS=1 OUT=<folder> node tests/stage_dex_native.test.js

Only down/upsampling and WebP packaging of real canvas captures; no invented geometry.
"""
import hashlib,re,sys
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1])
data=root/'docs/data.js'
s=data.read_text()
for target in sorted((root/'docs/assets').glob('sg_*.webp')):
    name=target.stem
    im=Image.open(source/(name+'.png')).convert('RGB')
    assert im.size==(512,512),name
    im.save(target,'WEBP',quality=94,method=6)
    rev=hashlib.sha256(target.read_bytes()).hexdigest()[:10]
    s,n=re.subn(r'"'+name+r'":"[a-f0-9]+"','"'+name+'":"'+rev+'"',s,count=1)
    assert n==1,name
data.write_text(s)
