const test=require('node:test'),assert=require('node:assert/strict');
const api=import('../src/core.js');
test('mill race has two sloped approaches, a level crown and solid edges',async()=>{
 const m=await api,g=new m.GameCore(),r=m.RUIN_ROOMS[1];
 const at=(x,z)=>m.ruinLocalPoint(r,x,z);
 g.state.chapter=2;
 for(const dir of [-1,1]){
  g.state.position=at(-5.7*dir,-3);
  let y=0;
  for(let i=-56;i<=57;i++){
   const p=at(i*dir/10,-3);
   assert.equal(g.tryMove(p.x,p.z).type,'moved');
   const h=m.getPlayerElevation(g.state,g.state.position);
   assert.ok(Math.abs(h-y)<.1);
   assert.ok(i<=0?h>=y-1e-6:h<=y+1e-6);
   if(Math.abs(i)<25)assert.ok(Math.abs(h-2.47)<.001);
   y=h;
  }
  assert.equal(y,0);
  g.state.position=at(0,-3);
  const q=at(0,-3+dir*2);
  assert.equal(g.tryMove(q.x,q.z).reason,'ruin-wall');
 }
});
test('walk beneath the aqueduct in both directions, save under the span and hit both piers',async()=>{
 const m=await api,r=m.RUIN_ROOMS[1],at=(x,z)=>m.ruinLocalPoint(r,x,z);
 for(const dir of [-1,1]){
  let g=new m.GameCore();g.state.chapter=2;g.state.position=at(0,-2.7-1.75*dir);
  const move=(x,z)=>{const p=at(x,z);return g.tryMove(p.x,p.z)};
  assert.equal(move(0,-2.7).type,'moved');
  g=m.GameCore.load(g.save());
  assert.ok(g.state.underRace);
  assert.equal(m.getPlayerElevation(g.state,g.state.position),0);
  assert.equal(move(2*dir,-2.7).wall,'arch-pier');
  assert.equal(move(0,-2.7+1.75*dir).type,'moved');
  assert.equal(g.state.underRace,false);
 }
});
test('raised books are on level landings and elevations survive a reload',async()=>{
 const m=await api;
 for(const [chapter,top] of [[3,.825],[5,.72]]){
  const stone=m.CHAPTERS[chapter],g=new m.GameCore();Object.assign(g.state,{chapter,position:{x:stone.x,z:stone.z}});
  const saved=m.GameCore.load(g.save());
  assert.ok(saved.isNearChapterStone());
  for(const s of [-.43,.43])assert.ok(Math.abs(m.getPlayerElevation(saved.state,{x:stone.x+s,z:stone.z})-top)<.001);
 }
});

test('millrace spill, surface and spray all receive numeric elapsed seconds', async()=>{
 const {Group}=await import('three');
 const {flumeWater}=await import('../src/flume-water.js');
 const g=new Group(),tick=flumeWater(g,(await api).RUIN_ROOMS[1],{length:5,z:-3.67,y:2.52,width:.45});
 let clocks=0;
 tick(3.25);
 g.traverse(o=>{if(o.material?.uniforms?.clock){assert.equal(o.material.uniforms.clock.value,3.25);clocks++}});
 assert.equal(clocks,2);
});

test('flow and spray clocks hold under ice and resume without a phase jump',async()=>{
 const {Group}=await import('three');
 const {flumeWater}=await import('../src/flume-water.js');
 const g=new Group(),tick=flumeWater(g,(await api).RUIN_ROOMS[1],{length:5,z:-3.67,y:2.52,width:.45});
 let clock;
 g.traverse(o=>{if(o.material?.uniforms?.clock)clock=o.material.uniforms.clock});
 tick(3.25);for(let i=1;i<=35;i++)tick(3.25+i*.05,true,.05);
 const frozen=clock.value;
 for(let i=1;i<=40;i++)tick(5+i*.05,true,.05);
 assert.equal(clock.value,frozen);
 for(let i=1;i<=20;i++)tick(7+i*.05,false,.05);
 assert.ok(clock.value>frozen&&clock.value<=frozen+1);
});
