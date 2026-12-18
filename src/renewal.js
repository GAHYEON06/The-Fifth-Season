import * as T from 'three';
import {FINAL_TREE as origin,ruinWallAt,isWater} from './core.js';

import {sapling} from './sapling.js';

export function renewal(parent,ground,seasonal,rootFlare){
 const fresh=new T.Color(0xc0eb72),layers=[],matrix=new T.Matrix4(),tint=new T.Color();
 let age=0,reply=-1,seed=156;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // Test the full-grown local root mesh once, independent of the animated tree scale.
 const root=rootFlare&&new T.Mesh(rootFlare.geometry,rootFlare.material);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 function onRoot(p){
  if(!root||p.d>5)return false;
  ray.ray.origin.set(p.x-origin.x,2,p.z-origin.z);
  const hit=ray.intersectObject(root,false)[0];
  return hit&&hit.point.y>p.y+.056;
 }
 function plant(wood){
  const sites=[];
  for(let i=0;i<(wood?65:690);i++){
   const a=rand()*6.283,d=wood?4.6+rand()*8:1.45+rand()**.83*9;
   const x=origin.x+d*Math.cos(a),z=origin.z+d*Math.sin(a);
   if((!wood&&d<2.55&&rand()<.68)||isWater(x,z)||ruinWallAt({x,z})||wood&&((x-origin.x)*.69-(z-origin.z)*.72<-.9||sites.some(q=>Math.hypot(q.x-x,q.z-z)<1.52)))continue;
   const rotation=rand()*6.28,offset=rand(),size=rand();
   // Keep a few pioneers among the roots for the puzzle. The main meadow
   // waits for the knock, even if the player has spent minutes at the wheel.
   const pioneer=offset<.11;
   const delay=.13+(d-1.45)*.56+.17*Math.sin(a*4+d*.44)+.24*offset;
   sites.push({x,z,y:ground(x,z)-.025,a:rotation,d:d+offset*.85,s:wood?.8+size*1.42:.56+size*.88,pioneer,delay});
  }
  const kinds=wood?['Hazel','Willow','Crab apple']:['Daisy','Lupine','Poppy','Buttercup'];
  kinds.forEach((name,index)=>{
   const patch=sites.filter((p,i)=>i%kinds.length===index);
   // Only flowers along the low ending shot need the rounded close-up mesh.
   const close=[],far=[];
   patch.forEach((p,i)=>{
    const dx=p.x-origin.x,dz=p.z-origin.z;
    if(!wood&&onRoot(p))return;
    // Keep the low tracking shot clear of tall flower heads.
    if(!wood&&dz>1.8&&dz<8.7&&Math.abs(dx*.808+dz*.589)<.54)p.s*=.58;
    p.color=palette[i%4];
    const besideTrack=!wood&&dz>0&&dz<7.5&&Math.abs(dx*.808+dz*.589)<1.85;
    (besideTrack?close:far).push(p);
   });
   function layer(sites,detail){
    // A single contiguous prefix can be submitted as the wave passes.
    sites.sort((a,b)=>wood?a.d-b.d:Number(b.pioneer)-Number(a.pioneer)||a.delay-b.delay);
    const mesh=sapling(wood,index,sites.length,detail);
    mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.name=name+(detail?' • near':'');
    sites.forEach((p,i)=>mesh.setColorAt(i,p.color));
    layers.push({sites,mesh,wood,last:new Float32Array(sites.length).fill(-1)});
    return mesh;
   }
   const flowers=layer(far,false);
   if(close.length)flowers.add(layer(close,true));
   parent.add(flowers);
  });
 }
 const palette=[0xffe7c8,0xfffbea,0xffefbe,0xe1efff].map(v=>new T.Color(v));
 function draw(){
  for(const {sites,mesh,wood,last} of layers){
   let active=0;
   let dirty=false;
   for(let i=0;i<sites.length;i++){
    const p=sites[i],elapsed=(p.pioneer?age:reply)-p.delay;
    const f=wood?reply*.23+.10-p.d*.067:elapsed;
    // Stem, opening petals, then a brief warm highlight at the leading edge.
    if(f>0)active=i+1;
    // Dormant stems and fully unfolded petals are stationary. Keep them
    // resident, including when a new journey starts on the same page.
    const phase=Math.max(0,Math.min(f,2));
    if(last[i]===phase)continue;
    last[i]=phase;dirty=true;
    const a=T.MathUtils.smoothstep(f,0,wood?.52:.92)*p.s;
    mesh.geometry.attributes.opening.setX(i,Math.max(0,wood?(f-.14)*2.32:(elapsed-.23)*1.28));
    if(!wood){
     const flash=Math.max(0,1-Math.abs(elapsed-1.05)/.67);
     mesh.setColorAt(i,tint.copy(p.color).multiplyScalar(1+.78*flash*flash));
    }
    matrix.makeRotationY(p.a).scale(scale.set(a,a,a)).setPosition(p.x,p.y,p.z);mesh.setMatrixAt(i,matrix);
   }
   mesh.count=active;
   if(!dirty)continue;
   if(!wood&&mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   mesh.geometry.attributes.opening.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true;
  }
 }
 const scale=new T.Vector3(),crowns=[];
 function prepare(){
  if(layers.length)return;
  plant(false);plant(true);
  for(const batch of seasonal){
   if(!batch.leaves)continue;
   const nearby=[];
   batch.positions.forEach((p,i)=>{
    const delay=Math.hypot(p.x-origin.x,p.z-origin.z)*.24;
    if(delay<8.1)nearby.push({i,delay});
   });
   if(nearby.length)crowns.push({mesh:batch.mesh,nearby});
  }
  for(const l of layers)l.mesh.visible=false;
 }
 return {prepare,answer(){reply=0},update(dt,s){
  if(!s.heartwoodGrown||s.chapter!==6){
   age=0;reply=-1;for(const l of layers)l.mesh.visible=false;return;
  }
  prepare();
  for(const l of layers)l.mesh.visible=!l.wood||reply>=0;
  if(age<8||reply>=0&&reply<8){
   age+=dt;if(reply>=0)reply+=dt;draw();
   // A wave of fresh growth passes through the existing crowns beyond the wall.
   if(reply>0)for(const batch of crowns){
    const fullness=batch.mesh.geometry.getAttribute('leafFullness');
    let dirty=false;
    for(const {i,delay} of batch.nearby){
     const t=reply-delay;
     if(t<0||t>1.8)continue;
     batch.mesh.getColorAt(i,tint);tint.lerp(fresh,1-Math.exp(-dt*3));
     batch.mesh.setColorAt(i,tint);dirty=true;
     if(fullness)fullness.setX(i,T.MathUtils.damp(fullness.getX(i),1,3,dt));
    }
    if(dirty){batch.mesh.instanceColor.needsUpdate=true;if(fullness)fullness.needsUpdate=true}
   }
  }
 }};
}
