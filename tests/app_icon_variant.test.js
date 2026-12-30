'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../docs'), html=fs.readFileSync(path.join(root,'index.html'),'utf8'), normal=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'))), dev=JSON.parse(fs.readFileSync(path.join(root,'manifest-dev.webmanifest')));
const version=fs.readFileSync(path.join(root,"data.js"),"utf8").match(/VERSION\s*=\s*'([0-9.]+)'/)[1];
assert.equal(normal.id,'./');assert.equal(normal.start_url,'./');assert.equal(dev.id,'./?dev=1');assert.equal(dev.start_url,'./?dev=1');assert.notEqual(normal.id,dev.id);
assert.equal(normal.scope,dev.scope);
for(const [manifest,variant] of [[normal,''],[dev,'-dev']]) for(const x of manifest.icons){
 const size=Number(x.sizes.split('x')[0]),data=fs.readFileSync(path.join(root,x.src.split('?')[0]));
 assert.equal(x.src,`assets/icon${variant}-${size}.png?v=${version}`);
 assert.equal(data.readUInt32BE(16),size);assert.equal(data.readUInt32BE(20),size);
}
for(const s of [180,192,512])assert.notDeepEqual(fs.readFileSync(path.join(root,`assets/icon-${s}.png`)),fs.readFileSync(path.join(root,`assets/icon-dev-${s}.png`)));
const code=html.match(/<script id="gameIconVariant">([\s\S]*?)<\/script>/)[1];
for(const [query,isDev] of [['',false],[`?v=${version}`,false],['?dev=0',false],['?dev=1',true],[`?v=${version}&dev=1`,true],['?dev=10',false]]){
 const el={gameIcon:{href:`assets/icon-192.png?v=${version}`},gameAppleIcon:{href:`assets/icon-180.png?v=${version}`},gameManifest:{href:`manifest.webmanifest?v=${version}`},gameAppTitle:{content:'リトルヘックス'}};
 vm.runInNewContext(code,{location:{search:query},document:{getElementById:id=>el[id]}});
 assert.equal(el.gameManifest.href,isDev?`manifest-dev.webmanifest?v=${version}`:`manifest.webmanifest?v=${version}`);
 assert.equal(el.gameIcon.href,isDev?`assets/icon-dev-192.png?v=${version}`:`assets/icon-192.png?v=${version}`);
 assert.equal(el.gameAppleIcon.href,isDev?`assets/icon-dev-180.png?v=${version}`:`assets/icon-180.png?v=${version}`);
 assert.equal(el.gameAppTitle.content,isDev?'リトルヘックス DEV':'リトルヘックス');
}
console.log('PASS normal/DEV independent app identities, start URLs, all PNG sizes, query-specific icons and manifest');
