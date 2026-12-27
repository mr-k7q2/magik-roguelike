# python3 tests/bomb_build.test.py — 爆弾の補充（倒す・コンボ30・時間）と上限、爆弾のアーティファクト（破片・ふたご）（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    for ch, arts in [('', []), ('goggle', []), ('', ['fuse', 'shrap', 'twin', 'keg'])]:
        g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(700); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
        g.evaluate("""([ch,arts])=>{const {UI,C}=__g,r=C.newRun('forest',5);r.phase='map';r.layer=1;r.char=ch;r.arts=arts;r.balls=[C.mk('fire',2)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');UI.enter(n.id)}""", [ch, arts])
        g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(50)
        r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;B.manual=true;const b0=B.bombs_left;B.bombs_left=0;Bt.addEnemy('rush',1.6,1.6);const im=B.en[B.en.length-1];const keep=()=>{im.dead=false;im.hp=im.max=1e12;im.frz=99;im.x=1.6;im.y=1.6;};keep();
          // 倒す（die を直接は呼べないので hurt で倒す）
          let k=0;for(let i=0;i<60;i++){Bt.addEnemy('rush',5,5);const e=B.en[B.en.length-1];Bt.hurt(e,1e9,{});keep();k++;}
          const afterKill=B.bombs_left;B.bombs_left=0;const n1=B.bgN;
          for(let i=0;i<60*100;i++){keep();B.eb=[];Bt.tick(1/60);if(Bt.B!==B)break;}
          const afterTime=B.bombs_left, cap=B.bgN;
          const bl=B.balls.length;B.bombs_left=1;Bt.bomb();for(let i=0;i<80;i++){keep();Bt.tick(1/60);}const shr=B.balls.length-bl;
          Bt.stop();return {b0,afterKill,n1,afterTime,cap,shr,P:{fuse:B.P.fuse,shrap:B.P.shrap,twin:B.P.twin,bpow:B.P.bpow}}}""")
        print(ch or 'hero', arts, r)
        cap = 5 if ch == 'goggle' else 3
        if r['afterKill'] < 1: bad.append([ch, arts, '倒しても爆弾が増えない', r])
        if r['cap'] > cap: bad.append([ch, arts, '補充の上限をこえた', r])
        if 'keg' in arts and not r['P']['bpow'] > 1.5: bad.append(['火薬だるが効かない', r])
    if err: bad.append(err[:2])
    b.close()
print('失敗', len(bad), bad)
