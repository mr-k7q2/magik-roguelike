/* Regression: the high-pitched square-wave runs belong only to the ice course,
 * including all three floors, high-combo segments and boss meter changes. */
const assert = require('node:assert/strict');
global.window = {}; require('../docs/music.js');const M = window.MUS;
const courses=['forest','cave','desert','glacier','volcano','space','mirror','overworld'];
const electronic = e => ['glitch','chip','chipLead','click'].includes(e.k);
let count=0;
for (const form of [false,true]) for (const f of [1,2,3]) for (const heat of [0,1,2,3]) {
  M.form=form; M.floor=f;
  for (const co of courses) for(const mode of ['battle','boss']) {
    const id=mode+'_'+co, ev=M.trace(id,form?58:22,heat);
    assert.equal(ev.some(electronic),co==='glacier', id+' '+f+' '+heat+' chip restriction');
    if(co!=='glacier')assert(!ev.some(e=>e.k==='bell'),id+' no repeating high bell');
    if(co==='mirror')assert(ev.some(e=>e.k==='mirrorLead'),id+' resonant glass melody');
    if(co==='space')assert(ev.some(e=>e.k===(mode==='battle'?'shimmer':'pad')),id+' sustained celestial sound');
    count++;
  }
  assert(!M.trace('elite',form?58:22,heat).some(electronic),'shared elite no chip');
}
assert.equal(Object.values(M.titles).flat().length,24,'track names maintained');
console.log('OK',count,'course/boss combinations and elite, all forms/floors/heat');
