#!/usr/bin/env python3
"""Four independently composed Little Hexes rare boss loops. No samples or melodies
from commercial games. Offline synthesis at 32 kHz, circular tails, original score.
Run: python tools/generate_rare_l3_music.py --out docs/audio/rare
"""
import argparse, json, math, pathlib, re, subprocess, tempfile
import numpy as np
from scipy.io import wavfile
from scipy import signal

SR=32000
TAU=2*np.pi
D=np.float32
def hz(m): return 440*2**((m-69)/12)
def db(a): return 20*np.log10(max(float(a),1e-10))
def env(t,a,d,s,r,dur):
    return (np.minimum(1,t/max(a,.001))*np.where(t>a,s+(1-s)*np.exp(-np.maximum(0,t-a)/max(d,.001)),1)*np.exp(-np.maximum(0,t-dur)/max(r,.001))).astype(D)
def synth(kind,m,dur,rng,vel=1):
    f=hz(m); length=dur+(.42 if kind in ['bow','brass','organ','choir','wind','bassoon'] else .22)
    t=np.arange(int(length*SR),dtype=D)/SR
    v=.0015*np.sin(TAU*5.1*t); p=TAU*f*t; random=rng.random
    def tone(parts,phase=p):
        z=np.zeros(len(t),dtype=D)
        for i,a in enumerate(parts,1):
            if i*f<SR*.45: z+=a*np.sin(i*phase+random()*.30)
        return z
    n=rng.standard_normal(len(t)).astype(D)
    if kind=='pick':
        # Driven electric/wooden pluck, independently voiced not a copied guitar sound.
        z=np.zeros_like(t)
        for h,a in enumerate([1,.69,.48,.36,.27,.17,.11,.075],1):
            if h*f<SR*.45: z+=a*np.sin(h*p+random()*.65)*np.exp(-t*(.8+.65*h))
        z=np.tanh(z*1.55)*.78+n*.055*np.exp(-t*95)
        z*=env(t,.005,.2,.8,.065,dur)
    elif kind in ['dulcimer','harpsi','piano']:
        amps={'dulcimer':[1,.56,.30,.19,.12,.08,.05],
              'harpsi':[.65,1,.62,.45,.33,.22,.13,.1],
              'piano':[1,.60,.26,.18,.11,.07,.045]}[kind]
        z=np.zeros_like(t)
        for h,a in enumerate(amps,1):
            if h*f<SR*.45:
                decay=(1.5+h*.5)*(1.35 if kind=='harpsi' else .88 if kind=='piano' else 1)
                z+=a*(np.sin(h*p*(1+h*.00014)+random()*.24)+.24*np.sin(h*p*1.0017))*np.exp(-t*decay)
        z+=n*.025*np.exp(-t*120)
        z*=env(t,.004,.16,.8,.11,dur)
    elif kind in ['bow','brass','wind','bassoon','choir','organ']:
        parts={'bow':[.85,.48,.36,.33,.24,.17,.13,.1],
               'brass':[.8,.72,.34,.38,.17,.1,.08],
               'wind':[1,.12,.32,.08,.15,.05],
               'bassoon':[.65,.82,.42,.22,.18,.17,.07],
               'choir':[.92,.42,.18,.28,.11,.08],
               'organ':[1,.48,.68,.26,.18,.14,.09]}[kind]
        ph=p+(0 if kind=='organ' else .19*np.sin(TAU*4.9*t))
        z=tone(parts,ph)
        if kind in ['bow','choir']: z=.73*z+.27*tone(parts,ph*1.002)
        if kind in ['wind','bassoon']:z+=.012*n
        if kind=='brass': z=np.tanh(z*.85)*1.4
        att={'bow':.08,'brass':.035,'wind':.05,'bassoon':.06,'choir':.15,'organ':.018}[kind]
        z*=env(t,att,.18,.77,.13,dur)
    elif kind=='bass':
        z=(np.sin(p)+.3*np.sin(2*p)+.18*np.sin(3*p))*env(t,.008,.12,.65,.06,dur)
    elif kind in ['kick','tom','frame','brush','snare','wood','cym','boom','rattle']:
        # Percussion is independently generated from modes/noise, no audio samples.
        if kind in ['kick','tom','frame','boom']:
            fs={'kick':53,'tom':f,'frame':f*.85,'boom':41}[kind]; fall={'kick':87,'tom':45,'frame':25,'boom':52}[kind]; rate={'kick':19,'tom':10,'frame':15,'boom':5}[kind]
            ph=TAU*(fs*t+fall*(1-np.exp(-t*rate))/rate)
            z=(np.sin(ph)*np.exp(-t*(7 if kind=='boom' else 12))+ .24*np.sin(ph*1.66)*np.exp(-t*24)+.09*n*np.exp(-t*70))
        else:
            # differentiated percussion colors
            cutoff={'brush':2400,'snare':1600,'wood':950,'cym':4300,'rattle':3100}[kind]
            hp=signal.sosfilt(signal.butter(2,cutoff,fs=SR,btype='highpass',output='sos'),n)
            rate={'brush':17,'snare':24,'wood':55,'cym':6,'rattle':35}[kind]
            z=hp*np.exp(-t*rate)*(.6 if kind=='cym' else .9)
            if kind in ['snare','wood','rattle']:
                z+=.45*np.sin(TAU*f*t)*np.exp(-t*(38 if kind=='wood' else 24))
        z*=np.minimum(t/.002,1)*np.exp(-np.maximum(0,t-dur)/.06)
    else: raise ValueError(kind)
    # Every sound has a zero-crossing-compatible tail even before circular mix.
    ln=min(len(z),int(.035*SR));z[-ln:]*=np.linspace(1,0,ln)
    return z.astype(D)*vel

