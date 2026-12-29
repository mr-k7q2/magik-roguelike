"""The six new PUA signs must render identically in web and desktop fonts."""
from pathlib import Path
from fontTools.ttLib import TTFont

root=Path(__file__).resolve().parents[1]/'docs'/'font'
ttf,woff=map(TTFont,[root/'nevra-script.ttf',root/'nevra-script.woff'])
tc,wc=ttf.getBestCmap(),woff.getBestCmap()
assert tc==wc
assert all(cp in tc for cp in range(0xe100,0xe120))
assert len(set(tc[cp] for cp in range(0xe100,0xe120)))==32

def outline(f,cp):
    g=f['glyf'][f.getBestCmap()[cp]]
    return (g.numberOfContours,tuple(g.coordinates),tuple(g.endPtsOfContours),tuple(g.flags))
for cp in range(0xe100,0xe120):
    assert outline(ttf,cp)==outline(woff,cp)
    assert ttf['hmtx'][tc[cp]]==woff['hmtx'][wc[cp]]
    g=ttf['glyf'][tc[cp]]
    assert g.numberOfContours>0 and g.xMax>g.xMin and g.yMax>g.yMin

assert len({outline(ttf,cp) for cp in range(0xe100,0xe120)})==32
print('PASS 32 unique Nevra signs; every TTF/WOFF outline and metric matches')
