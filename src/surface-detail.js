import {Sphere} from 'three';

// Small components of a distant facade (fasteners, flower heads and leaf
// stalks) share a silhouette with the masonry behind them. Keep the walls,
// trees and full nearby models, even when standing on the high mill race.
export function surfaceDetail(outdoors,hatch){
 const entries=[],sphere=new Sphere();
 outdoors.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isSkinnedMesh||!mesh.frustumCulled||mesh.children.length||
     mesh.layers.mask!==1||mesh.userData.targetId||mesh.isSprite)return;
  const g=mesh.geometry;
  if(!g.attributes.position)return;
  if(!g.boundingSphere)g.computeBoundingSphere();
  const fine=/ivy runners|ivy leaves|pinnate ferns|small debris|river cobbles|scattered fallen|sedge|woodland iris|broadleaf understory/i.test(mesh.name);
  entries.push({mesh,fine,hidden:false});
 });
 let lastX=Infinity,lastY=Infinity,lastZ=Infinity;
 return function update(eye){
  if(!outdoors.visible)return;
  const dx=eye.x-lastX,dy=eye.y-lastY,dz=eye.z-lastZ;
  if(eye.y>0&&lastY>0&&dx*dx+dy*dy+dz*dz<.36)return;
  lastX=eye.x;lastY=eye.y;lastZ=eye.z;
  // From below the paving every sight line must cross the open hatch.
  // Bound the rectangular opening by its circumscribed circle, widened
  // for camera motion. Never cut objects straddling the edge.
  const aperture=eye.y<-.18?(Math.hypot(eye.x-hatch.x,eye.z-hatch.z)+3.15)/-eye.y:Infinity;
  for(const e of entries){
   const m=e.mesh;
   const b=m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere;
   if(!b)continue;
   sphere.copy(b).applyMatrix4(m.matrixWorld);
   const {center:p,radius:r}=sphere;
   const reach=e.fine?29:r<.32?24:r<.82?35:r<1.7?48:Infinity;
   const cap=aperture*Math.max(.01,p.y+r-eye.y+.25);
   const range=Math.min(reach+(e.hidden?0:4),cap)+r+1;
   const hide=(p.x-eye.x)**2+(p.z-eye.z)**2>range*range;
   if(e.hidden!==hide){
    if(hide)m.layers.disable(0);else m.layers.enable(0);
    e.hidden=hide;
   }
  }
 };
}
