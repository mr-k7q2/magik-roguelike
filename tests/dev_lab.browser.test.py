"""Real browser entrypoint regression. Run with an installed Chromium: CHROMIUM=/path python tests/dev_lab.browser.test.py"""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from functools import partial
import os
root=Path.cwd()/'docs'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
sv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=sv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{sv.server_port}/?dev=1&debug'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 for w,h in [(390,844),(360,640),(844,390)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded');page.evaluate("""()=>{const r=__g.C.newRun('cave',5551);r.char='yuki';r.balls=[__g.C.mk('ice',3)];r.phase='map';r.hp=51;for(const p of ['mahoudama.','mahoudama.dev.']){localStorage.setItem(p+'run',JSON.stringify(r));localStorage.setItem(p+'meta',JSON.stringify({c:{w_cave:1},tut:true,z:{b_ice:1}}));localStorage.setItem(p+'set',JSON.stringify({soft:true,sound:false,music:false}));}}""")
  page.reload(wait_until='domcontentloaded');page.wait_for_selector('#labEntry')
  snapshot=page.evaluate("()=>JSON.stringify(Object.entries(localStorage).sort())")
  run=page.evaluate("()=>JSON.stringify(__g.UI.run)")
  meta=page.evaluate("()=>JSON.stringify(__g.UI.meta)")
  page.locator('#labEntry').click();page.wait_for_selector('#labMode')
  assert page.locator('#labBomb').is_visible()
  page.locator('#labBomb').select_option('hole');page.locator('#labBombCount').select_option('unlimited')
  assert 'ブラックホール' in page.locator('.lab-bombs .lab-preview').inner_text()
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
  page.locator('#labMode').select_option('secret');page.locator('#labJ').select_option('rootquake');page.locator('#labLv').select_option('10')
  assert '根脈の地鳴り' in page.locator('.lab-panel:not(.lab-bombs) .lab-preview').inner_text()
  page.locator('#labHp').select_option('5000');page.locator('#labCount').select_option('3')
  page.locator('#labStart').click();page.wait_for_function("__g.Battle.active && __g.Battle.B.en.length===3")
  assert page.evaluate("__g.Battle.B.run.balls[0].lv===10 && __g.Battle.B.god && __g.Battle.B.en.every(e=>e.labDummy&&e.max===5000)")
  assert page.locator('#btnBomb').is_visible() and page.locator('#bombNum').inner_text()=='∞'
  page.locator('#btnBomb').click();page.wait_for_function("__g.Battle.B.statBombs>=1 && __g.Battle.B.bombs.some(b=>b.type==='hole')")
  assert page.locator('#bombNum').inner_text()=='∞'
  page.locator('#btnPause').click();page.locator('#labRetry').click();page.wait_for_function("__g.Battle.active && __g.Battle.B.en.length===3")
  page.locator('#btnPause').click();page.locator('#labFinish').click();page.wait_for_selector('#labConfigure')
  page.locator('#labLeave').click();page.wait_for_selector('#labEntry')
  assert page.evaluate("()=>JSON.stringify(Object.entries(localStorage).sort())")==snapshot
  assert page.evaluate("()=>JSON.stringify(__g.UI.run)")==run
  assert page.evaluate("()=>JSON.stringify(__g.UI.meta)")==meta
  assert not errors,errors
  page.goto(f'http://127.0.0.1:{sv.server_port}/?debug',wait_until='domcontentloaded')
  assert page.locator('#labEntry').count()==0
  print(f'PASS {w}x{h} DEV-only entry, exact secret test, retry/end, complete storage isolation')
  page.close()
 browser.close()
sv.shutdown()
