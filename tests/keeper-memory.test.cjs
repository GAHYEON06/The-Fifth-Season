const {awakenRoots}=require('./mechanic-helper.cjs');
const {turnTo}=require('./mechanic-helper.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const path=require('node:path');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
function remembered(m){
 const g=new m.GameCore();g.state.chapter=2;g.state.cryptOpen=true;g.state.inCrypt=true;g.state.position=m.ruinLocalPoint(m.CRYPT.room,0,3);
 for(const n of m.CRYPT_SEALS){turnTo(g,n.requiredSeason);g.applySeason(n.id);}
 g.state.position=m.ruinLocalPoint(m.CRYPT.room,-.5,3);assert.equal(g.interact().waterRestored,true);
 g.state.inCrypt=false;g.state.position={x:m.BELL_GARDEN.x,z:m.BELL_GARDEN.z+1};g.state.safe={...g.state.position};
 turnTo(g,0);g.applySeason(m.BELL_GARDEN.id);assert.equal(g.interact().type,'bell-rung');return g;
}
test('a recovered memory is discoverable only after the real optional bell, with a deferrable one-time choice',async()=>{
 const m=await api,g=new m.GameCore();assert.equal(g.chooseKeeperMemory('carry').reason,'not-at-memory');
 const found=remembered(m),cells=found.state.batteryItems;assert.equal(found.interact().type,'memory-choice');assert.equal(found.state.keeperMemory,'unmade');
 assert.equal(found.chooseKeeperMemory('unknown').reason,'invalid-choice');assert.equal(found.chooseKeeperMemory('carry').type,'memory-chosen');
 assert.equal(found.state.keeperMemory,'carry');assert.equal(found.state.batteryItems,cells);assert.equal(found.chooseKeeperMemory('garden').reason,'already-chosen');
 assert.equal(found.interact().reason,'already-rung');
});
test('carrying changes the final action: plant with E before Spring; warmth restores once',async()=>{
 const m=await api,g=remembered(m);g.chooseKeeperMemory('carry');g.state.chapter=6;g.state.position={x:m.FINAL_TREE.x,z:m.FINAL_TREE.z+2};g.state.battery=50;
 assert.equal(g.guidance().stage,'memory-plant');turnTo(g,0);assert.equal(g.applySeason('heartwood').reason,'memory-unplanted');
 const planted=g.interact();assert.equal(planted.type,'memory-planted');assert.equal(g.state.keeperMemory,'planted');assert.equal(g.state.battery,110);
 assert.equal(g.guidance().stage,'heartwood-grow');assert.equal(g.applySeason('heartwood').grew,true);awakenRoots(g);const end=g.interact();assert.equal(end.type,'ending');assert.match(end.text,/where you planted it/);
 assert.equal(g.state.battery,110);assert.equal(m.GameCore.load(g.save()).state.keeperMemory,'planted');
});
test('leaving the memory changes its place and ending without imposing the carried-memory action',async()=>{
 const m=await api,g=remembered(m),cells=g.state.batteryItems;const choice=g.chooseKeeperMemory('garden');assert.equal(choice.rewardCells,1);assert.equal(g.state.batteryItems,cells+1);
 assert.equal(g.chooseKeeperMemory('garden').reason,'already-chosen');assert.equal(g.state.batteryItems,cells+1);
 g.state.chapter=6;g.state.position={x:m.FINAL_TREE.x,z:m.FINAL_TREE.z+2};turnTo(g,0);assert.equal(g.applySeason('heartwood').grew,true);awakenRoots(g);
 const end=g.interact();assert.equal(end.type,'ending');assert.match(end.text,/where you chose to leave it/);assert.equal(g.state.keeperMemory,'garden');
});
test('an undiscovered or undecided memory never blocks an ending, and legacy saves validate cleanly',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=6;g.state.position={x:m.FINAL_TREE.x,z:m.FINAL_TREE.z+2};turnTo(g,0);assert.equal(g.applySeason('heartwood').grew,true);awakenRoots(g);assert.equal(g.interact().type,'ending');
 const old=remembered(m).toJSON();delete old.keeperMemory;assert.equal(m.GameCore.load(old).state.keeperMemory,'unmade');
 old.keeperMemory='invalid';assert.equal(m.GameCore.load(old).state.keeperMemory,'unmade');old.bellGardenRung=false;old.keeperMemory='carry';assert.equal(m.GameCore.load(old).state.keeperMemory,'unmade');
});
test('waiting, claimed and settled keepsakes differ in geometry, material and particles',async()=>{
 const {createMemoryKeepsake}=await import(pathToFileURL(path.join(__dirname,'../src/memory-keepsake.js')).href);const item=createMemoryKeepsake();
 assert.deepEqual(item.status(),{mode:'waiting',visible:true,particles:true,open:false});item.setMode('claimed');assert.equal(item.status().visible,false);assert.equal(item.status().particles,false);
 item.setMode('settled');assert.equal(item.status().visible,true);assert.equal(item.status().particles,false);assert.equal(item.status().open,true);
});
