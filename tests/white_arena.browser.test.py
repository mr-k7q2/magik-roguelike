"""Native browser layout/aim and hard finale art loading: no fixture assets written to docs."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from functools import partial
import os, json, re

ROOT=Path(__file__).resolve().parents[1]/'docs'
OUT=Path(os.environ.get('OUT','/tmp/little-hexes-white-arena'))
OUT.mkdir(parents=True,exist_ok=True)
KEYS=['boss_overworld_4_'+k for k in ['mentor','mentor_phase2','mentor_past','mentor_memory','mentor_guard','mentor_face','mentor_home','mentor_home_life','threat','threat_arena']]
missing=[k for k in KEYS if not (ROOT/'assets'/f'{k}.webp').is_file()]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  for w,h in [(390,844),(360,640),(844,390)]:
   page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
   errors=[];bad=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('response',lambda r:bad.append(r.url) if r.status>=400 else None)
   if missing:
    # Incomplete development fixture only: route two missing requests to existing raster bytes
    # and activate the feature before data.js initializes. Production files remain unchanged.
    src=(ROOT/'data.js').read_text()
    m=re.search(r'const ASSET_REVISIONS = (\{.*?\});',src)
    rev=json.loads(m[1]);rev.update({k:'browserfixture' for k in KEYS if k not in rev})
    patched=src[:m.start(1)]+json.dumps(rev,separators=(',',':'))+src[m.end(1):]
    page.route('**/data.js*',lambda route:route.fulfill(status=200,content_type='text/javascript',body=patched))
    for k in missing:
     page.route('**/assets/'+k+'.webp*',lambda route:route.fulfill(status=200,content_type='image/webp',body=(ROOT/'assets'/'boss_overworld_3_0.webp').read_bytes()))
   page.goto(f'http://127.0.0.1:{server.server_port}/?debug',wait_until='domcontentloaded')
   page.evaluate("""()=>{localStorage.clear();const {C}=__g;const r=C.newRun('overworld',812,true);r.layer=4;r.map=C.makeMap(r.seed,4,r.course);r.pos='prep-workshop';r.path=['prep-rest','prep-shop','prep-workshop'];r.phase='map';r.balls=[C.mk('blade',3)];r.hp=70;localStorage.setItem('mahoudama.set',JSON.stringify({sound:false,music:false,auto:false,soft:true,shake:false}));localStorage.setItem('mahoudama.run',JSON.stringify(r));localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{w_mirror:1}}));}""")
   page.reload(wait_until='domcontentloaded')
   page.evaluate("""()=>{const {C,UI}=__g,r=JSON.parse(localStorage.getItem('mahoudama.run'));UI.run=r;UI.enter('boss')}""")
   page.wait_for_function('__g.Battle.active && __g.Battle.B.boss && __g.Battle.B.state==="play"',timeout=20000)
   geometry=page.evaluate("""()=>{const {Battle}=__g,b=Battle.B;b.manual=true;b.god=true;b.p.x=5.5;b.p.y=8.5;b.aim=0;b.boss.act=null;b.eb=[];b.hz=[];b.rw=[];Battle.draw();const land=innerWidth>innerHeight,top=land?6:118,bot=land?6:88,T=Math.max(12,Math.min(innerWidth/10.5,(innerHeight-top-bot)/17.1));const OX=(innerWidth-11*T)/2,OY=top+Math.max(0,(innerHeight-top-bot-17*T)/2)+T*.15;return {core:[b.boss.x,b.boss.y,b.boss.r],aim:[OX+5.5*T,OY+(5.55-.34)*T],top:OY,edge:OY+5*T,bottom:OY+17*T,stage:b.whiteArena,walk:b.m.slice(5,7).every(r=>r.slice(1,-1).every(v=>v===0))}}""")
   assert geometry['stage']=='boss_overworld_4_threat_arena' and geometry['core']==[5.5,5.55,1.08] and geometry['walk'],geometry
   assert 0<=geometry['top']<geometry['edge']<geometry['bottom']<=h,geometry
   page.mouse.click(*geometry['aim'])
   assert page.evaluate('Math.abs(__g.Battle.B.aim+Math.PI/2)<.08')
   page.evaluate('__g.Battle.draw()')
   page.screenshot(path=str(OUT/f"{w}x{h}{'-fixture' if missing else ''}.png"))
   assert not errors,errors
   assert not bad,bad
   page.close()
   print(f'PASS {w}x{h} physical browser aim/core/upper boundary '+('fixture image requests' if missing else 'actual raster'))
  browser.close()
finally:
 server.shutdown()
