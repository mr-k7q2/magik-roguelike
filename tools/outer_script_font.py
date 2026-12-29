#!/usr/bin/env python3
"""Three original, deliberately non-Nevra logograms; the only known name is Ion."""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
out=Path(__file__).resolve().parent.parent/'docs/font'
fb=FontBuilder(1000,isTTF=True);names=['.notdef','space','outer0','outer1','outer2'];fb.setupGlyphOrder(names);fb.setupCharacterMap({32:'space',0xE200:'outer0',0xE201:'outer1',0xE202:'outer2'});glyphs={}
def make(fn):
 p=TTGlyphPen(None);fn(p);return p.glyph()
def shape(p,cmds):
 for c,*args in cmds:
  {'M':p.moveTo,'L':p.lineTo,'Q':p.qCurveTo,'Z':p.closePath}[c](*args)
def disk(p,x,y,r):
 shape(p,[('M',(x+r,y)),('Q',(x+r,y+r),(x,y+r)),('Q',(x-r,y+r),(x-r,y)),('Q',(x-r,y-r),(x,y-r)),('Q',(x+r,y-r),(x+r,y)),('Z',)])
def g0(p):
 # An open shell: it turns inward but ends in a suspended point.
 shape(p,[('M',(620,840)),('Q',(130,785),(125,428)),('Q',(126,155),(420,126)),('Q',(590,110),(678,283)),('L',(586,255)),('Q',(541,218),(438,222)),('Q',(259,240),(262,440)),('Q',(265,650),(528,723)),('L',(620,840)),('Z',)])
 shape(p,[('M',(455,615)),('Q',(738,631),(737,413)),('Q',(730,322),(660,303)),('Q',(654,440),(555,487)),('L',(455,615)),('Z',)])
 disk(p,422,430,48)
def g1(p):
 # Two separate curved walls surround a central suspended mark.
 shape(p,[('M',(125,536)),('Q',(245,860),(512,839)),('Q',(689,816),(738,640)),('Q',(649,736),(505,734)),('Q',(301,728),(209,449)),('L',(125,536)),('Z',)])
 shape(p,[('M',(751,343)),('Q',(637,104),(378,115)),('Q',(190,130),(127,315)),('Q',(229,213),(392,220)),('Q',(575,233),(667,445)),('L',(751,343)),('Z',)])
 shape(p,[('M',(392,349)),('Q',(318,444),(435,541)),('Q',(548,465),(481,357)),('Q',(438,320),(392,349)),('Z',)])
def g2(p):
 # A vertical thread crosses a wide turning curl with two separated terminals.
 shape(p,[('M',(500,849)),('Q',(490,679),(355,588)),('Q',(159,455),(185,304)),('Q',(195,172),(374,150)),('Q',(579,126),(669,345)),('Q',(715,490),(585,534)),('Q',(531,544),(489,511)),('Q',(625,492),(563,358)),('Q',(503,242),(415,251)),('Q',(287,256),(288,345)),('Q',(284,430),(430,518)),('Q',(589,627),(600,777)),('L',(500,849)),('Z',)])
 disk(p,660,668,47);disk(p,735,565,32)
for n,f in [('.notdef',lambda p:None),('space',lambda p:None),('outer0',g0),('outer1',g1),('outer2',g2)]:glyphs[n]=make(f)
fb.setupGlyf(glyphs);fb.setupHorizontalMetrics({n:(850 if n not in ('.notdef','space') else 350,0) for n in names});fb.setupHorizontalHeader(ascent=930,descent=-120);fb.setupNameTable({'familyName':'Outside Script','styleName':'Regular','uniqueFontIdentifier':'LittleHexesOutsideScript1','fullName':'Outside Script Regular','psName':'OutsideScript-Regular'});fb.setupOS2(sTypoAscender=930,sTypoDescender=-120,usWinAscent=930,usWinDescent=120);fb.setupPost();fb.setupMaxp();fb.save(out/'outside-script.ttf');font=TTFont(out/'outside-script.ttf');font.flavor='woff';font.save(out/'outside-script.woff')
