import {floorRise,race,local as millLocal} from './terrace-height.js';
import {courtAprons} from './court-aprons.js';
import {trailDetour,visibleMechanism} from './trail-navigation.js';
import {readRuinMechanism} from './ruin-observations.js';
/** Deterministic gameplay, in metres. No rendering, storage, clock or random dependencies. */
export const SEASONS = Object.freeze(['Spring', 'Summer', 'Autumn', 'Winter']);
export const START = Object.freeze({x:7.8,z:28});
export const BOUNDS = Object.freeze({minX:-35,maxX:120,minZ:-65,maxZ:150});
export const RIVER_HALF_WIDTH = 6;
export const ICE_RADIUS = 2.6; // Legacy save footprint
export const WATER_CAST_RADIUS = 4.45;
export const FREEZE_SECONDS = 1.15;
const iceAge=v=>Number.isFinite(v)?Math.max(0,Math.min(FREEZE_SECONDS,v)):FREEZE_SECONDS;
// The stream and movement queries share the same contour. Preserve a wide
// cross-current spine while letting broken ice fingers follow the current.
export function iceDistance(x,z,mark){
 const r=mark.radius??ICE_RADIUS,dx=x-mark.x,dz=z-mark.z;
 if(Math.abs(dx)>r||Math.abs(dz)>r)return Infinity;
 const u=dx/r,v=dz/r;
 const seed=mark.x*.83+mark.z*1.32;
 const flow=v-u*(.18*Math.sin(seed)+.09*Math.cos(5*u+seed));
 const warp=1.28*Math.sin(4*u+seed)+.45*Math.sin(9*v+seed);
 const teeth=.11*Math.sin(8*u+3*flow+seed+warp)+.066*Math.sin(17*u-5*flow+warp)+.039*Math.cos(39*u+seed+warp);
 const width=.72+teeth+.095*Math.sin(6*u+Math.sign(flow)*2+seed);
 const across=u*(1.056+.033*Math.sin(v*17+seed)+.042*Math.sin(v*7));
 const along=flow/Math.max(.34,width);
 return Math.max(Math.hypot(u,v),Math.pow(across**4+along**4,.25));
}
export const LIGHT_RADIUS = 2.6;
export const riverX = z => 13 + 11*Math.sin(z/51) + 2.6*Math.sin(z/17.5);
export const isWater = (x,z) => Math.abs(x-riverX(z)) < RIVER_HALF_WIDTH;
const positions=[[31.5,28],[41,40],[56,52],[70,65],[61,82],[42,73],[41,57]];
const places=['The First Bank','The Buried Gate','The Sunken Cloister','The Briar Court','The Frozen Cistern','The Archive Garden','The Heartwood Sanctuary'];
const hints=[
 'Follow the amber stones to the river. The keeper left the first letter on the far bank.',
 'From the far-bank stone, turn inland. Look for a pale root reaching toward a socket at the old gate.',
 'Leave the gate courtyard through its rear arch. Thaw the left basin, then grow the right root under the sluice. The stairs below the gate are a side trip.',
 'Beyond the cloister’s rear arch, look for the court with a briar wound round its latch.',
 'Leave the briar court by the rear arch. Look for standing water across the cistern’s left threshold.',
 'Beyond the cistern’s rear arch, find the old stock. Four cuts in one trunk remember a whole year.',
 'Leave the archive by its rear arch and circle the outer wall toward the sanctuary. Look low for a living shoot among the roots.'
];
export const CENTERS=Object.freeze(positions.map(([x,z],id)=>Object.freeze({id,x,z,name:places[id],hint:hints[id]})));
const chapterStoneRadius=3.8;
export const FINAL_TREE=Object.freeze({...CENTERS[6],id:'heartwood',y:.7,requiredSeason:0,interactRadius:7.5});
export const YEARWHEEL=Object.freeze({x:35.65,z:61.5,y:1.32,reach:3.25});
export const SEASON_ROOTS=['Spring','Summer','Autumn','Winter'].map((name,i)=>{
 const a=(i-1.5)*.59-.43;
 return {id:'season-root-'+i,name,x:FINAL_TREE.x+3.25*Math.sin(a),y:1.05,z:FINAL_TREE.z+3.25*Math.cos(a),season:i};
});
export const OTHER_WAYS=['','Autumn can strip the thorn gate on the right.','Freeze the right root, then shed the weight with Autumn at the left basin.','Winter seals the right pool. Walk the ice all the way across.','Thaw the right drift in Spring, then grow a Summer path there.','Let the right root sleep in Winter, then wake it with Spring.'];

