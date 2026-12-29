#!/usr/bin/env python3
"""Reflect the existing Nevra hand-lettered outlines without changing the source font."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

root=Path(__file__).resolve().parents[1]/'docs'/'font'
f=TTFont(root/'nevra-script.ttf')
f.recalcTimestamp=False
cmap=f.getBestCmap()
for cp in range(0xe100,0xe120):
    name=cmap[cp]
    glyph=f['glyf'][name]
    assert not glyph.isComposite()
    advance,_=f['hmtx'][name]
    glyph.coordinates=GlyphCoordinates([(advance-x,y) for x,y in glyph.coordinates])
    glyph.recalcBounds(f['glyf'])
    f['hmtx'][name]=(advance,glyph.xMin)
for subtable in f['cmap'].tables:
    if subtable.isUnicode():
        subtable.cmap={cp+0x40 if 0xe100<=cp<0xe120 else cp:name for cp,name in subtable.cmap.items()}
name=f['name']
for record in list(name.names):
    if record.nameID in [1,4,6,16]:
        name.setName({1:'Mirror Nevra',4:'Mirror Nevra Regular',6:'MirrorNevra-Regular',16:'Mirror Nevra'}[record.nameID],record.nameID,record.platformID,record.platEncID,record.langID)
for flavor,ext in [(None,'ttf'),('woff','woff')]:
    f.flavor=flavor
    f.save(root/('mirror-nevra.'+ext))
