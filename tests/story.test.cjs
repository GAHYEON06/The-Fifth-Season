const {awakenRoots}=require('./mechanic-helper.cjs');
const {turnTo}=require('./mechanic-helper.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const path=require('node:path');
const api=import(pathToFileURL(path.join(__dirname,'../src/core.js')).href);
test('the interaction prompt and action share the same reach at a letter and the oldest tree',async()=>{
 const {GameCore,CHAPTERS}=await api;
 for(const chapter of [0,6]){
  const g=new GameCore(),s=g.state,stone=CHAPTERS[chapter];
  s.chapter=chapter;s.tutorialStep=3;s.heartwoodGrown=chapter===6;if(chapter===6){s.position={x:stone.x,z:stone.z+4};awakenRoots(g);}
  const reach=chapter===6?7.5:chapter===0?3.8:2.1;
  s.position={x:stone.x,z:stone.z+reach+.1};
  assert.equal(g.isNearChapterStone(),false);
  assert.equal(g.interact().reason,'too-far');
  s.position.z=stone.z+reach-.05;
  assert.equal(g.isNearChapterStone(),true);
  assert.equal(g.interact().type,chapter===6?'ending':'chapter-complete');
 }
});
test('six earned letters establish one keeper’s repair habit without giving puzzle answers',async()=>{
 const m=await api;assert.equal(m.KEEPER_LETTERS.length,6);
 assert.match(m.KEEPER_LETTERS[0].body,/strip of copper/);assert.match(m.KEEPER_LETTERS[0].body,/three rivets/);
 assert.match(m.KEEPER_LETTERS[1].body,/your lantern/);assert.match(m.KEEPER_LETTERS[1].body,/Three rivets/);
 assert.match(m.KEEPER_LETTERS[5].body,/next traveler/);assert.match(m.BELL_LETTER,/copper and three rivets/);
 for(const letter of m.KEEPER_LETTERS){assert.ok(letter.title&&letter.body.includes('\n\n'));assert.doesNotMatch(letter.body,/Press [1-4E]|Choose.*season|SPRING.*SUMMER|turn east|follow the path/i);}
 const g=new m.GameCore();g.state.tutorialStep=3;g.state.position={x:m.CHAPTERS[0].x,z:m.CHAPTERS[0].z};const event=g.interact();
 assert.equal(event.text,m.KEEPER_LETTERS[0].body);assert.equal(event.title,m.KEEPER_LETTERS[0].title);
});
test('final actual E yields distinct, complete epilogues for a heard and unheard garden bell',async()=>{
 const m=await api;
 for(const found of [false,true]){
  const g=new m.GameCore();g.state.chapter=6;g.state.solved=m.NODES.map(n=>n.id);g.state.bellGardenRung=found;g.state.position={x:m.CHAPTERS[6].x,z:m.CHAPTERS[6].z};
  turnTo(g,0);assert.equal(g.applySeason('heartwood').grew,true);awakenRoots(g);const event=g.interact();assert.equal(event.type,'ending');assert.equal(event.bellGardenFound,found);assert.equal(event.text,m.getEndingStory(g.state).text);
  assert.match(event.text,/next traveler/);assert.match(event.text,/three crooked rivets/);assert.equal(event.caption,'The Fifth Season  ·  Four seasons, one living tree.');
  if(found)assert.match(event.text,/bell hanger/);else{assert.match(event.text,/paths you did not take/);assert.doesNotMatch(event.text,/you rang|bell hanger/);}
  assert.equal(g.state.completed,true);
 }
});
test('Bell discovery affects only its letter and epilogue branch, never main ending eligibility',async()=>{
 const m=await api,base=new m.GameCore().state;const without=m.getEndingStory(base),withBell=m.getEndingStory({...base,bellGardenRung:true});
 assert.notEqual(without.text,withBell.text);assert.equal(without.caption,withBell.caption);assert.equal(without.title,withBell.title);
 assert.match(m.BELL_LETTER,/go where you wish/);assert.doesNotMatch(m.BELL_LETTER,/press|choose|winter|spring/i);
});

test('only the restored waterworks echo in the final letter',async()=>{
 const m=await api,s=new m.GameCore().state;
 assert.doesNotMatch(m.getEndingStory(s).text,/iron grille/);
 assert.match(m.getEndingStory({...s,cryptWaterRestored:true}).text,/iron grille/);
});