class Score:
    def __init__(self,key,bpm,beats,bars,seed):
        self.key=key;self.bpm=bpm;self.beats=beats;self.bars=bars;self.sec=bars*beats*60/bpm
        self.n=round(self.sec*SR);self.dry=np.zeros((self.n,2),D);self.wet=np.zeros_like(self.dry)
        self.rng=np.random.default_rng(seed);self.events=[]
    def hit(self,bar,bt,k,m,d,v,pan=0,wet=.16,human=.005):
        t=(bar*self.beats+bt)*60/self.bpm+(self.rng.uniform(-human,human) if human else 0)
        pos=round(t*SR)%self.n
        x=synth(k,m,d*60/self.bpm,self.rng,v*self.rng.uniform(.92,1.08))
        lr=np.array([math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)],D);y=x[:,None]*lr
        n=min(len(x),self.n-pos); self.dry[pos:pos+n]+=y[:n];self.wet[pos:pos+n]+=wet*y[:n]
        if len(x)>n:self.dry[:len(x)-n]+=y[n:];self.wet[:len(x)-n]+=wet*y[n:]
        self.events.append((bar,bt,k,m,d,round(v,3)))
    def chord(self,bar,bt,k,notes,d,v,pan=0,wet=.2):
        for j,m in enumerate(notes):self.hit(bar,bt,k,m,d,v/max(1,len(notes)**.34),np.clip(pan+(j-(len(notes)-1)/2)*.12,-.9,.9),wet)
    def output(self,wav):
        # Circular ambience has the same accumulated state at the wrap, no fade to silence.
        w=self.wet;out=self.dry.copy()
        for ms,gain,swap in [(47,.65,False),(83,.48,True),(139,.30,False),(193,.26,True),(263,.17,False),(381,.10,True),(512,.06,False)]:
            out+=np.roll(w[:,::-1] if swap else w,round(ms/1000*SR),axis=0)*gain
        out=signal.sosfilt(signal.butter(2,37,fs=SR,btype='highpass',output='sos'),out,axis=0).astype(D)
        out=np.tanh(out*.78)
        peak=max(float(np.max(np.abs(out))),1e-8);out*=.70/peak
        # Inaudible endpoint adjustment, sample-exact continuous wrap independent of codec.
        ln=round(.012*SR);a=out[-ln:].copy();b=out[:ln].copy(); mid=(a[-1]+b[0])*.5
        out[-ln:]+=np.linspace(0,1,ln,dtype=D)[:,None]*(mid-a[-1]);out[:ln]+=np.linspace(1,0,ln,dtype=D)[:,None]*(mid-b[0])
        wavfile.write(wav,SR,out)

