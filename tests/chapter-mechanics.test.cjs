const test=require('node:test'),assert=require('node:assert/strict');const {pathToFileURL}=require('node:url');const path=require('node:path');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
const at=(g,p)=>{g.state.position={x:p.x,z:p.z};g.state.safe={...g.state.position};};
const cast=(g,id,season)=>{g.chooseSeason(season);return g.applySeason(id);};
test('intake is one Spring lesson; unrelated and wrong light cannot open it',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=1;cast(g,'ch1-node1',2);assert.equal(g.isChapterSolved(),false);cast(g,'ch1-node0',1);assert.equal(g.isObstacleOpen('ch1-node0'),false);
 assert.equal(cast(g,'ch1-node0',0).mechanicAdvanced,true);assert.equal(g.getChapterMechanic().step,1);assert.equal(g.isChapterSolved(),true);assert.equal(g.isObstacleOpen('ch1-node1'),true);
});
test('balanced channels require two simultaneous states and ignore unrelated illumination',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=2;cast(g,'ch2-node0',1);assert.equal(g.isChapterSolved(),false);cast(g,'ch2-node1',0);assert.equal(g.isChapterSolved(),true);
 cast(g,'ch2-node2',1);assert.equal(g.isChapterSolved(),true);assert.equal(g.getChapterMechanic().step,2);
 cast(g,'ch2-node0',3);assert.equal(g.isChapterSolved(),false);assert.equal(g.isObstacleOpen('ch2-node1'),false);cast(g,'ch2-node0',1);assert.equal(g.isChapterSolved(),true);
});
test('briar prescribed order latches each step; repeated and incidental casts cannot erase it',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=3;cast(g,'ch3-node1',3);assert.equal(g.getChapterMechanic().step,0);
 for(const [id,season,step]of [['ch3-node0',2,1],['ch3-node1',3,2],['ch3-node0',0,3]]){
  cast(g,id,season);assert.equal(g.getChapterMechanic().step,step);
  for(let i=0;i<5;i++)cast(g,id,season);assert.equal(g.getChapterMechanic().step,step,'steady beam is idempotent');
  if(step<3){cast(g,'ch3-node2',1);assert.equal(g.getChapterMechanic().step,step);const wrong=id==='ch3-node0'?1:0;cast(g,id,wrong);assert.equal(g.getChapterMechanic().step,step);}
 }
 assert.equal(g.isChapterSolved(),true);assert.equal(g.isObstacleOpen('ch3-node0'),true);assert.equal(g.state.nodeSeasons['ch3-node0'],0);
});
test('cistern demands a real frozen outside-to-inside crossing and an inside Summer cast, even if prepainted',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=4;const r=m.RUIN_ROOMS[3];at(g,m.ruinLocalPoint(r,-2.6,-7));
 cast(g,'ch4-node1',1);cast(g,'ch4-node0',3);assert.equal(g.isChapterSolved(),false);assert.equal(g.guidance().stage,'cross-ice');
 const target=m.ruinLocalPoint(r,-2.6,-3.5);assert.equal(g.tryMove(target.x,target.z).type,'moved');assert.equal(g.state.chapterMechanics.frostCrossed,true);assert.equal(g.isChapterSolved(),false);assert.equal(g.guidance().requiredKey,2);
 const age=g.state.age,event=cast(g,'ch4-node1',1);assert.equal(event.sameSeason,true);assert.equal(event.mechanicAdvanced,true);assert.equal(g.state.age,age);assert.equal(g.isChapterSolved(),true);
 const fake=new m.GameCore();fake.state.chapter=4;at(fake,m.CHAPTERS[4]);cast(fake,'ch4-node0',3);fake.tryMove(fake.state.position.x+.1,fake.state.position.z);cast(fake,'ch4-node1',1);assert.equal(fake.isChapterSolved(),false,'being placed inside never counts as crossing');
});
test('archive opens for memory but needs four simultaneous roots before its letter',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=5;
 for(const season of [0,1,2])cast(g,'ch5-node0',season);assert.equal(g.isObstacleOpen('ch5-node0'),true);assert.equal(g.isChapterSolved(),false);assert.equal(g.getChapterMechanic().step,3);
 at(g,m.CHAPTERS[5]);assert.equal(g.guidance().stage,'mechanism');
 for(let i=1;i<=4;i++)cast(g,`ch5-node${i}`,i-1);assert.equal(g.isChapterSolved(),true);assert.equal(g.getChapterMechanic().step,7);assert.equal(g.guidance().stage,'letter');
 cast(g,'ch5-node3',0);assert.equal(g.isChapterSolved(),false);assert.equal(g.isObstacleOpen('ch5-node0'),true);assert.equal(g.guidance().requiredKey,3);
});
test('legacy inside letters and old partial memory survive migration; new same-season casts never trap',async()=>{
 const m=await api,old=new m.GameCore().toJSON();delete old.mechanicVersion;delete old.chapterMechanics;old.chapter=2;old.position={x:m.CHAPTERS[2].x,z:m.CHAPTERS[2].z};old.safe={...old.position};old.nodeSeasons['ch2-node0']=1;old.age=34;old.batteryItems=5;
 const loaded=m.GameCore.load(old);assert.equal(loaded.isChapterSolved(),true);assert.equal(loaded.guidance().stage,'letter');assert.equal(loaded.interact().type,'chapter-complete');assert.equal(loaded.state.age,34);assert.equal(loaded.state.batteryItems,6);
 const partial=new m.GameCore().toJSON();delete partial.mechanicVersion;partial.chapter=5;partial.position=m.ruinEntryPoint(5);partial.safe={...partial.position};partial.sequence['ch5-node0']=2;partial.nodeSeasons['ch5-node0']=2;
 const memory=m.GameCore.load(partial);assert.equal(memory.isChapterSolved(),false);assert.equal(cast(memory,'ch5-node0',2).sameSeason,true);assert.equal(memory.state.sequence['ch5-node0'],3);assert.equal(memory.isObstacleOpen('ch5-node0'),true);
});
test('node credit and optional reward happen only once; mechanic progress persists and rebirth resets it',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=3;const cells=g.state.batteryItems;cast(g,'ch3-node2',2);assert.ok(g.state.solved.includes('ch3-node2'));assert.equal(g.state.batteryItems,cells+1);cast(g,'ch3-node2',1);cast(g,'ch3-node2',2);assert.equal(g.state.batteryItems,cells+1);
 cast(g,'ch3-node0',2);cast(g,'ch3-node1',3);const restored=m.GameCore.load(g.save());assert.equal(restored.getChapterMechanic(3).step,2);
 restored.state.age=59;restored.state.cycleStep=3;cast(restored,'ch3-node0',0);assert.equal(restored.state.age,15);assert.equal(restored.getChapterMechanic(3).step,0);
});
