const test=require('node:test');
const assert=require('node:assert/strict');
const {turnTo}=require('./mechanic-helper.cjs');

test('first step waits for full strength across pause, lamp off, save and overlapping casts',async()=>{
 const {GameCore,riverX,FREEZE_SECONDS}=await import('../src/core.js');
 const {createStreamSeasons}=await import('../src/stream-surface.js');
 const x=riverX(28),aim={x:x-4.2,z:28},start={x:x-6.1,z:28};
 const game=new GameCore();
 game.state.position=start;game.state.safe={...start};
 turnTo(game,3);game.applySeason('water',aim);
 game.tick(.38);game.tick(2,true);
 assert.equal(game.isFrozenAt(aim),false);
 assert.equal(game.tryMove(aim.x,28).reason,'water');
 const g=GameCore.load(game.toJSON()),field=createStreamSeasons();
 const {data,width,height}=field.texture.image;
 const pixel=4*(Math.floor(93*height/216)*width+Math.floor(1.8*width/12))+2;
 field.update(0,g.state.ice);
 assert.ok(data[pixel]>0&&data[pixel]<255);
 g.toggleLantern();g.tick(FREEZE_SECONDS-.39);
 assert.equal(g.tryMove(aim.x,28).reason,'water');
 g.tick(.02);field.update(.02,g.state.ice);
 assert.equal(data[pixel],255);
 assert.equal(g.tryMove(aim.x,28).type,'moved');
 g.toggleLantern();g.applySeason('water',{x:aim.x+1.7,z:28});
 assert.equal(g.isFrozenAt(aim),true);
 assert.equal(g.isFrozenAt(aim.x+3,28),true); // previous cast now reaches this spot
 assert.equal(g.isFrozenAt(aim.x+4.7,28),false);
 g.tick(FREEZE_SECONDS);
 assert.equal(g.isFrozenAt(aim.x+4.7,28),true);
 turnTo(g,0);assert.equal(g.applySeason('water',aim).recovered,true);
 assert.equal(g.isFrozenAt(aim),false);
 field.texture.dispose();
});

test('cistern threshold blocks entry through partial freeze, then permits crossing',async()=>{
 const {GameCore,FREEZE_SECONDS,RUIN_ROOMS,ruinLocalPoint}=await import('../src/core.js');
 const g=new GameCore(),r=RUIN_ROOMS[3],end=ruinLocalPoint(r,-2.6,-3.5);
 g.state.chapter=4;g.state.position=ruinLocalPoint(r,-2.6,-7);g.state.safe={...g.state.position};
 turnTo(g,3);g.applySeason('ch4-node0');g.tick(.6);
 assert.equal(g.tryMove(end.x,end.z).reason,'obstacle');
 const saved=GameCore.load(g.toJSON());
 assert.equal(saved.isObstacleOpen('ch4-node0'),false);
 saved.tick(FREEZE_SECONDS-.6+.01);
 assert.equal(saved.tryMove(end.x,end.z).type,'moved');
});

test('birch, pine and maple have separate woody skeletons and anchored leaf meshes',async()=>{
 const {speciesModel}=await import('../src/species.js');
 const counts=new Set();
 for(const id of ['birch','pine','maple']){
  const {parts,foliageSites}=speciesModel(id);
  const [wood,canopy]=parts.map(p=>p.geometry);
  counts.add(wood.attributes.position.count);
  assert.ok(foliageSites.length>20);
  assert.equal(canopy.attributes.position.count,canopy.attributes.leafAnchor.count);
  for(const g of [wood,canopy]){
   assert.ok(g.attributes.position.array.every(Number.isFinite));
   assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
  }
 }
 assert.equal(counts.size,3);
});

test('new river casts reach beyond the old boundary and retain support on reload',async()=>{
 const {GameCore,riverX,FREEZE_SECONDS,ICE_RADIUS}=await import('../src/core.js');
 const game=new GameCore(),x=riverX(28),p={x,z:28};
 turnTo(game,3);game.applySeason('water',p);
 assert.equal(game.isFrozenAt(x+3.25,28),false);
 game.tick(FREEZE_SECONDS+.01);
 const saved=game.toJSON();
 assert.equal(GameCore.load(saved).isFrozenAt(x+3.25,28),true);
 saved.ice[0].radius=ICE_RADIUS;
 assert.equal(GameCore.load(saved).isFrozenAt(x+3.25,28),false);
 assert.equal(game.isFrozenAt(x+5,28),false);
});
