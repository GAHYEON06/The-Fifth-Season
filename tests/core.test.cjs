const {solveChapter}=require('./mechanic-helper.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const explore=GameCore=>{const g=new GameCore();g.state.assist=false;g.state.batteryItems=0;return g;};
const modulePromise=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);

test('17 seasonal mechanisms, real tutorial crossing, seven chapters and ending',async()=>{
 const {GameCore,NODES,CHAPTERS,TUTORIAL_STONES,riverX}=await modulePromise;
 const g=explore(GameCore);assert.equal(NODES.length,17);
 assert.deepEqual(NODES.filter(n=>n.chapter===1).map(n=>n.requiredSeason),[0,2,0]);
 g.tryMove(9,24.5);assert.equal(g.state.tutorialStep,1);
 g.tryMove(TUTORIAL_STONES[1].x,28);assert.equal(g.state.tutorialStep,2);
 assert.equal(g.tryMove(31.5,28).type,'blocked');assert.equal(g.state.tutorialStep,2);
 g.chooseSeason(3);for(const offset of [-5,-1,3,5])g.applySeason('water',{x:riverX(28)+offset,z:28});
 assert.equal(g.tryMove(31.5,28).type,'moved');assert.equal(g.state.tutorialStep,3);
 assert.equal(g.interact().type,'chapter-complete');assert.equal(g.state.chapter,1);
 for(let chapter=1;chapter<=5;chapter++){
  const site=CHAPTERS[chapter];g.state.position={x:site.x,z:site.z};g.state.safe={...g.state.position};
  assert.equal(g.interact().type,'hint');assert.equal(g.state.chapter,chapter);
  for(const n of NODES.filter(n=>n.chapter===chapter)){
   const seasons=n.memory?[0,1,2]:[n.requiredSeason];
   for(const season of seasons){g.chooseSeason(season);const event=g.applySeason(n.id);assert.equal(event.type,'season-applied');}
   assert.ok(g.state.solved.includes(n.id));
  }
  solveChapter(await modulePromise,g,chapter);g.state.position={x:site.x,z:site.z};g.state.safe={...g.state.position};assert.equal(g.getCompletion(),1);assert.equal(g.guidance().requiredSeason,null);
  assert.equal(g.interact().type,'chapter-complete');
 }
 g.state.position={x:CHAPTERS[6].x,z:CHAPTERS[6].z};assert.equal(g.interact().type,'hint');g.chooseSeason(0);assert.equal(g.applySeason('heartwood').grew,true);assert.equal(g.interact().type,'ending');assert.equal(g.state.completed,true);
 assert.equal(g.tryMove(55,32).reason,'paused');
});

test('local ice supports only its footprint; thaw restores last dry land',async()=>{
 const {GameCore,riverX}=await modulePromise;const g=explore(GameCore);const cx=riverX(28);
 g.chooseSeason(3);g.applySeason('water',{x:cx-4,z:28});
 assert.equal(g.isFrozenAt(cx-2,28),true);assert.equal(g.isFrozenAt(cx+4,28),false);
 g.tryMove(cx-7,28);g.tryMove(cx-2,28);const safe={...g.state.safe};
 assert.ok(g.isFrozenAt(g.state.position));g.chooseSeason(0);
 const event=g.applySeason('water',{x:cx-2,z:28});assert.equal(event.recovered,true);assert.deepEqual(g.state.position,safe);
 assert.equal(g.isFrozenAt(cx-2,28),false);
});

test('same-season/no light cannot solve or age; actual complete laps age exactly once',async()=>{
 const {GameCore,NODES}=await modulePromise;const g=explore(GameCore),id=NODES[0].id;
 g.chooseSeason(2);assert.equal(g.applySeason(id).type,'noop');assert.equal(g.state.age,15);
 g.state.lanternOn=false;g.chooseSeason(0);assert.equal(g.applySeason(id).reason,'lantern-off');assert.equal(g.state.solved.length,0);
 g.state.lanternOn=true;
 for(const season of [1,2,3,0]){g.chooseSeason(season);g.applySeason(id);}
 assert.equal(g.state.age,16);g.applySeason(id);assert.equal(g.state.age,16);
 for(const season of [3,0]){g.chooseSeason(season);g.applySeason(id);}assert.equal(g.state.age,16);
});

