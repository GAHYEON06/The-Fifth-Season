const test=require('node:test');const assert=require('node:assert/strict');const path=require('node:path');const {pathToFileURL}=require('node:url');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
const local=(m,x,z)=>m.ruinLocalPoint(m.CRYPT.room,x,z);
const position=(g,p)=>{g.state.position={...p};g.state.safe={...p};};
function fixture(m,open=true){const g=new m.GameCore();g.state.chapter=2;g.state.cryptOpen=open;g.state.inCrypt=false;g.state.lanternOn=false;return g;}
function solveWaterworks(m,g){g.state.lanternOn=true;for(const n of m.CRYPT_SEALS){g.chooseSeason(n.requiredSeason);assert.equal(g.applySeason(n.id).type,'season-applied');}}
function down(m,g){position(g,local(m,3.4,-3.6));for(let z=-3.4;z<=2;z+=.2){const p=local(m,3.4,z);assert.equal(g.tryMove(p.x,p.z).type,'moved');}assert.equal(g.state.inCrypt,true);}

test('first courtyard letter legitimately unlocks crypt while advancing only one chapter',async()=>{const m=await api,g=new m.GameCore();g.state.chapter=1;const n=m.NODES.find(n=>n.chapter===1);position(g,{x:n.x+1.2,z:n.z});g.state.lanternOn=true;g.chooseSeason(n.requiredSeason);g.applySeason(n.id,{x:n.x,z:n.z});position(g,m.CHAPTERS[1]);assert.equal(g.interact().type,'chapter-complete');assert.equal(g.state.chapter,2);assert.equal(g.state.cryptOpen,true);assert.equal(g.state.inCrypt,false);});
test('closed hatch never lowers an aboveground traveler',async()=>{const m=await api,g=fixture(m,false);position(g,local(m,3.4,-3.6));const p=local(m,3.4,-1);g.tryMove(p.x,p.z);assert.equal(g.state.inCrypt,false);assert.equal(m.getPlayerElevation(g.state,g.state.position),0);});
test('open stairs descend continuously and enable underground mode',async()=>{const m=await api,g=fixture(m);position(g,local(m,3.4,-3.6));let previous=0,negative=false;for(let z=-3.4;z<=2;z+=.2){const p=local(m,3.4,z);assert.equal(g.tryMove(p.x,p.z).type,'moved');const h=m.getPlayerElevation(g.state,g.state.position);assert.ok(h<=previous+.02);assert.ok(Math.abs(h-previous)<.5);negative||=h<-.4;previous=h;}assert.equal(negative,true);assert.equal(g.state.inCrypt,true);assert.ok(Math.abs(previous+3.1)<.05);});
test('walking on chamber ceiling stays at ground level without inCrypt',async()=>{const m=await api,g=fixture(m);position(g,local(m,0,3));assert.equal(m.getPlayerElevation(g.state,g.state.position),0);const p=local(m,.4,3.2);g.tryMove(p.x,p.z);assert.equal(g.state.inCrypt,false);assert.equal(m.getPlayerElevation(g.state,g.state.position),0);});
test('traveler cannot enter shaft sideways from the upper floor',async()=>{const m=await api,g=fixture(m);position(g,local(m,1.5,-.6));const p=local(m,3.3,-.6);assert.equal(g.tryMove(p.x,p.z).type,'blocked');assert.equal(g.state.inCrypt,false);assert.equal(m.getPlayerElevation(g.state,g.state.position),0);});
test('underground walls and relic pedestal block movement',async()=>{const m=await api,g=fixture(m);down(m,g);position(g,local(m,0,3));for(const p of [local(m,-3,3),local(m,6,3),local(m,0,7)]){position(g,local(m,0,3));assert.equal(g.tryMove(p.x,p.z).type,'blocked');}position(g,local(m,-.5,3));const relic=local(m,-.5,4.3);assert.equal(g.tryMove(relic.x,relic.z).type,'blocked');});
test('relic interaction requires underground mode and rewards two cells exactly once',async()=>{const m=await api,g=fixture(m);position(g,local(m,-.5,3));const before=g.state.batteryItems;assert.notEqual(g.interact().type,'crypt-relic');g.state.inCrypt=true;assert.equal(g.interact().type,'hint');assert.equal(g.state.batteryItems,before);solveWaterworks(m,g);const chapter=g.state.chapter;assert.equal(g.interact().type,'crypt-relic');assert.equal(g.state.batteryItems,before+2);assert.equal(g.state.cryptRelicCollected,true);assert.equal(g.state.chapter,chapter);assert.notEqual(g.interact().type,'crypt-relic');assert.equal(g.state.batteryItems,before+2);});
test('save reload preserves underground position, unlock and one-time relic state',async()=>{const m=await api,g=fixture(m);down(m,g);position(g,local(m,-.5,3));solveWaterworks(m,g);g.interact();const saved=m.GameCore.load(g.save());assert.equal(saved.state.inCrypt,true);assert.equal(saved.state.cryptOpen,true);assert.equal(saved.state.cryptRelicCollected,true);assert.deepEqual(saved.state.position,g.state.position);assert.equal(saved.state.batteryItems,g.state.batteryItems);assert.ok(m.getPlayerElevation(saved.state,saved.state.position)<-3);});
test('climbing the staircase restores ground mode without changing quest progress',async()=>{const m=await api,g=fixture(m);down(m,g);const chapter=g.state.chapter;position(g,local(m,3.4,2));for(let z=1.8;z>=-3.6;z-=.2){const p=local(m,3.4,z);assert.equal(g.tryMove(p.x,p.z).type,'moved');}assert.equal(g.state.inCrypt,false);assert.equal(m.getPlayerElevation(g.state,g.state.position),0);assert.equal(g.state.chapter,chapter);});


