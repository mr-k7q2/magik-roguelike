"""Split the four generated transparent 3x3 sprite atlases. No redrawing."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
src=ROOT.parent.parent/'generated_images'
ids=['2666d72e-d4f9-483d-904b-09051735a04a','0dbd35ce-59db-4566-b543-0ac0c8c7d345','3fcda494-e2d0-4445-9481-1a6e1a8adfab','b910bd52-412b-4bf1-8f3b-ebf78d31e5d7']
out=Image.new('RGB',(1100,700),'#292d33')
d=ImageDraw.Draw(out)
for n,id in enumerate(ids):
 im=Image.open(src/f'exec-{id}.png').convert('RGBA'); a=np.asarray(im.getchannel('A'));h,w=a.shape
 # Some generated transparent areas have a very faint matte. Preserve the actual silhouette while clearing only the low-opacity haze.
 floor=10 if n==2 else 7
 ta=np.clip((a.astype('float32')-floor)*255/(255-floor),0,255).astype('uint8')
 im.putalpha(Image.fromarray(ta))
 def cuts(axis,dim):
  z=(ta>48).sum(axis=axis)
  return [0,*[min(range(int(dim*j/3)-65,int(dim*j/3)+66),key=lambda q:(z[q],abs(q-int(dim*j/3)))) for j in (1,2)],dim]
 xs,ys=cuts(0,w),cuts(1,h)
 for j in range(7 if n==3 else 9):
  x,y=j%3,j//3; cell=im.crop((xs[x],ys[y],xs[x+1],ys[y+1]))
  b=cell.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
  assert b and b[2]-b[0]>100 and b[3]-b[1]>100,(n,j,b)
  cell=cell.crop((max(b[0]-5,0),max(b[1]-5,0),min(b[2]+5,cell.width),min(b[3]+5,cell.height)))
  cell.thumbnail((256,256),Image.Resampling.LANCZOS)
  i=87+n*9+j; cell.save(ROOT/f'docs/assets/evo_{i}.webp',quality=94,method=4)
  # small contact sheet by ID, not additional artwork
  q=cell.copy();q.thumbnail((99,98)); k=i-87;loc=((k%10)*110,(k//10)*175)
  out.paste(q,(loc[0]+(110-q.width)//2,loc[1]+20),q)
  d.text((loc[0]+5,loc[1]+5),f'{i+1-87:02d} / ID {i}',fill='white')
 print('atlas',n,xs,ys)
out=out.crop((0,0,1100,175*4))
out.save(ROOT.parent/'evolution5-34-clay-preview.jpg',quality=92)
