/* Little Hexes: bounded CPU port of the WebGL Fluid Simulation solver.
 * Adapted from Pavel Dobryakov (c) 2017, MIT license.
 * https://github.com/PavelDoGreat/WebGL-Fluid-Simulation (script.js:
 * splat, advection, curl, vorticity, divergence, pressure, gradientSubtract).
 * Full upstream notice: licenses/webgl-fluid-simulation.MIT.txt.
 * No external scripts, WebGL context, physics coupling, or persistent resources.
 */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const now=()=>root.performance?.now?.()||0;
const palettes={hole:[183,166,250],fire:[255,151,68],smoke:[174,157,149],warning:[239,111,73]};
class FluidField{
 constructor(w,h,canvas){
  this.w=w;this.h=h;this.n=w*h;this.canvas=canvas;canvas.width=w;canvas.height=h;
  this.ctx=canvas.getContext('2d');if(!this.ctx?.createImageData||!this.ctx?.putImageData)throw Error('Canvas2D pixel buffer unavailable');
  this.image=this.ctx.createImageData(w,h);this.fields=Array.from({length:13},()=>new Float32Array(this.n));
  [this.u,this.v,this.u2,this.v2,this.r,this.g,this.b,this.r2,this.g2,this.b2,this.curl,this.div,this.press]=this.fields;
  this.p2=new Float32Array(this.n);
 }
 clear(){for(const a of this.fields)a.fill(0);this.p2.fill(0);this.image.data.fill(0);this.ctx.putImageData(this.image,0,0);}
 // Gaussian force/dye injection. Screen coordinates normalized to viewport.
 splat(s){
  const w=this.w,h=this.h,cx=s.x*w,cy=s.y*h,q=Math.max(1.5,s.radius*w),q2=q*q;
  const col=palettes[s.kind]||palettes.smoke,a=clamp(s.amount||0,0,2);
  const left=Math.max(1,Math.floor(cx-q*3)),right=Math.min(w-2,Math.ceil(cx+q*3)),top=Math.max(1,Math.floor(cy-q*3)),bottom=Math.min(h-2,Math.ceil(cy+q*3));
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const d=((x-cx)**2+(y-cy)**2)/q2,f=Math.exp(-d),i=y*w+x;
   this.u[i]+=f*s.vx;this.v[i]+=f*s.vy;
   this.r[i]+=f*a*col[0]/255;this.g[i]+=f*a*col[1]/255;this.b[i]+=f*a*col[2]/255;
  }
 }
 sample(a,x,y){
  x=clamp(x,0,this.w-1.001);y=clamp(y,0,this.h-1.001);
  const ix=x|0,iy=y|0,f=x-ix,g=y-iy,i=iy*this.w+ix;
  return ((1-f)*a[i]+f*a[i+1])*(1-g)+((1-f)*a[i+this.w]+f*a[i+this.w+1])*g;
 }
 step(dt,hole){
  const w=this.w,h=this.h,n=this.n,{u,v,curl,div}=this;
  // Curl and normalized gradient of absolute curl restore rolling eddies.
  for(let i=w+1;i<n-w-1;i++)if(i%w&&i%w!==w-1)curl[i]=.5*(v[i+1]-v[i-1]-u[i+w]+u[i-w]);
  for(let i=w+1;i<n-w-1;i++)if(i%w&&i%w!==w-1){
   const fx=.5*(Math.abs(curl[i+w])-Math.abs(curl[i-w])),fy=-.5*(Math.abs(curl[i+1])-Math.abs(curl[i-1])),m=Math.hypot(fx,fy)+.0001,c=20*curl[i]*dt/m;
   u[i]=clamp(u[i]+fx*c,-85,85);v[i]=clamp(v[i]+fy*c,-85,85);
  }
  for(let i=w+1;i<n-w-1;i++)if(i%w&&i%w!==w-1)div[i]=.5*(u[i+1]-u[i-1]+v[i+w]-v[i-w]);
  let p=this.press,p2=this.p2;p.fill(0);
  // A deliberately small fixed Jacobi budget: bounds mobile CPU cost.
  for(let pass=0;pass<3;pass++){
   for(let i=w+1;i<n-w-1;i++)if(i%w&&i%w!==w-1)p2[i]=.25*(p[i-1]+p[i+1]+p[i-w]+p[i+w]-div[i]);
   [p,p2]=[p2,p];
  }
  const hx=hole?.x*w,hy=hole?.y*h,vd=1/(1+2*dt),dd=1/(1+(hole?1.0:2.9)*dt);
  // Incompressible fluid is projected first, then a visual-only external pull
  // is applied for the singularity. It never pushes any game object.
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
   let vx=u[i],vy=v[i];
   if(x&&x<w-1&&y&&y<h-1){vx-=p[i+1]-p[i-1];vy-=p[i+w]-p[i-w];}
   if(hole){const dx=hx-x,dy=hy-y,d=Math.hypot(dx,dy)+.01,f=hole.amount*clamp(d*.85,4,23);vx+=f*(dx+.48*dy)/d;vy+=f*(dy-.48*dx)/d;}
   const sx=x-vx*dt,sy=y-vy*dt;
   this.u2[i]=this.sample(u,sx,sy)*vd;this.v2[i]=this.sample(v,sx,sy)*vd;
   const sink=hole?clamp(Math.hypot(hx-x,hy-y)/4,0,1):1;
   this.r2[i]=this.sample(this.r,sx,sy)*dd*sink;this.g2[i]=this.sample(this.g,sx,sy)*dd*sink;this.b2[i]=this.sample(this.b,sx,sy)*dd*sink;
  }
  for(const [a,b] of [[u,this.u2],[v,this.v2],[this.r,this.r2],[this.g,this.g2],[this.b,this.b2]])a.set(b);
 }
 render(){
  const {r,g,b,image,w,h}=this,d=image.data;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
   const v=Math.max(r[i],g[i],b[i]),j=i*4,edge=clamp(Math.min(x,y,w-1-x,h-1-y)/3,0,1);
   if(v<.003){d[j+3]=0;continue;}
   d[j]=Math.min(255,255*r[i]/v);d[j+1]=Math.min(255,255*g[i]/v);d[j+2]=Math.min(255,255*b[i]/v);
   d[j+3]=Math.min(195,255*(1-Math.exp(-v*1.55)))*edge;
  }
  this.ctx.putImageData(image,0,0);
 }
}
let field=null,owner=null,mode='',last=-1,tail=-1,disabled=false,slow=0;
const metrics={steps:0,maxMs:0,meanMs:0,grid:[0,0],fallbacks:0};
function draw(g,identity,w,h,t,emitters,hole,soft){
 if(soft||disabled||!w||!h||!Number.isFinite(t)||/(?:^|[?&])fluid=0(?:&|$)/.test(root.location?.search||'')){owner=null;return false;}
 try{
  const m=hole?'hole':'local',gw=40,gh=clamp(Math.round(gw*h/w),32,72);
  if(owner!==identity||mode!==m||!field||field.h!==gh||t<last){
   if(!field||field.h!==gh){field=new FluidField(gw,gh,root.document.createElement('canvas'));metrics.grid=[gw,gh];}else field.clear();
   owner=identity;mode=m;last=t-.05;tail=-1;
  }
  if(!emitters.length&&!hole&&t-tail>.6){if(tail>=0){field.clear();tail=-1;}last=t-.05;return false;}
  if(emitters.length||hole)tail=t;
  if(t-last>=.049){
   const start=now(),dt=clamp(t-last,.035,.067);last=t;
   // One fixed step only: no catchup spiral during slow frames or a resumed tab.
   for(const s of emitters.slice(0,12))field.splat(s);
   if(hole){
    // Nonuniform moving sources at varying angles/radii: diffuse filaments,
    // rather than constant annulus or repeated solid geometry.
    for(let i=0;i<9;i++){
     const a=i*2.399+t*.81,r=.25+.23*(.5+.5*Math.sin(i*3.17+t*3)),aspect=w/h;
     const x=hole.x+Math.cos(a)*r,y=hole.y+Math.sin(a)*r*aspect;
     field.splat({x,y,radius:.025+.019*(i%3),kind:'hole',amount:.40*hole.amount,vx:-Math.cos(a)*9-Math.sin(a)*7,vy:-Math.sin(a)*9+Math.cos(a)*7});
    }
   }
   field.step(dt,hole);field.render();
   const ms=Math.max(0,now()-start);metrics.steps++;metrics.maxMs=Math.max(metrics.maxMs,ms);metrics.meanMs+=(ms-metrics.meanMs)/metrics.steps;
   slow=ms>9?slow+1:Math.max(0,slow-1);if(slow>=4&&metrics.steps>=8){disabled=true;metrics.fallbacks++;return false;}
  }
  g.save();g.globalAlpha*=hole?.77:.75;g.drawImage(field.canvas,0,0,w,h);g.restore();return true;
 }catch(err){disabled=true;metrics.fallbacks++;return false;}
}
root.LHFluidFX={draw,metrics,FluidField};
if(typeof module!=='undefined')module.exports=root.LHFluidFX;
})(typeof window!=='undefined'?window:globalThis);
