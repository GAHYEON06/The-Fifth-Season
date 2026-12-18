import {Box3,Matrix4,Mesh,Ray,Sphere,Vector3} from 'three';

// Merged ivy, terrain and masonry can span several courtyards. The artist's
// triangle order already groups adjacent faces. Bound consecutive runs without
// changing indices, material groups, UVs or the face numbers returned by Three.
const ranges=new WeakMap(),inv=new Matrix4(),local=new Ray(),vertex=new Vector3();
const blockSize=96*3;
function intervals(g){
 const p=g.attributes.position,idx=g.index,count=(idx||p).count;
 const cached=ranges.get(g);
 if(cached&&cached.p===p&&cached.index===idx&&cached.pv===p.version&&cached.iv===idx?.version)return cached.boxes;
 const boxes=[];
 for(let i=0;i<count;i+=blockSize){
  const box=new Box3(),end=Math.min(i+blockSize,count);
  for(let k=i;k<end;k++)box.expandByPoint(vertex.fromBufferAttribute(p,idx?idx.getX(k):k));
  boxes.push(box.expandByScalar(.0001));
 }
 ranges.set(g,{p,index:idx,pv:p.version,iv:idx?.version,boxes});
 return boxes;
}
function large(g){return (g.index||g.attributes.position).count>=6000}
export function prepareBeam(meshes){
 for(const o of meshes){
  const g=o.geometry;
  if(o.isMesh&&large(g)&&!ranges.has(g))intervals(g);
 }
}
function trace(o,ray,hits){
 const g=o.geometry;
 if(o.raycast!==Mesh.prototype.raycast||o.isSkinnedMesh||o.morphTargetInfluences||
    Array.isArray(o.material)||!large(g)||g.drawRange.start%3){
  o.raycast(ray,hits);return;
 }
 if(!intersects(ray,g,o.matrixWorld))return;
 local.copy(ray.ray).applyMatrix4(inv.copy(o.matrixWorld).invert());
 const boxes=intervals(g),range=g.drawRange,{start,count}=range;
 try{
  for(let i=Math.floor(start/blockSize);i<boxes.length&&i*blockSize<start+count;i++){
   if(!local.intersectsBox(boxes[i]))continue;
   const lo=Math.max(start,i*blockSize);
   while(i+1<boxes.length&&local.intersectsBox(boxes[i+1]))i++;
   range.start=lo;range.count=Math.min(start+count,(i+1)*blockSize)-lo;
   o.raycast(ray,hits);
  }
 }finally{range.start=start;range.count=count}
}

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
  if(!o||seen.has(o)||!o.visible||o.userData.beamTransparent)return;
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
      trace(proxy,ray,hits);
      for(let j=start;j<hits.length;j++){hits[j].object=o;hits[j].instanceId=i}
     }
    }
   }else trace(o,ray,hits);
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
