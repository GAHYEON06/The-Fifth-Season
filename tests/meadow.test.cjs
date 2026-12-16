const {test}=require('node:test');
const assert=require('node:assert/strict');

test('ice spreads from the lamp, merges, thaws locally and reloads without replay',async()=>{
 const {createStreamSeasons}=await import('../src/stream-surface.js');
 const {riverX,ICE_RADIUS}=await import('../src/core.js');
 const field=createStreamSeasons(),marks=[];
 const {data,width,height}=field.texture.image;
 const z=28,x=riverX(z);
 function ice(dx){
  const row=Math.floor((z+65)*height/216);
  const col=Math.floor((dx/12+.5)*width);
  return data[4*(row*width+col)+2];
 }
 const cast=(dx,season)=>marks.push({x:x+dx,z,radius:ICE_RADIUS,season});
 field.update(.01,marks);cast(0,3);field.update(.22,marks);
 assert.ok(ice(0)>0&&ice(0)<255);
 assert.equal(ice(2),0);
 field.update(1.2,marks);assert.equal(ice(2),255);assert.equal(ice(3),0);
 cast(2,3);field.update(.06,marks);assert.equal(ice(1),255);
 field.update(1.2,marks);assert.equal(ice(3),255);
 cast(0,0);field.update(.22,marks);assert.ok(ice(0)<ice(2));
 field.update(1.2,marks);assert.equal(ice(0),0);assert.equal(ice(3),255);
 field.update(.01,marks.slice(0,1));assert.equal(ice(0),255);assert.equal(ice(3),0);
 field.texture.dispose();
});

test('terrain respects protected ground and samples the visible triangle height',async()=>{
 const {rollingGround}=await import('../src/meadow.js');
 const T=await import('three');
 const mesh=new T.Mesh(new T.PlaneGeometry());
 const elevation=rollingGround(mesh,(x,z)=>Math.abs(x)<3,()=>20);
 assert.equal(elevation(0,20),0);
 assert.ok(elevation(20,20)>0);
 assert.ok(elevation(3,20)<=.191);
 assert.ok(Math.abs(elevation(20.5,20.5)-.5*(elevation(20,21)+elevation(21,20)))<1e-6);
});
