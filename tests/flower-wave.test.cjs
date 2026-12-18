const test=require('node:test');
const assert=require('node:assert/strict');
test('the final knock sends flowers across the meadow even after a long puzzle',async()=>{
 const T=await import('three');
 const {renewal}=await import('../src/renewal.js');
 const {FINAL_TREE}=await import('../src/core.js');
 const group=new T.Group(),grove=renewal(group,()=>0,[]);
 const state={chapter:6,heartwoodGrown:true};
 function step(n){while(n--)grove.update(.05,state);}
 function visible(){
  const total=[0,0,0],open=[0,0,0],m=new T.Matrix4();
  for(const mesh of group.children.slice(0,4).flatMap(o=>[o,...o.children])){
   // Include dormant seeds in the denominator, even before GPU submission.
   for(let i=0;i<mesh.instanceMatrix.count;i++){
    mesh.getMatrixAt(i,m);
    const d=Math.hypot(m.elements[12]-FINAL_TREE.x,m.elements[14]-FINAL_TREE.z);
    const ring=d<3?0:d<7?1:2;
    total[ring]++;
    if(mesh.geometry.attributes.opening.getX(i)>=1.32)open[ring]++;
   }
  }
  return open.map((n,i)=>n/total[i]);
 }
 step(400);
 assert.ok(visible().every(r=>r<.23));
 grove.answer();step(50);
 const near=visible();
 assert.ok(near[0]>.9&&near[1]<.4&&near[2]<.23);
 step(48);
 const middle=visible();
 assert.ok(middle[1]>.9&&middle[2]<.44);
 step(52);assert.deepEqual(visible(),[1,1,1]);
 state.chapter=0;step(1);state.chapter=6;step(200);
 assert.ok(visible().every(r=>r<.23));
});

test('near-camera flowers use the detailed petal mesh and share replay visibility',async()=>{
 const T=await import('three');
 const {renewal}=await import('../src/renewal.js');
 const group=new T.Group(),grove=renewal(group,()=>0,[]);
 const state={chapter:6,heartwoodGrown:true};
 grove.update(.05,state);grove.answer();
 for(let j=0;j<160;j++)grove.update(.05,state);
 for(const stem of group.children.slice(0,4)){
  const near=stem.children[0];
  assert.ok(near.count>0&&near.count<stem.count);
  assert.ok(near.geometry.index.count>stem.geometry.index.count);
  assert.ok(near.geometry.attributes.opening.array.every(t=>t>1));
  assert.ok(near.instanceMatrix.array.every(Number.isFinite));
 }
 state.chapter=0;grove.update(.05,state);
 assert.ok(group.children.every(o=>!o.visible));
});
