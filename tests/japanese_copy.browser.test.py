"""Check actual mobile entry, Japanese name segmentation and representative pages."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from functools import partial
import os
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
sv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path.cwd()/'docs')))
Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(360,780),(390,844),(430,932)]:
        g=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
        errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
        g.goto(f'http://127.0.0.1:{sv.server_port}/?debug',wait_until='domcontentloaded')
        if g.locator('#tap').is_visible():g.locator('#tap').tap()
        g.evaluate("""()=>{Object.assign(__g.UI.meta.c,{w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1});__g.UI.meta.tut=true}""")
        g.locator('#se').tap()
        assert 'BGM' in g.locator('#modal').inner_text()
        g.locator('#mClose').tap()
        g.locator('#nw').tap();g.locator('.course.forest').wait_for(timeout=15000)
        g.locator('.course.forest').tap()
        name=g.locator('[data-ch=neko] .long-character-name');name.wait_for()
        parts=name.locator('.name-part')
        assert parts.count()==9
        assert ''.join(x.inner_text() for x in parts.all())==g.evaluate("__g.D.CHARS.find(c=>c.id==='neko').fullName")
        boxes=parts.evaluate_all("""els=>els.map(e=>{const b=e.getBoundingClientRect(),p=e.closest('.chr').getBoundingClientRect();return {word:e.textContent,rects:e.getClientRects().length,x:b.x,y:b.y,w:b.width,inside:b.left>=p.left&&b.right<=p.right}})""")
        assert all(x['rects']==1 and x['inside'] for x in boxes),boxes
        assert g.evaluate("document.querySelector('#screen').scrollWidth<=innerWidth")
        if os.environ.get('JP_SCREENSHOTS'):g.screenshot(path=f"/tmp/jp-roster-{w}.png")
        g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',7);r.balls=[C.mk('wave',2),C.mk('moon',2)];r.phase='reward';r.reward={gold:0,cards:[{k:'art',a:'heart',r:1},{k:'up',i:0,n:1,r:0},{k:'bomb',t:'hole',r:2}]};UI.run=r;UI.reward()}""")
        assert '報酬を1つ選ぶ' in g.locator('#screen').inner_text()
        g.locator('#bb').tap()
        assert '玉を2つ選ぶ' in g.locator('#modal').inner_text()
        assert g.evaluate("document.querySelector('#modal').scrollWidth<=innerWidth")
        if os.environ.get('JP_SCREENSHOTS'):g.screenshot(path=f"/tmp/jp-fusion-{w}.png")
        assert not errors,errors
        print('PASS',w,h,'name line groups:',[(x['word'],round(x['y'])) for x in boxes])
        g.close()
    browser.close()
sv.shutdown()
