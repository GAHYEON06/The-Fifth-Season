import {createSeedSpray} from './bell-seed-spray.js';
import {dressBellGarden} from './bell-metalwork.js';
import {createMemoryKeepsake} from './memory-keepsake.js';
import * as THREE from 'three';
import {createKeeperRepair} from './keeper-marks.js';
import {makeGardenStonework} from './garden-stonework.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** An original optional bell shrine: a chain carries the bronze bell, not a quest arrow. */
export function createBellGarden({location,stoneMaterial,barkMaterial}={}){
 const group=new THREE.Group();group.name='The Bell Garden';group.position.set(location.x,0,location.z);group.rotation.y=-.22;
 const stone=stoneMaterial?.clone()||new THREE.MeshStandardMaterial({color:0x8b8d7d,roughness:.96});stone.color.multiplyScalar(.89);stone.roughness=.95;stone.metalness=0;
 const rootMat=barkMaterial?.clone()||new THREE.MeshStandardMaterial({color:0x625c42,roughness:.96});rootMat.roughness=.98;if(rootMat.normalMap)rootMat.normalScale.set(.55,.55);
 const brass=new THREE.MeshStandardMaterial({color:0xa99c6a,metalness:.68,roughness:.38});const darkBrass=brass.clone();darkBrass.color.setHex(0x64684c);darkBrass.roughness=.7;
 const occluders=[],targets=[];
 const stoneMesh=makeGardenStonework(stone);stoneMesh.name='Bell Garden eroded stone belfry';stoneMesh.castShadow=true;stoneMesh.receiveShadow=true;group.add(stoneMesh);occluders.push(stoneMesh);
 // The capstan reels the links into the keystone as spring returns.
 const links=[];
 for(let i=0;i<22;i++){
  links.push(new THREE.TorusGeometry(.053,.014,8,20).scale(.77,1.48,1)
   .rotateY(i%2?0:Math.PI/2).translate(0,.193+i*.118,0));
 }
 const chain=new THREE.Mesh(mergeGeometries(links),darkBrass);
 chain.name='Keystone hoist';group.add(chain);
 const collar=new THREE.Mesh(new THREE.CylinderGeometry(.17,.1,.13,16),brass);
 collar.position.set(0,4.31,.12);group.add(collar);
 const seedSpray=createSeedSpray(rootMat);group.add(seedSpray.group);
 seedSpray.group.position.set(-1.19,1.55,.64);
 const rootMeshes=[];
 for(let i=0;i<7;i++){
  const sign=i%2?1:-1,a=i*2.4;
  const base=sign*1.46;
  const path=new THREE.CatmullRomCurve3([
   new THREE.Vector3(base,.42,.36),
   new THREE.Vector3(base+.43*Math.cos(a),.19,.36+.42*Math.sin(a)),
   new THREE.Vector3(base+.68*Math.cos(a),.05,.36+.71*Math.sin(a)),
   new THREE.Vector3(base+.89*Math.cos(a+.2),-.13,.36+1.04*Math.sin(a+.2))]);
  const geo=new THREE.TubeGeometry(path,14,.082,8,false),pos=geo.attributes.position;
  for(let k=0;k<pos.count;k++){
   const t=Math.floor(k/9)/14,c=path.getPointAt(t),scale=1-.88*t;
   pos.setXYZ(k,c.x+(pos.getX(k)-c.x)*scale,c.y+(pos.getY(k)-c.y)*scale,c.z+(pos.getZ(k)-c.z)*scale);
  }
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,rootMat);group.add(mesh);rootMeshes.push(mesh);
 }
 const bell=new THREE.Group();bell.name='The small bronze garden bell';bell.position.set(0,1.8,.12);group.add(bell);
 const profile=[new THREE.Vector2(.45,-.83),new THREE.Vector2(.46,-.78),new THREE.Vector2(.38,-.71),new THREE.Vector2(.29,-.49),new THREE.Vector2(.22,-.25),new THREE.Vector2(.19,-.12),new THREE.Vector2(.09,-.04),new THREE.Vector2(.045,0)];
 const bellMesh=new THREE.Mesh(new THREE.LatheGeometry([...profile,new THREE.Vector2(.04,.01),new THREE.Vector2(.04,-.065),new THREE.Vector2(.17,-.15),new THREE.Vector2(.25,-.49),new THREE.Vector2(.35,-.74),new THREE.Vector2(.415,-.83),profile[0]],48),brass);bellMesh.name='Bell Garden bronze bell';bellMesh.castShadow=true;bell.add(bellMesh);const lip=new THREE.Mesh(new THREE.TorusGeometry(.438,.025,7,24),darkBrass);lip.rotation.x=Math.PI/2;lip.position.y=-.79;bell.add(lip);const clapper=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),darkBrass);clapper.position.y=-.89;bell.add(clapper);
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.023,.029,.82,12),darkBrass);
 stem.position.y=-.47;bell.add(stem);
 const loop=new THREE.Mesh(new THREE.TorusGeometry(.093,.025,8,24),brass);
 loop.position.y=.055;bell.add(loop);
 const raisedMetal=dressBellGarden(group,bell,bellMesh);
 for(const mesh of [bellMesh,raisedMetal,chain,...rootMeshes]){mesh.userData.targetId=location.id;targets.push(mesh);}
 targets.push(...seedSpray.targets);
 // Delicate blossoms grow on the actual root line and the raised branch.
 const flowerParts=[];for(let i=0;i<5;i++){const a=i*1.257,points=[];for(let j=0;j<6;j++){const t0=j/6,t1=(j+1)/6;const point=(t,side)=>{const radial=.025+t*.11,w=Math.sin(t*Math.PI)*.040*side;return new THREE.Vector3(Math.cos(a)*radial-Math.sin(a)*w,.012+.047*t*t,Math.sin(a)*radial+Math.cos(a)*w);};const p0=point(t0,-1),p1=point(t0,1),p2=point(t1,-1),p3=point(t1,1);for(const v of[p0,p2,p1,p1,p2,p3])points.push(v.x,v.y,v.z);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.computeVertexNormals();flowerParts.push(g);}const flowerGeo=mergeGeometries(flowerParts,false),flowerMat=new THREE.MeshStandardMaterial({color:0xe7c9c1,roughness:.86,emissive:0x725951,emissiveIntensity:.1,side:THREE.DoubleSide});
 const blooms=new THREE.InstancedMesh(flowerGeo,flowerMat,32),dummy=new THREE.Object3D();group.add(blooms);const bloomPositions=[];for(let i=0;i<32;i++){const a=i*2.399,r=.3+(i%7)*.16;bloomPositions.push({x:Math.cos(a)*r-.2,y:.044+(i%4)*.009,z:Math.sin(a)*r*.65});}
 const flowerCenters=new THREE.InstancedMesh(new THREE.SphereGeometry(.022,7,5),new THREE.MeshStandardMaterial({color:0xd7b75e,roughness:.8}),32);group.add(flowerCenters);
 const repair=createKeeperRepair({radius:.073,width:.15});repair.position.set(0,.38,0);chain.add(repair);
 const petalGeo=new THREE.ShapeGeometry(new THREE.Shape().moveTo(0,-.04).quadraticCurveTo(.05,0,0,.065).quadraticCurveTo(-.05,0,0,-.04));const petals=new THREE.InstancedMesh(petalGeo,new THREE.MeshBasicMaterial({color:0xf1d3c8,side:THREE.DoubleSide,transparent:true,opacity:.8}),48);petals.visible=false;group.add(petals);
 const memory=createMemoryKeepsake();memory.group.position.set(.46,.08,-.35);group.add(memory.group);memory.group.visible=false;
 let elapsed=0,awake=0,ringAge=9,lastRung=false,initialized=false,geometryAwake=-1;
 function update(dt,core){if(stoneMaterial&&stone.map!==stoneMaterial.map){stone.map=stoneMaterial.map;stone.normalMap=stoneMaterial.normalMap;stone.bumpMap=stoneMaterial.bumpMap;stone.bumpScale=stoneMaterial.bumpScale;stone.color.copy(stoneMaterial.color).multiplyScalar(.91);stone.needsUpdate=true;}const state=core?.state||core||{},step=Math.min(.1,Math.max(0,dt||0));elapsed+=step;seedSpray.update(step,state);memory.setMode(state.keeperMemory==='garden'?'settled':state.keeperMemory==='carry'||state.keeperMemory==='planted'?'claimed':'waiting');if(!state.bellGardenRung)memory.group.visible=false;const target=state.bellGardenBloomed?1:0;
 if(!initialized){awake=target;lastRung=!!state.bellGardenRung;initialized=true;}if(state.bellGardenRung&&!lastRung)ringAge=0;lastRung=!!state.bellGardenRung;ringAge=Math.min(9,ringAge+step);awake=THREE.MathUtils.damp(awake,target,3.2,step);if(Math.abs(awake-target)<.0001)awake=target;
 if(Math.abs(awake-geometryAwake)>.00005){
 bell.position.y=1.8+awake*.95;
 chain.position.copy(bell.position);
 chain.geometry.setDrawRange(0,links[0].index.count*Math.ceil((4.32-bell.position.y-.1)/.118));
 blooms.visible=awake>.015;flowerCenters.visible=blooms.visible;bloomPositions.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,i*2.399,0);dummy.scale.setScalar(awake);dummy.updateMatrix();blooms.setMatrixAt(i,dummy.matrix);dummy.position.y+=.025;dummy.scale.setScalar(awake);dummy.updateMatrix();flowerCenters.setMatrixAt(i,dummy.matrix);});blooms.instanceMatrix.needsUpdate=true;flowerCenters.instanceMatrix.needsUpdate=true;geometryAwake=awake;}bell.rotation.z=ringAge<8?Math.sin(ringAge*10)*.24*Math.exp(-ringAge*.42):0;
 petals.visible=ringAge<4.5;petals.material.opacity=Math.max(0,.8*(1-ringAge/4.5));if(petals.visible)for(let i=0;i<48;i++){const a=i*2.399,t=ringAge,speed=.20+(i%5)*.055;dummy.position.set(Math.cos(a)*(ringAge*speed+.08),1.2+awake*.95+Math.sin(a)*.12+ringAge*.30-ringAge*ringAge*.07,Math.sin(a)*(ringAge*speed+.08));dummy.rotation.set(ringAge*(1+i%3),a+ringAge*.7,ringAge*.5);dummy.scale.setScalar(.75+(i%3)*.12);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);}if(petals.visible)petals.instanceMatrix.needsUpdate=true;}
 const stats=Object.freeze({id:location.id,x:location.x,z:location.z,copperRepair:true,copperRivets:3,cuppedPetals:true,taperedBarkRoots:true,stoneBelfry:true,originalBronzeBell:true,livingRoots:rootMeshes.length,blossoms:32,burstPetals:48,rayTargets:targets.length,optional:true});
 return {group,targets,occluders,stats,update,memoryPresentation:memory.status,presentation:()=>({bloomed:awake>.95,bloomProgress:awake,bellLift:awake*.95,ringing:ringAge<8,petals:petals.visible})};
}
