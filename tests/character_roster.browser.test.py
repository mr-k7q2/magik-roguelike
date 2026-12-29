from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from functools import partial
import os
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
sv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path.cwd()/'docs')));Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(390,844),(360,640),(412,780)]:
  g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
  errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
  g.goto(f'http://127.0.0.1:{sv.server_port}/?dev=1&debug',wait_until='domcontentloaded')
  g.wait_for_selector('#devBtn')
  assert g.locator('#devBtn').bounding_box()['y']<40
  assert g.locator('#devBtn').bounding_box()['x']>w/2
  g.evaluate("""()=>{const u=__g.UI;Object.assign(u.meta.c,{w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1});const r=__g.C.configureRun(__g.C.newRun('forest',12),u.meta);u.run=r;u.resume()}""")
  g.wait_for_selector('.ion-card-wrap')
  assert g.locator('.chr').count()==10
  g.locator('.ion-card-wrap').scroll_into_view_if_needed()
  a=g.locator('[data-ch=curse]').bounding_box();q=g.locator('.ion-card-wrap').bounding_box()
  assert abs(a['y']-q['y'])<2 and q['x']>a['x'],(a,q)
  assert g.locator('[data-ch=hoshi] b .true-character-name').count()==1
  assert g.locator('[data-ch=neko] b').inner_text().replace('\n','')==g.evaluate("__g.D.CHARS.find(c=>c.id==='neko').fullName")
  y=g.evaluate("document.querySelector('#screen').scrollTop")
  # Evaluate click to avoid Playwright's own automatic scroll.
  g.evaluate("document.getElementById('ionNormal').click()")
  assert abs(g.evaluate("document.querySelector('#screen').scrollTop")-y)<6
  assert g.locator('[data-ch=ion] .pc').get_attribute('src').find('hero_ion_young')>=0
  g.evaluate("document.getElementById('ionPower').click()")
  assert abs(g.evaluate("document.querySelector('#screen').scrollTop")-y)<6
  assert 'Lv3から' in g.locator('[data-ch=ion] .ctr').inner_text()
  assert not errors,errors
  print('ROSTER PASS',w,h,'scroll',y,'ion row',q['y'])
  g.close()
 g=b.new_page(viewport={'width':390,'height':844})
 g.goto(f'http://127.0.0.1:{sv.server_port}/?debug',wait_until='domcontentloaded')
 g.wait_for_timeout(2400)
 g.evaluate("""()=>{window.timeline=[];let prev='';let start=performance.now();function sample(){const b=document.querySelector('#cast [data-g=blue]'),p=document.querySelector('#cast [data-g=pair]'),t=document.querySelector('#cast [data-g=trio]');if(!b)return;const r=b.querySelector('.broom')?.getBoundingClientRect();const data={t:performance.now()-start,b:b.classList.contains('launched'),p:p.classList.contains('launched'),tr:t.classList.contains('launched'),pose:b.dataset.pose,broom:r?{x:r.x,w:r.width}:null};const key=[data.b,data.p,data.tr,data.pose,!!r].join();if(key!==prev){window.timeline.push(data);prev=key;}requestAnimationFrame(sample);}sample();document.getElementById('nw').click()}""")
 g.wait_for_timeout(2150)
 log=g.evaluate('window.timeline');print('BROOM',log)
 assert any(x['broom'] and x['broom']['x']<0 for x in log)
 assert any(x['p'] and x['tr'] and not x['b'] for x in log)
 assert any(x['pose']=='hero_title_catch_broom' and not x['b'] for x in log)
 assert any(x['b'] for x in log)
 b.close()
sv.shutdown()
