const {turnTo}=require('./mechanic-helper.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
const sceneAPI=import(pathToFileURL(path.join(__dirname,'../src/ruins.js')).href);
const three=import('three');
function at(g,p){g.state.position={...p};g.state.safe={...p};g.state.inCrypt=false;}
function releaseWater(m,g){
 g.state.cryptOpen=true;g.state.inCrypt=true;g.state.lanternOn=true;
 const p=m.ruinLocalPoint(m.CRYPT.room,0,3);g.state.position={...p};g.state.safe={...p};
 for(const seal of m.CRYPT_SEALS){turnTo(g,seal.requiredSeason);assert.equal(g.applySeason(seal.id).type,'season-applied');}
 const relic=m.ruinLocalPoint(m.CRYPT.room,-.5,3);g.state.position={...relic};
 assert.equal(g.interact().waterRestored,true);
}

test('side shortcut is closed until the real underground water reward, then traversable in both directions',async()=>{
 const m=await api,g=new m.GameCore();g.state.chapter=2;const s=m.WATER_SHORTCUT;
 const door=m.RUIN_WALLS.find(w=>w.shortcutDoor);assert.equal(door.id,'ruin1-water-shortcut');assert.equal(door.halfDepth,1.2);
 at(g,s.inner);assert.equal(g.tryMove(s.outer.x,s.outer.z).type,'blocked');
 // Chapter changes and solving the main courtyard cannot unlock this side gate.
 g.state.chapter=6;at(g,s.inner);assert.equal(g.tryMove(s.outer.x,s.outer.z).type,'blocked');
 g.state.chapter=2;releaseWater(m,g);at(g,s.inner);assert.equal(g.tryMove(s.outer.x,s.outer.z).type,'moved');
 assert.equal(g.tryMove(s.inner.x,s.inner.z).type,'moved');assert.equal(g.state.chapter,2);
 const restored=m.GameCore.load(g.save());at(restored,s.inner);assert.equal(restored.tryMove(s.outer.x,s.outer.z).type,'moved');assert.equal(restored.state.cryptWaterRestored,true);
});

test('open side passage retains adjacent stone, narrow aperture and every other courtyard wall',async()=>{
 const m=await api,g=new m.GameCore();releaseWater(m,g);const r=m.WATER_SHORTCUT.room;
 for(const z of [1,4.2,0,5]){at(g,m.ruinLocalPoint(r,5.3,z));const end=m.ruinLocalPoint(r,8.1,z);assert.equal(g.tryMove(end.x,end.z).type,'blocked',`wall at local z=${z}`);}
 for(const z of [2,2.6,3.2]){at(g,m.ruinLocalPoint(r,5.3,z));const end=m.ruinLocalPoint(r,8.1,z);assert.equal(g.tryMove(end.x,end.z).type,'moved',`opening at local z=${z}`);}
 const next=m.RUIN_ROOMS[1];at(g,m.ruinLocalPoint(next,5.3,2.6));const beyond=m.ruinLocalPoint(next,8.1,2.6);assert.equal(g.tryMove(beyond.x,beyond.z).type,'blocked');
});

test('actual renderer ray is blocked by closed gate, clear when fully raised, with adjacent wall still opaque',async()=>{
 const m=await api,{createRuins}=await sceneAPI,T=await three;
 let seed=137;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const ruins=createRuins({rooms:m.RUIN_ROOMS,walls:m.RUIN_WALLS,rng});const g=new m.GameCore();g.state.chapter=2;
 const rayAt=z=>{
  const a=m.ruinLocalPoint(m.WATER_SHORTCUT.room,5.3,z),b=m.ruinLocalPoint(m.WATER_SHORTCUT.room,8.1,z);
  const origin=new T.Vector3(a.x,1.6,a.z),direction=new T.Vector3(b.x-a.x,0,b.z-a.z);const far=direction.length();direction.normalize();
  ruins.group.updateMatrixWorld(true);return new T.Raycaster(origin,direction,.02,far).intersectObjects(ruins.occluders,true);
 };
 ruins.update(g,.1);assert.ok(rayAt(2.6).length>0,'closed side gate blocks the lantern ray');
 releaseWater(m,g);for(let i=0;i<120;i++)ruins.update(g,1/30);
 assert.equal(rayAt(2.6).length,0,'raised side gate physically clears the lantern ray');
 assert.ok(rayAt(1).length>0,'stone beside opening still occludes');
 const reload=m.GameCore.load(g.save());const fresh=createRuins({rooms:m.RUIN_ROOMS,walls:m.RUIN_WALLS,rng});fresh.update(reload,0);fresh.group.updateMatrixWorld(true);
 const a=m.WATER_SHORTCUT.inner,b=m.WATER_SHORTCUT.outer,dir=new T.Vector3(b.x-a.x,0,b.z-a.z),far=dir.length();dir.normalize();
 assert.equal(new T.Raycaster(new T.Vector3(a.x,1.6,a.z),dir,.02,far).intersectObjects(fresh.occluders,true).length,0,'save loads already-open geometry');
});