# Each score is an independent original harmonic progression and melodic rhythm.
def exile():
    s=Score('rare_exile',132,4,48,817)
    chords=[(50,[62,65,69,76]),(46,[58,62,65,69]),(53,[60,65,69,72]),(45,[57,62,64,67]),
            (43,[55,58,62,69]),(48,[60,64,67,74]),(46,[58,62,65,69]),(45,[57,61,64,70])]
    # Distinct syncopation: picked-string groupings 3+3+2, lead answers on alternate bars.
    melodies=[[(.5,74,.5),(1.5,77,.75),(2.75,81,.5),(3.5,76,.4)],[(0,77,1.15),(1.75,74,.55),(2.5,69,1.1)],
              [(0.5,72,.7),(1.5,77,.5),(2.5,79,.8),(3.5,81,.4)],[(0,76,.65),(1,74,.75),(2.25,73,.55),(3.25,69,.7)],
              [(0,70,.9),(1.5,74,.6),(2.5,79,1.3)],[(.75,72,.7),(1.75,76,1.0),(3.25,74,.55)],
              [(0,77,.4),(.75,81,.6),(1.75,82,.6),(2.75,77,1)],[(0,76,.75),(1,70,.6),(2,73,.5),(3,69,.9)]]
    for b in range(48):
        root,ch=chords[b%8]; intro=b<4; br=16<=b<22 or 36<=b<40; peak=24<=b<36 or 40<=b<44; outro=b>=44
        # Two arcs, sections genuinely remove drums and bass, not just filter.
        s.chord(b,0,'bow',[x-12 for x in ch[:3]],3.75,.076 if br else .10 if peak else .063,-.22,.30)
        if br:
            for q in [0,2.5]:s.hit(b,q,'pick',ch[1]+12,1,.12,.38,.35)
            if b%4==1:s.hit(b,3,'frame',47,.7,.11,-.25,.26)
        else:
            for j,bt in enumerate([0,.75,1.5,2.25,3.25] if (intro or outro) else [0,.5,1.5,2,3,3.5]):
                s.hit(b,bt,'pick',ch[[0,2,1,3,2,0][j]%4]-12,.35,.14 if peak else .115,-.45,.1)
            for bt in [0,1.5,2.75] if peak else [0,2.5]:
                if not intro:s.hit(b,bt,'kick',35,.3,.18 if peak else .10,0,.06)
            if not intro and not outro:
                for bt in [1,3]:s.hit(b,bt,'snare',49,.25,.115 if peak else .078,.13,.1)
                if b%2:s.hit(b,3.75,'tom',48,.25,.125,-.3,.12)
            if peak or b in [12,15,22,23,35,39]:
                for bt in [0,1.5,2.75]:s.hit(b,bt,'bass',root-12,.7,.15 if peak else .09,0,.07)
            if peak and b%4==3:s.hit(b,3.5,'cym',80,.4,.075,.36,.25)
        if not intro and not br:
            for bt,m,d in melodies[b%8]:
                s.hit(b,bt,'pick',m,d,.19 if peak else .125,.27,.16)
                if peak:s.hit(b,bt+.025,'bow',m-12,d,.09,-.17,.27)
        if b in [23,39]:s.hit(b,3.25,'boom',35,.72,.18,0,.4)
    return s
def towerknight():
    s=Score('rare_towerknight',112,4,40,431)
    chords=[(52,[64,67,71,78]),(48,[60,64,67,71]),(47,[59,62,66,69]),(54,[66,69,72,76]),(45,[57,60,64,71]),(48,[60,64,67,78]),(47,[59,64,66,69]),(47,[59,63,66,72])]
    mel=[[(0,71,1.8),(2.5,76,1.2)],[(0,79,1.4),(2,76,1.1),(3.3,74,.6)],[(0,78,.8),(1.25,74,2.4)],[(0,72,1.5),(2,76,1.75)],
         [(0,69,.7),(1,72,1.4),(3,76,.9)],[(0,78,1.4),(2,79,1.65)],[(0,76,2.0),(2.75,74,1.1)],[(0,72,1.25),(1.75,71,2.05)]]
    for b in range(40):
        root,ch=chords[b%8]; intro=b<4;break1=12<=b<16 or 28<=b<32;peak=16<=b<28 or 32<=b<36;outro=b>=36
        s.chord(b,0,'bow',[ch[0]-12,ch[1],ch[2],ch[-1]],3.7,.10 if peak else .065,-.32,.30)
        if break1:
            # exposed hammered strings and bowed response, no heavy rhythm.
            for j,bt in enumerate([0,1.75,3.25]):s.hit(b,bt,'dulcimer',ch[(j+b)%4]+(12 if j==2 else 0),.75,.10,.35,.35)
        else:
            for j,bt in enumerate([0,1,2.5] if (intro or outro) else [0,.75,2,3.25]):
                s.hit(b,bt,'dulcimer',ch[(b+j*2)%4],.65,.105,-.03 if j%2 else .32,.24)
            if not intro and not outro:
                s.hit(b,0,'frame',44,.8,.14,0,.25)
                if peak:
                    s.hit(b,2.5,'tom',43,.55,.12,-.25,.18)
                    if b%2:s.hit(b,3.5,'tom',49,.45,.09,.31,.17)
            if peak:
                s.chord(b,0,'brass',[ch[0],ch[2]],2.55,.10,.22,.32)
                s.chord(b,2.75,'brass',[ch[1],ch[-1]],.9,.07,.22,.25)
                s.hit(b,0,'bass',root-12,1.8,.129,0,.12)
                if b%2:s.hit(b,2.5,'bass',root-12,.8,.085,0,.08)
        if not intro and (not break1 or b%2==0):
            for bt,m,d in mel[b%8]:
                s.hit(b,bt,'bow',m,d,.14 if peak else .105,.1,.27)
                if peak:s.hit(b,bt,'brass',m-12,d,.052,.29,.28)
        if b in [15,31]:s.hit(b,3,'boom',35,.9,.16,0,.29)
    return s
