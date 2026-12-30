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
    for width,height in [(360,640),(390,844)]:
        p=browser.new_page(viewport={'width':width,'height':height});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(f'http://127.0.0.1:{sv.server_port}/?debug',wait_until='domcontentloaded')
        p.evaluate("()=>{__g.UI.meta.z={en_desert_shot:1};__g.UI.dex(0)}")
        assert p.get_by_role('tab',name='ステージギミック',exact=False).count()==0
        p.evaluate("()=>{Object.assign(__g.UI.meta.z,{sg_desert_current:1,sg_glacier_slide:1,sg_glacier_fissure:1});__g.UI.dex(0)}")
        p.get_by_role('tab',name='ステージギミック',exact=False).click()
        assert p.locator('.dh').count()==2
        picker=p.locator('#dexCourse');assert picker.is_visible()
        box=picker.bounding_box();assert box['x']>=0 and box['x']+box['width']<=width
        assert picker.locator('option[value=overworld],option[value=space]').count()==0
        picker.select_option('glacier')
        assert p.locator('.dx').count()==2
        card=p.locator('[data-k=sg_glacier_slide]');card.scroll_into_view_if_needed()
        p.wait_for_function("()=>document.querySelector('[data-k=sg_glacier_slide] img').naturalWidth===256")
        card.click()
        assert p.locator('#modal').inner_text().find('対処法')>=0
        assert p.locator('#modal h1').inner_text()=='薄氷の滑走面'
        p.wait_for_function("()=>document.querySelector('#modal .dxbig img').naturalWidth===256")
        p.locator('#mClose').click()
        picker.select_option('all')
        assert p.locator('.dx').count()==3
        assert not errors,errors
        print(f'OK stage dex {width}×{height}: hidden, group filter, actual icon URL, detail')
        p.close()
    browser.close()
sv.shutdown()
