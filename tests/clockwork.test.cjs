const test=require('node:test');
const assert=require('node:assert/strict');
test('the wheel only accelerates after the basin, and the archive rings move on each season',async()=>{
 const T=await import('three');
 const {courts}=await import('../src/courts.js');
 const {RUIN_ROOMS,GameCore}=await import('../src/core.js');
 const parent=new T.Group(),game=new GameCore(),s=game.state;
 const step=courts(parent,RUIN_ROOMS,new T.MeshStandardMaterial(),new T.DirectionalLight(),new T.HemisphereLight(),{fog:new T.FogExp2()});
 function tick(){for(let i=0;i<24;i++)step(.05,s)}
 s.chapter=2;s.position=RUIN_ROOMS[1];
 const wheel=parent.children[1].children.find(x=>x.isMesh&&x.position.y===4.39);
 const foam=parent.children[1].children.find(x=>x.isGroup);
 assert.ok(wheel&&foam);tick();assert.equal(foam.visible,false);
 game.advanceSeason();game.applySeason('ch2-node1');tick();assert.equal(Math.abs(wheel.rotation.z),0);
 for(let i=0;i<3;i++)game.advanceSeason();
 game.applySeason('ch2-node0');tick();const primed=Math.abs(wheel.rotation.z);
 assert.ok(primed>0&&foam.visible);
 game.advanceSeason();game.applySeason('ch2-node1');tick();
 assert.ok(Math.abs(wheel.rotation.z)>primed*3);
 s.chapter=5;s.position=RUIN_ROOMS[4];
 const ring=parent.children[4].children.find(x=>x.isGroup);
 for(let i=0;i<3;i++)game.advanceSeason();
 tick();
 for(let i=0;i<4;i++){
  const last=ring.rotation.x;
  game.applySeason('ch5-node0');tick();assert.ok(ring.rotation.x<last);
  game.advanceSeason();
 }
 assert.ok(ring.rotation.x<.01);
});