test('memory requires one tree in order and rejected order restarts the memory',async()=>{
 const {GameCore,NODES}=await modulePromise;const g=explore(GameCore),id=NODES.find(n=>n.memory).id;
 for(const season of [0,2]){g.chooseSeason(season);g.applySeason(id);}assert.equal(g.state.sequence[id],0);assert.ok(!g.state.solved.includes(id));
 for(const season of [0,1,2]){g.chooseSeason(season);g.applySeason(id);}assert.equal(g.state.sequence[id],3);assert.ok(g.state.solved.includes(id));
});

test('sixtieth birthday records pre-thaw exact position, rebirth and durable graves',async()=>{
 const {GameCore,riverX}=await modulePromise;const g=explore(GameCore),cx=riverX(28);
 g.state.age=59;g.state.cycleStep=3;g.chooseSeason(3);g.applySeason('water',{x:cx,z:28});
 g.state.cycleStep=3;g.state.position={x:cx+0.123,z:28.456};const death={...g.state.position};g.chooseSeason(0);
 assert.equal(g.applySeason('water',{x:cx,z:28}).type,'rebirth');assert.equal(g.state.age,15);assert.equal(g.state.generation,2);assert.equal(g.state.chapter,0);
 assert.deepEqual({x:g.state.graves[0].x,z:g.state.graves[0].z},death);
 const reload=GameCore.load(g.save());assert.deepEqual(reload.state.graves,g.state.graves);assert.equal(reload.state.age,15);
});

test('battery inventory, paused clocks, empty/full item conservation, save validation',async()=>{
 const {GameCore,validateSave,NODES}=await modulePromise;const g=explore(GameCore);
 g.tick(10);assert.equal(g.state.battery,170);g.tick(20,true);assert.equal(g.state.battery,170);
 g.state.phase='inventory';g.tick(20);assert.equal(g.state.battery,170);g.state.phase='playing';
 g.collectSupply();assert.equal(g.state.battery,170);assert.equal(g.state.batteryItems,1);
 assert.equal(g.useBattery().type,'battery-used');assert.equal(g.state.battery,180);assert.equal(g.state.batteryItems,0);
 g.collectSupply();assert.equal(g.useBattery().reason,'battery-full');assert.equal(g.state.batteryItems,1);
 g.state.battery=70;g.useBattery();assert.equal(g.state.battery,130);assert.equal(g.useBattery().reason,'empty-inventory');
 g.tick(130);assert.equal(g.state.lanternOn,false);assert.equal(g.toggleLantern().reason,'battery-empty');g.collectSupply();g.useBattery();assert.equal(g.state.battery,60);
 const s=g.toJSON();s.position={x:Infinity,z:0};s.safe={x:NaN,z:0};s.batteryItems=-20;s.battery=Infinity;s.solved=['bogus',NODES[0].id,NODES[0].id];s.graves=[{x:100000,z:0}];
 const clean=validateSave(s);assert.equal(clean.batteryItems,0);assert.equal(clean.battery,180);assert.deepEqual(clean.solved,[NODES[0].id]);assert.equal(clean.graves.length,0);
 assert.equal(GameCore.load('{broken').state.age,15);
});

test('default route guidance names a useful season at every entrance; exploration can hide it',async()=>{
 const {GameCore,CHAPTERS,NODES}=await modulePromise;const g=new GameCore();g.state.tutorialStep=2;assert.equal(g.guidance().requiredKey,4);
 for(let chapter=1;chapter<=5;chapter++){g.state.chapter=chapter;const n=NODES.find(n=>n.chapter===chapter);g.state.position={x:n.x,z:n.z-2};const guide=g.guidance();assert.ok(guide.requiredKey>=1&&guide.requiredKey<=4);assert.match(guide.action,/press/i);assert.ok(Number.isFinite(guide.distance));}
 g.state.chapter=6;g.state.position={x:CHAPTERS[6].x,z:CHAPTERS[6].z};assert.equal(g.guidance().requiredKey,1);g.state.assist=false;
 for(let chapter=1;chapter<=6;chapter++){g.state.chapter=chapter;assert.equal(g.guidance().requiredSeason,null);assert.doesNotMatch(g.guidance().action,/Press [1-4]/);}
});