test('sixtieth spring underground preserves exact grave coordinates and inCrypt layer after reload',async()=>{
 const m=await api,g=fixture(m);g.state.inCrypt=true;g.state.lanternOn=true;position(g,local(m,0,3));
 g.chooseSeason(3);assert.equal(g.applySeason('flora',{...g.state.position}).type,'season-applied');g.state.age=59;g.state.cycleStep=3;
 const death={...g.state.position};g.chooseSeason(0);assert.equal(g.applySeason('flora',death).type,'rebirth');
 assert.equal(g.state.age,15);assert.equal(g.state.inCrypt,false);assert.equal(g.state.cryptOpen,false);
 const grave=g.state.graves.at(-1);assert.equal(grave.x,death.x);assert.equal(grave.z,death.z);assert.equal(grave.inCrypt,true);
 const reloaded=m.GameCore.load(g.save());assert.deepEqual(reloaded.state.graves.at(-1),grave);assert.equal(reloaded.state.graves.at(-1).inCrypt,true);
});


test('four distinct water mechanisms require actual underground seasonal changes before permanent release',async()=>{
 const m=await api,g=fixture(m);position(g,local(m,0,3));g.state.lanternOn=true;
 const first=m.CRYPT_SEALS[0];g.chooseSeason(first.requiredSeason);assert.equal(g.applySeason(first.id).reason,'not-underground');
 g.state.inCrypt=true;g.state.lanternOn=false;assert.equal(g.applySeason(first.id).reason,'lantern-off');g.state.lanternOn=true;
 g.chooseSeason(1);assert.equal(g.applySeason(first.id).solved,false);assert.equal(g.state.cryptSealSolved.length,0);
 const progress=[];for(const n of m.CRYPT_SEALS){g.chooseSeason(n.requiredSeason);const e=g.applySeason(n.id);assert.equal(e.crypt,true);assert.equal(e.solved,true);progress.push(g.getCryptProgress());assert.equal(g.applySeason(n.id).reason,'same-season');}
 assert.deepEqual(progress,[1,2,3,4]);assert.equal(g.state.cryptWaterRestored,false);
 position(g,local(m,-.5,3));const count=g.state.batteryItems,e=g.interact();assert.equal(e.waterRestored,true);assert.equal(g.state.cryptWaterRestored,true);assert.equal(g.state.batteryItems,count+2);
 const reload=m.GameCore.load(g.save());assert.equal(reload.state.cryptWaterRestored,true);assert.equal(reload.getCryptProgress(),4);assert.notEqual(reload.interact().type,'crypt-relic');
 g.chooseSeason(3);g.applySeason('flora',{...g.state.position});g.state.age=59;g.state.cycleStep=3;g.chooseSeason(0);g.applySeason('flora',{...g.state.position});assert.equal(g.state.age,15);assert.equal(g.state.cryptWaterRestored,true);assert.equal(g.state.cryptRelicCollected,true);
});
test('watercourse legacy compatibility, sanitization and exploration hints never disclose next season',async()=>{
 const m=await api,g=fixture(m);g.state.assist=false;g.state.inCrypt=true;position(g,local(m,0,3));
 assert.equal(g.guidance().requiredSeason,null);assert.equal(g.guidance().requiredKey,null);assert.equal(g.guidance().distance,0);
 assert.doesNotMatch(g.hint(),/Spring|Summer|Autumn|Winter|shoot|vine|falling leaf|frost/);
 const save=g.toJSON();save.cryptSealSolved=['forged',m.CRYPT_SEALS[0].id,m.CRYPT_SEALS[0].id];save.cryptSeals={[m.CRYPT_SEALS[0].id]:999};
 const checked=m.GameCore.load(save);assert.deepEqual(checked.state.cryptSealSolved,[m.CRYPT_SEALS[0].id]);assert.ok(checked.state.cryptSeals[m.CRYPT_SEALS[0].id]<=3);
 delete save.cryptWaterRestored;save.cryptRelicCollected=true;const legacy=m.GameCore.load(save);assert.equal(legacy.state.cryptWaterRestored,true);assert.equal(legacy.getCryptProgress(),4);
});
