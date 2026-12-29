from pathlib import Path
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parents[1]/'docs'/'font'
orig,ttf,woff=map(TTFont,[root/'nevra-script.ttf',root/'mirror-nevra.ttf',root/'mirror-nevra.woff'])
oc,tc,wc=[x.getBestCmap() for x in [orig,ttf,woff]]
assert tc==wc and set(tc)=={32,*range(0xe140,0xe160)}
for cp in range(0xe100,0xe120):
    a,b,c=[f['glyf'][m[k]] for f,m,k in [(orig,oc,cp),(ttf,tc,cp+64),(woff,wc,cp+64)]]
    adv=orig['hmtx'][oc[cp]][0]
    assert list(b.coordinates)==[(adv-x,y) for x,y in a.coordinates]
    assert list(b.coordinates)==list(c.coordinates)
    assert tuple(a.endPtsOfContours)==tuple(b.endPtsOfContours)==tuple(c.endPtsOfContours)
    assert ttf['hmtx'][tc[cp+64]]==woff['hmtx'][wc[cp+64]] and ttf['hmtx'][tc[cp+64]][0]==adv
print('PASS 32 mirrored outlines, distinct PUA, identical TTF/WOFF metrics')
