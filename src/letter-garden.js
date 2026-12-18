import * as THREE from 'three';
import {getPlayerElevation,ruinWallAt,obstacleAt,isCryptStairs,CHAPTERS,FINAL_TREE} from './core.js';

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
 const radius=[.087,.106,.094,.082][kind];
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3,b=a+Math.PI*2/3;
  const foot=t=>[Math.cos(t)*.009,0,Math.sin(t)*.009];
  const top=t=>[Math.cos(t)*.005,h,Math.sin(t)*.005];
  triangle(foot(a),foot(b),top(a),0x769044,[.24,.34,.89]);
  triangle(top(a),foot(b),top(b),0x769044,[.89,.34,.78]);
  const leaf=(t,side)=>{
   const arc=Math.sin(t*Math.PI),w=side*.026*arc,r=t*(.114+i*.012);
   return [Math.cos(a)*r-w*Math.sin(a),h*(.14+i*.13)+t*.077+arc*(.037-.009*Math.abs(side)),Math.sin(a)*r+w*Math.cos(a)];
  };
  for(let j=0;j<4;j++)for(const side of [-1,1]){
   const t=j/4,u=t+.25,l=.34+.42*t;
   if(j)triangle(leaf(t,0),leaf(t,side),leaf(u,0),0x68953e,[l+.11,l,l+.19]);
   if(j<3)triangle(leaf(t,side),leaf(u,side),leaf(u,0),0x68953e,[l,l+.09,l+.19]);
  }
 }
 for(let i=0;i<count;i++){
  const a=i*2*Math.PI/count+.035*Math.sin(i*8),span=2.8/count;
  const polar=(angle,r,y)=>[Math.cos(angle)*r,h+y+.32*Math.sin(angle)*r,Math.sin(angle)*r];
  const reach=radius*(1+.08*Math.sin(12.3*i)),lift=kind===3?.052:.018+.009*Math.cos(i*7);
  // A vein through the middle, rolled edges and a rounded outer lip.
  const point=(t,side)=>{
   const w=side*span*Math.sqrt(1-t*t);
   return polar(a+w,reach*t,lift*t*t+.009*Math.sin(t*Math.PI)*(side*side-.45));
  };
  const rows=[0,.36,.69,.88,.97,1];
  for(let j=1;j<rows.length;j++)for(const side of [-1,1]){
   const t=rows[j-1],u=rows[j],v=.5+.64*t;
   if(t)triangle(point(t,0),point(t,side),point(u,0),petal,[v-.07,v+.04,v]);
   if(u<1)triangle(point(t,side),point(u,side),point(u,0),petal,[v+.04,v+.14,v]);
  }
 }
 for(let j=0;j<12;j++){
  const rim=k=>[.019*Math.cos(k*Math.PI/6),h+.004,.019*Math.sin(k*Math.PI/6)];
  triangle([0,h+.018,0],rim(j),rim(j+1),kind===1?0x713d19:0xffae32,[1.24,.64,.82]);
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
   dummy.position.set(x,getPlayerElevation({},{x,z})-.022,z);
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
    const site={x:station.x+r*Math.cos(a),z:station.z+r*Math.sin(a)};
    if(!ruinWallAt(site)&&!obstacleAt(site)&&!isCryptStairs(site))place(kind,site.x,site.z,i,i*.055);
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
