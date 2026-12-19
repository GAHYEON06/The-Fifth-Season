const test=require('node:test');
const assert=require('node:assert/strict');

test('the first crossing checks the walkable line and keeps the oldest overlapping winter stroke',async()=>{
 const {GameCore,riverX,FREEZE_SECONDS}=await import('../src/core.js');
 const g=new GameCore(),s=g.state,z=28,x=riverX(z)-6.2;
 Object.assign(s,{position:{x,z},safe:{x,z},tutorialStep:2,season:3,lanternOn:true});
 const {target}=g.guidance();
 assert.equal(g.guidance().iceStrength,-1);
 s.ice.push({...target,season:3,radius:.8,age:FREEZE_SECONDS});
 assert.equal(g.isFrozenAt(target),true);
 assert.equal(g.guidance().iceStrength,-1);
 assert.match(g.guidance().action,/gap/);
 s.ice.push({...target,season:3,radius:4.45,age:FREEZE_SECONDS*.5});
 assert.equal(g.guidance().iceStrength,.5);
 assert.equal(g.guidance().waitingForIce,true);
 s.ice.push({...target,season:3,radius:4.45,age:.05});
 assert.equal(g.guidance().iceStrength,.5);
 g.tick(FREEZE_SECONDS*.5);
 assert.equal(g.guidance().iceStrength,1);
 assert.equal(g.guidance().waitingForIce,false);
 assert.equal(g.tryMove(target.x,target.z).type,'moved');
 s.ice.push({...target,season:0,radius:4.45,age:0});
 assert.equal(g.iceStrengthAt(target),-1);
});

test('freeze, thaw, repaint and restart remove stale river pixels',async()=>{
 const {riverX,FREEZE_SECONDS}=await import('../src/core.js');
 const {createStreamSeasons}=await import('../src/stream-surface.js');
 const f=createStreamSeasons(),marks=[],x=riverX(28);
 const {data,width,height}=f.texture.image;
 const pixel=4*(Math.floor(93*height/216)*width+width/2)+2;
 const add=(season,age)=>{marks.push({season,x,z:28,radius:4.45,age});f.update(.016,marks);};
 f.update(0,marks);
 add(3,FREEZE_SECONDS-.001);
 assert.ok(data[pixel]>0&&data[pixel]<255);
 marks[0].age=FREEZE_SECONDS;
 f.update(.016,marks);
 assert.equal(data[pixel],255);
 add(0,0);add(3,.2);
 assert.ok(data[pixel]<255);
 add(0,0);
 f.update(0,[]);
 assert.equal(data.some(Boolean),false);
 f.dispose();
});

test('static detail cells preserve shared normals, all triangle indices and bounds over seams',async()=>{
 const {detailCells}=await import('../src/detail-cells.js'),T=await import('three');
 const g=new T.PlaneGeometry(65,45,10,9).rotateX(-Math.PI/2);
 const parent=detailCells(g,new T.MeshStandardMaterial(),'test',15,true);
 const v=new T.Vector3(),faces=[];
 assert.ok(parent.children.length>1);
 function triangles(a){const f=[];for(let i=0;i<a.length;i+=3)f.push(a.slice(i,i+3).join(','));return f;}
 for(const m of parent.children){
  assert.equal(m.geometry.attributes.normal,g.attributes.normal);
  for(const i of m.geometry.index.array){
   v.fromBufferAttribute(g.attributes.position,i);
   assert.ok(m.geometry.boundingSphere.containsPoint(v));
  }
  faces.push(...triangles(m.geometry.index.array));
 }
 assert.deepEqual(faces.sort(),triangles(g.index.array).sort());
});
