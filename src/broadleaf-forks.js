import * as THREE from 'three';

// Grow boughs from a continuous trunk fitted to the scan, then place leaves
// along their terminal forks. The wood and leaves are reused across instances.
export function broadleafForks(leafSource,trunkSource,random,distant=false){
 const crown=leafSource.attributes.position,trunk=trunkSource.attributes.position;
 leafSource.computeBoundingBox();
 const size=leafSource.boundingBox.getSize(new THREE.Vector3()),span=Math.max(size.y,size.x);
 const wood=[],indices=[],distantIndices=[],buds=[],uv=[];
 function limb(points,radii,sides=distant?4:7){
  const base=wood.length/3,stride=sides+1;
  const edgeCount=Math.max(3,Math.min(6,Math.ceil(sides/2)));
  const edges=Array.from({length:edgeCount+1},(_,j)=>Math.round(j*sides/edgeCount));
  let length=0;
  points.forEach((p,i)=>{
   if(i){
    const row=base+(i-1)*stride;
    for(let j=1;j<edges.length;j++){
     const a=row+edges[j-1],b=row+edges[j];
     distantIndices.push(a,b,a+stride,b,b+stride,a+stride);
    }
   }
   if(i)length+=p.distanceTo(points[i-1]);
   const tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
   const right=new THREE.Vector3(-tangent.z,0,tangent.x).normalize(),up=new THREE.Vector3().crossVectors(tangent,right);
   for(let j=0;j<=sides;j++){
    const a=j*Math.PI*2/sides,v=p.clone().addScaledVector(right,radii[i]*Math.cos(a)).addScaledVector(up,radii[i]*Math.sin(a));
    wood.push(v.x,v.y,v.z);
    uv.push(j/sides,length/(Math.max(.035,radii[0])*7));
    if(i&&j<sides){const n=base+(i-1)*stride+j,k=n+1;indices.push(n,k,n+stride,k,k+stride,n+stride);}
   }
  });
 }
 // A scanned trunk can contain disconnected bark islands. Use one continuous
 // leader grounded inside the foot. Every added bough starts on its centerline.
 trunkSource.computeBoundingBox();
 const bounds=trunkSource.boundingBox,height=bounds.max.y-bounds.min.y;
 function sliceCenter(level,band){
  const center=new THREE.Vector3();let count=0;
  for(let i=0;i<trunk.count;i++){
   const y=trunk.getY(i);
   if(Math.abs((y-bounds.min.y)/height-level)>band)continue;
   center.x+=trunk.getX(i);center.z+=trunk.getZ(i);count++;
  }
  center.multiplyScalar(1/Math.max(1,count));center.y=bounds.min.y+height*level;
  return center;
 }
 const foot=sliceCenter(.025,.035),mid=sliceCenter(.43,.055),top=sliceCenter(.77,.08);
 // The scan already carries the lower bole. Start the added leader inside
 // the trunk below the first living bough so its base never protrudes at eye height.
 const join=foot.clone().lerp(mid,(.20-.025)/(.43-.025));
 limb([join,mid,top],[height*.009,height*.024,height*.011],distant?9:18);
 for(let b=0;b<(distant?8:20);b++){
  const end=new THREE.Vector3().fromBufferAttribute(crown,Math.floor(random()*crown.count));
  const fraction=THREE.MathUtils.clamp((end.y-foot.y)/height-.20,.26,.72);
  const start=fraction<.43?foot.clone().lerp(mid,(fraction-.025)/(.43-.025)):mid.clone().lerp(top,(fraction-.43)/(.77-.43));
  const direction=end.clone().sub(start),len=direction.length();
  if(len<span*.025)continue;
  const fork=start.clone().lerp(end,.47);fork.y+=len*.09;
  const side=new THREE.Vector3(-direction.z,0,direction.x).normalize();
  const shoulder=start.clone().lerp(fork,.52).addScaledVector(side,len*.034*Math.sin(b));
  shoulder.y+=len*.023;
  limb([start,shoulder,fork,end],[len*.032,len*.025,len*.015,len*.0016]);
  const heading=Math.atan2(direction.z,direction.x);
  const tipLeaves=distant?3:7;
  for(let k=0;k<tipLeaves;k++){
   const t=.60+.40*k/(tipLeaves-1);
   buds.push({root:fork.clone().lerp(end,t),angle:heading+(k%2?-.82:.83)});
  }
  for(const sign of [-1,1]){
   const foot=fork.clone().lerp(end,random()*.36);
   const tip=end.clone().addScaledVector(side,sign*len*(.16+.2*random()));tip.y+=len*(random()-.3)*.31;
   const joint=foot.clone().lerp(tip,.53);joint.y+=len*.052;
   limb([foot,joint,tip],[len*.015,len*.009,len*.002]);
   const leafCount=distant?3:7;
   for(let j=0;j<leafCount;j++){
    const root=joint.clone().lerp(tip,j/(leafCount-1));
    const angle=Math.atan2(direction.z,direction.x)+(j%2?1:-1)*(.58+random()*.7);
    buds.push({root,angle});
   }
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(wood,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 geometry.userData.distantIndices=distantIndices;
 return {geometry,buds};
}
