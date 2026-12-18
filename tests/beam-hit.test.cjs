const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('three');
test('Lantern finds the same closest transformed instance as Three',async()=>{
 const {beamHit}=await import('../src/beam-hit.js');
 const group=new THREE.Group();
 group.position.set(1,0,-1);
 const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),4);
 [0,1,2,3].forEach(i=>batch.setMatrixAt(i,new THREE.Matrix4().makeTranslation(i===3?5:-1,0,-8+i*2)));
 group.add(batch);group.updateMatrixWorld();
 const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,0,-1),0,12);
 const expected=ray.intersectObject(group)[0];
 const hit=beamHit(ray,[group,batch,group]);
 assert.equal(hit.object,batch);
 assert.equal(hit.instanceId,2);
 assert.equal(hit.distance,expected.distance);
 assert.equal(hit.instanceId,expected.instanceId);
 ray.far=4;assert.equal(beamHit(ray,[group]),undefined);
 ray.far=12;group.visible=false;assert.equal(beamHit(ray,[group,batch]),undefined);
});
test('Nested lantern targets are tested once and respect layers',async()=>{
 const {beamHit}=await import('../src/beam-hit.js');
 const parent=new THREE.Group(),child=new THREE.Object3D();
 parent.add(child);let calls=0;
 child.raycast=()=>calls++;
 const ray=new THREE.Raycaster();
 beamHit(ray,[child,parent,child]);assert.equal(calls,1);
 child.layers.set(1);beamHit(ray,[parent]);assert.equal(calls,1);
});
test('large lantern targets keep exact triangle hits, partial ranges and edited vertices',async()=>{
 const {beamHit,prepareBeam}=await import('../src/beam-hit.js');
 for(const indexed of [true,false]){
  const plane=new THREE.PlaneGeometry(18,16,84,64);
  const g=indexed?plane:plane.toNonIndexed();
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  m.position.set(.4,.3,-7);m.scale.set(1.1,.9,1);m.rotation.y=.23;m.updateMatrixWorld();
  prepareBeam([m]);
  for(const start of [0,3279]){
   g.setDrawRange(start,23856);
   for(let i=0;i<65;i++){
    const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(Math.sin(i)*1.45,Math.cos(i*4),-1).normalize(),0,13);
    const expected=ray.intersectObject(m)[0],result=beamHit(ray,[m]);
    assert.equal(result?.faceIndex,expected?.faceIndex);
    assert.equal(result?.distance,expected?.distance);
    assert.deepEqual(g.drawRange,{start,count:23856});
   }
   g.translate(.47,.8,.23);
  }
 }
});
