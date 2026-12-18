const {awakenRoots}=require('./mechanic-helper.cjs');
const {turnTo}=require('./mechanic-helper.cjs');
const test=require('node:test');const assert=require('node:assert/strict');const path=require('node:path');const {pathToFileURL}=require('node:url');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
const local=(m,x,z)=>m.ruinLocalPoint(m.CRYPT.room,x,z);
const position=(g,p)=>{g.state.position={...p};g.state.safe={...p};};
function fixture(m,open=true){const g=new m.GameCore();g.state.chapter=2;g.state.cryptOpen=open;g.state.inCrypt=false;g.state.lanternOn=false;return g;}
function solveWaterworks(m,g){g.state.lanternOn=true;for(const n of m.CRYPT_SEALS){turnTo(g,n.requiredSeason);assert.equal(g.applySeason(n.id).type,'season-applied');}}
function down(m,g){position(g,local(m,3.4,-3.6));for(let z=-3.4;z<=2;z+=.2){const p=local(m,3.4,z);assert.equal(g.tryMove(p.x,p.z).type,'moved');}assert.equal(g.state.inCrypt,true);}

test('first courtyard letter legitimately unlocks crypt while advancing only one chapter',async()=>{const m=await api,g=new m.GameCore();g.state.chapter=1;const n=m.NODES.find(n=>n.chapter===1);position(g,{x:n.x+1.2,z:n.z});g.state.lanternOn=true;turnTo(g,n.requiredSeason);g.applySeason(n.id,{x:n.x,z:n.z});position(g,m.CHAPTERS[1]);assert.equal(g.interact().type,'chapter-complete');assert.equal(g.state.chapter,2);assert.equal(g.state.cryptOpen,true);assert.equal(g.state.inCrypt,false);});
test('closed hatch never lowers an aboveground traveler',async()=>{const m=await api,g=fixture(m,false);position(g,local(m,3.4,-3.6));const p=local(m,3.4,-1);g.tryMove(p.x,p.z);assert.equal(g.state.inCrypt,false);assert.equal(m.getPlayerElevation(g.state,g.state.position),0);});
test('open stairs descend continuously and enable underground mode',async()=>{const m=await api,g=fixture(m);position(g,local(m,3.4,-3.6));let previous=0,negative=false;for(let z=-3.4;z<=2;z+=.2){const p=local(m,3.4,z);assert.equal(g.tryMove(p.x,p.z).type,'moved');const h=m.getPlayerElevation(g.state,g.state.position);assert.ok(h<=previous+.02);assert.ok(Math.abs(h-previous)<.5);negative||=h<-.4;previous=h;}assert.equal(negative,true);assert.equal(g.state.inCrypt,true);assert.ok(Math.abs(previous+3.1)<.05);});
test('walking on chamber ceiling stays at ground level without inCrypt',async()=>{const m=await api,g=fixture(m);position(g,local(m,0,3));assert.equal(m.getPlayerElevation(g.state,g.state.position),0);const p=local(m,.4,3.2);g.tryMove(p.x,p.z);assert.equal(g.state.inCrypt,false);assert.equal(m.getPlayerElevation(g.state,g.state.position),0);});
test('traveler cannot enter shaft sideways from the upper floor',async()=>{const m=await api,g=fixture(m);position(g,local(m,1.5,-.6));const p=local(m,3.3,-.6);assert.equal(g.tryMove(p.x,p.z).type,'blocked');assert.equal(g.state.inCrypt,false);assert.equal(m.getPlayerElevation(g.state,g.state.position),0);});
test('underground walls and relic pedestal block movement',async()=>{const m=await api,g=fixture(m);down(m,g);position(g,local(m,0,3));for(const p of [local(m,-3,3),local(m,6,3),local(m,0,7)]){position(g,local(m,0,3));assert.equal(g.tryMove(p.x,p.z).type,'blocked');}position(g,local(m,-.5,3));const relic=local(m,-.5,4.3);assert.equal(g.tryMove(relic.x,relic.z).type,'blocked');});
test('relic interaction requires underground mode and rewards two cells exactly once',async()=>{const m=await api,g=fixture(m);position(g,local(m,-.5,3));const before=g.state.batteryItems;assert.notEqual(g.interact().type,'crypt-relic');g.state.inCrypt=true;assert.equal(g.interact().type,'hint');assert.equal(g.state.batteryItems,before);solveWaterworks(m,g);const chapter=g.state.chapter;assert.equal(g.interact().type,'crypt-relic');assert.equal(g.state.batteryItems,before+2);assert.equal(g.state.cryptRelicCollected,true);assert.equal(g.state.chapter,chapter);assert.notEqual(g.interact().type,'crypt-relic');assert.equal(g.state.batteryItems,before+2);});
test('save reload preserves underground position, unlock and one-time relic state',async()=>{const m=await api,g=fixture(m);down(m,g);position(g,local(m,-.5,3));solveWaterworks(m,g);g.interact();const saved=m.GameCore.load(g.save());assert.equal(saved.state.inCrypt,true);assert.equal(saved.state.cryptOpen,true);assert.equal(saved.state.cryptRelicCollected,true);assert.deepEqual(saved.state.position,g.state.position);assert.equal(saved.state.batteryItems,g.state.batteryItems);assert.ok(m.getPlayerElevation(saved.state,saved.state.position)<-3);});
test('climbing the staircase restores ground mode without changing quest progress',async()=>{const m=await api,g=fixture(m);down(m,g);const chapter=g.state.chapter;position(g,local(m,3.4,2));for(let z=1.8;z>=-3.6;z-=.2){const p=local(m,3.4,z);assert.equal(g.tryMove(p.x,p.z).type,'moved');}assert.equal(g.state.inCrypt,false);assert.equal(m.getPlayerElevation(g.state,g.state.position),0);assert.equal(g.state.chapter,chapter);});