test('natural vegetation changes age, deduplicate 2m cells and persist alongside node and water footprints',async()=>{
 const {GameCore,NODES,riverX}=await modulePromise;const g=explore(GameCore),p={x:40,z:20};
 assert.equal(g.applySeason('flora',p).reason,'same-season');
 for(const season of [1,2,3,0]){g.chooseSeason(season);assert.equal(g.applySeason('flora',p).type,'season-applied');}
 assert.equal(g.state.age,16);assert.equal(g.state.vegetation.length,1);assert.equal(g.state.vegetation[0].season,0);
 assert.equal(g.applySeason('flora',{x:40.3,z:20.2}).type,'noop');assert.equal(g.state.age,16);
 g.chooseSeason(1);g.applySeason('flora',{x:40.3,z:20.2});assert.equal(g.state.vegetation.length,1);
 const n=NODES[0];g.chooseSeason(0);g.applySeason(n.id);assert.ok(g.state.vegetation.some(v=>v.x===n.x&&v.z===n.z));
 g.chooseSeason(3);const water={x:riverX(28),z:28};g.applySeason('water',water);assert.ok(g.state.vegetation.some(v=>v.x===water.x&&v.z===water.z));
 const loaded=GameCore.load(g.save());assert.deepEqual(loaded.state.vegetation,g.state.vegetation);assert.equal(loaded.state.age,g.state.age);
 const data=g.toJSON();data.vegetation=Array.from({length:2200},()=>({x:40,z:20,season:2,radius:999}));data.ice=Array.from({length:2200},()=>({x:water.x,z:28,season:3}));
 const capped=GameCore.load(data);assert.equal(capped.state.vegetation.length,2000);assert.equal(capped.state.vegetation[0].radius,2.6);assert.equal(capped.state.ice.length,2000);
 assert.equal(g.applySeason('flora',{x:Infinity,z:0}).reason,'invalid-point');
});

test('every mode freezes only the illuminated footprint and migrates oversized old ice',async()=>{
 const {GameCore,riverX,ICE_RADIUS}=await modulePromise,cx=riverX(28);
 for(const assist of [true,false]){const g=new GameCore();g.state.assist=assist;g.chooseSeason(3);const p={x:cx-5,z:28};g.applySeason('water',p);assert.equal(g.state.ice[0].x,p.x);assert.equal(g.state.ice[0].radius,ICE_RADIUS);assert.equal(g.isFrozenAt(cx+4,28),false);assert.equal(g.tryMove(31.5,28).type,'blocked');const raw=g.toJSON();raw.ice[0].radius=10;assert.equal(GameCore.load(raw).state.ice[0].radius,ICE_RADIUS);}
});

test('balanced passages close when unbalanced, while completed intake and release stay open',async()=>{
 const m=await modulePromise,g=explore(m.GameCore);g.state.chapter=2;solveChapter(m,g,2);assert.equal(g.isObstacleOpen('ch2-node0'),true);g.chooseSeason(3);g.applySeason('ch2-node1');assert.equal(g.isObstacleOpen('ch2-node0'),false);assert.equal(g.isChapterSolved(2),false);
 g.chooseSeason(0);g.applySeason('ch2-node1');assert.equal(g.isObstacleOpen('ch2-node0'),true);
 solveChapter(m,g,1);g.chooseSeason(3);g.applySeason('ch1-node0');assert.equal(g.isObstacleOpen('ch1-node0'),true);
 solveChapter(m,g,3);g.chooseSeason(1);g.applySeason('ch3-node0');assert.equal(g.isObstacleOpen('ch3-node0'),true);
});

