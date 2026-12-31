"""Real Chromium mobile character choice, reward, and fusion result multiplier."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from functools import partial
import os
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
sv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(__file__).resolve().parent.parent/'docs')))
Thread(target=sv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{sv.server_port}/?dev=1&debug'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,640),(390,844),(412,780)]:
  g=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=1)
  errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
  g.goto(url,wait_until='domcontentloaded');g.wait_for_selector('#devBtn')
  g.evaluate("""()=>{const u=__g.UI;Object.assign(u.meta.c,{w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1});u.run=__g.C.configureRun(__g.C.newRun('forest',12),u.meta);u.resume()}""")
  g.wait_for_selector('.ion-card-wrap');assert g.locator('.chr').count()==10
  q=g.locator('.char-affinity-wrap').first;q.locator('.detail-trigger').tap()
  text=g.locator('#detailPopup').inner_text();assert '超得意 +25%' in text and '超苦手 -25%' in text and '得意 +10%' in text and '苦手 -10%' in text
  assert g.locator('#detailPopup .affinity-chip').count()==10
  g.locator('#detailPopup .detail-close').tap();assert g.locator('.chr').count()==10
  g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',7,true);r.balls=[C.mk('split',2),C.mk('rainbow',3)];r.phase='reward';r.reward={gold:0,cards:[{k:'up',i:0,n:1,r:0},{k:'ball',b:'virus',n:1,r:0},{k:'ball',b:'ice',n:1,r:0}]};UI.run=r;UI.reward()}""")
  assert g.locator('.card .orb-affinity-badge').all_text_contents()==['相性・威力125%','相性・威力75%','相性・威力100%']
  g.locator('#bb').tap();g.locator('#modal button.ball').nth(0).tap();g.locator('#modal button.ball').nth(1).tap()
  badge=g.locator('#mixPreview .orb-affinity-badge');assert badge.inner_text()=='相性・威力137.5%'
  a=g.locator('#mixPreview').bounding_box();q=badge.bounding_box();assert q['y']+q['height']<=a['y']+a['height']+.5,(a,q)
  assert not errs,errs
  print('PASS',w,h,'all 10 affinities in popup, 3 reward modifiers, actual synthesis preview 137.5%; badge visible')
  g.close()
 b.close()
sv.shutdown()
