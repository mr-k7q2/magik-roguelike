import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader']); g=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True).new_page(); err=[]; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(1500)
    keys=g.evaluate("()=>Object.keys(__g.D.ITEMS)"); kinds=g.evaluate("()=>Object.fromEntries(Object.entries(__g.D.ITEMS).map(([k,q])=>[k,q.kind]))")
    bad=[]; res={}
    for kind in ['elite','battle']:
        for k in keys:
            if kinds[k]=='map': continue
            g.evaluate("""([k,kind])=>{const {UI,C}=__g,r=C.newRun('cave',7);r.phase='map';r.layer=2;r.balls=[C.mk('fire',3),C.mk('ice',3)];r.items=[k==='mix'?{p:'mix',a:'heal',b:'thunder'}:{p:k}];r.hp=40;UI.run=r;const n=r.map.flat().find(n=>n.type===kind&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];UI.enter(n.id)}""",[k,kind])
            try: g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.ready", timeout=15000)
            except Exception: print('止まった', kind, k, err[-2:], g.evaluate("()=>[!!__g.Battle.B, __g.Battle.B&&__g.Battle.B.state, document.querySelector('#screen').innerText.slice(0,80)]")); raise
            r=g.evaluate("""([k,pk])=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;B.god=false;for(let i=0;i<120;i++) Bt.tick(1/60); const n0=B.run.items.length; if(k==='emberh') B.hp=1; for(let i=0;i<5;i++) B.eb.push({x:B.p.x+1,y:B.p.y,vx:-.2,vy:0,r:.2,t:0,l:9,dead:false,dmg:5});
              if(pk) Bt.useItem(0,'throw'); else Bt.useItem(0,'use'); const used=B.run.items.length<n0; for(let i=0;i<600&&Bt.B===B;i++){ Bt.tick(1/60); if(i%120===0&&Bt.B===B) Bt.draw(); } Bt.paused=false; return {used, left:B.run.items.length}}""",[k, kinds[k]=='potion'])
            if kind=='elite': res[k]=r['used']
            g.evaluate("()=>__g.Battle.stop()")
    # マップで使うもの
    for k in keys:
        if kinds[k]!='map' or k=='pot': continue
        r=g.evaluate("""(k)=>{const {UI,C}=__g,r=C.newRun('forest',7);r.phase='map';r.balls=[C.mk('fire',3),C.mk('ice',3)];r.items=[{p:k},{p:'heal'}];r.curses=['heart'];r.hp=60;UI.run=r;UI.map();document.querySelector('[data-bag]').click();const b=document.querySelector('[data-use="0"]');if(!b)return 'ボタンなし';b.click();return __g.UI.run.items.length}""",k)
        res[k]=r==1
        g.evaluate("()=>{const m=document.querySelector('#mClose');m&&m.click()}")
    print('使えた', sum(1 for v in res.values() if v), '/', len(res), '使えなかった', [k for k,v in res.items() if not v])
    print('err', err[:4]); b.close()
