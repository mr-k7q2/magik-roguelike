"""Create the battle's optical black-hole material from a procedural light field.
No imported art or protected content. Transparent output, reproducible fixed seed.
"""
from pathlib import Path
import numpy as np
from PIL import Image
N=512
rng=np.random.default_rng(239)
def noise(n):
    p=Image.fromarray(rng.integers(0,256,(n,n),dtype=np.uint8),'L')
    return np.asarray(p.resize((N,N),Image.Resampling.BICUBIC),dtype=np.float64)/255
Y,X=np.mgrid[-1:1:N*1j,-1:1:N*1j]
a=-.16
x=np.cos(a)*X+np.sin(a)*Y; y=-np.sin(a)*X+np.cos(a)*Y
r=np.hypot(x,y); ang=np.arctan2(y,x)
grain=.70+.20*noise(26)+.10*noise(185)
swirl=.65+.35*np.sin(52*r+5*np.sin(ang*3)+10*noise(13))**2
def gauss(z,mu,s):return np.exp(-((z-mu)/s)**2)
def smooth(lo,hi,z):
    u=np.clip((z-lo)/(hi-lo),0,1)
    return u*u*(3-2*u)
# Lensed rear light: broad curved arch around the shadow, brighter on the left,
# a subtle red outer dust halo, not a stroke or geometric outline.
arcR=np.hypot(x,y*.92)
rear=(gauss(arcR,.435,.040)*.87+gauss(arcR,.49,.09)*.24)*(1-smooth(-.10,.19,y))*(.73+.27*np.cos(ang+2.3))*grain*swirl
rear+=gauss(arcR,.43,.10)*.18*(1-smooth(-.05,.24,y))*grain
# Accretion plane seen almost edge-on, spatially irregular luminous filaments.
dr=np.hypot(x,(y-.01)/.30)
plane=(smooth(.32,.43,dr)*(1-smooth(.76,1.00,dr)))*(.14+.50*gauss(dr,.53,.10)+.18*gauss(dr,.72,.09))*grain
plane*=.57+.43*np.sin(61*dr+ang*4+noise(17)*6)**2
plane*=.65+.35*np.cos(x*2.1+.7)
haze=(gauss(y,0,.15)*np.exp(-np.abs(x)*2.4))*.15+gauss(r,.52,.25)*.04
behind=np.clip(rear+plane+haze,0,1)
# Black shadow occludes the rear disk. The near side curls across lower
# foreground, forming the characteristic optical lens without a solid annulus.
shadow=1-smooth(.342,.373,r)
bend=.105+.052*x*x+.018*np.sin(x*3)
front=(gauss(y,bend,.030)*.76+gauss(y,bend+.014,.064)*.23)*(1-smooth(.70,.98,np.abs(x)))
front*=grain*(.73+.27*np.cos(x*3.1+.7))*(.94+.06*np.sin(x*18+noise(20)*3)**2)
glow=np.clip(behind*(1-shadow)+front,0,1)
# Warm deep red to copper, honey and near-white depending on radiance.
stops=np.array([0,.10,.27,.48,.70,1])
colors=np.array([[75,24,50],[151,49,36],[227,99,38],[255,172,75],[255,224,155],[255,249,226]])
rgb=np.stack([np.interp(glow,stops,colors[:,i]) for i in range(3)],-1)
alpha=np.clip(glow*1.45,0,1)
shadowrgb=np.array([5,3,12])
# Composite foreground emission above the opaque deep black shadow.
alphaf=1-(1-alpha)*(1-shadow)
rgb=(rgb*alpha[...,None]+shadowrgb*shadow[...,None]*(1-alpha[...,None]))/np.maximum(alphaf[...,None],1e-7)
arr=np.clip(np.dstack((rgb,alphaf*255)),0,255).astype('uint8')
dest=Path(__file__).resolve().parents[1]/'docs/assets/fx_blackhole_lens.webp'
Image.fromarray(arr,'RGBA').save(dest,'WEBP',lossless=False,quality=95,method=6)
print(dest)