def hunter():
    s=Score('rare_nighthunter',152,4,48,919)
    chords=[(43,[55,58,62,69]),(51,[55,58,63,67]),(48,[60,63,67,74]),(50,[57,62,66,72]),
            (46,[58,62,65,72]),(48,[60,63,67,70]),(51,[55,58,63,70]),(50,[57,66,69,75])]
    # Gothic manic motif: varied punctuated 16ths instead of a constant ticking ostinato.
    mel=[[(0,79,.65),(.75,82,.4),(1.5,81,.6),(2.5,74,.4),(3,79,.75)],
         [(0,75,.75),(1.25,79,.75),(2.25,82,.65),(3.25,87,.55)],
         [(0,84,.5),(.75,79,.45),(1.25,75,.85),(2.5,77,.9)],
         [(0,81,1.0),(1.5,78,.45),(2.25,75,.45),(3,74,.8)],
         [(0,77,.7),(1,82,.65),(2,84,.35),(2.5,82,.45),(3.5,77,.4)],
         [(0,79,1.2),(1.75,75,.65),(2.75,72,1.0)],
         [(0,75,.7),(1,79,.5),(1.75,82,.6),(2.75,86,.9)],
         [(0,84,.55),(.75,81,.45),(1.5,78,.5),(2.5,75,.6),(3.5,78,.45)]]
    for b in range(48):
        root,ch=chords[b%8]; intro=b<4;br=14<=b<20 or 34<=b<40;peak=20<=b<34 or 40<=b<46;outro=b>=46
        s.chord(b,0,'organ',[x-12 for x in ch],3.7,.068 if not peak else .105,-.18,.26)
        if br:
            for bt,m in [(0,ch[2]+12),(2,ch[0]+12)]:s.hit(b,bt,'harpsi',m,.62,.115,.32,.27)
            if b%4==3:s.hit(b,3.5,'brush',58,.4,.055,.32,.14)
        else:
            pattern=[0,.75,1.5,2.25,3.5] if b%2 else [.25,1,1.75,2.5,3.25]
            for j,bt in enumerate(pattern):
                s.hit(b,bt,'harpsi',ch[(j+b)%4]+(12 if j%3==2 else 0),.25,.11 if peak else .075,-.45,.12)
            if not intro and not outro:
                for bt in ([0,1,2,3] if peak else [0,2]):s.hit(b,bt,'kick',35,.27,.14 if peak else .10,0,.08)
                for bt in [1,3]:s.hit(b,bt,'snare',50,.23,.105 if peak else .07,.16,.15)
                if peak and b%4 in [1,3]:s.hit(b,2.75,'cym',84,.8,.067,.34,.24)
            if peak or b in [11,13,19,39]:
                for bt,nn in [(0,root-7),(1.5,root-12),(2.5,root-5),(3.5,root-12)]: s.hit(b,bt,'bass',nn,.42,.12 if peak else .08,0,.08)
        if not intro and not br and not outro:
            for bt,m,d in mel[b%8]:
                s.hit(b,bt,'organ',m,d,.14 if peak else .10,.29,.2)
                if peak:s.hit(b,bt,'harpsi',m-12,d*.62,.08,-.19,.14)
        if b in [19,39]:s.hit(b,3.3,'boom',35,.7,.16,0,.30)
    return s
