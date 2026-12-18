const test=require('node:test'),assert=require('node:assert/strict');
const core=import('../src/core.js'),placement=import('../src/placement.js');

test('each portal has a clear approach to its letter and rear arch',async()=>{
 const {RUIN_ROOMS,ruinLocalPoint,ruinWallAt}=await core;
 for(const r of RUIN_ROOMS){
  for(const portal of r.portals)for(let i=0;i<=32;i++){
   const t=i/32;
   for(const side of [-.45,0,.45]){
    const p=ruinLocalPoint(r,portal.x*(1-t)+side,(r.frontZ+.8)*(1-t));
    assert.ok(!ruinWallAt(p,w=>w.interior),'approach '+r.chapter);
    // Check the entire 90 cm walking aisle along the actual bent exit route.
    const bends=[1.62,-1.38,0,2.25,0],z=r.backZ*t;
    const bend=bends[r.chapter-1]*Math.max(0,Math.min(1,(z-(r.chapter===4?2:0))/(r.chapter===4?1.2:2),(r.backZ-z)/(r.chapter===4?1.85:2.7)));
    assert.ok(!ruinWallAt(ruinLocalPoint(r,side+bend,z),w=>w.interior),'exit '+r.chapter+' at '+z);
   }
  }
 }
});
test('optional mechanisms and stairs never share a footprint with a partition',async()=>{
 const {RUIN_WALLS,OBSTACLES,CRYPT}=await core;
 for(const wall of RUIN_WALLS.filter(w=>w.interior)){
  for(const n of OBSTACLES.filter(n=>n.chapter===wall.chapter)){
   const x=(n.x-wall.x)*wall.dz-(n.z-wall.z)*wall.dx,z=(n.x-wall.x)*wall.dx+(n.z-wall.z)*wall.dz;
   assert.ok(Math.abs(x)>n.halfWidth+wall.halfWidth+.18||Math.abs(z)>n.halfDepth+wall.halfDepth+.18,wall.id+' intersects '+n.id);
  }
  if(wall.chapter===1)assert.ok((wall.x-CRYPT.room.x)*wall.dz-(wall.z-CRYPT.room.z)*wall.dx+wall.halfWidth<CRYPT.stairMinX);
 }
});
test('off-centre boughs and supply boxes stay clear of rotated gates and the final glade',async()=>{
 const {RUIN_ROOMS,ruinLocalPoint,FINAL_TREE,START}=await core;
 const {occupiesSanctuary,blocksGateway,nearFirstWalk}=await placement;
 for(const r of RUIN_ROOMS){
  for(const {x} of r.portals){
   const p=ruinLocalPoint(r,x,r.frontZ-2.7);
   assert.equal(occupiesSanctuary(p.x,p.z,1,1,1,2),true);
   assert.equal(occupiesSanctuary(p.x,p.z,1,1,9,10),false);
   const gate=ruinLocalPoint(r,x,r.frontZ+1);assert.ok(blocksGateway(gate.x,gate.z));
  }
  const exit=ruinLocalPoint(r,0,r.backZ);assert.ok(blocksGateway(exit.x,exit.z));
 }
 assert.ok(occupiesSanctuary(FINAL_TREE.x+6,FINAL_TREE.z,.5,.5,0,2));
 assert.equal(occupiesSanctuary(-10,17,.5,.5,0,2),false);
 assert.ok(nearFirstWalk(START.x,START.z,.4));
 assert.equal(nearFirstWalk(10,10,1),false);
});
