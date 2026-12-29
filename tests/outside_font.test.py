from pathlib import Path
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parents[1]/'docs/font'
f=TTFont(root/'outside-script.ttf');w=TTFont(root/'outside-script.woff');seen=set()
for c in range(0xe200,0xe222):
 n=f.getBestCmap()[c];g=f['glyf'][n];g.recalcBounds(f['glyf']);assert 0<=g.xMin<=g.xMax<=850 and 0<=g.yMin<=g.yMax<=930,(hex(c),g.xMin,g.xMax,g.yMin,g.yMax);xy=tuple(map(tuple,g.coordinates));assert xy not in seen;seen.add(xy);assert xy==tuple(map(tuple,w['glyf'][n].coordinates))
print('PASS all 34 distinct Outside glyphs fit metrics and match TTF/WOFF')
