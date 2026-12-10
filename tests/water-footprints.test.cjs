const test=require('node:test'),assert=require('node:assert/strict');
test('actual canal and collection pool triangles exclude wood including displaced trunk bounds',async t=>{
 const {createRuins}=await import('../src/ruins.js'),{createCrypt}=await import('../src/crypt.js');
 const {RUIN_ROOMS,RUIN_WALLS,OBSTACLES,CRYPT}=await import('../src/core.js');
 const {createRuinWaterFootprints,DRINKING_HOLLOW_SITE}=await import('../src/water-footprints.js');
 const {Vector3}=await import('three');
 const {register:registerWaterMesh,overlaps:overlapsRuinWater}=createRuinWaterFootprints();
 const otherScene=createRuinWaterFootprints();
 const ruins=createRuins({registerWaterMesh,rooms:RUIN_ROOMS,walls:RUIN_WALLS,rng:()=>.42});
 const surfaces=ruins.canalTargets.filter(m=>/restored|flowing/i.test(m.name));
 assert.ok(surfaces.length>=5);
 let triangles=0;
 for(const mesh of surfaces){
  mesh.updateWorldMatrix(true,false);
  const {index,attributes}=mesh.geometry,count=index?.count??attributes.position.count;
  for(let i=0;i<count;i+=3){
   const center=new Vector3();
   for(let j=0;j<3;j++)center.add(new Vector3().fromBufferAttribute(attributes.position,index?index.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld));
   center.divideScalar(3);
   assert.ok(overlapsRuinWater(center.x,center.z,.005,.005,center.y-.2,center.y+1),mesh.name);
   assert.ok(!overlapsRuinWater(center.x,center.z,.005,.005,5,8),'high canopy is allowed');
   triangles++;
  }
 }
 for(const n of OBSTACLES.filter(n=>n.kind==='flooded-path'))assert.ok(overlapsRuinWater(n.x,n.z,.01,.01,0,2));
 const basin=DRINKING_HOLLOW_SITE;
 assert.ok(overlapsRuinWater(basin.x+1.22,basin.z,.31,.02,0,2),'dry trunk origin with wet edge');
 assert.ok(!overlapsRuinWater(-120,-120,.4,.4,-2,5));
 const crypt=createCrypt({room:CRYPT.room,registerWaterMesh});let tested=0;
 crypt.group.traverse(m=>{
  if(!m.isMesh||m.position.y!==-3.026)return;
  const p=m.getWorldPosition(new Vector3());
  assert.ok(overlapsRuinWater(p.x,p.z,.01,.01,-3.05,-2.95));assert.ok(!otherScene.overlaps(p.x,p.z,.01,.01,-3.05,-2.95));tested++;
 });
 assert.equal(tested,5);t.diagnostic(`${surfaces.length} wet surfaces / ${triangles} triangles / ${tested} underground water segments`);
});
