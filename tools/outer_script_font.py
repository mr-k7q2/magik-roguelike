#!/usr/bin/env python3
"""Original curved Outside script: base letters, ON ligature and silent existential marks."""
from pathlib import Path
import math
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
out=Path(__file__).resolve().parent.parent/'docs/font'
fb=FontBuilder(1000,isTTF=True);names=['.notdef','space']+[f'outer{k}' for k in range(34)];fb.setupGlyphOrder(names);fb.setupCharacterMap({32:'space',**{0xE200+k:f'outer{k}' for k in range(34)}});glyphs={}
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

# Smooth tapered single-stroke outlines. Each letter has a distinctive silhouette;
# repeated families of loops, forks and detached dots are intentional features of the script.
def stroke(p,pts,width=93):
    pts=[tuple(q) for q in pts];path=[]
    arr=[pts[0]]+pts+[pts[-1]]
    for i in range(1,len(arr)-2):
        P0,P1,P2,P3=arr[i-1:i+3]
        for k in range(13):
            t=k/13;t2=t*t;t3=t2*t
            path.append(tuple(.5*((2*P1[j])+(-P0[j]+P2[j])*t+(2*P0[j]-5*P1[j]+4*P2[j]-P3[j])*t2+(-P0[j]+3*P1[j]-3*P2[j]+P3[j])*t3) for j in (0,1)))
    path.append(pts[-1]);left=[];right=[]
    for i,(x,y) in enumerate(path):
        a=path[max(i-1,0)];b=path[min(i+1,len(path)-1)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;u=i/(len(path)-1);half=width*.5*(.22+.78*min(1,math.sin(math.pi*u)*3))
        left.append((round(x-dy/l*half),round(y+dx/l*half)));right.append((round(x+dy/l*half),round(y-dx/l*half)))
    contour=(left+right[::-1])[::-1];p.moveTo(contour[0]);[p.lineTo(q) for q in contour[1:]];p.closePath()
# Independent syllabic signs. Design is formed from solid strokes, closed counters,
# open mouths, shifting widths and irregular baselines, not dot-and-line substitutions.
def oval(p,x,y,rx,ry,reverse=False):
    if not reverse:cmd=[('M',(x+rx,y)),('Q',(x+rx,y+ry),(x,y+ry)),('Q',(x-rx,y+ry),(x-rx,y)),('Q',(x-rx,y-ry),(x,y-ry)),('Q',(x+rx,y-ry),(x+rx,y)),('Z',)]
    else:cmd=[('M',(x+rx,y)),('Q',(x+rx,y-ry),(x,y-ry)),('Q',(x-rx,y-ry),(x-rx,y)),('Q',(x-rx,y+ry),(x,y+ry)),('Q',(x+rx,y+ry),(x+rx,y)),('Z',)]
    shape(p,cmd)
def ring(p,x,y,rx,ry,ix,iy):oval(p,x,y,rx,ry);oval(p,x,y,ix,iy,True)
def poly(p,pts):p.moveTo(pts[0]);[p.lineTo(q) for q in pts[1:]];p.closePath()
def gest(p,*seqs):
    for width,path in seqs:stroke(p,path,width)
# These glyphs are hand-specified independently. 25 original syllable signs, then six marks.
def n3(p):
 shape(p,[('M',(143,764)),('Q',(624,902),(721,600)),('Q',(783,327),(459,166)),('Q',(110,137),(121,437)),('Q',(137,627),(336,664)),('Q',(202,512),(275,367)),('Q',(363,221),(525,357)),('Q',(680,551),(470,667)),('L',(143,764)),('Z',)])
def n4(p):
 gest(p,(169,[(333,821),(232,637),(282,431),(495,340),(658,173)]),(110,[(325,575),(570,718),(688,581)]));poly(p,[(576,177),(746,140),(665,310)])
def n5(p):
 ring(p,420,496,319,196,170,83);gest(p,(137,[(250,350),(201,238),(366,198),(596,241)]));
def n6(p):
 shape(p,[('M',(116,202)),('Q',(192,387),(355,450)),('L',(609,817)),('Q',(642,567),(474,424)),('Q',(576,337),(710,328)),('L',(659,165)),('Q',(395,208),(308,345)),('Q',(212,293),(116,202)),('Z',)])
def n7(p):
 ring(p,429,527,188,315,78,171);gest(p,(108,[(270,276),(165,179),(352,145),(601,240)]));
def n8(p):
 shape(p,[('M',(137,619)),('Q',(242,877),(642,765)),('Q',(792,699),(682,524)),('Q',(604,449),(493,445)),('L',(452,158)),('Q',(267,219),(315,451)),('Q',(114,441),(137,619)),('Z',)]);oval(p,440,650,121,69,False)
def n9(p):
 ring(p,322,601,214,196,91,70);gest(p,(157,[(425,454),(658,469),(691,280),(508,150),(292,257)]));poly(p,[(524,137),(719,132),(673,269)])
def n10(p):
 shape(p,[('M',(122,475)),('Q',(100,775),(346,824)),('Q',(535,845),(582,649)),('Q',(736,614),(749,450)),('Q',(763,160),(488,137)),('Q',(316,124),(256,318)),('Q',(131,326),(122,475)),('Z',)]);oval(p,329,612,90,104,False);oval(p,527,351,92,106,False)
def n11(p):
 gest(p,(158,[(152,805),(386,701),(686,798)]),(144,[(197,572),(360,445),(566,482),(725,343)]),(104,[(353,446),(278,256),(363,155)]));
def n12(p):
 ring(p,432,550,276,243,138,120);gest(p,(137,[(570,407),(636,257),(558,149),(427,197)]));
def n13(p):
 shape(p,[('M',(422,850)),('Q',(725,706),(689,443)),('Q',(650,192),(428,123)),('Q',(183,183),(176,447)),('Q',(165,714),(422,850)),('Z',)]);oval(p,435,510,98,149,False);gest(p,(90,[(199,528),(124,337),(210,202)]))
def n14(p):
 gest(p,(146,[(139,272),(309,265),(427,419),(392,680),(600,817),(736,771)]),(126,[(412,434),(606,494),(738,433)]));
def n15(p):
 shape(p,[('M',(171,762)),('Q',(612,894),(697,630)),('Q',(753,461),(541,429)),('Q',(392,418),(427,244)),('L',(289,146)),('Q',(89,327),(264,512)),('Q',(372,633),(171,762)),('Z',)]);oval(p,529,638,95,69,False)
def n16(p):
 gest(p,(126,[(425,853),(250,693),(240,423),(436,213),(651,408),(629,675),(425,853)]),(136,[(430,797),(431,173)]));
def n17(p):
 shape(p,[('M',(110,352)),('Q',(120,668),(389,782)),('Q',(680,907),(752,647)),('Q',(701,486),(498,479)),('Q',(690,335),(604,158)),('Q',(354,246),(395,466)),('Q',(214,513),(243,345)),('Z',)])
def n18(p):
 ring(p,417,478,298,302,168,155);gest(p,(94,[(210,396),(420,560),(638,416)]));
def n19(p):
 gest(p,(161,[(214,825),(223,528),(414,289),(730,223)]),(141,[(216,720),(459,703),(662,534),(621,385)]));
def n20(p):
 shape(p,[('M',(98,759)),('Q',(240,840),(376,696)),('Q',(522,837),(744,767)),('Q',(659,488),(520,388)),('L',(709,216)),('L',(522,130)),('Q',(360,229),(353,416)),('Q',(184,483),(98,759)),('Z',)]);oval(p,431,540,64,82,False)
def n21(p):
 ring(p,305,631,176,228,77,105);ring(p,558,266,234,131,99,51);gest(p,(132,[(412,470),(571,491),(681,400),(597,332)]));
def n22(p):
 ring(p,464,618,278,170,143,68);gest(p,(145,[(211,543),(220,335),(411,173),(666,247)]),(107,[(362,483),(494,368),(696,403)]));
def n23(p):
 shape(p,[('M',(237,851)),('L',(402,705)),('Q',(490,620),(425,496)),('Q',(345,378),(505,275)),('L',(697,200)),('L',(602,122)),('Q',(225,192),(284,464)),('Q',(391,693),(148,734)),('Z',)])
def n24(p):
 ring(p,413,498,322,190,161,70);gest(p,(142,[(424,705),(455,531),(435,328),(368,142)]));
def n25(p):
 gest(p,(150,[(214,798),(257,560),(445,405),(733,509)]),(141,[(444,405),(561,243),(418,140)]),(110,[(307,572),(597,741),(685,675)]));
def n26(p):
 shape(p,[('M',(145,632)),('Q',(160,827),(413,799)),('Q',(642,768),(732,556)),('Q',(720,444),(564,439)),('Q',(743,262),(537,141)),('Q',(242,113),(257,352)),('L',(110,380)),('Z',)]);oval(p,419,628,119,58,False);oval(p,481,284,88,71,False)
def n27(p):
 shape(p,[('M',(116,277)),('Q',(292,425),(304,798)),('Q',(429,767),(455,481)),('Q',(684,698),(752,521)),('Q',(618,408),(537,169)),('L',(401,255)),('Q',(241,157),(116,277)),('Z',)]);oval(p,460,405,45,66,False)
# Six marks are seal-like and visually distinct. Keep existing Ion existential sign.
def n28(p):
 poly(p,[(430,851),(740,485),(430,116),(120,485)]);poly(p,[(430,663),(281,485),(430,305),(580,485)]);
def n29(p):
 ring(p,310,515,195,246,86,126);ring(p,567,515,195,246,86,126);gest(p,(115,[(318,281),(432,163),(560,281)]));
def n30(p):
 shape(p,[('M',(120,810)),('L',(735,810)),('L',(735,695)),('Q',(565,568),(519,474)),('Q',(572,345),(735,220)),('L',(735,142)),('L',(120,142)),('L',(120,220)),('Q',(281,346),(334,474)),('Q',(286,568),(120,695)),('Z',)]);poly(p,[(283,682),(572,682),(429,523)][::-1]);poly(p,[(283,266),(429,425),(572,266)][::-1]);
def n31(p):
 shape(p,[('M',(125,724)),('Q',(300,872),(561,765)),('Q',(738,683),(690,546)),('L',(490,538)),('Q',(576,639),(422,654)),('Q',(233,618),(269,464)),('Q',(316,279),(718,302)),('L',(702,171)),('Q',(158,113),(132,432)),('Z',)]);
def n32(p):
 shape(p,[('M',(127,478)),('Q',(312,770),(460,815)),('Q',(633,761),(743,478)),('Q',(637,224),(465,140)),('Q',(278,234),(127,478)),('Z',)]);oval(p,436,478,167,139,False);poly(p,[(356,476),(436,555),(521,476),(436,396)]);
def n33(p):
 shape(p,[('M',(105,825)),('Q',(555,881),(734,603)),('Q',(794,397),(592,231)),('L',(382,126)),('L',(201,282)),('Q',(378,405),(367,561)),('Q',(326,694),(105,825)),('Z',)]);oval(p,538,575,81,102,False)
new_glyphs=[n3,n4,n5,n6,n7,n8,n9,n10,n11,n12,n13,n14,n15,n16,n17,n18,n19,n20,n21,n22,n23,n24,n25,n26,n27,n28,n29,n30,n31,n32,n33]
assert len(new_glyphs)==31
for idx,draw in enumerate(new_glyphs,3):glyphs[f'outer{idx}']=make(draw)
for n,f in [('.notdef',lambda p:None),('space',lambda p:None),('outer0',g0),('outer1',g1),('outer2',g2)]:glyphs[n]=make(f)
fb.setupGlyf(glyphs);fb.setupHorizontalMetrics({n:(850 if n not in ('.notdef','space') else 350,0) for n in names});fb.setupHorizontalHeader(ascent=930,descent=-120);fb.setupNameTable({'familyName':'Outside Script','styleName':'Regular','uniqueFontIdentifier':'LittleHexesOutsideScript1','fullName':'Outside Script Regular','psName':'OutsideScript-Regular'});fb.setupOS2(sTypoAscender=930,sTypoDescender=-120,usWinAscent=930,usWinDescent=120);fb.setupPost();fb.setupMaxp();fb.save(out/'outside-script.ttf');font=TTFont(out/'outside-script.ttf');font.flavor='woff';font.save(out/'outside-script.woff')
