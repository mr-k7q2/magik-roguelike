"""Generate deterministic in-between raster frames from the approved title art.
Requires Pillow, NumPy and OpenCV (headless). Source keyframes are never modified.
Run from repo root: python scripts/title_inbetween.py
"""
from pathlib import Path
from PIL import Image, ImageDraw
import cv2
import numpy as np
cv2.setNumThreads(2)

A=Path('docs/assets/title-motion-v2')
OUT=A/'inbetween'
OUT.mkdir(exist_ok=True)
GROUPS={
 'blue':(['hero_ground','hero_title_crouch','hero_title_push','hero_title_rise','hero_title_reach_broom','hero_title_catch_broom','hero_title_mount_broom','hero_title_c_title_dive'],'hero_ground_wind_sheet',[0,0,1,1,7,7,1,0],560,480),
 'pair':(['c_pair_wait','c_pair_rise','c_pair_turn','c_pair_push','c_pair_leap'],'c_pair_wait_wind_sheet',list(range(8)),660,500),
 'trio':(['c_trio_wait','c_trio_rise','c_trio_turn','c_trio_push','c_trio_leap'],'c_trio_wait_wind_sheet',list(range(8)),730,480),
}
def premul(im):
 a=np.asarray(im.convert('RGBA'),np.float32)/255
 a[:,:,:3]*=a[:,:,3:4]
 return a
def gray(a):
 rgb=a[:,:,:3]+(1-a[:,:,3:4])*.48
 return (cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)*255).astype(np.uint8)
def flow(a,b):
 # DIS at original pixel resolution, including alpha silhouette against same matte.
 dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
 dis.setFinestScale(0)
 return dis.calc(gray(a),gray(b),None)
def bounds(a):
 yy,xx=np.nonzero(a[:,:,3]>.5)
 return np.array([xx.min(),yy.min(),xx.max(),yy.max()],dtype=np.float32)
def boxwarp(im,old,new):
 scale=(new[2:]-new[:2])/(old[2:]-old[:2])
 mat=np.array([[scale[0],0,new[0]-scale[0]*old[0]],[0,scale[1],new[1]-scale[1]*old[1]]],np.float32)
 return cv2.warpAffine(im,mat,(im.shape[1],im.shape[0]),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
def mix(a,b,ignore_x=False):
 if np.array_equal(a,b):
  return [Image.fromarray(np.asarray(a*255,dtype=np.uint8))]*2
 h,w=a.shape[:2];pad=36
 a=np.pad(a,((pad,pad),(pad,pad),(0,0)));b=np.pad(b,((pad,pad),(pad,pad),(0,0)))
 ba,bb=bounds(a),bounds(b);
 if ignore_x: ba[[0,2]]=bb[[0,2]]=[pad,pad+w-1]
 center=(ba+bb)/2
 # Align silhouette envelopes first: removes large translations which optical
 # flow cannot reliably estimate (crouching, lifting all three bodies).
 an,bn=boxwarp(a,ba,center),boxwarp(b,bb,center)
 af,bf=flow(an,bn),flow(bn,an)
 yy,xx=np.mgrid[:a.shape[0],:a.shape[1]].astype(np.float32)
 def remap(im,x,y):
  return cv2.remap(im,x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
 imgs=[]
 for t in (1/3,2/3):
  src,f,k=(an,af,t) if t<.5 else (bn,bf,1-t)
  # Limit residual warp to a fraction of the original canvas. One inverse
  # sample (rather than iterative inversion at an occlusion edge) avoids
  # folding the edge of a hat or stretching a finger/eye into another limb.
  f=np.clip(f,-26,26)
  v=remap(src,xx-k*f[:,:,0],yy-k*f[:,:,1])
  v=boxwarp(v,center,ba*(1-t)+bb*t)
  # The input source canvases intentionally have only a few px at the feet.
  # Keep the warped outline fully in frame by moving at most the overshoot.
  x0,y0,x1,y1=bounds(v);dx=int(max(0,pad+4-x0)-max(0,x1-(pad+w-5)));dy=int(max(0,pad+4-y0)-max(0,y1-(pad+h-5)))
  if dx or dy:v=cv2.warpAffine(v,np.array([[1,0,dx],[0,1,dy]],np.float32),(v.shape[1],v.shape[0]))
  v=v[pad:pad+h,pad:pad+w].copy()
  v[:,:,:3]/=np.maximum(v[:,:,3:4],1e-6)
  imgs.append(Image.fromarray(np.clip(np.rint(v*255),0,255).astype(np.uint8),'RGBA'))
 return imgs
def save(im,p,cells=1):
 # Keyframes are full resolution; middle frames are displayed for ~40–70 ms
 # at phone size. Keep their decoded memory/network cost modest.
 w,h=im.size; tw=round(w/cells*.65); th=round(h*.65)
 if cells==1:im=im.resize((tw,th),Image.Resampling.LANCZOS)
 else:
  sheet=Image.new('RGBA',(tw*cells,th))
  for i in range(cells):sheet.paste(im.crop((i*w//cells,0,(i+1)*w//cells,h)).resize((tw,th),Image.Resampling.LANCZOS),(i*tw,0))
  im=sheet
 im.save(p,'WEBP',quality=84,method=5,alpha_quality=100)
def source(n):return Image.open(A/(n+'.webp')).convert('RGBA')
def generate():
 for group,(poses,wind,order,w,h) in GROUPS.items():
  for i,(a,b) in enumerate(zip(poses,poses[1:])):
   for j,im in enumerate(mix(premul(source(a)),premul(source(b)),group=='blue' and i==4),1):save(im,OUT/f'{group}_pose{i}_{j}.webp')
  sheet=source(wind);strips=[Image.new('RGBA',(w*8,h)) for _ in range(2)]
  cache={}
  for i,a in enumerate(order):
   b=order[(i+1)%len(order)]
   if (a,b) not in cache:
    ca=sheet.crop((a*w,0,(a+1)*w,h));cb=sheet.crop((b*w,0,(b+1)*w,h))
    cache[a,b]=[ca,ca] if a==b else mix(premul(ca),premul(cb))
   for j,im in enumerate(cache[a,b]):strips[j].paste(im,(i*w,0))
  for j,im in enumerate(strips,1):save(im,OUT/f'{group}_wind_{j}.webp',8)
  print(group,'done',flush=True)
if __name__=='__main__':generate()
