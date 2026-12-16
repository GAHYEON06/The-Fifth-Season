const test=require('node:test');
const assert=require('node:assert/strict');
test('irregular ice texels and walking checks agree at bends, overlap and thaw', async()=>{
 const {GameCore,riverX,ICE_RADIUS,iceDistance}=await import('../src/core.js');
 const {createStreamSeasons}=await import('../src/stream-surface.js');
 const g=new GameCore(),field=createStreamSeasons(),marks=g.state.ice;
 const {width,height,data}=field.texture.image;
 field.update(.05,marks);
 const cast=(x,z,season)=>marks.push({x,z,season,radius:ICE_RADIUS});
 for(const z of [28,53,79]){
  const x=riverX(z);
  cast(x,z,3);cast(x+2,z+.54,3);cast(x-.7,z-.92,0);
  field.update(1.3,marks);
  const mark=marks.at(-3);
  assert.ok(iceDistance(x+2,z,mark)<=1);
  assert.ok(iceDistance(x+2.61,z,mark)>1);
  let exposed=0,solid=0;
  for(let j=0;j<80;j++){
   const a=j*Math.PI/40;
   if(iceDistance(x+2*Math.cos(a),z+2*Math.sin(a),mark)>1)exposed++;else solid++;
  }
  assert.ok(exposed>5&&solid>5);
  for(let row=0;row<height;row++){
   const y=-65+(row+.5)*216/height;
   if(Math.abs(y-z)>4)continue;
   for(let col=0;col<width;col++){
    const u=riverX(y)-6+(col+.5)*12/width;
    assert.equal(data[4*(row*width+col)+2]===255,g.isFrozenAt(u,y));
   }
  }
 }
 field.texture.dispose();
});
test('falling blades start on real branches, land and clear without replay on load', async()=>{
 const T=await import('three'),{leafFall,reshape}=await import('../src/autumn.js');
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,5,0,.5,5,0],3));
 g.setAttribute('leafAnchor',g.attributes.position.clone());
 const material=new T.MeshBasicMaterial({name:'tree_small_02_leaves'});
 const [{geometry}]=reshape([{geometry:g,material}],3);
 assert.equal(geometry.attributes.position.getY(0),0);
 assert.notEqual(geometry.attributes.position.getX(1),0);
 assert.equal(geometry.attributes.position.getX(1),geometry.attributes.leafAnchor.getX(1));
 const mesh=new T.InstancedMesh(g,material,1);mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(1,5,2));
 const fall=leafFall(new T.Group(),[{mesh,positions:[{x:1,z:2,s:1}]}],()=>0,()=>false);
 const state={surfaceSeasons:[]},stamp={x:1,y:5,z:2,radius:2.6,season:2};
 fall.reset(state.surfaceSeasons);
 state.surfaceSeasons.push({...stamp,x:100});fall.update(.1,state);assert.equal(fall.mesh.count,0);
 state.surfaceSeasons.push(stamp);
 for(let j=0;j<35;j++)fall.update(.05,state);
 assert.equal(fall.mesh.count,1);
 const matrix=new T.Matrix4();fall.mesh.getMatrixAt(0,matrix);assert.ok(matrix.elements[13]>1);
 for(let j=0;j<110;j++)fall.update(.05,state);
 fall.mesh.getMatrixAt(0,matrix);assert.ok(matrix.elements[13]<.05);
 fall.reset(state.surfaceSeasons);fall.update(.1,state);assert.equal(fall.mesh.count,0);
});
