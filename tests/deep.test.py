# python3 tests/deep.test.py [コース…] — 専用の景色がある深い層のマップと戦闘を開いて、絵が読めているか見て、写真を撮る
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8765/?dev=1&debug'; bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,has_touch=True,is_mobile=True); g=c.new_page(); g.on('pageerror',lambda e:bad.append(str(e))); g.on('response',lambda r: r.status>=400 and bad.append('404 '+r.url))
    g.goto(U); g.wait_for_timeout(600)
    art=g.evaluate("()=>__g.D.DEEP_ART")
    for co in (sys.argv[1:] or list(art)):
        for L in art[co]:
            g.evaluate("(a)=>{const {UI,C,Battle}=__g;try{Battle.stop()}catch(e){};const r=C.newRun(a.co,4);r.layer=a.L;r.map=C.makeMap(4,a.L);r.phase='map';r.balls=[C.mk('fire',2)];UI.run=r;UI.map()}",{'co':co,'L':L}); g.wait_for_timeout(900)
            ok=g.evaluate("()=>{const d=document.querySelector('.deepmap');return !!d && getComputedStyle(d).backgroundImage.includes('map_')}")
            if not ok: bad.append(f'{co} {L} マップの景色がない')
            g.screenshot(path=f'/home/claude/prev/dm_{co}{L}.png')
            g.evaluate("()=>{document.querySelector('#devBtn').click();setTimeout(()=>document.querySelector('[data-a=\"go:battle\"]').click(),300)}"); g.wait_for_timeout(3800)
            fl=g.evaluate("(a)=>{const I=__g.Battle.IMG['floor_'+a.co+'_L'+a.L];return !!(I&&I.naturalWidth)}",{'co':co,'L':L})
            if not fl: bad.append(f'{co} {L} 床の絵が読めていない')
            g.screenshot(path=f'/home/claude/prev/db_{co}{L}.png'); print(co,L,'OK' if ok and fl else 'NG')
    b.close()
print('失敗', len(bad)); [print(' ',x) for x in bad[:20]]; sys.exit(1 if bad else 0)
