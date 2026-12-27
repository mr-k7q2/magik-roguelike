# python3 tests/roll_touch.test.py — スマホで、移動しながら2本目の指で2回タップすると回れるか（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True).new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(1000)
    g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',5);r.phase='map';r.layer=1;r.balls=[C.mk('fire',2)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q?q.id:null;r.path=q?[q.id]:[];UI.enter(n.id)}""")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000)
    r = g.evaluate("""async()=>{const B=__g.Battle.B;B.god=true;const cv=document.querySelector('canvas');const w=ms=>new Promise(r=>setTimeout(r,ms));
      const ev=(t,id,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:id===1}));
      const x0=B.p.x;ev('pointerdown',1,200,650);for(let i=0;i<6;i++){ev('pointermove',1,200+i*12,650);await w(30);}
      ev('pointerdown',2,250,300);await w(40);ev('pointerup',2,250,300);await w(120);ev('pointerdown',2,252,302);await w(30);const rolled=!!B.p.roll;ev('pointerup',2,252,302);
      for(let i=0;i<6;i++){ev('pointermove',1,272+i*12,650);await w(30);} const moved=B.p.x-x0; ev('pointerup',1,340,650);
      const n0=B.rollN||0; await w(1200); window.dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft'})); const key=(B.rollN||0)>n0; const k2=B.rollN||0; await w(1000); ev('pointerdown',1,150,650);for(let i=0;i<4;i++){ev('pointermove',1,150+i*14,650);await w(30);} const rb=document.getElementById('btnRoll').getBoundingClientRect(); const top=document.elementFromPoint(rb.x+rb.width/2,rb.y+rb.height/2); top.dispatchEvent(new PointerEvent('pointerdown',{pointerId:3,pointerType:'touch',clientX:rb.x+20,clientY:rb.y+20,bubbles:true,cancelable:true})); const btn=(B.rollN||0)>k2&&top.closest('#btnRoll')!==null; await w(60); const cdOn=document.getElementById('btnRoll').classList.contains('cd'); await w(1300); const cdOff=!document.getElementById('btnRoll').classList.contains('cd'); ev('pointerup',1,210,650); return {cdOn,cdOff,rolled,moved,key,btn,vw:document.documentElement.scrollWidth};}""")
    print(r); g.screenshot(path='/tmp/roll_btn.png')
    if not (r['cdOn'] and r['cdOff']): bad.append('回避ボタンの暗くなる／戻るが動かない')
    if not r['btn']: bad.append('回避ボタンで回れない')
    if r['vw'] > 390: bad.append('横スクロール')
    if not r['rolled']: bad.append('移動しながら2本目の指で回れない')
    if r['moved'] < .5: bad.append('回ったあと移動が止まった')
    if not r['key']: bad.append('Shift で回れない')
    if err: bad.append(err[:1])
    b.close()
print('失敗', len(bad), bad)
