import {Box3,BufferAttribute,BufferGeometry,Group,Mesh,Sphere,Vector3} from 'three';

// Static indexed detail only. Split the index into local groups without
// cutting triangles or duplicating the position, UV, colour and normal buffers.
export function detailCells(geometry,material,name,size,castShadow){
 const result=new Group(),bins=new Map();
 const pos=geometry.attributes.position,src=geometry.index.array;
 const v=new Vector3();
 result.name=name;
 for(let i=0;i<src.length;i+=3){
  v.fromBufferAttribute(pos,src[i]);
  const key=Math.floor(v.x/size)*65536+Math.floor(v.z/size);
  let bin=bins.get(key);
  if(!bin){bin={bounds:new Box3(),index:[]};bins.set(key,bin);}
  for(let k=i;k<i+3;k++){
   bin.index.push(src[k]);
   bin.bounds.expandByPoint(v.fromBufferAttribute(pos,src[k]));
  }
 }
 for(const {index,bounds} of bins.values()){
  const g=new BufferGeometry();
  for(const [key,a] of Object.entries(geometry.attributes))g.setAttribute(key,a);
  g.setIndex(new BufferAttribute(new src.constructor(index),1));
  g.boundingBox=bounds.expandByScalar(.025);
  g.boundingSphere=bounds.getBoundingSphere(new Sphere());
  const mesh=new Mesh(g,material);
  mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=castShadow;
  result.add(mesh);
 }
 return result;
}
