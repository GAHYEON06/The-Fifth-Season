const test=require('node:test');
const assert=require('node:assert/strict');

async function fixture(){
 const T=await import('three'),{groveVisibility}=await import('../src/grove-visibility.js');
 const woods=new T.Group(),sun=new T.DirectionalLight(),camera=new T.PerspectiveCamera(64,1,.1,80);
 const part={},batches=[];
 for(const z of [-6,6]){
  const g=new T.BoxGeometry();
  g.setAttribute('leafFullness',new T.InstancedBufferAttribute(new Float32Array([.3,.6]),1));
  const mesh=new T.InstancedMesh(g,new T.MeshBasicMaterial(),2);
  for(let i=0;i<2;i++){
   mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(i,0,z));
   mesh.setColorAt(i,new T.Color(i,1,0));
  }
  mesh.computeBoundingSphere();mesh.castShadow=true;
  woods.add(mesh);batches.push({mesh,part});
 }
 sun.position.set(0,9,0);
 Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12});sun.shadow.camera.updateProjectionMatrix();
 const run=groveVisibility(woods,batches,sun);
 return {run,woods,camera,batches,T};
}
test('Group instances by view without reordering the lantern targets or rewriting idle buffers',async()=>{
 const {run,woods,camera,batches,T}=await fixture();
 assert.equal(woods.children.length,1);
 const mesh=woods.children[0],m=new T.Matrix4();
 run(camera,false);
 assert.equal(mesh.count,2);mesh.getMatrixAt(0,m);assert.equal(m.elements[14],-6);
 const version=mesh.instanceMatrix.version;run(camera,false);
 assert.equal(version,mesh.instanceMatrix.version);
 camera.rotation.y=Math.PI;run(camera,false);
 mesh.getMatrixAt(0,m);assert.equal(m.elements[14],6);
 batches[0].mesh.getMatrixAt(0,m);assert.equal(m.elements[14],-6);
 const source=batches[1].mesh;
 source.setColorAt(0,new T.Color(.25,.5,.75));source.instanceColor.needsUpdate=true;
 const leaf=source.geometry.attributes.leafFullness;
 leaf.setX(0,.125);leaf.needsUpdate=true;
 run(camera,false);
 assert.equal(mesh.geometry.attributes.leafFullness.getX(0),.125);
 assert.equal(mesh.instanceColor.getX(0),.25);
});
test('A hidden tree casts into the sun frustum, then drops from the cached-shadow frame',async()=>{
 const {run,woods,camera,batches}=await fixture();
 camera.rotation.y=Math.PI/2;
 run(camera,false);assert.equal(woods.children[0].count,0);

 const first=batches[0].mesh;
 // A larger sun frustum covers the two sites, including the one behind the eye.
 camera.rotation.y=0;
 run(camera,false);assert.equal(woods.children[0].count,2);
 run(camera,true);assert.equal(woods.children[0].count,4);
 run(camera,false);assert.equal(woods.children[0].count,2);
 first.visible=false;run(camera,false);assert.equal(woods.children[0].count,0);
});

test('Starting on a pristine forest reuses the season texture, while restarting after winter clears it',async()=>{
 const T=await import('three'),{createSeasonSurfaceField}=await import('../src/season-surface.js');
 const field=createSeasonSurfaceField();
 const material=new T.MeshStandardMaterial(),tree=new T.Mesh(new T.BoxGeometry(),material);
 field.attach(tree);
 const shader={uniforms:{},vertexShader:'',fragmentShader:''};
 material.onBeforeCompile(shader);
 const texture=shader.uniforms.seasonVolume.value;
 const initial=texture.version;
 field.update(0,[]);field.update(0,[]);
 assert.equal(texture.version,initial);
 const patch={x:15,y:1,z:28,season:3,radius:4};
 field.update(0,[patch]);
 assert.ok(field.probe(patch)[3]>0);
 const winter=texture.version;
 field.update(0,[]);
 assert.ok(texture.version>winter);
 assert.deepEqual(field.probe(patch),[0,0,0,0]);
 field.dispose();
});
