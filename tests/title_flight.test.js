global.window={};require('../docs/ritual.js');
const f=window.RIT.flightPoint;let n=0;for(let k=0;k<3;k++){let s={x:30+80*k,y:500-60*k},t={x:294,y:200},a=f(s,t,0,k,390),b=f(s,t,1,k,390),m=f(s,t,.5,k,390);if(a.x!==s.x||a.y!==s.y||a.scale!==1||Math.abs(b.x-t.x)>1e-6||Math.abs(b.y-t.y)>1e-6||b.opacity!==0||m.scale>=1||m.y>=(s.y+t.y)/2)throw new Error('bad flight '+k);n++}console.log('OK',n,'組ごとの弧');
