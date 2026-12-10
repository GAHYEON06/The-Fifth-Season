import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {dressMachine,patinatedSurface} from './machine-fittings.js';
import {createKeeperRepair} from './keeper-marks.js';

/** Five original hydraulic/botanical monuments, aligned to the actual chapter mechanics. */
export function createChapterLandmarks({rooms,nodes,stoneMaterial,barkMaterial,finalTree}={}){
 const group=new THREE.Group();group.name='Five remembered works of the keeper';const occluders=[],machines=[];
 const stone=stoneMaterial.clone();stone.vertexColors=false;stone.roughness=.96;const bark=(barkMaterial||stoneMaterial).clone();bark.vertexColors=false;bark.roughness=.96;
 const copper=new THREE.MeshStandardMaterial({...patinatedSurface,color:0xe1cbaa,metalness:.44,roughness:.84}),darkCopper=copper.clone();darkCopper.color.setHex(0x63766b);
 const waterMat=new THREE.MeshStandardMaterial({color:0x6faaa9,transparent:true,opacity:.72,side:THREE.DoubleSide,roughness:.22,metalness:.12});const iceMat=new THREE.MeshStandardMaterial({color:0xbddee0,side:THREE.DoubleSide,transparent:true,opacity:0,roughness:.30,metalness:.08});
 const green=new THREE.MeshStandardMaterial({color:0x91ac77,roughness:1,side:THREE.DoubleSide}),flower=new THREE.MeshStandardMaterial({color:0xe6d2b4,roughness:.92,side:THREE.DoubleSide});
 const unit=new RoundedBoxGeometry(1,1,1,1,.045),dummy=new THREE.Object3D();
 const add=(parent,geometry,material,x,y,z,sx=1,sy=1,sz=1)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.receiveShadow=true;parent.add(mesh);return mesh;};
 const block=(parent,x,y,z,sx,sy,sz,material=stone)=>add(parent,unit,material,x,y,z,sx,sy,sz);
 const cylinder=new THREE.CylinderGeometry(1,1,1,10);
 function ring(parent,r,t,x,y,z,material=copper){return add(parent,new THREE.TorusGeometry(r,t,6,32),material,x,y,z);}
 function curve(parent,points,r,material=bark){const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));return add(parent,new THREE.TubeGeometry(path,15,r,7,false),material,0,0,0);}
 const leafShape=new THREE.Shape().moveTo(0,-.10).quadraticCurveTo(.09,.02,0,.15).quadraticCurveTo(-.09,.02,0,-.10);const leafGeo=new THREE.ShapeGeometry(leafShape,5);
 const petalShape=new THREE.Shape().moveTo(0,0).quadraticCurveTo(.075,.10,0,.19).quadraticCurveTo(-.075,.10,0,0);const petalGeo=new THREE.ShapeGeometry(petalShape,5);
 for(const room of rooms){const frame=new THREE.Group();frame.position.set(room.x,0,room.z);frame.rotation.y=Math.atan2(room.dx,room.dz);group.add(frame);const mount=new THREE.Group();mount.position.set(-3.55,3.25,6.13);frame.add(mount);
 const label=['','Root Intake Sundial','Balanced Channels Wheel','Release and Regrowth Crown','Frost Cistern Sluice','Archive of Four Seasons'][room.chapter];mount.name=label;const machine={room,frame,mount,chapter:room.chapter,nodes:nodes.filter(n=>n.chapter===room.chapter),progress:0,open:0,phase:0,complete:false};machines.push(machine);
 // Bases live in the existing rear-wall footprint; all moving silhouettes clear a standing traveller.
 block(frame,-3.55,.94,6.64,3.10,1.88,.72);block(frame,-3.55,1.98,6.51,3.40,.22,.91);
 if(room.chapter===1){
  const back=new THREE.Mesh(new THREE.CylinderGeometry(1.02,1.10,.24,24),stone);back.rotation.x=Math.PI/2;mount.add(back);ring(mount,.86,.045,0,0,-.16);const pointer=new THREE.Group();pointer.position.z=-.25;mount.add(pointer);const blade=add(pointer,new THREE.ConeGeometry(.12,.95,3),copper,0,.40,0);blade.rotation.z=-.10;const weight=block(mount,1.20,-.28,-.08,.26,.50,.32,darkCopper);const feeder=block(mount,0,-.95,-.08,.82,.18,.42);const stream=add(mount,new THREE.PlaneGeometry(.22,.82),waterMat,-.72,-.43,-.28);stream.visible=false;
  const repair=createKeeperRepair({radius:.12,width:.12});repair.rotation.x=Math.PI/2;repair.position.set(0,0,-.30);mount.add(repair);Object.assign(machine,{pointer,weight,stream});
 }else if(room.chapter===2){
  // Two high channels feed a real spoked waterwheel; a balance beam exposes the need for both inputs.
  const wheel=new THREE.Group();wheel.position.set(0,-.03,-.22);mount.add(wheel);ring(wheel,.90,.075,0,0,0,bark);ring(wheel,.68,.025,0,0,-.04,copper);for(let i=0;i<10;i++){const a=i*Math.PI/5;const spoke=block(wheel,Math.sin(a)*.41,Math.cos(a)*.41,0,.055,.85,.09,bark);spoke.rotation.z=-a;const paddle=block(wheel,Math.sin(a)*.90,Math.cos(a)*.90,0,.30,.13,.29,bark);paddle.rotation.z=-a;}
  const balance=new THREE.Group();balance.position.set(0,1.25,-.16);mount.add(balance);block(balance,0,0,0,2.65,.12,.18,copper);const streams=[];for(const sign of[-1,1]){block(mount,sign*1.18,.87,.0,.32,.25,.55);const flow=add(mount,new THREE.PlaneGeometry(.18,.8),waterMat,sign*1.18,.32,-.30);streams.push(flow);const cup=add(balance,new THREE.CylinderGeometry(.16,.12,.16,10),copper,sign*1.08,-.20,0);}
  const axle=add(mount,new THREE.CylinderGeometry(.15,.15,.72,9),darkCopper,0,0,.02);axle.rotation.x=Math.PI/2;const repair=createKeeperRepair({radius:.13,width:.15});repair.rotation.x=Math.PI/2;repair.position.set(0,0,-.35);wheel.add(repair);Object.assign(machine,{wheel,balance,streams});
 }else if(room.chapter===3){
  // This is a living hinge: first let go, then winter rest, then spring regrowth.
  const brokenCrown=add(mount,new THREE.TorusGeometry(1.08,.16,7,28,Math.PI*1.45),stone,0,.12,.11);brokenCrown.rotation.z=-.35;const arms=[],leaves=[],blossoms=[],crownLeaves=green.clone();for(const sign of[-1,1]){const arm=new THREE.Group();arm.position.set(sign*.76,-.55,-.15);mount.add(arm);curve(arm,[[0,0,0],[-sign*.1,.45,-.06],[-sign*.42,.89,0],[-sign*.20,1.43,.06]],.11);for(let i=0;i<6;i++){const leaf=add(arm,leafGeo,crownLeaves,-sign*.12-(i%3)*sign*.1,.25+i*.17,-.05);leaf.rotation.z=sign*(.55+i*.06);leaves.push(leaf);}for(let i=0;i<3;i++){const petal=add(arm,petalGeo,flower,-sign*.22,.94+i*.15,-.09);petal.rotation.z=i*2.1;blossoms.push(petal);}arms.push(arm);}
  Object.assign(machine,{arms,leaves,blossoms,crownLeaves});
 }else if(room.chapter===4){
  // An old cistern header throws a vertical sheet behind the court: its ice is a readable solid pane.
  for(const dx of[-.95,.95])block(mount,dx,.0,.13,.30,2.15,.45);block(mount,0,1.1,.11,2.55,.3,.69);block(mount,0,-1.05,.11,2.55,.22,.72);const water=add(mount,new THREE.PlaneGeometry(1.60,1.82),waterMat,0,0,-.13);const frost=add(mount,new THREE.PlaneGeometry(1.60,1.82),iceMat,0,0,-.16);const icicles=[];for(let i=0;i<7;i++){const icicle=add(mount,new THREE.ConeGeometry(.055,.27+(i%3)*.10,5),iceMat,-.65+i*.22,.76,-.21);icicle.rotation.z=Math.PI;icicles.push(icicle);}const latch=block(mount,1.18,-.35,-.13,.23,.55,.35,copper);Object.assign(machine,{water,frost,icicles,latch});
 }else{
  // Four preserved seed tablets surround an empty centre: each season has a necessary place.
  const tablets=[];curve(mount,[[-1.40,-.15,.15],[-.90,.95,.18],[.10,1.22,.19],[1.42,.69,.15]],.11);for(let i=0;i<4;i++){const x=[-1.16,-.42,.40,1.18][i],y=[-.1,.38,.64,.02][i];const tablet=new THREE.Group();tablet.position.set(x,y,-.10);mount.add(tablet);const plaque=block(tablet,0,0,0,.52,.69,.18);const tabletLeaf=green.clone();tabletLeaf.color.setHex([0x96b87e,0x659067,0xc39b65,0xc6dcda][i]);const motif=add(tablet,leafGeo,tabletLeaf,0,0,-.14,1.35,1.35,1);motif.rotation.z=i*Math.PI/2;tablets.push({tablet,plaque,motif});}const seed=add(mount,new THREE.IcosahedronGeometry(.16,1),copper,0,.2,-.22);Object.assign(machine,{tablets,seed});
 }
 dressMachine(machine);
 }
 // Every solid frame remains a real ray blocker while the original doorways stay untouched.
 group.traverse(object=>{if(object.isMesh){object.userData.chapterLandmark=true;if(object.material===stone||object.material===bark)occluders.push(object);}});
 const crownPetals=new THREE.InstancedMesh(petalGeo,flower,40);crownPetals.name='First spring of the Heartwood';crownPetals.visible=false;group.add(crownPetals);let growthSeen=false,growthInitialized=false,growthAge=99;
 const colors=[0x96b87e,0x659067,0xc39b65,0xc6dcda];let elapsed=0;
 function update(dt,core){const state=core?.state||core||{},step=Math.min(.1,Math.max(0,dt||0));elapsed+=step;if(stone.map!==stoneMaterial.map){stone.map=stoneMaterial.map;stone.normalMap=stoneMaterial.normalMap;stone.bumpMap=stoneMaterial.bumpMap;stone.bumpScale=stoneMaterial.bumpScale;stone.needsUpdate=true;}
  if(!growthInitialized){growthSeen=!!state.heartwoodGrown;growthInitialized=true;}if(state.heartwoodGrown&&!growthSeen){growthSeen=true;growthAge=0;}growthAge=Math.min(9,growthAge+step);crownPetals.visible=!!finalTree&&growthAge<5.2;if(crownPetals.visible){for(let i=0;i<40;i++){const a=i*2.399,r=.6+growthAge*(.20+(i%5)*.04);dummy.position.set(finalTree.x+Math.cos(a)*r,1.0+growthAge*.8-growthAge*growthAge*.11+(i%7)*.20,finalTree.z+Math.sin(a)*r);dummy.rotation.set(growthAge*.7,a+growthAge*.3,Math.sin(a)*.5);dummy.scale.setScalar(.55+(i%3)*.12);dummy.updateMatrix();crownPetals.setMatrixAt(i,dummy.matrix);}crownPetals.instanceMatrix.needsUpdate=true;}
  for(const machine of machines){const {chapter,nodes}=machine,mechanic=core?.getChapterMechanic?.(chapter),opened=nodes.slice(0,2).every(n=>core?.isObstacleOpen?.(n.id));machine.progress=mechanic?.step??0;machine.complete=mechanic?.complete??core?.isChapterSolved?.(chapter)??false;machine.open=THREE.MathUtils.damp(machine.open,opened?1:0,4,step);
   if(chapter===1){machine.pointer.rotation.z=-.4+machine.open*1.5;machine.weight.position.y=-.28+machine.open*.65;machine.stream.visible=machine.open>.5;}
   else if(chapter===2){const left=state.nodeSeasons?.[nodes[0]?.id]===1,right=state.nodeSeasons?.[nodes[1]?.id]===0;machine.balance.rotation.z=THREE.MathUtils.damp(machine.balance.rotation.z,(Number(right)-Number(left))*.18,5,step);machine.streams[0].visible=left;machine.streams[1].visible=right;if(left&&right)machine.wheel.rotation.z-=step*.55;}
   else if(chapter===3){const p=machine.progress;machine.arms.forEach((arm,i)=>arm.rotation.z=THREE.MathUtils.damp(arm.rotation.z,(i?1:-1)*(p>=3?.68:p===2?.08:p===1?.30:0),4,step));machine.crownLeaves.color.lerp(new THREE.Color(p===1?colors[2]:p===2?colors[3]:colors[0]),1-Math.exp(-step*4));machine.leaves.forEach(leaf=>{leaf.visible=p!==2;leaf.scale.setScalar(THREE.MathUtils.damp(leaf.scale.x,p===1?.45:1,4,step));});machine.blossoms.forEach(petal=>petal.visible=p>=3);}
   else if(chapter===4){const winter=state.nodeSeasons?.[nodes[0]?.id]===3,thawed=machine.complete;machine.iceAmount=THREE.MathUtils.damp(machine.iceAmount||0,winter&&!thawed?1:0,4,step);machine.frost.material.opacity=machine.iceAmount*.92;machine.frost.visible=machine.iceAmount>.01;machine.water.visible=machine.iceAmount<.95;machine.icicles.forEach(i=>{i.visible=machine.iceAmount>.01;i.scale.setScalar(machine.iceAmount);});machine.latch.position.y=-.35+machine.open*.78;}
   else {const steps=state.sequence?.[nodes[0]?.id]||0;machine.tablets.forEach((entry,i)=>{const node=nodes[i+1],matched=node&&state.nodeSeasons?.[node.id]===i;entry.tablet.rotation.y=THREE.MathUtils.damp(entry.tablet.rotation.y,matched?0:(i%2?.45:-.45),4,step);entry.motif.scale.setScalar(THREE.MathUtils.damp(entry.motif.scale.x,matched?1.45:.8,4,step));});machine.seed.scale.setScalar(.55+Math.min(1,steps/3)*.45);machine.seed.material=machine.complete?copper:darkCopper;}
  }
 }
 const stats=Object.freeze({heartwoodFirstSpringPetals:40,authoredLandmarks:machines.length,chapterNames:Object.freeze(machines.map(m=>m.mount.name)),existingWallFootprints:true,clearDoorways:true,visibleFromLeftPortal:true,placement:Object.freeze({localX:-3.55,localZ:6.13,centerY:3.25,clearSightAtFrontY:2.1}),addedPhysicalColliders:0,seasonFieldsCompatible:true});
 return {group,occluders,stats,update,heartwoodPayoff:()=>({active:crownPetals.visible,age:growthAge}),presentation:()=>machines.map(m=>({chapter:m.chapter,progress:m.progress,complete:m.complete,openness:m.open}))};
}
