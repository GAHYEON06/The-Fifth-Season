import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** An original optional bell shrine: living roots hold the bronze bell, not a quest arrow. */
export function createBellGarden({location,stoneMaterial}={}){
 const group=new THREE.Group();group.name='The Bell Garden';group.position.set(location.x,0,location.z);group.rotation.y=-.22;
 const stone=stoneMaterial?.clone()||new THREE.MeshStandardMaterial({color:0x8b8d7d,roughness:.96});stone.color.multiplyScalar(.89);stone.roughness=.95;stone.metalness=0;
 const rootMat=new THREE.MeshStandardMaterial({color:0x625c42,roughness:.96});
 const brass=new THREE.MeshStandardMaterial({color:0xa99c6a,metalness:.68,roughness:.38});const darkBrass=brass.clone();darkBrass.color.setHex(0x64684c);darkBrass.roughness=.7;
 const masonry=[],occluders=[],targets=[];const unit=new RoundedBoxGeometry(1,1,1,1,.055);
 function block(x,y,z,w,h,d,rz=0){const g=unit.clone();g.scale(w,h,d);g.rotateZ(rz);g.translate(x,y,z);masonry.push(g.index?g.toNonIndexed():g);}
 // Asymmetrical weathered belfry with an open middle and crumbled rather than box-like crown.
 for(const [x,height,width]of[[-1.3,4.2,.62],[1.32,3.15,.57]]){for(let i=0;i<5;i++){const h=height/5;block(x+(i>3?-.05:0),h*(i+.5),.35,width*(1-i*.055),h-.018,.82,(i>3?(x<0?-.04:.055):0));}block(x,.1,.35,.95,.2,1.1);}
 const archShape=new THREE.Shape();archShape.absarc(0,0,1.68,.2,Math.PI-.12,false);archShape.lineTo(Math.cos(Math.PI-.12)*1.34,Math.sin(Math.PI-.12)*1.34);archShape.absarc(0,0,1.34,Math.PI-.12,.2,true);archShape.closePath();const arch=new THREE.ExtrudeGeometry(archShape,{depth:.54,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:1,curveSegments:18});arch.translate(0,3.05,.10);masonry.push(arch.index?arch.toNonIndexed():arch);block(-1.35,4.43,.32,.42,.3,.73,-.12);block(-.98,4.71,.32,.29,.22,.65,.14);
 const stoneMesh=new THREE.Mesh(mergeGeometries(masonry,false),stone);stoneMesh.name='Bell Garden eroded stone belfry';stoneMesh.castShadow=true;stoneMesh.receiveShadow=true;group.add(stoneMesh);occluders.push(stoneMesh);
 // Thick roots emerge from the soil and weave under the shrine; none crosses the public shortcut.
 const rootMeshes=[];for(let i=0;i<7;i++){const a=i*2.399;const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a)*1.55,.035,Math.sin(a)*1.02),new THREE.Vector3(Math.cos(a)*.90,.10,Math.sin(a)*.6),new THREE.Vector3(-.45,.28,.08),new THREE.Vector3(-.70,.60,.12)]);const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,8,.11+(i%3)*.025,6,false),rootMat);mesh.receiveShadow=true;group.add(mesh);rootMeshes.push(mesh);}
 const branchCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.75,.16,.08),new THREE.Vector3(-.60,.75,.10),new THREE.Vector3(.18,1.25,.10),new THREE.Vector3(0,1.80,.12)]);const branchGeo=new THREE.TubeGeometry(branchCurve,14,.105,7,false),branch=new THREE.Mesh(branchGeo,rootMat);branch.name='Spring-lifted living bell branch';group.add(branch);const original=branchGeo.attributes.position.array.slice();
 const bell=new THREE.Group();bell.name='The small bronze garden bell';bell.position.set(0,1.8,.12);group.add(bell);
 const profile=[new THREE.Vector2(.45,-.83),new THREE.Vector2(.46,-.78),new THREE.Vector2(.38,-.71),new THREE.Vector2(.29,-.49),new THREE.Vector2(.22,-.25),new THREE.Vector2(.19,-.12),new THREE.Vector2(.09,-.04),new THREE.Vector2(.045,0)];
 const bellMesh=new THREE.Mesh(new THREE.LatheGeometry(profile,24),brass);bellMesh.name='Bell Garden bronze bell';bellMesh.castShadow=true;bell.add(bellMesh);const lip=new THREE.Mesh(new THREE.TorusGeometry(.438,.025,7,24),darkBrass);lip.rotation.x=Math.PI/2;lip.position.y=-.79;bell.add(lip);const clapper=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),darkBrass);clapper.position.y=-.71;bell.add(clapper);
 for(const mesh of [bellMesh,branch,...rootMeshes]){mesh.userData.targetId=location.id;targets.push(mesh);}
 // Delicate blossoms grow on the actual root line and the raised branch.
 const petalGeometry=new THREE.SphereGeometry(1,6,4),flowerParts=[];for(let i=0;i<5;i++){const a=i*1.257,g=petalGeometry.clone();g.scale(.065,.025,.038);g.rotateY(-a);g.translate(Math.cos(a)*.058,0,Math.sin(a)*.058);flowerParts.push(g.toNonIndexed());}const flowerGeo=mergeGeometries(flowerParts,false),flowerMat=new THREE.MeshStandardMaterial({color:0xe7c9c1,roughness:.86,emissive:0x725951,emissiveIntensity:.1});
 const blooms=new THREE.InstancedMesh(flowerGeo,flowerMat,32),dummy=new THREE.Object3D();group.add(blooms);const bloomPositions=[];for(let i=0;i<32;i++){const a=i*2.399,r=.3+(i%7)*.16;bloomPositions.push({x:Math.cos(a)*r-.2,y:.16+(i%4)*.035,z:Math.sin(a)*r*.65});}
 const petalGeo=new THREE.ShapeGeometry(new THREE.Shape().moveTo(0,-.04).quadraticCurveTo(.05,0,0,.065).quadraticCurveTo(-.05,0,0,-.04));const petals=new THREE.InstancedMesh(petalGeo,new THREE.MeshBasicMaterial({color:0xf1d3c8,side:THREE.DoubleSide,transparent:true,opacity:.8}),48);petals.visible=false;group.add(petals);
 let elapsed=0,awake=0,ringAge=9,lastRung=false,initialized=false,geometryAwake=-1;
 function update(dt,core){const state=core?.state||core||{},step=Math.min(.1,Math.max(0,dt||0));elapsed+=step;const target=state.bellGardenBloomed?1:0;
 if(!initialized){awake=target;lastRung=!!state.bellGardenRung;initialized=true;}if(state.bellGardenRung&&!lastRung)ringAge=0;lastRung=!!state.bellGardenRung;ringAge=Math.min(9,ringAge+step);awake=THREE.MathUtils.damp(awake,target,3.2,step);if(Math.abs(awake-target)<.0001)awake=target;
 if(Math.abs(awake-geometryAwake)>.00005){ const positions=branchGeo.attributes.position;for(let i=0;i<positions.count;i++){const y=original[i*3+1];positions.setY(i,y+awake*.95*Math.pow(Math.min(1,y/1.8),1.5));}positions.needsUpdate=true;branchGeo.computeVertexNormals();bell.position.y=1.8+awake*.95;
 blooms.visible=awake>.015;bloomPositions.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,i*2.399,0);dummy.scale.setScalar(awake);dummy.updateMatrix();blooms.setMatrixAt(i,dummy.matrix);});blooms.instanceMatrix.needsUpdate=true;geometryAwake=awake;}bell.rotation.z=ringAge<8?Math.sin(ringAge*10)*.24*Math.exp(-ringAge*.42):0;
 petals.visible=ringAge<4.5;petals.material.opacity=Math.max(0,.8*(1-ringAge/4.5));if(petals.visible)for(let i=0;i<48;i++){const a=i*2.399,t=ringAge,speed=.20+(i%5)*.055;dummy.position.set(Math.cos(a)*(ringAge*speed+.08),1.2+awake*.95+Math.sin(a)*.12+ringAge*.30-ringAge*ringAge*.07,Math.sin(a)*(ringAge*speed+.08));dummy.rotation.set(ringAge*(1+i%3),a+ringAge*.7,ringAge*.5);dummy.scale.setScalar(.75+(i%3)*.12);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);}if(petals.visible)petals.instanceMatrix.needsUpdate=true;}
 const stats=Object.freeze({id:location.id,x:location.x,z:location.z,stoneBelfry:true,originalBronzeBell:true,livingRoots:rootMeshes.length,blossoms:32,burstPetals:48,rayTargets:targets.length,optional:true});
 return {group,targets,occluders,stats,update,presentation:()=>({bloomed:awake>.95,bloomProgress:awake,bellLift:awake*.95,ringing:ringAge<8,petals:petals.visible})};
}
