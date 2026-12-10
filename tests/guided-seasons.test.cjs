const {solveChapter}=require('./mechanic-helper.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const path=require('node:path');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
const at=(g,p)=>{g.state.position={x:p.x,z:p.z};g.state.safe={...g.state.position};};
test('all five courtyards guide a real entrance, its open doorway, then the actual letter',async()=>{
 const m=await api;
 for(let chapter=1;chapter<=5;chapter++){
  const g=new m.GameCore();g.state.chapter=chapter;const room=m.RUIN_ROOMS[chapter-1];at(g,m.ruinLocalPoint(room,-2.6,-7));
  let guide=g.guidance();assert.equal(guide.stage,'door');const n=m.NODES.find(n=>n.x===guide.target.x&&n.z===guide.target.z);assert.ok(n&&!n.optional);
  solveChapter(m,g,chapter);at(g,m.ruinLocalPoint(room,-2.6,-7));
  guide=g.guidance();assert.equal(guide.stage,'entry');assert.equal(guide.requiredKey,null);
  at(g,m.CHAPTERS[chapter]);guide=g.guidance();assert.equal(guide.stage,'letter');assert.match(guide.action,/press E/);
  assert.equal(g.interact().type,'chapter-complete');assert.equal(g.state.chapter,chapter+1);assert.equal(g.guidance().stage,'courtyard-exit');
 }
});
test('crypt guidance advances through four real mechanisms, the valve, then stairs',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=2;g.state.cryptOpen=true;g.state.inCrypt=true;at(g,m.ruinLocalPoint(m.CRYPT.room,0,3));
 for(const n of m.CRYPT_SEALS){const guide=g.guidance();assert.equal(guide.stage,'crypt-mechanism');assert.equal(guide.requiredSeason,n.requiredSeason);assert.equal(guide.target.y,n.y);g.chooseSeason(n.requiredSeason);g.applySeason(n.id);}
 assert.equal(g.guidance().stage,'crypt-release');at(g,m.ruinLocalPoint(m.CRYPT.room,-.5,3));assert.equal(g.interact().waterRestored,true);
 assert.equal(g.guidance().stage,'crypt-exit');at(g,m.ruinLocalPoint(m.CRYPT.room,3.4,1.5));assert.ok(g.guidance().target.y>=0);
});
test('heartwood requires a real spring change at the exact final tree location before E',async()=>{
 const m=await api,g=new m.GameCore();assert.equal(m.FINAL_TREE.id,'heartwood');assert.equal(m.FINAL_TREE.x,41);assert.equal(m.FINAL_TREE.z,57);
 g.state.chapter=6;at(g,{x:41,z:60});assert.equal(g.guidance().stage,'heartwood-grow');assert.equal(g.guidance().requiredKey,1);
 assert.equal(g.interact().type,'hint');g.chooseSeason(1);assert.equal(g.applySeason('heartwood').grew,false);assert.equal(g.isChapterSolved(),false);
 g.chooseSeason(0);const grown=g.applySeason('heartwood');assert.equal(grown.grew,true);assert.equal(g.state.heartwoodGrown,true);assert.equal(g.guidance().stage,'heartwood-return');
 const loaded=m.GameCore.load(g.save());assert.equal(loaded.state.heartwoodGrown,true);assert.equal(loaded.guidance().requiredKey,null);assert.equal(loaded.interact().type,'ending');
 g.chooseSeason(3);const winter=g.applySeason('heartwood');assert.equal(winter.season,3);assert.equal(winter.grew,false);assert.equal(g.state.heartwoodGrown,true);assert.equal(g.isChapterSolved(),true);
 const early=new m.GameCore();at(early,m.FINAL_TREE);early.chooseSeason(0);assert.equal(early.applySeason('heartwood').reason,'not-at-sanctuary');
});
test('local canal seasons are bounded, independent, durable and part of actual season ageing',async()=>{
 const m=await api,g=new m.GameCore();at(g,{x:42,z:42});const a={x:42,z:43},b={x:47,z:43};
 for(const season of [1,2,3,0]){g.chooseSeason(season);assert.equal(g.applySeason('ancient-canal',a).canal,true);}
 assert.equal(g.state.age,16);assert.equal(g.state.canalSeasons.length,1);g.chooseSeason(3);g.applySeason('ancient-canal',b);
 assert.equal(g.state.canalSeasons.length,2);assert.equal(g.state.canalSeasons[0].season,0);assert.equal(g.state.canalSeasons[1].season,3);assert.equal(g.state.canalSeasons[1].radius,m.LIGHT_RADIUS);
 assert.deepEqual(m.GameCore.load(g.save()).state.canalSeasons,g.state.canalSeasons);assert.equal(g.applySeason('ancient-canal',{x:100,z:100}).reason,'invalid-canal');
});
test('guidance can be disabled and old completed saves keep the ending while new lives regrow',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=6;g.state.assist=false;at(g,m.FINAL_TREE);assert.equal(g.guidance().requiredKey,null);
 const old=g.toJSON();delete old.heartwoodGrown;delete old.heartwoodSeason;old.completed=true;const legacy=m.GameCore.load(old);assert.equal(legacy.state.heartwoodGrown,true);assert.equal(legacy.state.phase,'ending');
 g.state.heartwoodGrown=true;g.state.age=59;g.state.cycleStep=3;g.chooseSeason(3);g.applySeason('flora',{...g.state.position});g.state.cycleStep=3;g.chooseSeason(0);g.applySeason('flora',{...g.state.position});assert.equal(g.state.age,15);assert.equal(g.state.heartwoodGrown,false);
});

