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
    contour=left+right[::-1];p.moveTo(contour[0]);[p.lineTo(q) for q in contour[1:]];p.closePath()
# A-Z excluding I, plus a dedicated ON form (existing outer2) and six unspoken marks.
# Each entry consists of one or two main gestures and a set of suspended dots.
forms=[
 ( [[(220,160),(151,374),(210,670),(480,830),(680,680),(616,517)],[(310,350),(540,438),(723,310)]], [(470,590,39)] ), # a
 ( [[(430,840),(269,737),(275,485),(631,418),(662,251),(448,152),(218,260)],[(383,635),(575,712),(716,593)]], [] ), # b
 ( [[(738,755),(463,821),(210,600),(202,325),(416,151),(714,263)]], [(515,468,54)] ), # c
 ( [[(210,806),(363,696),(462,464),(400,230),(230,178)],[(476,588),(655,652),(717,440),(601,275)]], [] ), # d
 ( [[(676,787),(439,834),(204,659),(307,477),(584,438),(671,253),(455,137),(203,285)]], [(704,545,32)] ), # e
 ( [[(635,837),(388,715),(320,463),(379,190)],[(178,520),(405,580),(677,460)]], [] ), # f
 ( [[(678,775),(440,838),(230,660),(235,418),(412,345),(604,500),(704,393),(641,188),(401,144)]], [] ), # g
 ( [[(223,824),(289,612),(238,338),(295,154)],[(295,515),(522,677),(681,576),(658,314),(712,182)]], [(720,796,32)] ), # h
 ( [[(610,824),(550,583),(432,397),(299,245),(204,330)],[(300,246),(433,138),(627,230)]], [(370,740,47)] ), # j
 ( [[(236,807),(277,558),(238,340),(344,147)],[(286,470),(535,753),(704,758)],[(288,462),(558,317),(723,174)]], [] ), # k
 ( [[(444,835),(312,638),(290,396),(462,196),(715,253)]], [(615,490,42)] ), # l
 ( [[(160,160),(178,545),(312,771),(415,534),(512,770),(680,566),(688,166)]], [] ), # m
 ( [[(200,147),(237,610),(330,772),(520,592),(665,286),(712,162)],[(446,777),(658,794),(720,646)]], [] ), # n
 ( [[(453,835),(202,705),(163,449),(319,165),(576,151),(731,407),(664,682),(453,835)]], [(450,484,38)] ), # o
 ( [[(246,142),(264,699),(419,826),(672,709),(630,466),(371,406)]], [(710,273,35)] ), # p
 ( [[(650,737),(418,835),(208,669),(202,412),(416,236),(618,342)],[(465,438),(631,253),(737,148)]], [] ), # q
 ( [[(210,163),(300,512),(423,763),(633,790),(710,650)],[(358,455),(611,390),(721,171)]], [(533,540,38)] ), # r
 ( [[(700,785),(452,828),(239,689),(295,529),(621,426),(675,237),(450,144),(220,259)]], [] ), # s
 ( [[(447,843),(422,567),(425,290),(594,167)],[(173,629),(445,672),(717,600)]], [(235,200,34)] ), # t
 ( [[(204,814),(210,525),(295,247),(460,153),(620,247),(680,591),(711,815)]], [(457,412,45)] ), # u
 ( [[(160,806),(315,599),(422,253),(515,166),(598,343),(723,766)]], [] ), # v
 ( [[(160,767),(237,413),(358,159),(456,383),(554,160),(690,437),(735,756)]], [(447,680,40)] ), # w
 ( [[(186,813),(383,610),(462,463),(684,167)],[(701,808),(540,599),(382,360),(207,167)]], [] ), # x
 ( [[(184,830),(320,627),(446,456),(505,242),(405,145)],[(704,830),(583,628),(446,456)]], [] ), # y
 ( [[(192,756),(421,838),(679,720),(483,477),(233,222),(466,144),(706,205)]], [(609,493,37)] ), # z
 # E21C...E221 silent existence marks: more compact, symmetrical and separated from phonetic letters.
 ( [[(185,458),(322,699),(449,804),(577,699),(714,458)],[(185,448),(322,207),(449,101),(577,207),(714,448)]], [(449,452,66)] ),
 ( [[(190,710),(407,529),(680,710)],[(190,242),(407,423),(680,242)]], [(407,818,33),(407,137,33)] ),
 ( [[(159,484),(332,727),(632,732),(724,519)],[(159,466),(332,223),(632,218),(724,433)]], [(472,470,53)] ),
 ( [[(422,837),(279,635),(425,478),(573,635),(422,837)],[(425,475),(573,315),(425,115),(277,315),(425,475)]], [] ),
 ( [[(190,702),(397,827),(650,704),(722,478)],[(190,250),(397,127),(650,250),(722,478)],[(254,474),(505,474)]], [] ),
 ( [[(165,477),(313,722),(541,722),(718,477),(541,232),(313,232),(165,477)]], [(425,475,70),(425,835,31),(425,118,31)] ),
]
assert len(forms)==31
# The key is a transcription convention, not a Latin lookalike. Turn the gestures
# into an independent writing system with asymmetric orientations and separated terminals.
angles=[-38,54,-62,33,67,-48,39,-71,53,-32,62,-43,76,-28,48,-61,36,69,-52,42,-74,58,-31,64,-46]
for idx,(gestures,dots) in enumerate(forms,3):
 if idx<=27:
  j=idx-3;ang=math.radians(angles[j]);cs,sn=math.cos(ang),math.sin(ang);mirror=-1 if j%4==1 else 1
  def T(q):
   x,y=(q[0]-445)*mirror,q[1]-480;return (round(425+.81*(cs*x-sn*y)),round(480+.81*(sn*x+cs*y)))
  gestures=[[T(q) for q in g] for g in gestures];dots=[(*T((x,y)),round(r*.8)) for x,y,r in dots]
  if not dots:
   candidates=[(115,720),(720,740),(730,210),(115,200),(425,870),(425,100)]
   flat=[q for g in gestures for q in g];x,y=max(candidates,key=lambda q:min(math.hypot(q[0]-v[0],q[1]-v[1]) for v in flat));dots=[(x,y,34)]
 def draw(p,gestures=gestures,dots=dots,idx=idx):
  for q in gestures:stroke(p,q,87 if idx>=28 else 105)
  for x,y,r in dots:disk(p,x,y,r)
 glyphs[f'outer{idx}']=make(draw)
for n,f in [('.notdef',lambda p:None),('space',lambda p:None),('outer0',g0),('outer1',g1),('outer2',g2)]:glyphs[n]=make(f)
fb.setupGlyf(glyphs);fb.setupHorizontalMetrics({n:(850 if n not in ('.notdef','space') else 350,0) for n in names});fb.setupHorizontalHeader(ascent=930,descent=-120);fb.setupNameTable({'familyName':'Outside Script','styleName':'Regular','uniqueFontIdentifier':'LittleHexesOutsideScript1','fullName':'Outside Script Regular','psName':'OutsideScript-Regular'});fb.setupOS2(sTypoAscender=930,sTypoDescender=-120,usWinAscent=930,usWinDescent=120);fb.setupPost();fb.setupMaxp();fb.save(out/'outside-script.ttf');font=TTFont(out/'outside-script.ttf');font.flavor='woff';font.save(out/'outside-script.woff')
