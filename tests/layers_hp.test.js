'use strict';
const assert = require('node:assert/strict');
const D = require('../docs/data.js');
// 2026-12-29: longer fights to support 300 HIT awakening; no increased hit damage.
assert.deepEqual(D.LAYERS.map(l=>l.hp),[1,2.59,4.26]);
assert.deepEqual(D.LAYERS.map(l=>l.dmg),[1,1.38,1.7]);
console.log('OK: layer 2 HP +7.9%, layer 3 HP +12.1%; damage multipliers unchanged');
