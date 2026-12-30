"""Native Chromium / actual game entry point, DEV-only opt-in and exact PCM cycle.
Uses a test-only internally generated periodic sine tone (no production media registration).
Run from repo root: python tests/recorded_bgm.browser.test.py
"""
import os, subprocess, tempfile, wave, math, struct
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent/'docs'
with tempfile.TemporaryDirectory() as td:
 test=Path(td)/'guard-tone.mp3'
 wav=Path(td)/'guard-tone.wav'
 sr=48000
 # 0.25s guards on each side of exact 1s period. The full file is not the loop.
 with wave.open(str(wav),'wb') as w:
  w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr)
  w.writeframes(b''.join(struct.pack('<hh',round(7000*math.sin(2*math.pi*240*(i-12000)/sr)),round(6000*math.sin(2*math.pi*360*(i-12000)/sr))) for i in range(72000)))
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-c:a','libmp3lame','-b:a','320k',str(test)],check=True)
 fixture=test.read_bytes()
 class Quiet(SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
  def do_GET(self):
   if self.path=='/audio/musa/guard-tone.mp3':
    self.send_response(200);self.send_header('Content-Type','audio/mpeg');self.send_header('Content-Length',str(len(fixture)));self.end_headers()
    try:self.wfile.write(fixture)
    except BrokenPipeError:pass
    return
   super().do_GET()
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
 Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_port}'
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--autoplay-policy=no-user-gesture-required'])
   page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
   errors=[];requests=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('request',lambda req:requests.append(req.url) if '/audio/musa/' in req.url else None)
   page.goto(base+'/?debug',wait_until='domcontentloaded')
   assert page.evaluate("RECORDEDBGM.keys().length===0 && !MUS.recordedEnabled")
   page.evaluate("localStorage.setItem('mahoudama.dev.opt',JSON.stringify({recorded:true,dex:true}))")
   page.reload(wait_until='domcontentloaded')
   assert not page.evaluate('MUS.recordedEnabled')
   assert page.locator('#devBtn').count()==0 and not requests
   page.evaluate("localStorage.setItem('mahoudama.dev.opt',JSON.stringify({recorded:false,dex:true}))")
   page.goto(base+'/?dev=1&debug',wait_until='domcontentloaded')
   assert not page.evaluate('MUS.recordedEnabled') and not requests
   page.locator('#devBtn').click()
   toggle=page.locator('button[data-d="recorded"]')
   assert toggle.get_attribute('aria-checked')=='false'
   toggle.click();assert toggle.get_attribute('aria-checked')=='true'
   assert page.evaluate("MUS.recordedEnabled && RECORDEDBGM.keys().length===0")
   page.locator('#mClose').click()
   assert not requests,'empty candidate must never request recorded assets'
   page.evaluate("""()=>{window.testLoop=[];const fn=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(t,o){if(this.loop&&this.loopEnd>0&&this.buffer)window.testLoop.push({t,o,start:this.loopStart,end:this.loopEnd,buffer:this.buffer});return fn.apply(this,arguments);};
    RECORDEDBGM.configure({'battle_overworld@4':{src:'audio/musa/guard-tone.mp3',name:'Guard test only',gain:.55,bpm:120,loopStartFrame:12000,loopEndFrame:60000,sourceRate:48000,duration:1.5,channels:2}});
    MUS.playBattle('overworld',4,'boss');
   }""")
   page.wait_for_function("RECORDEDBGM.mode==='buffer' && RECORDEDBGM.active==='battle_overworld@4'")
   assert page.evaluate("MUS.cur==='battle_overworld' && MUS.floor===4 && MUS.step()===.125 && MUS.titles.battle_overworld.length===4")
   info=page.evaluate("""async()=>{const x=window.testLoop[0],sr=x.buffer.sampleRate;const n=Math.round((x.end-x.start)*sr);
     // Offline render from same actual decoded native PCM and exact loop points.
     const a=new OfflineAudioContext(2,n*3,sr),s=a.createBufferSource();s.buffer=x.buffer;s.loop=true;s.loopStart=x.start;s.loopEnd=x.end;s.connect(a.destination);s.start(0,x.start);
     const b=await a.startRendering();let max=0,count=0;for(let ch=0;ch<2;ch++){const data=b.getChannelData(ch);for(let i=0;i<n;i++)max=Math.max(max,Math.abs(data[i]-data[i+n]),Math.abs(data[i]-data[i+2*n]));for(const v of data)if(Math.abs(v)>1e-3)count++;}
     return {sr,first:Math.round(x.start*sr),last:Math.round(x.end*sr),n,max,count};}""")
   assert info['first']==round(info['sr']*.25) and info['last']==round(info['sr']*1.25) and info['n']==info['sr'],info
   assert info['max']<1e-5 and info['count']>10000,info
   # One file fetch and same-track route must not restart.
   page.evaluate("MUS.playBattle('overworld',4,'boss')")
   assert len(requests)==1 and page.evaluate("testLoop.length")==1
   page.evaluate("MUS.pause()");assert page.evaluate("MUS.pos()===null")
   page.evaluate("MUS.resume()");page.wait_for_function("testLoop.length===2 && MUS.pos()!==null")
   # Button off should immediately fall back to the old boss, never leave DEV recording playing.
   page.locator('#devBtn').click();page.locator('button[data-d="recorded"]').click()
   assert page.evaluate("!MUS.recordedEnabled && RECORDEDBGM.active===null && RECORDEDBGM.pending===null && MUS.cur==='boss_overworld'")
   page.locator('#mClose').click()
   assert not errors,errors
   print('PASS native DEV opt-in/default OFF/empty catalog, actual MP3 guard loop, same-track idempotence, pause/resume, fallback',info)
   browser.close()
 finally:server.shutdown()
