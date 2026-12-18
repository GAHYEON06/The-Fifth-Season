import {RUIN_WALLS,COURT_LAYOUTS,RUIN_ROOMS,ruinLocalPoint,ruinWallAt,isWater,obstacleAt,isCryptStairs} from './core.js';

let points;
const routes=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function landmarks(){
 if(points)return points;
 points=[];
 for(const r of RUIN_ROOMS){
  for(const [x,z,w,d] of COURT_LAYOUTS[r.chapter-1]){
   for(const a of [-1,1])for(const b of [-1,1]){
    const u=x+a*(w+.73),v=z+b*(d+.73);
    if(Math.abs(u)<5.7&&v> -4.65&&v<5.84)points.push(ruinLocalPoint(r,u,v));
   }
  }
  if(r.chapter===2)for(const x of [-5.73,5.73])for(const z of [-4.46,-2.7,-.94])points.push(ruinLocalPoint(r,x,z));
  if(r.chapter===2)for(const x of [-1.24,1.24])points.push(ruinLocalPoint(r,x,-1.04));
  const side=r.halfWidth+1.45,front=r.frontZ-1.65,rear=r.backZ+1.65;
  for(const x of [-side,side])for(const z of [front,0,rear])points.push(ruinLocalPoint(r,x,z));
  for(const p of r.portals)for(const z of [front,r.frontZ+1.65])points.push(ruinLocalPoint(r,p.x,z));
  for(const z of [r.backZ-1.65,rear])points.push(ruinLocalPoint(r,0,z));
 }
 return points;
}
export function visibleMechanism(game,from,node,room){
 const d=distance(from,node);
 if(d<.15)return true;
 // Enter the gate aperture from a face, not edge-on through the jamb or its dressing.
 if(node.index<2&&Math.abs((from.x-node.x)*room.dx+(from.z-node.z)*room.dz)/d<.58)return false;
 const n=Math.ceil(d/.18);
 for(let i=1;i<=n;i++){
  const p={x:from.x+(node.x-from.x)*i/n,z:from.z+(node.z-from.z)*i/n};
  if(ruinWallAt(p,w=>game.isRuinWallBlocking(w)))return false;
  const o=obstacleAt(p);
  if(o&&o.id!==node.id&&!game.isObstacleOpen(o.id))return false;
 }
 return true;
}
// A short diagonal can clip a divider between samples. Clip the segment
// against the same oriented footprint and walking radius used by movement.
function clipsDivider(a,b,w){
 const pad=w.halfWidth+w.halfDepth+.4;
 if(Math.min(a.x,b.x)>w.x+pad||Math.max(a.x,b.x)<w.x-pad||
    Math.min(a.z,b.z)>w.z+pad||Math.max(a.z,b.z)<w.z-pad)return false;
 const x=(a.x-w.x)*w.dz-(a.z-w.z)*w.dx,z=(a.x-w.x)*w.dx+(a.z-w.z)*w.dz;
 const u=(b.x-a.x)*w.dz-(b.z-a.z)*w.dx,v=(b.x-a.x)*w.dx+(b.z-a.z)*w.dz;
 let start=0,end=1;
 for(const [p,d,r] of [[x,u,w.halfWidth+.18],[z,v,w.halfDepth+.18]]){
  if(Math.abs(d)<1e-9){if(Math.abs(p)>=r)return false;continue}
  const near=(-r-p)/d,far=(r-p)/d;
  start=Math.max(start,Math.min(near,far));end=Math.min(end,Math.max(near,far));
  if(end<=start)return false;
 }
 return true;
}
export function trailDetour(game,from,to){
 const s=game.state,key=[s.chapter,to.x,to.z,s.cryptOpen,s.cryptWaterRestored,s.chapterMechanics.frostCrossed,game.getCompletion()].join('/');
 const past=routes.get(game);
 // A small lateral move can put the previous shortcut behind a jamb.
 // Recheck the full segment, including exterior corners, before reuse.
 function hitsWall(a,b){
  return RUIN_WALLS.some(w=>clipsDivider(a,b,w)&&game.isRuinWallBlocking(w));
 }
 if(past?.key===key&&distance(past.from,from)<.45&&(!past.next||distance(from,past.next)>.36)&&
   (distance(past.from,from)<1e-6||!hitsWall(from,past.next||to)))return past.next;
 function clear(a,b){
  if(hitsWall(a,b))return false;
  const n=Math.ceil(distance(a,b)/.28);
  for(let i=1;i<=n;i++){
   const t=i/n,p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
   if(isWater(p.x,p.z)&&!game.isFrozenAt(p)||s.cryptOpen&&isCryptStairs(p))return false;
   const o=obstacleAt(p);if(o&&!game.isObstacleOpen(o.id))return false;
  }
  return true;
 }
 const save=next=>{routes.set(game,{key,from:{...from},next});return next;};
 if(clear(from,to))return save(null);
 if(past?.key===key&&past.next&&distance(from,past.next)>.65&&clear(from,past.next))return save(past.next);
 const nodes=[from,to,...landmarks()],cost=nodes.map(()=>Infinity),parent=nodes.map(()=>-1),seen=new Set();
 cost[0]=0;
 for(let pass=0;pass<nodes.length;pass++){
  let index=-1,best=Infinity;
  for(let i=0;i<nodes.length;i++){const estimate=cost[i]+distance(nodes[i],to);if(!seen.has(i)&&estimate<best){best=estimate;index=i;}}
  if(index<0||index===1)break;
  seen.add(index);
  for(let j=1;j<nodes.length;j++){
   if(seen.has(j))continue;
   const d=distance(nodes[index],nodes[j]),candidate=cost[index]+d;
   if(candidate>=cost[j]||d>29||d<.35||!clear(nodes[index],nodes[j]))continue;
   cost[j]=candidate;parent[j]=index;
  }
 }
 let first=1;if(parent[first]<0)return save(null);
 while(parent[first]>0)first=parent[first];
 return save(first===1?null:nodes[first]);
}
