import * as T from 'three';

// Ground vertices are one metre apart. Interpolate the two rendered triangles
// when placing new roots and the camera, leaving stairs and puzzle floors level.
export function rollingGround(ground,protectedSite,bank){
 const w=250,h=320,g=new T.PlaneGeometry(w,h,w,h),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)+42,z=45-p.getY(i);
  if(protectedSite(x,z))continue;
  const slope=T.MathUtils.smoothstep(bank(x,z),6.9,11);
  const distant=T.MathUtils.smoothstep(Math.hypot((x-39)*1.12,z-53),43,70);
  const rise=.48+.22*Math.sin(x*.47+z*.18)+.16*Math.cos(z*.67-x*.33)+.1*Math.sin(x*1.5+Math.cos(z));
  p.setZ(i,slope*rise*(.63+3.9*distant));
 }
 // Ease down to the protected apron over several rings of vertices.
 for(let pass=0;pass<4;pass++){
  const prev=p.array.slice();
  for(let i=w+2;i<p.count-w-2;i++){
   if(!p.getZ(i)||i%(w+1)===0||i%(w+1)===w)continue;
   const border=Math.min(...[-1,1,-w-1,w+1].map(d=>prev[(i+d)*3+2]));
   p.setZ(i,Math.min(p.getZ(i),border+.19));
  }
 }
 g.computeVertexNormals();ground.geometry.dispose();ground.geometry=g;
 return (x,z)=>{
  const u=x+83,v=z+115,a=Math.floor(u),b=Math.floor(v);
  if(a<0||b<0||a>=w||b>=h)return 0;
  const i=b*(w+1)+a,f=u-a,k=v-b;
  return f+k<=1?p.getZ(i)*(1-f-k)+p.getZ(i+1)*f+p.getZ(i+w+1)*k
   :p.getZ(i+w+2)*(f+k-1)+p.getZ(i+1)*(1-k)+p.getZ(i+w+1)*(1-f);
 };
}

export function meadow(group,path,height,allowed){
 let seed=3019;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const sets={wildflower:[],rush:[],windfall:[],brush:[]};
 const sites=[],batches=[];
 for(let i=0;i<380;i++){
  const p=path.getPointAt(i/380),d=path.getTangentAt(i/380);
  const side=(i%2?1:-1)*(.68+rand()*2.2);
  sites.push([p.x+side*d.z,p.z-side*d.x]);
 }
 for(let i=0;i<570;i++)sites.push([rand()*94-5,rand()*86+8]);
 for(const [x,z] of sites){
  if(!allowed(x,z,.25))continue;
  const patch=rand();
  for(let i=0;i<10;i++){
   const a=rand()*6.283,r=rand()**.62*1.3;
   const X=x+r*Math.sin(a),Z=z+r*Math.cos(a);
   if(!allowed(X,Z,.19))continue;
   const pack=[X,height(X,Z),Z,.57+.66*rand(),rand()*6.283];
   sets.rush.push(pack);
   if(patch>.51&&i<6)sets.wildflower.push(pack);
   if(i<6)sets.windfall.push(pack);
   if(i<3&&patch<.51&&allowed(X,Z,.92))sets.brush.push(pack);
  }
 }
 // Leaf blades, cupped petals and curled litter share a tapered strip.
 for(const [form,plants] of Object.entries(sets)){
  const xyz=[],colors=[],ids=[];
  function strip(x,y,z,a,length,rise,arc,width,tint,steps=3){
   const c=Math.cos(a),s=Math.sin(a),color=new T.Color(tint);
   for(let j=0;j<=steps;j++){
    const t=j/steps,mid=Math.sin(t*Math.PI),base=xyz.length/3;
    for(const side of [-1,1]){
     const w=width*(.1*(1-t)+mid)*side;
     xyz.push(x+c*length*t-s*w,y+rise*t+mid*arc+w*.28,z+s*length*t+c*w);
     const shade=.52+.58*t+.09*side;
     colors.push(color.r*shade,color.g*shade,color.b*shade);
    }
    if(j)ids.push(base-2,base,base-1,base,base+1,base-1);
   }
  }
  if(form==='wildflower'){
   strip(0,0,0,0,.028,.24,.022,.007,0x638042);
   for(let k=0;k<6;k++)strip(.028,.24,0,k*1.047,.055,.021,-.009,.023,k%2?0xffeedc:0xffc6ba,4);
   for(let k=0;k<3;k++)strip(.028,.244,0,k*2.094,.023,.012,.004,.018,0xffae16);
  }else if(form==='windfall'){
   for(let i=0;i<8;i++){
    const a=rand()*6.28;
    strip(.29*Math.sin(a),.019+rand()*.014,.27*Math.cos(a),a,.098+rand()*.103,.005,.018,.043,[0xbe5320,0xe58b2a,0x9b3917,0xd8a337][i%4],4);
   }
  }else{
   const bush=form==='brush';
   for(let i=0;i<(bush?17:9);i++){
    const a=i*2.4+.26*rand(),r=rand()*.12;
    strip(r*Math.cos(a),-.024,r*Math.sin(a),a,bush?.26+rand()*.38:.05+rand()*.18,
     (bush?.34:.19)*(.45+rand()),bush?.24:.072,bush?.072:.014,
     bush?[0x366037,0x527738,0x718b42][i%3]:[0x789535,0x5b872c,0x96ae48][i%3],bush?5:3);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(ids);geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91});
  mat.userData.plantForm=form;
  const mesh=new T.InstancedMesh(geo,mat,plants.length),dummy=new T.Object3D();
  mesh.name='Forest verge '+form;mesh.receiveShadow=true;
  plants.forEach(([x,y,z,s,a],i)=>{
   dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.scale.setScalar(s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  });
  mesh.computeBoundingSphere();
  batches.push({mesh,full:mesh.instanceMatrix.array.slice(),plants});
  group.add(mesh);
 }

 let px=Infinity,pz=Infinity;
 return state=>{
  const p=state.position;
  for(const {mesh} of batches)mesh.visible=!state.inCrypt;
  if(!p||state.inCrypt||Math.hypot(p.x-px,p.z-pz)<3)return;
  px=p.x;pz=p.z;
  for(const {mesh,full,plants} of batches){
   const radius=mesh.material.userData.plantForm==='brush'?42:24;
   let count=0;
   for(let i=0;i<plants.length;i++){
    const [x,,z]=plants[i];
    if((x-px)**2+(z-pz)**2>radius*radius)continue;
    mesh.instanceMatrix.array.set(full.subarray(i*16,i*16+16),16*count++);
   }
   mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
  }
 };
}
