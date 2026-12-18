import {Matrix4,Mesh,Sphere} from 'three';

// Stock InstancedMesh.raycast visits every instance in a batch and some beam
// targets are registered by more than one system. Reject distant copies
// before triangle testing, retaining the same world-space hit and instance.
const proxy=new Mesh(),matrix=new Matrix4(),sphere=new Sphere();
function intersects(ray,geometry,transform){
 if(!geometry.boundingSphere)geometry.computeBoundingSphere();
 sphere.copy(geometry.boundingSphere).applyMatrix4(transform);
 const limit=ray.far+sphere.radius;
 return sphere.center.distanceToSquared(ray.ray.origin)<=limit*limit&&ray.ray.intersectsSphere(sphere);
}
export function beamHit(ray,objects){
 const seen=new Set(),hits=[];
 function visit(o){
  if(!o||seen.has(o)||!o.visible)return;
  seen.add(o);
  if(o.layers.test(ray.layers)){
   const g=o.geometry;
   if(o.isInstancedMesh&&!o.morphTexture){
    if(!o.boundingSphere)o.computeBoundingSphere();
    if(intersects(ray,o,o.matrixWorld)){
     proxy.geometry=g;proxy.material=o.material;
     for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,matrix);
      proxy.matrixWorld.multiplyMatrices(o.matrixWorld,matrix);
      if(!intersects(ray,g,proxy.matrixWorld))continue;
      const start=hits.length;
      proxy.raycast(ray,hits);
      for(let j=start;j<hits.length;j++){hits[j].object=o;hits[j].instanceId=i}
     }
    }
   }else o.raycast(ray,hits);
  }
  for(const child of o.children)visit(child);
 }
 for(const o of objects){
  let p=o;while(p&&p.visible)p=p.parent;
  if(!p)visit(o);
 }
 let nearest;
 for(const h of hits)if(!nearest||h.distance<nearest.distance)nearest=h;
 return nearest;
}
