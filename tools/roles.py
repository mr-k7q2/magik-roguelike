import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader']); g=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True).new_page(); err=[]; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(1500)
    act={}; fails=[]
    for co in (__import__('sys').argv[1].split(',') if len(__import__('sys').argv)>1 else ['forest','cave','desert','glacier','volcano','space','mirror']):
        g.evaluate("""(co)=>{const {UI,C}=__g,r=C.newRun(co,9);r.phase='map';r.layer=3;r.balls=[C.mk('ice',1)];r.hp=999;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle'&&n.r>2);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];UI.enter(n.id)}""", co)
        g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.ready", timeout=30000)
        r=g.evaluate("""(co)=>{const Bt=__g.Battle,B=Bt.B,D=__g.D;Bt.paused=true;B.god=true;B.slots.forEach(s=>s.ready=false);B.small=[];const out={};
          for(const q of D.EXTRA[co].filter(q=>q.nw)){ for(const e of B.en) e.dead=true; B.en=[]; B.eb=[]; B.hz=[]; B.grw=[]; B.waves=[[]]; B.wave=1; const dm=Bt.addEnemy('rush', 1.5, 2.2); dm.hp=dm.max=1e9; dm.spd=0; dm.touch=0; dm.born=2;
            const e=Bt.addEnemy('x:'+q.id, B.p.x, Math.max(2.5,B.p.y-4.5)); e.born=2; e.cd=0; let shots=0, zones=0, tel=0, moved=0, under=0, beam=0, grw=0, au=false; const x0=e.x,y0=e.y;
            if(q.role==='healer'){ const a=Bt.addEnemy('rush', e.x+1, e.y); a.hp=1; a.born=2; }
            if(q.role==='aura'){ const a=Bt.addEnemy('rush', e.x, e.y+.7); a.born=2; a.spd=0; }
            for(let i=0;i<60*7;i++){ const n0=B.eb.length; Bt.tick(1/60); if(B.eb.length>n0) shots++; if(B.hz.some(h=>!h.mine)) zones++; if(e.tel) tel++; if(e.under) under++; if(e.beam) beam++; grw=Math.max(grw,B.grw.length); if(B.en.some(z=>z!==e&&z.auraT>B.t)) au=true; if(Bt.B!==B) break; }
            out[q.id]={role:q.role, shots, zones:zones>0, tel:tel>0, under:under>0, beam, moved:+Math.hypot(e.x-x0,e.y-y0).toFixed(1), dead:e.dead, grw, aura: q.role==='aura' ? au : null}; }
          Bt.paused=false; return out}""", co)
        for k,v in r.items():
            ok = {'homing':v['shots']>0,'fan':v['shots']>0,'wave':v['shots']>0,'ring':v['shots']>0,'kite':v['shots']>0,'orbit':v['shots']>0,'sniper':v['shots']>0 and v['tel'],
                  'mortar':v['zones'],'lancer':v['tel'],'feint':v['tel'],'summon':True,'healer':v['beam']>0,'aura':v['aura'],'bomber':v['dead'],'burrow':v['under'],'mason':v['grw']>0}[v['role']]
            act[v['role']]=act.get(v['role'],0)+(1 if ok else 0)
            if not ok: fails.append((co,k,v))
        g.evaluate("()=>__g.Battle.stop()")
    print('動きごとの成功', act); print('うまく動かない', fails[:8]); print('err', err[:3]); b.close()
