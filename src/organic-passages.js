import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Continuous tapered wood, branching silhouettes and individual leaves.
// Existing CC0 scanned bark maps are supplied by world.js; no new external assets.
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function wood(points,radius,rng,moss=false){
 const curve=new THREE.CatmullRomCurve3(points),segments=radius<.012?5:radius<.03?10:radius<.08?18:32,sides=radius<.03?5:8;
 const geo=new THREE.TubeGeometry(curve,segments,1,sides,false),p=geo.attributes.position,uv=geo.attributes.uv,colors=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments,c=curve.getPointAt(t),taper=radius*(.10+.90*Math.pow(1-t,.68));
  for(let j=0;j<=sides;j++){
   const k=i*(sides+1)+j,q=V(p.getX(k),p.getY(k),p.getZ(k)).sub(c);
   const knotted=1+.075*Math.sin(t*27+(j%sides)*2.3)+.035*Math.sin(t*61+(j%sides)*1.7);
   q.multiplyScalar(taper*knotted);p.setXYZ(k,c.x+q.x,c.y+q.y,c.z+q.z);
   uv.setXY(k,j/sides*1.5,t*curve.getLength()*1.2);
   const green=moss&&q.y>0?(.15+.14*Math.sin(t*19+(j%sides))):.0;
   colors.push(1-green*.5,1-green*.12,.92-green*.6);
  }
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();geo.userData={segments,sides};return geo;
}
function leafGeometry(){
 const positions=[],uvs=[],indices=[],rows=12;
 for(let i=0;i<=rows;i++){
  const t=i/rows,width=Math.pow(Math.sin(Math.PI*t),.8)*.055*(i%2?.87:1);
  for(const side of [-1,0,1]){positions.push(width*side,t*.18,Math.sin(Math.PI*t)*(.014-Math.abs(side)*.018));uvs.push((side+1)/2,t);}
  if(i){const a=(i-1)*3;for(let j=0;j<2;j++)indices.push(a+j,a+j+3,a+j+1,a+j+1,a+j+3,a+j+4);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function leafMap(){
 const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,128,0);g.addColorStop(0,'#82926c');g.addColorStop(.47,'#d2d7ac');g.addColorStop(.51,'#acb88a');g.addColorStop(1,'#87936c');x.fillStyle=g;x.fillRect(0,0,128,256);
 x.strokeStyle='#71815f';x.globalAlpha=.5;x.lineWidth=.8;x.beginPath();x.moveTo(64,0);x.lineTo(64,256);x.stroke();
 for(let i=0;i<11;i++){const y=15+i*23;x.beginPath();x.moveTo(64,y);x.lineTo(5,y+30);x.moveTo(64,y);x.lineTo(123,y+30);x.stroke();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function soilPatch(rng,groundMaterial){
 const s=new THREE.Shape();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,r=1+(rng()-.5)*.12,x=Math.cos(a)*4.5*r,y=Math.sin(a)*1.0*r;i?s.lineTo(x,y):s.moveTo(x,y);}
 const g=new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);
 // Humus is deepest at the root and breaks into thin pockets at its margins.
 const c=document.createElement('canvas');c.width=256;c.height=96;
 const ctx=c.getContext('2d'),mask=ctx.createImageData(c.width,c.height);
 for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
  const u=(i+.5)/c.width*2-1,v=(j+.5)/c.height*2-1;
  const fringe=.11*Math.sin(19*u+5*v)+.07*Math.sin(38*u-9*v);
  const thick=1-THREE.MathUtils.smoothstep(Math.hypot(u,v)+fringe,.18,.86);
  const index=4*(j*c.width+i),shade=255*thick;
  mask.data.set([shade,shade,shade,255],index);
 }
 ctx.putImageData(mask,0,0);
 const alphaMap=new THREE.CanvasTexture(c);alphaMap.channel=1;
 const uv=g.attributes.uv,p=g.attributes.position,maskUV=uv.clone();g.setAttribute('uv1',maskUV);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i);
  maskUV.setXY(i,x/9+.5,z/2+.5);uv.setXY(i,x/250+.5,-z/320+.5);
 }
 const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:groundMaterial?.map,alphaMap,
  color:0x9f876d,opacity:.83,transparent:true,depthWrite:false,roughness:1,
  side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:-2}));
 mesh.receiveShadow=true;mesh.position.y=.023;return mesh;
}
export function createOrganicPassage(kind,{barkMaterial,groundMaterial,rng,passageScale=1}){
 const group=new THREE.Group(),plants=[],roots=[],leaves=[],dummy=new THREE.Object3D();
 const bark=barkMaterial.clone();bark.color.setHex(0xbdb9a4);bark.roughness=.97;bark.vertexColors=true;bark.normalScale?.set(.65,.65);for(const name of ['map','normalMap','roughnessMap'])if(bark[name]){bark[name]=bark[name].clone();bark[name].wrapS=bark[name].wrapT=THREE.RepeatWrapping;bark[name].needsUpdate=true;}
 const stemsMaterial=bark.clone(),leafMaterial=new THREE.MeshStandardMaterial({map:leafMap(),color:0x99aa69,roughness:.93,side:THREE.DoubleSide});
 let branchCount=0;
 if(kind==='thorns'){
  // A broken seam under each briar bed. Local variation must not reseed the forest.
  const soil=soilPatch(()=>.5,groundMaterial);soil.position.y=.048;soil.scale.z=.83;group.add(soil);
  const chips=[],rootsAtBase=[];
  const centers=[-3.95,-3.3,-2.5,-1.9,-1.1,-.4,.3,1.15,1.8,2.6,3.4,4.0];
  for(let i=0;i<centers.length;i++){
   const plant=new THREE.Group();plant.position.set(centers[i]+(rng()-.5)*.35,-.065,(rng()-.5)*.85);group.add(plant);plants.push({group:plant,lean:(i%2?1:-1)*(1.23+rng()*.18),twist:(rng()-.5)*.45});
   const geometries=[];
   const px=plant.position.x,pz=plant.position.z;
   for(let k=0;k<2;k++){
    const a=i*2.4+k*3.1,dx=.72*Math.cos(a),dz=.31*Math.sin(a);
    const path=new THREE.CatmullRomCurve3([V(px,.09,pz),V(px+dx*.54,.115,pz+dz*.6),V(px+dx,.016,pz+dz)]);
    rootsAtBase.push(new THREE.TubeGeometry(path,6,.036,6,false));
    chips.push(new THREE.DodecahedronGeometry(.116+.045*Math.sin(7*a),0).scale(1.9,.50,.84).rotateY(a).translate(px+dx,.065,pz+dz));
   }
   for(let j=0;j<3;j++){
    const height=j===2?.7+rng()*.55:1.05+rng()*.85,dx=j===2?(i%2?1:-1)*(1.2+rng()*.9):(rng()-.5)*2.3,dz=(rng()-.5)*1.1;
    const pts=[V((rng()-.5)*.4,-.08,0),V(dx*.25,height*.48,dz*.4),V(dx*.8,height,dz),V(dx+.15,height*(.38+rng()*.22),dz+.25)];
    geometries.push(wood(pts,.027+rng()*.017,rng));branchCount++;
    const curve=new THREE.CatmullRomCurve3(pts);
    for(let k=0;k<3;k++){
     const at=curve.getPoint(.28+k*.21),tip=at.clone().add(V((rng()-.5)*.7,.12+rng()*.28,(rng()-.5)*.45));
     geometries.push(wood([at,at.clone().lerp(tip,.5).add(V(0,.10,0)),tip],.011+rng()*.008,rng));branchCount++;
     for(let l=0;l<4;l++){const pos=at.clone().lerp(tip,(l+.6)/4);leaves.push({plant,position:pos,angle:rng()*6.28,tilt:(rng()-.5)*1.6,size:.9+rng()*.6,seed:rng()});}
    }
    for(let k=0;k<7;k++){
     const at=curve.getPoint(.12+k*.105),tip=at.clone().add(V((k%2?1:-1)*(.06+rng()*.035),.015,.015));geometries.push(wood([at,at.clone().lerp(tip,.55).add(V(0,.016,0)),tip],.009,rng));branchCount++;
    }
   }
   const geo=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());const mesh=new THREE.Mesh(geo,stemsMaterial);mesh.castShadow=true;mesh.receiveShadow=true;plant.add(mesh);
  }
  for(const [list,tint] of [[chips,0x65634b],[rootsAtBase,0x503823]]){
   const bed=new THREE.Mesh(mergeGeometries(list,false),new THREE.MeshStandardMaterial({color:tint,roughness:1}));
   bed.receiveShadow=true;group.add(bed);list.forEach(g=>g.dispose());
  }
 }else{
  group.add(soilPatch(rng,groundMaterial));
  // Bend in world units. Only the path, never the cross section, follows gate width.
  const rootTube=(points,radius)=>{
   const path=points.map(p=>V(p.x*passageScale,p.y,p.z));
   const g=wood(path,radius*Math.sqrt(passageScale),rng,true);
   const {position,color}=g.attributes;
   for(let k=0;k<position.count;k++){
    const light=.48+.45*THREE.MathUtils.smoothstep(position.getY(k),-.02,.17);
    color.setXYZ(k,color.getX(k)*light,color.getY(k)*light,color.getZ(k)*light);
   }
   g.scale(1/passageScale,1,1);
   return g;
  };
  for(let i=0;i<16;i++){
   const reverse=i%2?-1:1,x=-4.0+rng()*8,span=2.4+rng()*.9;
   const bend=1.25*Math.sin(i*2.4),depth=.075*Math.cos(i*3.8);
   const pts=[V(x,-.18,-reverse*(1.1+rng()*.7)),V(x+(rng()-.5)*1.55+ bend*.46,.045+rng()*.092+depth,-reverse*.55),V(x+(rng()-.5)*1.7+bend,.045+rng()*.082-depth,reverse*.40),V(x+(rng()-.5)*1.3+bend,-.08,reverse*(span-1.5))];
   for(const p of pts)p.x=THREE.MathUtils.clamp(p.x,-4,4);
   const radius=.13+rng()*.12,geo=rootTube(pts,radius),mesh=new THREE.Mesh(geo,bark);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);roots.push({mesh,total:geo.index.count,delay:rng()*.16});branchCount++;
   const curve=new THREE.CatmullRomCurve3(pts);
   for(let k=0;k<2;k++){const at=curve.getPoint(.42+k*.20),end=at.clone().add(V((rng()-.5)*1.4,-.05,reverse*(.4+rng()*.6))),g=rootTube([at,at.clone().lerp(end,.4).add(V(0,.06,0)),end],radius*.35),m=new THREE.Mesh(g,bark);group.add(m);roots.push({mesh:m,total:g.index.count,delay:.1+rng()*.25});branchCount++;}
  }
  // Root collars and fine roots sit in the soil instead of a rectangular mounting board.
  for(const side of [-1,1])for(let i=0;i<4;i++){
   const x=-3.8+rng()*7.6,pts=[V(x,-.24,side*1.65),V(x*.96,.018,side*1.12),V(x*.74,-.055,side*.56)];const m=new THREE.Mesh(rootTube(pts,.16+rng()*.10),bark);m.receiveShadow=true;group.add(m);branchCount++;
  }
 }
 // Batch all unique roots into one mesh; a progress attribute reveals their growth.
 const rootGrowth={value:.12};
 if(roots.length){
  const rootSet=new Map(roots.map(r=>[r.mesh,r])),pieces=[];
  for(const m of [...group.children])if(m.isMesh&&m.material===bark){
   const g=m.geometry,r=rootSet.get(m),{sides,segments}=g.userData,values=[];
   for(let i=0;i<g.attributes.position.count;i++)values.push(r?r.delay+(1-r.delay)*Math.floor(i/(sides+1))/segments:0);
   g.setAttribute('aRootGrowth',new THREE.Float32BufferAttribute(values,1));pieces.push(g);group.remove(m);
  }
  const combined=mergeGeometries(pieces,false);pieces.forEach(g=>g.dispose());
  bark.onBeforeCompile=shader=>{shader.uniforms.uRootGrowth=rootGrowth;shader.vertexShader='attribute float aRootGrowth; varying float vRootGrowth;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRootGrowth = aRootGrowth;');shader.fragmentShader='uniform float uRootGrowth; varying float vRootGrowth;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(vRootGrowth>uRootGrowth) discard;');};
  bark.customProgramCacheKey=()=> 'organic-root-growth-v1';const mesh=new THREE.Mesh(combined,bark);mesh.receiveShadow=true;group.add(mesh);
 }
 const leafMesh=leaves.length?new THREE.InstancedMesh(leafGeometry(),leafMaterial,leaves.length):null;
 if(leafMesh){leafMesh.frustumCulled=false;leafMesh.receiveShadow=true;group.add(leafMesh);}
 const colors=[0xa8b879,0x819b61,0xc29a60,0x8c8b7b],woodColors=[0xc5c3a6,0xb7b89c,0xa39a84,0x8d938d];
 let openness=0,fall=0,initial=true,lastSeason=-1;
 const tint=new THREE.Color(),woodTint=new THREE.Color(),pos=new THREE.Vector3();
 const stats=Object.freeze({kind,woodBranches:branchCount,leafCount:leaves.length,tapered:true,scannedBark:true,mergedPlantMeshes:plants.length,rootSegments:roots.length,rectangularBase:false,wholeGroupSquash:false});
 function update(season,open,dt,memoryStage=0){
  const target=open?1:0,drop=season>=2?1:0;
  const newShoots=lastSeason>=2&&season<2;
  const firstFrame=initial;
  if(newShoots)fall=0;
  if(initial){openness=target;fall=drop;leafMaterial.color.setHex(colors[season]);bark.color.setHex(woodColors[season]);stemsMaterial.color.copy(bark.color);initial=false;}
  openness=THREE.MathUtils.damp(openness,target,4,dt);fall=THREE.MathUtils.damp(fall,drop,2.7,dt);
  tint.setHex(colors[season]);leafMaterial.color.lerp(tint,1-Math.exp(-dt*2.4));woodTint.setHex(woodColors[season]);bark.color.lerp(woodTint,1-Math.exp(-dt*2));stemsMaterial.color.copy(bark.color);
  plants.forEach(p=>{p.group.rotation.x=p.lean*openness;p.group.rotation.z=p.twist*openness;p.group.updateMatrix();});
  if(leafMesh){leaves.forEach((l,i)=>{
   const growing=season<2,heldLeaf=season===2&&l.seed>.84;
   const shed=growing||heldLeaf?0:THREE.MathUtils.smoothstep(fall,l.seed*.4,.4+l.seed*.4);
   const leafSize=season===0?(l.seed<.65?.47:.09):season===1?1.16:season===2?.82:.06;
   if(firstFrame)l.scale=leafSize;
   if(newShoots)l.scale=.035;
   l.scale=THREE.MathUtils.damp(l.scale,leafSize,3.1,dt);
   pos.copy(l.position).applyMatrix4(l.plant.matrix);
   if(shed>0){pos.y=THREE.MathUtils.lerp(pos.y,.035,shed);pos.x+=Math.sin(l.angle)*shed*.36;pos.z+=Math.cos(l.angle)*shed*.42;}
   dummy.position.copy(pos);dummy.rotation.set(shed>.95?Math.PI/2:l.tilt+shed*1.4,l.angle+shed*.7,shed*.6);dummy.scale.setScalar(l.size*l.scale);dummy.updateMatrix();leafMesh.setMatrixAt(i,dummy.matrix);
  });leafMesh.instanceMatrix.needsUpdate=true;}
  const growth=kind==='memory-roots'&&!open?Math.min(1,.12+memoryStage*.22):.12+openness*.88;
  rootGrowth.value=growth;
  lastSeason=season;
  return {growth:Math.round(growth*1000)/1000,openness:Math.round(openness*1000)/1000,leafFall:Math.round(fall*1000)/1000,season:lastSeason};
 }
 return {group,update,stats};
}
