'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../docs'), html=fs.readFileSync(path.join(root,'index.html'),'utf8'), normal=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'))), dev=JSON.parse(fs.readFileSync(path.join(root,'manifest-dev.webmanifest')));
const version=fs.readFileSync(path.join(root,"data.js"),"utf8").match(/VERSION\s*=\s*'([0-9.]+)'/)[1];
assert.equal(normal.id,'./');assert.equal(normal.start_url,'./play/');assert.equal(dev.id,'./?dev=1');assert.equal(dev.start_url,'./dev/?dev=1');assert.notEqual(normal.id,dev.id);
assert.equal(normal.scope,'./play/');assert.equal(dev.scope,'./dev/');assert(!normal.scope.startsWith(dev.scope)&&!dev.scope.startsWith(normal.scope));
assert.equal(normal.background_color,'#1c1b1b');assert.equal(dev.background_color,'#ddcfbf');
assert.equal(normal.theme_color,normal.background_color);assert.equal(dev.theme_color,dev.background_color);
assert(html.includes('<html lang="ja" data-app-boot="normal">'));
assert(html.includes('id="gameThemeColor" name="theme-color" content="#1c1b1b"'));
const boot=html.match(/<style id="gameBootStyle">([\s\S]*?)<\/style>/)[1];assert(boot.includes('#screen{background:#1c1b1b}')&&boot.includes('#screen{background:#ddcfbf}'));
const done=html.match(/<script id="gameBootDone">([\s\S]*?)<\/script>/)[1];
for(const [manifest,variant] of [[normal,''],[dev,'-dev']]) for(const x of manifest.icons){
 const size=Number(x.sizes.split('x')[0]),data=fs.readFileSync(path.join(root,x.src.split('?')[0]));
 assert.equal(x.src,`assets/icon${variant}-${size}.png?v=${version}`);
 assert.equal(data.readUInt32BE(16),size);assert.equal(data.readUInt32BE(20),size);
}
for(const s of [180,192,512])assert.notDeepEqual(fs.readFileSync(path.join(root,`assets/icon-${s}.png`)),fs.readFileSync(path.join(root,`assets/icon-dev-${s}.png`)));
const code=html.match(/<script id="gameIconVariant">([\s\S]*?)<\/script>/)[1];
for(const [query,isDev] of [['',false],[`?v=${version}`,false],['?dev=0',false],['?dev=1',true],[`?v=${version}&dev=1`,true],['?dev=10',false]]){
 const el={gameIcon:{href:`assets/icon-192.png?v=${version}`},gameAppleIcon:{href:`assets/icon-180.png?v=${version}`},gameManifest:{href:`manifest.webmanifest?v=${version}`},gameAppTitle:{content:'リトルヘックス'},gameThemeColor:{content:'#1c1b1b'},screen:{firstElementChild:null}};
 const htmlAttrs={'data-app-boot':'normal'},document={getElementById:id=>el[id],documentElement:{setAttribute:(k,v)=>htmlAttrs[k]=v,removeAttribute:k=>delete htmlAttrs[k]}};
 vm.runInNewContext(code,{location:{search:query},document});
 assert.equal(el.gameManifest.href,isDev?`manifest-dev.webmanifest?v=${version}`:`manifest.webmanifest?v=${version}`);
 assert.equal(el.gameIcon.href,isDev?`assets/icon-dev-192.png?v=${version}`:`assets/icon-192.png?v=${version}`);
 assert.equal(el.gameAppleIcon.href,isDev?`assets/icon-dev-180.png?v=${version}`:`assets/icon-180.png?v=${version}`);
 assert.equal(el.gameAppTitle.content,isDev?'リトルヘックス DEV':'リトルヘックス');
 assert.equal(htmlAttrs['data-app-boot'],isDev?'dev':'normal');
 assert.equal(el.gameThemeColor.content,isDev?dev.theme_color:normal.theme_color);
 vm.runInNewContext(done,{document});assert.equal(el.gameThemeColor.content,isDev?dev.theme_color:normal.theme_color,'no early palette change before a page exists');
 el.screen.firstElementChild={};vm.runInNewContext(done,{document});assert(!Object.hasOwn(htmlAttrs,'data-app-boot'));assert.equal(el.gameThemeColor.content,'#2b1a12');
}
// Static manifest identity must be correct before any JS runs.
function linkSource(file, id){return fs.readFileSync(path.join(root,file),'utf8').match(new RegExp('id="'+id+'"[^>]+href="([^"]+)"'))[1];}
for(const [f,v,m] of [['play/index.html','','manifest.webmanifest'],['dev/index.html','-dev','manifest-dev.webmanifest']]){
 assert.equal(linkSource(f,'gameManifest'),m+'?v='+version);
 assert.equal(linkSource(f,'gameIcon'),'assets/icon'+v+'-192.png?v='+version);
 assert(fs.readFileSync(path.join(root,f),'utf8').includes('<base href="../">'));
}
const gameEntry=html.match(/<script id="gameEntryRoute">([\s\S]*?)<\/script>/)[1];
for(const [q,p] of [['','play/'],['?debug','play/'],['?v=0.37.0&dev=1&mirrorfold=1','dev/'],['?dev=0','play/']]){
 const here=new URL('https://example.com/magik-roguelike/'+q+'#example');let target;
 vm.runInNewContext(gameEntry,{URL,location:{protocol:here.protocol,href:here.href,search:here.search,hash:here.hash,replace:x=>target=x}});
 assert.equal(target,'https://example.com/magik-roguelike/'+p+q+'#example');
}
console.log('PASS normal/DEV independent app identities, disjoint scopes, start URLs, stable legacy routing, all PNG sizes and static manifests');
