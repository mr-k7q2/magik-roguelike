"""Actual mobile UI: folded details don't consume rewards; orbital result & course title fit."""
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
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(320,640),(390,844),(844,390)]:
        g=browser.new_page(viewport={'width':w,'height':h},has_touch=True)
        errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
        g.goto(url,wait_until='domcontentloaded')
        if g.locator('#tap').is_visible():g.locator('#tap').tap()
        g.locator('#nw').tap();g.locator('.course.overworld').wait_for()
        ow=g.locator('.course.overworld .lab b')
        assert ow.inner_text().replace('\n','')=='オーバーワールド'
        assert ow.locator('.course-word').count()==2
        bounds=ow.bounding_box()
        for word in ow.locator('.course-word').all():
            b=word.bounding_box(); assert b['width']<=bounds['width']+.5
        assert g.evaluate("document.querySelector('#screen').scrollWidth<=innerWidth")
        # Render real reward with parenthetical explanations; opening disclosure never chooses it.
        g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',7,true);r.balls=[C.mk('wave',2),C.mk('wave',3)];r.phase='reward';r.reward={gold:0,cards:[{k:'art',a:'heart',r:1},{k:'up',i:0,n:1,r:0},{k:'bomb',t:'hole',r:2}]};UI.run=r;UI.reward()}""")
        first=g.locator('.card-wrap').first
        assert '増加分回復' not in first.locator('.card').inner_text()
        assert not g.locator('#detailPopup').is_visible()
        first.locator('.detail-trigger').tap()
        assert '増加分回復' in g.locator('#detailPopup .detail-body').inner_text()
        assert g.evaluate("__g.UI.run.phase==='reward'&&!__g.UI.run.arts.includes('heart')")
        g.locator('#detailPopup .detail-close').tap()
        g.locator('#bb').tap()
        assert g.locator('#modal .fusion-options .detail-trigger').inner_text()=='合成の詳細'
        assert not g.locator('#detailPopup').is_visible()
        assert not g.locator('#modal .ball').first.locator('small').count()
        g.locator('#modal button.ball').nth(0).tap();g.locator('#modal button.ball').nth(1).tap()
        g.locator('#fu').tap()
        assert '形の進化成功' in g.locator('#modal h1').inner_text()
        assert '二連波を放つ' in g.locator('#modal p.say').inner_text()
        assert not g.locator('#detailPopup').is_visible()
        g.locator('#modal .detail-trigger').tap()
        assert '二連波を放つ' in g.locator('#detailPopup .detail-body').inner_text()
        g.locator('#detailPopup .detail-close').tap()
        g.locator('#ok').tap()
        assert g.evaluate("__g.UI.run.balls.length===1&&__g.C.formRank(__g.UI.run.balls[0])===2")
        assert not errors,errors
        print(f'OK {w}×{h}: course wraps, reward disclosure without selection, fusion rank + folded effects')
        g.close()
    browser.close()
sv.shutdown()
