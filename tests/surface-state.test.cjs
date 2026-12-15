const {turnTo}=require('./mechanic-helper.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const path=require('node:path');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
test('general surfaces preserve real hit height and mutate one stable stamp list for live animation',async()=>{
 const m=await api,g=new m.GameCore(),list=g.state.surfaceSeasons;
 turnTo(g,3);assert.equal(g.applySeason('surface',{x:8,y:.05,z:28}).surface,true);
 turnTo(g,2);g.applySeason('surface',{x:8,y:3.1,z:28});assert.equal(g.state.surfaceSeasons,list);assert.equal(list.length,2);
 assert.deepEqual(list.map(v=>v.y),[.05,3.1]);turnTo(g,1);g.applySeason('surface',{x:8.1,y:3.2,z:28.1});
 assert.equal(list.length,2);assert.equal(list.at(-1).y,3.2);assert.equal(list.at(-1).season,1);
 assert.equal(g.applySeason('surface',{x:8.1,y:3.2,z:28.1}).reason,'same-season');
 const reloaded=m.GameCore.load(g.save());assert.deepEqual(reloaded.state.surfaceSeasons,list);assert.notEqual(reloaded.state.surfaceSeasons,list);
});
test('surface applications respect actual 3D range, lantern and pause; cycles do not age the traveler',async()=>{
 const m=await api,g=new m.GameCore(),at={x:8,y:1.6,z:28};
 assert.equal(g.applySeason('surface',{x:8,y:40,z:28}).reason,'invalid-surface');assert.equal(g.applySeason('surface',{x:8,z:28}).reason,'invalid-surface');
 g.state.lanternOn=false;assert.equal(g.applySeason('surface',at).reason,'lantern-off');g.state.lanternOn=true;
 g.state.phase='inventory';assert.equal(g.applySeason('surface',at).reason,'paused');g.state.phase='playing';
 for(const season of [1,2,3,0]){turnTo(g,season);assert.equal(g.applySeason('surface',at).type,'season-applied');}
 assert.equal(g.state.age,undefined);assert.equal(g.applySeason('surface',at).reason,'same-season');assert.equal(g.state.age,undefined);
});
test('known puzzle mechanisms also persist their true surface impact without aging',async()=>{
 const m=await api,g=new m.GameCore(),n=m.NODES[0];g.state.position={x:n.x,z:n.z-2};g.state.safe={...g.state.position};
 turnTo(g,n.requiredSeason);g.applySeason(n.id,{x:n.x,y:1.37,z:n.z});assert.equal(g.state.surfaceSeasons.at(-1).y,1.37);
 g.state.chapter=2;g.state.cryptOpen=true;g.state.inCrypt=true;g.state.position=m.ruinLocalPoint(m.CRYPT.room,0,3);
 const seal=m.CRYPT_SEALS[0];turnTo(g,seal.requiredSeason);g.applySeason(seal.id,{x:seal.x,y:seal.y,z:seal.z});
 assert.equal(g.state.surfaceSeasons.at(-1).y,seal.y);assert.ok(g.state.surfaceSeasons.at(-1).y<0);
 assert.equal(m.GameCore.load(g.save()).state.surfaceSeasons.at(-1).y,seal.y);
});
test('surface save validation caps work, rejects malformed 3D stamps and accepts old saves',async()=>{
 const m=await api,g=new m.GameCore(),s=g.toJSON();s.surfaceSeasons=[{x:8,y:NaN,z:28,season:3},{x:8,y:100,z:28,season:3},{x:8,y:1,z:28,season:7}];assert.equal(m.GameCore.load(s).state.surfaceSeasons.length,0);
 s.surfaceSeasons=Array.from({length:2200},(_,i)=>({x:8,y:1,z:28,season:i%4,radius:900}));const loaded=m.GameCore.load(s);assert.equal(loaded.state.surfaceSeasons.length,2000);assert.equal(loaded.state.surfaceSeasons[0].radius,m.LIGHT_RADIUS);
 delete s.surfaceSeasons;assert.deepEqual(m.GameCore.load(s).state.surfaceSeasons,[]);
});
