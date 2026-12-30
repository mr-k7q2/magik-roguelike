"""Rendered Overworld map scene regression on actual app. Serve docs over HTTP first."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE=os.environ.get('MAP_TEST_URL','http://127.0.0.1:8874').rstrip('/')
PROOF=os.environ.get('MAP_PROOF_DIR')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROME_BIN','/usr/bin/chromium'),args=['--disable-gpu','--autoplay-policy=no-user-gesture-required','--no-sandbox'])
    for w,h in [(360,640),(390,844),(844,390)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
        page=ctx.new_page(); page.goto(BASE+'/?debug');page.wait_for_function('window.__g && __g.UI')
        for layer in (1,2,3):
            expected=page.evaluate("""layer=>{const {C,UI}=__g; const r=C.newRun('overworld',71);r.layer=layer;r.map=C.makeMap(r.seed,layer,r.course);r.char='';r.balls=[C.mk('fire',3)];r.phase='map';UI.run=r;UI.map();return {nodes:r.map.flat().map(n=>n.id),choices:C.choices(r),save:JSON.stringify(r)}}""",layer)
            mst=page.locator('.mapscroll')
            assert mst.count()==1
            assert page.locator('.board .isle').count()==0
            assert page.locator('.board .nd').count()==len(expected['nodes'])
            assert sorted(page.locator('.board .nd.can').evaluate_all('(es)=>es.map(e=>e.dataset.n)'))==sorted(expected['choices'])
            bg=mst if layer==1 else page.locator('.board .deepmap')
            assert bg.count()==1
            url=bg.evaluate("(e)=>getComputedStyle(e).backgroundImage")
            assert 'map_overworld'+('' if layer==1 else '_L'+str(layer))+'.webp' in url,url
            assert bg.evaluate("(e)=>getComputedStyle(e).backgroundRepeat")=='no-repeat'
            assert bg.evaluate("(e)=>getComputedStyle(e).backgroundSize")=='cover'
            assert page.evaluate(r"""async u=>{const i=new Image();i.src=u.match(/url\(["']?(.*?)["']?\)/)[1];await i.decode();return i.naturalWidth>0&&i.naturalHeight>0}""",url)
            for pos in (0,1):
                mst.evaluate("(e,pos)=>e.scrollTop=pos*(e.scrollHeight-e.clientHeight)",pos)
                page.wait_for_timeout(60)
                assert page.locator('.maphead').is_visible()
                assert page.locator('.legend').is_visible()
                assert mst.evaluate("(e)=>e.scrollHeight>e.clientHeight")
                if PROOF and w==390 and layer==1:
                    page.screenshot(path=str(Path(PROOF)/('ow-map-'+('bottom' if pos else 'top')+'.png')))
            page.evaluate("()=>__g.UI.map(true)")
            popup=page.locator('#modal .mapscroll')
            assert popup.is_visible() and popup.locator('.isle').count()==0
            assert popup.locator('.nd').count()==len(expected['nodes'])
            page.locator('#mClose').click()
            assert page.evaluate("()=>JSON.stringify(__g.UI.run)")==expected['save']
        print('PASS Overworld L1-3 actual images once, scroll, node/choice count, peek/persistence',w,h)
        ctx.close()
    browser.close()
