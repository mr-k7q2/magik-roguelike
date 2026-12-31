"""Native Chromium routing and manifest proof, with a GitHub-Pages-like path prefix.
The Android WebAPK launcher itself still needs on-device confirmation."""
import json, os, tempfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

with tempfile.TemporaryDirectory() as d:
    Path(d,'magik-roguelike').symlink_to(Path.cwd()/'docs',target_is_directory=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=d))
    Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}/magik-roguelike/'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
        ctx=browser.new_context(viewport={'width':393,'height':873},is_mobile=True,has_touch=True)
        page=ctx.new_page()
        errors=[];missing=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:missing.append(r.url) if r.status>=400 else None)
        for suffix,variant in [
            ('?debug&v=0.37.0','play'),('?dev=1&debug&mirrorfold=1','dev'),
            ('play/?debug','play'),('dev/?debug','dev'),
            ('play/?debug&dev=1','dev'),('dev/?debug&dev=0','dev'),
        ]:
            page.goto(base+suffix,wait_until='domcontentloaded')
            page.wait_for_selector('#saveSelect',timeout=20000)
            assert urlparse(page.url).path.endswith('/'+variant+'/'),page.url
            assert page.locator('#labEntry').count()==(1 if variant=='dev' else 0)
            assert page.evaluate('document.baseURI')==base
            if 'mirrorfold' in suffix:assert 'mirrorfold=1' in page.url
            manifest=page.evaluate("document.querySelector('link[rel=manifest]').href")
            assert manifest.startswith(base+('manifest-dev.webmanifest' if variant=='dev' else 'manifest.webmanifest'))
            m=ctx.request.get(manifest).json()
            assert m['scope']=='./'+variant+'/'
            expected=base+variant+'/' + ('?dev=1' if variant=='dev' else '')
            from urllib.parse import urljoin
            assert urljoin(manifest,m['start_url'])==expected
            # CDP parses the actual linked manifest rather than just the JSON fetched by the test.
            cdp=ctx.new_cdp_session(page)
            live=cdp.send('Page.getAppManifest')
            assert live['url']==manifest and not any(x.get('critical') for x in live.get('errors',[])),live
            assert json.loads(live['data'])['id']==('./?dev=1' if variant=='dev' else './')
            cdp.detach()
            print('PASS',suffix,variant,live['url'])
        # Same origin, unchanged separate keyspaces even when both app windows are open.
        page.goto(base+'play/?debug');page.wait_for_selector('#saveSelect')
        page.evaluate("""()=>{for(const [p,hp] of [['mahoudama.',51],['mahoudama.dev.',63]]) {
          const r=__g.C.newRun('cave',222);r.char='yuki';r.balls=[__g.C.mk('ice',3)];r.phase='map';r.hp=hp;
          localStorage.setItem(p+'run',JSON.stringify(r));
          localStorage.setItem(p+'meta',JSON.stringify({tut:true,c:{w_forest:1},z:{b_ice:1}}));
          localStorage.setItem(p+'set',JSON.stringify({soft:true,sound:false,music:false}));
        }}""")
        page.reload();page.wait_for_selector('#saveSelect');assert page.evaluate('__g.UI.run.hp')==51
        other=ctx.new_page()
        other.goto(base+'dev/?debug');other.wait_for_selector('#saveSelect')
        assert other.evaluate('__g.UI.run.hp')==63
        assert page.evaluate('__g.UI.run.hp')==51
        assert set(errors)==set(),errors
        assert not missing,missing
        print('PASS separate initialized normal/dev pages, normal HP51 vs dev HP63, no broken requests')
        browser.close()
    server.shutdown()