test('spring underground preserves position and creates no grave',async()=>{
 const m=await api,g=fixture(m);g.state.inCrypt=true;g.state.lanternOn=true;position(g,local(m,0,3));
 turnTo(g,3);assert.equal(g.applySeason('flora',{...g.state.position}).type,'season-applied');g.state.cycleStep=3;
 const origin={...g.state.position};
 assert.equal(g.advanceSeason().type,'selected');
 assert.deepEqual(g.state.position,origin);
 assert.equal(g.state.inCrypt,true);
 assert.equal(g.state.cryptOpen,true);
 assert.deepEqual(m.GameCore.load(g.save()).state.graves,[]);
});


test('four distinct water mechanisms require actual underground seasonal changes before permanent release',async()=>{
 const m=await api,g=fixture(m);position(g,local(m,0,3));g.state.lanternOn=true;
 const first=m.CRYPT_SEALS[0];turnTo(g,first.requiredSeason);assert.equal(g.applySeason(first.id).reason,'not-underground');
 g.state.inCrypt=true;g.state.lanternOn=false;assert.equal(g.applySeason(first.id).reason,'lantern-off');g.state.lanternOn=true;
 turnTo(g,1);assert.equal(g.applySeason(first.id).solved,false);assert.equal(g.state.cryptSealSolved.length,0);
 const progress=[];for(const n of m.CRYPT_SEALS){turnTo(g,n.requiredSeason);const e=g.applySeason(n.id);assert.equal(e.crypt,true);assert.equal(e.solved,true);progress.push(g.getCryptProgress());assert.equal(g.applySeason(n.id).reason,'same-season');}
 assert.deepEqual(progress,[1,2,3,4]);assert.equal(g.state.cryptWaterRestored,false);
 position(g,local(m,-.5,3));const count=g.state.batteryItems,e=g.interact();assert.equal(e.waterRestored,true);assert.equal(g.state.cryptWaterRestored,true);assert.equal(g.state.batteryItems,count+2);
 const reload=m.GameCore.load(g.save());assert.equal(reload.state.cryptWaterRestored,true);assert.equal(reload.getCryptProgress(),4);assert.notEqual(reload.interact().type,'crypt-relic');
 turnTo(g,3);g.applySeason('flora',{...g.state.position});g.state.cycleStep=3;turnTo(g,0);g.applySeason('flora',{...g.state.position});assert.equal(g.state.age,undefined);assert.equal(g.state.cryptWaterRestored,true);assert.equal(g.state.cryptRelicCollected,true);
});
test('watercourse legacy compatibility, sanitization and exploration hints never disclose next season',async()=>{
 const m=await api,g=fixture(m);g.state.assist=false;g.state.inCrypt=true;position(g,local(m,0,3));
 assert.equal(g.guidance().requiredSeason,null);assert.equal(g.guidance().requiredKey,null);assert.equal(g.guidance().distance,0);
 assert.doesNotMatch(g.hint(),/Spring|Summer|Autumn|Winter|shoot|vine|falling leaf|frost/);
 const save=g.toJSON();save.cryptSealSolved=['forged',m.CRYPT_SEALS[0].id,m.CRYPT_SEALS[0].id];save.cryptSeals={[m.CRYPT_SEALS[0].id]:999};
 const checked=m.GameCore.load(save);assert.deepEqual(checked.state.cryptSealSolved,[m.CRYPT_SEALS[0].id]);assert.ok(checked.state.cryptSeals[m.CRYPT_SEALS[0].id]<=3);
 delete save.cryptWaterRestored;save.cryptRelicCollected=true;const legacy=m.GameCore.load(save);assert.equal(legacy.state.cryptWaterRestored,true);assert.equal(legacy.getCryptProgress(),4);
});

test('waterworks aim from the landing hits all four visible devices before the walls',async()=>{
 const m=await api;
 const {createCrypt}=await import('../src/crypt.js');
 const {Vector3,Raycaster}=await import('three');
 const crypt=createCrypt({room:m.CRYPT.room});
 crypt.update({cryptOpen:true,cryptSealSolved:[]});
 crypt.group.updateMatrixWorld(true);
 const start=local(m,1.614,2.647),eye=new Vector3(start.x,m.CRYPT.floorY+1.65,start.z);
 for(const n of m.CRYPT_SEALS){
  const ray=new Raycaster(eye,new Vector3(n.x,n.y,n.z).sub(eye).normalize());
  const hits=ray.intersectObjects([...crypt.targets,...crypt.occluders],true);
  assert.equal(hits[0]?.object.userData.targetId,n.id,n.name);
 }
});

