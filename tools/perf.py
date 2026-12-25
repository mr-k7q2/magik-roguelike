# スマホの重さの代わりの測定: 390x844・DPR3・CPUを4倍おそくして、1コマにかかる時間（tick+draw）を測る
import json, sys
from playwright.sync_api import sync_playwright
URL='http://localhost:8765/?dev=1&debug'
MAKE = """([c,t,lay,bs,arts])=>{const {UI,C,D}=__g,r=C.newRun(c,7);r.phase='map';r.layer=lay;r.balls=bs.map(x=>typeof x==='number'?{b:D.EVOS[x].els[0],c:D.EVOS[x].els[1]||null,x:D.EVOS[x].els.slice(2),e:x,lv:5}:C.mk(x,5));r.arts=arts;r.items=[];const n=r.map.flat().find(n=>n.type===t&&n.r>0)||r.map.flat().find(n=>n.type===t);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q?q.id:null;r.path=q?[q.id]:[];r.hp=99;UI.run=r;UI.enter(n.id)}"""
SC = [
  ('火山3層・玉10個', ['volcano','battle',3,['fire','ice','thunder','bomb','seed','bug','split','laser','rang','wind'],['bells','moon2','spring']]),
]
SC0 = [
  ('森・ふつうの戦闘', ['forest','battle',1,['fire','ice'],[]]),
  ('火山3層・玉10個', ['volcano','battle',3,['fire','ice','thunder','bomb','seed','bug','split','laser','rang','wind'],['bells','moon2','spring']]),
  ('宇宙・ボス', ['space','boss',3,['fire',12,19,13,20],['bells']]),
  ('鏡・エリート', ['mirror','elite',3,[18,16,14,15,8],['tseed','bells']]),
]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--disable-background-networking'])
    c=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=int(sys.argv[1]) if len(sys.argv)>1 else 3, has_touch=True, is_mobile=True); g=c.new_page(); err=[]; g.on('pageerror', lambda e: err.append(str(e)))
    cdp=c.new_cdp_session(g); g.goto(URL); g.wait_for_timeout(1500); cdp.send('Emulation.setCPUThrottlingRate', {'rate': int(sys.argv[2]) if len(sys.argv)>2 else 4})
    for name, a in SC:
        g.evaluate(MAKE, a); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.ready", timeout=60000)
        g.add_script_tag(path='/home/claude/magik-roguelike/tests/bot.js')
        r=g.evaluate("""async()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;B.manual=true;B.bot=window.__bot;const ts=[],dr=[],tk=[],spk=[],ops=[]; const cx=document.getElementById('cv').getContext('2d'); let cnt=0; for(const m of ['drawImage','fill','stroke','fillText','strokeText','fillRect','arc','createRadialGradient','createLinearGradient']){ const o=cx[m].bind(cx); cx[m]=(...a)=>{cnt++;return o(...a)}; }let mb=0,mf=0,me=0,meb=0;
          for(let i=0;i<420;i++){ const t0=performance.now(); Bt.tick(1/60); const t1=performance.now(); if(Bt.B!==B||B.done) break; cnt=0; Bt.draw(); ops.push(cnt); const t2=performance.now(); tk.push(t1-t0); dr.push(t2-t1); if(t2-t1>100&&spk.length<6){const k={};for(const f of B.fx)k[f.k]=(k[f.k]||0)+1; spk.push({ms:Math.round(t2-t1),fx:k,glare:!!B.glare,spc:!!B.spc,cbBig:!!(B.cbBig&&B.t-B.cbBig.t<1),slow:B.slowT>0,hz:B.hz.length,stop:B.stop>0,wells:(B.wells||[]).length,tur:(B.tur||[]).length,cb:B.cb,i,en:B.en.map(e=>e.img+(e.mini?'m':'')+(e.frz>0?'F':'')+(e.wet>0?'W':'')).join(',')});} ts.push(t2-t0); mb=Math.max(mb,B.balls.length); mf=Math.max(mf,B.fx.length); me=Math.max(me,B.en.length); meb=Math.max(meb,B.eb.length); if(i%20===0) await new Promise(r=>setTimeout(r,0)); }
          const q=a=>{const s=[...a].sort((x,y)=>x-y);return {avg:+(s.reduce((x,y)=>x+y,0)/s.length).toFixed(2),p95:+s[Math.floor(s.length*.95)].toFixed(2)}};
          const big=dr.map((v,i)=>[+v.toFixed(0),i]).sort((a,b)=>b[0]-a[0]).slice(0,6); return {spk,big,ops:q(ops),n:ts.length,tick:q(tk),draw:q(dr),maxBalls:mb,maxFx:mf,maxEn:me,maxEB:meb}}""")
        print(name, json.dumps(r, ensure_ascii=False), flush=True); g.evaluate("()=>__g.Battle.stop()")
    print('err', err[:3]); b.close()
