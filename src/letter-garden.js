import * as THREE from 'three';
import {CHAPTERS,FINAL_TREE} from './core.js';

// Folded petals and two tapered leaves, painted once for each flower species.
function flower(kind){
 const positions=[],colors=[];
 const color=new THREE.Color();
 function triangle(a,b,c,tint,light){
  positions.push(...a,...b,...c);
  color.setHex(tint);
  for(const shade of light)colors.push(color.r*shade,color.g*shade,color.b*shade);
 }
 const h=[.42,.64,.49,.35][kind];
 const petal=[0xffbac9,0xffca44,0xf0702d,0xd4efff][kind];
 const count=[5,12,8,6][kind];
 const radius=[.102,.129,.11,.093][kind];
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3,b=a+Math.PI*2/3;
  const foot=t=>[Math.cos(t)*.009,0,Math.sin(t)*.009];
  const top=t=>[Math.cos(t)*.005,h,Math.sin(t)*.005];
  triangle(foot(a),foot(b),top(a),0x769044,[.24,.34,.89]);
  triangle(top(a),foot(b),top(b),0x769044,[.89,.34,.78]);
  const start=[0,h*(.14+i*.13),0],end=[Math.cos(a)*.16,start[1]+.12,Math.sin(a)*.16];
  for(const sign of [-1,1]){
   const mid=[end[0]*.5+sign*Math.sin(a)*.035,start[1]+.09,end[2]*.5-sign*Math.cos(a)*.035];
   triangle(start,mid,end,0x829740,[.34,sign<0?.69:.96,1]);
  }
 }
 const centre=[0,h,0];
 for(let i=0;i<count;i++){
  const a=i*2*Math.PI/count,span=2.85/count;
  const polar=(angle,r,y)=>[Math.cos(angle)*r,h+y+.32*Math.sin(angle)*r,Math.sin(angle)*r];
  const tip=polar(a,radius,kind===3?.065:.02+.012*Math.sin(i*8));
  for(const sign of [-1,1]){
   const edge=polar(a+sign*span,radius*.72,.027);
   triangle(centre,edge,tip,petal,[.44,1.1,1.32]);
  }
  triangle([0,h+.031,0],polar(a,.031,.012),polar(a+2*Math.PI/count,.031,.012),kind===1?0x713d19:0xffbd45,[1.3,.75,.94]);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();
 return g;
}

export function createLetterGarden(scene){
 const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.88});
 const beds=Array.from({length:4},(_,kind)=>{
  const mesh=new THREE.InstancedMesh(flower(kind),material,6*42);
  mesh.name='Keeper’s garden';mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.count=0;
  scene.add(mesh);
  return mesh;
 });
 const dummy=new THREE.Object3D();
 let key='',elapsed=0;
 return function update(state,dt){
  const next=state.garden.join(',')+'|'+state.heartwoodGrown;
  if(next!==key){elapsed=0;key=next;}
  else if(elapsed>=2.6)return;
  elapsed=Math.min(2.6,elapsed+dt);
  for(const bed of beds)bed.count=0;
  function place(kind,x,z,i,lag){
   const growth=THREE.MathUtils.smoothstep(elapsed,lag,lag+.84);
   if(!growth)return;
   dummy.position.set(x,-.022,z);
   dummy.rotation.set(.13*Math.cos(i),i*2.4,.21*Math.sin(i));
   dummy.scale.setScalar(growth*(.85+.36*Math.sin(i*71)+.17*Math.cos(i*7)));
   dummy.updateMatrix();
   const bed=beds[kind];
   bed.setMatrixAt(bed.count++,dummy.matrix);
  }
  state.garden.forEach((kind,index)=>{
   if(kind<0)return;
   const station=CHAPTERS[index];
   for(let i=0;i<18;i++){
    const a=i*2.4+index,r=.95+.84*(i%7)/7;
    place(kind,station.x+r*Math.cos(a),station.z+r*Math.sin(a),i,i*.055);
   }
   if(!state.heartwoodGrown)return;
   for(let i=0;i<24;i++){
    const a=index*Math.PI/3+Math.sin(i*4.2)*.47,r=1.8+i*.115+.27*Math.sin(7*i);
    place(kind,FINAL_TREE.x+r*Math.cos(a),FINAL_TREE.z+r*Math.sin(a),i+index,i*.07);
   }
  });
  for(const bed of beds)bed.instanceMatrix.needsUpdate=true;
 };
}
