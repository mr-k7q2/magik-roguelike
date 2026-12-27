# python3 -I tools/fusion_sim.py 出力.jsonl [何番目/何分割] — 合成できる全組の玉を、同じ戦闘（森の2層目・同じ乱数・自動の手）で1つずつ戦わせて測る。サーバーを 8765 で立ててから
#   戦闘は2つ: ふつうの戦闘（森の2層目。たくさんの敵で暴走を見る）とボス戦（森の1層目のボス。倒す早さで強さを見る）
#   測るもの: 片づけるまでの時間、毎秒のダメージ、画面の玉・効果・床の数の最大、1コマのダメージの最大、いちばん重いコマ（暴走・無限ループの見張り）
import json, sys
from playwright.sync_api import sync_playwright
out = sys.argv[1]; part, parts = (map(int, sys.argv[2].split('/')) if len(sys.argv) > 2 else (0, 1))
R = '/home/claude/magik-roguelike/'
LIST = """()=>{const {C,D}=__g,run={arts:[],curses:[],char:''},B=[];D.ELS.forEach(k=>B.push({b:k,c:null,e:null,lv:3}));D.EVOS.forEach((e,i)=>{if(e.els.length===2)B.push({b:e.els[0],c:e.els[1],e:i,lv:3})});
 const out=[];for(const x of B)for(const y of B){if(x===y||!C.canFuse(run,x,y))continue;const z=C.fused(x,y),a=C.els(y),fo=a.some(k=>D.BALLS[k].fo),kind=x.e!==null&&y.e===null&&z.e===x.e&&C.dexKey(z)===C.dexKey(x)?'B':fo?'A':'old';out.push({z,kind,name:C.ballName(z)})}
 for(const x of B)out.push({z:x,kind:'single',name:C.ballName(x)});return out}"""
RUN = """async([z,seed,typ])=>{const {UI,C}=__g;const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};Math.random=mul(seed);
 const r=C.newRun('forest',7);r.phase='map';r.layer=typ==='boss'?1:2;r.balls=[z];r.items=[];r.hp=99;UI.run=r;const n=typ==='boss'?r.map.flat().find(n=>n.type==='boss'):r.map.flat().find(n=>n.type==='battle'&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));if(q){r.pos=q.id;r.path=[q.id];}UI.enter(n.id);
 for(let i=0;i<400&&!(__g.Battle.B&&__g.Battle.B.ready);i++)await new Promise(r=>setTimeout(r,25));window.requestAnimationFrame=()=>0;const Bt=__g.Battle,B=Bt.B;Math.random=mul(seed+1);B.god=true;B.manual=true;B.bot=window.__bot;
 let seen=false,dmg=0,mx={balls:0,fx:0,hz:0,eb:0,tick:0,td:0},hp=new Map(),tw=0,t0=performance.now(),clear=null;
 for(let k=0;k<60*(typ==='boss'?90:40)&&Bt.B===B&&!B.done;k++){const a=performance.now();Bt.tick(1/60);const ms=performance.now()-a;tw+=ms;let td=0;for(const e of B.en){const p=hp.has(e)?hp.get(e):e.hp;if(p>e.hp)td+=p-Math.max(0,e.hp);hp.set(e,e.hp);}dmg+=td;
  mx.balls=Math.max(mx.balls,B.balls.length);mx.fx=Math.max(mx.fx,B.fx.length);mx.hz=Math.max(mx.hz,B.hz.filter(h=>h.mine).length);mx.tick=Math.max(mx.tick,ms);mx.td=Math.max(mx.td,td);
  if(B.en.some(e=>!e.dead))seen=true;if(clear===null&&(B.state==='win'||B.done||(seen&&B.state==='play'&&!B.en.some(e=>!e.dead)&&!(B.q&&B.q.length)&&(!B.waves||B.wave>=B.waves.length-1))))clear=B.t;if(performance.now()-t0>20000)break;}
 const o={t:clear,simT:B.t,dmg:Math.round(dmg),dps:Math.round(dmg/Math.max(1,clear||B.t)),...Object.fromEntries(Object.entries(mx).map(([k,v])=>[k,Math.round(v*10)/10])),wall:Math.round(performance.now()-t0),kills:B.kills};if(Bt.B===B)Bt.stop();return o}"""
with sync_playwright() as p, open(out, 'a') as f:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800); g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{}}))"); g.reload(); g.wait_for_timeout(800)
    g.add_script_tag(path=R + 'tests/bot.js'); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
    L = g.evaluate(LIST)[part::parts]
    for i, it in enumerate(L):
        err.clear()
        try: r = g.evaluate(RUN, [it['z'], 4242, 'battle']); rb = g.evaluate(RUN, [it['z'], 4242, 'boss']); r.update({'boss_' + k: v for k, v in rb.items() if k in ('t', 'dps', 'td', 'tick', 'balls', 'fx', 'hz', 'simT')})
        except Exception as e: r = {'crash': str(e)[:200]}; g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800); g.add_script_tag(path=R + 'tests/bot.js'); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
        r.update(name=it['name'], kind=it['kind'], z=it['z'], err=err[:2]); f.write(json.dumps(r, ensure_ascii=False) + '\n'); f.flush()
        if i % 50 == 0: print(i, len(L), it['name'], r.get('t'), r.get('dps'), flush=True)
