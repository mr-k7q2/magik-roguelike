# python3 tests/sfx.test.py — 新しい効果音が、実際の場面で全部鳴るか（サーバーを 8765 で立ててから）
import json
from playwright.sync_api import sync_playwright
NEW = "growl wobble armorhit deflect appear regen backstab mikiri beat tel lunge opening punish dodge confirm brk down crumble burst sp_warn sp_go sp_hit trap danger roll blank rx item drink throw curse dark evolve ultimate pickup steal gulp pop roar vanish squish clank thorn".split()
def run(p):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True).new_page(); err=[]; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(1500); g.evaluate("()=>{window.__snd=new Set(); SFX.log=k=>window.__snd.add(k)}")
    go=lambda co,kind,items,lay=2,balls="['fire','ice','thunder']": (g.evaluate("""([co,kind,items,lay,balls])=>{const {UI,C}=__g,r=C.newRun(co,9);r.phase='map';r.layer=lay;r.balls=balls.map(k=>C.mk(k,3));r.items=items;r.hp=60;UI.run=r;const n=r.map.flat().find(n=>n.type===kind&&n.r>0)||r.map.flat().find(n=>n.type===kind);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q?q.id:null;r.path=q?[q.id]:[];UI.enter(n.id)}""",[co,kind,items,lay,eval(balls)]), g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.ready", timeout=30000))
    # ボス: ブレイク・柱・かけら・必殺技・ギミック
    go('glacier','boss',[{'p':'heal'},{'p':'smoke'},{'p':'ashcup'}])
    g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;B.god=true;const e=B.boss;e.born=3;e.hp=e.max=1e6;
      for(let i=0;i<60*12;i++){ if(i===30){ e.down=0; e.bgN=e.bgN||40; e.bg=e.bgN-1; const s=B.slots[0]; Bt.strike({s:s.s,slot:s,x:e.x,y:e.y,vx:1,vy:0,k:1,n:0,t:0,tr:[]}, e); } if(i===40){ e.sp={t:'meteor',name:'テスト'}; e.spN=0; e.hp=e.max*.6; e.down=0; e.bg=0; e.bgN=1e9; e.cd=0; e.act=null; }
        if(i===50){ e.down=0; for(const k of ['enrage']){ e.gims=['enrage']; e.gim='enrage'; Bt.hurt(e, e.hp-e.max*.45); } } if(i===420){ e.down=0; e.act=null; e.gims=['phase']; e.gim='phase'; e.phC=0; e.cd=99; }
        if(i===5){ e.down=0; e.gims=['thorns']; e.gim='thorns'; for(let k=0;k<5;k++){ const s=B.slots[0]; Bt.strike({s:s.s,slot:s,x:e.x,y:e.y,vx:1,vy:0,k:1,n:0,t:0,tr:[]}, e);} }
        if(i===440){ e.gims=['guard']; e.gim='guard'; }
        if(i===140){ B.run.items.push({p:'ice'}); Bt.useItem(0,'drink'); Bt.useItem(0,'use'); Bt.useItem(0,'use'); Bt.useItem(0,'throw'); }
        if(i===150){ const q=Bt.addEnemy('rush', B.p.x+2, B.p.y); q.frz=1; const s=B.slots[2]; Bt.strike({s:s.s,slot:s,x:q.x,y:q.y,vx:1,vy:0,k:1,n:0,t:0,tr:[]}, q); }
        if(i===160){ for(let k=0;k<4;k++) B.eb.push({x:B.p.x+1,y:B.p.y,vx:0,vy:0,r:.2,t:0,l:9,dead:false}); B.bombs_left=2; Bt.paused=false; Bt.bomb(); Bt.paused=true; }
        if(i===170){ Bt.paused=false; Bt.roll(1,0); Bt.paused=true; } if(i===180){ B.god=false; B.p.inv=0; B.hp=Math.round(B.P.maxHp*.2); Bt.damage(1,null); B.god=true; }
        const st=()=>{const s=B.slots[0]; Bt.strike({s:s.s,slot:s,x:e.x+(B.p.x>e.x?-1:1)*.1,y:e.y,vx:(e.x-B.p.x),vy:(e.y-B.p.y),k:1,n:0,t:0,tr:[]}, e);};
        if(i===560){ e.down=0; e.act=null; e.gims=['armor']; e.gim='armor'; e.open=0; st(); e.open=B.t+1; st(); }
        if(i===580){ e.gims=['reflect']; e.gim='reflect'; e.bar=B.t+1; st(); e.bar=0; }
        if(i===600){ e.gims=['regen']; e.gim='regen'; e.lastHit=B.t-3; e.hp=Math.min(e.hp,e.max*.5); }
        if(i===640){ e.gims=['front']; e.gim='front'; e.act=null; e.bkT=0; e.down=0; e.gOff=0; st(); const s=B.slots[0]; Bt.strike({s:s.s,slot:s,x:e.x,y:e.y,vx:(B.p.x-e.x),vy:(B.p.y-e.y),k:1,n:0,t:0,tr:[]}, e); } /* 正面（防がれる）と、背中から */
        if(i===470 && e.gd){ for(const q of e.gd){ const s=B.slots[0]; B.balls.push({s:s.s,slot:s,x:q.x||e.x,y:q.y||e.y,vx:1,vy:0,bn:3,t:0,ret:false,k:1,n:0,tr:[],rot:0}); } }
        Bt.tick(1/60); if(Bt.B!==B) break; } Bt.paused=false;}""")
    g.evaluate("()=>__g.Battle.stop()")
    # ボスの必殺技を、一度も当たらずにやりすごす（見切った）と、再生のはじまり
    go('glacier','boss',[])
    g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;B.god=true;const e=B.boss;e.born=3;e.hp=e.max=1e6;e.sp={t:'meteor',name:'テスト'};e.spN=0;e.hp=e.max*.6;e.down=0;e.cd=0;e.act=null;
      for(let i=0;i<60*14&&!window.__snd.has('mikiri');i++){Bt.tick(1/60);if(Bt.B!==B)break;}
      e.gims=['regen'];e.gim='regen';e.gOff=0;e.lastHit=B.t-3;e.hp=e.max*.5;for(let i=0;i<180&&!window.__snd.has('regen');i++){e.down=0;e.gOff=0;if(e.lastHit>B.t-2.6)e.lastHit=B.t-3;Bt.tick(1/60);if(Bt.B!==B)break;} if(!window.__snd.has('regen')) window.__rgDbg={same:Bt.B===B,state:B.state,dead:e.dead,hp:e.hp/e.max,lh:e.lastHit,t:B.t,rgS:e.rgS,gims:e.gims,gOff:e.gOff,down:e.down,under:e.under,big:!!e.big,stopT:B.stopT,boss:B.boss===e}; /* ブレイク中や、当たった直後は再生しないので、毎コマ戻す */ Bt.paused=false;}""")
    g.evaluate("()=>__g.Battle.stop()")
    # 2層の戦闘: 盗っ人・食いしんぼう・くす玉・分裂・危ない床
    go('cave','battle',[{'p':'pinseed'},{'p':'heal'}])
    g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;B.god=true;const th=Bt.addEnemy('thief',B.p.x+.1,B.p.y);th.born=3;const gl=Bt.addEnemy('glutton',B.p.x+1.2,B.p.y);gl.born=3;const s=B.slots[0];const bb={s:s.s,slot:s,x:gl.x-.3,y:gl.y,vx:3,vy:0,bn:3,t:0,ret:false,k:1,n:0,tr:[],rot:0};B.balls.push(bb);
      Bt.useItem(0,'use'); for(let i=0;i<60*8;i++){ if(i===20){ for(const q of B.en) if(q.pin){ Bt.hurt(q,999); break; } } if(i===30){ const sl=B.en.find(q=>q.xq&&q.xq.id==='slime'); } Bt.tick(1/60); if(Bt.B!==B) break; } Bt.paused=false;}""")
    g.evaluate("()=>__g.Battle.stop()")
    # 分裂（エリートのギミック）
    go('forest','elite',[])
    g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;B.god=true;const e=B.boss;e.gims=['split'];e.gim='split';Bt.hurt(e,e.hp-e.max*.6);for(let i=0;i<5;i++)Bt.tick(1/60);Bt.hurt(e,e.hp-e.max*.45); /* 予告（6割）→ 分裂（5割）の順に */for(let i=0;i<30;i++)Bt.tick(1/60);Bt.paused=false;}""")
    g.evaluate("()=>__g.Battle.stop()")
    # 雑魚の構え→突進→すき→すきを突く、ぎりぎりの回避
    go('forest','battle',[],3)
    g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;B.god=true;for(const q of B.en)q.dead=true;B.waves=[[]];const d=Bt.addEnemy('x:maskdeer',B.p.x,B.p.y-3);d.born=3;d.cd=0;d.hp=d.max=1e5;const k=Bt.addEnemy('x:hollowknight',B.p.x+2,B.p.y-3);k.born=3;k.cd=0;k.hp=k.max=1e5;
      for(let i=0;i<60*14;i++){ if(d.open2>B.t&&!window.__snd.has('punish')){ const s=B.slots[0]; Bt.strike({s:s.s,slot:s,x:d.x,y:d.y,vx:1,vy:0,k:1,n:0,t:0,tr:[]}, d); }
        if(i===30){ B.hp=Math.max(1,Math.round(B.P.maxHp*.1)); }
        if(i===60){ B.p.rollCd=0; B.eb.push({x:B.p.x+.5,y:B.p.y,vx:0,vy:0,r:.2,t:0,l:9,dead:false}); Bt.paused=false; Bt.roll(1,0); Bt.paused=true; }
        Bt.tick(1/60); if(Bt.B!==B) break; } Bt.paused=false;}""")
    g.evaluate("()=>__g.Battle.stop()")
    # 危ない床（敵の罠）: 火山の雑魚を待つ
    go('cave','battle',[],3)
    g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;B.manual=true;for(let i=0;i<60*60&&!window.__snd.has('trap');i++){Bt.tick(1/60); if(Bt.B!==B) break;}}""")
    g.evaluate("()=>__g.Battle.stop()")
    # 画面: 進化・極み玉・カース・拾う
    g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',9);r.phase='map';r.balls=[C.mk('fire',3),C.mk('bomb',3),C.mk('thunder',3),C.mk('pierce',3)];r.hard=true;UI.run=r;UI.map()}"""); g.wait_for_timeout(300)
    for i,j in [(0,1),(1,2)]:
        g.evaluate("()=>document.getElementById('bb').click()"); g.wait_for_timeout(200); g.evaluate(f"()=>{{const b=document.querySelectorAll('#modal button.ball');b[{i}].click();}}"); g.wait_for_timeout(100); g.evaluate(f"()=>{{const b=document.querySelectorAll('#modal button.ball');b[{j}].click();}}"); g.wait_for_timeout(100); g.evaluate("()=>{const f=document.getElementById('fu'); f&&f.click()}"); g.wait_for_timeout(200); g.evaluate("()=>{const o=document.getElementById('ok'); o&&o.click(); const c=document.getElementById('mClose'); c&&c.click()}"); g.wait_for_timeout(200)
    g.evaluate("()=>document.getElementById('bb').click()"); g.wait_for_timeout(200); g.evaluate("()=>{document.querySelectorAll('#modal button.ball')[0].click()}"); g.wait_for_timeout(150); g.evaluate("()=>{document.querySelectorAll('#modal button.ball')[1].click()}"); g.wait_for_timeout(150); g.evaluate("()=>{const f=document.getElementById('fu'); f&&f.click()}"); g.wait_for_timeout(200); g.evaluate("()=>{const o=document.getElementById('ok'); o&&o.click()}")
    g.evaluate("""()=>{const {UI}=__g,r=UI.run;r.phase='reward';r.reward={gold:1,h:0,cards:[{k:'curse',c:'night',r:4},{k:'item',it:{p:'heal'},r:0},{k:'curse',c:'lamp',r:4}]};UI.reward()}"""); g.wait_for_timeout(300); g.evaluate("()=>document.querySelectorAll('.card')[0].click()"); g.wait_for_timeout(900)
    g.evaluate("""()=>{const {UI}=__g,r=UI.run;r.phase='reward';r.reward={gold:1,h:0,cards:[{k:'item',it:{p:'heal'},r:0},{k:'item',it:{p:'ice'},r:0},{k:'item',it:{p:'fire'},r:0}]};UI.reward()}"""); g.wait_for_timeout(300); g.evaluate("()=>document.querySelectorAll('.card')[0].click()"); g.wait_for_timeout(900)
    print('玉', g.evaluate("()=>__g.UI.run.balls.map(b=>[b.e,b.e2,b.lv])"))
    got=g.evaluate("()=>[...window.__snd]"); miss=[k for k in NEW if k not in got]
    lack=g.evaluate("()=>__g.D.ELS.filter(k=>!SFX.elNames.includes(k))"); print('当たる音の層がない玉', lack); miss += ['el:'+k for k in lack]
    names=g.evaluate("()=>SFX.names"); print('新しい音', len(NEW), '鳴った', len(NEW)-len(miss), '鳴らなかった', miss, '名前のない音', [k for k in got if k not in names]); print('err', err[:3]); print('再生の記録', g.evaluate('()=>JSON.stringify(window.__rgDbg||null)')); b.close(); return miss
import sys
with sync_playwright() as p: m = run(p)
print("失敗", len(m), m); sys.exit(bool(m))
