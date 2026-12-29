"""Local real browser: dex BGM buttons, all 21 titles/layers and real WebAudio.
Run python -m http.server 18765 --directory docs first.
"""
import os
from playwright.sync_api import sync_playwright

URL = os.environ.get('GAME_URL', 'http://127.0.0.1:18765/?dev=1')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'), args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-networking'])
    page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    page.locator('#zu').tap()
    page.get_by_role('tab',name='BGM',exact=True).tap()
    tracks=page.locator('.sf[data-s][data-f]')
    assert tracks.count()==21,tracks.count()
    for k in range(21):
        track=tracks.nth(k);id=track.get_attribute('data-s');floor=int(track.get_attribute('data-f'))
        track.tap();page.wait_for_function('(a)=>MUS.cur===a[0] && MUS.floor===a[1] && MUS.playing() && MUS.pos()!==null',arg=[id,floor])
        assert page.evaluate('MUS.form')
        page.locator('.heat button[data-h="300"]').tap();assert page.evaluate('MUS.level()')==3
        page.wait_for_timeout(100)
        assert not errors,errors
    page.evaluate('MUS.stop()')
    # actual browser audio engine across all 21 (chorus onset 30, not title, no game UI overrides)
    results=page.evaluate("""async()=>{const r=[];for(const id of Object.keys(MUS.titles))for(const floor of [1,2,3]){MUS.floor=floor;MUS.form=true;const b=await MUS.render(id,2.5,()=>3,30);const d=b.getChannelData(0);let peak=0,sum=0;for(const n of d){if(!Number.isFinite(n))throw new Error(id+' nonfinite');peak=Math.max(peak,Math.abs(n));sum+=n*n;}r.push([id,floor,+peak.toFixed(4),+Math.sqrt(sum/d.length).toFixed(4)]);}return r;}""")
    for id,f,peak,rms in results:
        assert 0.005<peak<1 and rms>0.0005,(id,f,peak,rms)
        print(id,f,peak,rms)
    assert not errors,errors
    print('OK 21 real dex BGM clicks + 21 browser WebAudio renders (chorus)')
    browser.close()
