'use strict';
const D=require('../docs/data.js'),C=require('../docs/core.js'),assert=require('node:assert/strict');
const ids=['rare', ...Object.values(D.RARE).map(q=>'rare_'+q.id), 'rare_flee', ...D.BOSS_RARE.map(q=>'rare_boss_'+q.id)];
for(const k of ids){
 const a=D.ACH.find(q=>q.k===k);
 assert.deepEqual(a.need,[1],k);
 const m={c:{},perks:[]};
 assert.equal(C.tier(m,a),0);
 const r=C.count(m,k);
 assert.equal(r.tier,1);assert(C.togglePerk(m,k));assert.equal(C.permanent(m)[a.bon],a.per);
 // Multiple clears do not add stars or remove the acquired perk.
 assert.equal(C.count(m,k,7),null);assert.equal(C.tier(m,a),1);assert.equal(m.c[k],8);assert.equal(C.permanent(m)[a.bon],a.per);
}
assert.equal(D.ACH.find(q=>q.k==='rare').per,45);
for(const q of Object.values(D.RARE))assert.equal(D.ACH.find(a=>a.k==='rare_'+q.id).per,.03);
assert.equal(D.ACH.find(q=>q.k==='rare_flee').per,.03);
const old={c:{rare_maskbook:8,rare_flee:8,rare:3},perks:['rare_maskbook','rare_flee','rare']};assert.deepEqual(C.permanent(old),{luck:.03,spd:.03,gold0:45});assert.equal(old.c.rare_maskbook,8);
console.log('OK rare encounters, escape and rare bosses require one success; existing maximum reward and historical counts preserved');
