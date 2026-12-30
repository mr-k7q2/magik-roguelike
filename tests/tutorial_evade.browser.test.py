"""Actual title/help and first-run tutorial, native Chromium mobile viewport."""
from playwright.sync_api import sync_playwright
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'docs')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_address[1]}/?debug'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'])
    for viewport,first in [({'width':360,'height':640},False),({'width':390,'height':844},True)]:
        ctx=browser.new_context(viewport=viewport,has_touch=True,is_mobile=True,reduced_motion='reduce')
        page=ctx.new_page()
        errors=[]
        page.on('pageerror', lambda e:errors.append(str(e)))
        page.goto(url)
        page.wait_for_selector('#nw')
        page.locator('#nw' if first else '#tu').click()
        page.locator('#modal .say').wait_for(timeout=25000)
        assert page.locator('#modal .say').inner_text().startswith('移動・回避')
        bold=page.locator('#modal .say small b')
        assert bold.inner_text()=='画面をすばやく2回タップ'
        assert bold.is_visible()
        page.wait_for_function("document.querySelector('#modal img.tut').naturalWidth>=1536")
        img=page.locator('#modal img.tut')
        assert img.bounding_box()['width']<=viewport['width']
        box=bold.bounding_box()
        assert box['width']>0 and box['y']+box['height']<=viewport['height']
        if os.getenv('TUTORIAL_PROOF'):page.screenshot(path=str(Path(os.environ['TUTORIAL_PROOF'])/('first-run.png' if first else 'title-help.png')))
        seen=[]
        while page.locator('#modal').is_visible():
            seen.append(page.locator('#modal .say > b').inner_text())
            page.locator('#modal #nx').click()
            assert len(seen)<=6
        assert len(seen)==6
        if first: assert page.locator('#screen h1').inner_text()=='コース選択'
        assert page.evaluate('window.__g.UI.meta.tut')
        assert not errors,errors
        print('PASS real mobile title', 'first run' if first else 'help',viewport,seen)
        ctx.close()
    browser.close()
server.shutdown()
