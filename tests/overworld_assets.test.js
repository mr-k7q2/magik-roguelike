// Exact art contract. No mock or fallback: the outer world must be visually complete.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),D=require('../docs/data.js');
const dir=path.join(__dirname,'../docs/assets');
const names=['card_overworld','map_overworld','map_overworld_L2','map_overworld_L3','overworld_floor','floor_overworld_L2','floor_overworld_L3','overworld_wall','overworld_brk','eb_overworld','en_overworld_shot','en_overworld_rush',...D.EXTRA.overworld.map(q=>D.exImg('overworld',q)),...D.ELITE_C.overworld.map(e=>e.img),...D.BL.overworld.flat().map(b=>b.img),...['','_hurt','_down','_cheer','_heal'].map(s=>D.heroImg('ion',s))];
assert.equal(new Set(names).size,53);
const missing=names.filter(n=>!fs.existsSync(path.join(dir,n+'.webp')));
assert(!missing.length,'Overworld art not yet in checkout: '+missing.join(', '));
for(const n of names){const f=fs.readFileSync(path.join(dir,n+'.webp'));assert.equal(f.toString('ascii',8,12),'WEBP',n);}
console.log('OK',names.length,'Overworld production WebP assets');