test('guided rear exits lead to each next entrance and the sanctuary on walkable ground',async()=>{
 const m=await api;
 for(let chapter=2;chapter<=6;chapter++){
  const g=new m.GameCore(),s=g.state;
  s.chapter=chapter;s.assist=true;at(g,m.ruinLocalPoint(m.RUIN_ROOMS[chapter-2],0,0));
  let arrived=false;
  for(let step=0;step<500;step++){
   const h=g.guidance();
   if((h.stage==='door'||h.stage==='heartwood-grow')&&h.distance<3.7){arrived=true;break;}
   assert.ok(h.distance>.01,'guide should advance beyond the doorway');
   const p=s.position,f=Math.min(1,.25/h.distance);
   const result=g.tryMove(p.x+(h.target.x-p.x)*f,p.z+(h.target.z-p.z)*f);
   assert.notEqual(result.type,'blocked',`chapter ${chapter}: ${h.stage} hit ${result.reason}`);
  }
  assert.ok(arrived,`guided leg to chapter ${chapter+1}`);
 }
});

test('a portal seen edge-on from behind the middle pier guides a walk before the beam',async()=>{
 const m=await api,room=m.RUIN_ROOMS[1],g=new m.GameCore();
 g.state.chapter=2;at(g,m.ruinLocalPoint(room,-2.6,-4.6));
 g.chooseSeason(1);g.applySeason('ch2-node0');
 let guide=g.guidance();
 assert.equal(guide.stage,'approach');
 for(let i=0;i<60&&guide.stage==='approach';i++){
  const p=g.state.position,f=Math.min(1,.15/guide.distance);
  assert.equal(g.tryMove(p.x+(guide.target.x-p.x)*f,p.z+(guide.target.z-p.z)*f).type,'moved');
  guide=g.guidance();
 }
 assert.equal(guide.stage,'mechanism');assert.equal(guide.requiredSeason,0);
 const p=g.state.position;
 for(let i=1;i<=30;i++)assert.equal(m.ruinWallAt({x:p.x+(guide.target.x-p.x)*i/30,z:p.z+(guide.target.z-p.z)*i/30}),undefined);
});

test('frozen cistern guide walks across the ice then stays inside until the Summer sightline opens',async()=>{
 const m=await api,g=new m.GameCore(),s=g.state,r=m.RUIN_ROOMS[3];
 s.chapter=4;at(g,m.ruinLocalPoint(r,r.portals[0].x,r.frontZ-2));
 let guide=g.guidance();
 assert.equal(guide.stage,'door');assert.equal(guide.requiredSeason,3);
 g.chooseSeason(guide.requiredSeason);g.applySeason('ch4-node0');
 let crossed=false,sawApproach=false,finished=false;
 for(let step=0;step<140;step++){
  guide=g.guidance();const p=s.position;
  if(s.chapterMechanics.frostCrossed){
   crossed=true;
   const localZ=(p.x-r.x)*r.dx+(p.z-r.z)*r.dz;
   assert.ok(localZ>r.frontZ+.9,'guide took player back to the threshold');
   assert.ok(['approach','mechanism'].includes(guide.stage),'guide switched back to the entrance');
   if(guide.stage==='mechanism'){
    assert.equal(guide.requiredSeason,1);
    const sluice=m.NODES.find(n=>n.id==='ch4-node1');
    assert.ok(Math.hypot(guide.target.x-sluice.x,guide.target.z-sluice.z)<.01);
    assert.ok(localZ>=r.frontZ+1.45,'cast should originate on the inside');
    for(let t=1;t<=24;t++){
     const sample={x:p.x+(sluice.x-p.x)*t/24,z:p.z+(sluice.z-p.z)*t/24};
     assert.equal(m.ruinWallAt(sample,w=>g.isRuinWallBlocking(w)),undefined);
     const obstacle=m.obstacleAt(sample);
     assert.ok(!obstacle||obstacle.id===sluice.id||g.isObstacleOpen(obstacle.id));
    }
    g.chooseSeason(guide.requiredSeason);assert.equal(g.applySeason(sluice.id).mechanicAdvanced,true);
    finished=g.isChapterSolved();break;
   }
   sawApproach=true;
  }else assert.equal(guide.stage,'cross-ice');
  const f=Math.min(1,.15/guide.distance);
  assert.equal(g.tryMove(p.x+(guide.target.x-p.x)*f,p.z+(guide.target.z-p.z)*f).type,'moved');
 }
 assert.ok(crossed&&sawApproach&&finished,'should cross, reposition and complete while inside');
 assert.equal(g.guidance().stage,'letter');
});
