import {CHAPTERS,FINAL_TREE,GameCore,NODES,RUIN_ROOMS,ruinLocalPoint} from './core.js';
import {trailDetour} from './trail-navigation.js';

// Generate the same wall detours that an assisted traveler follows. Within a
// court, either doorway can be used once its seasonal mechanism opens.
let traces;
export function chapterTrail(){
 if(traces)return traces;
 traces=[];
 const game=new GameCore();
 const add=(a,b,chapter,radius=.88)=>{
  const dx=b.x-a.x,dz=b.z-a.z;
  if(dx*dx+dz*dz<.001)return;
  traces.push({a,b,chapter,radius,minX:Math.min(a.x,b.x)-radius,maxX:Math.max(a.x,b.x)+radius,minZ:Math.min(a.z,b.z)-radius,maxZ:Math.max(a.z,b.z)+radius});
 };
 function between(start,end,chapter){
  let from=start;
  for(let step=0;step<20;step++){
   const next=trailDetour(game,from,end)||end;
   if(Math.hypot(next.x-from.x,next.z-from.z)<.03)break;
   add(from,next,chapter);
   if(next===end)break;
   from=next;
  }
 }
 let previous=CHAPTERS[0];
 for(const room of RUIN_ROOMS){
  const chapter=room.chapter;
  game.state.chapter=chapter;game.state.cryptOpen=chapter>=2;
  const center=CHAPTERS[chapter],portal=(p,z)=>ruinLocalPoint(room,p.x,z);
  const nodes=NODES.filter(n=>n.chapter===chapter);
  // The cistern's frozen inlet can also be approached along its right bank.
  // Reserve a walking-width turn around the apron, then a clear look toward
  // the inlet from the outside corner before the traveler approaches the ice.
  if(chapter===4){
   const bank=ruinLocalPoint(room,room.halfWidth*1.5,room.frontZ-room.halfWidth);
   const rightShoulder=ruinLocalPoint(room,room.halfWidth+1.2,room.frontZ-2.2);
   between(previous,bank,chapter);
   add(bank,rightShoulder,chapter,1.15);
   add(rightShoulder,portal(room.portals[1],room.frontZ-1.8),chapter);
   add(bank,portal(room.portals[0],room.frontZ),chapter,.52);
  }
  for(const p of room.portals){
   const face=portal(p,room.frontZ-1.8),inside=portal(p,room.frontZ+1.55);
   between(previous,face,chapter);add(face,inside,chapter);add(inside,center,chapter);
   for(const node of nodes)add(inside,node,chapter,.45);
  }
  const rear=ruinLocalPoint(room,0,room.backZ+1.4);
  add(center,rear,chapter);
  previous=rear;
 }
 game.state.chapter=6;between(previous,FINAL_TREE,6);
 return traces;
}
export function overlapsChapterTrail(x,z,rx,rz,minY,maxY){
 if(minY>2.55||maxY<.30)return false;
 return chapterTrail().some(({a,b,radius,minX,maxX,minZ,maxZ})=>{
  if(x+rx<minX||x-rx>maxX||z+rz<minZ||z-rz>maxZ)return false;
  // Clip a route segment against the expanded world-space foliage bounds.
  const dx=b.x-a.x,dz=b.z-a.z;
  let first=0,last=1;
  for(const [origin,delta,min,max] of [[a.x,dx,x-rx-radius,x+rx+radius],[a.z,dz,z-rz-radius,z+rz+radius]]){
   if(Math.abs(delta)<1e-9){if(origin<min||origin>max)return false;continue;}
   const t=(min-origin)/delta,u=(max-origin)/delta;
   first=Math.max(first,Math.min(t,u));last=Math.min(last,Math.max(t,u));
   if(last<first)return false;
  }
  return true;
 });
}
