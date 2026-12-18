import * as T from 'three';

// One provenance per court. Each tuft shares a root so the lantern can wilt
// both the cupped petals and their stems without leaving flowers in the air.
const varieties=[
 [0xfff4d5,0xe8ab61,5,.35], [0xf6b994,0x9b4932,6,.43],
 [0xacc8ff,0x605199,5,.54], [0xf78177,0x922138,4,.45],
 [0xb6ebff,0x4a8ebc,7,.32], [0xffcd58,0xa46130,8,.49],
 [0xffe1f1,0xb35b85,5,.46]
];
function flower(id){
 const [rim,base,count,h]=varieties[id];
 const v=[],colors=[],indices=[],P=T.Vector3;
 function add(p,c){
  v.push(p.x,p.y,p.z);colors.push(...new T.Color(c).toArray());return v.length/3-1;
 }
 function span(a,b,c,d){indices.push(a,b,c,c,b,d)}
 const head=new P(.082,h,.04);
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3;
  const foot=new P(.007*Math.sin(a),-.03,.007*Math.cos(a));
  add(foot,0x3a4a20);add(foot.clone().add(head),0x879249);
  span(2*i,2*i+1,(2*i+2)%6,(2*i+3)%6);
 }
 for(let i=0;i<6;i++){
  const a=i*2.4,dir=new P(Math.cos(a),0,Math.sin(a)),across=new P(-dir.z,0,dir.x);
  const joint=head.clone().multiplyScalar(.12+.052*i);
  for(let j=0;j<=4;j++){
   const t=j/4;
   const p=joint.clone().addScaledVector(dir,t*(.21-.018*i));
   p.y+=.14*Math.sin(t*1.91)-.056*t*t;
   const w=.032*Math.sin(t*Math.PI),k=v.length/3;
   add(p.clone().addScaledVector(across,w),0x486635);add(p.clone().add(new P(0,w*.44,0)),0x9eae4f);
   add(p.clone().addScaledVector(across,-w),0x647940);
   if(j){span(k-3,k-2,k,k+1);span(k-2,k-1,k+1,k+2)}
  }
 }
 const rotate=new T.Euler(.37,0,-.47);
 for(let i=0;i<count;i++){
  const a=i*2*Math.PI/count;
  for(let j=0;j<=4;j++){
   const t=j/4,r=.009+.067*t,w=.134/count*Math.sin(t*2.84);
   const k=v.length/3;
   for(const side of [-1,0,1]){
    const p=new P(r,.037*t*t+.011*Math.abs(side)*Math.sin(Math.PI*t),side*w);
    p.applyAxisAngle(new P(0,1,0),a).applyEuler(rotate).add(head);
    add(p,new T.Color(base).lerp(new T.Color(rim),Math.sqrt(t)));
   }
   if(j){span(k-3,k-2,k,k+1);span(k-2,k-1,k+1,k+2)}
  }
 }
 const top=add(new P(0,.022,0).applyEuler(rotate).add(head),0xffe59b);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  add(new P(.021*Math.cos(a),.005,.021*Math.sin(a)).applyEuler(rotate).add(head),0xff9a28);
  indices.push(top,top+1+i,top+1+(i+1)%8);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 return g;
}

