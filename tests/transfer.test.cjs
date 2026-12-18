const test=require('node:test');
const assert=require('node:assert/strict');

function recorder(){
 const calls=[];
 return {calls,copyTextureToTexture(src,dst,box,origin){
  assert.equal(src.image.data,dst.image.data);
  assert.deepEqual(origin.toArray(),box.min.toArray());
  calls.push(box.clone());
 }};
}
test('field uploads cover every changed voxel and no idle frames',async()=>{
 const {createSeasonSurfaceField}=await import('../src/season-surface.js');
 const f=createSeasonSurfaceField(), list=[],r=recorder();
 f.update(0,list);
 const point={x:30,z:25,y:1,season:3,radius:3.6};
 list.push(point);
 for(let i=0;i<4;i++)f.update(.1,list);
 f.flush(r);f.flush(r);
 assert.equal(r.calls.length,1);
 const area=r.calls[0];
 assert.ok(area.min.x>0&&area.min.y>=0&&area.min.z>0);
 assert.ok(area.max.x-area.min.x<10&&area.max.z-area.min.z<10);
 for(let i=0;i<20;i++)f.update(.1,list);
 assert.ok(f.probe(point)[3]>.8);
 f.flush(r);
 const n=r.calls.length;
 f.update(.2,list);f.flush(r);assert.equal(r.calls.length,n);
 list.push({...point,season:0});f.update(.2,list);
 f.update(0,[]);f.flush(r);assert.equal(r.calls.length,n);
 assert.deepEqual(f.probe(point),[0,0,0,0]);
 f.dispose();
});

test('ice changes transfer just the affected river stretch and retain the last frame',async()=>{
 const {createStreamSeasons}=await import('../src/stream-surface.js');
 const {riverX}=await import('../src/core.js');
 const f=createStreamSeasons(),r=recorder(),marks=[];
 f.update(0,marks);
 marks.push({x:riverX(28),z:28,age:3,season:3,radius:3});
 for(let i=0;i<15;i++)f.update(.1,marks);
 f.flush(r);f.flush(r);
 assert.equal(r.calls.length,1);
 assert.equal(r.calls[0].min.x,0);
 assert.ok(r.calls[0].min.y>0&&r.calls[0].max.y-r.calls[0].min.y<100);
 assert.ok(f.texture.image.data.some((v,i)=>i%4===2&&v>0));
 f.dispose();
});

test('detail culling keeps large architecture and restores small fittings on approach',async()=>{
 const T=await import('three');
 const {surfaceDetail}=await import('../src/surface-detail.js');
 const group=new T.Group();
 const mount=new T.Mesh(new T.BoxGeometry(.2,.2,.2)),tower=new T.Mesh(new T.BoxGeometry(6,18,6));
 group.add(mount,tower);group.updateMatrixWorld(true);
 const frame=surfaceDetail(group,{x:0,z:0});
 frame({x:60,z:0,y:1.65});
 assert.ok(!mount.layers.isEnabled(0)&&tower.layers.isEnabled(0));
 frame({x:10,z:0,y:1.65});
 assert.ok(mount.layers.isEnabled(0)&&tower.layers.isEnabled(0));
 frame({x:0,z:0,y:-1});
 frame({x:0,z:0,y:1.65});
 assert.ok(mount.layers.isEnabled(0)&&tower.layers.isEnabled(0));
});
