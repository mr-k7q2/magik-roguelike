const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),D=require('../docs/data.js');
const assets=path.resolve(__dirname,'../docs/assets');const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);const files=walk(assets).filter(f=>f.endsWith('.webp'));
assert.equal(Object.keys(D.ASSET_REVISIONS).length,files.length);
for(const f of files){const name=path.relative(assets,f).replace(/\\/g,'/').slice(0,-5),rev=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,10);assert.equal(D.assetUrl(name),`assets/${name}.webp?v=${rev}`,name);assert.equal(D.assetUrl(name,2),`assets/${name}.webp?v=${rev}&r=2`);}
for(const f of ['index.html','style.css']){const s=fs.readFileSync(path.join(assets,'..',f),'utf8');for(const [,n,v] of s.matchAll(/assets\/([\w/-]+)\.webp\?v=([a-f0-9]+)/g))assert.equal(v,D.ASSET_REVISIONS[n],`${f}:${n}`);}
console.log(`OK ${files.length} WebP revisions match bytes; retries preserve revision, unchanged assets cache across releases`);
