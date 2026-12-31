"""Mobile Chromium entry-point smoke: real original MP3 playback on map and no restart into battle."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
root=Path(__file__).resolve().parents[1]/'docs'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
  for route,dev in [('play/?debug',False),('dev/?dev=1&debug',True)]:
   page=browser.new_page(viewport={'width':393,'height':852},device_scale_factor=2.75,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (Linux; Android 15; Xiaomi 15 Ultra) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36')
   requests=[];errors=[]
   page.on('request',lambda req:requests.append(req.url) if '/audio/musa/' in req.url else None)
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(base+'/'+route,wait_until='domcontentloaded')
   assert page.evaluate('MUS.recordedEnabled && RECORDEDBGM.keys().length===33')
   page.evaluate("""()=>{const b=document.createElement('button');b.id='test-map';b.style='position:fixed;z-index:999999;top:120px;left:40px';b.textContent='Map test';document.body.append(b);
     window.startCount=0;const f=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.loop&&this.loopEnd>0)startCount++;return f.apply(this,a)};
     b.onclick=()=>{b.remove();const {UI,C}=__g;const r=C.newRun('forest',812);r.phase='map';r.balls=[C.mk('fire',2)];const n=C.node(r,C.choices(r)[0]);n.type='battle';window.testNode=n.id;UI.run=r;UI.map()};}""")
   page.locator('#test-map').tap()
   page.wait_for_function("RECORDEDBGM.active==='battle_forest@1'&&MUS.transport.phase==='recorded'",timeout=20000)
   assert len(requests)==1 and '/audio/musa/forest-1-v4-' in requests[0]
   before=page.evaluate("({clock:MUS.pos(),starts:startCount})")
   page.locator('button.nd[data-n="'+page.evaluate('testNode')+'"]').tap()
   page.wait_for_function("Battle.active&&RECORDEDBGM.active==='battle_forest@1'",timeout=15000)
   assert page.evaluate('startCount')==before['starts'] and len(requests)==1
   assert page.evaluate('MUS.pos()')>=before['clock']
   print('PASS',route,'recorded map master and continuous into battle',page.evaluate('RECORDEDBGM.active'),'requests',len(requests),'errors',errors)
   assert not errors,errors
   page.close()
  browser.close()
finally:
 server.shutdown()
