import * as THREE from 'three';
import {FIREFLY_SITES,FINAL_TREE} from './core.js';

// A single soft point sprite batch for captive, travelling and returning lights.
export function createFireflies(scene){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),glow=ctx.createRadialGradient(32,32,0,32,32,32);
 for(const [r,a] of [[0,1],[.12,1],[.2,.45],[.5,.11],[1,0]])glow.addColorStop(r,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
 const geometry=new THREE.BufferGeometry(),count=FIREFLY_SITES.length*6+20;
 const points=new THREE.BufferAttribute(new Float32Array(count*3),3);
 const colors=new THREE.BufferAttribute(new Float32Array(count*3),3);
 geometry.setAttribute('position',points);geometry.setAttribute('color',colors);
 const lights=new THREE.Points(geometry,new THREE.PointsMaterial({
  map:new THREE.CanvasTexture(canvas),size:.24,vertexColors:true,
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false
 }));
 lights.frustumCulled=false;scene.add(lights);
 const tint=[0xbfff79,0xffeb76,0xff973a,0x90dfff].map(c=>new THREE.Color(c));
 const gold=new THREE.Color(0xffda65);
 const spark=new THREE.Vector3();
 return function update(state,time,camera,sprinting){
  let n=0;
  for(const [index,site] of FIREFLY_SITES.entries()){
   const freed=state.solved.includes(site.id);
   const home=freed&&state.heartwoodGrown;
   if(!freed&&state.chapter!==site.chapter)continue;
   if(state.inCrypt&&(!freed||home))continue;
   const centre=home?FINAL_TREE:freed?state.position:site;
   const distance=Math.hypot(centre.x-state.position.x,centre.z-state.position.z);
   if(distance>22)continue;
   const color=freed?gold:tint[site.requiredSeason];
   for(let j=0;j<(home?6:freed?1:4);j++){
    const phase=index*2.4+j*1.57,angle=time*(home?.42:.86)+phase;
    const radius=home?2.1+.8*Math.sin(time*.7+phase):freed?1.45:.58;
    const height=home?2.8+2*Math.sin(time*.48+phase):freed?camera.position.y-.62:1.65;
    points.setXYZ(n,centre.x+radius*Math.cos(angle),height+.25*Math.sin(2*angle+j),centre.z+radius*Math.sin(angle));
    const pulse=1.25+.85*Math.sin(time*3+phase);
    colors.setXYZ(n++,color.r*pulse,color.g*pulse,color.b*pulse);
   }
  }
  // Lights sweep past the edges of the view without covering the aiming point.
  if(sprinting&&state.rushSeconds>0){
   for(let i=0;i<20;i++){
    const t=(time*1.45+i*.618)%1;
    const side=i%2?1:-1;
    spark.set(side*(1.15+.42*Math.sin(i*18)),.76*Math.sin(i*7+time),-4.8+4*t);
    spark.applyQuaternion(camera.quaternion).add(camera.position);
    points.setXYZ(n,spark.x,spark.y,spark.z);
    const glow=Math.sin(t*Math.PI)*Math.min(1,state.rushSeconds);
    colors.setXYZ(n++,glow,glow*.68,glow*.16);
   }
  }
  geometry.setDrawRange(0,n);lights.visible=n>0;points.needsUpdate=colors.needsUpdate=true;
 };
}