test('the cistern opens after release, keeps a dry ledge and supports save and return',async()=>{
 const m=await api,g=fixture(m);down(m,g);
 const go=(x,z)=>{const dest=local(m,x,z);return g.tryMove(dest.x,dest.z)};
 position(g,local(m,3.4,4));
 assert.equal(go(3.4,8).reason,'crypt-wall');
 position(g,local(m,-.5,3));solveWaterworks(m,g);
 assert.equal(g.interact().waterRestored,true);
 assert.equal(go(3.4,3.5).type,'moved');
 assert.equal(go(3.4,8.1).type,'moved');
 assert.equal(go(3.4,9).reason,'crypt-wall');
 assert.equal(go(1,8).reason,'crypt-wall');
 const loaded=m.GameCore.load(g.save());
 assert.equal(loaded.state.inCrypt,true);
 assert.equal(m.getPlayerElevation(loaded.state,loaded.state.position),m.CRYPT.floorY);
 const exit=local(m,3.4,-3.7);
 assert.equal(loaded.tryMove(exit.x,exit.z).type,'moved');
 assert.equal(loaded.state.inCrypt,false);
});
test('the lantern can be left from the clearing only once the tree has grown',async()=>{
 const m=await api,g=fixture(m);g.state.chapter=6;
 position(g,{x:m.FINAL_TREE.x+6,z:m.FINAL_TREE.z});
 assert.equal(g.isNearChapterStone(),false);
 g.state.heartwoodGrown=true;g.state.lanternOn=true;awakenRoots(g);
 assert.equal(g.isNearChapterStone(),true);
 assert.equal(g.interact().type,'ending');
});
test('out-of-order waterworks count restored seals separately from running water',async()=>{
 const m=await api,g=fixture(m);down(m,g);g.state.lanternOn=true;
 const [spring,summer,autumn,winter]=m.CRYPT_SEALS;
 turnTo(g,3);
 const first=g.applySeason(winter.id);
 assert.equal(first.restoredCount,1);assert.equal(first.waterStage,0);
 turnTo(g,0);assert.equal(g.applySeason(winter.id).reason,'already-restored');
 assert.equal(g.state.cryptSeals[winter.id],3);
 assert.equal(g.applySeason(spring.id).waterStage,1);
 turnTo(g,1);assert.equal(g.applySeason(summer.id).restoredCount,3);
 turnTo(g,2);assert.equal(g.applySeason(autumn.id).waterStage,4);
 assert.equal(m.GameCore.load(g.save()).isCryptSolved(),true);
});
test('a matching season without a saved completion flag can still restore the seal',async()=>{
 const m=await api,g=fixture(m);down(m,g);g.state.lanternOn=true;
 const first=m.CRYPT_SEALS[0];g.state.cryptSeals[first.id]=0;
 assert.equal(g.applySeason(first.id).solved,true);
});
test('waterwork basins are solid but a legacy save can leave a basin',async()=>{
 const m=await api,g=fixture(m);down(m,g);
 for(const n of m.CRYPT_SEALS){
  const a=local(m,n.localX+(n.requiredSeason===3?0:1),n.localZ-(n.requiredSeason===3?1:n.requiredSeason===2?.46:0));
  position(g,a);
  assert.equal(g.tryMove(n.x,n.z).reason,'crypt-device');
  position(g,n);assert.equal(g.tryMove(a.x,a.z).type,'moved');
 }
});
test('water advances from the intake across the five visible sections and stops at missing seals',async()=>{
 const m=await api,{createCrypt}=await import('../src/crypt.js');
 const flows=[],room=createCrypt({room:m.CRYPT.room,registerWaterMesh:mesh=>flows.push(mesh)});
 const state={cryptOpen:true,inCrypt:true,cryptSealSolved:[m.CRYPT_SEALS[1].id]};
 function advance(count){for(let i=0;i<count;i++)room.update(state,.06)}
 function wet(){return flows.map(mesh=>mesh.visible)}
 advance(2);
 assert.deepEqual(wet(),[false,false,false,false,false]);
 state.cryptSealSolved.push(m.CRYPT_SEALS[0].id);
 advance(1);
 assert.deepEqual(wet(),[true,false,false,false,false]);
 assert.ok(flows[0].geometry.drawRange.count<flows[0].geometry.index.count);
 advance(28);
 assert.deepEqual(wet(),[true,true,true,false,false]);
 state.cryptSealSolved=m.CRYPT_SEALS.map(n=>n.id);
 advance(20);assert.ok(flows.every(f=>f.visible&&f.geometry.drawRange.count===f.geometry.index.count));
});
