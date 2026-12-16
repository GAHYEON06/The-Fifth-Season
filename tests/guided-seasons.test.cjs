const {awakenRoots}=require('./mechanic-helper.cjs');
const {turnTo}=require('./mechanic-helper.cjs');
const {solveChapter}=require('./mechanic-helper.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const path=require('node:path');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
const at=(g,p)=>{g.state.position={x:p.x,z:p.z};g.state.safe={...g.state.position};};
test('all five courtyards guide a real entrance, its open doorway, then the actual letter',async()=>{
 const m=await api;
 for(let chapter=1;chapter<=5;chapter++){
  const g=new m.GameCore();g.state.chapter=chapter;const room=m.RUIN_ROOMS[chapter-1];at(g,m.ruinLocalPoint(room,room.portals[g.getMechanicTarget().index].x,-7));
  let guide=g.guidance();assert.equal(guide.stage,'door');const n=m.NODES.find(n=>n.x===guide.target.x&&n.z===guide.target.z);assert.ok(n&&!n.optional);
  solveChapter(m,g,chapter);at(g,m.ruinLocalPoint(room,-2.6,-7));
  guide=g.guidance();assert.equal(guide.stage,'entry');assert.equal(guide.requiredKey,null);
  at(g,m.CHAPTERS[chapter]);guide=g.guidance();assert.equal(guide.stage,'letter');assert.match(guide.action,/press E/);
  assert.equal(g.interact().type,'chapter-complete');assert.equal(g.state.chapter,chapter+1);assert.equal(g.guidance().stage,'courtyard-exit');
 }
});
test('crypt guidance advances through four real mechanisms, the valve, root flower, then stairs',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=2;g.state.cryptOpen=true;g.state.inCrypt=true;at(g,m.ruinLocalPoint(m.CRYPT.room,0,3));
 for(const n of m.CRYPT_SEALS){const guide=g.guidance();assert.equal(guide.stage,'crypt-mechanism');assert.equal(guide.requiredSeason,n.requiredSeason);assert.equal(guide.target.y,n.y);turnTo(g,n.requiredSeason);g.applySeason(n.id);}
 assert.equal(g.guidance().stage,'crypt-release');at(g,m.ruinLocalPoint(m.CRYPT.room,-.5,3));assert.equal(g.interact().waterRestored,true);
 for(let i=0;i<2;i++){
  const guide=g.guidance();assert.equal(guide.stage,'root-dial');
  assert.notEqual(g.tryMove(guide.target.x,guide.target.z).type,'blocked');
 }
 g.state.battery=7;
 assert.equal(g.interact().type,'root-awake');assert.equal(g.state.battery,180);
 const reload=m.GameCore.load(g.save());assert.equal(reload.state.rootAwake,true);
 g.state.battery=40;assert.equal(g.interact().type,'hint');assert.equal(g.state.battery,40);
 assert.equal(g.guidance().stage,'crypt-exit');at(g,m.ruinLocalPoint(m.CRYPT.room,3.4,1.5));assert.ok(g.guidance().target.y>=0);
});
test('heartwood requires a real spring change at the exact final tree location before E',async()=>{
 const m=await api,g=new m.GameCore();assert.equal(m.FINAL_TREE.id,'heartwood');assert.equal(m.FINAL_TREE.x,41);assert.equal(m.FINAL_TREE.z,57);
 g.state.chapter=6;at(g,{x:41,z:60});assert.equal(g.guidance().stage,'heartwood-grow');assert.equal(g.guidance().requiredKey,'R');
 assert.equal(g.interact().type,'hint');turnTo(g,1);assert.equal(g.applySeason('heartwood').grew,false);assert.equal(g.isChapterSolved(),false);
 turnTo(g,0);const grown=g.applySeason('heartwood');assert.equal(grown.grew,true);assert.equal(g.guidance().stage,'season-root');awakenRoots(g);assert.equal(g.state.heartwoodGrown,true);assert.equal(g.guidance().stage,'heartwood-return');
 const loaded=m.GameCore.load(g.save());assert.equal(loaded.state.heartwoodGrown,true);assert.equal(loaded.guidance().requiredKey,null);assert.equal(loaded.interact().type,'ending');
 turnTo(g,3);const winter=g.applySeason('heartwood');assert.equal(winter.reason,'fifth-season');assert.equal(g.state.heartwoodGrown,true);assert.equal(g.isChapterSolved(),true);
 const early=new m.GameCore();at(early,m.FINAL_TREE);turnTo(early,0);assert.equal(early.applySeason('heartwood').reason,'not-at-sanctuary');
});
test('local canal seasons are bounded, independent, durable and free of aging',async()=>{
 const m=await api,g=new m.GameCore();at(g,{x:42,z:42});const a={x:42,z:43},b={x:47,z:43};
 for(const season of [1,2,3,0]){turnTo(g,season);assert.equal(g.applySeason('ancient-canal',a).canal,true);}
 assert.equal(g.state.age,undefined);assert.equal(g.state.canalSeasons.length,1);turnTo(g,3);g.applySeason('ancient-canal',b);
 assert.equal(g.state.canalSeasons.length,2);assert.equal(g.state.canalSeasons[0].season,0);assert.equal(g.state.canalSeasons[1].season,3);assert.equal(g.state.canalSeasons[1].radius,m.LIGHT_RADIUS);
 assert.deepEqual(m.GameCore.load(g.save()).state.canalSeasons,g.state.canalSeasons);assert.equal(g.applySeason('ancient-canal',{x:100,z:100}).reason,'invalid-canal');
});
test('guidance can be disabled and old completed saves keep the ending through seasonal changes',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=6;g.state.assist=false;at(g,m.FINAL_TREE);assert.equal(g.guidance().requiredKey,null);
 const old=g.toJSON();delete old.heartwoodGrown;delete old.heartwoodSeason;old.completed=true;const legacy=m.GameCore.load(old);assert.equal(legacy.state.heartwoodGrown,true);assert.equal(legacy.state.phase,'ending');
 g.state.heartwoodGrown=true;g.state.cycleStep=3;turnTo(g,3);g.applySeason('flora',{...g.state.position});g.state.cycleStep=3;turnTo(g,0);g.applySeason('flora',{...g.state.position});assert.equal(g.state.age,undefined);assert.equal(g.state.heartwoodGrown,true);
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
 turnTo(g,0);g.applySeason('ch2-node0');
 let guide=g.guidance();
 assert.equal(guide.stage,'approach');
 for(let i=0;i<60&&guide.stage==='approach';i++){
  const p=g.state.position,f=Math.min(1,.15/guide.distance);
  assert.equal(g.tryMove(p.x+(guide.target.x-p.x)*f,p.z+(guide.target.z-p.z)*f).type,'moved');
  guide=g.guidance();
 }
 assert.equal(guide.stage,'mechanism');assert.equal(guide.requiredSeason,1);
 const p=g.state.position;
 for(let i=1;i<=30;i++)assert.equal(m.ruinWallAt({x:p.x+(guide.target.x-p.x)*i/30,z:p.z+(guide.target.z-p.z)*i/30}),undefined);
});

