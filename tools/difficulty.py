# 難易度の測定: 7コース×3層×(通常/エリート/ボス)×(低/中/高ビルド) を同じ条件（seed・キャラ・装備・ボットの乱数）でくり返して測る
# 使い方: python3 tools/difficulty.py --port 8765 --out /tmp/diff_after.json [--reps 2] [--only forest] [--extra rare]
# 受けたダメージは B.meter で1発ずつ記録し、その分を戻す（倒れずに最後まで測る）。生き残れたか＝合計 < 本来の最大HP
import json, sys, argparse, time
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('--port', default='8765'); ap.add_argument('--out', required=True); ap.add_argument('--reps', type=int, default=2); ap.add_argument('--only', default=''); ap.add_argument('--kinds', default='battle,elite,boss'); ap.add_argument('--builds', default='low,mid,high'); ap.add_argument('--cap', type=int, default=150); ap.add_argument('--extra', default=''); ap.add_argument('--layers', default='1,2,3')
a = ap.parse_args()
COURSES = ['forest', 'cave', 'desert', 'glacier', 'volcano', 'space', 'mirror']
BUILDS = {
  'low': [{'b': 'fire', 'c': None, 'e': None, 'lv': 2}],
  'mid': [{'b': 'fire', 'c': None, 'e': None, 'lv': 3}, {'b': 'ice', 'c': None, 'e': None, 'lv': 3}, {'b': 'split', 'c': 'poison', 'e': None, 'lv': 3}],
  'high': [{'b': 'laser', 'c': 'aura', 'e': None, 'lv': 4}, {'b': 'split', 'c': 'aura', 'e': None, 'lv': 4}, {'b': 'fire', 'c': 'bomb', 'x': [], 'e': 5, 'lv': 4}],
}
FIGHT = r"""([bl,co,L,ty,seed,cap,extra])=>new Promise(res=>{const {UI,C,D}=__g;
 let s=seed>>>0;Math.random=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
 const r=C.newRun(co,1000+seed);r.phase='map';r.layer=L;r.char='';r.balls=bl;r.items=[];r.arts=[];UI.run=r;r.hp=C.derive(r,UI.perm()).maxHp;
 if(extra)r.forceRare=extra;
 const n=r.map.flat().find(n=>n.type===ty&&(ty!=='battle'||n.r>1))||r.map.flat().find(n=>n.type===ty);const q=r.map.flat().find(q=>q.next.includes(n.id));if(q){r.pos=q.id;r.path=[q.id];}UI.enter(n.id);
 const w=()=>{const Bt=__g.Battle,B=Bt.B;if(!(B&&B.state==='play'))return setTimeout(w,30);window.requestAnimationFrame=()=>0;
  const hp0=B.hp;B.manual=true;B.bot=window.__bot;const hits=[];B.meter=(d,src)=>{hits.push([Math.round(B.t*100)/100,d,src?(src.pat||(src.d&&src.d.pat)||(src.vx!==undefined?(src.big?'大弾':'弾'):'')||src.k||src.kind||'床'):'床']);B.hp+=d;};
  const seen=new Map();let ds=[],k=0,maxEb=0,dan=0,ebSum=0,rT=null;
  try{for(;k<60*cap&&Bt.B===B&&!B.done&&B.state==='play';k++){Bt.tick(1/60);for(const e of B.en)if(!seen.has(e))seen.set(e,e.max||0);maxEb=Math.max(maxEb,B.eb.length);ebSum+=B.eb.length;{const p=B.p;if(B.eb.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<1.6)||B.hz.some(h=>!h.mine&&Math.hypot(h.x-p.x,h.y-p.y)<h.r+.4)||(B.forbid&&Math.hypot(B.forbid.x-p.x,B.forbid.y-p.y)<B.forbid.R))dan++;}if(B.rareE&&rT===null)rT=B.t;if(k%12===0){const t0=performance.now();Bt.draw();ds.push(performance.now()-t0);}}}catch(e){res({err:String(e).slice(0,200)+' | '+String(e.stack||'').slice(0,600)});return}
  ds.sort((x,y)=>x-y);const tot=hits.reduce((x,h)=>x+h[1],0);let multi=0;for(let i=1;i<hits.length;i++)if(hits[i][0]-hits[i-1][0]<1.5)multi++;
  const src={};for(const h of hits){const k2=h[2]||'?';src[k2]=src[k2]||[0,0];src[k2][0]++;src[k2][1]=Math.max(src[k2][1],h[1]);}
  const ehp=[...seen.values()].reduce((x,y)=>x+y,0);
  const o={win:B.state==='win'||(!B.en.length&&B.state!=='play')||B.done&&B.state!=='lose',state:B.state,t:Math.round(B.t*10)/10,hp0,tot,hits:hits.length,max:hits.reduce((x,h)=>Math.max(x,h[1]),0),multi,src,ehp:Math.round(ehp),dps:Math.round(ehp/Math.max(1,B.t)),maxEb,davg:Math.round(ds.reduce((x,y)=>x+y,0)/Math.max(1,ds.length)*10)/10,dp99:Math.round((ds[Math.floor(ds.length*.99)]||0)*10)/10,title:B.title||'',rare:B.rare||'',danger:Math.round(dan/Math.max(1,k)*1000)/10,ebAvg:Math.round(ebSum/Math.max(1,k)*10)/10,rareT:rT,rareWin:B.rareWin||null,rareLeft:!!(B.rareE&&B.rareE.left)};
  if(Bt.B===B)Bt.stop();res(o)};w()})"""
out = []
t0 = time.time()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    def fight(*args):
        g = b.new_page(viewport={'width': 390, 'height': 844}); g.set_default_timeout(300000)
        g.goto(f'http://localhost:{a.port}/?debug'); g.wait_for_timeout(400)
        g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{}}))"); g.reload(); g.wait_for_timeout(600); g.add_script_tag(path='/home/claude/magik-roguelike/tests/bot.js'); g.wait_for_timeout(150)
        try: o = g.evaluate(FIGHT, list(args))
        except Exception as e: o = {'err': str(e)[:200]}
        g.close(); return o
    cos = [a.only] if a.only else COURSES
    for co in cos:
        for L in [int(x) for x in a.layers.split(',')]:
            for ty in a.kinds.split(','):
                for bn in a.builds.split(','):
                    for rep in range(a.reps):
                        o = fight(BUILDS[bn], co, L, ty, 7 + rep * 101, a.cap, a.extra); o.update(co=co, L=L, ty=ty, build=bn, rep=rep); out.append(o)
                        print(json.dumps(o, ensure_ascii=False)[:230], flush=True)
                        json.dump(out, open(a.out, 'w'), ensure_ascii=False)
    b.close()
print('done', len(out), round(time.time() - t0), 's')
