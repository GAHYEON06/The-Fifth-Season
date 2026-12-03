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
