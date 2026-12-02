import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Original weathered courtyard architecture. All wall footprints come from gameplay colliders. */
export function createRuins({rooms=[],walls=[],stoneMaterial,groundMaterial,rng=Math.random}={}){
 const group=new THREE.Group();group.name='The Fifth Season — overgrown courtyards';
 const blockGeo=new RoundedBoxGeometry(1,1,1,1,.045);
 const slabGeo=new RoundedBoxGeometry(1,1,1,1,.035);
 // A dedicated seamless stone material avoids applying a scanned rock UV atlas to box faces.
 const texSize=256,pixels=new Uint8Array(texSize*texSize*4),height=new Float32Array(texSize*texSize),normals=new Uint8Array(texSize*texSize*4);
 const hash=(x,y)=>{let h=Math.imul(x+6173,374761393)^Math.imul(y+107,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
 const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
 function noise(u,v,period){const x=u*period,y=v*period,ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy),wrap=n=>((n%period)+period)%period;return mix(mix(hash(wrap(ix),wrap(iy)),hash(wrap(ix+1),wrap(iy)),fx),mix(hash(wrap(ix),wrap(iy+1)),hash(wrap(ix+1),wrap(iy+1)),fx),fy);}
 for(let z=0;z<texSize;z++)for(let x=0;x<texSize;x++){const i=z*texSize+x,u=x/texSize,v=z/texSize,warpX=(noise(u,v,4)-.5)*.09,warpY=(noise(u+.23,v+.17,4)-.5)*.09;const m=noise(u+warpX,v+warpY,4)*.44+noise(u+warpX,v+warpY,8)*.27+noise(u,v,16)*.16+noise(u,v,32)*.09+noise(u,v,64)*.04,grain=(hash(x,z)-.5)*3.5,lichen=Math.max(0,noise(u+.14,v+.31,8)-.65)*5; height[i]=m*.20;const shade=110+m*34+grain;pixels[i*4]=shade;pixels[i*4+1]=shade+1+lichen;pixels[i*4+2]=shade-.5;pixels[i*4+3]=255;}
 for(let z=0;z<texSize;z++)for(let x=0;x<texSize;x++){const i=z*texSize+x,dx=height[z*texSize+(x+1)%texSize]-height[z*texSize+(x+texSize-1)%texSize],dz=height[((z+1)%texSize)*texSize+x]-height[((z+texSize-1)%texSize)*texSize+x],n=new THREE.Vector3(-dx*2,-dz*2,1).normalize();normals[i*4]=(n.x*.5+.5)*255;normals[i*4+1]=(n.y*.5+.5)*255;normals[i*4+2]=(n.z*.5+.5)*255;normals[i*4+3]=255;}
 const stoneTexture=new THREE.DataTexture(pixels,texSize,texSize,THREE.RGBAFormat);stoneTexture.colorSpace=THREE.SRGBColorSpace;stoneTexture.wrapS=stoneTexture.wrapT=THREE.RepeatWrapping;stoneTexture.magFilter=THREE.LinearFilter;stoneTexture.minFilter=THREE.LinearMipmapLinearFilter;stoneTexture.generateMipmaps=true;stoneTexture.needsUpdate=true;
 const stoneNormal=new THREE.DataTexture(normals,texSize,texSize,THREE.RGBAFormat);stoneNormal.wrapS=stoneNormal.wrapT=THREE.RepeatWrapping;stoneNormal.magFilter=THREE.LinearFilter;stoneNormal.minFilter=THREE.LinearMipmapLinearFilter;stoneNormal.generateMipmaps=true;stoneNormal.needsUpdate=true;
 const stone=new THREE.MeshStandardMaterial({color:0xbfc1b9,map:stoneTexture,normalMap:stoneNormal,normalScale:new THREE.Vector2(.20,.20),metalness:0,roughness:.98});
 const floor=stone.clone();floor.color.setHex(0xa9b0a0);floor.normalScale.set(.2,.2);
 const moss=new THREE.MeshStandardMaterial({color:0x566c41,roughness:1,emissive:0x203221,emissiveIntensity:.09});
 const seam=new THREE.MeshStandardMaterial({color:0x51554b,roughness:1});
 const ivy=new THREE.MeshStandardMaterial({color:0x658053,roughness:1,emissive:0x263923,emissiveIntensity:.08,side:THREE.DoubleSide});
 const blocks=[],caps=[],floors=[],debris=[],mosses=[],vines=[],backings=[],occluders=[],exitDoors=[];
 const v=(x,y,z,sx,sy,sz,a=0,tint=1)=>({x,y,z,sx,sy,sz,a,tint});
 const basis=o=>{const l=Math.hypot(o.dx??0,o.dz??1)||1;return {dx:(o.dx??0)/l,dz:(o.dz??1)/l};};
 const world=(r,x,z)=>{const b=basis(r);return {x:r.x+b.dz*x+b.dx*z,z:r.z-b.dx*x+b.dz*z};};
 const yaw=r=>{const b=basis(r);return Math.atan2(b.dx,b.dz);};
 const place=(array,r,x,y,z,sx,sy,sz,a=0,tint=1)=>{const p=world(r,x,z);array.push(v(p.x,y,p.z,sx,sy,sz,yaw(r)+a,tint));};
 // Solid base courses retain every collider's footprint, including rear and side walls.
 for(const w of walls){
  if(w.exitDoor)continue;
  const hw=Math.max(.08,w.halfWidth??.5),hd=Math.max(.08,w.halfDepth??.5),alongX=hw>=hd;
  const length=(alongX?hw:hd)*2,thickness=(alongX?hd:hw)*2;
  place(backings,w,0,.915,0,Math.max(.04,hw*2-.055),1.83,Math.max(.04,hd*2-.055),0,.94);
  const count=Math.max(1,Math.ceil(length/1.05)),pitch=length/count;
  for(let j=0;j<count;j++){
   const roll=rng(),courses=roll<.24?3:roll<.68?4:5,pos=-length/2+(j+.5)*pitch;
   for(let course=0;course<courses;course++){const thick=thickness*(1.005+rng()*.008);place(blocks,w,alongX?pos:0,.30+course*.61,alongX?0:pos,alongX?pitch-.009:thick,.602,alongX?thick:pitch-.009,(rng()-.5)*.009,.87+rng()*.21);}
   const top=courses*.61;
   if(rng()>.28){const capHeight=.13+rng()*.28;place(caps,w,alongX?pos:0,top+capHeight/2-.01,alongX?0:pos,alongX?pitch*.91:thickness*.98,capHeight,alongX?thickness*.98:pitch*.91,(rng()-.5)*.045,.86+rng()*.2);if(rng()<.65)place(mosses,w,alongX?pos:0,top+capHeight+.01,alongX?0:pos,alongX?pitch*.66:thickness*.65,.035,alongX?thickness*.6:pitch*.66,0,.8+rng()*.3);}
   else if(rng()<.6)place(mosses,w,alongX?pos:0,top+.012,alongX?0:pos,alongX?pitch*.7:thickness*.6,.025,alongX?thickness*.6:pitch*.7,0,.85);
  }
  // Tiny grounded rubble on the wall side, below the allowed low-step height.
  for(let j=0;j<3;j++){const pos=(rng()-.5)*length;place(debris,w,alongX?pos:hw+.22,.035,alongX?hd+.23:pos,.13+rng()*.25,.06,.13+rng()*.22,rng()*6.28,.8+rng()*.23);}
 }
 for(const r of rooms){
  const half=r.halfWidth??6.6,front=r.frontZ??-5.5,back=r.backZ??6.6;
  // Subtle variation and uneven seams make a continuous stone courtyard, with no raised obstacles.
  const size=1.16;
  for(let z=front+.35;z<back-.35;z+=size)for(let x=-half+.45;x<half-.35;x+=size){
   const xx=x+((Math.round(z/size)%2)*.10);const portals=r.portals||[{x:-2.6,halfWidth:1.5},{x:2.6,halfWidth:1.5}];if(z<front+1.25&&portals.some(portal=>Math.abs(xx-portal.x)<(portal.halfWidth??1.5)+.25))continue;place(floors,r,xx,.018,z,size-.025,.035,size-.025,(rng()-.5)*.012,.86+rng()*.22);
   if(rng()<.08)place(mosses,r,xx,.041,z,.25+rng()*.4,.012,.3+rng()*.4,rng()*6.28,.7+rng()*.45);
  }
  // Carved jambs sit outside the two actual openings; their lintels clear 3.2 metres.
  for(const portal of r.portals||[{x:-2.6,halfWidth:1.5},{x:2.6,halfWidth:1.5}]){
   const px=portal.x,pw=portal.halfWidth??1.5;
   for(const sign of [-1,1]){
    const x=px+sign*(pw+.19);
    for(let c=0;c<6;c++)place(blocks,r,x,.275+c*.54,front,.37,.52,1.03,0,.94+c*.008);
    place(caps,r,x,3.24,front,.52,.21,1.18,0,.96);
    // Ivy grows up jamb edges, leaving the opening and its view unobstructed.
    for(let j=0;j<8;j++){const y=.45+j*.30,xj=x+sign*.12+Math.sin(j*.9)*.07;place(vines,r,xj,y,front-.54,.15,.20,.025,(rng()-.5)*.5,.85+rng()*.35);}
   }
   const voussoirs=7,total=(pw+.43)*2,step=total/voussoirs;
   for(let i=0;i<voussoirs;i++){const dx=-total/2+(i+.5)*step,raised=.14*Math.cos(dx/(pw+.43)*Math.PI/2);place(caps,r,px+dx,3.52+raised,front,step-.018,.42,1.12,(i-3)*.014,.88+rng()*.19);}
   place(mosses,r,px,3.87,front,pw*1.5,.05,.7,0,.91);
  }
  // Rear corner pillar remains and slumped caps create depth above the intact wall bases.
  for(const sign of [-1,1])for(let course=0;course<7;course++)place(caps,r,sign*(half-.18),.28+course*.58,back-.25,.75,.55,.88,course===6?sign*.035:0,.87+rng()*.17);
 }
 // Rear exits remain physically legible until the letter advances the chapter.
 for(const w of walls.filter(w=>w.exitDoor)){
  const width=(w.halfWidth??1.5)*2,depth=(w.halfDepth??.5)*2,doorMaterial=stone.clone();doorMaterial.color.multiplyScalar(.83);
  const door=new THREE.Mesh(blockGeo,doorMaterial);door.name=`Courtyard ${w.chapter} rear exit`;door.position.set(w.x,1.525,w.z);door.rotation.y=yaw(w);door.scale.set(width,3.05,depth);door.castShadow=true;door.receiveShadow=true;door.userData.exitDoor=true;door.userData.chapter=w.chapter;group.add(door);occluders.push(door);exitDoors.push({door,chapter:w.chapter,lift:0,initialized:false});
  place(caps,w,0,3.46,0,width+.38,.4,depth+.12,0,.91);

 }
 function makeBatch(geo,mat,items,name){if(!items.length)return;const mesh=new THREE.InstancedMesh(geo,mat,items.length);mesh.name=name;const dummy=new THREE.Object3D();items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.a,0);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color().setScalar(p.tint));});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.castShadow=name==='Stone masonry'||name==='Broken upper courses';mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);if(['Solid masonry backing','Stone masonry','Broken upper courses'].includes(name))occluders.push(mesh);return mesh;}
 makeBatch(slabGeo,seam,backings,'Solid masonry backing');makeBatch(blockGeo,stone,blocks,'Stone masonry');makeBatch(blockGeo,stone,caps,'Broken upper courses');makeBatch(slabGeo,floor,floors,'Courtyard paving');makeBatch(blockGeo,stone,debris,'Grounded small debris');makeBatch(slabGeo,moss,mosses,'Moss seams and cap growth');const ivyShape=new THREE.Shape();ivyShape.moveTo(0,-1);for(let i=1;i<=12;i++){const t=i/12;ivyShape.lineTo(Math.sin(t*Math.PI)*(.62+(i%2)*.08),-1+t*2);}for(let i=11;i>=0;i--){const t=i/12;ivyShape.lineTo(-Math.sin(t*Math.PI)*(.62+(i%2)*.08),-1+t*2);}ivyShape.closePath();makeBatch(new THREE.ShapeGeometry(ivyShape,2),ivy,vines,'Jamb ivy');
 const stats=Object.freeze({rooms:rooms.length,colliderWallSegments:walls.length,wallBaseFootprintsMatched:true,exitDoors:exitDoors.length,portalClearHeight:3.2,portalOpenings:rooms.reduce((n,r)=>n+(r.portals?.length??2),0),masonryBlocks:blocks.length,upperCourseStones:caps.length,pavingSlabs:floors.length,smallDebris:debris.length,mossPatches:mosses.length,ivyLeaves:vines.length,drawBatches:group.children.length,largestFloorStep:.06,source:'Original courtyard geometry with original seamless procedural gray-stone albedo/normal; no atlas or metallic maps'});
 function update(core,dt=0){const state=core?.state||core||{};const step=Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));for(const entry of exitDoors){const target=(state.chapter??0)>entry.chapter?3.4:0;if(!entry.initialized){entry.lift=target;entry.initialized=true;}else entry.lift=THREE.MathUtils.damp(entry.lift,target,7,step);if(Math.abs(entry.lift-target)<.01)entry.lift=target;entry.door.position.y=1.525+entry.lift;entry.door.userData.open=target>0;}}
 return {group,stats,update,occluders};
}
