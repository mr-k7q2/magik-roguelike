// node tests/result_stats.test.js — 武器別の集計、進化前の記録、旧セーブ、クリア曲の展開
const assert = require('node:assert/strict'), C = require('../docs/core.js');
const run = C.newRun('forest', 1234), f = C.ballStat(C.mk('fire',1)), f2 = C.ballStat(C.mk('fire',2)), ice = C.ballStat(C.mk('ice',2));
assert.equal(f.key,f2.key); assert.notEqual(f.key,ice.key);
const log = {};
C.recordDamage(log, f, 0, {shot:true}); C.recordDamage(log,f,12.2); C.recordDamage(log,f,3.3,{dot:true}); C.recordDamage(log,f,4.7,{kill:true}); C.recordDamage(log,ice,33,{kill:true}); C.recordDamage(log,f,-1); C.recordDamage(log,f,Infinity);
assert.equal(log[f.key].hits,2); assert.equal(log[f.key].kills,1); assert.equal(log[f.key].shots,1);assert.equal(log[f.key].dot,3.3); assert.equal(log[f.key].max,12.2);
C.mergeFightStats(run,{weaponStats:log,taken:9,bombs:1,dodges:2}); const reloaded=JSON.parse(JSON.stringify(run));
C.mergeFightStats(reloaded,{weaponStats:log,taken:4,bombs:2,dodges:1});assert.equal(reloaded.weaponStats[f.key].damage,2*log[f.key].damage);
assert.equal(reloaded.weaponStats[ice.key].kills,2);assert.equal(reloaded.fightStats.taken,13); assert.equal(reloaded.fightStats.bombs,3);assert.equal(reloaded.fightStats.dodges,3);
assert.equal(reloaded.statsPartial,false);
const old=C.newRun('forest',4);old.kills=20;old.time=500;C.mergeFightStats(old,{weaponStats:log});assert.equal(old.statsPartial,true);
global.window={};require('../docs/music.js');const M=window.MUS, ev=M.trace('clear',8);
for(const instrument of ['brass','strings','choir','taiko','bell','lead','snare','sub']) assert(ev.some(e=>e.k===instrument),instrument);
assert(ev.some(e=>e.bar===7 && e.k==='choir')); assert(ev.some(e=>e.bar===7 && e.k==='taiko'));assert(ev.at(-1).t>=8);
console.log('OK: 武器集計・保存・旧セーブ・8小節の勝利曲');
