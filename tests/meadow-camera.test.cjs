const test=require('node:test'),assert=require('node:assert/strict');
test('meadow camera follows opening petals before pulling back, reduced motion stays still',async()=>{
 const {meadowShot}=await import('../src/meadow-camera.js');
 const {PerspectiveCamera,Vector3}=await import('three');
 const camera=new PerspectiveCamera(64,16/9,.08,230),tree={x:41,z:57};
 const look=()=>camera.getWorldDirection(new Vector3());
 for(const quiet of [false,true]){
  let pos,dir;
  for(let i=0;i<570;i++){
   const t=i/60;
   meadowShot(camera,tree,t,quiet,()=>0);
   if(!quiet){
    for(const angle of [-.725,-.135]){
     const d=Math.hypot(camera.position.x-tree.x-3.25*Math.sin(angle),camera.position.z-tree.z-3.25*Math.cos(angle));
     assert.ok(d>.86,'camera needs clearance from the two central root shoots');
    }
   }
   if(pos){
    assert.ok(pos.distanceTo(camera.position)<(quiet?1e-7:.088));
    assert.ok(look().angleTo(dir)<(quiet?1e-6:.04));
   }
   pos=camera.position.clone();dir=look();
   if(!quiet&&t>1.5&&t<4.25){
    assert.ok(pos.y>.8&&pos.y<1);
    const target=pos.clone().addScaledVector(dir,(.32-pos.y)/dir.y);
    assert.ok(Math.abs(Math.hypot(target.x-tree.x,target.z-tree.z)-(1.45+(t-1.14)/.56))<.3);
   }
   if(!quiet&&t>9)assert.ok(pos.y>8);
  }
 }
});
