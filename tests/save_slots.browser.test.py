from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from functools import partial
import os, json
root=Path(os.getcwd())/'docs'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
sv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)));Thread(target=sv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{sv.server_port}/?debug'
out=Path('../save-slots-qa')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 for w,h in [(390,844),(360,640),(844,390)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded');page.evaluate("""()=>{
   localStorage.clear();const r=__g.C.newRun('cave',222);r.char='yuki';r.balls=[__g.C.mk('ice',3)];r.phase='map';r.hp=51;
   localStorage.setItem('mahoudama.run',JSON.stringify(r));
   localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{w_forest:1,w_cave:2},perks:['w_cave'],ascension:['hp'],z:{b_ice:1}}));
   localStorage.setItem('mahoudama.set',JSON.stringify({soft:true,sound:false,music:false}));
   }""")
  page.reload(wait_until='domcontentloaded');page.wait_for_selector('#saveSelect',timeout=15000);page.wait_for_timeout(600)
  assert page.locator('#saveSelect').inner_text().startswith('セーブデータ 1')
  box=page.locator('#saveSelect').bounding_box();assert box['y']>=0 and box['y']+box['height']<=h and box['x']+box['width']<=w,box
  page.screenshot(path=str(out/f'{w}x{h}-title.png'))
  page.locator('#saveSelect').click();page.wait_for_selector('#modal .save-slot:visible')
  assert page.locator('.save-slot').count()==3
  boxes=[page.locator('.save-slot').nth(i).bounding_box() for i in range(3)]
  assert all(x['width']>65 and x['height']>90 and x['x']+x['width']<=w for x in boxes),boxes
  page.screenshot(path=str(out/f'{w}x{h}-slots.png'))
  page.locator('.save-slot[data-slot="2"]').click();page.wait_for_selector('#saveSelect');assert page.evaluate('__g.UI.slot')==2
  assert page.evaluate('__g.UI.run===null&&__g.C.opened(__g.UI.meta)===1')
  page.reload(wait_until='domcontentloaded');page.wait_for_selector('#saveSelect');assert page.evaluate('__g.UI.slot')==2
  assert 'セーブデータ 2' in page.locator('#saveSelect').inner_text()
  page.locator('#saveSelect').click();page.locator('.save-slot[data-slot="1"]').click();page.wait_for_selector('#saveSelect');assert page.evaluate('__g.UI.run.hp')==51
  assert page.evaluate('__g.UI.meta.c.w_cave')==2
  assert not errors,errors
  print(json.dumps({'size':[w,h],'selector':box,'slot_cards':boxes,'page_errors':errors,'persisted_slot':2,'legacy_retained':True},ensure_ascii=False))
  page.close()
 browser.close()
sv.shutdown()
