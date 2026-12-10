import {trailDetour,visibleMechanism} from './trail-navigation.js';
import {readRuinMechanism} from './ruin-observations.js';
/** Deterministic gameplay, in metres. No rendering, storage, clock or random dependencies. */
export const SEASONS = Object.freeze(['Spring', 'Summer', 'Autumn', 'Winter']);
export const START = Object.freeze({x:7.8,z:28});
export const BOUNDS = Object.freeze({minX:-35,maxX:120,minZ:-65,maxZ:150});
export const RIVER_HALF_WIDTH = 6;
export const ICE_RADIUS = 2.6;
export const LIGHT_RADIUS = 2.6;
export const riverX = z => 13 + 11*Math.sin(z/51) + 2.6*Math.sin(z/17.5);
export const isWater = (x,z) => Math.abs(x-riverX(z)) < RIVER_HALF_WIDTH;
const positions=[[31.5,28],[41,40],[56,52],[70,65],[61,82],[42,73],[41,57]];
const places=['The First Bank','The Buried Gate','The Sunken Cloister','The Briar Court','The Frozen Cistern','The Archive Garden','The Heartwood Sanctuary'];
const hints=[
 'Follow the amber stones to the river. The keeper left the first letter on the far bank.',
 'From the far-bank stone, turn inland. Look for a pale root reaching toward a socket at the old gate.',
 'Leave the gate courtyard through its rear arch. Look for two water channels at the cloister entrance. The stairs below the gate are a side trip.',
 'Beyond the cloister’s rear arch, look for the court with a briar wound round its latch.',
 'Leave the briar court by the rear arch. Look for standing water across the cistern’s left threshold.',
 'Beyond the cistern’s rear arch, look for the garden with the grafted stock. Read the cuts in its bark.',
 'Leave the archive by its rear arch and circle the outer wall toward the sanctuary. Look low for a living shoot among the roots.'
];
export const CHAPTERS=Object.freeze(positions.map(([x,z],id)=>Object.freeze({id,x,z,name:places[id],hint:hints[id]})));
export const FINAL_TREE=Object.freeze({...CHAPTERS[6],id:'heartwood',y:.7,requiredSeason:0,interactRadius:3.8});
export function ruinLocalPoint(room,x,z){return {x:room.x+room.dz*x+room.dx*z,z:room.z-room.dx*x+room.dz*z};}
export const RUIN_ROOMS=Object.freeze(CHAPTERS.slice(1,6).map(ch=>{const a=CHAPTERS[ch.id-1],length=Math.hypot(ch.x-a.x,ch.z-a.z);return Object.freeze({chapter:ch.id,x:ch.x,z:ch.z,dx:(ch.x-a.x)/length,dz:(ch.z-a.z)/length,halfWidth:6.6,frontZ:-5.5,backZ:6.6,portals:Object.freeze([{x:-2.6,halfWidth:1.5},{x:2.6,halfWidth:1.5}])});}));
export function ruinEntryPoint(chapter){const room=RUIN_ROOMS.find(r=>r.chapter===chapter);return room?ruinLocalPoint(room,0,-9):{...CHAPTERS[chapter]};}
export const CRYPT=Object.freeze({room:RUIN_ROOMS[0],stairMinX:2.1,stairMaxX:4.7,stairMinZ:-3.2,stairMaxZ:1.35,floorY:-3.1,chamberMinX:-1.8,chamberMaxX:4.8,chamberMinZ:1.35,chamberMaxZ:5.6,relicLocal:Object.freeze({x:-.5,z:4.3})});
/** Water-powered side gate. This geometry contract is shared with the visual wall. */
export const WATER_SHORTCUT=Object.freeze({room:RUIN_ROOMS[0],chapter:1,localX:6.6,localZ:2.6,width:2.4,halfWidth:1.2,inner:Object.freeze(ruinLocalPoint(RUIN_ROOMS[0],5.3,2.6)),center:Object.freeze(ruinLocalPoint(RUIN_ROOMS[0],6.6,2.6)),outer:Object.freeze(ruinLocalPoint(RUIN_ROOMS[0],8.1,2.6))});
export const BELL_GARDEN=Object.freeze({id:'bell-garden',...ruinLocalPoint(RUIN_ROOMS[0],12,5),localX:12,localZ:5,y:1.2,requiredSeason:0,interactRadius:3});
export const BELL_SEEDPODS='bell-seedpods';
export const KEEPER_LETTERS=Object.freeze([
 {title:"The question at the bank",body:"You asked me once why the nursery went dry the night the whole wood flooded. I said the river had changed its mind. You were six. It was a poor answer even for six.\n\nThe lantern still has the strip of copper I wrapped round the handle. Count the three rivets with your thumb. At the old gate, have a look at my work."},
 {title:"A hand on the gate",body:"Three rivets on the gate, too. The middle one leans a little. You held your lantern for me while I set them. It shook every time you tried to swallow a sneeze.\n\nAfter the flood the council wanted the name of whoever pulled that gate. The teeth were sound. In the grease on the lever they found the print of a hand missing the end of its thumb. You used to fit your little finger in that gap when we walked."},
 {title:"The blue cup",body:"Your blue cup came floating out of the sleeping room. I caught it by the handle. There was still milk in it. That was how fast the water came.\n\nClosing the nursery feed would empty the room into the lower channel. It would also leave four beds of saplings without water till somebody could put the works right. I had time to do one thing before I went in for you. I pulled the gate."},
 {title:"What the wren took",body:"There was a strip of your blue sleeve on the briar where I lifted you over. I came back for it with a needle and a spool. A wren had beaten me to it. She had lined her nest with the wool, the red hem still folded over.\n\nI sat there a while with the needle in my coat. I had got it into my head that everything I carried out that night had to go back exactly where it was."},
 {title:"An answer through stone",body:"You were the one who heard the cistern pin first. Two knocks close together, then one all by itself. On inspection days you would lie flat on the stone and knock back.\n\nI went up with my wrench the week after the flood. At the nursery I put my ear to the floor. Nothing. I left the pin loose. If water ever reached that pipe again, I wanted you to hear it."},
 {title:"The saw cut",body:"I had the saw a finger deep into the fallen crown when the cut came up wet and green. I put my thumb over it. A clear bead worked out round the edge.\n\nI owe you the rest of that answer. I'd pull the gate again. I'd tell you why the first time you asked.\n\nThere's room on the old stone rest for your lantern. If you leave it there, turn the handle out. The next traveler may have to find it in the dark."}
].map(Object.freeze));
export const BELL_LETTER='THE BELL GARDEN\n\nThe bell hanger broke before the tree was tall enough to hold it. I mended it with copper and three rivets. You know my work by now.\n\nI once thought I planted this garden to hear you coming home. I think I planted it so anyone arriving alone would know that someone had made a place for them.\n\nA branch may carry a bell without holding the traveler who hears it. Let it ring, then go where you wish.\n\n— The keeper';
export function getEndingStory(state){
 const bellGardenFound=state?.bellGardenRung===true;
 const detail=bellGardenFound
  ? 'You catch your thumbnail on the middle of the three crooked rivets. The bell hanger had the same snag. You run your thumb over it once more before letting go.'
  : 'You feel the three crooked rivets under your thumb. Behind you are paths you did not take. From one of them comes the sound of water finding a lower step.';
 const keepsake=state?.keeperMemory==='planted'?' A fleck of copper shows between the roots, right where you planted it.':
  state?.keeperMemory==='garden'?' Back at the bell, the seed-case sits where you chose to leave it.':'';
 return {title:'For the next traveler',caption:'The light stays. Your road goes on.',bellGardenFound,
  text:'The hollow fills from the bottom. A drowned leaf catches against the lip. From under the stone come two knocks together, then one by itself. You kneel and tap the answer you used to give.'+'\n\n'+detail+keepsake+(state?.bellSeedHarvested?' A thread of seed-silk lifts off your sleeve. It catches in the wet moss at the foot of the tree.':'')+'\n\nYou set the lantern down. Halfway out of the clearing you stop. The handle. You turn it toward the path for the next traveler, then take your hand away. The knocks go on behind you.'};
}
/** Four different mechanisms carry water in a continuous underground route. */
export const CRYPT_SEALS=Object.freeze([
 {id:'crypt-spring',name:'Root cradle',requiredSeason:0,localX:-1.35,localZ:1.9,clue:'A dry root bridges the broken intake. A new shoot could reach the other side.'},
 {id:'crypt-summer',name:'Dormant waterwheel',requiredSeason:1,localX:-1.35,localZ:2.95,clue:'The small wheel is bound in pale vines. A long warm day could lift the sluice.'},
 {id:'crypt-autumn',name:'Leaf-filled grate',requiredSeason:2,localX:-1.35,localZ:4.0,clue:'A tangle of green leaves holds the grate shut. Let the leaves finish their year.'},
 {id:'crypt-winter',name:'Cracked pressure channel',requiredSeason:3,localX:1.35,localZ:4.95,clue:'Water escapes through a broken joint. A quiet frost could seal the crack.'}
].map(v=>Object.freeze({...v,...ruinLocalPoint(CRYPT.room,v.localX,v.localZ),y:CRYPT.floorY+.85})));
export const cryptCoordinates=p=>({x:(p.x-CRYPT.room.x)*CRYPT.room.dz-(p.z-CRYPT.room.z)*CRYPT.room.dx,z:(p.x-CRYPT.room.x)*CRYPT.room.dx+(p.z-CRYPT.room.z)*CRYPT.room.dz});
export const isCryptStairs=p=>{const q=cryptCoordinates(p);return q.x>=CRYPT.stairMinX&&q.x<=CRYPT.stairMaxX&&q.z>=CRYPT.stairMinZ&&q.z<=CRYPT.stairMaxZ;};
export const isCryptChamber=p=>{const q=cryptCoordinates(p);return q.x>=CRYPT.chamberMinX&&q.x<=CRYPT.chamberMaxX&&q.z>=CRYPT.chamberMinZ&&q.z<=CRYPT.chamberMaxZ;};
export function getPlayerElevation(state,p){if(!state.cryptOpen)return 0;if(isCryptStairs(p)){const z=cryptCoordinates(p).z;return CRYPT.floorY*Math.max(0,Math.min(1,(z-CRYPT.stairMinZ)/(CRYPT.stairMaxZ-CRYPT.stairMinZ)));}return state.inCrypt&&isCryptChamber(p)?CRYPT.floorY:0;}
const walls=[];
for(const r of RUIN_ROOMS){
 const add=(id,x,z,halfWidth,halfDepth)=>walls.push(Object.freeze({id:`ruin${r.chapter}-${id}`,chapter:r.chapter,...ruinLocalPoint(r,x,z),dx:r.dx,dz:r.dz,halfWidth,halfDepth}));
 add('left-front',-5.35,r.frontZ,1.25,.5);add('middle-pier',0,r.frontZ,1.1,.5);add('right-front',5.35,r.frontZ,1.25,.5);
 add('left-wall',-r.halfWidth,.55,.5,6.05);
 if(r.chapter===1){
  add('right-wall-front',r.halfWidth,-2.05,.5,3.45);
  add('right-wall-back',r.halfWidth,5.2,.5,1.4);
  walls.push(Object.freeze({id:'ruin1-water-shortcut',chapter:1,...WATER_SHORTCUT.center,dx:r.dx,dz:r.dz,halfWidth:.5,halfDepth:1.2,shortcutDoor:true}));
 }else add('right-wall',r.halfWidth,.55,.5,6.05);
 add('back-left',-4.05,r.backZ,2.55,.5);add('back-right',4.05,r.backZ,2.55,.5);walls.push(Object.freeze({id:`ruin${r.chapter}-exit`,chapter:r.chapter,...ruinLocalPoint(r,0,r.backZ),dx:r.dx,dz:r.dz,halfWidth:1.5,halfDepth:.5,exitDoor:true}));
}
export const RUIN_WALLS=Object.freeze(walls);
export const ruinWallAt=(p,blocks=()=>true)=>RUIN_WALLS.find(w=>blocks(w)&&Math.abs((p.x-w.x)*w.dx+(p.z-w.z)*w.dz)<w.halfDepth+.18&&Math.abs((p.x-w.x)*w.dz-(p.z-w.z)*w.dx)<w.halfWidth+.18);
const required=[[0,2,0],[1,0,1],[2,3,2],[3,1,3]],nodes=[];
for(let chapter=1;chapter<=5;chapter++){
 const room=RUIN_ROOMS[chapter-1],count=chapter===5?5:3;
 for(let i=0;i<count;i++){
  const local=i<2?{x:room.portals[i].x,z:room.frontZ}:{x:i===2?-4.3:i===3?4.3:2.7,z:i===4?4.25:2.6};
  const p=ruinLocalPoint(room,local.x,local.z);
  nodes.push(Object.freeze({id:`ch${chapter}-node${i}`,chapter,index:i,...p,requiredSeason:chapter===5?(i===0?-1:i-1):required[chapter-1][i],memory:chapter===5&&i===0,optional:i>=2}));
 }
}
export const NODES=Object.freeze(nodes);
export const TUTORIAL_STONES=Object.freeze([{x:9,z:24.5},{x:riverX(28)-9.2,z:28},{x:31.5,z:28}].map(Object.freeze));
export const OBSTACLES=Object.freeze(NODES.map(n=>{const room=RUIN_ROOMS[n.chapter-1];return Object.freeze({...n,kind:n.memory?'memory-roots':n.requiredSeason===0?'root-bridge':n.requiredSeason===1?'snowdrift':n.requiredSeason===2?'thorns':'flooded-path',dx:room.dx,dz:room.dz,halfWidth:n.optional?1.05:1.5,halfDepth:.65});}));
export const obstacleAt=p=>OBSTACLES.find(o=>Math.abs((p.x-o.x)*o.dx+(p.z-o.z)*o.dz)<o.halfDepth&&Math.abs(-(p.x-o.x)*o.dz+(p.z-o.z)*o.dx)<o.halfWidth);
const nodeMap=new Map(NODES.map(n=>[n.id,n]));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=(n,fallback)=>typeof n==='number'&&Number.isFinite(n)?n:fallback;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const integer=(n,a,b,fallback)=>Number.isInteger(n)?clamp(n,a,b):fallback;
const point=(p,fallback)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=BOUNDS.minX&&p.x<=BOUNDS.maxX&&p.z>=BOUNDS.minZ&&p.z<=BOUNDS.maxZ?{x:p.x,z:p.z}:fallback===null?null:{...fallback};
const noop=reason=>({type:'noop',reason});
function fresh(assist=true){
 return {version:1,layoutVersion:3,mechanicVersion:1,chapterMechanics:{intake:false,releaseStep:0,frostCrossed:false,frostEntrySeen:false,frostComplete:false,legacyCompleted:[]},cryptOpen:false,inCrypt:false,cryptRelicCollected:false,cryptWaterRestored:false,heartwoodGrown:false,heartwoodSeason:3,canalSeasons:[],surfaceSeasons:[],bellGardenBloomed:false,bellGardenRung:false,bellSeedHarvested:false,keeperMemory:'unmade',bellGardenSeason:2,cryptSealSolved:[],cryptSeals:Object.fromEntries(CRYPT_SEALS.map(n=>[n.id,(n.requiredSeason+2)%4])),assist,chapter:0,age:15,generation:1,battery:180,batteryItems:assist?2:0,lanternOn:true,season:0,cycleStep:0,phase:'playing',position:{...START},safe:{...START},solved:[],sequence:{},tutorialStep:0,graves:[],ice:[],vegetation:[],nodeSeasons:Object.fromEntries(NODES.map(n=>[n.id,n.memory?3:(n.requiredSeason+2)%4])),completed:false};
}
/** Invalid input cannot inject positions, unknown puzzle IDs, ages or NaNs into the simulation. */
export function validateSave(input){
 if(typeof input==='string'){try{input=JSON.parse(input);}catch{return fresh();}}
 if(!input||typeof input!=='object'||Array.isArray(input)||input.version!==1)return fresh();
 const s=fresh(input.assist!==false);
 s.chapter=integer(input.chapter,0,6,0);s.age=integer(input.age,15,59,15);s.generation=integer(input.generation,1,2147483647,1);
 s.battery=clamp(finite(input.battery,180),0,180);s.batteryItems=integer(input.batteryItems,0,2147483647,s.assist?2:0);
 s.lanternOn=input.lanternOn!==false&&s.battery>0;s.season=integer(input.season,0,3,0);s.cycleStep=integer(input.cycleStep,0,3,0);
 s.safe=point(input.safe,START);if(isWater(s.safe.x,s.safe.z))s.safe={...START};s.position=point(input.position,s.safe);
 s.tutorialStep=integer(input.tutorialStep,0,3,0);
 s.solved=Array.isArray(input.solved)?[...new Set(input.solved.filter(id=>typeof id==='string'&&nodeMap.has(id)))]:[];
 for(const n of NODES){s.nodeSeasons[n.id]=integer(input.nodeSeasons?.[n.id],0,3,s.nodeSeasons[n.id]);if(n.memory)s.sequence[n.id]=integer(input.sequence?.[n.id],0,3,0);}
 if(Array.isArray(input.graves))for(const g of input.graves){if(!g||!Number.isFinite(g.x)||!Number.isFinite(g.z))continue;const p=point(g,null);if(p)s.graves.push({...p,generation:integer(g.generation,1,2147483647,1),age:60,...(g.inCrypt?{inCrypt:true}:{})});}
 if(Array.isArray(input.ice))for(const v of input.ice.slice(-2000)){if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z)||!Number.isInteger(v.season)||v.season<0||v.season>3)continue;const p=point(v,null);if(p)s.ice.push({...p,season:v.season,radius:ICE_RADIUS});}
 if(Array.isArray(input.vegetation))for(const v of input.vegetation.slice(-2000)){if(!v||!Number.isInteger(v.season)||v.season<0||v.season>3)continue;const p=point(v,null);if(p)s.vegetation.push({...p,season:v.season,radius:LIGHT_RADIUS});}
 s.cryptOpen=input.cryptOpen===true||s.chapter>=2;s.cryptRelicCollected=input.cryptRelicCollected===true;
 s.cryptWaterRestored=input.cryptWaterRestored===true||s.cryptRelicCollected;
 s.bellGardenRung=s.cryptWaterRestored&&input.bellGardenRung===true;s.bellSeedHarvested=s.bellGardenRung&&input.bellSeedHarvested===true;s.bellGardenBloomed=s.cryptWaterRestored&&(input.bellGardenBloomed===true||s.bellGardenRung);s.bellGardenSeason=integer(input.bellGardenSeason,0,3,s.bellGardenBloomed?0:2);s.keeperMemory=s.bellGardenRung&&['carry','garden','planted'].includes(input.keeperMemory)?input.keeperMemory:'unmade';
 s.cryptSealSolved=Array.isArray(input.cryptSealSolved)?[...new Set(input.cryptSealSolved.filter(id=>CRYPT_SEALS.some(n=>n.id===id)))]:[];
 for(const n of CRYPT_SEALS)s.cryptSeals[n.id]=integer(input.cryptSeals?.[n.id],0,3,(n.requiredSeason+2)%4);
 if(s.cryptWaterRestored){s.cryptSealSolved=CRYPT_SEALS.map(n=>n.id);s.cryptRelicCollected=true;for(const n of CRYPT_SEALS)s.cryptSeals[n.id]=n.requiredSeason;}
 if(Array.isArray(input.surfaceSeasons))for(const v of input.surfaceSeasons.slice(-2000)){const p=point(v,null);if(p&&Number.isFinite(v.y)&&v.y>=-12&&v.y<=80&&Number.isInteger(v.season)&&v.season>=0&&v.season<4)s.surfaceSeasons.push({...p,y:v.y,season:v.season,radius:LIGHT_RADIUS});}
 s.completed=input.completed===true&&s.chapter===6;
 s.heartwoodGrown=input.heartwoodGrown===true||s.completed;s.heartwoodSeason=integer(input.heartwoodSeason,0,3,s.heartwoodGrown?0:3);
 if(Array.isArray(input.canalSeasons))for(const v of input.canalSeasons.slice(-2000)){const p=point(v,null);if(p&&Number.isInteger(v.season)&&v.season>=0&&v.season<4)s.canalSeasons.push({...p,season:v.season,radius:LIGHT_RADIUS});}
 s.phase=s.completed?'ending':['playing','title','opening','paused','inventory'].includes(input.phase)?input.phase:'playing';
 // Keep all progress and exact grave positions; relocate only the traveler when
 // upgrading the former long route. Chapter zero resumes on the correct side of its completed crossing.
 if(input.layoutVersion!==3){const at=s.chapter===0?(s.tutorialStep>=3?CHAPTERS[0]:s.tutorialStep===2?TUTORIAL_STONES[1]:START):ruinEntryPoint(s.chapter);s.position={x:at.x,z:at.z};s.safe={...s.position};}
 s.inCrypt=input.inCrypt===true&&s.cryptOpen&&(isCryptStairs(s.position)||isCryptChamber(s.position));
 const cm=input.chapterMechanics||{};s.chapterMechanics={intake:cm.intake===true,releaseStep:integer(cm.releaseStep,0,3,0),frostCrossed:cm.frostCrossed===true,frostEntrySeen:cm.frostEntrySeen===true,frostComplete:cm.frostComplete===true,legacyCompleted:Array.isArray(cm.legacyCompleted)?[...new Set(cm.legacyCompleted.filter(n=>Number.isInteger(n)&&n>=1&&n<=5))]:[]};
 if(input.mechanicVersion!==1){
  s.chapterMechanics.legacyCompleted=Array.from({length:Math.max(0,s.chapter-1)},(_,i)=>i+1).filter(ch=>ch<=5);
  const r=RUIN_ROOMS[s.chapter-1];if(r&&!s.inCrypt){const dx=s.position.x-r.x,dz=s.position.z-r.z,x=dx*r.dz-dz*r.dx,z=dx*r.dx+dz*r.dz;
   const oldOpen=NODES.filter(n=>n.chapter===s.chapter&&n.index<2).some(n=>n.memory?s.solved.includes(n.id)||(s.sequence[n.id]||0)>=3:n.requiredSeason<=1?[0,1].includes(s.nodeSeasons[n.id]):s.nodeSeasons[n.id]===n.requiredSeason);
   if(Math.abs(x)<r.halfWidth&&z>r.frontZ+.5&&z<r.backZ+.4&&oldOpen)s.chapterMechanics.legacyCompleted.push(s.chapter);
  }
 }

 if(input.cryptOpen===undefined&&s.cryptOpen&&isCryptStairs(s.position)){s.position=ruinLocalPoint(CRYPT.room,0,-1.5);s.safe={...s.position};s.inCrypt=false;}
 return s;
}

