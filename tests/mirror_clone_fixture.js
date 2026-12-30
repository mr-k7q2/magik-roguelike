// Legacy tests exercise the literal ??? mechanics after the new gauntlet, not
// bypassing production logic. Fast-forward through the real transitions.
module.exports=(Bt,B,C)=>{
 if(!B.mirrorTrial)return;
 B.god=true;
 const tick=()=>Bt.tick(1/60),src=C.otherStat('fixture','検証','ic_bomb');
 for(let i=0;B.state==='intro'&&i<360;i++)tick();
 for(let phase=0;phase<3;phase++){
   for(const e of B.en.filter(e=>e.mirrorClone&&!e.dead))Bt.hurt(e,1e12,{sub:true,src});
   for(let i=0;B.state==='phaseChange'&&i<180;i++)tick();
 }
 for(let i=0;!B.boss&&i<180;i++)tick();
 if(B.mirrorTrial.stage!==3||!B.boss)throw Error('mirror final fixture did not reach actual boss');
};
