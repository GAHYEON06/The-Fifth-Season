const test=require('node:test');
const assert=require('node:assert/strict');
const {turnTo}=require('./mechanic-helper.cjs');
const api=import('../src/core.js');

test('all flooded floors have solid edges only after a complete freeze, even after reload',async()=>{
 const {OBSTACLES,GameCore,FREEZE_SECONDS}=await api;
 for(const n of OBSTACLES.filter(n=>n.kind==='flooded-path')){
  const at=d=>({x:n.x+d*n.dx,z:n.z+d*n.dz});
  let g=new GameCore();
  Object.assign(g.state,{chapter:n.chapter,position:at(-2.65),safe:at(-2.65),lanternOn:true});
  const walk=d=>g.tryMove(at(d).x,at(d).z);
  assert.equal(walk(-.78).type,'blocked',n.id);
  turnTo(g,3);g.applySeason(n.id,n);g.tick(.5);
  g.tick(10,true);
  g=GameCore.load(g.toJSON());
  assert.equal(g.thresholdProgress(n.id),.5/FREEZE_SECONDS,n.id);
  g.applySeason(n.id,n);
  g.tick(FREEZE_SECONDS-.51);
  assert.equal(walk(-.78).freezing,true,n.id);
  assert.equal(walk(0).type,'blocked',n.id);
  g.tick(.011);
  assert.equal(walk(0).type,'moved',n.id);
  const dry={...g.state.safe};
  turnTo(g,0);assert.equal(g.applySeason(n.id,n).recovered,true,n.id);
  assert.deepEqual(g.state.position,dry);
  assert.equal(walk(0).type,'blocked',n.id);
 }
});
test('two cistern floor sections finish freezing independently',async()=>{
 const {GameCore,FREEZE_SECONDS}=await api;
 const g=new GameCore();g.state.chapter=4;turnTo(g,3);
 g.applySeason('ch4-node0');g.tick(.6);
 g.applySeason('ch4-node2');g.tick(.6);
 assert.ok(g.isObstacleOpen('ch4-node0'));
 assert.equal(g.thresholdProgress('ch4-node2'),.6/FREEZE_SECONDS);
});

test('a freezing doorway gives a single wait instruction even with the lantern off',async()=>{
 const {GameCore,FREEZE_SECONDS}=await api;
 const g=new GameCore();Object.assign(g.state,{chapter:4,position:{x:67.54,z:74.61}});
 turnTo(g,3);g.applySeason('ch4-node0');g.state.lanternOn=false;
 const hint=g.guidance({assisted:true});
 assert.equal(hint.waitingForIce,true);
 assert.equal(hint.requiredSeason,null);
 assert.match(hint.action,/^Wait for the ice/);
 g.tick(FREEZE_SECONDS+.02);
 assert.equal(g.guidance({assisted:true}).waitingForIce,false);
});
