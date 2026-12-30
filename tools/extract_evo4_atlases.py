"""Split the six generated transparent 3x3 sprite atlases. No redrawing."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
src=ROOT.parent.parent/'generated_images'
ids=['98bba149-6ee8-44ec-826d-e4aa6ebfefe9','d6ad5287-a423-4acd-9f04-7d6e7e2c9511','70d649b3-431f-48f3-986b-af5a3625b75c','13878199-07ae-48f7-a60b-a44251e82f38','adcd3c98-726c-43ed-9cbc-f75cc7657730','bdf11fe5-efd6-42ed-8978-ca661e371ba8']
out=Image.new('RGB',(1100,1050),'#292d33')
d=ImageDraw.Draw(out)
for n,id in enumerate(ids):
 im=Image.open(src/f'exec-{id}.png').convert('RGBA'); a=np.asarray(im.getchannel('A'));h,w=a.shape
 # Some generated transparent areas have a very faint matte. Preserve the actual silhouette while clearing only the low-opacity haze.
 floor=40 if n==4 else 7
 ta=np.clip((a.astype('float32')-floor)*255/(255-floor),0,255).astype('uint8')
 im.putalpha(Image.fromarray(ta))
 def cuts(axis,dim):
  z=(ta>48).sum(axis=axis)
  return [0,*[min(range(int(dim*j/3)-65,int(dim*j/3)+66),key=lambda q:(z[q],abs(q-int(dim*j/3)))) for j in (1,2)],dim]
 xs,ys=cuts(0,w),cuts(1,h)
 for j in range(8 if n==5 else 9):
  x,y=j%3,j//3; cell=im.crop((xs[x],ys[y],xs[x+1],ys[y+1]))
  b=cell.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
  assert b and b[2]-b[0]>100 and b[3]-b[1]>100,(n,j,b)
  cell=cell.crop((max(b[0]-5,0),max(b[1]-5,0),min(b[2]+5,cell.width),min(b[3]+5,cell.height)))
  cell.thumbnail((256,256),Image.Resampling.LANCZOS)
  i=34+n*9+j; cell.save(ROOT/f'docs/assets/evo_{i}.webp',quality=94,method=6)
  # small contact sheet by ID, not additional artwork
  q=cell.copy();q.thumbnail((99,98)); k=i-34;loc=((k%10)*110,(k//10)*175)
  out.paste(q,(loc[0]+(110-q.width)//2,loc[1]+20),q)
  d.text((loc[0]+5,loc[1]+5),f'{i+1-34:02d} / ID {i}',fill='white')
 print('atlas',n,xs,ys)
out=out.crop((0,0,1100,175*6))
out.save(ROOT.parent/'evolution4-53-clay-preview.jpg',quality=92)
