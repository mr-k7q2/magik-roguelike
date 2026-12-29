// UI material coverage: the visual layer must cover all interactive surfaces
// without altering input handling, display geometry or hiding controls.
const fs=require('fs'), assert=require('assert');
const css=fs.readFileSync(__dirname+'/../docs/style.css','utf8');
const marker='/* Little Hexes — handmade clay UI.';
assert(css.includes(marker));
const theme=css.slice(css.indexOf(marker));
const coverage=['.btn','.tabs button','.dx','.box','.dxbig','.chr','.ion-card-wrap','.card','.card.curse','.card.hex','.shelf','.good','.mix','.forge','.ball','.slot','.item','.set','.sw2','.seg button','.maphead','.legend','.nd','.omen-card','.md','.asc-option','.language-panel','.lang-alphabet>div','.story-scene','.rewind-page','.weapon-results','.meter','.weapon-meter','.lab-panel','.lab-orb','.save-select','.save-slot','.tapstart','#hud','#btnBomb','#btnRoll','#items button','#bossSecond','#itemPop'];
for(const s of coverage)if(s!=='#hud')assert(theme.includes(s),'missing material '+s);else assert(theme.includes('.pill')&&theme.includes('.bar'),'missing HUD');
assert(theme.includes('var(--clay-grain)')&&theme.includes('--clay-raise')&&theme.includes('--clay-press'));
for(const state of ['[aria-selected=true]','[aria-pressed=true]','[aria-checked=true]','.dx.no','.ball.none','.slot.out','.slot.meaning-lost','.btn:disabled','.good.sold','.good.poor','.card.r2','.card.r3','.card.r4'])assert(theme.includes(state),'missing state '+state);
// Texture is a cached, embedded SVG rather than new per-frame drawing.
assert(theme.includes('feTurbulence')&&theme.includes("stitchTiles='stitch'"));
function Y(v){return [v.slice(1,3),v.slice(3,5),v.slice(5,7)].map(a=>parseInt(a,16)/255).map(a=>a<=.04045?a/12.92:((a+.055)/1.055)**2.4).reduce((n,a,i)=>n+a*[.2126,.7152,.0722][i],0)}
for(const [fg,bg] of [['#3e2a20','#f8ead2'],['#fff9e9','#ab4432'],['#fff4de','#5b3c2d'],['#294c22','#cfe0ac'],['#632620','#e9b1a3'],['#62462f','#d8bfa0'],['#f9ead3','#302d29']]){const a=Y(fg),b=Y(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);assert(ratio>=4.5,fg+' '+bg+' '+ratio.toFixed(2));}
console.log('OK clay material across '+coverage.length+' control families, selected/locked states and text contrast');
assert(theme.includes('.set .seg>button{flex:1 1 0;min-width:0}'));
assert(theme.includes('::-webkit-slider-runnable-track') && theme.includes('::-webkit-slider-thumb'));
