import {quarryVertex} from './quarry.js';
import {buildCourtAprons} from './court-aprons.js';
import {carveRearCourts} from './rear-courts.js';
import {hangCisternIvy} from './cistern-ivy.js';
import {fissures} from './filtered-light.js';
import {makeCloisterGauge} from './cloister-gauge.js';
import {OBSTACLES} from './core.js';
import {FLOODED_THRESHOLD_DEPTH} from './water-footprints.js';
import {spalledBlock,cutRootSockets} from './spalled-block.js';
import {makeJointGrowth} from './joint-growth.js';
import {buildSideArcades} from './side-arcades.js';
import {rubbleStone,layExposedCore} from './fractured-crown.js';
import {plantRubblePockets} from './rubble-gardens.js';
import {cloisterFresco} from './cloister-fresco.js';
import * as THREE from 'three';
import {templeStoneURL,canopyLeafURL} from '../assets/art-materials.js';
import {createKeeperRepair} from './keeper-marks.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Original weathered courtyard architecture. All wall footprints come from gameplay colliders. */
export function createRuins({rooms=[],walls=[],stoneMaterial,groundMaterial,barkMaterial,registerWaterMesh,rng=Math.random}={}){
 const group=new THREE.Group();group.name='The Fifth Season — overgrown courtyards';
 // Work the original quarry faces back toward a rounded core. Keeping vertices
 // along the arris gives light a curved transition before it reaches a chip.
 function hewnAshlar(exposed,phase=0){
  const shape=new THREE.BoxGeometry(1,1,1,5,5,5);
  const pos=shape.attributes.position, knots=[-.5,-.44,-.27,.18,.415,.5];
  const knot=v=>knots[Math.round((v+.5)*5)];
  const point=new THREE.Vector3(), core=new THREE.Vector3(), n=new THREE.Vector3();
  const weld=new Map();
  for(let i=0;i<pos.count;i++){
   const x=knot(pos.getX(i)),y=knot(pos.getY(i)),z=knot(pos.getZ(i));
   const key=[x,y,z].join(',');
   if(!weld.has(key))weld.set(key,[]);
   weld.get(key).push(i);
   const bedding=.5+.5*Math.sin(x*5.8+y*2.7-z*4.6+phase);
   const radius=(exposed?.15:.095)+.07*bedding;
   const limit=.5-radius;
   point.set(x,y,z);
   core.copy(point).clampScalar(-limit,limit);
   n.subVectors(point,core).normalize();
   // A sloping flake has broken away near one end of the dressed face.
   const failure=Math.max(0,Math.abs(x*.78+z*.56+y*.33)-.46);
   const chip=(exposed?.28:.20)*failure;
   const toolMarks=.010*(1+Math.sin(9*x+7*z+phase)*Math.cos(8*y-3*x));
   point.copy(core).addScaledVector(n,radius-chip-toolMarks);
   // Bedding fails in planes. An oblique break removes the crest on one
   // shoulder and trails away across the long face into a shallow step.
   const end=x*Math.cos(phase)+z*Math.sin(phase);
   const bed=Math.max(0,end*.83+y*.94-z*.26-.55);
   point.y-=bed*.38;
   point.x-=Math.cos(phase)*bed*.12;
   point.z-=Math.sin(phase)*bed*.12;
   pos.setXYZ(i,point.x,point.y,point.z);
  }
  shape.computeVertexNormals();
  const normals=shape.attributes.normal;
  // Box UV islands have duplicate edge vertices. Share their normals so the
  // two adjoining faces reflect the lantern across one continuous worn rim.
  for(const ids of weld.values()){
   if(ids.length<2)continue;
   const mean=new THREE.Vector3();
   for(const i of ids)mean.add(n.fromBufferAttribute(normals,i));
   mean.normalize();
   for(const i of ids)normals.setXYZ(i,mean.x,mean.y,mean.z);
  }
  // Keep both bevel rims and all UV seams. At a distance skip the two
  // inner cuts across each flat face, using the same worn edge vertices.
  const knotsFar=[0,1,4,5],coarse=[];
  for(let face=0;face<6;face++)for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const a=face*36+knotsFar[j]*6+knotsFar[i];
   const b=a+(knotsFar[j+1]-knotsFar[j])*6;
   const width=knotsFar[i+1]-knotsFar[i];
   coarse.push(a,b,a+width,b,b+width,a+width);
  }
  shape.userData.distantIndices=coarse;
  return shape;
 }
 const blockGeo=hewnAshlar(false);
 const slabGeo=new RoundedBoxGeometry(1,1,1,1,.035);
 // Broad, restrained mineral planes are part of the stone, not a screen filter.
 function mineralPlanes(geometry,chipped=false){
  const positions=geometry.attributes.position;
  if(chipped)for(let i=0;i<positions.count;i++){
   const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
   // All cuts go inward: collider footprints and doorway clearances stay intact.
   const top=Math.max(0,(y-.24)/.26),corner=Math.max(0,Math.abs(x)-.25);
   positions.setXYZ(i,x*(1-.055*top*(z>.05?1:.4)),y-top*corner*(z>0?.34:.15),z*(1-.025*top));
  }
  if(chipped){positions.needsUpdate=true;geometry.computeVertexNormals();}
  const normal=geometry.attributes.normal,colors=[];
  for(let i=0;i<positions.count;i++){
   const ny=normal.getY(i),nx=normal.getX(i),nz=normal.getZ(i),edge=Math.max(Math.abs(positions.getX(i)),Math.abs(positions.getZ(i)));
   const value=.91+Math.max(0,ny)*.10-Math.max(0,-ny)*.13+(edge>.47?-.035:0);
   colors.push(value*(1.018+nx*.018),value*(1.005+ny*.012),value*(.965+nz*.022));
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return geometry;
 }
 mineralPlanes(blockGeo);mineralPlanes(slabGeo);
 const brokenCapGeo=mineralPlanes(hewnAshlar(true,1.92));
 const waterlineGeo=mineralPlanes(hewnAshlar(false,2.84));
 // A dedicated seamless stone material avoids applying a scanned rock UV atlas to box faces.
 const texSize=256,pixels=new Uint8Array(texSize*texSize*4),height=new Float32Array(texSize*texSize),normals=new Uint8Array(texSize*texSize*4);
 const hash=(x,y)=>{let h=Math.imul(x+6173,374761393)^Math.imul(y+107,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
 const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
 function noise(u,v,period){const x=u*period,y=v*period,ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy),wrap=n=>((n%period)+period)%period;return mix(mix(hash(wrap(ix),wrap(iy)),hash(wrap(ix+1),wrap(iy)),fx),mix(hash(wrap(ix),wrap(iy+1)),hash(wrap(ix+1),wrap(iy+1)),fx),fy);}
 for(let z=0;z<texSize;z++)for(let x=0;x<texSize;x++){const i=z*texSize+x,u=x/texSize,v=z/texSize,warpX=(noise(u,v,4)-.5)*.09,warpY=(noise(u+.23,v+.17,4)-.5)*.09;const m=noise(u+warpX,v+warpY,4)*.44+noise(u+warpX,v+warpY,8)*.27+noise(u,v,16)*.16+noise(u,v,32)*.09+noise(u,v,64)*.04,grain=(hash(x,z)-.5)*3.5,lichen=Math.max(0,noise(u+.14,v+.31,8)-.65)*5; height[i]=m*.20;const shade=110+m*34+grain;pixels[i*4]=shade;pixels[i*4+1]=shade+1+lichen;pixels[i*4+2]=shade-.5;pixels[i*4+3]=255;}
 for(let z=0;z<texSize;z++)for(let x=0;x<texSize;x++){const i=z*texSize+x,dx=height[z*texSize+(x+1)%texSize]-height[z*texSize+(x+texSize-1)%texSize],dz=height[((z+1)%texSize)*texSize+x]-height[((z+texSize-1)%texSize)*texSize+x],n=new THREE.Vector3(-dx*2,-dz*2,1).normalize();normals[i*4]=(n.x*.5+.5)*255;normals[i*4+1]=(n.y*.5+.5)*255;normals[i*4+2]=(n.z*.5+.5)*255;normals[i*4+3]=255;}
 const stoneTexture=new THREE.DataTexture(pixels,texSize,texSize,THREE.RGBAFormat);stoneTexture.colorSpace=THREE.SRGBColorSpace;stoneTexture.wrapS=stoneTexture.wrapT=THREE.RepeatWrapping;stoneTexture.magFilter=THREE.LinearFilter;stoneTexture.minFilter=THREE.LinearMipmapLinearFilter;stoneTexture.generateMipmaps=true;stoneTexture.needsUpdate=true;
 const stoneNormal=new THREE.DataTexture(normals,texSize,texSize,THREE.RGBAFormat);stoneNormal.wrapS=stoneNormal.wrapT=THREE.RepeatWrapping;stoneNormal.magFilter=THREE.LinearFilter;stoneNormal.minFilter=THREE.LinearMipmapLinearFilter;stoneNormal.generateMipmaps=true;stoneNormal.needsUpdate=true;
 const stone=new THREE.MeshStandardMaterial({color:0xbfc1b9,map:stoneTexture,normalMap:stoneNormal,normalScale:new THREE.Vector2(.20,.20),metalness:0,roughness:.98,vertexColors:true});
 group.userData.stoneMaterialReady=false;const templeURL=templeStoneURL;if(typeof document!=='undefined'){const templeLoader=new THREE.TextureLoader();templeLoader.load(templeURL,texture=>{group.userData.stoneMaterialReady=true;texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;stone.map=texture;const bump=texture.clone();bump.colorSpace=THREE.NoColorSpace;bump.needsUpdate=true;stone.bumpMap=bump;stone.bumpScale=.035;stone.normalMap=null;stone.normalScale.set(0,0);stone.color.setHex(0xd9d3bb);stone.roughness=.95;stone.metalness=0;stone.needsUpdate=true;moss.map=texture;moss.bumpMap=bump;moss.bumpScale=.018;moss.needsUpdate=true;group.traverse(object=>{if(!object.isMesh)return;const materials=Array.isArray(object.material)?object.material:[object.material];for(const m of materials)if(m===floor||m.userData.weatheredStone){m.map=texture;m.normalMap=null;m.bumpMap=bump;m.bumpScale=.035;m.metalness=0;m.roughness=.95;m.needsUpdate=true;}});},undefined,()=>{});}
 const floor=stone.clone();floor.color.setHex(0xbab6a4);floor.normalScale.set(.2,.2);
 const dampStone=stone.clone();dampStone.color.setHex(0xb1b5a2);dampStone.roughness=1;dampStone.userData.weatheredStone=true;
 // Map weather across courses, so runoff follows gravity and lichen straddles adjacent stones.
 const patinaBytes=new Uint8Array(texSize*texSize*4);
 for(let i=0;i<height.length;i++){
  const u=(i%texSize)/texSize,v=Math.floor(i/texSize)/texSize;
  const field=height[i]*5;
  patinaBytes[4*i]=Math.min(255,field*255);
  patinaBytes[4*i+1]=noise(u,v,8)*255;
  patinaBytes[4*i+2]=noise(u+.34,v+.62,32)*255;
  // Sparse, broken hairline faults in the bedding plane; keep alpha as data.
  const warp=noise(u+.18,v-.12,8)*.036+noise(u,v,32)*.008;
  const fault=noise(u+warp,v+warp*.43,4);
  const fissure=Math.max(0,1-Math.abs(fault-.48)*48);
  patinaBytes[4*i+3]=255*fissure*smooth((Math.min(1,Math.max(0,(noise(u+.72,v-.34,8)-.34)*3.6))));
 }
 const patina=new THREE.DataTexture(patinaBytes,texSize,texSize);
 patina.wrapS=patina.wrapT=THREE.RepeatWrapping;
 patina.magFilter=THREE.LinearFilter;patina.minFilter=THREE.LinearMipmapLinearFilter;
 patina.anisotropy=4;patina.generateMipmaps=true;patina.needsUpdate=true;
 const floodDatum={value:.8};
 const siteCode=quarryVertex(rooms),siteKey=rooms.map(r=>[r.chapter,r.x,r.z].join('/')).join(';');
 for(const material of [stone,dampStone,floor]){
  material.userData.ruinPatina=true;
  material.customProgramCacheKey=()=>(material===floor?'courtyard-floor-3':'aged-ashlar-4')+siteKey;
  material.onBeforeCompile=shader=>{
   shader.uniforms.ruinPatina={value:patina};
   shader.uniforms.floodDatum=floodDatum;
   shader.vertexShader='varying vec3 ruinStonePoint, blockPoint; varying float quarryOffset; varying vec4 quarryRock;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    blockPoint=position; quarryOffset=0.;
    vec4 stoneVertex=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     stoneVertex=instanceMatrix*stoneVertex;
     quarryOffset=fract(dot(instanceMatrix[3].xyz,vec3(.413,.317,.673)));
    #endif
    ruinStonePoint=(modelMatrix*stoneVertex).xyz;
    ${siteCode}
    #include <project_vertex>`);
   shader.fragmentShader='uniform sampler2D ruinPatina; uniform float floodDatum; varying vec3 ruinStonePoint, blockPoint; varying float quarryOffset; varying vec4 quarryRock; float mineralHeight, surfaceDamp;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    {
     vec3 p=ruinStonePoint;
     // Derivatives of large world coordinates vary across pixel quads.
     // Project the grain from a fixed axis on each face, never a noisy tangent.
     vec3 viewFace=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
     vec3 face=inverseTransformDirection(viewFace,viewMatrix);
     vec3 axes=abs(face);
     vec2 uv=axes.x>axes.z?p.zy:p.xy;
     if(axes.y>max(axes.x,axes.z))uv=p.xz;
     vec3 flecks=texture2D(ruinPatina,uv*.36).rgb;
     float seam=texture2D(ruinPatina,vec2(uv.x*.67,uv.y*.085)).g;
     float runoff=smoothstep(.42,.79,seam)*(1.-abs(face.y))*(.32+.68*exp(-max(0.,p.y)*.53));
     float crust=smoothstep(.57,.70,flecks.r+.14*(flecks.b-.5))*(.42+.58*max(0.,face.y));
     diffuseColor.rgb*=mix(vec3(1.12,1.10,1.055),vec3(.66,.77,.72),runoff);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.255,.137)*(.68+.55*flecks.g),crust*.79);
     ${material===floor?`
     diffuseColor.rgb*=mix(vec3(1.),quarryRock.rgb,.62);
     float weather=texture2D(ruinPatina,p.xz*.083).g;
     float wet=smoothstep(.42,.67,weather+.17*(flecks.r-.5));
     diffuseColor.rgb*=mix(vec3(1.08,1.03,.95),vec3(.49,.65,.52),wet);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.154,.055),wet*smoothstep(.52,.73,flecks.b)*.55);
     `:`
     // Continuous rain streaks cross joints; the quarried grain stops at each block.
     vec2 bedding=uv+vec2(quarryOffset*5.7,quarryOffset*3.4);
     vec4 stoneGrain=texture2D(ruinPatina,bedding*vec2(.29,.62));
     vec3 pits=texture2D(ruinPatina,bedding*2.8).rgb;
     float value=dot(diffuseColor.rgb,vec3(.24,.64,.12));
     vec3 limestone=mix(vec3(.102,.108,.098),vec3(.43,.416,.354),clamp(.25+value*.94+(stoneGrain.r-.5)*.85,0.,1.));
     mineralHeight=.0014*pits.b-.007*stoneGrain.a+.003*stoneGrain.g;
     float layers=smoothstep(.53,.77,stoneGrain.g)*(.45+.55*pits.r);
     limestone*=.70+.43*pits.b+.17*layers;
     limestone*=1.-.66*stoneGrain.a;
     // Only instanced ashlar has a unit-box joint. The merged arches use
     // world coordinates, so their undersides pick up the moisture instead.
     #ifdef USE_INSTANCING
      float joint=1.-smoothstep(.01,.20,.5-abs(blockPoint.y));
     #else
      float joint=max(0.,-face.y);
     #endif
     float moisture=clamp(.45*runoff+joint*(.32+.42*flecks.b),0.,1.);
     float colony=smoothstep(.48,.68, flecks.r*.50+pits.r*.27+moisture*.43);
     vec3 dampLedge=mix(vec3(.115,.136,.085),vec3(.23,.248,.143),pits.b);
     limestone=mix(limestone,dampLedge,colony*.85);
     // Group the elevations in broad colour masses so the aqueduct reads from the bank.
     float elevation=smoothstep(.48,3.15,p.y+.35*(stoneGrain.r-.5));
     float skyward=smoothstep(-.25,.88,dot(face,normalize(vec3(-.39,.75,.52))));
     vec3 baseWash=mix(vec3(.60,.81,.85),vec3(.81,.93,.70),skyward*.68);
     vec3 chalkWash=mix(vec3(.88,.93,.95),vec3(1.30,1.13,.89),skyward);
     limestone*=mix(baseWash,chalkWash,elevation);
     float distant=smoothstep(12.,43.,distance(cameraPosition,p));
     limestone=mix(limestone,vec3(.24,.31,.30),distant*.14);

     diffuseColor.rgb=mix(limestone,limestone*vec3(.50,.58,.54),moisture);
     // A high-water mark crosses multiple courses. Capillary uptake breaks up
     // its edge at pore scale, leaving pale deposits above the darker wet bed.
     float ridge=floodDatum+.075*(flecks.g-.5)+.026*(pits.g-.5)+.012*sin(p.x*.9+p.z*.6);
     float wet=(1.-smoothstep(ridge-.22,ridge+.015,p.y))*(1.-abs(face.y));
     float salts=(1.-smoothstep(.009,.058,abs(p.y-ridge)))*smoothstep(.24,.63,pits.g);
     // The same filtered sample supplies bedding and fractured calcite.
     // Rain undercuts soft bands. Bright seams survive on the drier faces.
     float bed=bedding.y+bedding.x*quarryRock.w;
     vec4 strata=texture2D(ruinPatina,vec2(bedding.x*.24,bed*3.8+stoneGrain.g*.55));
     float sediment=strata.g;
     float calcite=smoothstep(.66,.83,sediment)*(.35+.65*pits.g);
     float oxide=smoothstep(.46,.77,seam)*smoothstep(.35,.68,stoneGrain.r);
     vec3 dryStone=diffuseColor.rgb*quarryRock.rgb*(.81+.36*sediment);
     dryStone=mix(dryStone,vec3(.48,.435,.31),calcite*.31);
     dryStone*=mix(vec3(1.),vec3(.89,.65,.48),oxide*(1.-crust));
     mineralHeight+=.0021*calcite-.0016*oxide;
     diffuseColor.rgb=mix(dryStone,dryStone*vec3(.52,.63,.58),wet*(.43+.49*flecks.g));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.365,.27),salts*.43*(1.-abs(face.y)));
     // Micropores and lime inclusions become visible where the weather has
     // stripped the outer skin. Mip-filter the grain at a centimetre scale.
     vec2 toolUV=mat2(.91,.416,-.416,.91)*bedding;
     vec4 grit=texture2D(ruinPatina,toolUV*4.6);
     float closeRead=1.-smoothstep(3.,11.,distance(cameraPosition,p));
     vec3 halfSize=abs(blockPoint);
     #ifdef USE_INSTANCING
      float secondAxis=max(min(halfSize.x,halfSize.y),min(halfSize.z,max(halfSize.x,halfSize.y)));
     #else
      float secondAxis=.37+.12*stoneGrain.a;
     #endif
     float shoulder=smoothstep(.40,.485,secondAxis);
     float spall=shoulder*smoothstep(.37,.69,pits.g);
     float pocket=smoothstep(.53,.76,grit.g+.18*(grit.b-.5));
     float chalk=smoothstep(.59,.79,grit.b)*(.22+.78*spall);
     vec3 dryGrain=diffuseColor.rgb*(1.-.22*pocket);
     dryGrain=mix(dryGrain,vec3(.50,.46,.36),(.12*spall+.34*chalk)*(1.-wet*.78));
     // Groove bottoms stay dark. Only the irregular lip catches mineral dust.
     float arris=smoothstep(.475,.504,secondAxis)*smoothstep(.32,.66,pits.b);
     dryGrain*=1.-.28*arris;
     diffuseColor.rgb=mix(diffuseColor.rgb,dryGrain,closeRead);
     mineralHeight+=closeRead*(.0006*chalk-.0011*pocket-.002*spall);
     surfaceDamp=clamp(wet*.72+runoff*.32,0.,1.)*(.68+.32*pits.g);
     ${cloisterFresco(rooms.find(room=>room.chapter===2))}
     `}

    }`);
   if(material!==floor)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
    '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.60,surfaceDamp);'
   ).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
    vec3 tangentX=cross(py,normal),tangentY=cross(normal,px);
    float determinant=dot(px,tangentX);
    vec3 slope=(dFdx(mineralHeight)*tangentX+dFdy(mineralHeight)*tangentY)
      *sign(determinant)/max(abs(determinant),1.e-9);
    normal=normalize(normal-slope/(1.+length(slope)*1.8));
   `);
  };
 }
 const moss=new THREE.MeshStandardMaterial({color:0x566c41,roughness:1,emissive:0x203221,emissiveIntensity:.09});
 const seam=new THREE.MeshStandardMaterial({color:0x51554b,roughness:1});
 const mortar=new THREE.MeshStandardMaterial({color:0x8e8672,roughness:1});
 mortar.customProgramCacheKey=()=> 'recessed-lime-mortar-1';
 fissures(dampStone);
 fissures(floor);
 mortar.onBeforeCompile=shader=>{
  shader.uniforms.ruinPatina={value:patina};
  shader.vertexShader='varying vec3 mortarPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n mortarPosition=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='uniform sampler2D ruinPatina; varying vec3 mortarPosition;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 pMortar=mortarPosition;
   vec2 mortarUV=vec2(pMortar.x*.76+pMortar.z*.65,pMortar.y);
   vec3 sand=texture2D(ruinPatina,mortarUV*3.8).rgb;
   float oldWash=texture2D(ruinPatina,mortarUV*.43).g;
   float lime=smoothstep(.52,.75,sand.b)*smoothstep(.28,.67,oldWash);
   float soaked=(1.-smoothstep(.22,1.1,pMortar.y))*(.45+.55*oldWash);
   diffuseColor.rgb*=mix(vec3(.50,.48,.42),vec3(1.3,1.25,1.14),lime);
   diffuseColor.rgb*=1.-.38*soaked;
  `);
 };
 const ivyMap=typeof document!=='undefined'?new THREE.TextureLoader().load(canopyLeafURL):null;if(ivyMap)ivyMap.colorSpace=THREE.SRGBColorSpace;const ivy=new THREE.MeshStandardMaterial({map:ivyMap,color:0x789d65,alphaTest:.55,roughness:1,emissive:0x263923,emissiveIntensity:.025,side:THREE.DoubleSide});
 const blocks=[],wetBlocks=[],caps=[],floors=[],debris=[],mosses=[],vines=[],backings=[],occluders=[],exitDoors=[],shortcutDoors=[],shortcutRoute=[],creeperParts=[],sluiceScars=[],greatRootParts=[],fineRootParts=[],crackSoil=[],tuftPieces=[];
 const greatRootMaterial=barkMaterial?.clone()||new THREE.MeshStandardMaterial({color:0x63604b,roughness:1,normalMap:stoneMaterial?.normalMap||null});greatRootMaterial.roughness=.97;if(greatRootMaterial.normalMap)greatRootMaterial.normalScale.set(.62,.62);greatRootMaterial.userData.seasonSurface='bark';const soilMaterial=new THREE.MeshStandardMaterial({color:0x4c4f38,roughness:1});const crackGrassMaterial=new THREE.MeshStandardMaterial({color:0x788563,roughness:1,side:THREE.DoubleSide});crackGrassMaterial.userData.seasonSurface='foliage';
 const creeperMaterial=new THREE.MeshStandardMaterial({color:0x4f543a,roughness:1});
 const v=(x,y,z,sx,sy,sz,a=0,tint=1)=>({x,y,z,sx,sy,sz,a,tint});
 const basis=o=>{const l=Math.hypot(o.dx??0,o.dz??1)||1;return {dx:(o.dx??0)/l,dz:(o.dz??1)/l};};
 const world=(r,x,z)=>{const b=basis(r);return {x:r.x+b.dz*x+b.dx*z,z:r.z-b.dx*x+b.dz*z};};
 const yaw=r=>{const b=basis(r);return Math.atan2(b.dx,b.dz);};
 const gaugeRoom=rooms.find(room=>room.chapter===2);
 const gauge=gaugeRoom?makeCloisterGauge():null;
 if(gauge){
  const anchor=world(gaugeRoom,2.65,gaugeRoom.backZ-.56);
  gauge.group.position.set(anchor.x,0,anchor.z);
  gauge.group.rotation.y=yaw(gaugeRoom);
  group.add(gauge.group);
 }

 let watermarkCount=0,watermarkSum=0;
 const place=(array,r,x,y,z,sx,sy,sz,a=0,tint=1)=>{const p=world(r,x,z);array.push(v(p.x,y,p.z,sx,sy,sz,yaw(r)+a,tint));};
 const exposedCore=[],gateWedges=[];
 const wallRoots=makeJointGrowth(greatRootMaterial);
 // Solid base courses retain every collider's footprint, including rear and side walls.
 for(const w of walls){
  if(w.rail||w.apron||w.interior||w.exitDoor||w.shortcutDoor)continue;
  const dryStart=blocks.length,wetStart=wetBlocks.length;
  const hw=Math.max(.08,w.halfWidth??.5),hd=Math.max(.08,w.halfDepth??.5),alongX=hw>=hd;
  const length=(alongX?hw:hd)*2,thickness=(alongX?hd:hw)*2;
  const outfall=w.id?.endsWith('-middle-pier');
  // Keep an unbroken spine behind the drain and between the arch springs.
  if(outfall){
   place(backings,w,0,2.57,0,1.98,1.78,.70,0,.65);
   for(let row=0;row<3;row++)for(const side of [-1,1]){
    place(blocks,w,side*.49,2.08+row*.54,0,.995,.56,.92,0,.77+row*.04);
   }
   place(caps,w,0,3.49,0,2.22,.29,1.12,0,.88);
  }
  const throatX=w.chapter%2===0?-.19:.17;
  // Leave real depth for the old drain. The still-solid back of the pier
  // stops daylight coming through what is only a niche, not a passage.
  place(backings,w,0,.895,outfall?.22:0,Math.max(.04,hw*2-(alongX?.12:.22)),1.79,outfall?.43:Math.max(.04,hd*2-(alongX?.22:.12)),0,.72);
  const count=Math.max(1,Math.ceil(length/1.05)),pitch=length/count;
  for(let j=0;j<count;j++){
   const roll=rng(),oldCourt=w.chapter===1,courses=oldCourt?(roll<.33?3:roll<.72?4:6):(roll<.24?3:roll<.68?4:5),pos=-length/2+(j+.5)*pitch;
   const centerZ=(w.x-(rooms[0]?.x??0))*(rooms[0]?.dx??0)+(w.z-(rooms[0]?.z??0))*(rooms[0]?.dz??1),windowZ=w.id?.includes('right-wall')?[-1.3,5]:[-1.3,3.8];const windowVoid=oldCourt&&!alongX&&windowZ.some(z=>Math.abs(centerZ+pos-z)<.64);
   let actualCourses=0;for(let course=0;course<courses;course++){
    if(oldCourt&&course>=3&&(windowVoid||(j+course)%4===0))break;actualCourses++;
    const thick=thickness*(.975+rng()*.062),upperOffset=course>2?(rng()-.5)*.13:0;
    // Broken bond: slide alternate joints while keeping both wall ends and portal widths fixed.
    const joint=k=>k===0||k===count?k:k+(course%2?(course>=3?.17:.40):-.055)+.08*Math.sin(k*2.31+course*.91);
    const begin=joint(j),end=joint(j+1),center=-length/2+(begin+end)*pitch*.5,span=(end-begin)*pitch;
    const inset=(course===0?.023:.034)+.010*Math.sin(j*3.12-course);
    place(course<2?wetBlocks:blocks,w,(alongX?center:0)+upperOffset,.30+course*.61,alongX?0:center,alongX?span-inset:thick,.612,alongX?thick:span-inset,(rng()-.5)*(course>2?.11:.009)+(Math.sin(center*78.31+course*4.58)>0?Math.PI:0),.84+rng()*.20);
    if(outfall&&(course===1||course===2)){
     const batch=course===1?wetBlocks:blocks,b=batch.at(-1);
     const l=center-b.sx*.5,h=center+b.sx*.5,gapL=throatX-.42,gapR=throatX+.42;
     if(h<=gapL||l>=gapR)continue;
     batch.pop();
     for(const [left,right,recess] of [[l,Math.min(gapL,h),false],[Math.max(gapL,l),Math.min(gapR,h),true],[Math.max(gapR,l),h,false]]){
      if(right-left<.025)continue;
      place(batch,w,(left+right)*.5,b.y,recess?.22:0,right-left,b.sy,recess?.45:b.sz,0,b.tint*(recess?.67:1));
     }
    }
   }
   if(oldCourt){watermarkCount++;watermarkSum+=.58+(.30+rng()*.4)*.5+(rng()-.5)*.02;}
   const top=actualCourses*.61;
   const coreBreak=!oldCourt && count>=5 && (j+2*w.chapter)%7<3 && actualCourses>=4;
   const capStart=caps.length,mossStart=mosses.length;
   if(!windowVoid&&rng()>.28){const capHeight=.13+rng()*.28;place(caps,w,alongX?pos:0,top+capHeight/2-.01,alongX?0:pos,alongX?pitch*.91:thickness*.98,capHeight,alongX?thickness*.98:pitch*.91,(rng()-.5)*.045,.86+rng()*.2);if(rng()<.65)place(mosses,w,alongX?pos:0,top+capHeight+.01,alongX?0:pos,alongX?pitch*.66:thickness*.65,.035,alongX?thickness*.6:pitch*.66,0,.8+rng()*.3);}
   else if(!windowVoid&&rng()<.6)place(mosses,w,alongX?pos:0,top+.012,alongX?0:pos,alongX?pitch*.7:thickness*.6,.025,alongX?thickness*.6:pitch*.7,0,.85);
   if(coreBreak){
    // Remove only the top facing stone. The full-height footings and jambs stay solid.
    const skin=blocks.pop();
    caps.length=capStart;mosses.length=mossStart;
    if(skin){
     const base=top-.61;
     layExposedCore({wall:w,alongX,pos,pitch,thickness,base,crest:(j+w.chapter)%3===1,place,rubble:exposedCore});
    }
   }
  }
  const wallStones=[...wetBlocks.slice(wetStart),...blocks.slice(dryStart)];
  cutRootSockets(w,wallStones);
  // Reuse the recessed fracture meshes for exposed ends of upper courses.
  for(const b of wallStones){
   if(b.spall||b.y<.7||Math.sin(31*b.x+7*b.z+19*b.y)<.31)continue;
   const variant=Math.abs(Math.floor(b.x*2+b.y+b.z))%4;
   b.spall={variant,a:b.a+(alongX?0:Math.PI/2),sx:alongX?b.sx:b.sz,sz:alongX?b.sz:b.sx};
  }
  wallRoots.plant(w,wallStones);
  // Tiny grounded rubble on the wall side, below the allowed low-step height.
  for(let j=0;j<3;j++){const pos=(rng()-.5)*length;place(debris,w,alongX?pos:hw+.22,.035,alongX?hd+.23:pos,.13+rng()*.25,.06,.13+rng()*.22,rng()*6.28,.8+rng()*.23);}
  // Actual curved creepers drape along a solid wall face, away from every portal.
  if(length>3.5){
   const start=(rng()-.5)*Math.max(.2,length-1.4),drop=1.1+rng()*.8,high=2.05+rng()*.45;
   const replaced=wallStones.some(s=>s.fractures),points=[];
   for(let j=0;j<7;j++){
    const t=j/6,along=start+Math.sin(t*4.4)*.18,face=(alongX?hd:hw)+.035;
    const p=world(w,alongX?along:face,alongX?face:along);points.push(new THREE.Vector3(p.x,high-drop*t,p.z));
    if(j%2===0){
     const tint=.78+rng()*.3;
     if(!replaced)place(vines,w,alongX?along:face,high-drop*t,alongX?face:along,.17,.23,.027,(alongX?0:Math.PI/2)+t*.4,tint);
    }
   }
   if(!replaced)creeperParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),12,.022,4,false));
  }
 }
 wallRoots.finish(group);
 // Window voids and broken buttresses rise out of the surviving wall footprints.
 // Their bottoms stay above the solid collision base; no new walkable aperture is implied.
 const firstRoom=rooms[0];if(firstRoom){
  for(const side of [-1,1]){
   const x=side*firstRoom.halfWidth;
   for(const z of side<0?[-1.3,3.8]:[-1.3,5]){
    for(const offset of [-.72,.72])place(caps,firstRoom,x,2.62,z+offset,.78,1.62,.32,side*.09,.78);
    place(caps,firstRoom,x-side*.07,3.52,z,.82,.36,1.96,side*.10,.88);
    place(caps,firstRoom,x+side*.04,1.91,z,.82,.20,1.65,side*.04,.79);
    for(let j=0;j<5;j++)place(caps,firstRoom,x+Math.sin(j*.4)*.055,2.03+j*.38,z-1.13,.88,.36,.38,side*(.03+j*.018),.78+j*.018);
   }
   // Half-buried crown blocks and a broken fluted shaft occupy already-solid wall bases.
   for(let i=0;i<6;i++)place(caps,firstRoom,x,.19+(i%3)*.16,-3.8+i*1.48,.67,.34+(i%2)*.18,.71,side*(.18+i*.13),.71+rng()*.15);
  }
 }
 for(const r of rooms){
  const half=r.halfWidth??6.6,front=r.frontZ??-5.5,back=r.backZ??6.6;
  // Subtle variation and uneven seams make a continuous stone courtyard, with no raised obstacles.
  const size=1.16;
  for(let z=front+.35;z<back-.35;z+=size)for(let x=-half+.45;x<half-.35;x+=size){
   const xx=x+((Math.round(z/size)%2)*.10);const portals=r.portals||[{x:-2.6,halfWidth:1.5},{x:2.6,halfWidth:1.5}];if(z<front+1.25&&portals.some(portal=>Math.abs(xx-portal.x)<(portal.halfWidth??1.5)+.25))continue;// Shift shared joints in pairs, keeping the perimeter and portal cutouts.
   const shift=k=>Math.abs(k)>half-size?.0:.21*Math.sin(k*4.13+z*3.21+r.chapter);
   const left=shift(x-size),right=shift(x),width=size-.032+right-left;
   const shade=.79+rng()*.30,tilt=(rng()-.5)*.011;
   if(Math.cos(x*8+z*4+r.chapter)>.50){
    const cut=size*(.39+.12*Math.cos(x));
    place(floors,r,xx+(left+right)/2,.018,z+(cut-size)/2,width,.035,cut-.029,tilt,shade);
    place(floors,r,xx+(left+right)/2,.016,z+cut/2,width,.035,size-cut-.029,-tilt,shade*.89);
   }else place(floors,r,xx+(left+right)/2,.018,z,width,.035,size-.026,tilt,shade);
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
   // A shallow relieving arch sends loads into the surviving jamb capitals.
   // The inner and outer edges share a center so each joint points radially.
   const span=pw+.17,rise=.40,radius=(span*span+rise*rise)/(2*rise);
   const spring=3.30,centerY=spring+rise-radius,angle=Math.asin(span/radius);
   for(let i=0;i<7;i++){
    const start=Math.PI/2-angle+i*(2*angle/7),end=start+2*angle/7;
    const key=i===3,outer=radius+(key?.42:.32),lip=key?.045:0;
    rng(); // Existing variation sequence for neighboring paving and ivy.
    gateWedges.push({room:r,px,centerY,front:front-.55-lip,depth:1.1+lip,radius,outer,start:start+.006,end:end-.006,key});
   }
   place(mosses,r,px,3.30+rise+.42+.012,front,.35,.035,.38,0,.91);
  }
  // Rear corner pillar remains and slumped caps create depth above the intact wall bases.
  for(const sign of [-1,1])for(let course=0;course<7;course++)place(caps,r,sign*(half-.18),.28+course*.58,back-.25,.75,.55,.88,course===6?sign*.035:0,.87+rng()*.17);
 }
 // The first court is a bespoke sundial monument: an interrupted stone oculus held by eroded piers.
 const heroParts=[];let heroElements=0;
 function extrudedShape(points,depth=.65,bevel=.055){const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:bevel,bevelThickness:bevel*.82,curveSegments:8});}
 function heroPlace(r,geo,x,y,z,angle=0){const p=world(r,x,z),matrix=new THREE.Matrix4(),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw(r),0));matrix.compose(new THREE.Vector3(p.x,y,p.z),q,new THREE.Vector3(1,1,1));if(angle){const rot=new THREE.Matrix4().makeRotationZ(angle);geo.applyMatrix4(rot);}geo.applyMatrix4(matrix);heroParts.push(geo);heroElements++;}
 function ringWedge(inner,outer,a0,a1,depth){const shape=new THREE.Shape();shape.absarc(0,0,outer,a0,a1,false);shape.lineTo(Math.cos(a1)*inner,Math.sin(a1)*inner);shape.absarc(0,0,inner,a1,a0,true);shape.closePath();return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.045,bevelThickness:.04,curveSegments:5});}
 // The builders ran water out through the central pier. A short horseshoe
 // vault shelters a hollow channel; its open mouth faces the approaching path.
 for(const room of rooms){
  const x=room.chapter%2===0?-.19:.17, front=room.frontZ??-5.5;
  const segments=7, spring=1.32, r=.37;
  for(let i=0;i<segments;i++){
   const a=i*Math.PI/segments+.012,b=(i+1)*Math.PI/segments-.012;
   const crown=i===3, chipped=i===(room.chapter+1)%segments;
   const outer=crown?.61:chipped?.49:.55;
   heroPlace(room,ringWedge(r,outer,a,b,.48),x,spring,front-.57-(crown?.055:0));
  }
  for(const sign of [-1,1]){
   // Jambs end against the springers and leave the dark reveal exposed.
   const points=[[.37,.58],[.56,.58],[.52,1.32],[.37,1.32]].map(([u,v])=>[u*sign,v]);
   heroPlace(room,extrudedShape(points,.46,.018),x,0,front-.55);
  }
  // A concave stone trough made from a half annulus leaves a hollow lip.
  const lip=ringWedge(.266,.358,Math.PI,Math.PI*2,.71);
  lip.rotateX(-.075);
  heroPlace(room,lip,x,1.03,front-.77);
  const bracket=[[-.20,.79],[.19,.79],[.12,.55],[0,.49],[-.13,.58]];
  heroPlace(room,extrudedShape(bracket,.31,.018),x,0,front-.62);
  for(let i=0;i<5;i++){
   const side=room.chapter%2===0?-1:1;
   place(mosses,room,x+side*(.42+i*.042),spring+.12-i*.087,front-.57,.11,.045,.09,.28*i,.72+i*.035);
  }
 }
 for(const w of gateWedges){
  const polar=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r],mid=(w.start+w.end)/2;
  // A clipped outer arris breaks the silhouette without rounding the bed joints.
  const points=[polar(w.radius,w.start),polar(w.radius,mid),polar(w.radius,w.end),
   polar(w.outer-.035,w.end),polar(w.outer,w.end-.009),polar(w.outer,mid),polar(w.outer,w.start)];
  heroPlace(w.room,extrudedShape(points,w.depth,.009),w.px,w.centerY,w.front);
 }
 for(const room of rooms)buildSideArcades(room,{heroPlace,ringWedge,extrudedShape,rootedCurve,place,vines});
 // The skyline tells the works apart from the trail. Every base stays over an existing rear wall.
 // Leave the central rear exit and the sightline to the mechanism at the left completely clear.
 for(const room of rooms.filter(room=>room.chapter>1)){
  const back=room.backZ-.28;
  const piece=(poly,x,y,d=.49)=>heroPlace(room,extrudedShape(poly,d),x,y,back);
  const shaft=(x,y,h,w)=>piece([[-w*.65,0],[w*.65,0],[w*.50,.22],[w*.36,h-.22],[w*.59,h-.12],[w*.59,h],[-w*.59,h],[-w*.59,h-.13],[-w*.38,h-.23],[-w*.48,.20]],x,y);
  if(room.chapter===2){
   // Two clear arches and the sheared-off end of the elevated aqueduct.
   const spring=4.35,radius=1.04;
   for(const x of [1.54,3.92,6.30])shaft(x,1.65,spring-1.65,.59);
   for(const x of [2.73,5.11])for(let i=0;i<7;i++){
    heroPlace(room,ringWedge(radius,radius+.31,i*Math.PI/7+.01,(i+1)*Math.PI/7-.01,.46),x,spring,back);
   }
   piece([[-2.66,0],[2.68,0],[2.55,.16],[2.61,.29],[2.40,.34],[-2.56,.34],[-2.74,.20]],3.92,5.63,.51);
   // The near wall of the header tank has sheared away. The two cheeks carry
   // the load onto the last pier, leaving daylight through the inspection slot.
   const tankX=5.95;
   const header=(profile,base,zOffset,depth)=>heroPlace(room,extrudedShape(profile,depth),tankX,base,back+zOffset);
   header([[-1.02,0],[.70,0],[.91,.35],[.80,.52],[-.88,.52],[-1.15,.22]],5.89,-.17,.78);
   header([[-.85,0],[-.43,0],[-.42,1.18],[-.30,1.38],[-.36,2.14],[-.59,2.31],[-.88,2.25]],6.35,-.10,.67);
   header([[.27,0],[.78,0],[.76,1.23],[.60,1.61],[.38,1.53],[.27,1.33]],6.35,-.10,.67);
   header([[-.89,0],[-.25,.01],[-.12,.15],[-.26,.26],[-.91,.28],[-1.0,.15]],8.54,-.15,.75);
   // The shallow projecting U-shaped chute has a visible open throat.
   header([[-.66,0],[.48,0],[.58,.14],[.56,.48],[.39,.43],[.33,.17],[-.46,.17],[-.52,.51],[-.71,.48]],6.37,-1.01,1.10);
   header([[-.38,0],[.24,0],[.18,.24],[-.29,.63]],5.90,-.66,.51);
   // Fragment of a second course of arches: one spring survives, ending in mid-air.
   shaft(2.92,5.93,.80,.51);
   for(let i=0;i<5;i++)heroPlace(room,ringWedge(1.12,1.36,
    Math.PI-i*.219-.208,Math.PI-i*.219,.42),4.09,6.71,back+.07);

  }else if(room.chapter===3){
   // A split lancet has survived the briar: two curved ribs meet high above its open centre.
   const lancet=(x,y,w,h)=>{
    for(const sign of [-1,1]){const rib=new THREE.Shape();rib.moveTo(sign*w,0);rib.bezierCurveTo(sign*w,h*.59,sign*w*.46,h*.86,0,h);
     rib.lineTo(0,h-.27);rib.bezierCurveTo(sign*w*.37,h*.77,sign*(w-.19),h*.54,sign*(w-.19),0);rib.closePath();
     heroPlace(room,new THREE.ExtrudeGeometry(rib,{depth:.39,bevelSize:.028,bevelThickness:.025,bevelSegments:1,curveSegments:10}),x,y,back);}
   };
   for(const x of [2.1,3.9,5.7])shaft(x,1.65,2.45,.58);
   lancet(3.9,4.1,1.8,2.9);lancet(3.0,4.1,.9,1.34);lancet(4.8,4.1,.9,1.34);
   rootedCurve(room,[[2.08,3.32,back-.05],[2.1,4.0,back-.11],[2.3,4.93,back-.10],[2.91,5.86,back-.03],[3.62,6.64,back+.02]],.14);
  }else if(room.chapter===4){
   // Paired buttresses hold a deep, notched spill lip. The notch is a real gap in the stone.
   for(const sign of [-1,1]){
    piece([[-.56,0],[.56,0],[.47,.44],[.27,2.82],[.35,3.50],[-.35,3.50],[-.27,2.78],[-.47,.40]],3.95+1.51*sign,1.80,.78);
    piece([[-1.02,0],[1.02,0],[1.16,.46],[1.06,.67],[-1.11,.67],[-1.16,.47]],3.95+1.16*sign,5.28,.85);
   }
  }else{
   // A fan of stone ribs used to shelter the seed archive. One outside rib ends at a fracture.
   shaft(3.78,1.65,2.48,.89);
   for(const [i,a]of [-.96,-.59,-.21,.18,.54,.91].entries()){
    const h=i===5?1.55:2.36,dx=Math.sin(a)*h,dy=Math.cos(a)*h;
    piece([[-.12,0],[.11,.02],[dx+.09,dy-.05],[dx+.07,dy+.13],[dx-.15,dy+.03],[dx-.1,dy-.18]],3.78,4.11,.36);
   }
   for(let i=0;i<6;i++)heroPlace(room,ringWedge(2.26,2.52,1.02+i*.259,1.02+(i+1)*.259-.015,.43),3.78,4.10,back);
  }
 }
 // Roots are authored against surviving masonry: thick load-bearing bends split into finer
 // tendrils, penetrate joints and alter the ruin silhouette without crossing any human doorway.
 function rootedCurve(room,points,radius,array=greatRootParts){const curve=new THREE.CatmullRomCurve3(points.map(p=>{const q=world(room,p[0],p[2]);return new THREE.Vector3(q.x,p[1],q.z);})),segments=24,sides=8,geometry=new THREE.TubeGeometry(curve,segments,radius,sides,false),position=geometry.attributes.position;
  for(let i=0;i<position.count;i++){const t=Math.floor(i/(sides+1))/segments,center=curve.getPointAt(Math.min(1,t)),taper=(1-.75*t)*(1+.065*Math.sin(t*29));position.setXYZ(i,center.x+(position.getX(i)-center.x)*taper,center.y+(position.getY(i)-center.y)*taper,center.z+(position.getZ(i)-center.z)*taper);}geometry.computeVertexNormals();array.push(geometry);}
 for(const [index,room]of rooms.entries()){const front=room.frontZ??-5.5,side=index%2?1:-1;
  if(index===0){
   rootedCurve(room,[[-6.3,-.08,front-.35],[-5.9,.5,front-.68],[-5.7,2.4,front-.67],[-5.25,4.0,front-.75],[-5.5,5.65,front-.55],[-4.5,6.3,front-.52],[-2.18,5.96,front-.72]],.39);
   rootedCurve(room,[[-5.5,3.2,front-.66],[-6.05,3.8,front-.48],[-6.36,4.65,front-.22],[-6.7,4.85,front+.75],[-6.72,3.65,front+2.25]],.20);
   rootedCurve(room,[[-5.3,5.65,front-.62],[-4.7,6.65,front-.68],[-3.0,7.05,front-.52],[-2.35,6.68,front-.60],[-2.05,5.80,front-.62]],.19);
   rootedCurve(room,[[-.88,-.05,front-.48],[.64,1.27,front-.68],[.73,1.85,front-.66],[-.42,3.15,front-.64],[.22,4.6,front-.69]],.23);
   rootedCurve(room,[[.70,1.70,front-.64],[1.0,2.50,front-.67],[1.04,3.32,front-.40],[1.65,3.87,front-.52],[2.65,3.81,front-.54]],.12);
  }
  // Every later chapter inherits the old drainage and root system, not a copy of the hero facade.
  const wallX=side*6.6;rootedCurve(room,[[wallX+side*.27,-.06,1.1],[wallX+side*.44,.80,1.8],[wallX+side*.46,2.2,3.0],[wallX+side*.23,3.6,4.8],[wallX-side*.46,4.05,5.55]],index===0?.25:.28);
  for(let j=0;j<4;j++){const z=1.3+j*1.05;rootedCurve(room,[[wallX+side*.30,1.0+j*.35,z],[wallX+side*.53,1.45+j*.32,z+.25],[wallX+side*.50,2.2+j*.25,z+.85]],.065,fineRootParts);}
  // Dirt and narrow grass erupt only from upper masonry joints and protected cap cracks.
  for(let j=0;j<13;j++){const z=-3.4+j*.68,y=1.84+(j%3)*.6;place(crackSoil,room,wallX+side*.48,y,z,.07,.055,.38,(rng()-.5)*.2,.85+rng()*.2);for(let k=0;k<3;k++)place(tuftPieces,room,wallX+side*.53,y+.03,z+(k-1)*.08,.04,.15+rng()*.18,.04,(rng()-.5)*.7,.83+rng()*.3);}
  // Long uneven vine chains drape over silhouette edges; leaves are actual small pointed forms.
  for(let strand=0;strand<4;strand++){const z=-2.5+strand*2.0,high=2.5+(strand%3)*.5,drop=.7+(strand%3)*.45;const points=[];for(let i=0;i<9;i++){const t=i/8,x=wallX+side*(.53+.12*Math.sin(t*3.5));const p=world(room,x,z+.12*Math.sin(t*5));points.push(new THREE.Vector3(p.x,high-drop*t,p.z));if(i%2===0)place(vines,room,x+side*.035,high-drop*t,z+.16*Math.sin(t*5),.08,.13,.02,(side>0?-Math.PI/2:Math.PI/2),.83+rng()*.22);}fineRootParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),14,.012,4,false));}
 }
 if(greatRootParts.length){const roots=new THREE.Mesh(mergeGeometries(greatRootParts.map(g=>g.index?g.toNonIndexed():g),false),greatRootMaterial);roots.name='Ancient roots splitting and binding masonry';roots.castShadow=roots.receiveShadow=true;group.add(roots);occluders.push(roots);}if(fineRootParts.length){const fine=new THREE.Mesh(mergeGeometries(fineRootParts.map(g=>g.index?g.toNonIndexed():g),false),greatRootMaterial);fine.name='Hanging rootlets and split tendrils';fine.receiveShadow=true;group.add(fine);}
 const repairRoom=rooms[0];if(repairRoom){const repair=createKeeperRepair({radius:1.04,width:.13}),position=world(repairRoom,0,repairRoom.frontZ??-5.5);repair.position.set(position.x,1.65,position.z);repair.rotation.y=yaw(repairRoom)+Math.PI;repair.scale.z=.54;group.add(repair);}
 const heroRoom=rooms[0];if(heroRoom){const r=heroRoom,front=r.frontZ??-5.5;
  // All low architectural bases remain inside the existing three front pier footprints.
  heroPlace(r,extrudedShape([[-1.00,0],[-1.00,1.6],[-.78,2.8],[-.68,4.0],[-.43,5.1],[.45,5.0],[.70,3.6],[.92,2.2],[1.0,0]],.88),0,0,front-.42);
  for(const sign of [-1,1]){const height=sign<0?7.15:5.45;const profile=[[-1.10,0],[-1.10,.42],[-.98,.61],[-.98,1.3],[-.86,2.8],[-.75,height-1.7],[-.56,height-.61],[-.44,height-.45],[-.48,height-.13],[-.18,height],[.08,height-.12],[.19,height-.04],[.43,height-.37],[.55,height-.56],[.58,height-1.3],[.82,2.0],[1.04,.57],[1.1,.43],[1.1,0]];heroPlace(r,extrudedShape(profile,.84),sign*5.35,0,front-.42);
   // Rising flying braces support the outer oculus, clearing both human-sized doorways.
   const points=sign<0?[[-5.65,5.3],[-4.95,5.40],[-4.35,5.70],[-3.55,5.94],[-2.75,6.11],[-2.12,6.13],[-1.9,6.65],[-2.62,6.48],[-3.44,6.38],[-4.5,6.25],[-5.6,6.15]]:[[2.05,5.8],[2.82,5.75],[3.52,5.42],[4.32,4.86],[4.65,4.7],[5.55,4.45],[5.55,4.98],[4.7,5.36],[3.65,5.94],[2.15,6.45]];heroPlace(r,extrudedShape(points,.74),0,0,front-.35);
  }
  // Stepped shoulders and damaged keys give the broad piers a carved stone construction.
  for(const sign of[-1,1]){const x=sign*5.35;heroPlace(r,extrudedShape([[-.98,0],[.98,0],[.90,.14],[.76,.20],[-.79,.20]],.10),x,2.92,front-.57);heroPlace(r,extrudedShape([[-.56,0],[.52,0],[.48,.11],[.21,.17],[-.42,.14]],.085),x,4.22,front-.56);}
  const segments=18;for(let i=0;i<segments;i++){if(i>=1&&i<=9)continue;const a0=i/segments*Math.PI*2+.025,a1=(i+1)/segments*Math.PI*2-.025;heroPlace(r,ringWedge(1.88,2.65,a0,a1,.68),0,7.20,front-.55);if(i!==0&&i!==7)heroPlace(r,ringWedge(1.61,1.79,a0+.018,a1-.018,.18),0,7.20,front-.78);}
  // Carved radial teeth sit proud of the front face; the middle remains open to sky and forest.
  for(let i=0;i<24;i++){if(i>=2&&i<=13)continue;const a=i/24*Math.PI*2,rad=2.24,cx=Math.cos(a)*rad,cy=7.2+Math.sin(a)*rad;const tooth=extrudedShape([[-.075,-.19],[.075,-.19],[.105,.15],[0,.25],[-.105,.15]],.12);heroPlace(r,tooth,cx,cy,front-.79,a-Math.PI/2);}
  // Small cracks, offset fallen crown fragments and organic hanging ivy break symmetry.
  // A projecting, worn gnomon gives the monument a timekeeping silhouette.
  heroPlace(r,extrudedShape([[-.15,5.04],[.22,5.04],[.08,6.88],[-.10,6.48]],.82),0,0,front-1.03);
  // Flood-height cuts and worn guide slots disclose the monument's former job.
  for(const side of [-1,1])place(sluiceScars,r,side*.69,1.57,front-.493,.075,2.62,.045,0,.82);
  for(let i=0;i<6;i++)place(sluiceScars,r,.12,.29+i*.24,front-.508,.26+(i%3)*.045,.035,.04,0,.9);
  // Broken shafts and arch fragments are buried within surviving wall bases.
  for(const side of [-1,1]){
   const shaft=new THREE.CylinderGeometry(.22,.27,1.15,9,1,false);shaft.rotateZ(side*.32);
   heroPlace(r,shaft,side*6.6,.20,-3.0,side*.12);
   heroPlace(r,ringWedge(.24,.47,-.25,1.7,.48),side*6.6,.15,-.2,side*.45);const fallenCrown=ringWedge(1.88,2.65,Math.PI*4/9,Math.PI*5/9,.6);fallenCrown.translate(0,-2.2,0);heroPlace(r,fallenCrown,side*6.6,0,-3.8);
  }
  for(let i=0;i<3;i++)heroPlace(r,ringWedge(.39+i*.105,.43+i*.105,.15,Math.PI*2-.12,.075),0,3.94,front-.57-i*.065);
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;heroPlace(r,extrudedShape([[-.045,0],[.045,0],[0,.19]],.09),Math.cos(a)*.70,3.94+Math.sin(a)*.70,front-.79,a-Math.PI/2);}
  for(let i=0;i<8;i++){const a=3.55+i*.20;heroPlace(r,ringWedge(1.9,2.38,a,a+.13,.29),0,7.23,front-.71);}
  for(const anchor of [{x:-5.5,y:7},{x:-2.2,y:6.3},{x:2.1,y:6.6},{x:5.15,y:5.8}])for(let j=0;j<14;j++){const len=j*.14;place(vines,r,anchor.x+Math.sin(j*.7)*.10,anchor.y-len,front-.89,.15,.20,.035,(rng()-.5)*.55,.85+rng()*.25);}
  // Irregular lichen follows ledges and breaks, never rectangular green mats.
  for(let i=0;i<24;i++){const a=i*.34,segment=Math.floor((a%(Math.PI*2))/(Math.PI*2)*18);if(i%5===0||segment>=1&&segment<=9)continue;place(mosses,r,Math.cos(a)*2.48,7.2+Math.sin(a)*2.48,front-.61,.24+rng()*.22,.06,.21+rng()*.14,rng()*6.28,.85+rng()*.25);}
 }
 // Later courts echo the original solar culture with smaller broken semicircular crown fragments.
 for(const r of rooms.slice(1)){
  const front=r.frontZ??-5.5,level=4.45+(r.chapter%3)*.23;
  heroPlace(r,extrudedShape([[-1.04,2.68],[-1.04,level-.17],[-.88,level+.16],[-.47,level+.27],[.12,level+.13],[.68,level+.18],[1.04,level-.08],[1.04,2.68]],.48),0,0,front-.22);
  // Continuous stone beneath the broken ornamental arch carries its crown.
  heroPlace(r,ringWedge(.81,1.065,-.39,Math.PI+.39,.39),0,level,front-.25);
  for(let i=0;i<7;i++){
   if((i+r.chapter)%4===0)continue;
   const a=.15+i*.4;
   heroPlace(r,ringWedge(.92,1.19,a,a+.33,.38),0,level,front-.36);
  }
  for(const radius of [.33,.52])
   heroPlace(r,ringWedge(radius,radius+.074,-.6,5.62,.16),0,level-.63,front-.34);
 }
 // The paired gates carried a frieze of unfurling fern tips. Small missing sections
 // show the rough structural lintel beneath. The ornament projects only above head height.
 for(const room of rooms){
  const face=(room.frontZ??-5.5)-.59;
  for(const portal of room.portals??[]){
   const cx=portal.x, half=portal.halfWidth??1.5;
   for(const side of [-1,1]){
    const span=half+.18;
    const band=extrudedShape([[0,0],[side*span,0],[side*span,.11],[side*span*.56,.13],[0,.08]],.095);
    heroPlace(room,band,cx+side*.18,3.84,face,-side*.13);
    for(let j=0;j<4;j++){
     if((j+room.chapter+(side>0?2:0))%7===0)continue;
     const u=j*.32+.25;
     const tip=new THREE.Shape();
     tip.moveTo(0,0);tip.quadraticCurveTo(side*.19,.005,side*.29,.22);
     tip.quadraticCurveTo(side*.075,.215,0,0);
     const leaf=new THREE.ExtrudeGeometry(tip,{depth:.035,bevelEnabled:true,bevelSize:.013,bevelThickness:.01,bevelSegments:1,curveSegments:3});
     heroPlace(room,leaf,cx+side*u,3.80-u*.13,face-.028);
    }
   }
   heroPlace(room,extrudedShape([[-.18,.19],[.16,.20],[.11,-.08],[.01,-.20],[-.12,-.095]],.085),cx,3.84,face-.07);
  }
 }
 buildCourtAprons(walls,heroPlace,extrudedShape,ringWedge,(...args)=>place(blocks,...args));
 carveRearCourts(rooms,heroPlace,extrudedShape,ringWedge);
 if(heroParts.length){const heroGeometry=mineralPlanes(mergeGeometries(heroParts.map(g=>g.index?g.toNonIndexed():g),false));const heroColors=heroGeometry.attributes.color,heroPositions=heroGeometry.attributes.position;for(let i=0;i<heroColors.count;i++){const x=heroPositions.getX(i),y=heroPositions.getY(i),z=heroPositions.getZ(i),mottle=.90+noise(x*.08,z*.08,8)*.11,damp=Math.exp(-Math.max(0,y)*1.6);heroColors.setXYZ(i,heroColors.getX(i)*mottle*(1-damp*.12),heroColors.getY(i)*mottle*(1-damp*.045),heroColors.getZ(i)*mottle*(1-damp*.065));}const monument=new THREE.Mesh(heroGeometry,stone);monument.name='Hero Sundial Gate — carved broken oculus';monument.castShadow=true;monument.receiveShadow=true;group.add(monument);occluders.push(monument);}
 if(creeperParts.length){const creepers=new THREE.Mesh(mergeGeometries(creeperParts.map(g=>g.index?g.toNonIndexed():g),false),creeperMaterial);creepers.name='Wall-hugging hanging creepers';group.add(creepers);}
 // A forgotten, shallow stone watercourse connects the forest bank to the first courtyard.
 const watercourse=new THREE.Group();watercourse.name='Ancient forest watercourse';group.add(watercourse);const restorationClock={value:0},restoredWaterMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.22,metalness:.18,vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
 const dryChannelMaterial=new THREE.MeshStandardMaterial({
  color:0xffffff,roughness:1,vertexColors:true,
  map:groundMaterial?.map??null,normalMap:groundMaterial?.normalMap??null,
  normalScale:new THREE.Vector2(.3,.3)
 });
 const canalBeds=[],canalCurbs=[],canalWaterPositions=[],canalWaterIndices=[];let canalLength=0,waterFill=0,waterRestored=false,restorationInitialized=false;const canalTargets=[],canalSurfaces=[];let canalNeedsReplay=true,lastCanalArray=null,lastCanalCount=-1,lastCanalStamp=null,canalReplayInitialized=false;
 const riverstones=[];
 function bankStone(p,d,margin,sign,i,ch){
  const q=hash(i+13*ch,sign+4),b=hash(i+241,sign+8*ch);
  const off=margin+sign*.057;
  const x=p.x-d.z*off,z=p.z+d.x*off,angle=Math.atan2(d.x,d.z);
  const rock=v(x,.021,z,.21+.17*b,.10+.23*q,.40+.22*b,angle+(q-.5)*.46,.49+.43*b);
  rock.rx=.27*(q-.5);rock.rz=.43*(b-.5);
  (q>.80?canalCurbs:riverstones).push(rock);
  for(let k=0;k<3;k++){
   const u=hash(i*7+k,sign+ch),a=angle+u*6.28,w=.033+u*.105;
   riverstones.push(v(x+.23*Math.cos(a),.042,z+.23*Math.sin(a),w,.044+.064*b,w*1.43,a,.41+.54*u));
  }
 }
 const first=rooms[0];if(first){
  const localControls=[{x:-12,z:-12.2},{x:-9.8,z:-11.5},{x:-7.8,z:-9.2},{x:-7.25,z:-6.8},{x:-7.2,z:-2.4},{x:-7.35,z:1.2},{x:-7.3,z:4.4}];
  const control=localControls.map(p=>{const q=world(first,p.x,p.z);return new THREE.Vector3(q.x,.052,q.z);});const canal=new THREE.CatmullRomCurve3(control,false,'centripetal');canalLength=canal.getLength();
  const count=Math.ceil(canalLength/.29);
  for(let i=0;i<=count;i++){
   const t=i/count,p=canal.getPoint(t),d=canal.getTangent(t);
   const offset=.112*Math.sin(t*24)+.05*Math.cos(t*47),half=.36+.088*Math.sin(t*31)+.035*Math.sin(i*1.8);
   for(const sign of [-1,1]){
    const margin=offset+half*sign;
    canalWaterPositions.push(p.x-d.z*margin,p.y,p.z+d.x*margin);
    if(i<count)bankStone(p,d,margin,sign,i,0);
   }
   if(i){const a=(i-1)*2;canalWaterIndices.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  // Keep the random sequence for the rest of the ruins.
  for(let i=0;i<2*Math.ceil(canalLength/.48);i++)rng();
  const bedGeometry=new THREE.BufferGeometry();bedGeometry.setAttribute('position',new THREE.Float32BufferAttribute(canalWaterPositions,3));bedGeometry.setIndex(canalWaterIndices);bedGeometry.computeVertexNormals();const bed=new THREE.Mesh(bedGeometry,dryChannelMaterial);bed.position.y=-.008;bed.name='Drained watercourse bed';bed.userData.targetId='ancient-canal';watercourse.add(bed);canalTargets.push(bed);canalSurfaces.push({mesh:bed,wet:false});
  const flowing=new THREE.Mesh(bedGeometry.clone(),restoredWaterMaterial);flowing.name='Restored flowing forest water';flowing.userData.targetId='ancient-canal';watercourse.add(flowing);canalTargets.push(flowing);canalSurfaces.push({mesh:flowing,wet:true});
  // A worn collection basin sits against the left wall, away from the stair opening and relic route.
  function basinOutline(radius){const shape=new THREE.Shape();for(let i=0;i<28;i++){const a=i/28*Math.PI*2,r=radius*(1+.055*Math.sin(i*2.399));const x=Math.cos(a)*r,y=Math.sin(a)*r;i?shape.lineTo(x,y):shape.moveTo(x,y);}shape.closePath();return new THREE.ShapeGeometry(shape);}const basinWorld=world(first,-4.7,3.8),basin=new THREE.Mesh(basinOutline(1.05),restoredWaterMaterial);basin.rotation.x=-Math.PI/2;basin.position.set(basinWorld.x,.056,basinWorld.z);basin.name='Restored courtyard basin';basin.userData.targetId='ancient-canal';watercourse.add(basin);canalTargets.push(basin);canalSurfaces.push({mesh:basin,wet:true});
  const basinBed=new THREE.Mesh(basinOutline(1.10),dryChannelMaterial);basinBed.rotation.x=-Math.PI/2;basinBed.position.set(basinWorld.x,.043,basinWorld.z);watercourse.add(basinBed);basinBed.userData.targetId='ancient-canal';canalTargets.push(basinBed);canalSurfaces.push({mesh:basinBed,wet:false});
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2;place(canalCurbs,first,-4.7+Math.cos(a)*1.15,.045,3.8+Math.sin(a)*1.15,.35,.08,.19,-a,.87+rng()*.18);}
  // An old spillway is built into the existing wall, with no new ground-level obstacle.
  place(caps,first,-6.3,.78,3.8,.25,.40,.65,0,.95);const spillGeo=new THREE.BufferGeometry();const points=[[-6.15,.74,3.64],[-6.15,.74,3.96],[-5.55,.06,3.70],[-5.55,.06,3.90]];spillGeo.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(p=>{const q=world(first,p[0],p[2]);return[q.x,p[1],q.z];}),3));spillGeo.setIndex([0,2,1,1,2,3]);spillGeo.computeVertexNormals();const spill=new THREE.Mesh(spillGeo,restoredWaterMaterial);spill.name='Courtyard reopened spillway';watercourse.add(spill);canalSurfaces.push({mesh:spill,wet:true});
 }
 // The same worn section and low waterline repeat through the successive courts: a single old
 // hydraulic network, with buried stretches omitted wherever masonry or a human doorway crosses.
 let linkedCanalSegments=0;for(let roomIndex=1;roomIndex<rooms.length;roomIndex++){const previous=rooms[roomIndex-1],current=rooms[roomIndex],controls=[world(previous,-7.3,4.4),world(previous,-8.1,8.5),world(current,-8.2,-8.5),world(current,-7.35,-6.8),world(current,-7.35,3.8)],curve=new THREE.CatmullRomCurve3(controls.map(p=>new THREE.Vector3(p.x,.052,p.z)),false,'centripetal'),length=curve.getLength(),samples=Math.ceil(length/.5),positions=[],indices=[];
  const buried=p=>rooms.some(r=>{const b=basis(r),x=(p.x-r.x)*b.dz-(p.z-r.z)*b.dx,z=(p.x-r.x)*b.dx+(p.z-r.z)*b.dz;return Math.abs(x)<7.05&&z> -6.05&&z<7.05;});let wasValid=false;
  // Each visible span carries its own two banks. Use the real chord
  // length so sharp bends do not leave the water floating above the turf.
  for(let i=0;i<=samples;i++){
   const t=i/samples,p=curve.getPoint(t),d=curve.getTangent(t),valid=!buried(p);
   const offset=.082*Math.sin(i*.47+roomIndex)+.054*Math.sin(i*.87),half=.318+.073*Math.cos(i*.67)+.046*hash(i,roomIndex);
   for(const sign of [-1,1]){
    const margin=offset+half*sign;
    positions.push(p.x-d.z*margin,p.y,p.z+d.x*margin);
    if(valid)bankStone(p,d,margin,sign,i,roomIndex);
   }
   if(i&&valid&&wasValid){
    const a=(i-1)*2;
    indices.push(a,a+2,a+1,a+1,a+2,a+3);linkedCanalSegments++;
    if(i%2===0){rng();rng();}
   }
   wasValid=valid;
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();const bed=new THREE.Mesh(geometry,dryChannelMaterial);bed.name=`Chapter ${current.chapter} worn feeder channel`;bed.position.y=-.008;bed.userData.targetId='ancient-canal';watercourse.add(bed);canalTargets.push(bed);canalSurfaces.push({mesh:bed,wet:false});const water=new THREE.Mesh(geometry.clone(),restoredWaterMaterial);water.name=`Chapter ${current.chapter} restored feeder water`;water.userData.targetId='ancient-canal';watercourse.add(water);canalTargets.push(water);canalSurfaces.push({mesh:water,wet:true});
  for(let j=0;j<3;j++)place(sluiceScars,current,-6.1,.22+j*.12,-3.6,.03,.055,.54,0,.8);place(caps,current,-6.3,.36,-3.6,.45,.22,.85,0,.91);
 }
 const wetColors=[0x477f82,0x329095,0x698676,0xd3edef],dryColors=[0x756f53,0x8c8058,0x9d7749,0xc9d6cd];

 for(const {mesh,wet} of canalSurfaces)if(wet)registerWaterMesh?.(mesh);
 // Project the same sediment grain across straight beds, bends and the rotated basin.
 for(const {mesh,wet} of canalSurfaces){
  if(wet||!dryChannelMaterial.map)continue;
  mesh.updateWorldMatrix(true,false);
  const points=mesh.geometry.attributes.position,uv=new Float32Array(points.count*2);
  const p=new THREE.Vector3(),repeat=dryChannelMaterial.map.repeat;
  for(let i=0;i<points.count;i++){
   p.fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld);
   uv[2*i]=p.x/(1.65*repeat.x);uv[2*i+1]=-p.z/(1.65*repeat.y);
  }
  mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  mesh.receiveShadow=true;
 }
 for(const surface of canalSurfaces){surface.mesh.updateWorldMatrix(true,false);const geometry=surface.mesh.geometry,points=geometry.attributes.position,worlds=[];for(let i=0;i<points.count;i++){const p=new THREE.Vector3().fromBufferAttribute(points,i).applyMatrix4(surface.mesh.matrixWorld);worlds.push(p.x,p.z);}surface.worlds=worlds;surface.seasons=new Uint8Array(points.count);surface.targetColors=new Float32Array(points.count*3);surface.pendingColor=true;geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(points.count*3),3));}
 function resetCanalColors(immediate=false){for(const surface of canalSurfaces){const attribute=surface.mesh.geometry.attributes.color,c=new THREE.Color(surface.wet?wetColors[0]:dryColors[0]);surface.seasons.fill(0);for(let i=0;i<attribute.count;i++){surface.targetColors[i*3]=c.r;surface.targetColors[i*3+1]=c.g;surface.targetColors[i*3+2]=c.b;if(immediate)attribute.setXYZ(i,c.r,c.g,c.b);}surface.pendingColor=true;if(immediate)attribute.needsUpdate=true;}}
 function applySeason(point,season,radius=2.6){for(const surface of canalSurfaces){const colors=surface.mesh.geometry.attributes.color,c=new THREE.Color((surface.wet?wetColors:dryColors)[season]);let changed=false;for(let i=0;i<colors.count;i++)if(Math.hypot(surface.worlds[i*2]-point.x,surface.worlds[i*2+1]-(point.z??point.y))<=radius){surface.targetColors[i*3]=c.r;surface.targetColors[i*3+1]=c.g;surface.targetColors[i*3+2]=c.b;surface.seasons[i]=season;changed=true;}if(changed)surface.pendingColor=true;}canalNeedsReplay=true;}
 resetCanalColors(true);
 restoredWaterMaterial.userData.seasonSurface='water';
 restoredWaterMaterial.roughness=.28;
 restoredWaterMaterial.onBeforeCompile=shader=>{
  shader.uniforms.uWatercourseTime=restorationClock;
  shader.uniforms.uPebbles={value:patina};
  shader.vertexShader='varying vec3 vCourse;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCourse=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='uniform sampler2D uPebbles; uniform float uWatercourseTime; varying vec3 vCourse;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 streamUV=vCourse.xz+vCourse.y*vec2(.32,.55);
   float lockIce=smoothstep(.55,.81,vColor.b);
   vec2 drift=uWatercourseTime*vec2(.015,-.062);
   vec2 bedrock=texture2D(uPebbles,streamUV*.47).rg;
   vec2 wavelet=texture2D(uPebbles,streamUV*.31+drift).rg-.5;
   vec2 facet=texture2D(uPebbles,streamUV*.67-drift*.63+wavelet*.16).gr-.5;
   float curl=wavelet.x+.43*facet.y;
   diffuseColor.rgb*=mix(.25+.59*bedrock.r+.18*curl,.92,lockIce);
   diffuseColor.a*=mix(.78+.16*bedrock.g,1.,lockIce);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+mat3(viewMatrix)*vec3(curl,0.,facet.x)*.19*(1.-lockIce));`)
  .replace('#include <opaque_fragment>',`
   vec3 glance=normalize(cameraPosition-vCourse);
   float skyLight=pow(1.-abs(glance.y),2.);
   float gap=smoothstep(.36,.64,texture2D(uPebbles,streamUV*.109+facet*.14+glance.xz*.3).r);
   vec3 mirror=mix(vec3(.019,.049,.035),vec3(.46,.60,.65),gap);
   outgoingLight=mix(outgoingLight,mirror,(.11+.56*skyLight)*(1.-lockIce));
   outgoingLight+=vec3(.13,.18,.18)*smoothstep(.23,.49,curl)*(1.-lockIce);
   #include <opaque_fragment>`);
 };
 // Restored hydraulic pressure lifts a worn grille in the first court's right-hand wall.
 for(const descriptor of walls.filter(w=>w.shortcutDoor)){
  const room=rooms.find(r=>r.chapter===descriptor.chapter)||rooms[0];if(!room)continue;
  const lx=6.6,lz=2.6,doorGroup=new THREE.Group(),p=world(room,lx,lz);doorGroup.name='Water-pressure side passage';doorGroup.position.set(p.x,0,p.z);doorGroup.rotation.y=yaw(room)-Math.PI/2;group.add(doorGroup);
  const iron=new THREE.MeshStandardMaterial({color:0x5a5749,roughness:.88,metalness:.42}),grilleParts=[];
  function bar(x,y,width,height,depth=.10){const geometry=blockGeo.clone();geometry.scale(width,height,depth);geometry.translate(x,y,0);grilleParts.push(geometry.index?geometry.toNonIndexed():geometry);}
  for(let i=0;i<=6;i++)bar(-1.16+i*(2.32/6),1.36,.055,2.72,.085);for(const y of [.28,1.12,2.15,2.62])bar(0,y,2.40,.07,.11);
  const grille=new THREE.Mesh(mergeGeometries(grilleParts,false),iron);grille.name='Rising hydraulic iron grille';grille.castShadow=true;grille.receiveShadow=true;doorGroup.add(grille);
  // Invisible ray surface follows the grate; the core owns the matching physical wall state.
  const rayPanel=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.8,.18),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));rayPanel.name='Side passage closed occluder';rayPanel.position.y=1.4;doorGroup.add(rayPanel);occluders.push(rayPanel);
  for(const sign of [-1,1]){place(caps,room,6.6,1.5,2.6+sign*1.32,.88,3.0,.20,0,.93);place(caps,room,6.6,3.10,2.6+sign*1.32,1.0,.24,.40,0,.95);}place(caps,room,6.6,3.24,2.6,1.0,.30,3.05,0,.95);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.34,.047,7,22),iron);wheel.position.set(1.51,3.68,-.17);doorGroup.add(wheel);const axle=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.48,8),iron);axle.rotation.x=Math.PI/2;axle.position.copy(wheel.position);doorGroup.add(axle);for(const sign of [-1,1]){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.62,.035,.045),iron);spoke.position.copy(wheel.position);spoke.rotation.z=sign*Math.PI/4;doorGroup.add(spoke);}
  const chain=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.25,5),iron);chain.position.set(0,3.28,0);doorGroup.add(chain);
  // A short worn stepping path leads out into the forest, bending toward the next court.
  const nextRoom=rooms.find(r=>r.chapter===room.chapter+1),outside=world(room,9.1,2.6),destination=nextRoom?world(nextRoom,-2.7,-9):world(room,12,7.0);const corner=world(room,9.1,8.1),rear=world(room,5.0,8.4);const steppingCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(p.x,0,p.z),new THREE.Vector3(outside.x,0,outside.z),new THREE.Vector3(corner.x,0,corner.z),new THREE.Vector3(rear.x,0,rear.z),new THREE.Vector3(destination.x,0,destination.z)],false,'centripetal');const steps=Math.ceil(steppingCurve.getLength()/.95);shortcutRoute.push(...steppingCurve.getPoints(100).map(p=>({x:p.x,z:p.z})));
  for(let i=0;i<=steps;i++){const point=steppingCurve.getPoint(i/steps),tangent=steppingCurve.getTangent(i/steps);debris.push(v(point.x,.031,point.z,.66,.06,.58,Math.atan2(tangent.x,tangent.z)+(rng()-.5)*.15,.91+rng()*.12));}
  shortcutDoors.push({group:doorGroup,grille,rayPanel,wheel,lift:0,initialized:false,descriptor,steppingStones:steps+1});
 }
 // Rear exits remain physically legible until the letter advances the chapter.
 // Oak boards are wet below the former water level. The same atlas serves each
 // court; plank-specific UV offsets keep knots and split grain from lining up.
 const boardW=256,boardH=256,grain=new Uint8Array(boardW*boardH*4);
 for(let y=0;y<boardH;y++)for(let x=0;x<boardW;x++){
  const u=x/boardW,t=y/boardH,grainU=u+.010*Math.sin(t*11+u*23)+.005*Math.sin(t*29+u*51);
  const band=.5+.5*Math.cos(2*Math.PI*(grainU*44+.18*Math.sin(u*29)));
  const fibre=hash(x,Math.floor(y/5)),wet=1-THREE.MathUtils.smoothstep(t,.20+.012*Math.sin(u*42),.245+.012*Math.sin(u*42));
  const pale=Math.exp(-Math.pow((t-.243-.012*Math.sin(u*42))/.009,2));
  const shade=109+22*band+fibre*13+7*Math.sin(grainU*52)-wet*28+pale*16,i=(y*boardW+x)*4;
  grain.set([shade,shade*.87+wet*6,shade*.69+wet*5,255],i);
 }
 const boardMap=new THREE.DataTexture(grain,boardW,boardH);boardMap.colorSpace=THREE.SRGBColorSpace;boardMap.wrapS=THREE.RepeatWrapping;boardMap.generateMipmaps=true;boardMap.minFilter=THREE.LinearMipmapLinearFilter;boardMap.magFilter=THREE.LinearFilter;boardMap.needsUpdate=true;
 const oakBoards=new THREE.MeshStandardMaterial({map:boardMap,roughness:.91,vertexColors:true});
 const gateIron=new THREE.MeshStandardMaterial({color:0x655d50,metalness:.54,roughness:.62,vertexColors:true});
 for(const w of walls.filter(w=>w.exitDoor)){
  const width=(w.halfWidth??1.5)*2,depth=(w.halfDepth??.5)*2;
  const boards=[],hardware=[],boardCount=Math.max(5,Math.ceil(width/.31)),pitch=width/boardCount;
  function coloredPart(geometry,tone,collection){
   const flat=geometry.index?geometry.toNonIndexed():geometry,col=[];
   for(let v=0;v<flat.attributes.position.count;v++)col.push(tone,tone,tone);
   flat.setAttribute('color',new THREE.Float32BufferAttribute(col,3));collection.push(flat);
  }
  for(let i=0;i<boardCount;i++){
   const plank=new THREE.BoxGeometry(pitch-.012,3.05,depth*.88),u=plank.attributes.uv;
   for(let v=0;v<u.count;v++)u.setX(v,(i*.187+w.chapter*.13+u.getX(v)*.224));
   plank.translate((i+.5)*pitch-width/2,0,0);coloredPart(plank,.83+.17*hash(i,w.chapter),boards);
  }
  // A hidden tongue inside the joints also gives the raised door a solid ray surface.
  coloredPart(new THREE.BoxGeometry(width,3.05,depth*.62),.47,boards);
  for(const side of [-1,1]){
   const face=side*(depth*.44+.017);
   for(const y of [-.99,.84]){
    const strap=new THREE.BoxGeometry(width-.034,.105,.037);strap.translate(0,y,face);coloredPart(strap,.81,hardware);
    for(let i=0;i<boardCount;i++){
     const bolt=new THREE.CylinderGeometry(.028,.033,.022,6);bolt.rotateX(Math.PI/2);bolt.translate((i+.5)*pitch-width/2,y,face+side*.025);coloredPart(bolt,1.18,hardware);
    }
   }
   for(const sign of [-1,1]){
    const dx=(width*.43),dy=1.75,strut=new THREE.BoxGeometry(Math.hypot(dx,dy),.060,.03);
    strut.rotateZ(Math.atan2(dy,dx*sign));strut.translate(sign*dx/2,-.075,face);coloredPart(strut,.72,hardware);
   }
  }
  const door=new THREE.Mesh(mergeGeometries(boards,false),oakBoards);
  const straps=new THREE.Mesh(mergeGeometries(hardware,false),gateIron);straps.name='Forged straps and rivets';straps.castShadow=true;straps.receiveShadow=true;door.add(straps);
  door.name=`Courtyard ${w.chapter} rear exit`;door.position.set(w.x,1.525,w.z);door.rotation.y=yaw(w);door.castShadow=true;door.receiveShadow=true;door.userData.exitDoor=true;door.userData.chapter=w.chapter;group.add(door);occluders.push(door);exitDoors.push({door,descriptor:w,chapter:w.chapter,lift:0,initialized:false});
  // The raised door slides into the stone housing, behind the sun calendar.
  const facade=new THREE.Group();facade.rotation.y=yaw(w);facade.position.set(w.x,0,w.z);group.add(facade);
  hangCisternIvy(facade,false,w.chapter);
  for(const face of [-1,1]){
   for(let row=0;row<5;row++){
    for(let col=-1;col<=1;col++)place(blocks,w,col*.824,3.732+.546*row,face*.589,.82,.541,.192,0,.63+.095*hash(col+2,row));
   }
  }
  const ornament=[];
  for(const r of [.47,.92,1.018])ornament.push(new THREE.TorusGeometry(r,r>.94?.046:.025,7,48));
  const spokes=[0,8,12,5,6,16][w.chapter];
  for(let j=0;j<spokes;j++){
   const a=j*2*Math.PI/spokes;
   if(w.chapter===4){
    const twig=new THREE.BoxGeometry(.047,.78,.046).translate(0,.44,0).rotateZ(a);ornament.push(twig);
    for(const sign of [-1,1])ornament.push(new THREE.BoxGeometry(.037,.24,.036).rotateZ(sign*.83).translate(-.08*sign,.59,0).rotateZ(a));
   }else{
    ornament.push(new THREE.SphereGeometry(1,9,6).scale(.37*Math.sin(Math.PI/spokes),.19,.044).translate(0,.682,0).rotateZ(a));
    ornament.push(new THREE.SphereGeometry(.039,7,5).translate(0,.973,0).rotateZ(a));
   }
  }
  const charm=new THREE.Mesh(mergeGeometries(ornament.map(g=>g.index?g.toNonIndexed():g)),
   new THREE.MeshStandardMaterial({color:[0,0xc1a063,0x88ac99,0xc17a43,0x97babe,0xc39a5c][w.chapter],roughness:.59,metalness:.33}));
  charm.position.set(0,4.84,-.794);facade.add(charm);
  const convex=new THREE.Mesh(new THREE.SphereGeometry(.38,24,14).scale(1,1,.35),
   new THREE.MeshStandardMaterial({color:0x34574b,roughness:.45,metalness:.4}));
  convex.position.set(0,4.84,-.78);facade.add(convex);
  for(const sign of [-1,1]){
   place(caps,w,sign*1.86,3.43,-.62,.78,.214,.76,0,.76);
   place(caps,w,sign*1.78,6.54,-.21,.85,.34,1.49,0,.7);
  }
  // The moving oak gate needs fixed jambs above the broken rear courses.
  for(const side of [-1,1]){
   const offset=side*(width/2+.32);
   for(let row=0;row<6;row++){
    place(caps,w,offset,.27+row*.54,0,.61,.56,depth+.20,.01*Math.sin(row),.82+.02*row);
   }
   place(caps,w,offset,3.18,0,.74,.26,depth+.28,0,.88);
  }
  // Two lintels leave a slot for the oak gate. Narrow guide towers
  // carry the upper beam while keeping the view through the courtyard.
  for(const sign of [-1,1]){
   const x=sign*(width/2+.27);
   place(backings,w,x,3.15,0,.37,6.32,.82,0,.59);
   for(let row=0;row<6;row++)place(blocks,w,x,3.59+row*.51,0,.60,.52,1.39,0,.82+.035*(row%3));
   place(caps,w,x,6.47,0,.78,.29,1.58,0,.82);
   place(caps,w,0,3.26,sign*.70,width+1.35,.44,.34,0,.9);
   place(caps,w,0,6.29,sign*.69,width+.31,.23,.36,0,.91);
   place(mosses,w,sign*1.08,6.59,.25,.84,.075,.74,0,.86);
   place(caps,w,x,.16,0,.73,.34,1.42,0,.76);
   for(const edge of [-1,1]){
    place(backings,w,edge*1.37,4.84,sign*.635,.36,2.83,.18,0,.47);
    for(let j=0;j<5;j++)place(blocks,w,edge*1.39,3.73+j*.56,sign*.69,.47,.57,.26,0,.75+.03*j);
   }
  }
  place(caps,w,0,6.57,0,width+.04,.22,1.48,0,.79);
  for(let i=-1;i<=1;i++)place(caps,w,i*.997,-.041,0,1.013,.182,1.55,0,.81+.04*i);

 }
 function makeBatch(geo,mat,items,name,partition=true){
  if(!items.length)return;
  // Only split static courses. The central paving owns the moving hatch cutout.
  if(partition && items.length>80 && ['Stone masonry','Broken upper courses','Grounded small debris','Worn river cobbles','Waterline masonry','Exposed rubble hearting'].includes(name)){
   const cells=new Map();
   items.forEach((site,index)=>{
    const key=Math.floor(site.x/23)+','+Math.floor(site.z/23);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push({...site,originalIndex:index});
   });
   let first;
   for(const sites of cells.values()){
    const part=makeBatch(geo,mat,sites,name,false);
    first??=part;
   }
   return first;
  }
  const mesh=new THREE.InstancedMesh(geo,mat,items.length);mesh.name=name;const dummy=new THREE.Object3D();items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx||0,p.a,p.rz||0);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);const mineral=name==='Waterline masonry'||name==='Stone masonry'||name==='Broken upper courses'||name==='Grounded small debris';const swatches=[0xd7d9cd,0xb9cbc5,0xd2d3cd,0xc2c9b9,0xaebcaf];const tone=mineral?new THREE.Color(swatches[(p.originalIndex??i)%swatches.length]).multiplyScalar(p.tint):new THREE.Color().setScalar(p.tint);mesh.setColorAt(i,tone);});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.castShadow=name==='Stone masonry'||name==='Broken upper courses'||name==='Exposed rubble hearting';mesh.receiveShadow=true;mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.45;mesh.frustumCulled=true;group.add(mesh);if(['Solid masonry backing','Waterline masonry','Stone masonry','Broken upper courses','Exposed rubble hearting'].includes(name))occluders.push(mesh);return mesh;}
 // Bed the flooded crossings into the paving on both approaches.
 for(const pool of OBSTACLES.filter(n=>n.kind==='flooded-path')){
  const width=pool.halfWidth*2/5;
  for(const side of [-1,1]){
   for(let j=-2;j<=2;j++){
    const wear=hash(j+3,pool.chapter+side);
    place(wetBlocks,pool,j*width,-.045,side*(FLOODED_THRESHOLD_DEPTH/2+.045),width+.018,.26+wear*.045,.34+wear*.17,(wear-.5)*.12,.82+.14*wear);
   }
   for(let j=-1;j<=1;j++)place(caps,pool,side*(pool.halfWidth-.06),-.01,j*.59,.26,.32,.64,.025*j,.76);
  }
 }
 const splitFaces=Array.from({length:4},(_,i)=>mineralPlanes(spalledBlock(i)));
 function batchCourses(base,material,items,name){
  makeBatch(base,material,items.filter(s=>!s.spall),name);
  splitFaces.forEach((geometry,i)=>{
   const facing=items.filter(s=>s.spall?.variant===i).map(s=>({...s,...s.spall}));
   makeBatch(geometry,material,facing,name);
  });
 }
 plantRubblePockets({rooms,world,yaw,debris,stone,makeBatch});
 makeBatch(rubbleStone(),stone,exposedCore,'Exposed rubble hearting');
 makeBatch(slabGeo,mortar,backings,'Solid masonry backing');batchCourses(waterlineGeo,dampStone,wetBlocks,'Waterline masonry');batchCourses(blockGeo,stone,blocks,'Stone masonry');makeBatch(brokenCapGeo,stone,caps,'Broken upper courses');makeBatch(slabGeo,floor,floors,'Courtyard paving');makeBatch(blockGeo,stone,debris,'Grounded small debris');makeBatch(new THREE.IcosahedronGeometry(.58,1),stone,riverstones,'Worn river cobbles');makeBatch(blockGeo,stone,canalCurbs,'Ancient watercourse curbs');const mossPatchGeo=new THREE.IcosahedronGeometry(1,1);const mp=mossPatchGeo.attributes.position;for(let i=0;i<mp.count;i++){const x=mp.getX(i),y=mp.getY(i),z=mp.getZ(i),irregular=1+.16*Math.sin(x*11+z*7);mp.setXYZ(i,x*irregular*.52,y*.5,z*irregular*.52);}mossPatchGeo.computeVertexNormals();makeBatch(mossPatchGeo,moss,mosses,'Moss seams and cap growth');// Folded three-lobed ivy leaves, with petioles, air between blades and irregular branching.
 const ivyPositions=[],ivyColors=[],outline=[[0,.67],[-.36,.43],[-.83,.16],[-.42,-.08],[-.39,-.49],[0,-1],[.42,-.47],[.45,-.05],[.85,.20],[.34,.45]];
 for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length],shade=i<5?.79:.96;ivyPositions.push(0,-.02,.15,a[0],a[1],0,b[0],b[1],0);ivyColors.push(1.10,1.10,1.10,shade,shade,shade,shade*.97,shade*.97,shade*.97);}const ivyLeafGeometry=new THREE.BufferGeometry();ivyLeafGeometry.setAttribute('position',new THREE.Float32BufferAttribute(ivyPositions,3));ivyLeafGeometry.setAttribute('color',new THREE.Float32BufferAttribute(ivyColors,3));ivyLeafGeometry.computeVertexNormals();
 const actualIvyMaterial=new THREE.MeshStandardMaterial({color:0x66815b,vertexColors:true,roughness:1,side:THREE.DoubleSide});actualIvyMaterial.userData.seasonSurface='foliage';const irregularLeaves=[],petioleParts=[];let previousAnchor=null;
 vines.forEach((p,i)=>{const original=new THREE.Vector3(p.x,p.y,p.z),groupVariant=Math.floor(i/7)%5;if(previousAnchor&&previousAnchor.distanceTo(original)<.75){const mid=previousAnchor.clone().lerp(original,.5);mid.x+=Math.sin(i*1.7)*.017;petioleParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([previousAnchor,mid,original]),4,.0065,4,false));}previousAnchor=original;
 if(i%7===3||i%13===9)return;const sign=i%2?1:-1,offset=sign*(.045+(i%5)*.014),size=.60+(i%7)*.055,angle=p.a;const leaf={...p,x:p.x+Math.cos(angle)*offset,z:p.z-Math.sin(angle)*offset,y:p.y+Math.sin(i*2.17)*.035,sx:p.sx*size,sy:p.sy*(.43+groupVariant*.035),rz:sign*(.38+(i%4)*.10),rx:Math.sin(i*1.3)*.18,tint:p.tint*(.82+groupVariant*.055)};irregularLeaves.push(leaf);
 const base=new THREE.Vector3(0,.67*leaf.sy,0);base.applyEuler(new THREE.Euler(leaf.rx,angle,leaf.rz));base.add(new THREE.Vector3(leaf.x,leaf.y,leaf.z));const mid=original.clone().lerp(base,.55);mid.y+=.012;petioleParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([original,mid,base]),3,.0055,4,false));
 });if(petioleParts.length){const stems=new THREE.Mesh(mergeGeometries(petioleParts.map(g=>g.index?g.toNonIndexed():g),false),creeperMaterial);stems.name='Branched ivy stems and leaf petioles';stems.receiveShadow=true;group.add(stems);}makeBatch(ivyLeafGeometry,actualIvyMaterial,irregularLeaves,'Jamb ivy');makeBatch(slabGeo,soilMaterial,crackSoil,'Dirt packed into stone joints');const tuftVertices=[];for(let j=0;j<5;j++){const point=(t,side)=>[t*t*.35+side*Math.sin(t*Math.PI)*.13,t,Math.sin(t*Math.PI)*.07];for(const p of[point(j/5,-1),point((j+1)/5,-1),point(j/5,1),point(j/5,1),point((j+1)/5,-1),point((j+1)/5,1)])tuftVertices.push(...p);}const tuftGeometry=new THREE.BufferGeometry();tuftGeometry.setAttribute('position',new THREE.Float32BufferAttribute(tuftVertices,3));tuftGeometry.computeVertexNormals();makeBatch(tuftGeometry,crackGrassMaterial,tuftPieces,'Narrow grass in high masonry cracks');if(watermarkCount)floodDatum.value=watermarkSum/watermarkCount;makeBatch(slabGeo,seam,sluiceScars,'Sluice guide slots and flood marks');
 const stats=Object.freeze({get generatedStoneReady(){return group.userData.stoneMaterialReady===true;},linkedWatercourseChapters:rooms.length,linkedCanalSegments,composedRuinsRevision:true,continuousUpperCourses:true,sculptedPierShoulders:true,heroMineralPlanes:true,foldedLobedIvy:true,ivyPetioles:true,irregularIvyLeaves:irregularLeaves.length,overgrownSilhouette:true,loadBearingRootCurves:greatRootParts.length,splitTendrils:fineRootParts.length,soilJoints:crackSoil.length,crackGrassTufts:tuftPieces.length,collapsedCourt:true,buriedArchitecturalFragments:6,sluiceGuideSlots:2,floodHeightCuts:6,emptyWindowFrames:4,brokenOculusSegments:9,wetBasalCourses:wetBlocks.length,oldWaterlineStains:watermarkCount,mineralStonePlanes:true,chippedUpperEdges:true,creeperStrands:creeperParts.length,sundialGnomon:true,sundialReliefRings:3,localCanalSeasons:true,canalSeasonInterpolation:true,canalRayTargets:canalTargets.length,ancientWatercourse:true,watercourseLength:Math.round(canalLength*100)/100,watercourseCurbs:canalCurbs.length,restoredCourtyardBasin:!!first,hydraulicShortcuts:shortcutDoors.length,shortcutClearWidth:2.4,shortcutSteppingStones:shortcutDoors.reduce((n,d)=>n+d.steppingStones,0),keeperCopperRepair:!!repairRoom,keeperRepairRivets:repairRoom?3:0,heroFacade:!!heroRoom,heroElements,heroOculusRadius:2.65,heroOculusCenterHeight:7.2,rooms:rooms.length,colliderWallSegments:walls.length,wallBaseFootprintsMatched:true,exitDoors:exitDoors.length,portalClearHeight:3.2,portalOpenings:rooms.reduce((n,r)=>n+(r.portals?.length??2),0),masonryBlocks:blocks.length+wetBlocks.length,upperCourseStones:caps.length,pavingSlabs:floors.length,smallDebris:debris.length,mossPatches:mosses.length,ivyLeaves:vines.length,drawBatches:group.children.length,largestFloorStep:.06,source:'Original Sundial Gate facade and courtyards; original AI-authored temple stone albedo, roughness.95 metal0; procedural stone fallback'});
 function update(core,dt=0){const state=core?.state||core||{};gauge?.update(state,dt);waterRestored=!!state.cryptWaterRestored;const stamps=state.canalSeasons||[],lastStamp=stamps[stamps.length-1];if(canalNeedsReplay||stamps!==lastCanalArray||stamps.length!==lastCanalCount||lastStamp!==lastCanalStamp){resetCanalColors();for(const stamp of stamps)applySeason(stamp,stamp.season,stamp.radius??2.6);canalNeedsReplay=false;lastCanalArray=stamps;lastCanalCount=stamps.length;lastCanalStamp=lastStamp;if(!canalReplayInitialized){for(const surface of canalSurfaces){surface.mesh.geometry.attributes.color.array.set(surface.targetColors);surface.mesh.geometry.attributes.color.needsUpdate=true;surface.pendingColor=false;}canalReplayInitialized=true;}}for(const surface of canalSurfaces){if(!surface.pendingColor)continue;const colors=surface.mesh.geometry.attributes.color,array=colors.array,factor=1-Math.exp(-Math.min(.1,dt||0)*4.3);let maximum=0;for(let i=0;i<array.length;i++){array[i]+=(surface.targetColors[i]-array[i])*factor;maximum=Math.max(maximum,Math.abs(surface.targetColors[i]-array[i]));}if(maximum<.003){array.set(surface.targetColors);surface.pendingColor=false;}colors.needsUpdate=true;}restorationClock.value+=Math.max(0,Math.min(dt||0,.1));if(!restorationInitialized){waterFill=waterRestored?1:0;restorationInitialized=true;}else waterFill=THREE.MathUtils.damp(waterFill,waterRestored?1:0,1.2,Math.max(0,Math.min(dt||0,.1)));restoredWaterMaterial.opacity=waterFill*.91;watercourse.visible=true;const step=Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));for(const entry of shortcutDoors){const target=state.cryptWaterRestored?3.12:0;if(!entry.initialized){entry.lift=target;entry.initialized=true;}else entry.lift=THREE.MathUtils.damp(entry.lift,target,4.5,step);if(Math.abs(entry.lift-target)<.01)entry.lift=target;entry.grille.position.y=entry.lift;entry.rayPanel.position.y=1.4+entry.lift;entry.wheel.rotation.z=entry.lift*1.7;entry.group.userData.open=!!state.cryptWaterRestored;}for(const entry of exitDoors){const target=(state.chapter??0)>entry.chapter?3.4:0;if(!entry.initialized){entry.lift=target;entry.initialized=true;}else entry.lift=THREE.MathUtils.damp(entry.lift,target,7,step);if(Math.abs(entry.lift-target)<.01)entry.lift=target;entry.door.position.y=1.525+entry.lift;entry.door.userData.open=target>0;}}
 function lowGate(x,z){
  const inside=w=>Math.abs((x-w.x)*w.dx+(z-w.z)*w.dz)<w.halfDepth+.2&&Math.abs((x-w.x)*w.dz-(z-w.z)*w.dx)<w.halfWidth+.2;
  return shortcutDoors.some(d=>d.lift<1.95&&inside(d.descriptor))||
         exitDoors.some(d=>d.lift<1.95&&inside(d.descriptor));
 }
 return {lowGate,group,stats,update,occluders,shortcutRoute,canalTargets,applySeason,canalProbe:(point)=>canalSurfaces.map(surface=>{let nearest=-1,distance=Infinity;for(let i=0;i<surface.seasons.length;i++){const d=Math.hypot(surface.worlds[i*2]-point.x,surface.worlds[i*2+1]-point.z);if(d<distance){distance=d;nearest=i;}}return {name:surface.mesh.name,wet:surface.wet,distance,season:surface.seasons[nearest],transitioning:surface.pendingColor,color:[surface.mesh.geometry.attributes.color.getX(nearest),surface.mesh.geometry.attributes.color.getY(nearest),surface.mesh.geometry.attributes.color.getZ(nearest)],opacity:surface.mesh.material.opacity};}),waterRestoration:()=>({restored:waterRestored,fill:waterFill,channelLength:canalLength,flowing:waterFill>.1,localSeasonStamps:lastCanalCount,shortcutOpen:shortcutDoors.length>0&&shortcutDoors.every(d=>d.group.userData.open),shortcutLift:shortcutDoors[0]?.lift??0})};
}
