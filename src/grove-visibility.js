import {BufferGeometry,DynamicDrawUsage,Frustum,InstancedBufferAttribute,InstancedMesh,Matrix4,Sphere} from 'three';

// Keep the original, stable tree indices for raycasts, saves, spring growth
// and falling leaves. Render just the visible instances of each tree part.
// The two draw ranges share one vertex/index buffer, as in grove-detail.
function bucket(example,capacity,start,count,parent){
 const g=example.geometry,view=new BufferGeometry();
 view.setIndex(g.index);
 for(const [key,a] of Object.entries(g.attributes)){
  view.setAttribute(key,key==='leafFullness'
   ?new InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(DynamicDrawUsage)
   :a);
 }
 view.setDrawRange(start,count);
 const mesh=new InstancedMesh(view,example.material,capacity);
 mesh.name=example.material.name;
 mesh.instanceMatrix.setUsage(DynamicDrawUsage);
 mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(DynamicDrawUsage);
 mesh.customDepthMaterial=example.customDepthMaterial;
 mesh.frustumCulled=false;
 mesh.castShadow=example.castShadow;mesh.receiveShadow=example.receiveShadow;
 mesh.matrixAutoUpdate=false;mesh.count=0;
 parent.add(mesh);
 return {mesh,ids:new Int32Array(capacity).fill(-1),versions:new Float64Array(capacity),used:0,changed:false,tinted:false};
}
function fill(dst,cell,i){
 const k=dst.used++,m=dst.mesh,s=cell.mesh,id=cell.offset+i;
 if(dst.ids[k]!==id){
  dst.ids[k]=id;dst.changed=true;
  for(let j=0;j<16;j++)m.instanceMatrix.array[k*16+j]=s.instanceMatrix.array[i*16+j];
 }else if(dst.versions[k]===cell.version)return;
 dst.versions[k]=cell.version;
 for(let j=0;j<3;j++)m.instanceColor.array[k*3+j]=s.instanceColor.array[i*3+j];
 if(cell.leaf)m.geometry.attributes.leafFullness.array[k]=cell.leaf.array[i];
 dst.tinted=true;
}
function finish(dst){
 const m=dst.mesh;
 m.count=dst.used;m.visible=dst.used>0;
 if(dst.changed)m.instanceMatrix.needsUpdate=true;
 if(dst.tinted){
  m.instanceColor.needsUpdate=true;
  if(m.geometry.attributes.leafFullness)m.geometry.attributes.leafFullness.needsUpdate=true;
 }
 dst.used=0;dst.changed=dst.tinted=false;
}

export function groveVisibility(outdoors,seasonal,sun){
 const families=new Map(),cells=[],buckets=[];
 const matrix=new Matrix4(),sphere=new Sphere(),frustum=new Frustum();
 for(const batch of seasonal){
  if(!batch.part||!batch.mesh.count)continue;
  let list=families.get(batch.part);
  if(!list){list=[];families.set(batch.part,list)}
  list.push(batch.mesh);
 }
 for(const group of families.values()){
  const sample=group[0],g=sample.geometry;
  const size=group.reduce((n,m)=>n+m.count,0);
  if(size<2||group.length===1&&size*(g.index||g.attributes.position).count<45000)continue;
  const full=g.drawRange.count,near=bucket(sample,size,0,full,outdoors);
  buckets.push(near);
  const far=g.index&&g.index.count>full?bucket(sample,size,full,g.index.count-full,outdoors):null;
  if(far)buckets.push(far);
  let offset=0;
  for(const mesh of group){
   const geometry=mesh.geometry;
   if(!geometry.boundingSphere)geometry.computeBoundingSphere();
   const bounds=[];
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    sphere.copy(geometry.boundingSphere).applyMatrix4(matrix);
    // Padding for wind and local seasonal growth. Instances are already
    // in world coordinates, on the identity-transform forest root.
    sphere.radius+=.45;
    bounds.push(sphere.clone());
   }
   mesh.removeFromParent();
   cells.push({mesh,near,far,offset,bounds,leaf:geometry.attributes.leafFullness,version:0});
   offset+=mesh.count;
  }
 }
 return function prepare(camera,shadows){
  if(!outdoors.visible)return;
  camera.updateMatrixWorld();
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(matrix);
  // Keep off-screen casters that can project onto the path. During cached
  // shadow frames they need no vertex processing at all.
  let light=null;
  if(shadows){
   sun.updateWorldMatrix(true,false);sun.target.updateWorldMatrix(true,false);
   sun.shadow.updateMatrices(sun);light=sun.shadow.getFrustum();
  }
  for(const cell of cells){
   const m=cell.mesh;
   if(!m.visible)continue;
   const shadow=light&&m.castShadow;
   if(!frustum.intersectsSphere(m.boundingSphere)&&!(shadow&&light.intersectsSphere(m.boundingSphere)))continue;
   cell.version=m.instanceColor.version+(cell.leaf?.version||0);
   const dst=cell.far&&m.geometry.drawRange.start?cell.far:cell.near;
   for(let i=0;i<cell.bounds.length;i++){
    const b=cell.bounds[i];
    if(frustum.intersectsSphere(b)||shadow&&light.intersectsSphere(b))fill(dst,cell,i);
   }
  }
  for(const dst of buckets)finish(dst);
 };
}
