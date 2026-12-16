const test=require('node:test'),assert=require('node:assert/strict');
const {turnTo}=require('./mechanic-helper.cjs');
const api=import('../src/core.js');
test('five alternate paths let a player enter, claim the letter and resume',async()=>{
 const {GameCore,RUIN_ROOMS,ruinLocalPoint}=await api;
 for(const [chapter,casts] of [[1,[[1,2]]],[2,[[1,3],[0,2]]],[3,[[1,3]]],[4,[[1,0],[1,1]]],[5,[[1,3],[1,0]]]]){
  const r=RUIN_ROOMS[chapter-1],g=new GameCore();g.state.chapter=chapter;
  const at=(x,z)=>ruinLocalPoint(r,x,z);
  g.state.position=at(2.6,-7);g.state.safe={...g.state.position};
  for(const [n,s] of casts){
   assert.equal(g.isChapterSolved(),false);
   turnTo(g,s);g.applySeason('ch'+chapter+'-node'+n);g.load(g.save());
  }
  const walk=(x,z)=>{const p=at(x,z);return g.tryMove(p.x,p.z).type};
  if(chapter===3){assert.equal(walk(2.6,-3.72),'blocked');g.tick(1.2);}
  assert.equal(walk(2.6,-3.72),'moved',String(chapter));
  assert.equal(g.state.otherWays[chapter],2);
  assert.ok(g.isChapterSolved());g.load(g.save());assert.ok(g.isChapterSolved());
  if(chapter===5)assert.equal(walk(1.65,-1.47),'moved');
  assert.equal(walk(0,0),'moved',String(chapter));
  assert.equal(g.interact().type,'chapter-complete');
 }
});
test('roots keep separate seasons in any order and block an early ending',async()=>{
 const {GameCore,FINAL_TREE}=await api,g=new GameCore();
 g.state.chapter=6;g.state.position={x:FINAL_TREE.x,z:FINAL_TREE.z+5};
 g.applySeason('heartwood');
 for(const n of [2,1,3,0]){
  assert.equal(g.interact().type,'hint');
  turnTo(g,(n+1)%4);assert.equal(g.applySeason('season-root-'+n).reason,'sleeping-root');
  turnTo(g,n);assert.equal(g.applySeason('season-root-'+n).root,true);
  g.load(g.save());
 }
 assert.equal(g.state.rootMask,15);assert.equal(g.interact().type,'ending');
 assert.equal(GameCore.load(g.save()).state.rootMask,15);
});
