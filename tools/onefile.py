"""お試し用: docs/ を index.html と art.json の2つにまとめる。 python3 tools/onefile.py <出力フォルダ>"""
import re, os, sys, json, glob, base64
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../docs/'); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
rd = lambda f: open(R+f, encoding='utf-8').read(); b64 = lambda f: 'data:image/webp;base64,' + base64.b64encode(open(R+f,'rb').read()).decode()
h, css = rd('index.html'), rd('style.css')
h = re.sub(r'<script id="gameEntryRoute">[\s\S]*?</script>', '', h)
css = re.sub(r'url\((assets/[^)]+)\)', lambda m: f'url({b64(m[1])})', css)
h = re.sub(r'<link rel="(icon|manifest)".*\n', '', h).replace(re.search(r'<link rel="stylesheet"[^>]*>', h)[0], f'<style>{css}</style>')
h = re.sub(r'src="(assets/[^"]+\.webp)"', lambda m: f'src="{b64(m[1])}"', h)
js = {f: rd(f) for f in ('data.js','core.js','fx.js','sfx.js','battle.js','ui.js')}
for f in js:
    js[f] = js[f].replace('`assets/${n}.webp`', 'ART[n]').replace('assets/${n}.webp', '${ART[n]}').replace('assets/map_${co.id}.webp', "${ART['map_'+co.id]}").replace('assets/${T[i][0]}.webp', '${ART[T[i][0]]}').replace('assets/node_chest.webp', "${ART.node_chest}")
    js[f] = js[f].replace('.npc[src*=merchant]', '.npc'); assert 'assets/' not in js[f], f
main = '\n'.join(js.values()).replace('</script', '<\\/script')
boot = """<script>(async()=>{const s=document.getElementById('screen'),say=t=>{s.innerHTML='<p class="say" style="padding:42vh 16px 0">'+t+'</p>'};say('じゅんびちゅう…');
try{const r=await fetch('art.json');if(!r.ok)throw 0;const a=await r.json();window.ART={};for(const k in a){const b=atob(a[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);ART[k]=URL.createObjectURL(new Blob([u],{type:'image/webp'}))}
const e=document.createElement('script');e.textContent=document.getElementById('game').textContent;document.body.append(e)}catch(e){say('読みこめませんでした。ページを開きなおしてください。')}})()</script>"""
h = re.sub(r'<script src="data\.js[^"]*">.*</script>', lambda m: f'<script type="text/plain" id="game">{main}</script>\n{boot}', h)
open(out+'/index.html','w',encoding='utf-8').write(h)
json.dump({os.path.basename(f)[:-5]: base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob(R+'assets/*.webp'))}, open(out+'/art.json','w'), indent=0)
