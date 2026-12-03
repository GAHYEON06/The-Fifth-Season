import * as THREE from 'three';

// One fieldstone mesh, rotated and stretched inside the missing cut-stone facing.
export function rubbleStone(){
 const outline=[[-.50,-.19],[-.27,-.47],[.26,-.48],[.51,-.18],[.42,.28],[.08,.49],[-.40,.36]];
 const positions=[],uvs=[];
 const ring=(i,top)=>{
  const [x,z]=outline[i];
  return top ? [x*.81+.04,.28+.12*Math.sin(i*2.4),z*.76] : [x,-.44+.045*Math.cos(i),z];
 };
 function face(a,b,c){
  positions.push(...a,...b,...c);
  for(const [x,y,z] of [a,b,c])uvs.push(.5+.55*x+.36*z,.5+.79*y-.18*z);
 }
 for(let i=0;i<outline.length;i++){
  const next=(i+1)%outline.length, a=ring(i,false),b=ring(next,false),c=ring(next,true),d=ring(i,true);
  face(a,d,c);face(a,c,b);face(d,[.015,.49,-.04],c);face(a,b,[0,-.48,0]);
 }
 const mesh=new THREE.BufferGeometry();
 mesh.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 mesh.computeVertexNormals();
 return mesh;
}

export function layExposedCore({wall,alongX,pos,pitch,thickness,base,crest,place,rubble}){
 const add=(along,across,y,width,depth,height,turn,tint)=>{
  place(rubble,wall,alongX?along:across,y,alongX?across:along,alongX?width:depth,height,alongX?depth:width,turn,tint);
 };
 // Two leaves of broken ashlar expose uneven, tightly bedded rubble in between.
 const rows=crest?3:2;
 for(let row=0;row<rows;row++){
  const pieces=row===0?4:row===1?3:2;
  for(let n=0;n<pieces;n++){
   const wave=Math.sin(pos*6.4+n*4.3+row*9.1);
   const u=(n+.5)/pieces-.5;
   const lift=.19+row*.275;
   const height=.41+.10*wave;
   const center=pos+u*pitch*(1-row*.18);
   for(const side of [-1,1]){
    add(center,side*thickness*(.215-row*.031),base+lift,
     pitch/pieces*(1.16-row*.075),thickness*(.61-row*.05),height,
     .20*wave+side*.09,.67+.13*Math.abs(wave));
   }
  }
 }
}