export function livingVerge(group,path,rooms,chapters,height,allowed){
 let seed=17431;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const plants=chapters.map(()=>[]),perches=[];
 const dummy=new T.Object3D();
 function clump(id,x,z,size){
  for(let j=0;j<size;j++){
   const angle=rand()*6.283,r=Math.sqrt(rand())*.63;
   const X=x+Math.cos(angle)*r,Z=z+Math.sin(angle)*r;
   if(!allowed(X,Z))continue;
   const y=height(X,Z),s=.53+.63*rand();
   dummy.position.set(X,y-.009,Z);
   dummy.scale.setScalar(s);dummy.rotation.set(.28*rand()-.14,rand()*6.28,.31*rand()-.15);
   dummy.updateMatrix();plants[id].push(dummy.matrix.clone());
   if(j===0)perches.push({x:X,y:y+varieties[id][3]*s,z:Z,id,phase:rand()*6.28});
  }
 }
 for(let i=0;i<78;i++){
  const t=(i+.5)/78,p=path.getPointAt(t),d=path.getTangentAt(t);
  const r=(i%2?1:-1)*(2.1+rand()*1.9);
  let id=0;
  for(let j=1;j<chapters.length;j++)if(Math.hypot(p.x-chapters[j].x,p.z-chapters[j].z)<Math.hypot(p.x-chapters[id].x,p.z-chapters[id].z))id=j;
  clump(id,p.x+r*d.z,p.z-r*d.x,6);
 }
 for(const room of rooms)for(const side of [-1,1]){
  for(const [u,v] of [[1.9,-.52],[2.81,.26],[4.71,room.frontZ-.83],[.91,room.frontZ-.57],[4.45,3.12]]){
   clump(room.chapter,room.x+side*u*room.dz+v*room.dx,room.z-side*u*room.dx+v*room.dz,9);
  }
 }
 for(const id of [0,6]){
  const p=chapters[id];
  for(let j=0;j<10;j++)clump(id,p.x+Math.cos(2.4*j)*3.7,p.z+Math.sin(2.4*j)*3.7,9);
 }
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide});
 material.userData.plantForm='wildflower';
 const beds=plants.map((sites,id)=>{
  const bed=new T.InstancedMesh(flower(id),material,sites.length);
  sites.forEach((m,i)=>bed.setMatrixAt(i,m));bed.computeBoundingSphere();bed.receiveShadow=true;
  bed.name='Court wildflowers '+id;group.add(bed);return bed;
 });
 // Each wing pivots at the thorax. Two scalloped lobes, dark borders and pale centres.
 const xyz=[],tints=[];
 const edge=[[0,0],[.34,-.54],[.97,-.76],[1.05,-.59],[.87,-.08],[.66,.04],[.79,.25],[.55,.55],[.12,.39],[0,0]];
 function point([x,z],s,c){xyz.push(x*s,0,z*s);tints.push(c,c,c)}
 for(let i=1;i<edge.length;i++){
  const a=edge[i-1],b=edge[i];
  point([0,0],1,.12);point(a,.81,1);point(b,.81,1);
  for(const [p,r] of [[a,.81],[b,.81],[a,1],[a,1],[b,.81],[b,1]])point(p,r,r===1?.018:.24);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 const wings=new T.InstancedMesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),32);
 wings.frustumCulled=false;wings.name='Orchard butterflies';group.add(wings);
 let clock=0;
 return (dt,state,field)=>{
  const p=state.position;clock+=dt;
  for(const bed of beds)bed.visible=!state.inCrypt&&bed.boundingSphere.distanceToPoint(new T.Vector3(p.x,1,p.z))<23;
  wings.visible=!state.inCrypt;if(state.inCrypt)return;
  let n=0;
  for(const perch of perches){
   if(n>=32)break;
   const {x,y,z,id,phase}=perch,d=Math.hypot(p.x-x,p.z-z);
   if(d>11||d<1.45)continue;
   const seasons=field.probe(perch),scale=.085*Math.max(0,1-seasons[2]-seasons[3])*Math.min(1,d-1.45,(11-d)*.5);
   const a=clock*1.15+phase,flight=.5+.5*Math.sin(clock*.8+2*phase);
   dummy.position.set(x+.18*flight*Math.cos(a),y+.13+.54*flight+.053*Math.sin(4*a),z+.19*flight*Math.sin(a));
   for(const sign of [-1,1]){
    dummy.rotation.set(.23,-a,sign*(.52+.67*Math.sin(clock*37+phase))+(sign<0?Math.PI:0),'YXZ');
    dummy.scale.setScalar(scale);dummy.updateMatrix();
    wings.setMatrixAt(n,dummy.matrix);wings.setColorAt(n++,new T.Color(varieties[id][0]));
   }
  }
  wings.count=n;wings.instanceMatrix.needsUpdate=true;if(wings.instanceColor)wings.instanceColor.needsUpdate=true;
 };
}
