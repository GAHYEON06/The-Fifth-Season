const {turnTo}=require('./mechanic-helper.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const api=import('../src/core.js');

test('ruin inspections require proximity, follow live conditions, and end when solved',async()=>{
 const {GameCore,NODES}=await api;
 const g=new GameCore(),s=g.state;
 s.chapter=2;s.assist=false;
 assert.equal(g.nearbyObservation(),null);
 const [left,right]=NODES.filter(n=>n.chapter===2);
 const room=(await api).RUIN_ROOMS[1];
 s.position={x:left.x-room.dx*1.5,z:left.z-room.dz*1.5};
 assert.match(g.interact().text,/right-hand root/);
 s.position={x:right.x-room.dx*1.5,z:right.z-room.dz*1.5};
 assert.match(g.interact().text,/summer of growth/);
 assert.equal(g.interact().type,'hint');
 s.inCrypt=true;assert.equal(g.nearbyObservation(),null);s.inCrypt=false;
 turnTo(g,1);g.applySeason(right.id);
 assert.equal(g.isChapterSolved(),false);
 turnTo(g,0);g.applySeason(left.id);
 assert.equal(g.getCompletion(),.5);
 turnTo(g,1);g.applySeason(right.id);
 assert.equal(g.nearbyObservation(),null);
});

test('walking around a frozen cistern wall cannot substitute for crossing its ice',async()=>{
 const {GameCore,RUIN_ROOMS,ruinLocalPoint}=await api;
 const g=new GameCore(),room=RUIN_ROOMS[3];g.state.chapter=4;
 const at=(x,z)=>ruinLocalPoint(room,x,z);
 const walk=(x,z)=>{const p=at(x,z);assert.equal(g.tryMove(p.x,p.z).type,'moved');};
 g.state.position=at(-2.6,-8);turnTo(g,3);g.applySeason('ch4-node0');g.tick(1.2);
 walk(-2.6,-7.8);walk(-8.5,-7.8);walk(-8.5,-2.5);
 assert.equal(g.state.chapterMechanics.frostCrossed,false);
 walk(-8.5,-7.8);walk(-2.6,-7.8);walk(-2.6,-3.6);
 assert.equal(g.state.chapterMechanics.frostCrossed,true);
 walk(-2.6,-7.8);walk(-8.5,-7.8);walk(-8.5,-2.5);
 turnTo(g,1);g.applySeason('ch4-node1');assert.equal(g.isChapterSolved(),true);
});