def storyteller():
    s=Score('rare_storykeeper',108,3,48,272)
    chords=[(45,[57,60,64,71]),(41,[57,60,65,69]),(50,[62,65,69,71]),(40,[56,59,62,65]),
            (43,[57,60,64,67]),(48,[60,64,67,74]),(47,[59,62,65,69]),(40,[56,59,62,65])]
    # Crooked cabin waltz, melodic woodwind answers and irregular, brushed punctuation.
    mel=[[(.4,69,.7),(1.5,72,.55),(2.25,71,.65)],[(0,65,1.2),(1.75,69,1.1)],
         [(0,74,.65),(1,71,.8),(2.1,69,.75)],[(0,68,2.5)],
         [(.5,72,.65),(1.25,76,1.45)],[(0,74,.85),(1.5,67,1.4)],
         [(0,71,.8),(1.4,69,.55),(2.25,65,.6)],[(0,68,1.2),(1.7,64,1.1)]]
    for b in range(48):
        root,ch=chords[b%8];intro=b<4;br=16<=b<24 or 36<=b<40;peak=24<=b<36 or 40<=b<44;outro=b>=44
        # Old piano is central; no synth bass bed in the intimate scene.
        s.hit(b,0,'piano',root-7,1.3,.11,-.23,.30)
        if br:
            if b%2==0:s.chord(b,1.45,'piano',[ch[1],ch[3]],1.35,.10,.15,.34)
            s.hit(b,0,'bow',ch[0]-12,2.75,.06,-.34,.45)
        else:
            s.chord(b,.82,'piano',ch[1:3],.82,.115,.2,.31)
            s.chord(b,1.86,'piano',[ch[0],ch[2],ch[3]],.78,.10 if peak else .07,.22,.32)
            if not intro and not outro and b%2==0:s.hit(b,2.55,'wood',62,.2,.035,-.41,.12)
            if peak:
                s.chord(b,0,'bow',[ch[0]-12,ch[1],ch[2]],2.8,.09,-.3,.4)
                s.hit(b,0,'tom',40,.9,.13,0,.18)
                s.hit(b,1.8,'brush',62,.55,.055,.34,.18)
                if b%4==3:s.hit(b,2.55,'rattle',70,.25,.048,-.33,.14)
                if b in [24,28,32,40,43]:s.hit(b,0,'bass',root-12,1.7,.12,0,.17)
        if not intro and (not br or b%2) and not outro:
            for bt,m,d in mel[b%8]:
                s.hit(b,bt,'bassoon' if b%8<4 else 'wind',m-12 if b%8<4 else m,d,.14 if peak else .105,-.08,.36)
                if peak:s.hit(b,bt+.04,'piano',m,d,.065,.33,.25)
        if b in [23,39]:s.hit(b,2.2,'boom',30,.7,.12,0,.40)
    return s

def run_cmd(*args):return subprocess.run(args,check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
def loud(wav):
    q=run_cmd('ffmpeg','-hide_banner','-i',str(wav),'-af','loudnorm=print_format=json','-f','null','-').stderr
    return json.loads(re.search(r'\{\s*"input_i".*?\}',q,re.S).group())
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--out',default='docs/audio/rare');args=ap.parse_args();out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
    info={}
    with tempfile.TemporaryDirectory() as td:
        for fn in [exile,towerknight,hunter,storyteller]:
            s=fn();wav=pathlib.Path(td)/(s.key+'.wav');s.output(wav)
            m=loud(wav);gain=min(-18.7-float(m['input_i']),-2.2-float(m['input_tp']))
            for ext,codec in [('ogg',['-c:a','libvorbis','-q:a','5']),('m4a',['-c:a','aac','-b:a','112k','-movflags','+faststart'])]:
                run_cmd('ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(wav),'-af',f'volume={gain:.5f}dB',*codec,str(out/(s.key+'.'+ext)))
            info[s.key]={'bpm':s.bpm,'beats':s.beats,'bars':s.bars,'duration':s.n/SR,'events':len(s.events),'gain_db':round(gain,3)}
            print(s.key,info[s.key],flush=True)
    print(json.dumps(info,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
