/** Deterministic gameplay, in metres. No rendering, storage, clock or random dependencies. */
export const SEASONS = Object.freeze(['Spring', 'Summer', 'Autumn', 'Winter']);
export const START = Object.freeze({x:7.8,z:28});
export const BOUNDS = Object.freeze({minX:-35,maxX:120,minZ:-65,maxZ:150});
export const RIVER_HALF_WIDTH = 6;
export const ICE_RADIUS = 2.6;
export const LIGHT_RADIUS = 2.6;
export const riverX = z => 13 + 11*Math.sin(z/51) + 2.6*Math.sin(z/17.5);
export const isWater = (x,z) => Math.abs(x-riverX(z)) < RIVER_HALF_WIDTH;
const positions=[[31.5,28],[41,40],[56,52],[70,65],[61,82],[42,73],[34,48]];
const places=['The First Bank','The Root Nursery','The Sunward Grove','The Thorn Hollow','The Frost Terrace','The Memory Orchard','The Oldest Tree'];
const hints=[
 'Follow the amber stones. Press 4 and light the stream; only winter ice can carry you.',
 'Just beyond the far bank, follow the path northeast to the root nursery. Flowers and a fallen leaf mark its bindings.',
 'Eastward, curled vines shelter suns and one small flower. Read each carving.',
 'Northeast of the sunward grove, fallen leaves surround a pale snow flower.',
 'Follow the path northwest to the frost terrace. Snow flowers flank a sheltered sun at the old sluice.',
 'West of the terrace, one tree remembers growing up. Four roots hold a circle of seasons.',
 'Return south to the oldest tree in the first clearing. Give the borrowed light back.'
];
export const CHAPTERS=Object.freeze(positions.map(([x,z],id)=>Object.freeze({id,x,z,name:places[id],hint:hints[id]})));
const required=[[0,2,0],[1,0,1],[2,3,2],[3,1,3]];
const nodes=[];
for(let chapter=1;chapter<=5;chapter++){
 const count=chapter===5?5:3;
 for(let i=0;i<count;i++){
  let {x,z}=CHAPTERS[chapter];
  if(chapter===5&&i>0){const a=i*Math.PI/2;x+=Math.cos(a)*7.6;z+=Math.sin(a)*7.6;}
  else if(chapter!==5){x+=(i-1)*4.2;z+=-4.2-Math.abs(i-1)*1.1;}
  // Physical obstacles lie across the approach to each clearing, rather than symbol trees.
  const prev=CHAPTERS[chapter-1],dest=CHAPTERS[chapter],t=(i+1)/(count+1);
  x=prev.x+(dest.x-prev.x)*t;z=prev.z+(dest.z-prev.z)*t;
  nodes.push(Object.freeze({id:`ch${chapter}-node${i}`,chapter,index:i,x,z,requiredSeason:chapter===5?(i===0?-1:i-1):required[chapter-1][i],memory:chapter===5&&i===0}));
 }
}
export const NODES=Object.freeze(nodes);
export const TUTORIAL_STONES=Object.freeze([{x:9,z:24.5},{x:riverX(28)-9.2,z:28},{x:31.5,z:28}].map(Object.freeze));
export const OBSTACLES=Object.freeze(NODES.map(n=>{const a=CHAPTERS[n.chapter-1],b=CHAPTERS[n.chapter],len=Math.hypot(b.x-a.x,b.z-a.z);return Object.freeze({...n,kind:n.memory?'memory-roots':n.requiredSeason===0?'root-bridge':n.requiredSeason===1?'snowdrift':n.requiredSeason===2?'thorns':'flooded-path',dx:(b.x-a.x)/len,dz:(b.z-a.z)/len,halfWidth:4.2,halfDepth:.65});}));
export const obstacleAt=p=>OBSTACLES.find(o=>Math.abs((p.x-o.x)*o.dx+(p.z-o.z)*o.dz)<o.halfDepth&&Math.abs(-(p.x-o.x)*o.dz+(p.z-o.z)*o.dx)<o.halfWidth);
const nodeMap=new Map(NODES.map(n=>[n.id,n]));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=(n,fallback)=>typeof n==='number'&&Number.isFinite(n)?n:fallback;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const integer=(n,a,b,fallback)=>Number.isInteger(n)?clamp(n,a,b):fallback;
const point=(p,fallback)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=BOUNDS.minX&&p.x<=BOUNDS.maxX&&p.z>=BOUNDS.minZ&&p.z<=BOUNDS.maxZ?{x:p.x,z:p.z}:fallback===null?null:{...fallback};
const noop=reason=>({type:'noop',reason});
function fresh(assist=true){
 return {version:1,layoutVersion:2,assist,chapter:0,age:15,generation:1,battery:180,batteryItems:assist?2:0,lanternOn:true,season:0,cycleStep:0,phase:'playing',position:{...START},safe:{...START},solved:[],sequence:{},tutorialStep:0,graves:[],ice:[],vegetation:[],nodeSeasons:Object.fromEntries(NODES.map(n=>[n.id,n.memory?3:(n.requiredSeason+2)%4])),completed:false};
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
 if(Array.isArray(input.graves))for(const g of input.graves){if(!g||!Number.isFinite(g.x)||!Number.isFinite(g.z))continue;const p=point(g,null);if(p)s.graves.push({...p,generation:integer(g.generation,1,2147483647,1),age:60});}
 if(Array.isArray(input.ice))for(const v of input.ice.slice(-2000)){if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z)||!Number.isInteger(v.season)||v.season<0||v.season>3)continue;const p=point(v,null);if(p)s.ice.push({...p,season:v.season,radius:ICE_RADIUS});}
 if(Array.isArray(input.vegetation))for(const v of input.vegetation.slice(-2000)){if(!v||!Number.isInteger(v.season)||v.season<0||v.season>3)continue;const p=point(v,null);if(p)s.vegetation.push({...p,season:v.season,radius:LIGHT_RADIUS});}
 s.completed=input.completed===true&&s.chapter===6&&NODES.every(n=>s.solved.includes(n.id));
 s.phase=s.completed?'ending':['playing','title','opening','paused','inventory'].includes(input.phase)?input.phase:'playing';
 // Keep all progress and exact grave positions; relocate only the traveler when
 // upgrading the former long route. Chapter zero resumes on the correct side of its completed crossing.
 if(input.layoutVersion!==2){const at=s.chapter===0?(s.tutorialStep>=3?CHAPTERS[0]:s.tutorialStep===2?TUTORIAL_STONES[1]:START):CHAPTERS[s.chapter];s.position={x:at.x,z:at.z};s.safe={...s.position};}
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
 isObstacleOpen(id){const n=nodeMap.get(id);if(!n)return false;if(n.memory)return this.state.solved.includes(id);const season=this.state.nodeSeasons[id];return n.requiredSeason===0?(season===0||season===1):n.requiredSeason===1?(season===0||season===1):season===n.requiredSeason;}
 waterSeasonAt(p){for(let i=this.state.ice.length-1;i>=0;i--){const v=this.state.ice[i];if(distance(p,v)<=(v.radius??ICE_RADIUS))return v.season;}return 0;}
 isFrozenAt(x,z){const p=typeof x==='object'?x:{x,z};return isWater(p.x,p.z)&&this.waterSeasonAt(p)===3;}
 _recoverIfThawed(){const s=this.state;if((isWater(s.position.x,s.position.z)&&!this.isFrozenAt(s.position))||(obstacleAt(s.position)&&!this.isObstacleOpen(obstacleAt(s.position).id))){s.position={...s.safe};return true;}return false;}
 _seasonCycle(season){
  const s=this.state;
  if(season===(s.cycleStep+1)%4){s.cycleStep=season;if(season===0){s.age++;if(s.age>=60)return this._rebirth();return {type:'birthday',age:s.age};}}
  else if(season!==s.cycleStep)s.cycleStep=0;
  return null;
 }
 _rebirth(){
  const old=this.state,grave={...old.position,generation:old.generation,age:60};
  const next=fresh(old.assist);next.graves=[...old.graves,grave];next.generation=old.generation+1;this.state=next;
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
 applySeason(targetId,at){
  const s=this.state;if(s.phase!=='playing'||s.completed)return noop('paused');
  if(!s.lanternOn||s.battery<=0)return noop('lantern-off');
  let node=null,appliedPoint=null;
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
   if(s.nodeSeasons[targetId]===s.season)return noop('same-season');
   s.nodeSeasons[targetId]=s.season;appliedPoint=point(at,node);
   if(!s.solved.includes(targetId)){
    if(node.memory){let next=s.sequence[targetId]||0;next=s.season===next?next+1:s.season===0?1:0;s.sequence[targetId]=next;if(next===3)s.solved.push(targetId);}
    else if(this.isObstacleOpen(targetId))s.solved.push(targetId);
   }
  }
  this._recordVegetation(appliedPoint);
  // Death records the exact spot before a thaw can return the traveler to land.
  const cycleEvent=this._seasonCycle(s.season);if(cycleEvent?.type==='rebirth')return this._event(cycleEvent);
  const recovered=this._recoverIfThawed();
  return this._event({type:'season-applied',target:targetId,season:s.season,solved:!!node&&s.solved.includes(node.id),recovered,age:s.age,birthday:cycleEvent?.type==='birthday'});
 }
 tryMove(x,z){
  const s=this.state;if(s.phase!=='playing'||s.completed)return noop('paused');
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<BOUNDS.minX||x>BOUNDS.maxX||z<BOUNDS.minZ||z>BOUNDS.maxZ)return {type:'blocked',reason:'bounds'};
  const old=s.position,steps=Math.max(1,Math.ceil(distance(old,{x,z})/.25));
  let last={...old};
  for(let i=1;i<=steps;i++){
   const p={x:old.x+(x-old.x)*i/steps,z:old.z+(z-old.z)*i/steps};
   if(isWater(p.x,p.z)&&!this.isFrozenAt(p)){s.position=last;this._tutorial();return {type:'blocked',reason:'water',position:{...last}};}
   const obstacle=obstacleAt(p);if(obstacle&&!this.isObstacleOpen(obstacle.id)){s.position=last;return {type:'blocked',reason:'obstacle',obstacle:obstacle.id,position:{...last}};}
   last=p;if(!isWater(p.x,p.z)&&!obstacle)s.safe={...p};
  }
  s.position={x,z};this._tutorial();return {type:'moved',position:{...s.position}};
 }
 _tutorial(){const s=this.state;if(s.chapter===0&&s.tutorialStep<3&&distance(s.position,TUTORIAL_STONES[s.tutorialStep])<1.8){s.tutorialStep++;this._event({type:'tutorial',step:s.tutorialStep});}}
 isChapterSolved(chapter=this.state.chapter){if(chapter===0)return this.state.tutorialStep===3;if(chapter===6)return this.state.chapter===6&&NODES.every(n=>this.state.solved.includes(n.id));const list=NODES.filter(n=>n.chapter===chapter);return list.length>0&&list.every(n=>this.isObstacleOpen(n.id));}
 getCompletion(chapter=this.state.chapter){if(chapter===0)return this.state.tutorialStep/3;if(chapter===6)return this.isChapterSolved(6)?1:0;const list=NODES.filter(n=>n.chapter===chapter);return list.length?list.filter(n=>this.state.solved.includes(n.id)).length/list.length:0;}
 getRequiredSeason(id){const n=nodeMap.get(id);return n?n.memory?Math.min(this.state.sequence[id]||0,2):n.requiredSeason:-1;}
 interact(){
  const s=this.state;if(s.phase!=='playing'||s.completed)return noop('paused');
  if(distance(s.position,CHAPTERS[s.chapter])>3.8)return noop('too-far');
  if(!this.isChapterSolved())return this._event({type:'hint',text:this.hint()});
  if(s.chapter===6){s.completed=true;s.phase='ending';return this._event({type:'ending'});}
  const chapter=s.chapter++;if(s.assist)s.batteryItems=Math.min(2147483647,s.batteryItems+1);return this._event({type:'chapter-complete',chapter,next:s.chapter,rewardCells:s.assist?1:0,text:CHAPTERS[s.chapter].hint});
 }
 tryInteract(){return this.interact();}
 collectSupply(){if(this.state.batteryItems>=2147483647)return noop('inventory-full');this.state.batteryItems++;return this._event({type:'supply-collected',count:this.state.batteryItems});}
 rechargeFromSupply(){return this.collectSupply();}
 useBattery(){const s=this.state;if(s.batteryItems<=0)return noop('empty-inventory');if(s.battery>=180)return noop('battery-full');s.batteryItems--;s.battery=Math.min(180,s.battery+60);return this._event({type:'battery-used',battery:s.battery,count:s.batteryItems});}
 guidance(){
  const s=this.state,ch=CHAPTERS[s.chapter];let target={x:ch.x,z:ch.z},place=ch.name,action=ch.hint,requiredSeason=null,requiredKey=null;
  const list=NODES.filter(n=>n.chapter===s.chapter),done=list.filter(n=>s.solved.includes(n.id)).length;
  if(s.chapter===0){target=s.tutorialStep<3?{...TUTORIAL_STONES[s.tutorialStep]}:target;action=['WASD: walk to the first glowing moss stone. Mouse: look.','Walk to the next glowing stone beside the stream. Stay on dry land.','4: Winter. F: lantern on. Aim at the stream; cross only frozen water to the far stone.','Press E beside the far-bank stone to read the keeper\'s letter.'][s.tutorialStep];}
  else {place=ch.name;action='Explore the forest. Watch how living roots, thorns, snow and water respond to your lantern.';}
  if(s.chapter===0&&s.tutorialStep===2){requiredSeason=3;requiredKey=4;}
  return {target,place,action,progress:this.getCompletion(),requiredSeason,requiredKey,distance:distance(s.position,target)};
 }
 getGuide(){return this.guidance();}
 hint(){const g=this.guidance();if(this.state.chapter>0)return 'Read the landscape. Your lantern changes only the place it touches. 1–4: seasons · F: lantern · E: read nearby letters · Tab: bag.';return `${g.place} · ${Math.ceil(g.distance)}m\n${g.action}\n\n${CHAPTERS[this.state.chapter].hint}\n\n1 Spring / 2 Summer / 3 Autumn / 4 Winter. F: lantern. Aim at a tree or water; no click needed. Solve every carving, then E at the letter-stone. Tab: bag; use a cell for 60 seconds.`;}
}
