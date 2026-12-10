import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Original crossing landmarks. The missing centre is deliberately open water, never a dry bridge. */
export function createRiverCrossingScenery({riverX,woodMaterial,stoneMaterial,crossingZ=28}={}){
 const group=new THREE.Group();group.name='The broken keeper’s crossing';const center=riverX(crossingZ),west=center-6,east=center+6;
 const wood=woodMaterial?.clone()||new THREE.MeshStandardMaterial({color:0x70644e,roughness:1});wood.roughness=.98;wood.color.multiplyScalar(.9);
 const stone=stoneMaterial||new THREE.MeshStandardMaterial({color:0x899184,roughness:.97});
 const dampWood=wood.clone();dampWood.color.multiplyScalar(.73);
 const woodParts=[],stoneParts=[],wetParts=[],reedItems=[],cattailItems=[];
 const transform=(geo,x,y,z,rx=0,ry=0,rz=0)=>{geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);return geo.index?geo.toNonIndexed():geo;};
 // Move the entire rigid piece landward until its full footprint clears the
 // curved bank. The allowance also covers curvature between mesh vertices.
 function onBank(geo,sign){
  const pos=geo.attributes.position;let shift=0;
  for(let i=0;i<pos.count;i++)shift=Math.max(shift,6.24-sign*(pos.getX(i)-riverX(pos.getZ(i))));
  if(shift>0)geo.translate(sign*shift,0,0);
  return geo;
 }
 function brokenPost(x,z,height,tilt){const geo=new THREE.CylinderGeometry(.24,.36,height,7,1,false),p=geo.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,p.getY(i)-.06*(1+Math.sin(p.getX(i)*18+p.getZ(i)*11)));geo.computeVertexNormals();const white=new Float32Array(geo.attributes.position.count*3);white.fill(1);geo.setAttribute('color',new THREE.Float32BufferAttribute(white,3));stoneParts.push(onBank(transform(geo,x,height/2-.12,z,0,0,tilt),Math.sign(x-riverX(z))));}
 for(const [bank,sign]of[[west,-1],[east,1]]){
  // Dry-land bridge thresholds point directly at the actual crossing line.
  for(let i=0;i<4;i++){const width=.33+(i%2)*.03,length=1.25+(i%3)*.19;const geo=new THREE.BoxGeometry(length,.065,width);const p=geo.attributes.position;for(let j=0;j<p.count;j++)if(p.getX(j)*sign<0)p.setX(j,p.getX(j)+(Math.sin(p.getZ(j)*31+i)*.055));geo.computeVertexNormals();woodParts.push(onBank(transform(geo,bank+sign*(.25+length/2),.034,crossingZ-.59+i*.39,0,0,(i-1.5)*.011),sign));}
  brokenPost(bank+sign*.55,crossingZ-2.5,sign<0?1.12:.83,sign*.055);brokenPost(bank+sign*.7,crossingZ+2.6,sign<0?.75:1.24,-sign*.04);
  // Broken handrails finish in splinters on the banks. Nothing spans the wet crossing.
  for(const side of[-1,1]){const beam=new THREE.BoxGeometry(1.45,.13,.16);woodParts.push(onBank(transform(beam,bank+sign*1.07,.71,crossingZ+side*2.55,0,.06,sign*(side>0?.12:-.08)),sign));}
 }
 for(const [sign,z] of [[-1,crossingZ+3.8],[1,crossingZ-3.5]])brokenPost(riverX(z)+sign*7.6,z,.48,sign*.11);
 // A small copper-fitted dead branch is part of the original keeper-maintained structure.
 const iron=new THREE.MeshStandardMaterial({color:0x6b7158,roughness:.85,metalness:.32});const tie=new THREE.Mesh(new THREE.BoxGeometry(.13,.15,.22),iron);tie.position.set(west-.78,.71,crossingZ-2.55);group.add(tie);
 let seed=271;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const [sign,z]of[[-1,22.4],[-1,24.5],[-1,33.3],[1,23.8],[1,32.5],[1,35.4]]){for(let i=0;i<17;i++){const offset=.68+random()*.85,zz=z+(random()+random()-1)*1.15,x=riverX(zz)+sign*(6+offset);if(Math.abs(zz-crossingZ)<2.1)continue;const item={x,z:zz,s:.64+random()*.70,a:random()*6.28,lean:(random()-.5)*.18};reedItems.push(item);if(i%4===0)cattailItems.push(item);}}
 const bladePoints=[];for(let i=0;i<3;i++){const a=i*2.35,dx=Math.cos(a),dz=Math.sin(a);for(let j=0;j<6;j++){const point=(t,side)=>{const r=t*t*(.18+i*.07),w=Math.sin(Math.PI*t)*.012*side;return[dx*r-dz*w,t*(.65+i*.12),dz*r+dx*w];};for(const p of[point(j/6,-1),point((j+1)/6,-1),point(j/6,1),point(j/6,1),point((j+1)/6,-1),point((j+1)/6,1)])bladePoints.push(...p);}}
 const reedGeometry=new THREE.BufferGeometry();reedGeometry.setAttribute('position',new THREE.Float32BufferAttribute(bladePoints,3));reedGeometry.computeVertexNormals();
 const dummy=new THREE.Object3D();function instances(geo,mat,items,name){const mesh=new THREE.InstancedMesh(geo,mat,items.length);mesh.name=name;items.forEach((p,i)=>{dummy.position.set(p.x,0,p.z);dummy.rotation.set(p.lean||0,p.a,p.lean*.5||0);dummy.scale.setScalar(p.s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.receiveShadow=true;group.add(mesh);}
 instances(reedGeometry,new THREE.MeshStandardMaterial({color:0x7d8c5a,roughness:1,side:THREE.DoubleSide}),reedItems,'Reed beds framing the open crossing');
 const stalk=new THREE.CylinderGeometry(.009,.012,1.12,4);stalk.translate(0,.56,0);instances(stalk,new THREE.MeshStandardMaterial({color:0x787b53,roughness:1}),cattailItems,'Old reeds with narrow stalks');const tail=new THREE.CapsuleGeometry(.026,.16,3,5);tail.translate(0,1.11,0);instances(tail,new THREE.MeshStandardMaterial({color:0x7b654b,roughness:1}),cattailItems,'Small bronze-brown reed heads');
 for(const [parts,mat,name]of[[woodParts,wood,'Splintered dry-bank approach planks'],[stoneParts,stone,'Broken old bridge abutments']]){const mesh=new THREE.Mesh(mergeGeometries(parts,false),mat);mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);}
 const stats=Object.freeze({originalBrokenBridge:true,crossingZ,riverCenter:center,westBank:west,eastBank:east,openWaterGap:12,approachBoards:8,standingRemnants:6,reedClumps:reedItems.length,reedHeads:cattailItems.length,centralRouteClear:true,decorativeOnly:true,physicalColliders:0,source:'Original authored broken bridge and reed geometry; supplied existing PBR material maps; no new downloads'});
 return {group,stats};
}
