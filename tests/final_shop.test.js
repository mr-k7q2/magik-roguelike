// 最終層で、どんな種・どんな分岐でも休憩→ショップ→ボスを通る。以前のセーブも維持する。
'use strict';
const assert = require('node:assert/strict'), C = require('../docs/core.js');
for (let seed = 0; seed < 5000; seed++) for (const layer of [1, 2, 3]) {
  const map = C.makeMap(seed, layer), all = map.flat(), index = Object.fromEntries(all.map(n => [n.id, n]));
  assert.equal(map.length, layer === 3 ? 11 : 10);
  assert.equal(map.at(-1)[0].r, map.length - 1);
  for (const n of all) {
    assert.ok(n.type === 'boss' || n.next.length > 0);
    assert.ok(n.next.every(id => index[id].r === n.r + 1));
    assert.ok(!n.r || all.some(p => p.next.includes(n.id)));
  }
  if (layer === 3) {
    assert.ok(map.at(-3).every(n => n.type === 'rest' && n.next.length === 1 && n.next[0] === 'final-shop'));
    assert.equal(map.at(-2).length, 1);
    assert.equal(map.at(-2)[0].type, 'shop');
    assert.deepEqual(map.at(-2)[0].next, ['boss']);
    assert.equal(all.filter(n => n.next.includes('boss')).length, 1);
  } else {
    assert.ok(map.at(-2).every(n => n.type === 'rest'));
    assert.ok(!all.some(n => n.id === 'final-shop'));
  }
}
const run = C.newRun('forest', 7);
assert.equal(C.totalRooms(run), 31);
C.nextLayer(run); C.nextLayer(run);
const restId = run.map.at(-3)[0].id;
run.pos = restId; run.path = [restId]; run.hp = 39; run.gold = 99;
assert.deepEqual(C.choices(run), ['final-shop']);
C.enter(run, 'final-shop');
assert.equal(C.node(run, run.node).type, 'shop');
C.leave(run);
assert.deepEqual(C.choices(run), ['boss']);
assert.equal(C.totalRooms(run), 31);
assert.equal(C.upgradeMap(run), false);
const old = C.newRun('forest', 7);
old.layer = 3; old.map = C.makeMap(7, 2); // 旧版の行数と最終休憩マスが同じ
const oldRest = old.map.at(-2)[0].id;
old.pos = oldRest; old.path = [oldRest]; old.hp = 21; old.gold = 37;
assert.deepEqual(C.choices(old), ['boss']);
assert.equal(C.upgradeMap(old), true);
assert.deepEqual(C.choices(old), ['final-shop']);
assert.deepEqual([old.hp, old.gold, old.path], [21, 37, [oldRest]]);
assert.equal(C.upgradeMap(old), false);
const fighting = C.newRun('forest', 7);
fighting.layer = 3; fighting.map = C.makeMap(7, 2); fighting.node = 'boss'; fighting.phase = 'node';
assert.equal(C.upgradeMap(fighting), false);
assert.equal(C.totalRooms(fighting), 30);
console.log('OK 5000 seeds x 3 layers, final shop/rest, and old save migration');
