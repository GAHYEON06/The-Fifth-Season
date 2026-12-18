const test=require('node:test');
const assert=require('node:assert/strict');

test('each restored court has a distinct crown and keeps the doorways clear',async()=>{
 const T=await import('three');
 const {courts}=await import('../src/courts.js');
 const {RUIN_ROOMS}=await import('../src/core.js');
 const parent=new T.Group(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();
 const scene={fog:new T.FogExp2(0xffffff,.01)};
 const step=courts(parent,RUIN_ROOMS,new T.MeshStandardMaterial(),sun,hemi,scene);
 const silhouettes=new Set(),climates=new Set();
 assert.equal(parent.children.length,5);
 RUIN_ROOMS.forEach((r,i)=>{
  const group=parent.children[i];
  step(8,{chapter:r.chapter,position:r});
  assert.equal(group.visible,true);
  climates.add(scene.fog.color.getHex());
  let count=0;
  for(const obj of group.children){
   if(!obj.geometry||obj.name==='Interior masonry'||obj.position.length()>0)continue;
   const a=obj.geometry.attributes.position;
   count+=a.count;
   for(let j=0;j<a.count;j++){
    const x=a.getX(j),y=a.getY(j),z=a.getZ(j);
    if(!Number.isFinite(x+y+z))assert.fail('invalid surface');
    if(y<2.25 && Math.abs(x)<4.1 && z>r.frontZ-1.6 && z<r.backZ+1.6)assert.fail('low obstruction in court '+r.chapter);
   }
  }
  silhouettes.add(count);
 });
 assert.equal(silhouettes.size,5);assert.equal(climates.size,5);
 step(.02,{inCrypt:true,chapter:2,position:RUIN_ROOMS[0]});
 assert.ok(parent.children.every(g=>!g.visible));
});

test('mill pools face upwards and have a closed waterline',async()=>{
 const T=await import('three');
 const {courts}=await import('../src/courts.js');
 const {RUIN_ROOMS}=await import('../src/core.js');
 const parent=new T.Group();
 courts(parent,RUIN_ROOMS,new T.MeshStandardMaterial(),new T.DirectionalLight(),new T.HemisphereLight(),{fog:new T.FogExp2()});
 const pools=parent.children[1].children.filter(o=>o.geometry?.type==='CircleGeometry'&&o.geometry.parameters.segments===36);
 assert.equal(pools.length,2);
 for(const mesh of pools){
  const g=mesh.geometry,p=g.attributes.position;
  const v=i=>new T.Vector3().fromBufferAttribute(p,i);
  assert.ok(v(1).distanceTo(v(p.count-1))<1e-5);
  for(let i=0;i<g.index.count;i+=3){
   const [a,b,c]=[0,1,2].map(k=>v(g.index.getX(i+k)));
   assert.ok(b.sub(a).cross(c.sub(a)).y>0);
  }
 }
});
