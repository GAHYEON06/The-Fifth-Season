import {arcade} from './waterworks.js';
import {hangCisternIvy} from './cistern-ivy.js';
import {seasonSeal} from './season-seal.js';
import {shafts,fissures} from './filtered-light.js';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createReservoir} from './reservoir.js';
import {CRYPT,CRYPT_SEALS} from './core.js';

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

// Keep seepage on the masonry itself. World-space projection keeps each run
// continuous over the staggered courses, including recessed and bevelled faces.
function seepage(material,time){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-crypt-seepage-1';
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.seepTime=time;
  shader.vertexShader='varying vec3 seepWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 seepVertex=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    seepVertex=instanceMatrix*seepVertex;
   #endif
   seepWorld=(modelMatrix*seepVertex).xyz;`);
  shader.fragmentShader='varying vec3 seepWorld; uniform float seepTime;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {
    vec3 sp=seepWorld;
    float down=-sp.y;
    vec3 slope=normalize(cross(dFdx(sp),dFdy(sp)));
    float wall=(1.-smoothstep(.23,.65,abs(slope.y)))*smoothstep(.4,.67,down)*(1.-smoothstep(2.87,3.1,down));
    // Two angled walls share the same projection, with a small lateral meander.
    float along=sp.x*.86+sp.z*1.16;
    float lane=along*2.65;
    float seed=fract(sin(floor(lane)*15.583)*1731.97);
    float drift=.021*sin(down*13.+seed*15.)+.032*sin(down*5.+seed*21.);
    float u=fract(lane)-.2-.6*seed-drift;
    float side=abs(u);
    float run=wall*smoothstep(.24,.46,seed)*(1.-smoothstep(1.2+1.16*seed,2.95,down));
    float wetFilm=run*(1.-smoothstep(.013,.21,side));
    float head=fract(seepTime*(.114+.19*seed)+seed*17.)*3.1;
    float dy=down-head;
    float drop=run*(1.-smoothstep(.32,1.,length(vec2(u*30.,dy*(dy>0.?69.:23.)))));
    float trailing=run*(1.-smoothstep(.002,.017,side))*(1.-smoothstep(.0,.39,abs(dy+.22)));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.44,.62,.59),wetFilm);
    roughnessFactor=mix(roughnessFactor,.17,clamp(wetFilm*.84+drop,0.,1.));
    totalEmissiveRadiance+=vec3(.20,.32,.34)*(.68*drop+.094*trailing);
   }`);
 };
}

