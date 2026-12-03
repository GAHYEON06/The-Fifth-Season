const test=require('node:test'),assert=require('node:assert/strict');
test('the optional belfry leaves space for both cloister approaches',async()=>{
 const {BELL_GARDEN,RUIN_ROOMS,ruinLocalPoint}=await import('../src/core.js');
 const room=RUIN_ROOMS[1];
 for(const portal of room.portals){
  for(let z=room.frontZ-5;z<=room.frontZ;z+=.25){
   const point=ruinLocalPoint(room,portal.x,z);
   assert.ok(Math.hypot(point.x-BELL_GARDEN.x,point.z-BELL_GARDEN.z)>3.8);
  }
 }
});
