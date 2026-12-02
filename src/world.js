import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {models} from '../assets/model-data.js';
import {groundURL} from '../assets/ground-data.js';
import {NODES,CHAPTERS,TUTORIAL_STONES,riverX,isWater} from './core.js';

const palette=[0x83b46e,0x3f874b,0xd98b38,0xd3e2df];
const loader=new GLTFLoader();
const load=key=>new Promise((resolve,reject)=>loader.parse(JSON.stringify(models[key]),'',g=>resolve(g.scene),reject));
const rng=(()=>{let s=74183;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};})();
const dummy=new THREE.Object3D();
export async function createWorld(scene){
 const group=new THREE.Group();group.name='The Fifth Season — original forest layout';scene.add(group);
 scene.background=new THREE.Color(0xaeb8a7);scene.fog=new THREE.FogExp2(0xaeb8a7,.013);
 const hemi=new THREE.HemisphereLight(0xffedc4,0x344b3b,1.3);group.add(hemi);
 const sun=new THREE.DirectionalLight(0xffe1a8,2.0);sun.position.set(-35,65,25);group.add(sun);
 const groundHeight=(x,z)=>0; // Level traversal deliberately stays readable; hills are outside the route.
 const groundTexture=new THREE.TextureLoader().load(groundURL);groundTexture.colorSpace=THREE.SRGBColorSpace;groundTexture.wrapS=groundTexture.wrapT=THREE.RepeatWrapping;groundTexture.repeat.set(55,65);groundTexture.anisotropy=4;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(250,320),new THREE.MeshStandardMaterial({map:groundTexture,color:0x9a9988,roughness:1}));ground.material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.299,0.587,0.114))), diffuseColor.rgb, 0.62);');};ground.rotation.x=-Math.PI/2;ground.position.set(42,-.045,45);group.add(ground);
 const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.95});
 const moss=mat(0x607b43),bark=mat(0x514232),stone=mat(0x777d6a),pathMat=mat(0xa29b74);
 const add=(geo,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);group.add(o);return o;};
 const box=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(1,1,1,8);
 // A connected ribbon of worn earth leads between all seven clearings.
 const route=[{x:7.8,z:28},...CHAPTERS];
 const pathPositions=[];
 for(let r=1;r<route.length;r++){const a=route[r-1],b=route[r],length=Math.hypot(b.x-a.x,b.z-a.z);for(let j=0;j<length;j+=1.7){const t=j/length,x=THREE.MathUtils.lerp(a.x,b.x,t),z=THREE.MathUtils.lerp(a.z,b.z,t);if(isWater(x,z))continue;pathPositions.push({x,z});}}
 const pathGeo=new THREE.CircleGeometry(1.4,9);pathGeo.rotateX(-Math.PI/2);const pathBatch=new THREE.InstancedMesh(pathGeo,pathMat,pathPositions.length);pathPositions.forEach((p,i)=>{dummy.position.set(p.x,.007,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();pathBatch.setMatrixAt(i,dummy.matrix);});group.add(pathBatch);
 // One continuous curved stream; each vertex can turn from water into ice independently.
 const wp=[],wi=[],wc=[];const rows=216;
 for(let i=0;i<=rows;i++){const z=-65+i;for(let j=0;j<9;j++){wp.push(riverX(z)-6+j*1.5,-.018,z);wc.push(.18,.40,.41);} }
 for(let i=0;i<rows;i++)for(let j=0;j<8;j++){const a=i*9+j;wi.push(a,a+9,a+1,a+1,a+9,a+10);}
 const waterGeo=new THREE.BufferGeometry();waterGeo.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));waterGeo.setAttribute('color',new THREE.Float32BufferAttribute(wc,3));waterGeo.setIndex(wi);waterGeo.computeVertexNormals();
 const water=new THREE.Mesh(waterGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:.18,side:THREE.DoubleSide}));water.userData.targetId='water';group.add(water);const waterMeshes=[water];
 // GlTF source geometry is scanned CC0 Poly Haven; normalize pivots before instancing.
 const [treeSource,firSource,rockSource,lanternSource]=await Promise.all(['tree','fir','rock','lantern'].map(load));
 function normalize(source,height){source.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(source),sz=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());const scale=height/sz.y;const root=new THREE.Group();source.position.sub(new THREE.Vector3(center.x,b.min.y,center.z));root.add(source);root.scale.setScalar(scale);root.updateMatrixWorld(true);return root;}
 const tree=normalize(treeSource,15),fir=normalize(firSource,18),rocks=normalize(rockSource,1.4),lanternModel=normalize(lanternSource,.48);
 const lantern=new THREE.Group();lanternModel.position.y=-.24;lantern.add(lanternModel);
 function parts(root){const out=[];root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh){const geometry=o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);out.push({geometry,material:o.material});}});return out;}
 const treeParts=parts(tree),firParts=parts(fir),rockParts=parts(rocks);
 const seasonal=[];
 function instance(parts,positions,kind){for(const p of parts){const mesh=new THREE.InstancedMesh(p.geometry,p.material.clone(),positions.length);mesh.frustumCulled=false;mesh.material.roughness=1;positions.forEach((v,i)=>{dummy.position.set(v.x,v.y||0,v.z);dummy.rotation.set(0,v.angle||0,0);dummy.scale.setScalar(v.s||1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(0xffffff));});mesh.instanceMatrix.needsUpdate=true;group.add(mesh);if(kind)seasonal.push({mesh,positions,leaves:/leav|twig/i.test(p.material.name),evergreen:kind==='fir'});}}
 const nearRoute=(x,z)=>route.some(p=>Math.hypot(x-p.x,z-p.z)<12)||NODES.some(p=>Math.hypot(x-p.x,z-p.z)<5);
 const trees=[],firs=[],rockPositions=[];
 for(let i=0;i<310;i++){const x=-43+rng()*178,z=-72+rng()*240;if(isWater(x,z)||nearRoute(x,z))continue;const v={x,z,s:.65+rng()*.8,angle:rng()*Math.PI*2};(i%3?trees:firs).push(v);}
 instance(treeParts,trees,'tree');instance(firParts,firs,'fir');
 for(let i=0;i<55;i++){const z=-60+rng()*205;rockPositions.push({x:riverX(z)+(rng()<.5?-1:1)*(6.5+rng()*2),z,s:.25+rng()*.6,angle:rng()*6.28});}instance(rockParts,rockPositions);
 // Large framing trunks, sculpted roots and leafy crowns give the path depth at eye height.
 const trunks=[];for(const [x,z] of [[-3,19],[1,37],[36,21],[43,39],[52,-39],[75,-27],[82,5],[100,23],[49,63],[72,78],[72,116],[98,133],[31,91]]){const s=.8+rng()*.5;trunks.push({x,z,s,angle:rng()*6.28});for(let k=0;k<4;k++){const a=k*Math.PI/2+.3;const root=add(cylinder,bark,x+Math.cos(a)*1.2,.25,z+Math.sin(a)*1.2,.27,3,.27);root.rotation.z=Math.PI/2;root.rotation.y=-a;}}
 instance(treeParts,trunks,'tree');
 // Dense low-poly undergrowth is instanced separately from the source trees.
 const grassGeo=new THREE.BufferGeometry(),blades=[];for(let k=0;k<7;k++){const a=k*2.399,dx=Math.cos(a),dz=Math.sin(a),w=.075;blades.push(-dz*w,0,dx*w, dx*.19,.3,dz*.19, dz*w,0,-dx*w, dx*.19,.3,dz*.19,dx*.38,.45,dz*.38,dz*w,0,-dx*w);}grassGeo.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));grassGeo.computeVertexNormals();const grassPositions=[];for(let i=0;i<950;i++){const x=-30+rng()*150,z=-60+rng()*205;if(!isWater(x,z)&&!nearRoute(x,z))grassPositions.push({x,z,s:.55+rng(),angle:rng()*6.28});}instance([{geometry:grassGeo,material:new THREE.MeshStandardMaterial({color:0x67965a,roughness:1,side:THREE.DoubleSide})}],grassPositions,'ground');
 // Individual translucent-cutout leaf clusters, never opaque spherical crown silhouettes.
 const leafCanvas=document.createElement('canvas');leafCanvas.width=leafCanvas.height=512;const lc=leafCanvas.getContext('2d');
 for(let branch=0;branch<7;branch++){
  const angle=branch*2.399,ex=256+Math.cos(angle)*(115+rng()*95),ey=256+Math.sin(angle)*(100+rng()*100);
  lc.strokeStyle='#46543a';lc.lineWidth=2;lc.beginPath();lc.moveTo(256,290);lc.quadraticCurveTo((ex+256)/2,ey+35,ex,ey);lc.stroke();
  for(let j=0;j<48;j++){const t=.15+rng()*.85,x=256+(ex-256)*t+(rng()-.5)*72,y=290+(ey-290)*t+(rng()-.5)*63;
   lc.fillStyle=['#668055','#7a925f','#526f47','#91a370','#425e3d'][Math.floor(rng()*5)];lc.beginPath();lc.ellipse(x,y,4+rng()*5,2.3+rng()*2.7,angle+(rng()-.5),0,Math.PI*2);lc.fill();}
 }
 const leafTexture=new THREE.CanvasTexture(leafCanvas);leafTexture.colorSpace=THREE.SRGBColorSpace;
 const crownMat=new THREE.MeshStandardMaterial({map:leafTexture,color:0xc3cbb3,roughness:1,alphaTest:.4,side:THREE.DoubleSide});crownMat.name='storybook_leaves';
 const crowns=[];for(const p of [...trees,...trunks])if(p.s>.8)for(let k=0;k<6;k++)crowns.push({x:p.x+Math.cos(k*2.399)*(1.8+rng()*1.6),z:p.z+Math.sin(k*2.399)*(1.8+rng()*1.6),y:8.5+p.s*2.2+rng()*2.5,s:1.8+p.s*.7,angle:rng()*6.28});
 const crownParts=[];for(let k=0;k<3;k++){const geometry=new THREE.PlaneGeometry(2.5,2.1);geometry.rotateY(k*Math.PI/3);if(k===2)geometry.rotateX(Math.PI*.32);crownParts.push({geometry,material:crownMat});}instance(crownParts,crowns,'tree');
 const mossPatches=[];for(let i=0;i<120;i++){const x=-25+rng()*140,z=-55+rng()*190;if(!isWater(x,z))mossPatches.push({x,y:.004,z,s:1.4+rng()*2.5,angle:rng()*6.28});}const mossGeo=new THREE.CircleGeometry(1,10);mossGeo.rotateX(-Math.PI/2);instance([{geometry:mossGeo,material:mat(0x596e4c)}],mossPatches,'ground');
 // An old observatory, garden and root arch provide distinct destinations.
 const hut=CHAPTERS[2];add(box,bark,hut.x+9,1.8,hut.z+7,6,3.6,4);const roof=add(new THREE.ConeGeometry(4.7,2.3,4),mat(0x43594b),hut.x+9,4.7,hut.z+7);roof.rotation.y=Math.PI/4;add(box,mat(0x292c25),hut.x+9,1.35,hut.z+4.95,1.3,2.7,.08);
 const garden=CHAPTERS[5];for(const dx of [-3,0]){add(box,bark,garden.x+dx,1,garden.z+4,1.6,.15,1.5);add(box,bark,garden.x+dx,1.75,garden.z+4.7,1.6,1.4,.13);for(const ox of [-.6,.6])for(const oz of [-.5,.5])add(box,bark,garden.x+dx+ox,.5,garden.z+4+oz,.12,1,.12);}
 for(const p of [CHAPTERS[3],CHAPTERS[6]]){for(const dx of [-3,3])add(box,stone,p.x+dx,2.2,p.z+6,1.2,4.4,1.5);add(box,stone,p.x,4.7,p.z+6,7.4,1.1,1.5);}
 const oldest=tree.clone(true);oldest.scale.multiplyScalar(2.1);oldest.position.set(CHAPTERS[6].x+7,0,CHAPTERS[6].z+9);group.add(oldest);
 const tutorialStones=TUTORIAL_STONES.map((p,i)=>{const m=new THREE.MeshStandardMaterial({color:0x65714a,roughness:1,emissive:0x000000});const o=add(new THREE.DodecahedronGeometry(.45,0),m,p.x,.36,p.z,1,.8,1);o.rotation.y=i*1.8;return o;});
 const puzzleMeshes=new Map(),puzzleData=[];
 function symbol(season){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#192c20';ctx.beginPath();ctx.arc(64,64,58,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e8cf87';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#fff0c5';ctx.font='bold 65px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(['✿','☀','❧','❄'][season]||'↻',64,67);const t=new THREE.CanvasTexture(c);return new THREE.SpriteMaterial({map:t,depthTest:true});}
 for(const n of NODES){const root=new THREE.Group();root.position.set(n.x,0,n.z);root.userData.targetId=n.id;const plant=tree.clone(true);plant.scale.multiplyScalar(n.memory?.42:.26);plant.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.userData.targetId=n.id;}});root.add(plant);const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(.75,.9,.45,9),stone);pedestal.position.y=.225;root.add(pedestal);const badge=new THREE.Sprite(symbol(n.requiredSeason));badge.position.set(0,2.7,0);badge.scale.set(1.05,1.05,1);root.add(badge);group.add(root);puzzleMeshes.set(n.id,root);puzzleData.push({node:n,root,plant});}
 const guide=new THREE.Group();const orb=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),new THREE.MeshBasicMaterial({color:0xffd47e}));orb.position.y=4;guide.add(orb);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,3.5,5),new THREE.MeshBasicMaterial({color:0xffcd78,transparent:true,opacity:.65}));stem.position.y=2;guide.add(stem);group.add(guide);guide.visible=false;
 const particlesGeo=new THREE.BufferGeometry(),particlePos=[];for(let i=0;i<110;i++)particlePos.push(-20+rng()*135,1+rng()*13,-45+rng()*190);particlesGeo.setAttribute('position',new THREE.Float32BufferAttribute(particlePos,3));const particles=new THREE.Points(particlesGeo,new THREE.PointsMaterial({color:0xffefbe,size:.06,transparent:true,opacity:.65}));group.add(particles);
 function applySeason(point,season,radius=8){if(!point)return;const z=point.z??point.y;for(const batch of seasonal){let dirty=false;batch.positions.forEach((p,i)=>{if(Math.hypot(p.x-point.x,p.z-z)<radius){const color=new THREE.Color(batch.leaves||batch.mesh.material.name===''?palette[season]:season===3?0xb6bcb0:0xffffff);if(batch.evergreen&&season!==3)color.set(0x7a9d6d);batch.mesh.setColorAt(i,color);if(batch.leaves&&!batch.evergreen){const coverage=season===3?.05:season===2?.7:1;dummy.position.set(p.x,p.y||0,p.z);dummy.rotation.set(0,p.angle||0,0);dummy.scale.setScalar((p.s||1)*coverage);dummy.updateMatrix();batch.mesh.setMatrixAt(i,dummy.matrix);batch.mesh.instanceMatrix.needsUpdate=true;}dirty=true;}});if(dirty&&batch.mesh.instanceColor)batch.mesh.instanceColor.needsUpdate=true;}}

 let elapsed=0,lastWater=-1;
 function update(dt,core){elapsed+=dt;const state=core?.state||core||{};tutorialStones.forEach((o,i)=>{const active=state.chapter===0&&state.tutorialStep===i;o.material.color.setHex(active?0xe6be60:0x65714a);o.material.emissive.setHex(active?0x8f571a:0x000000);o.material.emissiveIntensity=active?.65:0;});for(const p of puzzleData){const season=state.nodeSeasons?.[p.node.id]??0;p.plant.traverse(o=>{if(o.isMesh&&/leav|twig/i.test(o.material.name)){o.material.color.setHex(palette[season]);o.visible=season!==3||p.node.memory;}});p.root.userData.solved=state.solved?.includes(p.node.id)||false;}
  if(elapsed-lastWater>.25){lastWater=elapsed;const colors=waterGeo.attributes.color;for(let i=0;i<wp.length/3;i++){const frozen=core?.isFrozenAt?.(wp[i*3],wp[i*3+2]);const c=new THREE.Color(frozen?0xb8e7e8:0x356c6c);if(!frozen)c.multiplyScalar(.94+Math.sin(elapsed*1.3+wp[i*3+2]*2)*.06);colors.setXYZ(i,c.r,c.g,c.b);}colors.needsUpdate=true;}
  orb.position.y=4+Math.sin(elapsed*1.6)*.13;particles.rotation.y=Math.sin(elapsed*.035)*.025;
 }
 function setGuide(target,visible=true){guide.visible=!!target&&visible;if(target)guide.position.set(target.x,0,target.z??target.y);}
 function dispose(){scene.remove(group);group.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});groundTexture.dispose();}
 return {waterMeshes,puzzleMeshes,update,setGuide,lantern,groundHeight,applySeason,dispose};
}
