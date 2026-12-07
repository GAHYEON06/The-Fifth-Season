const test=require('node:test'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const path=require('node:path');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
function atBell(m,g){g.state.inCrypt=false;g.state.position={x:m.BELL_GARDEN.x+1,z:m.BELL_GARDEN.z};g.state.safe={...g.state.position};}
function restore(m,g){
 g.state.chapter=2;g.state.cryptOpen=true;g.state.inCrypt=true;g.state.lanternOn=true;
 g.state.position=m.ruinLocalPoint(m.CRYPT.room,0,3);g.state.safe={...g.state.position};
 for(const seal of m.CRYPT_SEALS){g.chooseSeason(seal.requiredSeason);assert.equal(g.applySeason(seal.id).type,'season-applied');}
 g.state.position=m.ruinLocalPoint(m.CRYPT.room,-.5,3);assert.equal(g.interact().waterRestored,true);atBell(m,g);
}
test('Bell Garden requires the real water reward, a lit spring beam and a close E interaction',async()=>{
 const m=await api,g=new m.GameCore();atBell(m,g);g.chooseSeason(0);
 assert.equal(g.applySeason(m.BELL_GARDEN.id).reason,'dry-roots');assert.equal(g.interact().type,'hint');assert.equal(g.state.bellGardenBloomed,false);
 restore(m,g);const chapter=g.state.chapter,cells=g.state.batteryItems;
 g.state.lanternOn=false;assert.equal(g.applySeason(m.BELL_GARDEN.id).reason,'lantern-off');g.state.lanternOn=true;
 g.chooseSeason(1);assert.equal(g.applySeason(m.BELL_GARDEN.id).solved,false);assert.equal(g.interact().type,'hint');
 g.chooseSeason(0);const bloom=g.applySeason(m.BELL_GARDEN.id);assert.equal(bloom.bellGarden,true);assert.equal(bloom.solved,true);assert.equal(g.state.bellGardenBloomed,true);
 assert.equal(g.applySeason(m.BELL_GARDEN.id).reason,'already-awake');assert.equal(g.canRingBell(),true);
 const event=g.interact();assert.equal(event.type,'bell-rung');assert.equal(event.text,m.BELL_LETTER);assert.equal(g.state.bellGardenRung,true);
 assert.equal(g.state.chapter,chapter);assert.equal(g.state.batteryItems,cells);assert.equal(g.canRingBell(),false);assert.equal(g.interact().type,'memory-choice');
});
test('bell interaction respects position, layer and pause without advancing the main story',async()=>{
 const m=await api,g=new m.GameCore();restore(m,g);g.chooseSeason(0);
 g.state.position={x:m.BELL_GARDEN.x+14,z:m.BELL_GARDEN.z};assert.equal(g.applySeason(m.BELL_GARDEN.id).reason,'too-far');
 atBell(m,g);g.state.inCrypt=true;assert.equal(g.applySeason(m.BELL_GARDEN.id).reason,'too-far');assert.equal(g.isNearBell(),false);
 atBell(m,g);g.state.phase='inventory';assert.equal(g.applySeason(m.BELL_GARDEN.id).reason,'paused');assert.equal(g.interact().reason,'paused');
 g.state.phase='playing';g.applySeason(m.BELL_GARDEN.id);g.state.position.x+=4;assert.equal(g.canRingBell(),false);assert.notEqual(g.interact().type,'bell-rung');
});
test('bloom and unique letter persist through reload and next life; old/new saves are safe',async()=>{
 const m=await api,g=new m.GameCore();restore(m,g);g.chooseSeason(0);g.applySeason(m.BELL_GARDEN.id);
 let reload=m.GameCore.load(g.save());assert.equal(reload.state.bellGardenBloomed,true);assert.equal(reload.state.bellGardenRung,false);assert.equal(reload.canRingBell(),true);reload.interact();
 reload=m.GameCore.load(reload.save());assert.equal(reload.state.bellGardenRung,true);assert.equal(reload.interact().type,'memory-choice');
 reload.chooseSeason(3);reload.applySeason('flora',{...reload.state.position});reload.state.age=59;reload.state.cycleStep=3;reload.chooseSeason(0);assert.equal(reload.applySeason('flora',{...reload.state.position}).type,'rebirth');
 assert.equal(reload.state.bellGardenBloomed,true);assert.equal(reload.state.bellGardenRung,true);assert.equal(reload.state.cryptWaterRestored,true);assert.equal(reload.state.age,15);
 const old=g.toJSON();delete old.bellGardenBloomed;delete old.bellGardenRung;delete old.bellGardenSeason;const legacy=m.GameCore.load(old);
 assert.equal(legacy.state.bellGardenBloomed,false);assert.equal(legacy.state.bellGardenRung,false);assert.equal(legacy.state.bellGardenSeason,2);
 const fresh=new m.GameCore();assert.equal(fresh.state.bellGardenRung,false);assert.equal(fresh.state.bellGardenBloomed,false);
 const inconsistent={...fresh.toJSON(),bellGardenRung:true,bellGardenBloomed:true};assert.equal(m.GameCore.load(inconsistent).state.bellGardenRung,false);
});

test('actual garden ray targets awaken lifted geometry and ringing continues without a modal pause',async()=>{
 const m=await api,T=await import('three');
 const {createBellGarden}=await import(pathToFileURL(path.join(__dirname,'../src/bell-garden.js')).href);
 const garden=createBellGarden({location:m.BELL_GARDEN}),g=new m.GameCore();restore(m,g);
 garden.update(0,g);garden.group.updateMatrixWorld(true);
 const origin=new T.Vector3(m.BELL_GARDEN.x,1.65,m.BELL_GARDEN.z+4);
 let hit=null;for(const mesh of garden.targets){const center=new T.Box3().setFromObject(mesh).getCenter(new T.Vector3());const dir=center.clone().sub(origin);const ray=new T.Raycaster(origin,dir.normalize(),.01,13);hit=ray.intersectObjects(garden.targets,true)[0];if(hit)break;}
 assert.ok(hit,'real root/branch/bell geometry can be illuminated');assert.equal(hit.object.userData.targetId,m.BELL_GARDEN.id);
 g.chooseSeason(0);g.applySeason(hit.object.userData.targetId);for(let i=0;i<100;i++)garden.update(1/30,g);
 assert.ok(garden.presentation().bellLift>.9);assert.equal(garden.presentation().bloomed,true);
 assert.equal(g.interact().type,'bell-rung');garden.update(1/30,g);assert.equal(garden.presentation().ringing,true);assert.equal(garden.presentation().petals,true);
 for(let i=0;i<300;i++)garden.update(1/30,g);assert.equal(garden.presentation().ringing,false);assert.equal(garden.presentation().petals,false);
 const reloaded=createBellGarden({location:m.BELL_GARDEN});reloaded.update(0,m.GameCore.load(g.save()));assert.ok(reloaded.presentation().bellLift>.9);assert.equal(reloaded.presentation().ringing,false);
});

test('an autumn beam harvests ripe silk pods only once, without choosing the seed-case',async()=>{
 const m=await api,g=new m.GameCore();restore(m,g);
 g.chooseSeason(2);assert.equal(g.applySeason(m.BELL_SEEDPODS).reason,'pods-unripe');
 g.chooseSeason(0);g.applySeason(m.BELL_GARDEN.id);g.interact();
 assert.equal(g.applySeason(m.BELL_SEEDPODS).reason,'pods-closed');
 const old=g.toJSON();delete old.bellSeedHarvested;
 const legacy=m.GameCore.load(old);assert.equal(legacy.state.bellSeedHarvested,false);
 const cells=legacy.state.batteryItems;
 legacy.chooseSeason(2);assert.equal(legacy.applySeason(m.BELL_SEEDPODS).seedHarvest,true);
 assert.equal(legacy.state.batteryItems,cells+1);
 const reload=m.GameCore.load(legacy.save());
 assert.equal(reload.applySeason(m.BELL_SEEDPODS).reason,'pods-empty');
 assert.equal(reload.state.batteryItems,cells+1);assert.equal(reload.interact().type,'memory-choice');
 assert.match(m.getEndingStory(reload.state).text,/seed-silk/);
});
