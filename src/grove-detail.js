import {BufferAttribute,BufferGeometry} from 'three';

// Far crowns keep every twig and bud. Use the same positions, normals, UVs
// and seasonal attributes for both distances. The shorter index lists are
// uploaded with the full list at startup, never during the first camera turn.
const blade=[1,4,3,1,5,4,3,4,9,9,4,10,4,5,10,10,5,11,9,10,13,10,11,13];
const shoot=[0,1,6,6,1,7,1,2,7,7,2,8];
export function crownIndex(geometry){
 const coarse=geometry.userData.distantIndices;
 if(coarse?.length&&geometry.index&&coarse.length<geometry.index.count){
  const src=geometry.index.array,array=new src.constructor(src.length+coarse.length);
  array.set(src);array.set(coarse,src.length);
  return {index:new BufferAttribute(array,1),first:src.length,coarse:coarse.length};
 }
 const type=geometry.userData.crownGrid;
 if(!geometry.index||!type)return;
 const stride=type==='blade'?15:9,pattern=type==='blade'?blade:shoot;
 const src=geometry.index.array,count=geometry.attributes.position.count;
 if(count%stride)return;
 const array=new src.constructor(src.length+count/stride*pattern.length);
 array.set(src);
 let i=src.length;
 for(let start=0;start<count;start+=stride)for(const k of pattern)array[i++]=start+k;
 return {index:new BufferAttribute(array,1),first:src.length,coarse:i-src.length};
}

export function groveDetail(){
 const shared=new WeakMap(),entries=[];
 function register(mesh,sites){
  const g=mesh.geometry;
  if(!(g.userData.crownGrid||g.userData.distantIndices)||!sites.length)return;
  let range=shared.get(g.index);
  if(!range){
   range=crownIndex(g);
   if(!range)return;
   shared.set(g.index,range);
  }
  const local=new BufferGeometry();
  for(const key in g.attributes)local.setAttribute(key,g.attributes[key]);
  local.userData={...g.userData};
  local.setIndex(range.index);
  local.setDrawRange(0,range.first);
  mesh.geometry=local;
  entries.push({sites,range,local,far:false});
 }
 let x=Infinity,z=Infinity;
 function update(eye){
  if((eye.x-x)**2+(eye.z-z)**2<.25)return;
  x=eye.x;z=eye.z;
  for(const e of entries){
   let far=true;
   for(const p of e.sites){
    const radius=23*Math.max(.55,p.s||1)+(e.far?0:4);
    if((p.x-x)**2+(p.z-z)**2<radius*radius){far=false;break}
   }
   if(e.far===far)continue;
   const {first,coarse}=e.range;
   e.local.setDrawRange(far?first:0,far?coarse:first);
   e.far=far;
  }
 }
 return {register,update};
}
