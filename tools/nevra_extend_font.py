#!/usr/bin/env python3
"""Extend the original Nevra font with six independent signs, preserving all old outlines."""
from pathlib import Path
from math import hypot, cos, sin, pi
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen

# Fine engraved angular strokes, round joins and small dots match the original outlines.
# Every sign is drawn independently, not a modification of a Latin character.
SIGN_PATHS = {
    # æ: asymmetrical open diamond under two prongs, one suspended hook.
    'ae': (
        [[(180,645),(310,775),(395,663),(545,735),(645,595)],
         [(180,645),(273,491),(420,435),(540,526),(645,595)],
         [(420,435),(396,293),(492,215)],[(273,491),(192,350)]],
        [(395,570),(568,310)],
    ),
    # ø: split hexagon with vertical negative-space channel.
    'oe': (
        [[(391,815),(260,742),(180,592),(218,438),(342,340)],
         [(442,815),(560,733),(638,588),(592,445),(470,340)],
         [(342,340),(308,222)],[(470,340),(520,225)],
         [(218,438),(363,478)],[(592,445),(458,478)]],
        [(417,650)],
    ),
    # ə: a hanging closed knot above a separate bent tail.
    'schwa': (
        [[(342,810),(275,682),(426,610),(569,693),(506,802)],
         [(275,682),(189,539),(330,446),(426,610)],
         [(426,610),(523,446),(637,539),(569,693)],
         [(330,446),(410,338),(345,220)],[(523,446),(600,325)]],
        [(424,730)],
    ),
    # ɯ: angular toothed trough, point set above center.
    'turned_m': (
        [[(152,722),(256,574),(340,663),(421,520),(509,662),(650,713)],
         [(256,574),(195,427),(347,342),(421,520),(487,332),(590,420),(509,662)],
         [(347,342),(403,215),(487,332)]],
        [(422,752)],
    ),
    # ŋ: three-way nasal mesh, connected at an asymmetrical node.
    'velar_n': (
        [[(160,786),(269,720),(240,584),(391,517),(507,604),(629,543)],
         [(391,517),(330,377),(473,286),(595,366)],
         [(507,604),(562,768)],[(240,584),(162,450)],[(473,286),(445,184)]],
        [(440,716),(602,256)],
    ),
    # ɬ: narrow split-rib sign with opposing hooked legs.
    'lateral': (
        [[(246,753),(390,816),(550,740),(585,608),(451,544),(312,601),(246,753)],
         [(451,544),(523,413),(380,349),(247,440),(312,601)],
         [(380,349),(320,211)],[(523,413),(638,290)],[(246,753),(160,636)]],
        [(420,710),(430,440)],
    ),
}

def polygon(pen, pts):
    pen.moveTo(pts[0])
    for pt in pts[1:]:
        pen.lineTo(pt)
    pen.closePath()

def disk(pen, x, y, rad):
    polygon(pen, [(round(x+rad*cos(i*2*pi/12)),round(y+rad*sin(i*2*pi/12))) for i in range(12)])

def line(pen, a, b, w=34):
    dx,dy=b[0]-a[0],b[1]-a[1]
    ll=hypot(dx,dy)
    if not ll:
        return
    nx,ny=-dy/ll*w/2,dx/ll*w/2
    polygon(pen, [(round(a[0]-nx),round(a[1]-ny)),(round(b[0]-nx),round(b[1]-ny)),
                  (round(b[0]+nx),round(b[1]+ny)),(round(a[0]+nx),round(a[1]+ny))])

def glyph(paths, dots):
    pen=TTGlyphPen(None)
    for pts in paths:
        for a,b in zip(pts,pts[1:]):
            line(pen,a,b)
        for x,y in pts:
            disk(pen,x,y,17)
    for x,y in dots:
        disk(pen,x,y,26)
    return pen.glyph()

def main():
    fontdir=Path(__file__).resolve().parents[1]/'docs'/'font'
    path=fontdir/'nevra-script.ttf'
    f=TTFont(path)
    order=list(f.getGlyphOrder())
    for i,(key,(paths,dots)) in enumerate(SIGN_PATHS.items()):
        code=0xe11a+i
        name='nev_'+key
        if name not in order:
            order.append(name)
        f['glyf'][name]=glyph(paths,dots)
        f['hmtx'].metrics[name]=(810,0)
        for tab in f['cmap'].tables:
            if tab.isUnicode():
                tab.cmap[code]=name
    f.setGlyphOrder(order)
    f['maxp'].numGlyphs=len(order)
    f.save(path)
    f.flavor='woff'
    f.save(fontdir/'nevra-script.woff')

if __name__=='__main__':
    main()
