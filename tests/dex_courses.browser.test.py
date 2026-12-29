from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from pathlib import Path
import os
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
sv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(__file__).resolve().parent.parent/'docs')))
Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for w,h in [(360,640),(390,844)]:
        page=browser.new_page(viewport={'width':w,'height':h})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{sv.server_port}/?debug',wait_until='domcontentloaded')
        page.evaluate("()=>{__g.UI.meta.z={en_forest_shot:1,en_cave_shot:1,[D.BL.forest[0][0].img]:1,[D.BL.cave[0][0].img]:1};__g.UI.dex(0,'all')}")
        picker=page.locator('#dexCourse');assert picker.is_visible()
        b=picker.bounding_box();assert b['x']>=0 and b['x']+b['width']<=w
        assert page.locator('.dh').first.inner_text().startswith('森')
        assert page.locator('.dh').count()==2
        assert picker.locator('option[value=mirror],option[value=overworld]').count()==0
        assert page.locator('.dx.no').count()==0
        picker.select_option('cave')
        assert page.locator('.dh').count()==1 and page.locator('.dh').inner_text().startswith('洞窟')
        entry=page.locator('[data-k="en_cave_shot"]');assert entry.count()==1
        entry.click();assert page.locator('.dxbig').is_visible();page.locator('#mClose').click()
        page.get_by_role('tab',name='ボス',exact=False).click()
        assert picker.input_value()=='cave' and page.locator('.dh').count()==1
        picker.select_option('all')
        assert page.locator('.dh').count()==2
        page.goto(f'http://127.0.0.1:{sv.server_port}/?dev=1&debug',wait_until='domcontentloaded')
        page.evaluate("()=>__g.UI.dex(0,'all')")
        assert page.locator('#dexCourse option[value=mirror]').count()==1
        assert page.locator('#dexCourse option[value=overworld]').count()==1
        assert not errors,errors
        print(f'OK mobile {w}×{h}: course picker, detail, cross-tab filter, all bosses')
        page.close()
    browser.close()
sv.shutdown()
