"""Actual final-boss end route, three screen sizes, reduced motion, navigation, native WebAudio render."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from functools import partial
import os, json, base64, subprocess
ROOT=Path.cwd()/'docs'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
sv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=sv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{sv.server_port}/?debug'
out=Path(os.environ.get('OUT','../grand-clear-proof'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 for w,h,course,soft in [(390,844,'forest',False),(360,640,'mirror',True),(844,390,'overworld',False)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,reduced_motion='reduce' if soft else 'no-preference')
  errors=[];missing=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:missing.append(r.url) if r.status>=400 else None)
  page.goto(URL,wait_until='domcontentloaded')
  page.evaluate("""({course,soft})=>{localStorage.clear();const {C,D}=__g;
   const seeds={forest:[],mirror:['forest','cave','desert','glacier','volcano','space'],overworld:['forest','cave','desert','glacier','volcano','space','mirror']};
   const cs=Object.fromEntries(seeds[course].map(k=>['w_'+k,1]));
   if(course!=='forest')cs.boss_mirror_1=1;
   localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:cs}));
   localStorage.setItem('mahoudama.set',JSON.stringify({soft,sound:false,music:false,auto:false,shake:true}));}""",{'course':course,'soft':soft})
  page.reload(wait_until='domcontentloaded')
  page.evaluate("""course=>{const {C,D,UI}=__g,r=C.newRun(course,444,true);r.char='goggle';r.layer=C.finalLayer(course);r.map=C.makeMap(r.seed,r.layer,course);if(r.layer===4){r.pos='prep-workshop';r.path=['prep-rest','prep-shop','prep-workshop'];}r.balls=[C.mk('fire',4,r),C.mk('sat',3,r)];r.hp=65;r.kills=150;r.time=632;r.combo=246;r.got=[['kill',1],['fuse',1]];
   const log={};C.recordDamage(log,C.ballStat(r.balls[0]),87211);C.recordDamage(log,C.ballStat(r.balls[1]),24117);r.weaponStats=log;r.fightStats={taken:20,bombs:3,dodges:10};UI.run=r;UI.enter('boss');}""",course)
  page.wait_for_function('__g.Battle.active&&__g.Battle.B.boss',timeout=18000)
  page.evaluate('__g.Battle.force(true)')
  page.wait_for_selector('.grand-clear',timeout=18000)
  assert page.evaluate("__g.UI.run===null && localStorage.getItem('mahoudama.run')===null")
  assert page.evaluate("localStorage.getItem('mahoudama.meta').includes('w_'+%s)"%json.dumps(course))
  assert page.locator('h1').inner_text().endswith({'forest':'森を抜けた','mirror':'鏡を越えた','overworld':'境界の先へ'}[course])
  assert page.locator('.grand-bigword').inner_text().replace('\n','')=={'forest':'森を抜けた','mirror':'鏡を越えた','overworld':'境界の先へ'}[course]
  assert page.locator('#grandDetailsBtn').inner_text().startswith('旅の記録を見る')
  assert page.locator('#a').inner_text()=='次の旅へ'
  assert page.locator('.party-member').count()==page.evaluate("D.CHARS.filter(c=>c.id!=='goggle'&&C.charUnlocked(__g.UI.meta,c.id)).length")
  assert page.locator('.grand-sequence' if not soft else '.grand-settled').count()==1
  assert page.locator('.grand-trophy img').get_attribute('src').endswith('ic_trophy.webp')
  assert page.locator('.weapon-results').inner_text().find('111,328')!=-1
  assert page.locator('.grand-verdict').inner_text().find('高難易度')!=-1
  assert page.locator('#a').is_enabled() and page.locator('#b').is_enabled()
  if course=='mirror': assert '外界' in page.locator('.unlock').inner_text() or 'オーバーワールド' in page.locator('.unlock').inner_text()
  if course=='overworld': assert '新しい仲間！' in page.locator('.story-unlock').inner_text()
  if not soft:
   assert page.locator('#grandSkip').is_enabled()
   page.wait_for_timeout(470)
   page.screenshot(path=str(out/f'{w}x{h}-clay-letters.png'))
   page.wait_for_timeout(1650)
   page.screenshot(path=str(out/f'{w}x{h}-clay-crest.png'))
  else:
   assert page.locator('#grandSkip').count()==0
   assert page.evaluate("getComputedStyle(document.querySelector('.grand-reveal')).display==='none'")
  if not soft: page.wait_for_timeout(1500)
  # No viewport clipping of the main stage, trophy, or the initial keyboard focus target.
  stage=page.locator('.victory-party').bounding_box()
  assert stage['x']>=-1 and stage['x']+stage['width']<=w+1,stage
  tb=page.locator('.grand-trophy').bounding_box()
  assert tb['y']>=stage['y'] and tb['y']+tb['height']<stage['y']+stage['height'],tb
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  if soft:
   assert page.evaluate("getComputedStyle(document.querySelector('.victory-hero')).animationName==='none'")
  page.screenshot(path=str(out/f'{w}x{h}-celebration.png'))
  if w==390:
   page.wait_for_timeout(5600)
   page.screenshot(path=str(out/'390x844-grand-fanfare.png'))
   # Real Web Audio rendering, no third-party audio or externally sourced music.
   data=page.evaluate("""async()=>{MUS.form=true;const a=await MUS.render('clear',17),N=a.length,b=new ArrayBuffer(44+N*4),d=new DataView(b),s=(p,x)=>{for(let i=0;i<x.length;i++)d.setUint8(p+i,x.charCodeAt(i))};
    s(0,'RIFF');d.setUint32(4,b.byteLength-8,true);s(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,2,true);d.setUint32(24,a.sampleRate,true);d.setUint32(28,a.sampleRate*4,true);d.setUint16(32,4,true);d.setUint16(34,16,true);s(36,'data');d.setUint32(40,N*4,true);
    let peak=0,clip=0;for(let c=0;c<2;c++){const q=a.getChannelData(c);for(let i=0;i<N;i++){peak=Math.max(peak,Math.abs(q[i]));if(Math.abs(q[i])>=1)clip++;d.setInt16(44+i*4+c*2,Math.max(-32768,Math.min(32767,Math.round(q[i]*32767))),true);}}
    const u=new Uint8Array(b),parts=[];for(let i=0;i<u.length;i+=16384)parts.push(String.fromCharCode(...u.subarray(i,i+16384)));return {wav:btoa(parts.join('')),peak,clip,sec:a.duration};}""")
   assert data['clip']==0 and -24<20*__import__('math').log10(data['peak'])<0,data
   (out/'course-clear-fanfare.wav').write_bytes(base64.b64decode(data.pop('wav')))
   print('Audio:',json.dumps(data))
  if not soft:
   page.locator('#grandSkip').click()
   assert page.locator('.grand-settled').count()==1
   assert page.evaluate("getComputedStyle(document.querySelector('.grand-reveal')).display==='none'&&FX.n===0")
   assert not page.locator('#grandSkip').is_visible()
  page.locator('#grandDetailsBtn').click()
  page.wait_for_timeout(700)
  assert page.evaluate("document.getElementById('screen').scrollTop>100")
  page.screenshot(path=str(out/f'{w}x{h}-result.png'))
  page.locator('#b').click();page.wait_for_selector('#saveSelect')
  assert page.locator('.grand-clear').count()==0
  assert page.evaluate("FX.n===0")
  assert not errors,errors
  assert not missing,missing
  print(json.dumps({'viewport':[w,h],'course':course,'motionReduced':soft,'stage':stage,'pageErrors':errors,'save':'completed','resultNavigation':'OK'},ensure_ascii=False))
  page.close()
 browser.close()
sv.shutdown()
