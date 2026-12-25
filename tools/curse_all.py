from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader']); g=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True).new_page(); err=[]; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(1500); g.add_script_tag(path='/home/claude/magik-roguelike/tests/bot.js')
    ks=g.evaluate("()=>Object.keys(__g.D.CURSES)"); res={}
    for i,k in enumerate(ks+['ALL']):
        kind=['battle','elite','boss'][i%3]
        g.evaluate("""([k,kind])=>{const {UI,C,D}=__g,r=C.newRun('glacier',9,true);r.phase='map';r.layer=2;r.balls=[C.mk('fire',3),C.mk('ice',3),C.mk('thunder',3)];r.curses=k==='ALL'?Object.keys(D.CURSES):[k];r.hp=C.derive(r).maxHp;UI.run=r;const n=r.map.flat().find(n=>n.type===kind&&n.r>0)||r.map.flat().find(n=>n.type===kind);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q?q.id:null;r.path=q?[q.id]:[];UI.enter(n.id)}""",[k,kind])
        g.wait_for_function("__g.Battle.B&&__g.Battle.B.ready", timeout=30000)
        r=g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.manual=true;B.bot=window.__bot;let i=0;while(Bt.B===B&&!B.done&&i++<60*100){Bt.tick(1/60); if(i%300===0) Bt.draw();} return {t:Math.round(B.t),hp:B.hp,st:B.state,thief:B.en.filter(e=>e.thief).length}}""")
        res[k]=r
        if k=='night': g.evaluate("()=>{}"); 
        g.evaluate("()=>__g.Battle.stop()")
    print({k:(v['st'],v['t']) for k,v in res.items()}); print('err', err[:3]); b.close()
