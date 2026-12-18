const {awakenRoots}=require('./mechanic-helper.cjs');
const {turnTo}=require('./mechanic-helper.cjs');
const {solveChapter}=require('./mechanic-helper.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
const roomFor=(m,ch)=>m.RUIN_ROOMS.find(r=>r.chapter===ch);
function fixture(m,ch){const g=new m.GameCore();g.state.chapter=ch;g.state.assist=false;g.state.lanternOn=true;g.state.battery=180;return g;}
function at(g,p){g.state.position={...p};g.state.safe={...p};}
function open(m,g,n){at(g,{x:n.x+1.5,z:n.z});for(const s of n.memory?[0,1,2]:[n.requiredSeason]){turnTo(g,s);const e=g.applySeason(n.id,{x:n.x,z:n.z});assert.equal(e.type,'season-applied');}assert.equal(g.isObstacleOpen(n.id),true);}

test('five bounded ruin rooms with two entry obstacles each',async()=>{
 const m=await api;assert.equal(m.RUIN_ROOMS.length,5);assert.ok(m.RUIN_WALLS.length>=30);
 for(let ch=1;ch<=5;ch++){const r=roomFor(m,ch);assert.ok(r);const gates=m.NODES.filter(n=>n.chapter===ch).slice(0,2);assert.equal(gates.length,2);for(const n of gates)assert.equal(m.OBSTACLES.find(o=>o.id===n.id).halfWidth,1.5);}
});
test('front piers, side walls and back walls reject real tryMove sweeps',async()=>{
 const m=await api;
 for(let ch=1;ch<=5;ch++){
  const r=roomFor(m,ch),g=fixture(m,ch);
  const lines=[[[0,-7.5],[0,-3.5]],[[-5.6,-7.5],[-5.6,-3.5]],[[5.6,-7.5],[5.6,-3.5]],[[-8,0],[-4.8,0]],[[8,0],[4.8,0]],[[0,8.5],[0,4.5]]];
  for(const [a,b]of lines){at(g,m.ruinLocalPoint(r,...a));const dest=m.ruinLocalPoint(r,...b);const e=g.tryMove(dest.x,dest.z);assert.equal(e.type,'blocked',`chapter ${ch} wall ${a}->${b}`);}
 }
});
test('closed alternative entrances block both portals',async()=>{
 const m=await api;
 for(let ch=1;ch<=5;ch++){const r=roomFor(m,ch),g=fixture(m,ch);for(const x of [-2.6,2.6]){at(g,m.ruinLocalPoint(r,x,-7.5));const dest=m.ruinLocalPoint(r,x,ch===2?-4.47:-3.5);assert.equal(g.tryMove(dest.x,dest.z).type,'blocked');}}
});
test('completed mechanisms permit the letter and flooded entrances also require solid ice',async()=>{
 const m=await api;
 for(let ch=1;ch<=5;ch++)for(let gate=0;gate<2;gate++){
  const r=roomFor(m,ch),g=fixture(m,ch),nodes=m.NODES.filter(n=>n.chapter===ch);solveChapter(m,g,ch);
  assert.equal(g.isChapterSolved(ch),true);if(ch<5)assert.ok(!g.state.solved.includes(nodes.at(-1).id));
  if(ch===3&&gate===1){
   assert.equal(g.isObstacleOpen(nodes[gate].id),false);
   turnTo(g,3);g.applySeason(nodes[gate].id);g.tick(m.FREEZE_SECONDS);
  }
  const x=gate===0?-2.6:2.6;at(g,m.ruinLocalPoint(r,x,-7.5));const dest=m.ruinLocalPoint(r,x,ch===2?-4.47:-3.5);assert.equal(g.tryMove(dest.x,dest.z).type,'moved');
  at(g,m.CHAPTERS[ch]);assert.equal(g.interact().type,'chapter-complete');assert.equal(g.state.chapter,ch+1);
 }
});
test('opening one entrance does not turn adjacent pier or side wall into a bypass',async()=>{
 const m=await api;const g=fixture(m,1),r=roomFor(m,1);open(m,g,m.NODES.find(n=>n.chapter===1));
 for(const x of [0,-5.6,5.6]){at(g,m.ruinLocalPoint(r,x,-7.5));const dest=m.ruinLocalPoint(r,x,-3.5);assert.equal(g.tryMove(dest.x,dest.z).type,'blocked');}
});
test('optional alcove reward is granted at most once and is not required',async()=>{
 const m=await api,g=fixture(m,1),n=m.NODES.filter(n=>n.chapter===1)[2];const before=g.state.batteryItems;open(m,g,n);assert.equal(g.state.batteryItems,before+1);
 at(g,{x:n.x+1.5,z:n.z});g.applySeason(n.id,{x:n.x,z:n.z});assert.equal(g.state.batteryItems,before+1);assert.equal(g.isChapterSolved(1),false);
});
test('legacy layout relocates outside courtyard while preserving chapter, graves and items',async()=>{
 const m=await api,g=fixture(m,3);g.state.layoutVersion=2;g.state.position={...m.CHAPTERS[3]};g.state.graves=[{x:9,z:25,generation:1}];g.state.batteryItems=4;
 const r=m.GameCore.load(g.save());assert.equal(r.state.layoutVersion,3);assert.equal(r.state.chapter,3);assert.equal(r.state.graves.length,1);assert.equal(r.state.batteryItems,4);assert.deepEqual(r.state.position,m.ruinEntryPoint(3));
});
test('five alternative entries lead to a valid final interaction and serializable completed save',async()=>{
 const m=await api,g=fixture(m,1);for(let ch=1;ch<=5;ch++){solveChapter(m,g,ch);at(g,m.CHAPTERS[ch]);assert.equal(g.interact().type,'chapter-complete');}
 at(g,m.CHAPTERS[6]);turnTo(g,0);assert.equal(g.applySeason('heartwood').grew,true);awakenRoots(g);assert.equal(g.interact().type,'ending');assert.equal(g.state.completed,true);assert.equal(m.GameCore.load(g.save()).state.completed,true);
});


test('rear exit blocks entry until inside letter advances chapter, then opens forward path',async()=>{
 const m=await api;for(let ch=1;ch<=5;ch++){
  const g=fixture(m,ch),r=roomFor(m,ch),door=m.RUIN_WALLS.find(w=>w.chapter===ch&&w.exitDoor);assert.ok(door);assert.equal(g.isRuinWallBlocking(door),true);
  at(g,m.ruinLocalPoint(r,0,9));let dest=m.ruinLocalPoint(r,0,3);assert.equal(g.tryMove(dest.x,dest.z).type,'blocked');
  solveChapter(m,g,ch);at(g,m.CHAPTERS[ch]);assert.equal(g.interact().type,'chapter-complete');assert.equal(g.isRuinWallBlocking(door),false);
  // Approach the open doorway after rounding the interior divider.
  at(g,m.ruinLocalPoint(r,0,5.3));dest=m.ruinLocalPoint(r,0,9);assert.equal(g.tryMove(dest.x,dest.z).type,'moved');
 }
});


test('dry forest grid search connects each opened rear exit to the next courtyard approach',async()=>{
 const m=await api,step=.75;
 for(let ch=1;ch<=5;ch++){
  const g=fixture(m,ch+1),room=roomFor(m,ch),start=m.ruinLocalPoint(room,0,9),goal=m.ruinEntryPoint(ch+1);
  const loX=Math.min(start.x,goal.x)-14,hiX=Math.max(start.x,goal.x)+14,loZ=Math.min(start.z,goal.z)-14,hiZ=Math.max(start.z,goal.z)+14;
  const queue=[start],seen=new Set(['0,0']);let reached=false;
  for(let head=0;head<queue.length&&head<30000;head++){
   const p=queue[head];if(Math.hypot(p.x-goal.x,p.z-goal.z)<step*1.5){reached=true;break;}
   for(const [dx,dz]of [[step,0],[-step,0],[0,step],[0,-step]]){
    const q={x:p.x+dx,z:p.z+dz};if(q.x<loX||q.x>hiX||q.z<loZ||q.z>hiZ)continue;
    const key=Math.round((q.x-start.x)/step)+','+Math.round((q.z-start.z)/step);if(seen.has(key))continue;seen.add(key);
    at(g,p);if(g.tryMove(q.x,q.z).type==='moved')queue.push(q);
   }
  }
  assert.equal(reached,true,`rear exit ${ch} to entry ${ch+1}; controlled .75m grid search, not manual walk`);
 }
});
