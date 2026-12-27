global.window={}; require('../docs/ritual.js');
const R=window.RIT;
for(const [w,h] of [[390,844],[360,640],[1280,720],[844,390]]){
 const g=R.geometry(w,h); if(g.slots.length!==6||g.gems.length!==8||g.r<=0)throw Error('bad title geometry');
 for(const [x,y,hh] of g.slots) if(x<=0||x>=1||y<=hh||y>=1) throw Error('ground location out');
 if(g.c[0]-g.r<0||g.c[1]-g.r<0||g.c[0]+g.r>w||g.c[1]+g.r>h)throw Error('gate out');
 const [mx,my,mw]=g.mushroom;if(mx<=mw/2||mx+mw/2>=1||my<=0)throw Error('rest location');
 for(let i=0;i<6;i++){const [x,y,hh]=g.slots[i];let from={x:x*w,y:(y-hh/2)*h}, to={x:g.c[0],y:g.c[1]},first=R.flightPoint(from,to,0,i,w),last=R.flightPoint(from,to,1,i,w);if(Math.abs(first.x-from.x)>1e-6||Math.abs(first.y-from.y)>1e-6||Math.abs(last.x-to.x)>1e-6||Math.abs(last.y-to.y)>1e-6||last.opacity!==0)throw Error('flight')}
 console.log('OK ground anchors and 6 flights',w,h);
}
