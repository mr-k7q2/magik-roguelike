# python3 tests/gim_audit.test.py — 監査で見つかったまちがいの回帰テスト（サーバーを 8765 で立ててから）
# 1. 前に盾がある敵が技の最中に、正面から当てても「背中！」が出ない。背中から当てたときは出る
# 2. ガードで防いだ当たりも「当たった」に数える（ボスの必殺技の「見切った！」が出ない）
import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader'])
    g = b.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(1200)
    g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('glacier',9);r.phase='map';r.layer=2;r.balls=[C.mk('fire',3)];r.items=[];r.hp=60;UI.run=r;const n=r.map.flat().find(n=>n.type==='boss');const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q?q.id:null;r.path=q?[q.id]:[];UI.enter(n.id)}""")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.ready", timeout=30000)
    r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;B.god=true;const e=B.boss;e.born=3;e.hp=e.max=1e6;e.down=0;e.gims=['front'];e.gim='front';e.cd=99;
      const s=B.slots[0], txt=()=>B.txt.filter(t=>t.v==='背中！').length;
      const hit=(dir)=>{const vx=(e.x-B.p.x)*dir, vy=(e.y-B.p.y)*dir; Bt.strike({s:s.s,slot:s,x:e.x,y:e.y,vx,vy,k:1,n:0,t:0,tr:[]}, e);};
      e.act={k:'x',t:0,w:9}; e.bkT=0; const n0=txt(); hit(1); const front=txt()-n0;      // 技の最中に正面から
      e.act=null; e.bkT=0; const n1=txt(); hit(-1); const back=txt()-n1;                // 背中から
      B.god=false; B.p.inv=0; B.p.shield=true; const h0=B.hurtN||0; Bt.damage(5,null); const guard=(B.hurtN||0)-h0; B.god=true;
      Bt.paused=false; Bt.stop(); return {front, back, guard};}""")
    print(json.dumps(r), 'err', err)
    bad = []
    if r['front'] != 0: bad.append('正面から当てて「背中！」が出た')
    if r['back'] != 1: bad.append('背中から当てて「背中！」が出ない')
    if r['guard'] != 1: bad.append('ガードで防いだ当たりが数えられていない')
    if err: bad.append('ページのエラー')
    print('失敗', len(bad), bad); b.close()