test('frozen cistern guide leads straight from the ice to the letter',async()=>{
 const m=await api,g=new m.GameCore(),s=g.state,r=m.RUIN_ROOMS[3];
 s.chapter=4;at(g,m.ruinLocalPoint(r,r.portals[0].x,r.frontZ-2));
 let guide=g.guidance();
 assert.equal(guide.stage,'door');assert.equal(guide.requiredSeason,3);
 turnTo(g,3);g.applySeason('ch4-node0');g.tick(1.2);
 for(let step=0;step<140&&!g.isChapterSolved();step++){
  guide=g.guidance();assert.equal(guide.stage,'cross-ice');const p=s.position,f=Math.min(1,.15/guide.distance);
  assert.equal(g.tryMove(p.x+(guide.target.x-p.x)*f,p.z+(guide.target.z-p.z)*f).type,'moved');
 }
 assert.equal(s.chapterMechanics.frostCrossed,true);assert.equal(g.guidance().stage,'letter');assert.equal(s.season,3);
});

test('waterworks guidance clears the stair wall before turning on both trips',async()=>{
 const m=await api,g=new m.GameCore(),p=(x,z)=>m.ruinLocalPoint(m.CRYPT.room,x,z);
 Object.assign(g.state,{chapter:2,cryptOpen:true,inCrypt:true});
 at(g,p(3.4,-2));
 assert.equal(g.guidance().stage,'crypt-descent');
 function walk(){const {x,z}=g.guidance().target;assert.notEqual(g.tryMove(x,z).type,'blocked');}
 walk();assert.equal(g.guidance().stage,'crypt-mechanism');
 g.state.cryptWaterRestored=true;g.state.rootAwake=true;at(g,p(.6,1.65));
 walk();assert.equal(g.state.inCrypt,true);walk();assert.equal(g.state.inCrypt,false);
});
test('solid bell pillars and suspended bell stop a crossing from both sides',async()=>{
 const m=await api,b=m.BELL_GARDEN,c=Math.cos(.22),s=Math.sin(.22);
 const point=(x,z)=>({x:b.x+c*x-s*z,z:b.z+s*x+c*z});
 for(const x of [-1.46,0,1.46])for(const side of [-1,1]){
  const g=new m.GameCore();g.state.chapter=2;g.state.position=point(x,side*2);
  const end=point(x,-side*2);
  assert.equal(g.tryMove(end.x,end.z).reason,'belfry');
  assert.equal(g.isNearBell(),true);
 }
});
test('the old wooden bell support no longer blocks the gap by the left pier',async()=>{
 const m=await api,b=m.BELL_GARDEN,c=Math.cos(.22),s=Math.sin(.22);
 const point=(x,z)=>({x:b.x+c*x-s*z,z:b.z+s*x+c*z});
 const g=new m.GameCore();g.state.chapter=2;g.state.position=point(-.72,-1.4);
 const end=point(-.72,.08);
 assert.notEqual(g.tryMove(end.x,end.z).type,'blocked');
 assert.equal(g.isNearBell(),true);
});
