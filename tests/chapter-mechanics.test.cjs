const test=require('node:test'),assert=require('node:assert/strict');
const api=import('../src/core.js');
const {turnTo,solveChapter}=require('./mechanic-helper.cjs');
const cast=(g,id,season)=>{turnTo(g,season);return g.applySeason(id);};

test('only clockwise single steps are accepted and spring wraps normally',async()=>{
 const {GameCore}=await api,g=new GameCore();
 for(const wrong of [0,2,3,-1,NaN])assert.equal(g.chooseSeason(wrong).type,'noop');
 assert.equal(g.state.season,0);
 g.toggleLantern();
 assert.equal(g.chooseSeason(1).season,1);
 assert.equal(g.chooseSeason(0).type,'noop');
 assert.equal(g.advanceSeason().season,2);assert.equal(g.advanceSeason().season,3);
 const reload=GameCore.load(g.save());assert.deepEqual(reload.advanceSeason(),{type:'selected',season:0});
 assert.equal(reload.applySeason('flora',reload.state.position).reason,'lantern-off');
 assert.equal(reload.state.age,undefined);
 reload.setPaused(true);assert.equal(reload.advanceSeason().type,'noop');
});

test('spring, summer, autumn and winter each open the next courtyard on one forward pass',async()=>{
 const m=await api,g=new m.GameCore();
 const required=[];
 for(let ch=1;ch<=4;ch++){
  g.state.chapter=ch;const n=g.getMechanicTarget();required.push(g.getRequiredSeason(n.id));
  assert.equal(g.isChapterSolved(),false);
  solveChapter(m,g,ch);assert.equal(g.isChapterSolved(),true);
  assert.equal(g.getMechanicTarget(),null);assert.equal(g.getCompletion(),1);
  if(ch<=3){g.advanceSeason();g.applySeason(n.id);assert.equal(g.isChapterSolved(),true);}
 }
 assert.deepEqual(required,[0,0,2,3]);
});

test('only the summer root lifts the sluice and only the autumn briar releases the catch',async()=>{
 const m=await api,g=new m.GameCore();
 g.state.chapter=2;cast(g,'ch2-node0',0);assert.equal(g.isChapterSolved(),false);
 cast(g,'ch2-node1',3);assert.equal(g.isChapterSolved(),false);
 cast(g,'ch2-node1',1);assert.equal(g.isChapterSolved(),true);
 g.state.chapter=3;cast(g,'ch3-node1',3);assert.equal(g.isChapterSolved(),false);
 cast(g,'ch3-node0',2);assert.equal(g.isChapterSolved(),false);g.toggleLantern();assert.equal(g.isChapterSolved(),true);g.toggleLantern();
 assert.equal(g.applySeason('ch3-node0').reason,'same-season');
});

test('frozen threshold requires actual travel across winter water and blocks a later thaw',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=4;
 const r=m.RUIN_ROOMS[3],outside=m.ruinLocalPoint(r,-2.6,-7),inside=m.ruinLocalPoint(r,-2.6,-3.5);
 g.state.position=outside;g.state.safe={...outside};
 assert.equal(g.tryMove(inside.x,inside.z).reason,'obstacle');
 cast(g,'ch4-node0',3);g.tick(1.2);assert.equal(g.isChapterSolved(),false);
 assert.equal(g.tryMove(inside.x,inside.z).type,'moved');assert.equal(g.isChapterSolved(),true);
 assert.equal(g.guidance().stage,'letter');cast(g,'ch4-node0',0);
 assert.equal(g.isObstacleOpen('ch4-node0'),false);assert.equal(g.isChapterSolved(),true);
});

test('one archive tree records all four seasons; missed stages wait, surrounding grafts are optional',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=5;
 cast(g,'ch5-node4',3);assert.equal(g.isChapterSolved(),false);
 for(const [season,step] of [[0,1],[2,1],[1,2],[2,3],[3,4]]){
  cast(g,'ch5-node0',season);assert.equal(g.getChapterMechanic().step,step);
  assert.equal(g.applySeason('ch5-node0').reason,'same-season');
 }
 assert.equal(g.isChapterSolved(),true);
 const loaded=m.GameCore.load(g.save());assert.equal(loaded.isChapterSolved(),true);
 assert.equal(loaded.state.sequence['ch5-node0'],4);
});

test('older saves keep opened chambers, partial memories, completed passages and exact graves',async()=>{
 const m=await api;
 for(const [ch,configure] of [[2,s=>{s.nodeSeasons['ch2-node0']=1;s.nodeSeasons['ch2-node1']=0;}],[3,s=>s.chapterMechanics.releaseStep=2],[4,s=>s.chapterMechanics.frostCrossed=true],[5,s=>{s.solved=['ch5-node0'];s.sequence['ch5-node0']=3;}]]){
  const old=new m.GameCore().toJSON();old.mechanicVersion=1;old.chapter=ch;old.age=31;old.graves=[{x:33,z:29,age:60,generation:1}];configure(old);
  const g=m.GameCore.load(old);assert.equal(g.isChapterSolved(),true);assert.deepEqual(g.state.graves,old.graves);assert.equal(g.state.age,undefined);
 }
 const legacy=new m.GameCore().toJSON();delete legacy.mechanicVersion;legacy.chapter=5;legacy.sequence['ch5-node0']=2;
 const g=m.GameCore.load(legacy);assert.equal(g.getChapterMechanic().step,2);cast(g,'ch5-node0',2);assert.equal(g.getChapterMechanic().step,3);
});

test('side-chamber rewards can be collected only once and forward gates stay open across seasons',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=3;const cells=g.state.batteryItems;
 cast(g,'ch3-node2',2);assert.equal(g.state.batteryItems,cells+1);cast(g,'ch3-node2',1);cast(g,'ch3-node2',2);
 assert.equal(g.state.batteryItems,cells+1);cast(g,'ch3-node0',2);assert.equal(g.isChapterSolved(),false);g.toggleLantern();assert.equal(g.isChapterSolved(),true);g.toggleLantern();
 turnTo(g,3);assert.equal(g.advanceSeason().type,'selected');assert.equal(g.state.age,undefined);assert.equal(g.isChapterSolved(3),true);
});

test('a half-full basin and a sleeping briar resume without skipping a stage',async()=>{
 const {GameCore}=await api;
 const game=new GameCore();
 game.state.chapter=2;
 cast(game,'ch2-node1',1);
 assert.equal(game.getCompletion(),0);
 cast(game,'ch2-node0',0);
 const loaded=GameCore.load(game.save());
 assert.equal(loaded.getMechanicTarget().id,'ch2-node1');
 cast(loaded,'ch2-node1',1);
 assert.equal(loaded.isChapterSolved(),true);
 loaded.state.chapter=3;
 cast(loaded,'ch3-node0',2);
 assert.equal(loaded.isObstacleOpen('ch3-node0'),false);
 const saved=GameCore.load(loaded.save());
 assert.equal(saved.guidance().requiredKey,'F');
 saved.toggleLantern();
 assert.equal(saved.isChapterSolved(),true);
 saved.toggleLantern();
 assert.equal(saved.isObstacleOpen('ch3-node0'),true);
});
