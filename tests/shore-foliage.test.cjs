const {test}=require('node:test');
const assert=require('node:assert/strict');
test('shore clearance follows offset and rotated branches, canopy height and the dry landing',async()=>{
 const {foliageEntersRiver}=await import('../src/shore-foliage.js');
 const {riverX}=await import('../src/core.js');
 const three=await import('three');
 const model=(x,y,z)=>[{geometry:new three.BoxGeometry(.4,.6,.4).translate(x,y,z)}];
 const dry={x:riverX(60)+11,z:60};
 assert.equal(foliageEntersRiver(model(0,1,0),dry),false);
 assert.equal(foliageEntersRiver(model(-8,1,0),dry),true);
 assert.equal(foliageEntersRiver(model(-8,1,0),{...dry,angle:Math.PI}),false);
 assert.equal(foliageEntersRiver(model(-8,6,0),dry),false);
 const landing={x:31.5,z:35};
 assert.equal(foliageEntersRiver(model(0,2.8,-7),landing),true);
 assert.equal(foliageEntersRiver(model(0,7,-7),landing),false);
});

test('bridge remnants and bank reeds stay ashore along the curved crossing',async()=>{
 const {createRiverCrossingScenery}=await import('../src/river-crossing.js');
 const {riverX,RIVER_HALF_WIDTH}=await import('../src/core.js');
 const {Matrix4,Vector3}=await import('three');
 const {group}=createRiverCrossingScenery({riverX});
 group.updateMatrixWorld(true);
 const matrix=new Matrix4(),position=new Vector3();
 let tested=0,closest=Infinity;
 group.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const vertices=mesh.geometry.attributes.position;
  for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
   if(mesh.isInstancedMesh){mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld);}
   else matrix.copy(mesh.matrixWorld);
   for(let j=0;j<vertices.count;j++){
    position.fromBufferAttribute(vertices,j).applyMatrix4(matrix);
    closest=Math.min(closest,Math.abs(position.x-riverX(position.z))-RIVER_HALF_WIDTH);
    tested++;
   }
  }
 });
 assert.ok(tested>0);
 assert.ok(closest>0,`crossing scenery reaches the water by ${-closest} m`);
});
