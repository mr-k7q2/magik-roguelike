# Real mobile viewport regression; run against a candidate served via HTTP.
# SCROLL_TEST_URL=http://127.0.0.1:8765 CHROME_BIN=<Edge/Chrome executable> python tests/scroll_preserve.browser.test.py
from playwright.sync_api import sync_playwright
import os
BASE=os.environ.get('SCROLL_TEST_URL','http://127.0.0.1:8765').rstrip('/')
CHROME=os.environ.get('CHROME_BIN')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=CHROME,args=['--disable-gpu','--autoplay-policy=no-user-gesture-required'])
    for w,h in [(360,640),(390,844),(430,700)]:
        context=browser.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
        page=context.new_page();page.goto(BASE+'/?debug');page.wait_for_timeout(500)
        page.evaluate("""()=>{const {UI,C}=__g;let r=C.newRun('forest',71);r.balls=[C.mk('fire',3),C.mk('wave',3),C.mk('ice',3)];r.char='';r.gold=10000;r.hp=20;r.items=[{p:'heal'},{p:'power'},{p:'ice'},{p:'ward'},{p:'twin'}];r.known=['heal','power','ice'];r.phase='map';UI.run=r;UI.enter(r.map.flat().find(n=>n.type==='shop').id)}""")
        page.wait_for_selector('.good')
        # Pick an available product in the lowest shelf without changing the generated stock.
        target=page.locator('.good:not(.sold):not(.poor)').last
        id0=target.get_attribute('data-id')
        target.evaluate("(e) => e.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_timeout(100)
        before=page.evaluate("()=>document.querySelector('#screen').scrollTop")
        # On a tall view a compact layout may fit entirely; use shorter viewport
        # if needed so this test specifically exercises the regression.
        if before<=0:
            page.set_viewport_size({'width':w,'height':500})
            target.evaluate("(e) => e.scrollIntoView({block:'center',behavior:'instant'})")
            page.wait_for_timeout(100);before=page.evaluate("()=>document.querySelector('#screen').scrollTop")
        assert before>0,(w,h,before)
        target.click();page.locator('#buy').click();page.wait_for_timeout(150)
        after=page.evaluate("()=>document.querySelector('#screen').scrollTop")
        assert after>0 and abs(after-before)<110,(w,h,before,after)
        assert page.locator(f'.good[data-id="{id0}"]').is_disabled()
        # Open/close a product detail without losing the parent shelf.
        another=page.locator('.good:not(.sold)').last
        another.evaluate("(e) => e.scrollIntoView({block:'center',behavior:'instant'})")
        pos=page.evaluate("()=>document.querySelector('#screen').scrollTop")
        another.click();page.locator('#mClose').click()
        assert abs(page.evaluate("()=>document.querySelector('#screen').scrollTop")-pos)<3
        # Bag is a different scroll root; closing it must not move the shop.
        page.evaluate("()=>__g.UI.bag()")
        page.wait_for_selector('#modal .box');page.locator('#modal .box').evaluate("(e)=>e.scrollTop=e.scrollHeight")
        page.locator('#mClose').click()
        assert abs(page.evaluate("()=>document.querySelector('#screen').scrollTop")-pos)<3
        print('PASS real shop purchase, sold state, detail & bag return',w,h,before,after)
        context.close()
    browser.close()