export function ruinLocalPoint(room,x,z){return {x:room.x+room.dz*x+room.dx*z,z:room.z-room.dx*x+room.dz*z};}
export const RUIN_ROOMS=Object.freeze(CENTERS.slice(1,6).map(ch=>{const a=CENTERS[ch.id-1],length=Math.hypot(ch.x-a.x,ch.z-a.z);return Object.freeze({chapter:ch.id,x:ch.x,z:ch.z,dx:(ch.x-a.x)/length,dz:(ch.z-a.z)/length,halfWidth:6.6,frontZ:-5.5,backZ:6.6,portals:Object.freeze([{x:-2.6,halfWidth:1.5},{x:2.6,halfWidth:1.5}])});}));
// Preserve the original room transforms when a book moves. The model, planted
// memories, interaction check and guide all share the book's world coordinates.
const desks=[
 [-2.43,.67,.54,'Look under the west gallery, beside the last standing pillar.'],
 [4.29,-.72,-.83,'From the entrance, look left for a dry ledge beside the wheel.'],
 [3.57,2.82,-.95,'Take the left aisle to the chapel beyond the first arch.'],
 [-2.45,3.69,.96,'Round the low weir on your right. The book rests by the broken bank.'],
 [-2.78,4.46,.66,'Walk through the rotunda. Look behind the far columns on your right.']
];
export const CHAPTERS=Object.freeze(CENTERS.map((center,i)=>{
 const desk=desks[i-1];if(!desk)return center;
 const [x,z,turn,clue]=desk;
 return Object.freeze({...center,...ruinLocalPoint(RUIN_ROOMS[i-1],x,z),turn,clue});
}));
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
 {title:"The saw cut",body:"I had the saw a finger deep into the fallen crown when the cut came up wet and green. I put my thumb over it. A clear bead worked out round the edge.\n\nI owe you the rest of that answer. I'd pull the gate again. I'd tell you why the first time you asked.\n\nWhen you were small, you asked how I always knew it was you at the door. Two quick knocks, then one. You never waited for the third before you started laughing.\n\nThere's room on the old stone rest for your lantern. If you leave it there, turn the handle out. The next traveler may have to find it in the dark."}
].map(Object.freeze));
export const BELL_LETTER='THE BELL GARDEN\n\nThe bell hanger broke when the old arch cracked. I mended it with copper and three rivets. You know my work by now.\n\nI once thought I planted this garden to hear you coming home. I think I planted it so anyone arriving alone would know that someone had made a place for them.\n\nA chain may carry a bell without holding the traveler who hears it. Let it ring, then go where you wish.\n\n— The keeper';
export function gardenCount(state){
 return new Set((state?.garden||[]).filter(value=>value>=0)).size;
}
export function getEndingStory(state){
 const bloom=gardenCount(state)===4
  ? ' Six patches of flowers open, in the order you planted them. A winter star leans into a summer daisy. The keeper was right. The fifth season is the one they share.'
  : gardenCount(state)>0?' Among the roots you find the same flowers you left beside the letters. Someone has been tending them.':'';
 const bellGardenFound=state?.bellGardenRung===true;
 const lights=rescuedLights(state);
 const homecoming=lights===FIREFLY_SITES.length?' Seven lights rise together. For the first time, you can see the shape of the old nest in the fork of the tree.':lights?' A small gold light lifts from your shoulder and settles in the bark.':'';
 const detail=bellGardenFound
  ? 'You catch your thumbnail on the middle of the three crooked rivets. The bell hanger had the same snag. You run your thumb over it once more before letting go.'
  : 'You feel the three crooked rivets under your thumb. Behind you are paths you did not take. From one of them comes the sound of water finding a lower step.';
 const water=state?.cryptWaterRestored?' Beneath your palm the bark ticks twice, then once. You remember the roots behind the iron grille. The water you let through has beaten you here.':'';
 const keepsake=state?.keeperMemory==='planted'?' A fleck of copper shows between the roots, right where you planted it.':
  state?.keeperMemory==='garden'?' Back at the bell, the seed-case sits where you chose to leave it.':'';
 return {title:'For the next traveler',caption:'The Fifth Season  ·  Four seasons, one living tree.',bellGardenFound,
  text:'Spring flowers open beside frost. A green leaf and a copper one touch on the same branch. The fifth season was the moment you let them live together.\n\nThe hollow fills from the bottom. A drowned leaf catches against the lip. From under the stone come two knocks together, then one by itself. You kneel and tap the answer you used to give.'+'\n\n'+detail+water+keepsake+homecoming+bloom+(state?.bellSeedHarvested?' A thread of seed-silk lifts off your sleeve. It catches in the wet moss at the foot of the tree.':'')+'\n\nYou set the lantern down. Halfway out of the clearing you stop. The handle. You turn it toward the path for the next traveler, then take your hand away. The knocks go on behind you.'};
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
export const GALLERY=Object.freeze({center:3.4,halfWidth:1.04,end:8.35});
export const ROOT_DIAL=Object.freeze({...ruinLocalPoint(CRYPT.room,GALLERY.center,8.79),y:-2.06});
export function bellSolid(p){
 const dx=p.x-BELL_GARDEN.x,dz=p.z-BELL_GARDEN.z;
 const c=Math.cos(.22),s=Math.sin(.22),x=c*dx+s*dz,z=c*dz-s*dx;
 return Math.hypot(Math.abs(x)-1.46,z-.36)<.78 ||
        Math.hypot(x,z-.12)<.65;
}
export const isCryptChamber=(p,restored=false)=>{
 const q=cryptCoordinates(p);
 if(q.z>CRYPT.chamberMaxZ)return restored&&q.z<=GALLERY.end&&Math.abs(q.x-GALLERY.center)<=GALLERY.halfWidth;
 return q.x>=CRYPT.chamberMinX&&q.x<=CRYPT.chamberMaxX&&q.z>=CRYPT.chamberMinZ&&q.z<=CRYPT.chamberMaxZ;};
export function getPlayerElevation(state,p){if(!state.cryptOpen)return floorRise(RUIN_ROOMS,p,state.underRace);if(isCryptStairs(p)){const z=cryptCoordinates(p).z;return CRYPT.floorY*Math.max(0,Math.min(1,(z-CRYPT.stairMinZ)/(CRYPT.stairMaxZ-CRYPT.stairMinZ)));}return state.inCrypt&&isCryptChamber(p,state.cryptWaterRestored)?CRYPT.floorY:floorRise(RUIN_ROOMS,p,state.underRace);}
// Local half-extents keep navigation, masonry and swept movement in agreement.
// Each entry is local x,z followed by half width,half depth. Preserve the
// paired sightlines to the keeper and the narrow axial rear passage.
export const COURT_LAYOUTS=[
 // Processional gallery along the west wall, east aisle open to the stair.
 [[-3.72,-2.56,.49,.52],[-3.72,-.08,.49,.52],[-3.72,4.77,.49,.52],[-1.86,4.77,.97,.36],[-.91,2.88,1.76,.4]],
 // Split header and two low races, with a crosswalk to the left recess.
 [[-2.44,.46,.35,.89],[2.44,.46,.35,.89],[3.94,1.02,1.15,.34],[-2.44,4.74,.35,1.18],[.96,2.88,1.57,.35]],
 // Ribbed nave beyond the letter with room to walk around the side chapels.
 [[-1.63,1.48,.44,.43],[1.63,1.48,.44,.43],[-1.63,4.14,.44,.43],[1.63,4.14,.44,.43],[-4.72,-.2,1.26,.41]],
 // Opposing stepped weirs with a narrow central spillway.
 [[-4.68,-.78,1.29,.39],[4.68,-.78,1.29,.39],[-2.66,.83,.76,.39],[2.66,.83,.76,.39],[-1.49,1.61,.45,.39],[1.49,1.61,.45,.39],[0,4.04,1.38,.37]],
 // Open observatory rotunda. Opposite gaps lead out to the side memories.
 [[-3.52,-.85,.54,.57],[3.52,-.85,.54,.57],[-1.79,2.06,.49,.49],[1.79,2.06,.49,.49],[0,-3.45,.48,.5]]
];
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
for(const r of RUIN_ROOMS)for(const [i,[x,z,halfWidth,halfDepth]] of COURT_LAYOUTS[r.chapter-1].entries())
 walls.push(Object.freeze({id:'interior-'+r.chapter+'-'+i,interior:true,chapter:r.chapter,...ruinLocalPoint(r,x,z),dx:r.dx,dz:r.dz,halfWidth,halfDepth}));
for(const side of [-1,1]){
 const r=RUIN_ROOMS[1];
 walls.push(Object.freeze({id:'mill-rail-'+side,rail:true,chapter:2,...ruinLocalPoint(r,0,race.z+side*(race.width/2-.07)),dx:r.dx,dz:r.dz,halfWidth:5.14,halfDepth:side<0?.23:.12}));
}
walls.push(...courtAprons(RUIN_ROOMS,ruinLocalPoint));
export const RUIN_WALLS=Object.freeze(walls);
export const ruinWallAt=(p,blocks=()=>true)=>RUIN_WALLS.find(w=>blocks(w)&&Math.abs((p.x-w.x)*w.dx+(p.z-w.z)*w.dz)<w.halfDepth+.18&&Math.abs((p.x-w.x)*w.dz-(p.z-w.z)*w.dx)<w.halfWidth+.18);
const required=[[0,2,0],[0,1,0],[2,3,2],[3,0,3]],nodes=[];
const obstacleKinds=[
 ['root-bridge','thorns','root-bridge'],['snowdrift','root-bridge','snowdrift'],
 ['thorns','flooded-path','thorns'],['flooded-path','snowdrift','flooded-path'],
 ['memory-roots','root-bridge','root-bridge','thorns','flooded-path']
];
for(let chapter=1;chapter<=5;chapter++){
 const room=RUIN_ROOMS[chapter-1],count=chapter===5?5:3;
 for(let i=0;i<count;i++){
  const local=i<2?{x:room.portals[i].x,z:room.frontZ}:{x:i===2?-4.3:i===3?4.3:2.7,z:i===4?4.25:2.6};
  const p=ruinLocalPoint(room,local.x,local.z);
  nodes.push(Object.freeze({id:`ch${chapter}-node${i}`,chapter,index:i,...p,requiredSeason:chapter===5?(i===0?-1:i-1):required[chapter-1][i],memory:chapter===5&&i===0,optional:i>=2}));
 }
}
export const NODES=Object.freeze(nodes);
export const FIREFLY_SITES=NODES.filter(node=>node.optional);
export function rescuedLights(state){
 return FIREFLY_SITES.filter(site=>state?.solved?.includes(site.id)).length;
}
export const TUTORIAL_STONES=Object.freeze([{x:9,z:24.5},{x:riverX(28)-9.2,z:28},{x:31.5,z:28}].map(Object.freeze));
export const FLOODED_THRESHOLD_DEPTH=1.8;
export const OBSTACLES=Object.freeze(NODES.map(n=>{const room=RUIN_ROOMS[n.chapter-1];return Object.freeze({...n,kind:obstacleKinds[n.chapter-1][n.index],dx:room.dx,dz:room.dz,halfWidth:n.optional?1.05:1.5,halfDepth:obstacleKinds[n.chapter-1][n.index]==='flooded-path'?FLOODED_THRESHOLD_DEPTH/2:.65});}));
const floodedIds=new Set(OBSTACLES.filter(o=>o.kind==='flooded-path').map(o=>o.id));
export const obstacleAt=p=>OBSTACLES.find(o=>Math.abs((p.x-o.x)*o.dx+(p.z-o.z)*o.dz)<o.halfDepth&&Math.abs(-(p.x-o.x)*o.dz+(p.z-o.z)*o.dx)<o.halfWidth);
const nodeMap=new Map(NODES.map(n=>[n.id,n]));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=(n,fallback)=>typeof n==='number'&&Number.isFinite(n)?n:fallback;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const integer=(n,a,b,fallback)=>Number.isInteger(n)?clamp(n,a,b):fallback;
const point=(p,fallback)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=BOUNDS.minX&&p.x<=BOUNDS.maxX&&p.z>=BOUNDS.minZ&&p.z<=BOUNDS.maxZ?{x:p.x,z:p.z}:fallback===null?null:{...fallback};
const noop=reason=>({type:'noop',reason});
function fresh(assist=true){
 return {mill:{ice:false,notes:0,route:null},rootAwake:false,wheelTurned:false,rootMask:0,otherWays:{},iceTimers:{},version:1,layoutVersion:3,mechanicVersion:2,chapterMechanics:{intake:false,basinFull:false,briarLoose:false,sluiceRaised:false,releaseStep:0,frostCrossed:false,frostEntrySeen:false,frostComplete:false,legacyCompleted:[]},cryptOpen:false,inCrypt:false,cryptRelicCollected:false,cryptWaterRestored:false,heartwoodGrown:false,heartwoodSeason:3,canalSeasons:[],surfaceSeasons:[],bellGardenBloomed:false,bellGardenRung:false,bellSeedHarvested:false,keeperMemory:'unmade',bellGardenSeason:2,cryptSealSolved:[],cryptSeals:Object.fromEntries(CRYPT_SEALS.map(n=>[n.id,(n.requiredSeason+2)%4])),assist,chapter:0,garden:Array(6).fill(-1),rushSeconds:0,generation:1,battery:180,batteryItems:assist?2:0,lanternOn:true,season:0,cycleStep:0,phase:'playing',position:{...START},safe:{...START},solved:[],sequence:{},tutorialStep:0,graves:[],ice:[],vegetation:[],nodeSeasons:Object.fromEntries(NODES.map(n=>[n.id,n.memory?3:(n.requiredSeason+2)%4])),completed:false};
}
/** Invalid input cannot inject positions, unknown puzzle IDs, ages or NaNs into the simulation. */
export function validateSave(input){
 if(typeof input==='string'){try{input=JSON.parse(input);}catch{return fresh();}}
 if(!input||typeof input!=='object'||Array.isArray(input)||input.version!==1)return fresh();
 const s=fresh(input.assist!==false);
 s.chapter=integer(input.chapter,0,6,0);s.generation=integer(input.generation,1,2147483647,1);
 for(let i=0;i<s.chapter;i++)s.garden[i]=integer(input.garden?.[i],0,3,i%4);
 s.rushSeconds=clamp(finite(input.rushSeconds,0),0,19);
 s.battery=clamp(finite(input.battery,180),0,180);s.batteryItems=integer(input.batteryItems,0,2147483647,s.assist?2:0);
 s.lanternOn=input.lanternOn!==false&&s.battery>0;s.season=integer(input.season,0,3,0);s.cycleStep=s.season;
 s.safe=point(input.safe,START);if(isWater(s.safe.x,s.safe.z))s.safe={...START};s.position=point(input.position,s.safe);
 s.tutorialStep=integer(input.tutorialStep,0,3,0);
 s.solved=Array.isArray(input.solved)?[...new Set(input.solved.filter(id=>typeof id==='string'&&nodeMap.has(id)))]:[];
 for(const n of NODES){s.nodeSeasons[n.id]=integer(input.nodeSeasons?.[n.id],0,3,s.nodeSeasons[n.id]);if(n.memory)s.sequence[n.id]=integer(input.sequence?.[n.id],0,4,0);}
 if(Array.isArray(input.graves))for(const g of input.graves){if(!g||!Number.isFinite(g.x)||!Number.isFinite(g.z))continue;const p=point(g,null);if(p)s.graves.push({...p,generation:integer(g.generation,1,2147483647,1),age:60,...(g.inCrypt?{inCrypt:true}:{})});}
 if(Array.isArray(input.ice))for(const v of input.ice.slice(-2000)){if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z)||!Number.isInteger(v.season)||v.season<0||v.season>3)continue;const p=point(v,null);if(p)s.ice.push({...p,season:v.season,radius:v.radius===WATER_CAST_RADIUS?WATER_CAST_RADIUS:ICE_RADIUS,age:iceAge(v.age)});}
 if(Array.isArray(input.vegetation))for(const v of input.vegetation.slice(-2000)){if(!v||!Number.isInteger(v.season)||v.season<0||v.season>3)continue;const p=point(v,null);if(p)s.vegetation.push({...p,season:v.season,radius:LIGHT_RADIUS});}
 s.cryptOpen=input.cryptOpen===true||s.chapter>=2;s.cryptRelicCollected=input.cryptRelicCollected===true;
 s.cryptWaterRestored=input.cryptWaterRestored===true||s.cryptRelicCollected;
 s.rootAwake=s.cryptWaterRestored&&input.rootAwake===true;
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
 s.inCrypt=input.inCrypt===true&&s.cryptOpen&&(isCryptStairs(s.position)||isCryptChamber(s.position,s.cryptWaterRestored));
 s.wheelTurned=s.completed||(s.heartwoodGrown&&input.rootMask===15&&input.wheelTurned===true);
 s.rootMask=s.completed?15:s.heartwoodGrown?integer(input.rootMask,0,15,0):0;
 for(let c=1;c<=5;c++)s.otherWays[c]=integer(input.otherWays?.[c],0,2,0);
 const cm=input.chapterMechanics||{};s.chapterMechanics={intake:cm.intake===true,basinFull:cm.basinFull===true,briarLoose:cm.briarLoose===true,sluiceRaised:cm.sluiceRaised===true,releaseStep:integer(cm.releaseStep,0,1,0),frostCrossed:cm.frostCrossed===true,frostEntrySeen:cm.frostEntrySeen===true,frostComplete:cm.frostComplete===true,legacyCompleted:Array.isArray(cm.legacyCompleted)?[...new Set(cm.legacyCompleted.filter(n=>Number.isInteger(n)&&n>=1&&n<=5))]:[]};
 if(input.mechanicVersion!==2){
  // Keep a lifted gate and previously claimed letters open. A player part way
  // through the old archive can finish at the trunk without repeating a season.
  if(s.nodeSeasons['ch2-node0']===1&&s.nodeSeasons['ch2-node1']===0)s.chapterMechanics.sluiceRaised=true;
  if(s.chapterMechanics.frostCrossed)s.chapterMechanics.frostComplete=true;
  for(let n=1;n<s.chapter&&n<=5;n++)if(!s.chapterMechanics.legacyCompleted.includes(n))s.chapterMechanics.legacyCompleted.push(n);
 }
 const stock='ch5-node0';
 if(s.solved.includes(stock))s.sequence[stock]=4;
 else if(s.sequence[stock]===4||(input.mechanicVersion===1&&s.sequence[stock]===3)){
  s.solved.push(stock);s.sequence[stock]=4;
 }
 if(input.mechanicVersion==null){
  s.chapterMechanics.legacyCompleted=Array.from({length:Math.max(0,s.chapter-1)},(_,i)=>i+1).filter(ch=>ch<=5);
  const r=RUIN_ROOMS[s.chapter-1];if(r&&!s.inCrypt){const dx=s.position.x-r.x,dz=s.position.z-r.z,x=dx*r.dz-dz*r.dx,z=dx*r.dx+dz*r.dz;
   const oldOpen=NODES.filter(n=>n.chapter===s.chapter&&n.index<2).some(n=>n.memory?s.solved.includes(n.id)||(s.sequence[n.id]||0)>=3:n.requiredSeason<=1?[0,1].includes(s.nodeSeasons[n.id]):s.nodeSeasons[n.id]===n.requiredSeason);
   if(Math.abs(x)<r.halfWidth&&z>r.frontZ+.5&&z<r.backZ+.4&&oldOpen)s.chapterMechanics.legacyCompleted.push(s.chapter);
  }
 }

 for(const id of floodedIds){
  if(s.nodeSeasons[id]===3)s.iceTimers[id]=iceAge(input.iceTimers?.[id]??(id==='ch4-node0'?input.thresholdAge:undefined));
 }
 if(input.cryptOpen===undefined&&s.cryptOpen&&isCryptStairs(s.position)){s.position=ruinLocalPoint(CRYPT.room,0,-1.5);s.safe={...s.position};s.inCrypt=false;}
 const mill=input.mill;
 s.mill={ice:mill?.ice===true,notes:integer(mill?.notes,0,3,0),route:['water','echo'].includes(mill?.route)?mill.route:null};
 const m=millLocal(RUIN_ROOMS[1],s.position);
 s.underRace=input.underRace===true&&Math.abs(m.x)<=1.35&&Math.abs(m.z-race.z)<1.54;
 // Preserve progress on older saves whose standing point became masonry.
 for(const k of ['position','safe']){
  if(k==='position'&&s.inCrypt)continue;
  const wall=ruinWallAt(s[k],w=>w.interior||w.apron||(w.rail&&!s.underRace));
  if(wall)s[k]=ruinLocalPoint(RUIN_ROOMS[wall.chapter-1],0,-.82);
 }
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
  dt=Math.max(0,finite(dt,0));if(dt===0)return noop('idle');
  for(const mark of s.ice)if(mark.age<FREEZE_SECONDS)mark.age=iceAge(mark.age+dt);
  for(const id of floodedIds)if(s.iceTimers[id]<FREEZE_SECONDS)s.iceTimers[id]=iceAge(s.iceTimers[id]+dt);
  s.rushSeconds=Math.max(0,s.rushSeconds-dt);
  if(!s.lanternOn){
   if(s.battery<180)s.battery=Math.min(180,s.battery+dt*rescuedLights(s)*1.5);
   return noop('idle');
  }
  s.battery=Math.max(0,s.battery-dt*(s.assist?.35:1)*(1-.08*gardenCount(s)));
  if(s.battery===0){s.lanternOn=false;this._settleBriar();return this._event({type:'battery-empty'});}
  return {type:'tick',battery:s.battery};
 }
 advanceSeason(){
  const s=this.state;
  if(s.phase!=='playing'||s.completed)return noop('paused');
  s.season=(s.season+1)%SEASONS.length;s.cycleStep=s.season;
  return {type:'selected',season:s.season};
 }
 chooseSeason(index){
  if(!Number.isInteger(index)||index<0||index>=SEASONS.length)return noop('invalid-season');
  if(index!==((this.state.season+1)%SEASONS.length))return noop('not-next-season');
  return this.advanceSeason();
 }
 toggleLantern(){const s=this.state;if(!s.lanternOn&&s.battery<=0)return noop('battery-empty');s.lanternOn=!s.lanternOn;
  if(!s.lanternOn)this._settleBriar();
  return this._event({type:'lantern',on:s.lanternOn});}
 _settleBriar(){
  const m=this.state.chapterMechanics;
  if(this.state.chapter===3&&m.briarLoose&&!m.releaseStep){
   m.releaseStep=1;
   this._event({type:'briar-released'});
  }
 }
 _mechanicComplete(ch){
  const s=this.state,m=s.chapterMechanics;
  if(s.otherWays[ch]===2||m.legacyCompleted.includes(ch))return true;
  if(ch===1)return m.intake;
  if(ch===2)return m.sluiceRaised;
  if(ch===3)return m.releaseStep===1;
  if(ch===4)return m.frostComplete;
  if(ch===5)return s.solved.includes('ch5-node0');
  return false;
 }
 getChapterMechanic(ch=this.state.chapter){
  const s=this.state,m=s.chapterMechanics,complete=this._mechanicComplete(ch);
  const names=['','Root intake','The growing sluice','The briar latch','The frozen threshold','A year in the wood'];
  const totals=[0,1,2,2,2,4];
  const step=ch===2?Number(m.basinFull):ch===3?Number(m.briarLoose):ch===4?Number(s.nodeSeasons['ch4-node0']===3):ch===5?(s.sequence['ch5-node0']||0):0;
  const total=totals[ch]||1;
  return {id:['','root-intake','summer-sluice','autumn-latch','frost-crossing','memory-roots'][ch]||'journey',name:names[ch]||'Journey',step:complete?total:step,total,complete};
 }
 _alternate(node,season){
  const s=this.state,c=node.chapter,n=node.index,m=s.chapterMechanics;
  if(s.chapter!==c||this._mechanicComplete(c)||n>1)return false;
  const primed=s.otherWays[c]===1;
  if(!primed&&n===1&&((c===2&&season===3)||(c===4&&season===0)||(c===5&&season===3))){
   s.otherWays[c]=1;return true;
  }
  if(c===1&&n===1&&season===2||primed&&(
    c===2&&n===0&&season===2||c===4&&n===1&&season===1||c===5&&n===1&&season===0)){
   s.otherWays[c]=2;
   if(c===1)m.intake=true;
   if(c===2)m.basinFull=m.sluiceRaised=true;
   if(c===4)m.frostComplete=true;
   if(c===5){s.sequence['ch5-node0']=4;if(!s.solved.includes('ch5-node0'))s.solved.push('ch5-node0');}
   return true;
  }
  return false;
 }
 _advanceMechanic(node,season){
  const m=this.state.chapterMechanics;
  if(node.chapter===1&&node.index===0&&season===0)m.intake=true;
  if(node.chapter===2&&node.index===0&&season===0)m.basinFull=true;
  if(node.chapter===2&&node.index===1&&season===1&&m.basinFull)m.sluiceRaised=true;
  if(node.chapter===3&&node.index===0&&!m.releaseStep){
   m.briarLoose=season===2;
  }
 }
 thresholdProgress(id){
  return this.state.nodeSeasons[id]===3?iceAge(this.state.iceTimers[id])/FREEZE_SECONDS:0;
 }
 isObstacleOpen(id){
  const n=nodeMap.get(id);if(!n)return false;const s=this.state;
  if(floodedIds.has(id))return this.thresholdProgress(id)>=1;
  if(n.index<2){
   return this._mechanicComplete(n.chapter);
  }
  return s.solved.includes(id);
 }
 isRuinWallBlocking(w){if(w.shortcutDoor)return !this.state.cryptWaterRestored;return !w.exitDoor||this.state.chapter<=w.chapter;}
 waterSeasonAt(p){for(let i=this.state.ice.length-1;i>=0;i--){const v=this.state.ice[i];if(iceDistance(p.x,p.z,v)<=1)return v.season;}return 0;}
 // -1 = liquid or land, 0..1 = strength of the oldest uninterrupted
 // winter cast. New paint must never reset an existing ice bridge.
 iceStrengthAt(x,z){
  if(typeof x==='object'){z=x.z;x=x.x;}
  if(!isWater(x,z))return -1;
  let age=-1;
  for(let i=this.state.ice.length-1;i>=0;i--){
   const mark=this.state.ice[i];
   if(iceDistance(x,z,mark)>1)continue;
   if(mark.season!==3)break;
   age=Math.max(age,iceAge(mark.age));
   if(age>=FREEZE_SECONDS)return 1;
  }
  return age<0?-1:age/FREEZE_SECONDS;
 }
 isFrozenAt(x,z){return this.iceStrengthAt(x,z)===1;}
 // Check the walking line, not just the distant spot under the lantern.
 // A thawed gap between two frozen patches still blocks the crossing.
 crossingStrength(target){
  const p=this.state.position,dx=target.x-p.x,dz=target.z-p.z;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25));
  let result=1;
  for(let i=1;i<=n;i++){
   const x=p.x+dx*i/n,z=p.z+dz*i/n;
   if(!isWater(x,z))continue;
   result=Math.min(result,this.iceStrengthAt(x,z));
   if(result<0)break;
  }
  return result;
 }
 _recoverIfThawed(){const s=this.state;if(s.inCrypt)return false;if((isWater(s.position.x,s.position.z)&&!this.isFrozenAt(s.position))||(obstacleAt(s.position)&&!this.isObstacleOpen(obstacleAt(s.position).id))){s.position={...s.safe};return true;}return false;}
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
   return this._event({type:'season-applied',target:targetId,season:s.season,surface:true,point:{x:at.x,y:at.y,z:at.z}});
  }
  const root=SEASON_ROOTS.find(r=>r.id===targetId);
  if(root){
   if(s.chapter!==6||!s.heartwoodGrown||distance(s.position,root)>13||s.inCrypt)return noop('out-of-reach');
   if(root.season!==s.season||s.rootMask&(1<<root.season))return noop('sleeping-root');
   s.rootMask|=1<<root.season;
   return this._event({type:'season-applied',target:targetId,season:s.season,root:true,heartwood:true,fifth:s.rootMask===15});
  }
  if(targetId===FINAL_TREE.id){
   if(s.rootMask===15)return noop('fifth-season');
   if(s.chapter!==6||s.inCrypt||distance(s.position,FINAL_TREE)>13)return noop('not-at-sanctuary');
   if(s.keeperMemory==='carry')return noop('memory-unplanted');
   if(s.heartwoodSeason===s.season)return noop('same-season');
   this._recordSurface(at,FINAL_TREE);s.heartwoodSeason=s.season;const firstGrowth=!s.heartwoodGrown&&s.season===0;if(firstGrowth)s.heartwoodGrown=true;
   return this._event({type:'season-applied',target:targetId,season:s.season,solved:s.heartwoodGrown,heartwood:true,grew:firstGrowth});
  }
  if(targetId==='ancient-canal'){
   if(!point(at,null)||s.inCrypt||distance(s.position,at)>13)return noop('invalid-canal');
   const key=p=>`${Math.floor(p.x/2)},${Math.floor(p.z/2)}`;const prior=s.canalSeasons.findLast(v=>key(v)===key(at));
   if((prior?.season??0)===s.season)return noop('same-season');
   this._recordSurface(at);s.canalSeasons=s.canalSeasons.filter(v=>key(v)!==key(at));s.canalSeasons.push({...at,season:s.season,radius:LIGHT_RADIUS});if(s.canalSeasons.length>2000)s.canalSeasons.splice(0,s.canalSeasons.length-2000);
   return this._event({type:'season-applied',target:targetId,season:s.season,canal:true});
  }
  if(targetId===BELL_SEEDPODS){
   if(s.inCrypt||distance(s.position,BELL_GARDEN)>13)return noop('too-far');
   if(!s.bellGardenRung)return noop('pods-unripe');
   if(s.bellSeedHarvested)return noop('pods-empty');
   if(s.season!==2)return noop('pods-closed');
   if(s.batteryItems>=2147483647)return noop('inventory-full');
   this._recordSurface(at,BELL_GARDEN);
   s.bellSeedHarvested=true;s.batteryItems++;
   return this._event({type:'season-applied',target:targetId,season:s.season,bellGarden:true,seedHarvest:true,rewardCells:1});
  }
  if(targetId===BELL_GARDEN.id){
   if(s.inCrypt||distance(s.position,BELL_GARDEN)>13)return noop('too-far');
   if(!s.cryptWaterRestored)return noop('dry-roots');
   if(s.bellGardenBloomed)return noop('already-awake');
   if(s.bellGardenSeason===s.season)return noop('same-season');
   this._recordSurface(at,BELL_GARDEN);s.bellGardenSeason=s.season;
   const solved=s.season===0;if(solved)s.bellGardenBloomed=true;
   return this._event({type:'season-applied',target:targetId,season:s.season,solved,bellGarden:true});
  }
  const cryptSeal=CRYPT_SEALS.find(n=>n.id===targetId);
  if(cryptSeal){
   if(!s.cryptOpen||!s.inCrypt)return noop('not-underground');
   if(distance(s.position,cryptSeal)>8)return noop('too-far');
   if(s.cryptSealSolved.includes(targetId))return noop(s.cryptSeals[targetId]===s.season?'same-season':'already-restored');
   if(s.cryptSeals[targetId]===s.season&&s.season!==cryptSeal.requiredSeason)return noop('same-season');
   this._recordSurface(at,cryptSeal);s.cryptSeals[targetId]=s.season;
   const solved=s.season===cryptSeal.requiredSeason;
   if(solved&&!s.cryptSealSolved.includes(targetId))s.cryptSealSolved.push(targetId);
   return this._event({type:'season-applied',target:targetId,season:s.season,solved,crypt:true,restoredCount:s.cryptSealSolved.length,waterStage:this.getCryptProgress()});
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
   s.ice.push({x:at.x,z:at.z,radius:WATER_CAST_RADIUS,season:s.season,age:0});if(s.ice.length>2000)s.ice.splice(0,s.ice.length-2000);appliedPoint=at;
  }else{
   node=nodeMap.get(targetId);if(!node)return noop('unknown-target');
   const beforeMechanic=this.getChapterMechanic(node.chapter);
   const sameSeason=s.nodeSeasons[targetId]===s.season;
   if(floodedIds.has(targetId)&&!sameSeason){
    if(s.season===3)s.iceTimers[targetId]=0;else delete s.iceTimers[targetId];
   }
   s.nodeSeasons[targetId]=s.season;appliedPoint=point(at,node);
   let credited=false;
   if(node.memory&&!s.solved.includes(node.id)){
    const step=s.sequence[node.id]||0;
    if(step===s.season){
     s.sequence[node.id]=step+1;
     if(step+1===SEASONS.length)s.solved.push(node.id);
    }
   }else if(!node.memory&&s.season===node.requiredSeason&&!s.solved.includes(node.id)){
    credited=true;s.solved.push(node.id);
    if(node.optional){s.batteryItems=Math.min(2147483647,s.batteryItems+1);optionalReward=true;}
   }
   const alternative=this._alternate(node,s.season);
   this._advanceMechanic(node,s.season);
   nodeMechanicAdvanced=alternative||this.getChapterMechanic(node.chapter).step>beforeMechanic.step;
   if(sameSeason&&!nodeMechanicAdvanced&&!credited)return noop('same-season');
  }
  this._recordSurface(at,node||appliedPoint);this._recordVegetation(appliedPoint);
  const recovered=this._recoverIfThawed();
  return this._event({type:'season-applied',target:targetId,season:s.season,optionalReward,mechanicAdvanced:nodeMechanicAdvanced,mechanic:node?this.getChapterMechanic(node.chapter):null,solved:!!node&&s.solved.includes(node.id),recovered});
 }
 tryMove(x,z){
  const s=this.state;if(s.phase!=='playing'||s.completed)return noop('paused');
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<BOUNDS.minX||x>BOUNDS.maxX||z<BOUNDS.minZ||z>BOUNDS.maxZ)return {type:'blocked',reason:'bounds'};
  const old=s.position,steps=Math.max(1,Math.ceil(distance(old,{x,z})/.25));
  let last={...old};
  for(let i=1;i<=steps;i++){
   const p={x:old.x+(x-old.x)*i/steps,z:old.z+(z-old.z)*i/steps};
   if(s.inCrypt){
    if(!isCryptStairs(p)&&!isCryptChamber(p,s.cryptWaterRestored)){s.position=last;return {type:'blocked',reason:'crypt-wall',position:{...last}};}
    // Permit a player saved inside an old, non-solid basin to walk out.
    if(CRYPT_SEALS.some(n=>distance(p,n)<.55&&distance(p,n)<=distance(last,n))){
     s.position=last;return {type:'blocked',reason:'crypt-device',position:{...last}};
    }
    if(distance(p,ruinLocalPoint(CRYPT.room,CRYPT.relicLocal.x,CRYPT.relicLocal.z))<.46){s.position=last;return {type:'blocked',reason:'crypt-pedestal',position:{...last}};}
    if(isCryptStairs(p)&&cryptCoordinates(p).z<-2.95)s.inCrypt=false;
    else{last=p;continue;}
   }
   if(s.cryptOpen&&isCryptStairs(p)){
    const z=cryptCoordinates(p).z;
    if(!isCryptStairs(last)&&z>-2.65){s.position=last;return {type:'blocked',reason:'crypt-edge',position:{...last}};}
    if(z>-2.65){s.inCrypt=true;last=p;continue;}
   }
   if(bellSolid(p)&&!bellSolid(last)){s.position=last;return {type:'blocked',reason:'belfry',position:{...last}};}
   // Only a longitudinal approach from the courtyard enters the lower storey.
   const q=millLocal(RUIN_ROOMS[1],p);
   const below=Math.abs(q.z-race.z)<1.54 && (s.underRace||
    (Math.abs(q.x)<=1.35&&Math.abs(millLocal(RUIN_ROOMS[1],last).z-race.z)>=1.54));
   const wall=below&&Math.abs(q.x)>1.35?{id:'arch-pier'}:
    ruinWallAt(p,w=>!(below&&w.rail)&&this.isRuinWallBlocking(w));if(wall){s.position=last;return {type:'blocked',reason:'ruin-wall',wall:wall.id,position:{...last}};}
   if(isWater(p.x,p.z)&&!this.isFrozenAt(p)){s.position=last;this._tutorial();return {type:'blocked',reason:'water',position:{...last}};}
   const obstacle=obstacleAt(p);if(obstacle&&!this.isObstacleOpen(obstacle.id)){s.position=last;return {type:'blocked',reason:'obstacle',freezing:floodedIds.has(obstacle.id)&&s.nodeSeasons[obstacle.id]===3,obstacle:obstacle.id,position:{...last}};}
   if(s.chapter===3&&!this._mechanicComplete(3)&&this.isObstacleOpen('ch3-node1')){
    const n=nodeMap.get('ch3-node1'),r=RUIN_ROOMS[2];
    const depth=q=>(q.x-n.x)*r.dx+(q.z-n.z)*r.dz;
    if(depth(last)<=.9&&depth(p)>.9&&Math.abs((last.x-n.x)*r.dz-(last.z-n.z)*r.dx)<1.5){
     s.otherWays[3]=2;s.chapterMechanics.releaseStep=1;
    }
   }
   if(s.chapter===4&&!s.chapterMechanics.frostComplete){
    const r=RUIN_ROOMS[3],dx=p.x-r.x,dz=p.z-r.z,lx=dx*r.dz-dz*r.dx,lz=dx*r.dx+dz*r.dz;
    const inLane=Math.abs(lx-r.portals[0].x)<=r.portals[0].halfWidth;
    if(!inLane||s.nodeSeasons['ch4-node0']!==3)s.chapterMechanics.frostEntrySeen=false;
    else if(lz<=r.frontZ-.65)s.chapterMechanics.frostEntrySeen=true;
    else if(!s.chapterMechanics.frostEntrySeen){
     const prevX=(last.x-r.x)*r.dz-(last.z-r.z)*r.dx;
     const prevZ=(last.x-r.x)*r.dx+(last.z-r.z)*r.dz;
     s.chapterMechanics.frostEntrySeen=prevZ<=r.frontZ-.65&&Math.abs(prevX-r.portals[0].x)<=r.portals[0].halfWidth;
    }
    else if(s.chapterMechanics.frostEntrySeen&&lz>r.frontZ+.9&&!s.chapterMechanics.frostCrossed){s.chapterMechanics.frostCrossed=true;s.chapterMechanics.frostComplete=true;this._event({type:'mechanic-progress',chapter:4,mechanicAdvanced:true,mechanic:this.getChapterMechanic(4)});}
   }
   s.underRace=below;last=p;if(!isWater(p.x,p.z)&&!obstacle)s.safe={...p};
  }
  s.position={x,z};this._tutorial();return {type:'moved',position:{...s.position}};
 }
 _tutorial(){const s=this.state;if(s.chapter===0&&s.tutorialStep<3&&distance(s.position,TUTORIAL_STONES[s.tutorialStep])<1.8){s.tutorialStep++;this._event({type:'tutorial',step:s.tutorialStep});}}
 isChapterSolved(chapter=this.state.chapter){if(chapter===0)return this.state.tutorialStep===3;if(chapter===6)return this.state.chapter===6&&this.state.heartwoodGrown&&this.state.rootMask===15&&this.state.wheelTurned;return this._mechanicComplete(chapter);}
 getCompletion(chapter=this.state.chapter){if(chapter===0)return this.state.tutorialStep/3;if(chapter===6)return this.state.heartwoodGrown?(1+SEASON_ROOTS.filter(n=>this.state.rootMask&(1<<n.season)).length+Number(this.state.wheelTurned))/6:0;const m=this.getChapterMechanic(chapter);return m.step/m.total;}
 getRequiredSeason(id){const n=nodeMap.get(id);return !n?-1:n.memory?Math.min(this.state.sequence[id]||0,3):n.requiredSeason;}
 getMechanicTarget(ch=this.state.chapter){
  if(ch<1||ch>5||this._mechanicComplete(ch))return null;
  return nodeMap.get(`ch${ch}-node${ch===2&&this.state.chapterMechanics.basinFull?1:0}`);
 }
 getCryptProgress(){let count=0;for(const n of CRYPT_SEALS){if(!this.state.cryptSealSolved.includes(n.id))break;count++;}return count;}
 isCryptSolved(){return CRYPT_SEALS.every(n=>this.state.cryptSealSolved.includes(n.id));}
 cryptHint(){const s=this.state;return s.cryptWaterRestored?(s.rootAwake?'The roots are awake. Return to the stair.':'Through the arch, a bronze lily grows by the water. Press E beside it.'):this.isCryptSolved()?'Water has reached the seed. Press E to release the last valve.':`The seed is dry. Water has not yet reached this chamber.\nWater mechanisms restored: ${s.cryptSealSolved.length}/4.\nYour lantern changes only what its light touches. Read the old waterworks around you.`;}
 chooseKeeperMemory(choice){
  const s=this.state;if(s.phase!=='playing'||s.completed)return noop('paused');
  if(!s.bellGardenRung||!this.isNearBell())return noop('not-at-memory');
  if(s.keeperMemory!=='unmade')return noop('already-chosen');
  if(choice!=='carry'&&choice!=='garden')return noop('invalid-choice');
  s.keeperMemory=choice;if(choice==='garden')s.batteryItems=Math.min(2147483647,s.batteryItems+1);
  return this._event({type:'memory-chosen',choice,rewardCells:choice==='garden'?1:0,text:choice==='carry'?'You take the mended seed-case. At the oldest tree, press E to plant it before waking the shoot.':'You leave the seed-case with the garden. A spare battery cell beneath it is yours to carry.'});
 }
 millTask(){
  const s=this.state,m=s.mill;
  if(s.chapter!==2||s.inCrypt||m.route||!this.isChapterSolved())return null;
  const {x,z}=millLocal(RUIN_ROOMS[1],s.position);
  if(s.underRace){
   const side=m.notes===1?1:-1;
   return {tag:'echo',x:side*1.01,z:race.z,near:Math.abs(z-race.z)<.77&&Math.abs(x)>.39,
    correct:side*x>0,name:'Echo vault · '+(m.notes+1)+' / 3',
    text:s.lanternOn?'Press F to dim the lantern. The stone remembers three notes.':'Follow the lit chime. Stand beside it and press E.'};
  }
  if(Math.abs(z-race.z)<1.17&&Math.abs(x)<4.72){
   const valve=m.ice?1.61:-1.61;
   return {tag:'water',x:valve,z:-2.72,near:Math.abs(x-valve)<.87&&Math.abs(z+2.72)<.8,
    season:m.ice?0:3,name:m.ice?'The thaw valve · 2 / 2':'The frost valve · 1 / 2',
    text:m.ice?'At the far wheel, select Spring with R. Press E to release the stored water.':'At the blue wheel, select Winter with R. Press E to hold the current.'};
  }
  return null;
 }
 playMill(t){
  const s=this.state,m=s.mill;
  const reply=(text,note=false)=>this._event({type:'mill',text,note});
  if(t.tag==='water'){
   if(!s.lanternOn||s.battery<=0||s.season!==t.season)return reply('Light the lantern with F. '+t.text);
   if(!m.ice){m.ice=true;return reply('The frost wheel locks. Take Spring to the green wheel.',true)}
  }else{
   if(s.lanternOn)return reply(t.text);
   if(!t.correct){m.notes=0;return reply('The echo fades. Begin again at the lit chime.')}
   if(++m.notes<3)return reply('Echo '+m.notes+' / 3 · Follow the answering light.',true);
  }
  m.route=t.tag;
  return reply((m.route==='water'?'The wheel turns again.':'The vault sings back.')+' The letter is unsealed.',true);
 }
 isNearChapterStone(){
  const s=this.state;
  if(s.inCrypt)return false;
  const court=s.chapter>0&&s.chapter<6,stone=CHAPTERS[s.chapter];
  const reach=court?2.1:s.chapter===6&&s.heartwoodGrown?FINAL_TREE.interactRadius:chapterStoneRadius;
  if(distance(s.position,stone)>reach)return false;
  if(court)for(let i=1;i<10;i++){
   const t=i/10;
   if(ruinWallAt({x:s.position.x+(stone.x-s.position.x)*t,z:s.position.z+(stone.z-s.position.z)*t},w=>this.isRuinWallBlocking(w)))return false;
  }
  return true;
 }
 isNearWheel(){const s=this.state;return s.chapter===6&&!s.inCrypt&&distance(s.position,YEARWHEEL)<=YEARWHEEL.reach;}
 isNearBell(){return !this.state.inCrypt&&distance(this.state.position,BELL_GARDEN)<=BELL_GARDEN.interactRadius;}
 canRingBell(){return this.isNearBell()&&this.state.cryptWaterRestored&&this.state.bellGardenBloomed&&!this.state.bellGardenRung;}
 nearRootDial(){const s=this.state;return s.inCrypt&&s.cryptWaterRestored&&distance(s.position,ROOT_DIAL)<2.08;}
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
  const task=this.millTask();
  if(task?.near)return this.playMill(task);
  if(this.isNearBell()){
   if(s.bellGardenRung){if(s.keeperMemory==='unmade')return this._event({type:'memory-choice',title:'The mended seed-case',text:(s.bellSeedHarvested?'':'A spray of closed pods hangs left of the bell. One has a copper seam, packed tight with silk. It will split when the leaves turn.\n\n')+'Beneath the bell lies a small copper seed-case, closed with three crooked rivets. Inside is a folded line: \"If I cannot walk beside you, let something I tended take root where you go. Or leave it here, so another traveler knows they were expected.\"\n\nYou can carry this memory to the oldest tree, or leave it with the garden.'});if(!s.bellSeedHarvested)return this._event({type:'hint',reason:'already-rung',text:'A spray of seed pods hangs left of the bell. The keeper has wired a spare cell among the stems. Autumn opens the husks and lets it fall.'});return noop('already-rung');}
   if(!s.cryptWaterRestored)return this._event({type:'hint',text:'The bell hangs low over dry roots. The old watercourse has fallen quiet.'});
   if(!s.bellGardenBloomed)return this._event({type:'hint',text:'Water touches the roots, but the chain hangs low. Closed flower buds sleep beneath the bell.'});
   s.bellGardenRung=true;return this._event({type:'bell-rung',text:BELL_LETTER,letterTitle:'The Bell Garden'});
  }
  if(s.inCrypt){
   if(this.nearRootDial()){
    if(s.rootAwake)return this._event({type:'hint',text:'The roots are singing. Return up the stairs to the courtyard.'});
    s.rootAwake=true;s.battery=180;
    return this._event({type:'root-awake',text:'The roots answer. Lantern fully charged. Follow the lamps back upstairs.'});
   }
   if(!this.canReadCryptRelic())return noop(s.cryptRelicCollected?'already-read':'too-far');
   if(!this.isCryptSolved())return this._event({type:'hint',text:this.cryptHint()});
   s.cryptRelicCollected=true;s.cryptWaterRestored=true;s.batteryItems=Math.min(2147483647,s.batteryItems+2);
   return this._event({type:'crypt-relic',waterRestored:true,rewardCells:2,text:'A copper mending band holds the old valve together. Three rivets, set a little crooked; even here, you recognise the keeper’s hand.\n\nThe seed releases the valve. The grille beside the frost dial lifts. Beyond it, water reaches the roots of the oldest tree. Step through to see the reservoir, or take the stairs back to the wood. What was left below these stones was not a treasure to hold. It was a way for life to return.'});
  }
  if(s.chapter===6&&!s.inCrypt&&!s.wheelTurned&&s.keeperMemory!=='carry'){
   if(s.rootMask===15){
    if(!this.isNearWheel())return this._event({type:'hint',text:'Find the golden Yearwheel by the four roots. Press E beside it to turn the rings.'});
    s.wheelTurned=true;
    return this._event({type:'wheel-turned',text:'The seasons turn together. Carry the light back to the oldest tree.'});
   }
   if(this.isNearWheel())return this._event({type:'hint',name:'The Yearwheel',text:!s.heartwoodGrown?'Wake the shoot with Spring. Each root will light a stone on this wheel.':'Light the four roots, each with its own season. Then turn the golden wheel.'});
  }
  const observation=this.nearbyObservation();
  if(observation)return this._event({type:'hint',...observation});
  if(!this.isNearChapterStone())return noop('too-far');
  if(s.chapter===6&&s.keeperMemory==='carry'){s.keeperMemory='planted';s.battery=Math.min(180,s.battery+60);return this._event({type:'memory-planted',text:'You set the seed-case among the roots. Its old warmth reaches the lantern. Now shine Spring on the shoot.',restoredSeconds:60});}
  if(!this.isChapterSolved())return this._event({type:'hint',text:this.hint()});
  if(s.chapter===2&&!s.mill.route)return this._event({type:'hint',name:'A sealed letter',text:'Turn the frost and thaw wheels on the bridge, or put out your lantern and follow the chimes beneath it. Either will break the seal.'});
  if(s.chapter===6){s.completed=true;s.phase='ending';return this._event({type:'ending',...getEndingStory(s)});}
  const chapter=s.chapter++;s.garden[chapter]=s.season;if(chapter===1)s.cryptOpen=true;if(s.assist)s.batteryItems=Math.min(2147483647,s.batteryItems+1);return this._event({type:'chapter-complete',chapter,next:s.chapter,secretOpened:chapter===1,rewardCells:s.assist?1:0,title:KEEPER_LETTERS[chapter].title,text:KEEPER_LETTERS[chapter].body});
 }
 tryInteract(){return this.interact();}
 collectSupply(){if(this.state.batteryItems>=2147483647)return noop('inventory-full');this.state.batteryItems++;return this._event({type:'supply-collected',count:this.state.batteryItems});}
 rechargeFromSupply(){return this.collectSupply();}
 useBattery(){const s=this.state;if(s.batteryItems<=0)return noop('empty-inventory');if(s.battery>=180)return noop('battery-full');s.batteryItems--;s.battery=Math.min(180,s.battery+60);return this._event({type:'battery-used',battery:s.battery,count:s.batteryItems});}
 guidance({assisted=this.state.assist,mainTrail=false}={}){
  const s=this.state,ch=CHAPTERS[s.chapter];
  let iceStrength=-1;
  let target={x:ch.x,z:ch.z,y:1.1},place=ch.name,action='Explore the ruins. Your lantern changes what it touches.',requiredSeason=null,requiredKey=null,stage='explore',waitingForIce=false;
  const aim=(p,name,verb,season=null,label='travel')=>{target={x:p.x,z:p.z,y:p.y??1.1};place=name;action=verb;requiredSeason=season;requiredKey=season==null?null:'R';stage=label;};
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
     iceStrength=this.crossingStrength(patch);
     if(iceStrength===1)instruction='Walk forward on the ice. Keep your light low to freeze the next step.';
     else if(!s.lanternOn)instruction=s.battery>0?'Aim at the water just ahead.':'Open your bag with Tab and use a battery cell.';
     else if(s.season!==3)instruction='Press R to cycle forward to Winter. Shine on the water ahead to freeze a step.';
     else if(this.iceStrengthAt(patch)===1)instruction='Aim closer. Freeze the gap between you and the ice.';
     waitingForIce=iceStrength>=0&&iceStrength<1;
     if(waitingForIce)instruction='Wait for the ice to harden before stepping forward.';
     aim(patch,'The first crossing',instruction,3,'river-ice');
    }
   }else{
    const instruction=s.tutorialStep===0?'Walk to the glowing moss stone. WASD moves; the mouse looks.':
     s.tutorialStep===1?'Walk to the next glowing stone beside the stream.':'Press E beside the far-bank letter-stone.';
    aim(stone,'The first crossing',instruction,null,'tutorial');
   }
  }else if(assisted){
   if(s.inCrypt){
    if(s.cryptWaterRestored&&!s.rootAwake&&!mainTrail){
     const q=cryptCoordinates(s.position),aligned=Math.abs(q.x-GALLERY.center)<.95;
     aim(aligned?{...ruinLocalPoint(CRYPT.room,GALLERY.center,7.48),y:ROOT_DIAL.y}:{...ruinLocalPoint(CRYPT.room,GALLERY.center,4.1),y:-2},'The tree below',
      this.nearRootDial()?'Press E to open the bronze lily and wake the roots.':'Walk through the open arch to the bronze lily at the water’s edge.',null,'root-dial');
    }else if(s.cryptWaterRestored||mainTrail){
     const q=cryptCoordinates(s.position),top=q.z<2.35&&Math.abs(q.x-3.4)<1;
     aim({...ruinLocalPoint(CRYPT.room,3.4,top?-3.6:1.65),y:top?.6:CRYPT.floorY+1.2},'The stair to daylight',s.cryptWaterRestored&&q.z<5.6?'The arch beside the frost dial leads to the reservoir. Space faces the stairs back to the trail.':'Climb the stairs to return to the courtyard.',null,'crypt-exit');
    }else if(cryptCoordinates(s.position).z<1.85){
     // A diagonal sightline to the first valve runs straight into the stair wall.
     aim({...ruinLocalPoint(CRYPT.room,3.4,3.1),y:CRYPT.floorY+1.1},'The lower landing','Descend to the landing, then turn toward the four waterworks.',null,'crypt-descent');
    }else{
     const next=CRYPT_SEALS.find(n=>!s.cryptSealSolved.includes(n.id));
     if(next)aim(next,next.name,`Waterworks ${s.cryptSealSolved.length}/4. Use ${SEASONS[next.requiredSeason]} here. R advances the lantern one season.`,next.requiredSeason,'crypt-mechanism');
     else aim({...ruinLocalPoint(CRYPT.room,CRYPT.relicLocal.x,CRYPT.relicLocal.z),y:-2.43},'The seed valve','Step beside the pedestal and press E to release the watercourse.',null,'crypt-release');
    }
   }else if(s.chapter===6){
    if(s.keeperMemory==='carry')aim({...FINAL_TREE,y:.3},'A place for the memory','Step beside the shoot and press E to plant the keeper’s seed-case. Then shine Spring on it.',null,'memory-plant');
    else if(!s.heartwoodGrown)aim(FINAL_TREE,'The waiting shoot','Turn the lantern to Spring with R. Light the waiting shoot to wake the oldest tree.',0,'heartwood-grow');
    else if(s.rootMask!==15&&distance(s.position,FINAL_TREE)>9.2){
     aim({x:37.1,y:.86,z:63.8},'The open glade','Step past the stone corner to see all four roots.',null,'root-approach');
    }
    else if(s.rootMask!==15){
     const root=SEASON_ROOTS.find(n=>!(s.rootMask&(1<<n.season)));
     const count=SEASON_ROOTS.filter(n=>s.rootMask&(1<<n.season)).length;
     aim(root,root.name+' root · '+count+'/4','Light the '+root.name+' bud. Each root keeps its season. Space faces the next bud.',root.season,'season-root');
    }
    else if(!s.wheelTurned)aim(YEARWHEEL,'The Yearwheel','Find the golden wheel beside the tree. Press E nearby to bring the four seasons together.',null,'yearwheel');
    else aim({...FINAL_TREE,y:1.4},'The oldest tree','Step back to the grown tree and press E to leave the lantern for the next traveler.',null,'heartwood-return');
   }else if(!mainTrail&&s.cryptWaterRestored&&(!s.bellGardenRung||s.keeperMemory==='unmade')&&distance(s.position,BELL_GARDEN)<5){
    aim(BELL_GARDEN,'The Bell Garden',s.bellGardenRung?'Optional: press E to read the copper seed-case. Choose where this memory will stay, or continue your journey.':s.bellGardenBloomed?'Step close and press E to ring the garden bell.':'Cycle to Spring with R and shine on the roots beneath the sleeping bell.',s.bellGardenBloomed?null:0,'bell-garden');
   }else{
    const room=RUIN_ROOMS[s.chapter-1],dx=s.position.x-room.x,dz=s.position.z-room.z;
    const localX=dx*room.dz-dz*room.dx,localZ=dx*room.dx+dz*room.dz;
    const entrances=NODES.filter(n=>n.chapter===s.chapter&&!n.optional);
    // A frozen side passage cannot solve the briar puzzle or divert its guide.
    const opened=entrances.filter(n=>this.isObstacleOpen(n.id)&&(s.chapter!==3||this._mechanicComplete(3)));
    const pending=this.getMechanicTarget(s.chapter),mechanic=this.getChapterMechanic(s.chapter);
    const selected=opened.length?opened.slice().sort((a,b)=>distance(s.position,a)-distance(s.position,b))[0]:pending?.index<2?pending:entrances[0];
    const portalX=room.portals[selected.index].x;
    const inside=Math.abs(localX)<room.halfWidth-.55&&localZ>room.frontZ+.8&&localZ<room.backZ+.1;
    const aimHeight=n=>{const kind=OBSTACLES.find(o=>o.id===n.id)?.kind;return kind==='flooded-path'?.15:kind==='snowdrift'?.32:.76;};
    const instruction=target=>{
     if(s.chapter===1)return 'Shine Spring on the root-tip. A new shoot can reach the notch and lift the gate.';
     if(s.chapter===2&&!s.chapterMechanics.basinFull)return 'Melt the left snow basin with Spring. Watch the copper float rise halfway.';
     if(s.chapter===2)return 'Shine Summer on the root beneath the right sluice. Its branches can lift the timber and send water to the wheel.';
     if(s.chapter===3)return 'Shine Autumn on the green briar. When its leaves fall, switch off the lantern with F. The vine only lets go in darkness.';
     if(s.chapter===4&&s.nodeSeasons[target.id]===3)return 'Wait for the ice to harden. The surface will turn pale blue.';
     if(s.chapter===4)return 'Shine Winter on the deep water in the left doorway. Cross once the surface freezes.';
     const stages=['Spring opens the bud.','Summer fills the bough with leaves.','Autumn loosens the seed.','Winter rests the bare tree.'];
     return `Keep the beam on this stock. ${stages[Math.min(3,s.sequence[target.id]||0)]} R moves the lantern to its next season.`;
    };
    if(inside&&mechanic.complete&&s.chapter===2&&localZ< -1.14){
     const [x,z,hint]=s.underRace?[0,-.89,'Follow the arch through to the courtyard.']:
      localZ< -3.85&&localX> -5.37?[-5.79,-4.47,'Choose one. Climb to the frost wheels or play the chimes beneath the middle arch.']:
      localX<= -5.32&&Math.abs(localZ-race.z)>.45?[-5.79,race.z,'Turn onto the first step.']:
      localX<5.36?[5.79,race.z,'Cross beside the water and descend the far stair.']:
      [5.74,-.78,'Turn toward the dry ledge beside the wheel.'];
     aim(ruinLocalPoint(room,x,z),'The high mill race',hint,null,'letter');
    }
    else if(inside&&mechanic.complete)aim({...ch,y:.97},'The keeper’s letter-stone',this.isNearChapterStone()?'You can press E to read the keeper’s letter.':ch.clue+' Press E to read.',null,'letter');
    else if(s.chapter===4&&opened.length&&!mechanic.complete){
     const lane=room.portals[0].x;
     const align=localZ<room.frontZ&&Math.abs(localX-lane)>.57;
     const z=room.frontZ+(align?-1.56:1.3);
     aim({...ruinLocalPoint(room,lane,z),y:.3},'The frozen threshold',align?'Line up with the ice in the left arch before crossing.':'Walk straight across the ice into the courtyard. Find the letter beyond the low weir.',null,'cross-ice');
    }
    else if(pending&&inside)aim({...pending,y:aimHeight(pending)},mechanic.name,instruction(pending),this.getRequiredSeason(pending.id),'mechanism');
    else if(Math.abs(localX)>room.halfWidth-.4&&localZ>room.frontZ-1.2){
     aim(ruinLocalPoint(room,Math.sign(localX||1)*(room.halfWidth+1.4),room.frontZ-2.2),'Around the courtyard wall','Follow the outside wall around to the front entrance.',null,'approach');
    }else if(localZ>room.backZ+.1){
     aim(ruinLocalPoint(room,(localX>=0?1:-1)*(room.halfWidth+1.4),room.backZ+1.4),'Outside the courtyard','Walk around the rear corner toward the front entrance.',null,'approach');
    }else if(opened.length){

     aim({...ruinLocalPoint(room,portalX,room.frontZ+(s.chapter===2?1.04:1.65)),y:.8},'The open passage','Walk through this open doorway. Continue the mechanism inside, or read the letter when it is complete.',null,'entry');
    }else{
     const season=this.getRequiredSeason(selected.id);
     waitingForIce=s.chapter===4&&s.nodeSeasons[selected.id]===3&&!this.isObstacleOpen(selected.id);
     if(waitingForIce)iceStrength=this.thresholdProgress(selected.id);
     aim({...selected,y:aimHeight(selected)},mechanic.name,instruction(selected),season,'door');
    }
   }
  }else if(s.inCrypt){target={...s.position,y:CRYPT.floorY+1.3};place='The Buried Waterworks';action=this.cryptHint();}
  else if(s.chapter===6){action=s.heartwoodGrown&&s.rootMask!==15?'Four buds are waiting. Give each its own season.':s.heartwoodGrown&&!s.wheelTurned?'Four lights are waiting in the golden Yearwheel. Press E beside it.':s.heartwoodGrown?'The lantern can rest beneath this tree. E: leave it for another traveler.':'A small shoot waits within the sanctuary.';}
  // Read a letter, then leave its courtyard through the unlocked rear opening.
  // Pointing straight at the next region could otherwise lead through a side wall.
  if(assisted&&!s.inCrypt&&s.chapter>=2){
   const previous=RUIN_ROOMS[s.chapter-2];
   if(previous){const dx=s.position.x-previous.x,dz=s.position.z-previous.z;
    const x=dx*previous.dz-dz*previous.dx,z=dx*previous.dx+dz*previous.dz;
    if(previous.chapter===4&&z>4.66&&z<6.2&&Math.abs(x)>.65&&Math.abs(x)<previous.halfWidth-.45)
     aim(ruinLocalPoint(previous,0,5.25),'The open rear arch','Return to the centre of the arch after rounding the broken ice weir.',null,'courtyard-exit');
    else if(Math.abs(x)<previous.halfWidth+.18&&z>previous.frontZ+.3&&z<previous.backZ+(s.chapter===6?1.22:.4))
     aim(ruinLocalPoint(previous,0,previous.backZ+(s.chapter===6?1.85:1.4)),'The open rear arch','Walk through the open rear arch to continue to the next clearing.',null,'courtyard-exit');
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
     const inside=localZ>room.frontZ+.4;
     destination=ruinLocalPoint(room,room.portals[node.index].x,room.frontZ+(inside?(s.chapter===2?1.03:2.55):-2.55));
    }else if(occluded){
     const offsets=[[0,-2.2],[0,2.2],[-2.2,0],[2.2,0]];
     const spots=offsets.map(([x,z])=>({x:node.x+room.dz*x+room.dx*z,z:node.z-room.dx*x+room.dz*z}))
      .filter(p=>!ruinWallAt(p,w=>this.isRuinWallBlocking(w))&&!obstacleAt(p)&&visibleMechanism(this,p,node,room))
      .sort((a,b)=>distance(a,s.position)-distance(b,s.position));
     destination=spots[0]||target;
    }
   }
   if(place!=='The high mill race'&&(occluded||!node||distance(s.position,target)>6)){
    const waypoint=trailDetour(this,s.position,destination);
    if(waypoint||occluded){
     const season=occluded?requiredSeason:null;
     if(stage==='letter')aim(waypoint,'The keeper’s letter-stone',ch.clue+' Follow the open aisle around the masonry.',null,'letter');
     else if(stage==='courtyard-exit')aim(waypoint,'The open rear arch','Follow the gap in the stonework, then turn back to the open arch.',null,'courtyard-exit');
     else aim(waypoint||destination,occluded?'A clear view of the mechanism':'The woodland path',occluded?'Press Space to face the clear spot beside the stonework. Walk there for an open line to the mechanism.':'Follow the path around the wall. The lantern guide will turn toward the next opening.',season,'approach');
    }
   }
  }
  if(assisted&&s.chapter===3&&!s.inCrypt&&s.chapterMechanics.briarLoose&&!this.isChapterSolved()){
   aim({...this.getMechanicTarget(),y:.8},'The sleeping briar','Press F to put out the lantern. In darkness the dry vine releases the catch.',null,'darkness');
   requiredKey='F';
  }
  if(assisted&&s.chapter===3&&!s.inCrypt&&!this.isChapterSolved()&&s.nodeSeasons['ch3-node1']===3&&distance(s.position,nodeMap.get('ch3-node1'))<4.5){
   const ok=this.isObstacleOpen('ch3-node1');
   aim({...ruinLocalPoint(RUIN_ROOMS[2],2.6,ok?-3.7:-5.5),y:.27},'The winter ford',ok?'Cross the frozen side passage.':'Let the ice harden before crossing.',null,'winter-ford');
  }
  if(assisted&&s.chapter===6&&s.heartwoodGrown&&s.rootMask!==15&&stage==='explore')action='Four roots wait for four different seasons.';
  if(assisted&&s.chapter===2&&!s.mill.route&&this.isChapterSolved()&&!s.inCrypt){
   const r=RUIN_ROOMS[1],q=millLocal(r,s.position),t=this.millTask();
   if(t)aim({...ruinLocalPoint(r,t.x,t.z),y:t.tag==='echo'?1.23:.94},t.name,t.text,t.season??null,'mill-'+t.tag);
   else if(q.z>=-1.14&&q.z<1.45&&Math.abs(q.x)<6){
    const aligned=Math.abs(q.x)<.62;
    aim(ruinLocalPoint(r,0,aligned?-2.72:-.89),'The sealed letter','Follow the arch to the chimes, or cross the upper wheels.',null,'mill-return');
   }
  }
  waitingForIce=(waitingForIce&&(stage==='door'||stage==='river-ice'))||(stage==='winter-ford'&&!this.isObstacleOpen('ch3-node1'));
  if(waitingForIce){
   requiredSeason=null;requiredKey=null;
   if(stage==='winter-ford')iceStrength=this.thresholdProgress('ch3-node1');
  }
  else if(assisted&&s.battery<=0){
   if(s.batteryItems>0)action='Tab: open your bag and use a battery cell. Close the bag, then press F to light the lantern.';
   else if(s.inCrypt){const q=cryptCoordinates(s.position),top=q.z<2.35&&Math.abs(q.x-3.4)<1;aim({...ruinLocalPoint(CRYPT.room,3.4,top?-3.6:1.65),y:top?.6:CRYPT.floorY+1.2},'A supply in the courtyard','Your bag is empty. Walk up the stairs and collect a landed supply parcel in the courtyard.',null,'supply');}
   else action='Your lantern and bag are empty. Walk close to a landed supply parcel nearby to collect a cell, then use it in Tab.';
  }
  else if(assisted&&!s.lanternOn&&requiredSeason!=null)action='Press F to light the lantern. '+action;
  target.groundY=getPlayerElevation(s,target);
  if(!s.inCrypt&&target.groundY>0)target.y+=target.groundY;
  return {target,place,action,waitingForIce,iceStrength,progress:s.inCrypt?s.cryptSealSolved.length/4:this.getCompletion(),requiredSeason,requiredKey,distance:distance(s.position,target),stage};
 }
 getGuide(){return this.guidance();}
 hint(){const g=this.guidance();return `${g.place} · ${Math.ceil(g.distance)}m\n${g.action}\n\nSpace: face the next target · R: next season\nWASD: walk · F: lantern · E: interact · Tab: bag.\nGuided journey can be turned off in Settings.`;}
}