test('easy conserves battery, rewards completed chapters and preserves mode through rebirth',async()=>{
 const {GameCore,CHAPTERS,NODES}=await modulePromise;const g=new GameCore();g.tick(100);assert.equal(g.state.battery,145);
 g.tick(100,true);assert.equal(g.state.battery,145);g.state.phase='inventory';g.tick(100);assert.equal(g.state.battery,145);g.state.phase='playing';
 g.state.tutorialStep=3;g.state.position={x:CHAPTERS[0].x,z:CHAPTERS[0].z};assert.equal(g.interact().rewardCells,1);assert.equal(g.state.batteryItems,3);
 g.state.assist=false;g.state.age=59;g.state.cycleStep=3;g.chooseSeason(0);g.applySeason(NODES[0].id);
 assert.equal(g.state.age,15);assert.equal(g.state.assist,false);assert.equal(g.state.batteryItems,0);
});

test('compact route remains dry after crossing and migrates old saves without erasing progress or graves',async()=>{
 const {GameCore,CHAPTERS,NODES,isWater,ruinEntryPoint}=await modulePromise;
 let length=0;for(let i=1;i<CHAPTERS.length;i++){
  const a=CHAPTERS[i-1],b=CHAPTERS[i];length+=Math.hypot(b.x-a.x,b.z-a.z);
  for(let k=0;k<=50;k++)assert.equal(isWater(a.x+(b.x-a.x)*k/50,a.z+(b.z-a.z)*k/50),false);
 }
 assert.ok(length<160);const old=new GameCore().toJSON();delete old.layoutVersion;delete old.assist;
 old.chapter=3;old.position={x:60,z:72};old.safe={x:60,z:72};old.solved=[NODES[0].id];old.graves=[{x:90,z:120,generation:1,age:60}];old.age=32;old.batteryItems=4;
 const migrated=GameCore.load(old).state;assert.equal(migrated.assist,true);assert.equal(migrated.layoutVersion,3);
 assert.deepEqual(migrated.position,ruinEntryPoint(3));assert.deepEqual(migrated.safe,migrated.position);
 assert.equal(migrated.age,32);assert.deepEqual(migrated.solved,old.solved);assert.deepEqual(migrated.graves,old.graves);assert.equal(migrated.batteryItems,4);
 const current=GameCore.load({...old,layoutVersion:3,assist:false});assert.equal(current.state.assist,false);assert.deepEqual(current.state.position,old.position);
});


test('legacy tutorial resumes at its bank instead of stranding a completed crossing',async()=>{
 const {GameCore,CHAPTERS,TUTORIAL_STONES,isWater}=await modulePromise;
 for(const step of [2,3]){const old=new GameCore().toJSON();delete old.layoutVersion;old.tutorialStep=step;old.batteryItems=4;old.graves=[{x:11,z:24,generation:1,age:60}];const g=GameCore.load(old),want=step===3?CHAPTERS[0]:TUTORIAL_STONES[1];assert.deepEqual(g.state.position,{x:want.x,z:want.z});assert.equal(isWater(want.x,want.z),false);assert.equal(g.state.tutorialStep,step);assert.equal(g.state.batteryItems,4);assert.equal(g.state.graves.length,1);if(step===3)assert.equal(g.interact().type,'chapter-complete');}
});

test('guided winter crossing always points forward and reaches dry land using local ice',async()=>{
 const {GameCore,TUTORIAL_STONES,isWater}=await modulePromise;
 const game=new GameCore();
 game.tryMove(TUTORIAL_STONES[0].x,TUTORIAL_STONES[0].z);
 game.tryMove(TUTORIAL_STONES[1].x,TUTORIAL_STONES[1].z);
 assert.equal(game.state.tutorialStep,2);
 game.chooseSeason(3);
 for(let step=0;step<100&&game.state.tutorialStep===2;step++){
  const {stage,target}=game.guidance(),p=game.state.position;
  assert.ok(target.x>p.x,'focus should never turn the walker back toward midstream');
  if(stage==='river-ice'){
   assert.ok(isWater(target.x,target.z));
   game.applySeason('water',target);
  }
  const dx=target.x-p.x,dz=target.z-p.z,length=Math.hypot(dx,dz);
  game.tryMove(p.x+.35*dx/length,p.z+.35*dz/length);
 }
 assert.equal(game.state.tutorialStep,3);
 assert.equal(isWater(game.state.position.x,game.state.position.z),false);
});