export class GameCore {
 constructor(saved){this.state=saved===undefined?fresh():validateSave(saved);this.events=[];this._recoverIfThawed();}
 static load(saved){return new GameCore(saved);}
 save(){return JSON.stringify(this.state);}
 toJSON(){return structuredClone(this.state);}
 load(saved){this.state=validateSave(saved);this.events=[];this._recoverIfThawed();return this.state;}
 _event(event){this.events.push(event);return event;}
 drainEvents(){return this.events.splice(0);}
 setPaused(paused){this.state.phase=paused?'paused':'playing';}
 tick(dt,paused=false){
  const s=this.state;if(paused||s.phase!=='playing'||s.completed)return noop('paused');
  dt=Math.max(0,finite(dt,0));if(!s.lanternOn||dt===0)return noop('idle');
  s.battery=Math.max(0,s.battery-dt*(s.assist?.35:1));
  if(s.battery===0){s.lanternOn=false;return this._event({type:'battery-empty'});}
  return {type:'tick',battery:s.battery};
 }
 chooseSeason(index){if(!Number.isInteger(index)||index<0||index>3)return noop('invalid-season');this.state.season=index;return {type:'selected',season:index};}
 toggleLantern(){const s=this.state;if(!s.lanternOn&&s.battery<=0)return noop('battery-empty');s.lanternOn=!s.lanternOn;return this._event({type:'lantern',on:s.lanternOn});}
 _mechanicComplete(ch){
  const s=this.state,m=s.chapterMechanics;
  if(m.legacyCompleted.includes(ch))return true;
  if(ch===1)return m.intake;
  if(ch===2)return s.nodeSeasons['ch2-node0']===1&&s.nodeSeasons['ch2-node1']===0;
  if(ch===3)return m.releaseStep>=3;
  if(ch===4)return m.frostComplete;
  if(ch===5)return (s.solved.includes('ch5-node0')||(s.sequence['ch5-node0']||0)>=3)&&[0,1,2,3].every((season,i)=>s.nodeSeasons[`ch5-node${i+1}`]===season);
  return false;
 }
 getChapterMechanic(ch=this.state.chapter){
  const s=this.state,m=s.chapterMechanics,complete=this._mechanicComplete(ch);
  const names=['','Root intake','Balanced channels','Release and regrow','Frost crossing','Memory roots'];
  const totals=[0,1,2,3,3,7];let step=0;
  if(ch===1)step=m.intake?1:0;
  if(ch===2)step=Number(s.nodeSeasons['ch2-node0']===1)+Number(s.nodeSeasons['ch2-node1']===0);
  if(ch===3)step=m.releaseStep;
  if(ch===4)step=m.frostComplete?3:m.frostCrossed?2:s.nodeSeasons['ch4-node0']===3?1:0;
  if(ch===5)step=(s.solved.includes('ch5-node0')?3:Math.min(3,s.sequence['ch5-node0']||0))+[0,1,2,3].filter((season,i)=>s.nodeSeasons[`ch5-node${i+1}`]===season).length;
  return {id:['','root-intake','balanced-channels','release-regrow','frost-crossing','memory-roots'][ch]||'journey',name:names[ch]||'Journey',step:complete?(totals[ch]||1):step,total:totals[ch]||1,complete};
 }
 _advanceMechanic(node,season){
  const s=this.state,m=s.chapterMechanics,before=this.getChapterMechanic(node.chapter).step;
  if(node.chapter===1&&node.index===0&&season===0)m.intake=true;
  if(node.chapter===3&&m.releaseStep<3){
   const order=[['ch3-node0',2],['ch3-node1',3],['ch3-node0',0]],expected=order[m.releaseStep];
   if(node.id===expected[0]&&season===expected[1])m.releaseStep++;
   // Wrong or repeated light never erases an already completed joint of this sequence.
  }
  if(node.chapter===4&&node.index===1&&season===1&&m.frostCrossed){
   const r=RUIN_ROOMS[3],dx=s.position.x-r.x,dz=s.position.z-r.z;
   const localZ=dx*r.dx+dz*r.dz,localX=dx*r.dz-dz*r.dx;
   if(localZ>r.frontZ+.9&&localZ<r.backZ&&Math.abs(localX)<r.halfWidth&&!s.inCrypt)m.frostComplete=true;
  }
  return this.getChapterMechanic(node.chapter).step>before;
 }
 isObstacleOpen(id){
  const n=nodeMap.get(id);if(!n)return false;const s=this.state,m=s.chapterMechanics;
  if(n.index<2){
   if(m.legacyCompleted.includes(n.chapter))return true;
   if(n.chapter===1)return m.intake;
   if(n.chapter===2)return this._mechanicComplete(2);
   if(n.chapter===3)return m.releaseStep>=3;
   if(n.chapter===4)return m.frostComplete||(n.index===0&&s.nodeSeasons[id]===3);
   if(n.chapter===5)return s.solved.includes('ch5-node0')||(s.sequence['ch5-node0']||0)>=3;
  }
  if(n.memory)return s.solved.includes(id);const season=s.nodeSeasons[id];return n.requiredSeason<=1?[0,1].includes(season):season===n.requiredSeason;
 }
 isRuinWallBlocking(w){if(w.shortcutDoor)return !this.state.cryptWaterRestored;return !w.exitDoor||this.state.chapter<=w.chapter;}
 waterSeasonAt(p){for(let i=this.state.ice.length-1;i>=0;i--){const v=this.state.ice[i];if(distance(p,v)<=(v.radius??ICE_RADIUS))return v.season;}return 0;}
 isFrozenAt(x,z){const p=typeof x==='object'?x:{x,z};return isWater(p.x,p.z)&&this.waterSeasonAt(p)===3;}
 _recoverIfThawed(){const s=this.state;if(s.inCrypt)return false;if((isWater(s.position.x,s.position.z)&&!this.isFrozenAt(s.position))||(obstacleAt(s.position)&&!this.isObstacleOpen(obstacleAt(s.position).id))){s.position={...s.safe};return true;}return false;}
 _seasonCycle(season){
  const s=this.state;
  if(season===(s.cycleStep+1)%4){s.cycleStep=season;if(season===0){s.age++;if(s.age>=60)return this._rebirth();return {type:'birthday',age:s.age};}}
  else if(season!==s.cycleStep)s.cycleStep=0;
  return null;
 }
 _rebirth(){
  const old=this.state,grave={...old.position,generation:old.generation,age:60,...(old.inCrypt?{inCrypt:true}:{})};
  const next=fresh(old.assist);next.graves=[...old.graves,grave];next.generation=old.generation+1;next.cryptWaterRestored=old.cryptWaterRestored;next.cryptRelicCollected=old.cryptRelicCollected;next.bellGardenBloomed=old.bellGardenBloomed;next.bellGardenRung=old.bellGardenRung;next.bellSeedHarvested=old.bellSeedHarvested;next.keeperMemory=old.keeperMemory;next.bellGardenSeason=old.bellGardenSeason;if(old.cryptWaterRestored){next.cryptSealSolved=CRYPT_SEALS.map(n=>n.id);for(const n of CRYPT_SEALS)next.cryptSeals[n.id]=n.requiredSeason;}this.state=next;
  return {type:'rebirth',grave,generation:next.generation};
 }
 _recordVegetation(at){
  const stamps=this.state.vegetation,season=this.state.season;
  const cell=p=>`${Math.floor(p.x/2)},${Math.floor(p.z/2)}`;
  const key=cell(at);
  // Replace a cell's previous stamp, retaining last-write order for load replay.
  for(let i=stamps.length-1;i>=0;i--)if(cell(stamps[i])===key)stamps.splice(i,1);
  stamps.push({x:at.x,z:at.z,season,radius:LIGHT_RADIUS});if(stamps.length>2000)stamps.splice(0,stamps.length-2000);
 }
 _recordSurface(at,fallback){
  const p=point(at,point(fallback,null));if(!p)return;
  const y=Number.isFinite(at?.y)?at.y:Number.isFinite(fallback?.y)?fallback.y:0;
  if(y< -12||y>80)return;
  const key=v=>`${Math.floor(v.x/.75)},${Math.floor(v.y/.75)},${Math.floor(v.z/.75)}`;
  const stamp={...p,y,season:this.state.season,radius:LIGHT_RADIUS};
  for(let i=this.state.surfaceSeasons.length-1;i>=0;i--)if(key(this.state.surfaceSeasons[i])===key(stamp))this.state.surfaceSeasons.splice(i,1);
  this.state.surfaceSeasons.push(stamp);if(this.state.surfaceSeasons.length>2000)this.state.surfaceSeasons.splice(0,this.state.surfaceSeasons.length-2000);
 }
 applySeason(targetId,at){
  const s=this.state;if(s.phase!=='playing'||s.completed)return noop('paused');
  if(!s.lanternOn||s.battery<=0)return noop('lantern-off');
  let node=null,appliedPoint=null,optionalReward=false,nodeMechanicAdvanced=false;
  if(targetId==='surface'){
   if(!point(at,null)||!Number.isFinite(at.y)||at.y< -12||at.y>80||Math.hypot(s.position.x-at.x,s.position.z-at.z,at.y-(getPlayerElevation(s,s.position)+1.65))>13.05)return noop('invalid-surface');
   const prior=s.surfaceSeasons.findLast(v=>Math.floor(v.x/.75)===Math.floor(at.x/.75)&&Math.floor(v.y/.75)===Math.floor(at.y/.75)&&Math.floor(v.z/.75)===Math.floor(at.z/.75));
   if(prior?.season===s.season)return noop('same-season');
   this._recordSurface(at);
   const cycleEvent=this._seasonCycle(s.season);if(cycleEvent?.type==='rebirth')return this._event(cycleEvent);
   return this._event({type:'season-applied',target:targetId,season:s.season,surface:true,point:{x:at.x,y:at.y,z:at.z},age:s.age,birthday:cycleEvent?.type==='birthday'});
  }
  if(targetId===FINAL_TREE.id){
   if(s.chapter!==6||s.inCrypt||distance(s.position,FINAL_TREE)>13)return noop('not-at-sanctuary');
   if(s.keeperMemory==='carry')return noop('memory-unplanted');
   if(s.heartwoodSeason===s.season)return noop('same-season');
   this._recordSurface(at,FINAL_TREE);s.heartwoodSeason=s.season;const firstGrowth=!s.heartwoodGrown&&s.season===0;if(firstGrowth)s.heartwoodGrown=true;
   const cycleEvent=this._seasonCycle(s.season);if(cycleEvent?.type==='rebirth')return this._event(cycleEvent);
   return this._event({type:'season-applied',target:targetId,season:s.season,solved:s.heartwoodGrown,heartwood:true,grew:firstGrowth,age:s.age,birthday:cycleEvent?.type==='birthday'});
  }
  if(targetId==='ancient-canal'){
   if(!point(at,null)||s.inCrypt||distance(s.position,at)>13)return noop('invalid-canal');
   const key=p=>`${Math.floor(p.x/2)},${Math.floor(p.z/2)}`;const prior=s.canalSeasons.findLast(v=>key(v)===key(at));
   if((prior?.season??0)===s.season)return noop('same-season');
   this._recordSurface(at);s.canalSeasons=s.canalSeasons.filter(v=>key(v)!==key(at));s.canalSeasons.push({...at,season:s.season,radius:LIGHT_RADIUS});if(s.canalSeasons.length>2000)s.canalSeasons.splice(0,s.canalSeasons.length-2000);
   const cycleEvent=this._seasonCycle(s.season);if(cycleEvent?.type==='rebirth')return this._event(cycleEvent);
   return this._event({type:'season-applied',target:targetId,season:s.season,canal:true,age:s.age,birthday:cycleEvent?.type==='birthday'});
  }
  if(targetId===BELL_SEEDPODS){
   if(s.inCrypt||distance(s.position,BELL_GARDEN)>13)return noop('too-far');
   if(!s.bellGardenRung)return noop('pods-unripe');
   if(s.bellSeedHarvested)return noop('pods-empty');
   if(s.season!==2)return noop('pods-closed');
   if(s.batteryItems>=2147483647)return noop('inventory-full');
   this._recordSurface(at,BELL_GARDEN);
   s.bellSeedHarvested=true;s.batteryItems++;
   const cycleEvent=this._seasonCycle(s.season);
   if(cycleEvent?.type==='rebirth')return this._event(cycleEvent);
   return this._event({type:'season-applied',target:targetId,season:s.season,bellGarden:true,seedHarvest:true,rewardCells:1});
  }
  if(targetId===BELL_GARDEN.id){
   if(s.inCrypt||distance(s.position,BELL_GARDEN)>13)return noop('too-far');
   if(!s.cryptWaterRestored)return noop('dry-roots');
   if(s.bellGardenBloomed)return noop('already-awake');
   if(s.bellGardenSeason===s.season)return noop('same-season');
   this._recordSurface(at,BELL_GARDEN);s.bellGardenSeason=s.season;
   const solved=s.season===0;if(solved)s.bellGardenBloomed=true;
   const cycleEvent=this._seasonCycle(s.season);if(cycleEvent?.type==='rebirth')return this._event(cycleEvent);
   return this._event({type:'season-applied',target:targetId,season:s.season,solved,bellGarden:true,age:s.age,birthday:cycleEvent?.type==='birthday'});
  }
  const cryptSeal=CRYPT_SEALS.find(n=>n.id===targetId);
  if(cryptSeal){
   if(!s.cryptOpen||!s.inCrypt)return noop('not-underground');
   if(distance(s.position,cryptSeal)>8)return noop('too-far');
   if(s.cryptSeals[targetId]===s.season)return noop('same-season');
   this._recordSurface(at,cryptSeal);s.cryptSeals[targetId]=s.season;
   const solved=s.season===cryptSeal.requiredSeason;
   if(solved&&!s.cryptSealSolved.includes(targetId))s.cryptSealSolved.push(targetId);
   const cycleEvent=this._seasonCycle(s.season);if(cycleEvent?.type==='rebirth')return this._event(cycleEvent);
   return this._event({type:'season-applied',target:targetId,season:s.season,solved,crypt:true,waterStage:this.getCryptProgress(),age:s.age,birthday:cycleEvent?.type==='birthday'});
  }
  if(targetId==='flora'){
   if(!point(at,null))return noop('invalid-point');
   const last=s.vegetation.findLast(v=>Math.floor(v.x/2)===Math.floor(at.x/2)&&Math.floor(v.z/2)===Math.floor(at.z/2));
   if((last?.season??0)===s.season)return noop('same-season');
   appliedPoint=at;
  }else if(targetId==='water'){
   if(!point(at,null)||!isWater(at.x,at.z))return noop('not-water');
   // The footprint remains at the actual illuminated point in every mode.
   const last=s.ice.at(-1);if(last&&last.season===s.season&&distance(last,at)<.05)return noop('same-season');
   if(s.season===0&&s.ice.length===0)return noop('same-season');
   s.ice.push({x:at.x,z:at.z,radius:ICE_RADIUS,season:s.season});if(s.ice.length>2000)s.ice.splice(0,s.ice.length-2000);appliedPoint=at;
  }else{
   node=nodeMap.get(targetId);if(!node)return noop('unknown-target');
   const beforeMechanic=this.getChapterMechanic(node.chapter);
   if(s.nodeSeasons[targetId]===s.season){
    let memoryAdvanced=false;
    if(node.memory&&!s.solved.includes(targetId)&&(s.sequence[targetId]||0)===s.season&&s.season<3){s.sequence[targetId]=(s.sequence[targetId]||0)+1;if(s.sequence[targetId]===3)s.solved.push(targetId);memoryAdvanced=true;}
    const repeatOrder=[['ch3-node0',2],['ch3-node1',3],['ch3-node0',0]],repeatExpected=repeatOrder[s.chapterMechanics.releaseStep];
    const repeatEligible=node.chapter!==3||(repeatExpected&&repeatExpected[0]===targetId&&repeatExpected[1]===s.season);
    const advanced=(repeatEligible&&this._advanceMechanic(node,s.season))||memoryAdvanced;
    const credit=!s.solved.includes(targetId)&&!node.memory&&s.season===node.requiredSeason;
    if(credit){s.solved.push(targetId);if(node.optional){s.batteryItems=Math.min(2147483647,s.batteryItems+1);optionalReward=true;}}
    if(!advanced&&!credit)return noop('same-season');
    return this._event({type:'season-applied',target:targetId,season:s.season,sameSeason:true,mechanicAdvanced:advanced,mechanic:this.getChapterMechanic(node.chapter),optionalReward,solved:s.solved.includes(targetId),age:s.age,birthday:false});
   }
   s.nodeSeasons[targetId]=s.season;appliedPoint=point(at,node);
   if(!s.solved.includes(targetId)){
    if(node.memory){let next=s.sequence[targetId]||0;next=s.season===next?next+1:s.season===0?1:0;s.sequence[targetId]=next;if(next===3)s.solved.push(targetId);}
    else if(s.season===node.requiredSeason){s.solved.push(targetId);if(node.optional){s.batteryItems=Math.min(2147483647,s.batteryItems+1);optionalReward=true;}}
   }
   this._advanceMechanic(node,s.season);const afterMechanic=this.getChapterMechanic(node.chapter);
   nodeMechanicAdvanced=afterMechanic.step>beforeMechanic.step||(!beforeMechanic.complete&&afterMechanic.complete);
  }
  this._recordSurface(at,node||appliedPoint);this._recordVegetation(appliedPoint);
  // Death records the exact spot before a thaw can return the traveler to land.
  const cycleEvent=this._seasonCycle(s.season);if(cycleEvent?.type==='rebirth')return this._event(cycleEvent);
  const recovered=this._recoverIfThawed();
  return this._event({type:'season-applied',target:targetId,season:s.season,optionalReward,mechanicAdvanced:nodeMechanicAdvanced,mechanic:node?this.getChapterMechanic(node.chapter):null,solved:!!node&&s.solved.includes(node.id),recovered,age:s.age,birthday:cycleEvent?.type==='birthday'});
 }
 tryMove(x,z){
  const s=this.state;if(s.phase!=='playing'||s.completed)return noop('paused');
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<BOUNDS.minX||x>BOUNDS.maxX||z<BOUNDS.minZ||z>BOUNDS.maxZ)return {type:'blocked',reason:'bounds'};
  const old=s.position,steps=Math.max(1,Math.ceil(distance(old,{x,z})/.25));
  let last={...old};
  for(let i=1;i<=steps;i++){
   const p={x:old.x+(x-old.x)*i/steps,z:old.z+(z-old.z)*i/steps};
   if(s.inCrypt){
    if(!isCryptStairs(p)&&!isCryptChamber(p)){s.position=last;return {type:'blocked',reason:'crypt-wall',position:{...last}};}
    if(distance(p,ruinLocalPoint(CRYPT.room,CRYPT.relicLocal.x,CRYPT.relicLocal.z))<.46){s.position=last;return {type:'blocked',reason:'crypt-pedestal',position:{...last}};}
    if(isCryptStairs(p)&&cryptCoordinates(p).z<-2.95)s.inCrypt=false;
    else{last=p;continue;}
   }
   if(s.cryptOpen&&isCryptStairs(p)){
    const z=cryptCoordinates(p).z;
    if(!isCryptStairs(last)&&z>-2.65){s.position=last;return {type:'blocked',reason:'crypt-edge',position:{...last}};}
    if(z>-2.65){s.inCrypt=true;last=p;continue;}
   }
   const wall=ruinWallAt(p,w=>this.isRuinWallBlocking(w));if(wall){s.position=last;return {type:'blocked',reason:'ruin-wall',wall:wall.id,position:{...last}};}
   if(isWater(p.x,p.z)&&!this.isFrozenAt(p)){s.position=last;this._tutorial();return {type:'blocked',reason:'water',position:{...last}};}
   const obstacle=obstacleAt(p);if(obstacle&&!this.isObstacleOpen(obstacle.id)){s.position=last;return {type:'blocked',reason:'obstacle',obstacle:obstacle.id,position:{...last}};}
   if(s.chapter===4&&!s.chapterMechanics.frostComplete){
    const r=RUIN_ROOMS[3],dx=p.x-r.x,dz=p.z-r.z,lx=dx*r.dz-dz*r.dx,lz=dx*r.dx+dz*r.dz;
    const inLane=Math.abs(lx-r.portals[0].x)<=r.portals[0].halfWidth;
    if(!inLane||s.nodeSeasons['ch4-node0']!==3)s.chapterMechanics.frostEntrySeen=false;
    else if(lz<=r.frontZ-.65)s.chapterMechanics.frostEntrySeen=true;
    else if(s.chapterMechanics.frostEntrySeen&&lz>r.frontZ+.9&&!s.chapterMechanics.frostCrossed){s.chapterMechanics.frostCrossed=true;this._event({type:'mechanic-progress',chapter:4,mechanicAdvanced:true,mechanic:this.getChapterMechanic(4)});}
   }
   last=p;if(!isWater(p.x,p.z)&&!obstacle)s.safe={...p};
  }
  s.position={x,z};this._tutorial();return {type:'moved',position:{...s.position}};
 }
 _tutorial(){const s=this.state;if(s.chapter===0&&s.tutorialStep<3&&distance(s.position,TUTORIAL_STONES[s.tutorialStep])<1.8){s.tutorialStep++;this._event({type:'tutorial',step:s.tutorialStep});}}
 isChapterSolved(chapter=this.state.chapter){if(chapter===0)return this.state.tutorialStep===3;if(chapter===6)return this.state.chapter===6&&this.state.heartwoodGrown;return this._mechanicComplete(chapter);}
 getCompletion(chapter=this.state.chapter){if(chapter===0)return this.state.tutorialStep/3;if(chapter===6)return this.isChapterSolved(6)?1:0;const m=this.getChapterMechanic(chapter);return m.step/m.total;}
 getRequiredSeason(id){const n=nodeMap.get(id);if(!n)return -1;if(n.chapter===3&&n.index===0)return this.state.chapterMechanics.releaseStep>=2?0:2;return n.memory?Math.min(this.state.sequence[id]||0,2):n.requiredSeason;}
 getMechanicTarget(ch=this.state.chapter){
  if(this._mechanicComplete(ch))return null;const s=this.state;
  if(ch===1)return nodeMap.get('ch1-node0');
  if(ch===2)return nodeMap.get(s.nodeSeasons['ch2-node0']!==1?'ch2-node0':'ch2-node1');
  if(ch===3)return nodeMap.get(this.state.chapterMechanics.releaseStep===1?'ch3-node1':'ch3-node0');
  if(ch===4)return nodeMap.get(s.chapterMechanics.frostCrossed?'ch4-node1':'ch4-node0');
  if(ch===5){if(!s.solved.includes('ch5-node0'))return nodeMap.get('ch5-node0');return NODES.find(n=>n.chapter===5&&n.index>0&&s.nodeSeasons[n.id]!==n.requiredSeason)||null;}
  return null;
 }
 getCryptProgress(){let count=0;for(const n of CRYPT_SEALS){if(!this.state.cryptSealSolved.includes(n.id))break;count++;}return count;}
 isCryptSolved(){return CRYPT_SEALS.every(n=>this.state.cryptSealSolved.includes(n.id));}
 cryptHint(){const s=this.state;return s.cryptWaterRestored?'Water runs through the old courtyard again. The seed rests.':this.isCryptSolved()?'Water has reached the seed. Press E to release the last valve.':`The seed is dry. Water has not yet reached this chamber.\nWater mechanisms restored: ${s.cryptSealSolved.length}/4.\nYour lantern changes only what its light touches. Read the old waterworks around you.`;}
 chooseKeeperMemory(choice){
  const s=this.state;if(s.phase!=='playing'||s.completed)return noop('paused');
  if(!s.bellGardenRung||!this.isNearBell())return noop('not-at-memory');
  if(s.keeperMemory!=='unmade')return noop('already-chosen');
  if(choice!=='carry'&&choice!=='garden')return noop('invalid-choice');
  s.keeperMemory=choice;if(choice==='garden')s.batteryItems=Math.min(2147483647,s.batteryItems+1);
  return this._event({type:'memory-chosen',choice,rewardCells:choice==='garden'?1:0,text:choice==='carry'?'You take the mended seed-case. At the oldest tree, press E to plant it before waking the shoot.':'You leave the seed-case with the garden. A spare battery cell beneath it is yours to carry.'});
 }
 isNearBell(){return !this.state.inCrypt&&distance(this.state.position,BELL_GARDEN)<=BELL_GARDEN.interactRadius;}
 canRingBell(){return this.isNearBell()&&this.state.cryptWaterRestored&&this.state.bellGardenBloomed&&!this.state.bellGardenRung;}
 canReadCryptRelic(){return this.state.inCrypt&&!this.state.cryptRelicCollected&&distance(this.state.position,ruinLocalPoint(CRYPT.room,CRYPT.relicLocal.x,CRYPT.relicLocal.z))<1.8;}
 nearbyObservation(){
  const s=this.state;
  if(s.inCrypt||s.chapter<1||s.chapter>5||this.isChapterSolved())return null;
  let closest=null,limit=2.7;
  for(const node of NODES){
   if(node.chapter!==s.chapter||(node.optional&&s.chapter!==5))continue;
   const d=distance(s.position,node);
   if(d<limit){closest=node;limit=d;}
  }
  return closest?readRuinMechanism(s,closest):null;
 }
 interact(){
  const s=this.state;if(s.phase!=='playing'||s.completed)return noop('paused');
  if(this.isNearBell()){
   if(s.bellGardenRung){if(s.keeperMemory==='unmade')return this._event({type:'memory-choice',title:'The mended seed-case',text:(s.bellSeedHarvested?'':'A spray of closed pods hangs left of the bell. One has a copper seam, packed tight with silk. It will split when the leaves turn.\n\n')+'Beneath the bell lies a small copper seed-case, closed with three crooked rivets. Inside is a folded line: \"If I cannot walk beside you, let something I tended take root where you go. Or leave it here, so another traveler knows they were expected.\"\n\nYou can carry this memory to the oldest tree, or leave it with the garden.'});if(!s.bellSeedHarvested)return this._event({type:'hint',reason:'already-rung',text:'A spray of seed pods hangs left of the bell. The keeper has wired a spare cell among the stems. Autumn opens the husks and lets it fall.'});return noop('already-rung');}
   if(!s.cryptWaterRestored)return this._event({type:'hint',text:'The bell hangs low over dry roots. The old watercourse has fallen quiet.'});
   if(!s.bellGardenBloomed)return this._event({type:'hint',text:'Water touches the roots, but the branch still bows. Closed flower buds sleep beneath the bell.'});
   s.bellGardenRung=true;return this._event({type:'bell-rung',text:BELL_LETTER,letterTitle:'The Bell Garden'});
  }
  if(s.inCrypt){
   if(!this.canReadCryptRelic())return noop(s.cryptRelicCollected?'already-read':'too-far');
   if(!this.isCryptSolved())return this._event({type:'hint',text:this.cryptHint()});
   s.cryptRelicCollected=true;s.cryptWaterRestored=true;s.batteryItems=Math.min(2147483647,s.batteryItems+2);
   return this._event({type:'crypt-relic',waterRestored:true,rewardCells:2,text:'A copper mending band holds the old valve together. Three rivets, set a little crooked; even here, you recognise the keeper’s hand.\n\nThe seed releases the valve. Water runs beneath the stair, through the courtyard and back into the forest. What was left below these stones was not a treasure to hold. It was a way for life to return.'});
  }
  const observation=this.nearbyObservation();
  if(observation)return this._event({type:'hint',...observation});
  if(distance(s.position,CHAPTERS[s.chapter])>3.8)return noop('too-far');
  if(s.chapter===6&&s.keeperMemory==='carry'){s.keeperMemory='planted';s.battery=Math.min(180,s.battery+60);return this._event({type:'memory-planted',text:'You set the seed-case among the roots. Its old warmth reaches the lantern. Now shine Spring on the shoot.',restoredSeconds:60});}
  if(!this.isChapterSolved())return this._event({type:'hint',text:this.hint()});
  if(s.chapter===6){s.completed=true;s.phase='ending';return this._event({type:'ending',...getEndingStory(s)});}
  const chapter=s.chapter++;if(chapter===1)s.cryptOpen=true;if(s.assist)s.batteryItems=Math.min(2147483647,s.batteryItems+1);return this._event({type:'chapter-complete',chapter,next:s.chapter,secretOpened:chapter===1,rewardCells:s.assist?1:0,title:KEEPER_LETTERS[chapter].title,text:KEEPER_LETTERS[chapter].body});
 }
 tryInteract(){return this.interact();}
 collectSupply(){if(this.state.batteryItems>=2147483647)return noop('inventory-full');this.state.batteryItems++;return this._event({type:'supply-collected',count:this.state.batteryItems});}
 rechargeFromSupply(){return this.collectSupply();}
 useBattery(){const s=this.state;if(s.batteryItems<=0)return noop('empty-inventory');if(s.battery>=180)return noop('battery-full');s.batteryItems--;s.battery=Math.min(180,s.battery+60);return this._event({type:'battery-used',battery:s.battery,count:s.batteryItems});}
 guidance({assisted=this.state.assist,mainTrail=false}={}){
  const s=this.state,ch=CHAPTERS[s.chapter];
  let target={x:ch.x,z:ch.z,y:1.1},place=ch.name,action='Explore the ruins. Your lantern changes what it touches.',requiredSeason=null,requiredKey=null,stage='explore';
  const aim=(p,name,verb,season=null,label='travel')=>{target={x:p.x,z:p.z,y:p.y??1.1};place=name;action=verb;requiredSeason=season;requiredKey=season==null?null:season+1;stage=label;};
  if(s.chapter===0){
   const stone=s.tutorialStep<3?TUTORIAL_STONES[s.tutorialStep]:ch;
   if(s.tutorialStep===2){
    const p=s.position, landing=TUTORIAL_STONES[2];
    const dx=landing.x-p.x,dz=landing.z-p.z,length=Math.max(.01,Math.hypot(dx,dz));
    const ahead=Math.min(2.2,length);
    const z=p.z+dz/length*ahead, middle=riverX(z);
    const east=middle+RIVER_HALF_WIDTH,west=middle-RIVER_HALF_WIDTH;
    if(p.x>=riverX(p.z)+RIVER_HALF_WIDTH-.55){
     aim(landing,'The far bank','Step onto the bank and walk to the amber stone.',null,'bank');
    }else{
     const patch={x:Math.min(east-.18,Math.max(west+.38,p.x+dx/length*ahead)),z,y:0};
     let instruction='Shine Winter on the marked water to start an ice path.';
     if(!s.lanternOn)instruction=s.battery>0?'Press F to light your lantern, then aim at the water.':'Open your bag with Tab and use a battery cell.';
     else if(s.season!==3)instruction='Press 4 for Winter, then shine on the marked water.';
     else if(this.isFrozenAt(patch))instruction='Walk forward on the ice. Keep your light low to freeze the next step.';
     aim(patch,'The first crossing',instruction,3,'river-ice');
    }
   }else{
    const instruction=s.tutorialStep===0?'Walk to the glowing moss stone. WASD moves; the mouse looks.':
     s.tutorialStep===1?'Walk to the next glowing stone beside the stream.':'Press E beside the far-bank letter-stone.';
    aim(stone,'The first crossing',instruction,null,'tutorial');
   }
  }else if(assisted){
   if(s.inCrypt){
    if(s.cryptWaterRestored||mainTrail){
     const q=cryptCoordinates(s.position),top=q.z<1.8;
     aim({...ruinLocalPoint(CRYPT.room,3.4,top?-3.6:1.65),y:top?.6:CRYPT.floorY+1.2},'The stair to daylight','Walk up the stone stairs to return to the courtyard. You can revisit the waterworks later.',null,'crypt-exit');
    }else{
     const next=CRYPT_SEALS.find(n=>!s.cryptSealSolved.includes(n.id));
     if(next)aim(next,next.name,`Waterworks ${s.cryptSealSolved.length}/4. Press ${next.requiredSeason+1} (${SEASONS[next.requiredSeason]}) and aim at this mechanism.`,next.requiredSeason,'crypt-mechanism');
     else aim({...ruinLocalPoint(CRYPT.room,CRYPT.relicLocal.x,CRYPT.relicLocal.z),y:-2.43},'The seed valve','Step beside the pedestal and press E to release the watercourse.',null,'crypt-release');
    }
   }else if(s.chapter===6){
    if(s.keeperMemory==='carry')aim({...FINAL_TREE,y:.3},'A place for the memory','Step beside the shoot and press E to plant the keeper’s seed-case. Then shine Spring on it.',null,'memory-plant');
    else if(!s.heartwoodGrown)aim(FINAL_TREE,'The waiting shoot','Press 1 (Spring). Keep F lantern ON and shine on the small shoot to grow the oldest tree.',0,'heartwood-grow');
    else aim({...FINAL_TREE,y:1.4},'The oldest tree','Step back to the grown tree and press E to leave the lantern for the next traveler.',null,'heartwood-return');
   }else if(!mainTrail&&s.cryptWaterRestored&&(!s.bellGardenRung||s.keeperMemory==='unmade')&&distance(s.position,BELL_GARDEN)<5){
    aim(BELL_GARDEN,'The Bell Garden',s.bellGardenRung?'Optional: press E to read the copper seed-case. Choose where this memory will stay, or continue your journey.':s.bellGardenBloomed?'Step close and press E to ring the garden bell.':'Press 1 (Spring) and shine on the roots beneath the sleeping bell.',s.bellGardenBloomed?null:0,'bell-garden');
   }else{
    const room=RUIN_ROOMS[s.chapter-1],dx=s.position.x-room.x,dz=s.position.z-room.z;
    const localX=dx*room.dz-dz*room.dx,localZ=dx*room.dx+dz*room.dz;
    const entrances=NODES.filter(n=>n.chapter===s.chapter&&!n.optional);
    const opened=entrances.filter(n=>this.isObstacleOpen(n.id));
    const pending=this.getMechanicTarget(s.chapter),mechanic=this.getChapterMechanic(s.chapter);
    const selected=opened.length?opened.slice().sort((a,b)=>distance(s.position,a)-distance(s.position,b))[0]:pending?.index<2?pending:entrances[0];
    const portalX=room.portals[selected.index].x;
    const inside=Math.abs(localX)<room.halfWidth-.55&&localZ>room.frontZ+.8&&localZ<room.backZ+.1;
    const aimHeight=n=>{const kind=OBSTACLES.find(o=>o.id===n.id)?.kind;return kind==='flooded-path'?.15:kind==='snowdrift'?.32:.76;};
    const instruction=target=>{
     const season=this.getRequiredSeason(target.id),key=season+1;
     if(s.chapter===1)return 'First lesson: press 1 (Spring) and light the root intake. Its new growth opens the gate.';
     if(s.chapter===2)return `Balance ${mechanic.step}/2: press ${key} (${SEASONS[season]}) on this channel. Keep the left channel in Summer and the right in Spring together.`;
     if(s.chapter===3)return `Release and regrow ${mechanic.step}/3: press ${key} (${SEASONS[season]}) on this mechanism. Follow left Autumn, right Winter, then left Spring.`;
     if(s.chapter===4)return s.chapterMechanics.frostCrossed?'You crossed the ice. From inside, press 2 (Summer) and light the right sluice to release the water.':'Press 4 (Winter) on the left channel, then walk across its frozen threshold.';
     return target.memory?`Growing memory ${s.sequence[target.id]||0}/3: press ${key} (${SEASONS[season]}) on this same tree.`:`Root seal ${target.index}/4: press ${key} (${SEASONS[season]}) here. Keep all four roots in their own seasons.`;
    };
    if(inside&&mechanic.complete)aim(ch,'The keeper’s letter-stone','Walk beside the moss letter-stone and press E to read the next letter.',null,'letter');
    else if(s.chapter===4&&opened.length&&!s.chapterMechanics.frostCrossed)aim({...ruinLocalPoint(room,room.portals[0].x,room.frontZ+1.3),y:.3},'The frozen threshold','Walk forward across the ice and pass fully through the left doorway. Then warm the right sluice from inside.',null,'cross-ice');
    else if(pending&&(inside||(s.chapter===4&&s.chapterMechanics.frostCrossed&&Math.abs(localX)<room.halfWidth&&localZ>room.frontZ-2.1&&localZ<room.backZ)))aim({...pending,y:aimHeight(pending)},mechanic.name,instruction(pending),this.getRequiredSeason(pending.id),'mechanism');
    else if(Math.abs(localX)>room.halfWidth-.4&&localZ>room.frontZ-1.2){
     aim(ruinLocalPoint(room,Math.sign(localX||1)*(room.halfWidth+1.4),room.frontZ-2.2),'Around the courtyard wall','Follow the outside wall around to the front entrance.',null,'approach');
    }else if(localZ>room.backZ+.1){
     aim(ruinLocalPoint(room,(localX>=0?1:-1)*(room.halfWidth+1.4),room.backZ+1.4),'Outside the courtyard','Walk around the rear corner toward the front entrance.',null,'approach');
    }else if(opened.length){

     aim({...ruinLocalPoint(room,portalX,room.frontZ+1.65),y:.8},'The open passage','Walk through this open doorway. Continue the mechanism inside, or read the letter when it is complete.',null,'entry');
    }else{
     const season=this.getRequiredSeason(selected.id);
     aim({...selected,y:aimHeight(selected)},mechanic.name,instruction(selected),season,'door');
    }
   }
  }else if(s.inCrypt){target={...s.position,y:CRYPT.floorY+1.3};place='The Buried Waterworks';action=this.cryptHint();}
  else if(s.chapter===6){action=s.heartwoodGrown?'The lantern can rest beneath this tree. E: leave it for another traveler.':'A small shoot waits within the sanctuary.';}
  // Read a letter, then leave its courtyard through the unlocked rear opening.
  // Pointing straight at the next region could otherwise lead through a side wall.
  if(assisted&&!s.inCrypt&&s.chapter>=2){
   const previous=RUIN_ROOMS[s.chapter-2];
   if(previous){const dx=s.position.x-previous.x,dz=s.position.z-previous.z;
    const x=dx*previous.dz-dz*previous.dx,z=dx*previous.dx+dz*previous.dz;
    if(Math.abs(x)<previous.halfWidth+.18&&z>previous.frontZ+.3&&z<previous.backZ+.4)
     aim(ruinLocalPoint(previous,0,previous.backZ+1.4),'The open rear arch','Walk through the open rear arch to continue to the next clearing.',null,'courtyard-exit');
   }
  }
  if(assisted&&!s.inCrypt&&s.chapter>0){
   const room=RUIN_ROOMS[s.chapter-1];
   const node=(stage==='door'||stage==='mechanism')&&NODES.find(n=>n.chapter===s.chapter&&n.x===target.x&&n.z===target.z);
   let destination=target,occluded=false;
   if(node){
    occluded=!visibleMechanism(this,s.position,node,room);
    const localZ=(s.position.x-room.x)*room.dx+(s.position.z-room.z)*room.dz;
    if(node.index<2){
     const warmingFromCourt=node.chapter===4&&node.index===1&&s.chapterMechanics.frostCrossed;
     const inside=warmingFromCourt||localZ>room.frontZ+.4;
     if(warmingFromCourt){
      const localX=(s.position.x-room.x)*room.dz-(s.position.z-room.z)*room.dx;
      if(localZ<room.frontZ+1.45||Math.abs(localX-room.portals[1].x)>1.55)occluded=true;
     }
     destination=ruinLocalPoint(room,room.portals[node.index].x,room.frontZ+(inside?2.55:-2.55));
    }else if(occluded){
     const offsets=[[0,-2.2],[0,2.2],[-2.2,0],[2.2,0]];
     const spots=offsets.map(([x,z])=>({x:node.x+room.dz*x+room.dx*z,z:node.z-room.dx*x+room.dz*z}))
      .filter(p=>!ruinWallAt(p,w=>this.isRuinWallBlocking(w))&&!obstacleAt(p)&&visibleMechanism(this,p,node,room))
      .sort((a,b)=>distance(a,s.position)-distance(b,s.position));
     destination=spots[0]||target;
    }
   }
   if(occluded||!node||distance(s.position,target)>6){
    const waypoint=trailDetour(this,s.position,destination);
    if(waypoint||occluded){
     const season=occluded?requiredSeason:null;
     aim(waypoint||destination,occluded?'A clear view of the mechanism':'The woodland path',occluded?'Press Space to face the clear spot beside the stonework. Walk there for an open line to the mechanism.':'Follow the path around the wall. The lantern guide will turn toward the next opening.',season,'approach');
    }
   }
  }
  if(assisted&&s.battery<=0){
   if(s.batteryItems>0)action='Tab: open your bag and use a battery cell. Close the bag, then press F to light the lantern.';
   else if(s.inCrypt){const q=cryptCoordinates(s.position),top=q.z<1.8;aim({...ruinLocalPoint(CRYPT.room,3.4,top?-3.6:1.65),y:top?.6:CRYPT.floorY+1.2},'A supply in the courtyard','Your bag is empty. Walk up the stairs and collect a landed supply parcel in the courtyard.',null,'supply');}
   else action='Your lantern and bag are empty. Walk close to a landed supply parcel nearby to collect a cell, then use it in Tab.';
  }
  else if(assisted&&!s.lanternOn&&requiredSeason!=null)action='Press F to light the lantern. '+action;
  target.groundY=getPlayerElevation(s,target);
  return {target,place,action,progress:s.inCrypt?s.cryptSealSolved.length/4:this.getCompletion(),requiredSeason,requiredKey,distance:distance(s.position,target),stage};
 }
 getGuide(){return this.guidance();}
 hint(){const g=this.guidance();return `${g.place} · ${Math.ceil(g.distance)}m\n${g.action}\n\nSpace: face the next target · R: select its season\nWASD: walk · 1–4: seasons · F: lantern · E: interact · Tab: bag.\nGuided journey can be turned off in Settings.`;}
}
