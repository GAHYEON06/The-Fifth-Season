const test=require('node:test');
const assert=require('node:assert/strict');
test('the reply grows the grove outward, then clears on replay',async()=>{
 const T=await import('three');
 const {renewal}=await import('../src/renewal.js');
 const {FINAL_TREE}=await import('../src/core.js');
 const group=new T.Group();
 const crowns=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),2);
 const fullness=new T.InstancedBufferAttribute(new Float32Array([.1,.1]),1);
 crowns.geometry.setAttribute('leafFullness',fullness);
 for(let i=0;i<2;i++)crowns.setColorAt(i,new T.Color(0xffffff));
 const grove=renewal(group,()=>0,[{mesh:crowns,leaves:true,positions:[5,19].map(x=>({x:x+FINAL_TREE.x,z:FINAL_TREE.z}))}]);
 const s={chapter:6,heartwoodGrown:true};
 const step=n=>{while(n--)grove.update(.05,s)};
 step(140);
 const flowers=group.children[0],trees=group.getObjectByName('Hazel');
 assert.equal(group.children.length,7);
 assert.ok(flowers.visible&&!trees.visible);
 assert.ok(flowers.count>60&&trees.count>0);
 grove.answer();step(52);
 const opening=trees.geometry.attributes.opening;
 assert.ok(opening.array.some(t=>t>0&&t<1.4));
 assert.ok(fullness.getX(0)>.9&&fullness.getX(1)<.2);
 step(125);
 assert.ok(fullness.getX(1)>.9&&trees.visible);
 assert.ok(opening.array.every(t=>t>1.31));
 for(const mesh of group.children){
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
 }
 s.chapter=0;step(1);assert.ok(!flowers.visible&&!trees.visible);
 s.chapter=6;step(1);assert.ok(!trees.visible);
});