/** Original reachable stone crypt. Navigation/interaction state remains owned by the game core. */
export function createCrypt({room,registerWaterMesh,stoneMaterial,barkMaterial}={}){
 if(!room)throw new Error('createCrypt requires the first courtyard room');
 const basis=getBasis(room),group=new THREE.Group();group.name='The Keeper’s buried sanctuary';group.position.set(room.x,0,room.z);group.rotation.y=basis.yaw;
 const stone=stoneMaterial?.clone()||new THREE.MeshStandardMaterial({color:0x87877b,roughness:.97});stone.color.multiplyScalar(.77);stone.metalness=0;stone.roughness=.96;
 fissures(stone);
 const current={value:0};
 seepage(stone,current);
 const floorMaterial=stone.clone();floorMaterial.color.multiplyScalar(.94);
 const dark=new THREE.MeshStandardMaterial({color:0x2c3631,roughness:1});
 const brass=new THREE.MeshStandardMaterial({color:0xa88b56,roughness:.68,metalness:.25});
 const warm=new THREE.MeshStandardMaterial({color:0xf2cd83,emissive:0xb57f38,emissiveIntensity:.45,roughness:.62});
 const geo=new RoundedBoxGeometry(1,1,1,1,.025),stonePieces=[],floorPieces=[],shadowPieces=[],occluders=[];
 const piece=(array,x,y,z,sx,sy,sz,a=0)=>array.push({x,y,z,sx,sy,sz,a});
 const hatchPanels=[];for(const side of [-1,1]){const panel=new THREE.Mesh(geo,stone);panel.name=`Crypt hatch ${side<0?'left':'right'}`;panel.position.set(3.4+side*.65,.075,-.925);panel.scale.set(1.30,.15,4.55);panel.receiveShadow=true;panel.castShadow=true;group.add(panel);hatchPanels.push({mesh:panel,side,startX:panel.position.x});}
 // Twelve continuous treads, never a teleport or a solid dark plane.
 const {stairMinZ,stairMaxZ,floorY}=CRYPT;
 const stepDepth=(stairMaxZ-stairMinZ)/12,stepHeight=-floorY/12;
 // Overlap risers and bury both ends in the side walls to seal sight lines from below.
 for(let i=0;i<12;i++){
  const top=-(i+1)*stepHeight,z=stairMinZ+(i+.5)*stepDepth;
  piece(stonePieces,3.4,top-.20,z,2.73,.40,stepDepth+.055);
  piece(stonePieces,3.4,top-.048,z+stepDepth/2,2.64,.091,.106);
 }
 piece(stonePieces,3.4,-1.70,-3.30,2.83,3.39,.23);
 for(const side of [-1,1]){
  piece(shadowPieces,3.4+side*1.47,-1.57,-.925,.31,3.24,4.76);
  for(let row=0;row<6;row++)for(let j=0;j<=5;j++){
   if(j===5&&row%2===0)continue;
   const z=-3.21+(j+.5)*.93-(row%2)*.28;
   piece(stonePieces,3.4+side*1.38,-.217-row*.54,j===5?1.26:z,.19,.527,j===5?.21:.918);
  }
  piece(stonePieces,3.4+side*1.36,.087,-.925,.29,.18,4.66);
 }
 // Continuous soffit under the paving, with a deep coffer above the landing.
 piece(shadowPieces,1.5,-.135,3.67,7.38,.24,4.67);
 piece(shadowPieces,.02,-.14,1.22,4.2,.29,.54);
 // Return the paving over the arch. Hide the exposed edge of the dark
 // ceiling backing without lowering the opening or the stair headroom.
 for(let i=-3;i<=3;i++){
  const key=i===0;
  piece(stonePieces,3.4+i*.398,-.14,1.337+(key?-.024:.006*Math.cos(i*7)),
   .392,key?.35:.297,.254,.006*Math.sin(i*13));
 }
 piece(stonePieces,3.4,-.024,1.24,2.82,.083,.195);
 piece(floorPieces,1.5,-3.231,3.5,7.32,.20,4.72);
 for(let row=0;row<6;row++)for(let col=0;col<8;col++){
  piece(floorPieces,-1.55+col*.875,-3.16+.004*Math.sin(row*13+col),1.78+row*.73,.868,.12,.723);
 }
 // The reservoir entrance is offset from the centre of the landing.
 // Seat the two ribs on the same pier so neither cuts across the opening.
 for(const [x,z,half,rise] of [[3.4,1.65,1.49,.56],[-.04,5.42,1.91,.61],[3.4,5.42,1.53,.61]]){
  const profile=new THREE.Shape();
  profile.moveTo(-half,-.17);profile.lineTo(-half,-.40-rise);
  profile.quadraticCurveTo(0,-.40+rise,half,-.40-rise);
  profile.lineTo(half,-.17);profile.closePath();
  const rib=new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:.32,bevelSize:.025,bevelThickness:.02,bevelSegments:2}),stone);
  rib.position.set(x,0,z-.16);rib.receiveShadow=true;group.add(rib);occluders.push(rib);
  if(z<2)for(const side of [-1,1]){
   piece(stonePieces,x+side*half,-1.93,z,.30,2.38,.38);
   piece(stonePieces,x+side*half,-.89,z,.41,.18,.45);
  }
 }
 // Corbels sit outside the clear width of the passage. Keep the floor and
 // the sight line to the pressure dial free of freestanding supports.
 for(const x of [-1.95,1.87,4.93]){
  piece(stonePieces,x,-.98,5.47,.46,.16,.54);
  piece(stonePieces,x,-1.12,5.54,.36,.13,.44);
  piece(stonePieces,x,-1.25,5.64,.28,.17,.30);
 }
 // Room bounds x[-2,5], z[1.2,5.8]; northern opening matches stair width exactly.
 const wallBoxes=[[-2.12,-1.55,3.5,.24,3.1,4.84],[5.12,-1.55,3.5,.24,3.1,4.84],[.02,-1.55,5.92,4.48,3.1,.24],[4.9,-1.55,5.92,.72,3.1,.24],[.05,-1.55,1.08,4.10,3.1,.24],[4.85,-1.55,1.08,.30,3.1,.24]];
 for(const b of wallBoxes){const wall=new THREE.Mesh(geo,stone);wall.name='Crypt enclosing stone';wall.position.set(b[0],b[1],b[2]);wall.scale.set(b[3],b[4],b[5]);wall.receiveShadow=true;group.add(wall);occluders.push(wall);}
 // Weathered courses, recessed wall niches and modest buttresses keep the interior intimate.
 // Close each course against its corner with a cut stone.
 for(let row=0;row<5;row++){
  const y=-2.83+row*.58;
  for(const face of [0,-1,1]){
   const stop=face?5.73:2.15;
   let u=face?1.29:-1.96;
   for(let j=0;u<stop-.001;j++){
    const phase=row*17+j*13.8+face*3;
    let span=j===0&&row%2?.51:.93+.17*Math.sin(phase);
    if(stop-u-span<.34)span=stop-u;
    const center=u+span*.5,depth=.115+.024*Math.cos(phase);
    const h=.564+.009*Math.sin(phase*3);
    if(face)piece(stonePieces,face<0?-2:5,y,center,depth,h,span-.016,.014*Math.sin(phase));
    else piece(stonePieces,center,y,5.789,span-.018,h,depth,.012*Math.cos(phase));
    u+=span;
   }
  }
 }
 for(const y of [-.43,-2.98]){
  piece(stonePieces,.08,y,5.71,4.1,.129,.17);
  for(const x of [-1.9,4.9])piece(stonePieces,x,y,3.52,.19,.12,4.41);
 }
 // A narrow barred light well under the existing sealed ceiling.
 piece(shadowPieces,-.84,-.278,4.58,.96,.059,1.12);
 for(const side of [-1,1]){
  piece(stonePieces,-.84+side*.51,-.33,4.58,.136,.15,1.35);
  piece(stonePieces,-.84,-.33,4.58+side*.60,1.03,.15,.13);
 }
 const skylight=new THREE.Mesh(new THREE.PlaneGeometry(.88,1.04),new THREE.MeshBasicMaterial({color:0xffe6af}));
 skylight.rotation.x=Math.PI/2;skylight.position.set(-.84,-.311,4.58);group.add(skylight);
 for(let j=-2;j<=2;j++)piece(shadowPieces,-.84+.16*j,-.338,4.58,.041,.055,1.06);
 for(const x of [-.85]){piece(shadowPieces,x,-1.48,5.70,.68,1.0,.025);for(const sign of [-1,1])piece(stonePieces,x+sign*.42,-1.48,5.65,.16,1.24,.19);piece(stonePieces,x,-.82,5.65,1,.16,.22);piece(stonePieces,x,-2.10,5.65,1,.16,.25);}
 // Low columns stay against the west wall, clear of stairs and the central walking line.
 hangCisternIvy(group,true);
 for(const z of [1.51,2.49,3.47,4.45,5.43]){
  piece(stonePieces,-1.68,-.69,z,.57,.23,.962);
  piece(stonePieces,-1.72,-.92,z,.4,.16,.968);
 }
 for(let j=0;j<5;j++){
  for(let i=0;i<4;i++)piece(stonePieces,-1.54+i*.94,-2.79+j*.55,1.205,.926,.533,.13);
 }
 const pedestal=new THREE.Mesh(new THREE.LatheGeometry([[0,-.3],[.478,-.3],[.478,-.21],[.45,-.18],[.446,-.138],[.382,-.104],[.347,.081],[.39,.106],[.395,.15],[.44,.186],[.445,.259],[.41,.30],[0,.30]].map(v=>new THREE.Vector2(...v)),24),stone);pedestal.name='Relic pedestal';pedestal.position.set(-.5,-2.8,4.3);pedestal.receiveShadow=true;group.add(pedestal);occluders.push(pedestal);
 for(const y of [-2.68,-2.94]){
  const band=new THREE.Mesh(new THREE.TorusGeometry(y>-2.8?.398:.45,.014,6,32),brass);
  band.rotation.x=Math.PI/2;band.position.set(-.5,y,4.3);group.add(band);
 }
 const relic=new THREE.Group();relic.name='Keeper’s seed relic';relic.position.set(-.5,-2.43,4.3);const seed=new THREE.Mesh(new THREE.SphereGeometry(.11,12,8),warm);seed.scale.set(.77,1.35,.68);seed.rotation.z=-.3;relic.add(seed);const crescentShape=new THREE.Shape();crescentShape.absarc(0,0,.22,-1.15,1.15,false);crescentShape.absarc(.08,0,.17,1.05,-1.05,true);crescentShape.closePath();const crescent=new THREE.Mesh(new THREE.ExtrudeGeometry(crescentShape,{depth:.035,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:1,steps:1,curveSegments:16}),brass);crescent.rotation.z=-.25;crescent.position.set(-.025,.025,-.035);relic.add(crescent);group.add(relic);
 // Anchor the forward lamp to the lintel, clear of the carved faces.
 const bracket=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.67,-.94,2.425),new THREE.Vector3(-1.49,-1.04,2.425),
  new THREE.Vector3(-1.44,-1.235,2.425),new THREE.Vector3(-1.29,-1.25,2.425)]),12,.024,8),brass);
 group.add(bracket);
 const sconceGeo=new THREE.LatheGeometry([[0,-.13],[.051,-.13],[.044,-.08],[.066,-.073],[.07,-.012],[.115,.06],[.121,.08],[.115,.092],[.084,.09],[.064,.056],[0,.056]].map(v=>new THREE.Vector2(...v)),16);
 for(const [x,z] of [[-1.29,2.425],[4.82,4.75]]){const sconce=new THREE.Mesh(sconceGeo,brass);sconce.position.set(x,-1.15,z);group.add(sconce);const light=new THREE.PointLight(0xffcd89,5.5,8,2);light.position.set(x,-.98,z);light.castShadow=false;group.add(light);const ember=new THREE.Mesh(new THREE.SphereGeometry(.042,12,8).scale(.86,2.3,.86),warm);ember.position.copy(light.position);group.add(ember);}
 function batch(items,material,name,solid=false){if(!items.length)return;const mesh=new THREE.InstancedMesh(geo,material,items.length),dummy=new THREE.Object3D();mesh.name=name;items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.a,0);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);if(solid)occluders.push(mesh);}
 batch(stonePieces,stone,'Crypt stairs and carved stone',true);batch(floorPieces,floorMaterial,'Crypt floor',true);batch(shadowPieces,dark,'Crypt recessed niche shadows');
 const targets=[],devices=[],waterSegments=[];
 const rootMat=new THREE.MeshStandardMaterial({color:0x604b36,roughness:1});
 const leafMat=new THREE.MeshStandardMaterial({color:0x70955b,roughness:.95,side:THREE.DoubleSide});
 const waterMat=new THREE.MeshStandardMaterial({color:0x1a6368,emissive:0x073333,roughness:.26,metalness:.12});

 waterMat.onBeforeCompile=shader=>{
  shader.uniforms.current=current;
  shader.vertexShader='varying vec2 channelUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nchannelUV=uv;');
  shader.fragmentShader='varying vec2 channelUV; uniform float current;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   float u=channelUV.x,v=channelUV.y;
   float rim=smoothstep(.28,.51,abs(u-.5));
   float advect=v-current*.24*(1.-rim*.42);
   float eddy=sin(21.*u+3.*sin(advect*11.+current*.81));
   float ripple=sin(36.*advect+eddy*1.64+sin(u*11.+current*2.));
   float glint=cos(57.*v-current*10.+4.*u+1.65*eddy);
   float foam=smoothstep(1.23,1.98,glint+ripple);
   diffuseColor.rgb*=.46+.16*ripple+.11*eddy;
   totalEmissiveRadiance+=vec3(.045,.12,.11)*(.7+rim+.3*eddy)
    +vec3(.38,.65,.63)*foam*(.64+.34*rim);
  `);
 };
 const iceMat=new THREE.MeshStandardMaterial({color:0xb2d7d2,roughness:.36,transparent:true,opacity:.88});
 function tube(parent,points,radius,material){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,12,radius,6,false),material);parent.add(mesh);return mesh;}
 function leaf(parent,x,y,z,angle=0){
  const blade=new THREE.PlaneGeometry(.155,.35,4,8);
  const pos=blade.attributes.position;
  for(let i=0;i<pos.count;i++){
   const t=pos.getY(i)/.35+.5,w=pos.getX(i);
   pos.setXYZ(i,.037*Math.sin(t*3.14)-Math.abs(w)*.53,pos.getY(i),w*Math.pow(Math.sin(Math.PI*Math.max(0,Math.min(1,t))),.77));
  }
  blade.computeVertexNormals();
  const mesh=new THREE.Mesh(blade,leafMat);
  mesh.position.set(x,y,z);mesh.scale.setScalar(.77+.18*Math.sin(z*30));
  mesh.rotation.set(angle,.25+angle*.22,angle*.35);parent.add(mesh);return mesh;
 }
 for(const seal of CRYPT_SEALS){
  const device=new THREE.Group();device.name=seal.name;device.position.set(seal.localX,-3.1,seal.localZ);device.userData.targetId=seal.id;
  // The pressure joint stands against the end wall. Its dial faces the landing.
  if(seal.requiredSeason===3)device.rotation.y=Math.PI/2;
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.37,.43,.24,36),stone);base.position.y=.12;device.add(base);
  // A carved backplate catches light even when leaves or a wheel leave gaps.
  const plate=new THREE.Mesh(geo,stone);plate.position.set(-.30,.72,0);plate.scale.set(.08,1,.72);device.add(plate);
  const moving=new THREE.Group();device.add(moving);
  if(seal.requiredSeason===0){
   tube(device,[[0,.23,-.34],[-.1,.3,-.14],[0,.25,.35]],.065,rootMat);
   moving.position.y=.27;tube(moving,[[0,0,-.15],[.06,.35,0],[0,.62,.18]],.035,rootMat);
   leaf(moving,-.08,.34,0,-.7);leaf(moving,.11,.49,.1,.8);leaf(moving,-.04,.64,.16,-.4);
  }else if(seal.requiredSeason===1){
   moving.position.set(.12,.7,0);moving.rotation.y=Math.PI/2;
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.30,.035,6,16),rootMat);moving.add(ring);
   for(let i=0;i<4;i++){const spoke=new THREE.Mesh(geo,rootMat);spoke.scale.set(.58,.035,.055);spoke.rotation.z=i*Math.PI/4;moving.add(spoke);}
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,paddle=new THREE.Mesh(geo,rootMat);
    paddle.position.set(.306*Math.cos(a),.306*Math.sin(a),0);
    paddle.scale.set(.066,.103,.17);paddle.rotation.z=a+.22;moving.add(paddle);
   }
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(.067,.067,.18,12),brass);
   hub.rotation.x=Math.PI/2;moving.add(hub);
   tube(device,[[-.14,.24,-.3],[-.05,.58,-.21],[-.13,1.05,.2]],.035,rootMat);
   leaf(device,-.06,.7,-.15,.4);
  }else if(seal.requiredSeason===2){
   for(let i=0;i<5;i++){const bar=new THREE.Mesh(geo,brass);bar.position.set(.13,.32,(i-2)*.11);bar.scale.set(.40,.035,.035);device.add(bar);}
   for(let i=0;i<8;i++)leaf(moving,.1+(i%2)*.08,.41+(i%3)*.08,(i-4)*.065,(i%2?1:-1)*.6);
  }else{
   // A solid pressure dial at the actual beam height also catches a steep
   // downward ray from a player standing close to the valve.
   const dial=new THREE.Mesh(new THREE.CylinderGeometry(.275,.275,.148,24),dark);
   dial.rotation.z=Math.PI/2;dial.position.set(-.049,.85,0);device.add(dial);
   const rim=new THREE.Mesh(new THREE.TorusGeometry(.259,.025,8,32),brass);
   rim.rotation.y=Math.PI/2;rim.position.set(.029,.85,0);device.add(rim);
   for(let j=0;j<6;j++){
    const mark=new THREE.Mesh(geo,brass),a=j*Math.PI/3;
    mark.position.set(.04,.85+.11*Math.cos(a),.11*Math.sin(a));
    mark.rotation.x=a;mark.scale.set(.027,.176,.023);device.add(mark);
   }
   const frostFace=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.012,24),iceMat);
   frostFace.rotation.z=Math.PI/2;frostFace.position.set(.035,.85,0);moving.add(frostFace);
   const joint=new THREE.Mesh(new THREE.TorusGeometry(.22,.07,6,12),stone);joint.rotation.x=Math.PI/2;joint.position.y=.4;device.add(joint);
   const frost=new THREE.Mesh(new THREE.SphereGeometry(.24,12,8),iceMat);frost.position.y=.39;frost.scale.set(1,.25,1);moving.add(frost);
   tube(device,[[.1,.15,-.3],[.05,.3,-.08],[.14,.36,.25]],.045,dark);
  }
  const run=arcade(device,seal.requiredSeason,stone,brass,dark,moving);
  const updateSeal=seasonSeal(device,seal.requiredSeason,brass,dark);
  device.traverse(o=>{if(o.isMesh){o.userData.targetId=seal.id;o.receiveShadow=true;}});group.add(device);targets.push(device);devices.push({seal,moving,run,updateSeal,progress:0});
 }
 // Route the supply past the rear of the pedestal. A straight supply line
 // ran directly underneath the return, hiding the last water segment.
 const channelPoints=[[-.87,1.35],[-.87,1.9],[-.87,2.95],[-.87,4.0],[1.35,4.46],[-.5,4.3]];
 for(let i=0;i<channelPoints.length-1;i++){
  const a=channelPoints[i],b=channelPoints[i+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const points=i===3?[a,[-1.02,4.72],[-.5,5.05],[.68,5.13],b]:i===4?[a,[.96,4.05],[.48,4.03],b]:[a,b];
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const bed=new THREE.Mesh(new THREE.TubeGeometry(curve,24,.126,12),dark);
  for(const side of [-1,1]){
   const bank=curve.getSpacedPoints(26).map((c,i)=>{
    const d=curve.getTangentAt(i/26);
    return c.add(new THREE.Vector3(-d.z*side*.109,0,d.x*side*.109));
   });
   const lip=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bank),32,.022,7),brass);
   lip.position.y=-3.025;group.add(lip);
  }
  bed.scale.y=.43;bed.position.y=-3.086;group.add(bed);
  const flow=new THREE.Mesh(new THREE.PlaneGeometry(.196,length,1,24),waterMat);
  const pos=flow.geometry.attributes.position;
  flow.position.copy(curve.getPointAt(.5));flow.position.y=-3.026;
  for(let v=0;v<pos.count;v++){
   const t=flow.geometry.attributes.uv.getY(v),c=curve.getPointAt(t),d=curve.getTangentAt(t),x=pos.getX(v);
   pos.setXYZ(v,c.x-d.z*x-flow.position.x,0,c.z+d.x*x-flow.position.z);
  }
  flow.geometry.computeVertexNormals();group.add(flow);waterSegments.push(flow);registerWaterMesh?.(flow);
 }
 // A pierced bronze rosette covers the mitre between the two winter bends.
 const coupling=new THREE.Mesh(new THREE.CylinderGeometry(.208,.21,.076,32),dark);
 coupling.position.set(1.35,-3.035,4.46);group.add(coupling);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.18,.021,8,32),brass);
 ring.rotation.x=Math.PI/2;ring.position.set(1.35,-2.99,4.46);group.add(ring);
 const grate=new THREE.InstancedMesh(new THREE.BoxGeometry(.315,.017,.018),brass,4);
 for(let j=0;j<4;j++)grate.setMatrixAt(j,new THREE.Matrix4().makeRotationY(j*Math.PI/4));
 grate.position.set(1.35,-2.98,4.46);group.add(grate);
 const slits=shafts(group,[
  [2.92,-.18,1.71,1.11,-3.14,3.88,.79,.19],
  [3.4,-.18,1.71,1.59,-3.14,3.88,.19,.13],
  [-.84,-.15,4.58,.76,-3.12,4.08,.62,.16]
 ],true);
 const reservoir=createReservoir({group,barkMaterial,stone,brass,dark,occluders});
 const valveLight=new THREE.PointLight(0xffb454,0,2.5);
 valveLight.position.set(-.5,-2.03,4.25);group.add(valveLight);
 let filled=null;
 const openingUniform={value:0};let initialized=false;
 // Keep the hatch visible from the surface, but omit the mechanisms and
 // masonry buried below it when the traveller cannot see down the shaft.
 const interior=new THREE.Group();
 for(const child of [...group.children]){
  if(!hatchPanels.some(panel=>child===panel.mesh))interior.add(child);
 }
 group.add(interior);
 function update(core,dt=0){if(stoneMaterial?.map&&stone.map!==stoneMaterial.map){for(const m of [stone,floorMaterial]){m.map=stoneMaterial.map;m.normalMap=stoneMaterial.normalMap;m.bumpMap=stoneMaterial.bumpMap;m.bumpScale=stoneMaterial.bumpScale;m.needsUpdate=true;}}const state=core?.state||core||{},target=state.cryptOpen?1:0;const step=Math.max(0,Math.min(.10,Number.isFinite(dt)?dt:0));if(!initialized){openingUniform.value=target;initialized=true;}else openingUniform.value=THREE.MathUtils.damp(openingUniform.value,target,5,step);if(Math.abs(openingUniform.value-target)<.002)openingUniform.value=target;for(const entry of hatchPanels)entry.mesh.position.x=entry.startX+entry.side*1.45*openingUniform.value;relic.visible=!state.cryptRelicCollected;
 const solved=state.cryptSealSolved||[];let stage=0;for(const item of CRYPT_SEALS){if(!solved.includes(item.id))break;stage++;}
 for(const entry of devices){
  entry.moving.parent.visible=!!state.inCrypt;
  if(!state.inCrypt)continue;
  const released=solved.includes(entry.seal.id);entry.progress=initialized?THREE.MathUtils.damp(entry.progress,released?1:0,5,step):released?1:0;const t=entry.progress;
  entry.updateSeal(t,stage===entry.seal.requiredSeason,current.value);
  if(entry.seal.requiredSeason===0)entry.moving.scale.setScalar(.08+.92*t);
  const supply=THREE.MathUtils.clamp((filled??0)-entry.seal.requiredSeason,0,1);
  entry.run(supply,current.value,t);
  if(entry.seal.requiredSeason===1&&released)entry.moving.rotation.z+=step*1.35*supply;
  if(entry.seal.requiredSeason===2){entry.moving.rotation.y=t*2.2;entry.moving.scale.setScalar(1-.99*t*t);entry.moving.position.y=-.24*t;}
  if(entry.seal.requiredSeason===3)entry.moving.scale.setScalar(.03+.97*t);
 }
 interior.visible=!!state.inCrypt||!state.position||
  (openingUniform.value>.001&&Math.hypot(state.position.x-room.x,state.position.z-room.z)<22);
 slits.visible=!!state.inCrypt;reservoir.update(state,step);
 current.value+=step;
 // PlaneGeometry rows start at the downstream end. Reveal from the intake.
 const limit=state.cryptWaterRestored?5:stage?stage+1:0;
 filled=filled===null||!state.inCrypt?limit:Math.min(limit,filled+step*2.3);
 waterSegments.forEach((flow,i)=>{
  const count=Math.round(24*THREE.MathUtils.clamp(filled-i,0,1))*6;
  flow.visible=count>0;
  flow.geometry.setDrawRange(144-count,count);
 });
 const ready=state.inCrypt&&stage===4&&!state.cryptRelicCollected;
 valveLight.intensity=ready?1.65+.45*Math.sin(current.value*3):0;
 relic.position.y=-2.43+(ready?.11+.04*Math.sin(current.value*2.3):0);
 relic.rotation.y=ready?current.value*.8:0;
 }
 const stats=Object.freeze({cryptRoom:true,seasonMechanisms:4,distinctMechanisms:['growing root intake','vine waterwheel','falling leaf grate','frost pressure joint'],waterSegments:5,stairs:12,stairWidth:2.4,stairDrop:3.1,roomBounds:Object.freeze({minX:-2,maxX:5,minZ:1.2,maxZ:5.8,floorY:-3.1}),hatchBounds:Object.freeze({minX:2.1,maxX:4.7,minZ:-3.2,maxZ:1.35}),hatchPanels:2,stoneDetails:stonePieces.length,niches:2,pedestal:true,originalSeedRelic:true,lights:2,occludingMeshes:occluders.length,source:'Original crypt, staircase, stone hatch and seed relic geometry; supplied shared stone material'});
 return {warmReflection:reservoir.warmReflection,gateBlocked:reservoir.gateBlocked,group,occluders,targets,update,openingUniform,stats};
}
