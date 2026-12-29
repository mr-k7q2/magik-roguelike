// Shared collision regression cases: browser and Node VM use the same actual battle engine.
window.mapSpawnCases = ()=>{
      const {Battle:Bt,C,D}=__g,B=Bt.B,fail=[];
      const floor=()=>Array.from({length:17},(_,y)=>Array.from({length:11},(_,x)=>x===0||x===10||y===0||y===16?1:0));
      // Independent circle-square geometry oracle, not the game's placement implementation.
      const clear=(o,r)=>{if(!Number.isFinite(o.x)||!Number.isFinite(o.y))return false;
        for(let y=0;y<17;y++)for(let x=0;x<11;x++)if(B.m[y][x]&&Math.pow(o.x-Math.max(x,Math.min(x+1,o.x)),2)+Math.pow(o.y-Math.max(y,Math.min(y+1,o.y)),2)<r*r-1e-5)return false;
        return B.m[Math.floor(o.y)]?.[Math.floor(o.x)]===0;};
      const boss={big:D.BL.forest[2][0],img:D.BL.forest[2][0].img,boss:true};
      const reset=(mat,waves=[[]])=>{ B.m=mat; B.hpB={}; B.p.x=5.5;B.p.y=14.5; B.p.inv=1e9; B.p.svx=B.p.svy=0;B.god=true;B.state='play';B.st=0;B.stop=0;B.stopT=0;B.boss=null;B.en=[];B.warn=[];B.grw=[];B.gates=[]; B.waves=waves;B.wave=0;B.total=waves.flat().length;B.eb=[];B.balls=[];B.bombs=[];B.fx=[];B.txt=[];B.hz=[];B.later=[];B.fm=[];B.pk=[];B.q=[];B.slots=[];B.small=[];B.flowT=0;B.wT=1e9;B.pT=B.kT=1e9;};
      // Repeated seeded boss/elite wave positions; formerly elite center could be a permanent wall.
      let tested=0,blockedOrigin=0;
      for(const kind of ['boss','elite'])for(let seed=0;seed<200;seed++){
        const m=Bt.arena(C.rng(seed),kind); if(m[4][5])blockedOrigin++;
        reset(m,[[boss]]);B.kind=kind;Bt.tick(1/60);
        if(B.warn.length!==1||!clear(B.warn[0],.5))fail.push(['warning',kind,seed,B.warn.map(w=>[w.x,w.y])]);
        for(const w of B.warn)w.t=1;
        Bt.tick(1/60);
        if(!B.en.length||!B.en.every(e=>clear(e,e.br-.025)))fail.push(['enemy',kind,seed]);
        tested++;
      }
      // Explicit blocked center: boss, normal, split minion, and large/rare ground enemy.
      reset(floor());B.kind='boss';B.m[4][5]=1;
      for(const s of [boss,'shot','rush','glutton','mini','pinata']){
        const e=Bt.addEnemy(s,5.5,4.5,true);if(!clear(e,e.br))fail.push(['blocked direct',String(s),e.x,e.y]);}
      const big=B.en[0];big.x=5.5;big.y=4.5;big.stun=1e9;
      const terrain=JSON.stringify(B.m);Bt.tick(1/60);
      if(!clear(big,big.br-.025)||!B.wallEscape||terrain!==JSON.stringify(B.m))fail.push(['wall escape',big.x,big.y,B.wallEscape]);
      // If a wall is grown while a warning is active, the wall must be cancelled.
      reset(floor());B.warn=[{x:5.5,y:4.5,t:.84,s:'shot'}];B.grw=[{x:5,y:4,t:1}];
      Bt.tick(.03);
      if(B.m[4][5]!==0||B.en.length!==1||!clear(B.en[0],B.en[0].br-.025))fail.push(['wall grew on warning']);
      // Revalidate even if the location changed behind a warning (e.g., wall/spawn race).
      reset(floor());B.m[4][5]=2;B.warn=[{x:5.5,y:4.5,t:1,s:boss}];Bt.tick(1/60);
      if(B.en.length!==1||!clear(B.en[0],B.en[0].br-.025))fail.push(['late blocked warning']);
      // Sparse arena forces distance/top fallback; original fixed [5.5,2.5] lies in a wall.
      const sparse=floor();for(let y=1;y<16;y++)for(let x=1;x<10;x++)sparse[y][x]=1;
      for(let y=13;y<=15;y++)for(let x=4;x<=6;x++)sparse[y][x]=0;
      reset(sparse,[['shot','rush','shot','glutton']]);B.kind='battle';Bt.tick(1/60);
      if(B.warn.length!==4||!B.warn.every(w=>clear(w,.5)))fail.push(['fallback warning',B.warn.map(w=>[w.x,w.y])]);
      for(const w of B.warn)w.t=1;Bt.tick(1/60);
      if(B.en.length!==4||!B.en.every(e=>clear(e,e.br-.025)))fail.push(['fallback enemy']);
      // Validated boss warp / slam / summon, and actual movement collision remains solid.
      reset(floor());B.kind='boss';const e=Bt.addEnemy(boss,5.5,4.5);B.m[14][6]=1;B.p.x=5.85;B.p.y=14.5;
      const a={};Bt.PAT.slam.wind(e,a);
      if(!clear(a,e.br))fail.push(['slam telegraph',a.x,a.y]);
      B.m[Math.floor(a.y)][Math.floor(a.x)]=2;Bt.PAT.slam.go(e,a);
      if(!clear(e,e.br))fail.push(['slam land']);
      Bt.PAT.warpfan.go(e);
      if(!clear(e,e.br))fail.push(['warpfan']);
      Bt.PAT.summon.go(e);if(!B.warn.length||!B.warn.every(w=>clear(w,.5)))fail.push(['summons']);
      // Move into a solid tile for several frames; player still stops before it.
      reset(floor());B.kind='battle';B.m[14][6]=1;Bt.addEnemy('pinata',2.5,2.5,true);B.bot=(_,go)=>go([1,0]);
      for(let i=0;i<60;i++)Bt.tick(1/60);
      if(B.p.x>5.73+.01||B.m[14][6]!==1)fail.push(['player wall collision changed',B.p.x]);
      B.bot=null;Bt.stop();return {tested,blockedOrigin,fail};
    };
