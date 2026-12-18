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
