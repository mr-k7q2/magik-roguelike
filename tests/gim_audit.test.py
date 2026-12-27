# python3 tests/gim_audit.test.py — 監査で見つかったまちがいの回帰テスト（サーバーを 8765 で立ててから）
# 2026-12-28 文言の直しで「背中！」→「背後！」、「しずめた！」→「鎮圧！」、「分裂を片づけた！」→「分裂撃破！」
# 1. 前に盾がある敵が技の最中に、正面から当てても「背中！」が出ない。背中から当てたときは出る
# 2. ガードで防いだ当たりも「当たった」に数える（ボスの必殺技の「見切った！」が出ない）
import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    g = b.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(1200)
    g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('glacier',9);r.phase='map';r.layer=2;r.balls=[C.mk('fire',3)];r.items=[];r.hp=60;UI.run=r;const n=r.map.flat().find(n=>n.type==='boss');const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q?q.id:null;r.path=q?[q.id]:[];UI.enter(n.id)}""")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.ready", timeout=30000)
    r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;B.god=true;const e=B.boss;e.born=3;e.hp=e.max=1e6;e.down=0;e.gims=['front'];e.gim='front';e.cd=99;
      const s=B.slots[0], txt=()=>B.txt.filter(t=>t.v==='背後！').length;
      const hit=(dir)=>{const vx=(e.x-B.p.x)*dir, vy=(e.y-B.p.y)*dir; Bt.strike({s:s.s,slot:s,x:e.x,y:e.y,vx,vy,k:1,n:0,t:0,tr:[]}, e);};
      e.act={k:'x',t:0,w:9}; e.bkT=0; const n0=txt(); hit(1); const front=txt()-n0;      // 技の最中に正面から
      e.act=null; e.bkT=0; const n1=txt(); hit(-1); const back=txt()-n1;                // 背中から
      B.god=false; B.p.inv=0; B.p.shield=true; const h0=B.hurtN||0; Bt.damage(5,null); const guard=(B.hurtN||0)-h0; B.god=true;
      Bt.paused=false; Bt.stop(); return {front, back, guard};}""")
    # 3. 分裂と怒り: 予告の音・発動・たおしたときの成功（音と文字）
    def elite(gim):
        g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',9);r.phase='map';r.layer=2;r.balls=[C.mk('fire',3)];r.items=[];r.hp=60;UI.run=r;const n=r.map.flat().find(n=>n.type==='elite');const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q?q.id:null;r.path=q?[q.id]:[];UI.enter(n.id)}""")
        g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.ready", timeout=30000)
        return g.evaluate("""(gim)=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;B.god=true;window.__snd=[];SFX.log=k=>window.__snd.push(k);const e=B.boss;e.born=3;e.gims=[gim];e.gim=gim;e.cd=99;
          const tk=n=>{for(let i=0;i<n;i++)Bt.tick(1/60);};
          Bt.hurt(e,e.max*.4); tk(5); const warn=window.__snd.slice(); Bt.hurt(e,e.hp-e.max*.45); tk(20); const mid=window.__snd.slice(warn.length);
          for(const q of B.en.filter(q=>!q.dead&&q.big)) { Bt.hurt(q,1e9); tk(2); } tk(30); const txt=B.txt.map(t=>t.v);
          Bt.paused=false; Bt.stop(); return {warn, mid, after: window.__snd, txt};}""", gim)
    en = elite('enrage'); sp = elite('split')
    print('怒り', en['warn'], en['mid'], [x for x in en['txt'] if 'しずめ' in str(x) or '怒' in str(x)])
    print('分裂', sp['warn'], sp['mid'], [x for x in sp['txt'] if '分裂' in str(x)])
    r.update(enW='growl' in en['warn'], enGo='roar' in en['mid'], enOk='鎮圧！' in en['txt'] and 'confirm' in en['after'],
             spW='wobble' in sp['warn'], spGo='squish' in sp['mid'], spOk='分裂撃破！' in sp['txt'] and 'confirm' in sp['after'])
    print(json.dumps(r), 'err', err)
    bad = []
    if r['front'] != 0: bad.append('正面から当てて「背中！」が出た')
    if r['back'] != 1: bad.append('背中から当てて「背中！」が出ない')
    if r['guard'] != 1: bad.append('ガードで防いだ当たりが数えられていない')
    for k, v in [('enW','怒りの予告の音'),('enGo','怒りの発動の音'),('enOk','怒りをしずめた成功'),('spW','分裂の予告の音'),('spGo','分裂の発動の音'),('spOk','分裂を片づけた成功')]:
        if not r[k]: bad.append(v + 'がない')
    if err: bad.append('ページのエラー')
    print('失敗', len(bad), bad); b.close()
