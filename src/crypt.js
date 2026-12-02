import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const getBasis=room=>{const length=Math.hypot(room.dx??0,room.dz??1)||1,dx=(room.dx??0)/length,dz=(room.dz??1)/length;return {dx,dz,yaw:Math.atan2(dx,dz)};};
/** Cut only the ground-level hatch surface. Existing shader customizations and instancing are preserved. */
export function patchCryptOpening(material,room,uniform){
 if(!material||!room||!uniform)return material;
 if(material._fifthSeasonCryptOpening)return material;
 const previousCompile=material.onBeforeCompile,previousKey=material.customProgramCacheKey,basis=getBasis(room);
 material.onBeforeCompile=function(shader,renderer){
  previousCompile?.call(this,shader,renderer);
  shader.uniforms.uCryptOpening=uniform;shader.uniforms.uCryptRoomOrigin={value:new THREE.Vector2(room.x,room.z)};shader.uniforms.uCryptRoomForward={value:new THREE.Vector2(basis.dx,basis.dz)};
  shader.vertexShader='varying vec3 vCryptSurfaceWorld;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 cryptWorld = vec4(transformed,1.0);
   #ifdef USE_INSTANCING
    cryptWorld = instanceMatrix * cryptWorld;
   #endif
   vCryptSurfaceWorld = (modelMatrix * cryptWorld).xyz;`);
  shader.fragmentShader='uniform float uCryptOpening; uniform vec2 uCryptRoomOrigin; uniform vec2 uCryptRoomForward; varying vec3 vCryptSurfaceWorld;\n'+shader.fragmentShader;
  const cut=`vec2 cryptDelta = vCryptSurfaceWorld.xz-uCryptRoomOrigin;
   float cryptX = dot(cryptDelta,vec2(uCryptRoomForward.y,-uCryptRoomForward.x));
   float cryptZ = dot(cryptDelta,uCryptRoomForward);
   if(uCryptOpening>0.05 && vCryptSurfaceWorld.y> -0.25 && cryptX>2.1 && cryptX<4.7 && cryptZ> -3.2 && cryptZ<1.35) discard;`;
  shader.fragmentShader=shader.fragmentShader.replace('void main() {','void main() {\n'+cut);
 };
 material.customProgramCacheKey=function(){return `${previousKey?.call(this)||''}|fifth-season-crypt-surface-v1`;};
 material._fifthSeasonCryptOpening=true;material.needsUpdate=true;return material;
}

/** Original reachable stone crypt. Navigation/interaction state remains owned by the game core. */
export function createCrypt({room,stoneMaterial}={}){
 if(!room)throw new Error('createCrypt requires the first courtyard room');
 const basis=getBasis(room),group=new THREE.Group();group.name='The Keeper’s buried sanctuary';group.position.set(room.x,0,room.z);group.rotation.y=basis.yaw;
 const stone=stoneMaterial?.clone()||new THREE.MeshStandardMaterial({color:0x87877b,roughness:.97});stone.color.multiplyScalar(.77);stone.metalness=0;stone.roughness=.96;
 const floorMaterial=stone.clone();floorMaterial.color.multiplyScalar(.94);
 const dark=new THREE.MeshStandardMaterial({color:0x2c3631,roughness:1});
 const brass=new THREE.MeshStandardMaterial({color:0xa88b56,roughness:.68,metalness:.25});
 const warm=new THREE.MeshStandardMaterial({color:0xf2cd83,emissive:0xb57f38,emissiveIntensity:.45,roughness:.62});
 const geo=new RoundedBoxGeometry(1,1,1,1,.025),stonePieces=[],floorPieces=[],shadowPieces=[],occluders=[];
 const piece=(array,x,y,z,sx,sy,sz,a=0)=>array.push({x,y,z,sx,sy,sz,a});
 const hatchPanels=[];for(const side of [-1,1]){const panel=new THREE.Mesh(geo,stone);panel.name=`Crypt hatch ${side<0?'left':'right'}`;panel.position.set(3.4+side*.65,.075,-.925);panel.scale.set(1.30,.15,4.55);panel.receiveShadow=true;panel.castShadow=true;group.add(panel);hatchPanels.push({mesh:panel,side,startX:panel.position.x});}
 // Twelve continuous treads, never a teleport or a solid dark plane.
 const stepDepth=4.55/12,stepHeight=3.1/12;
 for(let i=0;i<12;i++){const top=-(i+1)*stepHeight;piece(stonePieces,3.4,top-.08,-3.2+(i+.5)*stepDepth,2.4,.16,stepDepth+.012);}
 // Stairwell cheeks and a recessed landing connect to a real enclosed room.
 for(const x of [2.04,4.76])piece(stonePieces,x,-1.62,-.925,.16,2.94,4.55);
 piece(floorPieces,1.5,-3.18,3.5,7,.16,4.6);
 // Room bounds x[-2,5], z[1.2,5.8]; northern opening matches stair width exactly.
 const wallBoxes=[[-2.12,-1.55,3.5,.24,3.1,4.84],[5.12,-1.55,3.5,.24,3.1,4.84],[1.5,-1.55,5.92,7.48,3.1,.24],[.05,-1.55,1.08,4.10,3.1,.24],[4.85,-1.55,1.08,.30,3.1,.24]];
 for(const b of wallBoxes){const wall=new THREE.Mesh(geo,stone);wall.name='Crypt enclosing stone';wall.position.set(b[0],b[1],b[2]);wall.scale.set(b[3],b[4],b[5]);wall.receiveShadow=true;group.add(wall);occluders.push(wall);}
 // Weathered courses, recessed wall niches and modest buttresses keep the interior intimate.
 for(let c=0;c<5;c++){const y=-2.83+c*.58;for(let j=0;j<7;j++)piece(stonePieces,-1.5+j*.97,y,5.765,.94,.55,.09);for(const x of [-1.98,4.98])for(let j=0;j<4;j++)piece(stonePieces,x,y,1.75+j*1.04,.085,.55,1.0);}
 for(const x of [-.85,3.25]){piece(shadowPieces,x,-1.48,5.70,.68,1.0,.025);for(const sign of [-1,1])piece(stonePieces,x+sign*.42,-1.48,5.65,.16,1.24,.19);piece(stonePieces,x,-.82,5.65,1,.16,.22);piece(stonePieces,x,-2.10,5.65,1,.16,.25);}
 // Low columns stay against the west wall, clear of stairs and the central walking line.
 for(const z of [2.0,5.0]){piece(stonePieces,-1.72,-2.98,z,.50,.24,.50);piece(stonePieces,-1.72,-2.10,z,.29,1.55,.32);piece(stonePieces,-1.72,-1.27,z,.50,.18,.5);}
 const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(.39,.48,.6,9),stone);pedestal.name='Relic pedestal';pedestal.position.set(-.5,-2.8,4.3);pedestal.receiveShadow=true;group.add(pedestal);occluders.push(pedestal);
 const relic=new THREE.Group();relic.name='Keeper’s seed relic';relic.position.set(-.5,-2.43,4.3);const seed=new THREE.Mesh(new THREE.SphereGeometry(.11,12,8),warm);seed.scale.set(.77,1.35,.68);seed.rotation.z=-.3;relic.add(seed);const crescentShape=new THREE.Shape();crescentShape.absarc(0,0,.22,-1.15,1.15,false);crescentShape.absarc(.08,0,.17,1.05,-1.05,true);crescentShape.closePath();const crescent=new THREE.Mesh(new THREE.ExtrudeGeometry(crescentShape,{depth:.035,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:1,steps:1,curveSegments:16}),brass);crescent.rotation.z=-.25;crescent.position.set(-.025,.025,-.035);relic.add(crescent);group.add(relic);
 const sconceGeo=new THREE.CylinderGeometry(.10,.055,.21,8);for(const [x,z] of [[-1.82,2.55],[4.82,4.75]]){const sconce=new THREE.Mesh(sconceGeo,brass);sconce.position.set(x,-1.15,z);group.add(sconce);const light=new THREE.PointLight(0xffcd89,5.5,8,2);light.position.set(x,-.98,z);light.castShadow=false;group.add(light);const ember=new THREE.Mesh(new THREE.SphereGeometry(.042,6,4),warm);ember.position.copy(light.position);group.add(ember);}
 function batch(items,material,name,solid=false){if(!items.length)return;const mesh=new THREE.InstancedMesh(geo,material,items.length),dummy=new THREE.Object3D();mesh.name=name;items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.a,0);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);if(solid)occluders.push(mesh);}
 batch(stonePieces,stone,'Crypt stairs and carved stone',true);batch(floorPieces,floorMaterial,'Crypt floor',true);batch(shadowPieces,dark,'Crypt recessed niche shadows');
 const openingUniform={value:0};let initialized=false;
 function update(core,dt=0){if(stoneMaterial?.map&&stone.map!==stoneMaterial.map){for(const m of [stone,floorMaterial]){m.map=stoneMaterial.map;m.normalMap=stoneMaterial.normalMap;m.bumpMap=stoneMaterial.bumpMap;m.bumpScale=stoneMaterial.bumpScale;m.needsUpdate=true;}}const state=core?.state||core||{},target=state.cryptOpen?1:0;const step=Math.max(0,Math.min(.10,Number.isFinite(dt)?dt:0));if(!initialized){openingUniform.value=target;initialized=true;}else openingUniform.value=THREE.MathUtils.damp(openingUniform.value,target,5,step);if(Math.abs(openingUniform.value-target)<.002)openingUniform.value=target;for(const entry of hatchPanels)entry.mesh.position.x=entry.startX+entry.side*1.45*openingUniform.value;relic.visible=!state.cryptRelicCollected;}
 const stats=Object.freeze({cryptRoom:true,stairs:12,stairWidth:2.4,stairDrop:3.1,roomBounds:Object.freeze({minX:-2,maxX:5,minZ:1.2,maxZ:5.8,floorY:-3.1}),hatchBounds:Object.freeze({minX:2.1,maxX:4.7,minZ:-3.2,maxZ:1.35}),hatchPanels:2,stoneDetails:stonePieces.length,niches:2,pedestal:true,originalSeedRelic:true,lights:2,occludingMeshes:occluders.length,source:'Original crypt, staircase, stone hatch and seed relic geometry; supplied shared stone material'});
 return {group,occluders,update,openingUniform,stats};
}
