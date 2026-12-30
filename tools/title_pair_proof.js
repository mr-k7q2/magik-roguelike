// Reproducible native Canvas proof of the exact title animation frame sampling.
// No browser/DOM capture: draw source rectangles and anchored scaling as ritual.js
// does, preserving the original source images and timings. Silent visual proof.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
global.window={D:require('../docs/data.js')};require('../docs/ritual.js');const R=window.RIT;
const q=R.GROUPS.find(q=>q.id==='pair'),before={...q,authoredOnly:false},after=q;
const dir=process.argv[2]||'/tmp/title-pair-proof';
const p=path.resolve(__dirname,'../docs/assets/title-motion-v2');
const W=800,H=330,fw=380,fh=288,fps=24;
fs.mkdirSync(dir,{recursive:true});
async function go(){
 const files=new Map();
 async function get(n){if(!files.has(n))files.set(n,await loadImage(path.join(p,n+'.webp')));return files.get(n);}
 const c=createCanvas(W,H),ctx=c.getContext('2d');
 async function draw(g,t,x){
  let name,i=0,j=0;
  const playing=t>=2.44;
  if(!playing){const a=R.windSample(g,t+0);j=a.j;i=j?a.i:a.n;name=j?'inbetween/'+q.id+'_wind_'+j:q.wind;}
  else{name=R.poseSample(g,(t-2.44)*1000).frame;}
  const im=await get(name);
  const sy=0,sx=playing?0:i*im.width/8,sw=playing?im.width:im.width/8,sh=im.height;
  const [scale,dx,dy]=playing?[1,0,0]:q.windFit;
  ctx.save();ctx.beginPath();ctx.rect(x,28,fw,fh);ctx.clip();
  ctx.drawImage(im,sx,sy,sw,sh,x+dx*fw/q.size[0],28+dy*fh/q.size[1],fw*scale,fh*scale);
  ctx.restore();
  ctx.fillStyle='#4b382f';ctx.font='12px sans-serif';ctx.fillText(playing?name.replace('inbetween/',''):('wind '+i+(j?' mid '+j:' authored')),x+9,325);
 }
 for(let f=0;f<fps*4;f++){
  const t=f/fps;ctx.fillStyle='#d8c4aa';ctx.fillRect(0,0,W,H);
  ctx.font='bold 16px sans-serif';ctx.fillStyle='#372a25';ctx.fillText('BEFORE: OPTICAL-FLOW INBETWEENS',10,20);ctx.fillText('AFTER: ORIGINAL CLAY FRAMES',410,20);
  await draw(before,t,10);await draw(after,t,410);
  fs.writeFileSync(path.join(dir,String(f).padStart(4,'0')+'.png'),c.toBuffer('image/png'));
 }
}
go().catch(e=>{console.error(e);process.exitCode=1});
