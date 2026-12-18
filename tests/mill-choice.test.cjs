const test=require('node:test'),assert=require('node:assert/strict');
const {turnTo}=require('./mechanic-helper.cjs');
async function fixture(){
 const m=await import('../src/core.js'),g=new m.GameCore();
 g.state.chapter=2;
 const at=(x,z)=>m.ruinLocalPoint(m.RUIN_ROOMS[1],x,z);
 g.state.position=at(-2.6,-7);
 g.applySeason('ch2-node0');turnTo(g,1);g.applySeason('ch2-node1');
 return {g,m,at};
}
test('seal blocks a bypass, frost and thaw are local and ordered',async()=>{
 const {g,m,at}=await fixture();
 g.state.position=m.CHAPTERS[2];assert.equal(g.interact().name,'A sealed letter');
 g.state.position=at(1.61,-2.7);assert.notEqual(g.interact().type,'mill');
 g.state.position=at(-1.61,-2.7);g.interact();assert.equal(g.state.mill.ice,false);
 turnTo(g,3);g.interact();g.load(g.save());assert.equal(g.state.mill.ice,true);
 g.state.position=at(1.61,-2.7);g.interact();assert.equal(g.state.mill.route,null);
 turnTo(g,0);g.interact();assert.equal(g.state.mill.route,'water');
 g.state.position=m.CHAPTERS[2];assert.equal(g.interact().type,'chapter-complete');
});
test('darkness reveals the echo sequence, mistakes reset notes and reload preserves them',async()=>{
 const {g,m,at}=await fixture();
 g.state.position=at(0,-4.5);
 function ring(side){const p=at(side,-2.7);assert.equal(g.tryMove(p.x,p.z).type,'moved');g.interact()}
 ring(-1);assert.equal(g.state.mill.notes,0);
 g.toggleLantern();ring(-1);ring(-1);assert.equal(g.state.mill.notes,0);
 ring(-1);g.load(g.save());assert.ok(g.state.underRace);assert.equal(g.state.mill.notes,1);
 ring(1);ring(-1);assert.equal(g.state.mill.route,'echo');
 assert.equal(g.state.mill.ice,false);
 const p=at(0,-.92);assert.equal(g.tryMove(p.x,p.z).type,'moved');
 g.state.position=m.CHAPTERS[2];assert.equal(g.interact().type,'chapter-complete');
});
