const {test}=require('node:test');
const assert=require('node:assert/strict');
test('an offset branch at an arch obstructs the trail, but high limbs, low groundcover, and dry side trees stay',async()=>{
 const {foliageEntersRiver}=await import('../src/shore-foliage.js');
 const {overlapsChapterTrail,chapterTrail}=await import('../src/trail-foliage.js');
 const {RUIN_ROOMS,ruinLocalPoint}=await import('../src/core.js');
 const {BoxGeometry}=await import('three');
 const g=y=>[{geometry:new BoxGeometry(.3,.30,.3).translate(4,y,-2)}];
 for(const room of RUIN_ROOMS){
  const p=ruinLocalPoint(room,0,room.backZ),v={x:p.x-4,z:p.z+2};
  assert.equal(foliageEntersRiver(g(1.65),v,overlapsChapterTrail),true);
  assert.equal(foliageEntersRiver(g(6),v,overlapsChapterTrail),false);
  assert.equal(foliageEntersRiver(g(.1),v,overlapsChapterTrail),false);
 }
 assert.equal(foliageEntersRiver(g(1.65),{x:100,z:130},overlapsChapterTrail),false);
 assert.deepEqual([...new Set(chapterTrail().map(s=>s.chapter))],[1,2,3,4,5,6]);
});
test('the cistern side-bank walking turn protects the outside approach and leaves high branches untouched',async()=>{
 const {overlapsChapterTrail}=await import('../src/trail-foliage.js');
 const {RUIN_ROOMS,ruinLocalPoint}=await import('../src/core.js');
 const r=RUIN_ROOMS[3];
 for(const [x,z] of [[10,-12],[9,-10],[8,-8],[6,-7.4]]){
  const p=ruinLocalPoint(r,x,z);
  assert.equal(overlapsChapterTrail(p.x,p.z,.1,.1,.5,1.7),true);
  assert.equal(overlapsChapterTrail(p.x,p.z,.1,.1,4,5),false);
 }
});
