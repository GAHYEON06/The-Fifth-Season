import {RUIN_ROOMS, FINAL_TREE, BELL_GARDEN, TUTORIAL_STONES, START} from './core.js';

// Project the bounds of a real branch, not the model origin, into each courtyard.
export function occupiesSanctuary(x,z,rx,rz,low,high){
 if(high<-.15||low>7.2)return false;
 const near=(point,r)=>Math.hypot(Math.max(0,Math.abs(x-point.x)-rx),Math.max(0,Math.abs(z-point.z)-rz))<r;
 if(near(FINAL_TREE,low<3?7.3:4.4)||near(BELL_GARDEN,3.2))return true;
 for(const room of RUIN_ROOMS){
  const dx=x-room.x,dz=z-room.z;
  if(Math.abs(dx)>13+rx||Math.abs(dz)>13+rz)continue;
  const side=Math.abs(dx*room.dz-dz*room.dx),along=dx*room.dx+dz*room.dz;
  const u=rx*Math.abs(room.dz)+rz*Math.abs(room.dx),v=rx*Math.abs(room.dx)+rz*Math.abs(room.dz);
  if(side>room.halfWidth+.7+u)continue;
  const apron=low<3.3&&side<4.6+u?2.1:.75;
  if(along>=room.frontZ-apron-v&&along<=room.backZ+apron+v)return true;
 }
 return false;
}

const firstWalk=[START,...TUTORIAL_STONES];
export function nearFirstWalk(x,z,r){
 for(let i=1;i<firstWalk.length;i++){
  const a=firstWalk[i-1],b=firstWalk[i],dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
  if(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<r)return true;
 }
 return false;
}

export function blocksGateway(x,z){
 return RUIN_ROOMS.some(r=>{
  const u=(x-r.x)*r.dz-(z-r.z)*r.dx,v=(x-r.x)*r.dx+(z-r.z)*r.dz;
  return (Math.abs(u)<1.45&&v>0&&v<r.backZ+2)||
   (v<0&&v>r.frontZ-2&&r.portals.some(p=>Math.abs(u-p.x)<1.25));
 });
}
