import {millInstruments} from './mill-instruments.js';
import {surfaceDetail} from './surface-detail.js';
import {pocketGroves,forestMargins,districtTree} from './forest-margins.js';
import {makeTerraces} from './terrace-view.js';
import {valleyLight} from './valley-light.js';
import {renewal} from './renewal.js';
import {livingVerge} from './living-verge.js';
import {fifthSeason} from './fifth-season.js';
import {courts} from './courts.js';
import {speciesModel,barkDetail} from './species.js';
import {shapeOf,reshape,branchTip,leafFall} from './autumn.js';
import {rollingGround,meadow} from './meadow.js';
import {shafts,fissures} from './filtered-light.js';
import {createLanternBloom} from './lantern-bloom.js';
import {DRINKING_HOLLOW_SITE,FLOODED_THRESHOLD_DEPTH,createRuinWaterFootprints} from './water-footprints.js';
import {overlapsChapterTrail} from './trail-foliage.js';
import {foliageEntersRiver} from './shore-foliage.js';
import {broadleafForks} from './broadleaf-forks.js';
import {groveDetail} from './grove-detail.js';
import {firShootMaterial,growFir} from './fir-shoots.js';
import {makeRootFlare} from './root-flare.js';
import {makeForestRootContacts} from './forest-root-contacts.js';
import {roundTrunkCollar} from './trunk-collar.js';
import {sealRockSet} from './closed-rock.js';
import {createWoodgrain} from './woodgrain.js';
import {makeDrinkingStone} from './drinking-stone.js';
import {createKeeperStation} from './keeper-stations.js';
import {createSillStones} from './sill-stones.js';
import {createSnowdrift,loadSnowMaps} from './snowdrift.js';
import {createMemoryKeepsake} from './memory-keepsake.js';
import {createSeasonSurfaceField} from './season-surface.js';
import {createSorrelVerge} from './seasonal-plants.js';
import {createWoodlandSky} from './woodland-sky.js';
import {blendForestSoil} from './forest-soil.js';
import * as THREE from 'three';
import {canopyLeafURL} from '../assets/art-materials.js';
import {yearwheel} from './yearwheel.js';
import {YEARWHEEL} from './core.js';
import {occupiesSanctuary,nearFirstWalk} from './placement.js';
import {createOrganicPassage} from './organic-passages.js';
import {createKeeperRepair,fitKeeperRepair} from './keeper-marks.js';
import {createStreamSurface} from './stream-surface.js';
import {createRiverCrossingScenery} from './river-crossing.js';
import {createChapterLandmarks} from './chapter-landmarks.js';
import {createRuins} from './ruins.js';
import {createBellGarden} from './bell-garden.js';
import {createCrypt,patchCryptOpening} from './crypt.js';
import {makeWoodlandVerge} from './woodland-verge.js';
import {createForestDressing} from './forest-dressing.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {models} from '../assets/model-data.js';
import {groundURL} from '../assets/ground-data.js';
import {detailData} from '../assets/detail-data.js';
import {ruinWallAt,isCryptStairs,NODES,OBSTACLES,CHAPTERS,CENTERS,CRYPT,FINAL_TREE,BELL_GARDEN,getPlayerElevation,RUIN_ROOMS,RUIN_WALLS,ruinLocalPoint,ruinEntryPoint,TUTORIAL_STONES,LIGHT_RADIUS,riverX,isWater} from './core.js';

const palette=[0x83b46e,0x3f874b,0xd98b38,0xd3e2df];
const loader=new GLTFLoader();
const load=key=>new Promise((resolve,reject)=>loader.parse(JSON.stringify(models[key]),'',g=>resolve(g.scene),reject));
const rng=(()=>{let s=74183;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};})();
const dummy=new THREE.Object3D();
export async function createWorld(scene,stage=async()=>{}){
 const group=new THREE.Group();group.name='The Fifth Season — original forest layout';scene.add(group);
 scene.background=new THREE.Color(0xc1d8d3);scene.fog=new THREE.FogExp2(0xb5c6c6,.0155);group.add(createWoodlandSky());
 const hemi=new THREE.HemisphereLight(0xcde4ff,0x827250,1.03);group.add(hemi);
 const sun=new THREE.DirectionalLight(0xffe2bc,3.25);sun.position.set(-25,42,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:120});sun.shadow.bias=-.00024;sun.shadow.normalBias=.032;sun.target.position.set(22,0,32);group.add(sun.target);group.add(sun);
 const groundHeight=(x,z,state={})=>getPlayerElevation(state,{x,z})+(state.inCrypt?0:relief(x,z));
 const groundTexture=new THREE.TextureLoader().load(groundURL);groundTexture.colorSpace=THREE.SRGBColorSpace;groundTexture.wrapS=groundTexture.wrapT=THREE.RepeatWrapping;groundTexture.repeat.set(55,65);groundTexture.anisotropy=4;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(250,320),new THREE.MeshStandardMaterial({map:groundTexture,color:0xa5ab94,roughness:1}));ground.material.onBeforeCompile=blendForestSoil;ground.receiveShadow=true;ground.rotation.x=-Math.PI/2;ground.position.set(42,-.045,45);group.add(ground);
 const detailLoader=new THREE.TextureLoader();const groundNormal=detailLoader.load(detailData.normal),groundRoughness=detailLoader.load(detailData.roughness);for(const t of [groundNormal,groundRoughness]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.copy(groundTexture.repeat);t.anisotropy=4;t.colorSpace=THREE.NoColorSpace;}ground.material.normalMap=groundNormal;ground.material.normalScale.set(.42,.42);ground.material.roughnessMap=groundRoughness;ground.material.roughness=.94;ground.material.needsUpdate=true;
 const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.95});
 const moss=mat(0x607b43),bark=mat(0x514232),stone=mat(0x777d6a),pathMat=mat(0xa29b74);
 const add=(geo,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);group.add(o);return o;};
 const box=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(1,1,1,8);
 // A connected ribbon of worn earth leads between all seven clearings.
 const route=[{x:7.8,z:28},CHAPTERS[0],...RUIN_ROOMS.flatMap(r=>[ruinEntryPoint(r.chapter),ruinLocalPoint(r,-2.6,r.frontZ),CENTERS[r.chapter]]),CHAPTERS[6]];
 const pathCurve=new THREE.CatmullRomCurve3(route.map(p=>new THREE.Vector3(p.x,.009,p.z)),false,'centripetal');const pathP=[],pathI=[],pathUV=[],pathColor=[];
 const lanes=[-1,-.72,0,.72,1],opacity=[0,.65,.93,.65,0],pathBank=[];
 for(let i=0;i<=430;i++){
  const p=pathCurve.getPoint(i/430),d=pathCurve.getTangent(i/430),w=1.25+.12*Math.sin(i*.27);
  lanes.forEach((lane,j)=>{const x=p.x-d.z*w*lane,z=p.z+d.x*w*lane;pathP.push(x,p.y,z);pathUV.push((x-42)/250+.5,-(z-45)/320+.5);pathColor.push(1,1,1,opacity[j]);pathBank.push(isWater(x,z)?0:Math.sign(x-riverX(z)));});
  // A strip extending past the far shore can intercept a lantern aimed at the last patch of water.
  if(i)for(let j=0;j<4;j++){
   const a=(i-1)*5+j,bank=pathBank[a];
   if(bank&&pathBank[a+1]===bank&&pathBank[a+5]===bank&&pathBank[a+6]===bank)pathI.push(a,a+5,a+1,a+1,a+5,a+6);
  }
 }
 const pathGeo=new THREE.BufferGeometry();pathGeo.setAttribute('position',new THREE.Float32BufferAttribute(pathP,3));pathGeo.setAttribute('uv',new THREE.Float32BufferAttribute(pathUV,2));pathGeo.setAttribute('color',new THREE.Float32BufferAttribute(pathColor,4));pathGeo.setIndex(pathI);pathGeo.computeVertexNormals();
 pathMat.color.setHex(0xc9ba9a);pathMat.map=groundTexture;pathMat.normalMap=groundNormal;pathMat.normalScale.set(.30,.30);pathMat.roughnessMap=groundRoughness;pathMat.vertexColors=true;pathMat.transparent=true;pathMat.depthWrite=false;pathMat.alphaTest=.01;pathMat.side=THREE.DoubleSide;const trail=new THREE.Mesh(pathGeo,pathMat);trail.receiveShadow=true;group.add(trail);
 const stream = createStreamSurface();
 group.add(stream.mesh,stream.gravel);
 const waterMeshes = [stream.mesh];

 // GlTF source geometry is scanned CC0 Poly Haven; normalize pivots before instancing.
 const [treeSource,firSource,rockSource,lanternSource]=await Promise.all(['tree','fir','rock','lantern'].map(load));
 // Decimating photographic alpha cards produced needle-sized dark fragments. Keep scanned trunks,
 // but replace the leaf-card slots with broad, curved, vertex-painted leaves in the SAME crown envelope.
 function paintedLeaves(source,buds,minimum=.018){
  source.computeBoundingBox();
  const size=source.boundingBox.getSize(new THREE.Vector3());
  const blade=Math.max(minimum,size.y*.016);
  const positions=[],colors=[],indices=[],anchors=[];
  let seed=173;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(const {root:center,angle} of buds){
   const length=blade*(.82+.84*random()),width=length*(.26+.13*random());
   const pitch=(random()-.46)*1.8,roll=(random()-.5)*1.6,shade=.75+random()*.30;
   const base=positions.length/3;
   for(let row=0;row<5;row++){
    const t=row/4,bulge=Math.pow(Math.sin(Math.PI*t),.80);
    for(const side of [-1,0,1]){
     const x=t*length*2;
     const z=bulge*width*(side*(side<0?.91:1.05)+.13*t);
     const y=length*(pitch*t+.22*bulge-.23*t*t)+roll*z+width*bulge*(1-Math.abs(side))*.36;
     anchors.push(center.x,center.y,center.z);
     positions.push(center.x+x*Math.cos(angle)-z*Math.sin(angle),center.y+y,center.z+x*Math.sin(angle)+z*Math.cos(angle));
     const tone=shade*(side===0?1.14:side===1?.92:.82)*(.89+.15*t);
     colors.push(tone*(.88+.09*t),tone,tone*.79);
    }
   }
   for(let r=0;r<4;r++)for(let k=0;k<2;k++){
    const n=base+r*3+k;
    if(r!==0)indices.push(n,n+1,n+3);
    if(r!==3)indices.push(n+1,n+4,n+3);
   }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('leafAnchor',new THREE.Float32BufferAttribute(anchors,3));
  geometry.userData.crownGrid='blade';
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
 }
 const distantBroadleaf=new WeakMap();
 const firNeedles=firShootMaterial('fir_sapling_twigs');
 const woodgrain=createWoodgrain();
 // The scanned trunk's atlas only fits its original UV islands. Generated
 // branches, roots and the sanctuary trunk need a seamless repeating bark.
 const limbBark=new THREE.MeshStandardMaterial({name:'Continuous bark',...woodgrain,color:0xead3b9,roughness:.97});
 limbBark.userData.seasonSurface='bark';
 const firBark=new THREE.MeshStandardMaterial({name:'fir_sapling_branches',...woodgrain,color:0xe2d9c9,vertexColors:true,roughness:.96});
 const distantFirGeometry=new Map();
 let firVariant=0;
 firSource.traverse(node=>{
  const twigs=node.children.find(child=>child.isMesh&&/twig/i.test(child.material.name));
  const branches=node.children.find(child=>child.isMesh&&/branches/i.test(child.material.name));
  if(!twigs||!branches)return;
  const seed=8287+firVariant++*467;
  const distant=growFir(twigs.geometry,seed,true);
  const crown=growFir(twigs.geometry,seed);
  distantFirGeometry.set(crown.wood,distant.wood);
  distantFirGeometry.set(crown.needles,distant.needles);
  branches.geometry=crown.wood;branches.material=firBark;
  twigs.geometry=crown.needles;twigs.material=firNeedles;
 });
 let broadTrunk,broadLeaves,oldTwigs;
 treeSource.traverse(mesh=>{
  if(mesh.isMesh&&/branches/i.test(mesh.material.name))oldTwigs=mesh;
  if(mesh.isMesh&&/trunk/i.test(mesh.material.name))broadTrunk=mesh;
  if(mesh.isMesh&&/leav/i.test(mesh.material.name))broadLeaves=mesh;
 });
 if(broadTrunk&&broadLeaves){
  let treeSeed=173;
  const sample=()=>{treeSeed=(Math.imul(treeSeed,1664525)+1013904223)>>>0;return treeSeed/4294967296;};
  const sourceLeaves=broadLeaves.geometry;
  oldTwigs?.removeFromParent();
  const {geometry,buds}=broadleafForks(sourceLeaves,broadTrunk.geometry,sample);
  const distant=broadleafForks(sourceLeaves,broadTrunk.geometry,sample,true);
  const twigs=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({name:'deciduous boughs',...woodgrain,color:0xe0d5bf,roughness:.94,side:THREE.DoubleSide}));
  distantBroadleaf.set(twigs,distant.geometry);
  distantBroadleaf.set(broadLeaves,paintedLeaves(sourceLeaves,distant.buds,.024));
  broadLeaves.parent.add(twigs);
  broadLeaves.geometry=paintedLeaves(broadLeaves.geometry,buds);
  broadLeaves.material=new THREE.MeshStandardMaterial({name:'tree_small_02_leaves',color:0x91ac79,vertexColors:true,roughness:1,side:THREE.DoubleSide,emissive:0x47603c,emissiveIntensity:.15});
  broadLeaves.material.userData.paintedLeafGeometry=true;
  broadTrunk.geometry=roundTrunkCollar(broadTrunk.geometry);
 }
 function normalize(source,height){source.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(source),sz=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());const scale=height/sz.y;const root=new THREE.Group();source.position.sub(new THREE.Vector3(center.x,b.min.y,center.z));root.add(source);root.scale.setScalar(scale);root.updateMatrixWorld(true);return root;}
 const tree=normalize(treeSource,15),fir=normalize(firSource,18),rocks=normalize(rockSource,1.4),lanternModel=normalize(lanternSource,.48);
 const lantern=new THREE.Group();lanternModel.position.y=-.24;lantern.add(lanternModel);
 function parts(root,distant=false){const out=[];root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh){const geometry=((distant&&distantBroadleaf.get(o))||o.geometry).clone();geometry.applyMatrix4(o.matrixWorld);geometry.getAttribute("leafAnchor")?.applyMatrix4(o.matrixWorld);out.push({geometry,material:o.material});}});return out;}
 await stage('Preparing the tree canopies…');
 const treeParts=parts(tree),firParts=parts(fir),rockParts=parts(rocks);
 const distantFirParts=[];
 fir.traverse(o=>{
  const geometry=distantFirGeometry.get(o.geometry);
  if(geometry){
   geometry.applyMatrix4(o.matrixWorld);
   geometry.getAttribute('leafAnchor')?.applyMatrix4(o.matrixWorld);
   distantFirParts.push({geometry,material:o.material});
  }
 });
 for(const p of [...treeParts,...firParts,...rockParts])if(p.material.normalMap){p.material.normalMap.flipY=false;p.material.normalScale.set(.48,.48);}const trunkDetail=limbBark.normalMap,rockDetail=rockParts[0]?.material.normalMap;if(trunkDetail){bark.normalMap=trunkDetail;bark.normalScale.set(.4,.4);bark.needsUpdate=true;}if(rockDetail){stone.normalMap=rockDetail;stone.normalScale.set(.35,.35);stone.roughness=.9;stone.needsUpdate=true;}
 const {register:registerWaterMesh,overlaps:overlapsRuinWater}=createRuinWaterFootprints();
 await stage('Uncovering the stone courts…');
 const ruins=createRuins({registerWaterMesh,rooms:RUIN_ROOMS,walls:RUIN_WALLS,stoneMaterial:rockParts[0].material,groundMaterial:ground.material,barkMaterial:limbBark,rng});group.add(ruins.group);for(const o of ruins.occluders||[])o.userData.targetId='ruin-stone';
 // The crypt and bell use unpainted geometry with the same stone maps.
 const cryptStone=ruins.group.getObjectByName('Stone masonry').material.clone();
 const instruments=millInstruments(group,RUIN_ROOMS[1]);
 const millFlow=makeTerraces(group,RUIN_ROOMS,ruins.group.getObjectByName('Stone masonry').material);
 cryptStone.vertexColors=false;
 const valley=valleyLight(sun,hemi,scene,RUIN_ROOMS,FINAL_TREE);
 const courtDay=courts(group,RUIN_ROOMS,ruins.group.getObjectByName('Stone masonry').material,valley.day,valley.sky,valley.air);
 function climate(dt,state){courtDay(dt,state);valley.render(state);}
 await stage('Filling the waterways…');
 const chapterLandmarks=createChapterLandmarks({rooms:RUIN_ROOMS,nodes:NODES,stoneMaterial:ruins.group.getObjectByName('Stone masonry').material,barkMaterial:limbBark,finalTree:FINAL_TREE});group.add(chapterLandmarks.group);for(const object of chapterLandmarks.occluders)object.userData.targetId='ruin-stone';
 const crossingScenery=createRiverCrossingScenery({riverX,woodMaterial:limbBark,stoneMaterial:ruins.group.getObjectByName('Stone masonry').material});group.add(crossingScenery.group);
 const bellGarden=createBellGarden({location:BELL_GARDEN,stoneMaterial:cryptStone,barkMaterial:limbBark});group.add(bellGarden.group);for(const o of bellGarden.occluders)o.userData.targetId='bell-garden-stone';
 await stage('Lighting the underground chamber…');
 const crypt=createCrypt({barkMaterial:limbBark,registerWaterMesh,room:CRYPT.room,stoneMaterial:cryptStone});group.add(crypt.group);for(const o of crypt.occluders)o.userData.targetId='crypt-stone';
 patchCryptOpening(ground.material,CRYPT.room,crypt.openingUniform);patchCryptOpening(pathMat,CRYPT.room,crypt.openingUniform);
 const paving=ruins.group.getObjectByName('Courtyard paving');if(paving){patchCryptOpening(paving.material,CRYPT.room,crypt.openingUniform);paving.castShadow=true;const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});patchCryptOpening(depth,CRYPT.room,crypt.openingUniform);paving.customDepthMaterial=depth;}

 const seasonal=[],crownsByDistance=groveDetail();
 ruins.group.traverse(mesh=>{
  if(!mesh.isInstancedMesh||!mesh.geometry.userData.distantIndices)return;
  const sites=[],m=mesh.instanceMatrix.array;
  for(let i=0;i<mesh.count;i++)sites.push({x:m[i*16+12],z:m[i*16+14],s:1.2});
  crownsByDistance.register(mesh,sites);
 });
 function anchorSeasonalLeaves(mesh){
  if(!mesh.geometry.hasAttribute("leafAnchor"))return;
  const coverage={value:1};
  if(mesh.isInstancedMesh){
   // Only the per-tree coverage varies between sectors. Share immutable
   // vertices, normals and indices instead of cloning them for every cell.
   const source=mesh.geometry,geometry=new THREE.BufferGeometry();
   for(const [key,value] of Object.entries(source.attributes))geometry.setAttribute(key,value);
   geometry.setIndex(source.index);
   geometry.userData={...source.userData};
   mesh.geometry=geometry;
   const data=new THREE.InstancedBufferAttribute(new Float32Array(mesh.count).fill(1),1);
   mesh.geometry.setAttribute("leafFullness",data);
  }
  mesh.material.onBeforeCompile=shader=>{
   shader.uniforms.uLeafFullness=coverage;
   const declaration=mesh.isInstancedMesh?"attribute float leafFullness;":"uniform float uLeafFullness;";
   const amount=mesh.isInstancedMesh?"leafFullness":"uLeafFullness";
   shader.vertexShader="attribute vec3 leafAnchor;\n"+declaration+"\n"+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>","vec3 transformed=mix(leafAnchor,position,"+amount+");");
  };
  mesh.material.customProgramCacheKey=()=>mesh.isInstancedMesh?"leaf-anchor-instance":"leaf-anchor-single";
  return coverage;
 }
 const rejectedShorePlants=new Set();
 const clearance=(x,z,rx,rz,low,high)=>overlapsChapterTrail(x,z,rx,rz,low,high)||overlapsRuinWater(x,z,rx,rz,low,high);
 const treeClearance=(...bounds)=>clearance(...bounds)||occupiesSanctuary(...bounds);
 const blocksWaterOrTrail=(model,p)=>foliageEntersRiver(model,p,treeClearance);
 const planted=[];
 const crowded=p=>planted.some(q=>Math.abs(q.x-p.x)<3&&Math.abs(q.z-p.z)<3&&Math.hypot(q.x-p.x,q.z-p.z)<.88*(q.s+p.s));
 // A multi-trunk fir can extend several metres past its origin. Try turning
 // it away from the court before omitting the whole stand.
 function spacedFirs(model,items){
  return items.filter(p=>{
   if(!crowded(p)){
    const a=p.angle;
    for(const turn of [0,Math.PI/2,Math.PI,-Math.PI/2]){
     p.angle=a+turn;
     if(!blocksWaterOrTrail(model,p)){planted.push(p);return true;}
    }
    p.angle=a;
   }
   rejectedShorePlants.add(p);return false;
  });
 }
 function dryPlants(model,positions){return positions.filter(p=>{
  if(blocksWaterOrTrail(model,p)){rejectedShorePlants.add(p);return false;}
  return true;
 });}
 function instance(parts,positions,kind){
  // Separate expensive batches into small groves so that a tree behind
  // the camera does not force the entire forest through the vertex shader.
  for(const p of parts){
   const cost=(p.geometry.index||p.geometry.attributes.position).count/3;
   if(positions.length<8||cost*positions.length<45000){
    groveInstance(p,positions,kind);continue;
   }
   // Small batches of leaf fans used more CPU to submit than they
   // saved in vertex work. Keep fine cells for the high-poly path trees.
   const cells=new Map(),size=cost>4000?19:cost>700?29:40;
   for(const site of positions){
    const id=Math.floor(site.x/size)+','+Math.floor(site.z/size);
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(site);
   }
   for(const batch of cells.values())groveInstance(p,batch,kind);
  }
 }
 function groveInstance(p,positions,kind){const mesh=new THREE.InstancedMesh(p.geometry,p.material.clone(),positions.length);anchorSeasonalLeaves(mesh);if(mesh.material.name.endsWith("_wood"))barkDetail(mesh.material);if(kind)mesh.userData.targetId='flora';mesh.material.roughness=1;mesh.receiveShadow=true;const leafy=/leav|twig/i.test(p.material.name);mesh.castShadow=kind==='tree';if(leafy){mesh.material.emissive=new THREE.Color(0x485940);mesh.material.emissiveIntensity=.15;}positions.forEach((v,i)=>{dummy.position.set(v.x,v.y||0,v.z);dummy.rotation.set(0,v.angle||0,0);dummy.scale.set((v.s||1)*(v.sx||1),(v.s||1)*(v.sy||1),(v.s||1)*(v.sz||1));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(0xffffff));});mesh.instanceMatrix.needsUpdate=true;
 // Root transforms are fixed. Include wind and leaf expansion beyond the rest pose.
 crownsByDistance.register(mesh,positions);
 mesh.computeBoundingSphere();
 mesh.boundingSphere.radius+=2.5;
 mesh.updateMatrix();mesh.matrixAutoUpdate=false;
 group.add(mesh);if(kind)seasonal.push({mesh,positions,leaves:/leav|twig/i.test(p.material.name),evergreen:kind.includes('fir')});}
 const variations=new WeakMap();
 function plantTrees(model,sites,kind){
  if(!variations.has(model))variations.set(model,[model,...[1,2,3,4].map(form=>reshape(model,form))]);
  const shapes=variations.get(model),groups=shapes.map(()=>[]);
  for(const site of sites){
   if(!site.framing&&crowded(site)){rejectedShorePlants.add(site);continue;}
   let form=shapeOf(site);
   // Keep the original footprint if a wider branch would obstruct the trail.
   if(blocksWaterOrTrail(shapes[form],site))form=0;
   if(!form&&blocksWaterOrTrail(model,site)){rejectedShorePlants.add(site);continue;}
   site.form=form;groups[form].push(site);planted.push(site);
  }
  groups.forEach((batch,i)=>{if(batch.length)instance(shapes[i],batch,kind);});
 }
 const shortcutRibbon=ruins.shortcutRoute||[];const inShortcut=(x,z,r=3.5)=>shortcutRibbon.some(p=>Math.hypot(x-p.x,z-p.z)<r);
 const walkRibbon=pathCurve.getPoints(120);
 const openings=[];
 for(let i=2;i<walkRibbon.length;i+=6){
  const spot=walkRibbon[i],x=spot.x+Math.sin(i*3)*3,z=spot.z+Math.cos(i)*3;
  for(const [shift,width,power] of [[0,1.56,.073],[.79,.36,.053],[-.53,.22,.037]]){
   openings.push([x-11.19+shift,10,z-5.71,x+shift,.01,z,width,power]);
  }
 }
 const daylight=shafts(group,openings);
 fissures(ruins.group.getObjectByName('Stone masonry').material);
 await stage('Following the woodland trail…');
 const nearRoute=(x,z)=>Math.hypot(x-BELL_GARDEN.x,z-BELL_GARDEN.z)<3.5||RUIN_ROOMS.some(r=>{const dx=x-r.x,dz=z-r.z;return Math.abs(dx*r.dz-dz*r.dx)<8&&Math.abs(dx*r.dx+dz*r.dz)<8;})||walkRibbon.some(p=>Math.hypot(x-p.x,z-p.z)<3.5)||route.some(p=>Math.hypot(x-p.x,z-p.z)<6)||NODES.some(p=>Math.hypot(x-p.x,z-p.z)<4);
 const bankDistance=(x,z)=>Math.abs(x-riverX(z));
 const relief=rollingGround(ground,(x,z)=>x>-23&&x<105&&z>-15&&z<124&&
   (nearRoute(x,z)||inShortcut(x,z,4)||clearance(x,z,.95,.95,0,1.2)),bankDistance);
 const refreshMeadow=meadow(group,pathCurve,relief,(x,z,r)=>bankDistance(x,z)>6.06+r&&
   !overlapsRuinWater(x,z,r,r,-.05,.45)&&!RUIN_ROOMS.some(room=>{
    const dx=x-room.x,dz=z-room.z;
    return Math.abs(dx*room.dz-dz*room.dx)<room.halfWidth+r&&dx*room.dx+dz*room.dz>room.frontZ-r&&dx*room.dx+dz*room.dz<room.backZ+r;
   })&&(r<.5||(!nearRoute(x,z)&&!inShortcut(x,z,3)&&!overlapsChapterTrail(x,z,r,r,0,1))));
 const clearShortcut=(items,radius)=>{for(let i=items.length-1;i>=0;i--)if(inShortcut(items[i].x,items[i].z,radius))items.splice(i,1);};
 const trees=[],firs=[],rockPositions=[];
 for(let i=0;i<310;i++){const x=-43+rng()*178,z=-72+rng()*240;if(isWater(x,z)||nearRoute(x,z))continue;const v={x,z,s:.65+rng()*.8,angle:rng()*Math.PI*2};(i%3?trees:firs).push(v);}
 // Some scanned fir branches overhang far from their asset origin. Check the
 // visible mesh against the approach and keep all trees outside these narrow rays.
 const bellRays=[];
 for(const side of [-1,1])for(const offset of [-1,-.45,0,.45,1]){
  const point=ruinLocalPoint(CRYPT.room,BELL_GARDEN.localX+offset,BELL_GARDEN.localZ+side*6);
  const eye=new THREE.Vector3(point.x,1.65,point.z);
  for(const h of [1.45,2.15,3.25]){
   const tip=new THREE.Vector3(BELL_GARDEN.x,h,BELL_GARDEN.z);
   bellRays.push(new THREE.Raycaster(eye,tip.clone().sub(eye).normalize(),0,eye.distanceTo(tip)));
  }
 }
 const firProbes=firParts.map(part=>new THREE.Mesh(part.geometry,part.material));
 function clearBellOverhang(list){
  for(let i=list.length-1;i>=0;i--){
   const v=list[i];
   if(Math.hypot(v.x-BELL_GARDEN.x,v.z-BELL_GARDEN.z)>55)continue;
   const blocksBell=firProbes.some(mesh=>{
    mesh.position.set(v.x,v.y||0,v.z);mesh.rotation.y=v.angle||0;mesh.scale.setScalar(v.s||1);
    mesh.updateMatrixWorld(true);
    return bellRays.some(ray=>ray.intersectObject(mesh,false).length>0);
   });
   if(blocksBell)list.splice(i,1);
  }
 }
 clearBellOverhang(firs);
 clearShortcut(trees,5.5);clearShortcut(firs,5.5);plantTrees(treeParts,trees,'tree');const pathFirs=[],outerFirs=[];
 for(const v of firs){
  const close=walkRibbon.some(p=>Math.hypot(p.x-v.x,p.z-v.z)<24)||NODES.some(p=>Math.hypot(p.x-v.x,p.z-v.z)<24);
  (close?pathFirs:outerFirs).push(v);
 }
 instance(firParts,spacedFirs(firParts,pathFirs),'fir');instance(distantFirParts,spacedFirs(distantFirParts,outerFirs),'fir');
 // Four dense outer layers continue the scanned forest beyond the compact walking route.
 const farTrees=[],farFirs=[];let farAttempts=0;while(farTrees.length+farFirs.length<205&&farAttempts++<900){const i=farTrees.length+farFirs.length;let x,z;if(i%4===0){x=-55+rng()*200;z=112+rng()*92;}else if(i%4===1){x=-55+rng()*200;z=-85+rng()*47;}else if(i%4===2){x=-62+rng()*49;z=-30+rng()*188;}else{x=88+rng()*65;z=-25+rng()*220;}if(isWater(x,z)||nearRoute(x,z))continue;const v={x,z,s:.85+rng()*.75,angle:rng()*6.28};(i%3===0?farFirs:farTrees).push(v);}
 clearShortcut(farTrees,3.7);clearShortcut(farFirs,3.7);clearBellOverhang(farFirs);const farTreeParts=parts(tree,true);plantTrees(farTreeParts,farTrees,'far-tree');instance(distantFirParts,spacedFirs(distantFirParts,farFirs),'far-fir');
 // Keep the old random sequence so added saplings never move landmarks.
 const copses=[];
 for(let i=0;i<244;i++){
  const x=39+53*Math.sin(i*5.2718),z=47+57*Math.cos(i*3.718);
  if(nearRoute(x,z)||inShortcut(x,z,4)||bankDistance(x,z)<9||Math.hypot(x-41,z-57)<8)continue;
  copses.push({x,z,y:relief(x,z)-.08,s:.18+.13*(1+Math.sin(i*3.81)),angle:i*2.4});
 }
 plantTrees(farTreeParts,copses,'far-tree');
 const saplings=[];for(let i=0;i<42;i++){const x=-8+rng()*104,z=2+rng()*112;if(isWater(x,z)||nearRoute(x,z))continue;saplings.push({x,z,s:.24+rng()*.22,angle:rng()*6.28});}clearShortcut(saplings,4.5);plantTrees(treeParts,saplings,'tree');

 sealRockSet(rockParts);
 const rockVariants=rockParts.map(p=>{const geometry=p.geometry.clone();geometry.computeBoundingBox();const b=geometry.boundingBox,c=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()),scale=.72/Math.max(.05,size.y);geometry.translate(-c.x,-b.min.y,-c.z);geometry.scale(scale,scale,scale);return {geometry,material:p.material};});
 for(let i=0;i<100;i++){const z=-45+rng()*205,side=rng()<.5?-1:1;rockPositions.push({x:riverX(z)+side*(6.4+rng()*2.5),y:-.1-rng()*.17,z,s:.5+rng()*.85,sx:.85+rng()*.35,sy:.75+rng()*.35,sz:.8+rng()*.4,angle:rng()*6.28});if(i%4===0)rockPositions.push({x:riverX(z)+side*(7+rng()*2),y:-.12,z:z+.6+rng(),s:.25+rng()*.45,angle:rng()*6.28});}
 // Keep shoreline rocks in the same seed order, but reserve the actual
 // approach to both landings, including each rotated boulder's footprint.
 const shoreRocks=[];
 rockVariants.forEach((p,i)=>{
  p.geometry.computeBoundingBox();
  const size=p.geometry.boundingBox.getSize(new THREE.Vector3());
  const selected=rockPositions.filter((v,j)=>{
   if(j%rockVariants.length!==i)return false;
   const r=.5*v.s*Math.hypot(size.x*(v.sx||1),size.z*(v.sz||1));
   return !nearFirstWalk(v.x,v.z,1.05+r)&&!occupiesSanctuary(v.x,v.z,r,r,0,1)&&!clearance(v.x,v.z,r,r,0,1);
  });
  shoreRocks.push(...selected);instance([p],selected);
 });

 // Feathered ambient contact at tree and stone feet; one batched transparent draw.
 const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=64;const cc=contactCanvas.getContext('2d'),cg=cc.createRadialGradient(32,32,2,32,32,32);cg.addColorStop(0,'rgba(24,35,25,.40)');cg.addColorStop(.45,'rgba(24,35,25,.19)');cg.addColorStop(1,'rgba(24,35,25,0)');cc.fillStyle=cg;cc.fillRect(0,0,64,64);const contactTexture=new THREE.CanvasTexture(contactCanvas);const contactGeo=new THREE.PlaneGeometry(1,1);contactGeo.rotateX(-Math.PI/2);const contacts=[...trees.filter(p=>!rejectedShorePlants.has(p)).map(p=>({...p,size:2.7*p.s})),...firs.filter(p=>!rejectedShorePlants.has(p)).map(p=>({...p,size:2.1*p.s})),...shoreRocks.map(p=>({...p,size:2.0*p.s}))];const contactBatch=new THREE.InstancedMesh(contactGeo,new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false,opacity:.68,polygonOffset:true,polygonOffsetFactor:-1}),contacts.length);contacts.forEach((p,i)=>{dummy.position.set(p.x,-.025,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(p.size,1,p.size);dummy.updateMatrix();contactBatch.setMatrixAt(i,dummy.matrix);});contactBatch.frustumCulled=false;group.add(contactBatch);
 // Large framing trunks, sculpted roots and leafy crowns give the path depth at eye height.
 const trunkPart=treeParts.find(p=>/trunk/i.test(p.material.name));let footX=0,footZ=0;if(trunkPart){trunkPart.geometry.computeBoundingBox();const minY=trunkPart.geometry.boundingBox.min.y,positions=trunkPart.geometry.attributes.position;let count=0;for(let i=0;i<positions.count;i++)if(positions.getY(i)<minY+.18){footX+=positions.getX(i);footZ+=positions.getZ(i);count++;}if(count){footX/=count;footZ/=count;}}
 const rootBark=limbBark.clone();rootBark.vertexColors=true;rootBark.roughness=.98;rootBark.userData.seasonSurface='bark';
 const trunks=[];for(const [x,z] of [[-3,19],[1,37],[36,21],[43,39],[52,-39],[75,-27],[82,5],[100,23],[49,63],[72,78],[72,116],[98,133],[31,91]]){if(RUIN_ROOMS.some(r=>{const dx=x-r.x,dz=z-r.z;return Math.abs(dx*r.dz-dz*r.dx)<7.8&&Math.abs(dx*r.dx+dz*r.dz)<7.8;}))continue;if(inShortcut(x,z,4))continue;const s=.8+rng()*.5;trunks.push({x,z,s,angle:rng()*6.28,framing:true});const angle=trunks.at(-1).angle;
  const fx=x+s*(footX*Math.cos(angle)+footZ*Math.sin(angle)),fz=z+s*(-footX*Math.sin(angle)+footZ*Math.cos(angle));
  const ground=(u,v)=>relief(fx+u*Math.cos(angle)+v*Math.sin(angle),fz-u*Math.sin(angle)+v*Math.cos(angle));
  const flare=makeRootFlare({ground,count:5,radius:.48*s,reach:2.1*s,phase:angle,material:rootBark});
  flare.rotation.y=angle;
  flare.position.set(fx,0,fz);
  const flareAt={x:flare.position.x,z:flare.position.z,angle};
  if(!blocksWaterOrTrail(treeParts,trunks.at(-1))&&!blocksWaterOrTrail([{geometry:flare.geometry}],flareAt))group.add(flare);
 }
 plantTrees(treeParts,trunks,'tree');
 const collarSites=[];
 for(const instances of [trees,trunks])for(const tree of instances){
  if(rejectedShorePlants.has(tree))continue;
  const c=Math.cos(tree.angle),s=Math.sin(tree.angle);
  const x=tree.x+tree.s*(footX*c+footZ*s),z=tree.z+tree.s*(-footX*s+footZ*c);
  if(!walkRibbon.some(p=>Math.hypot(x-p.x,z-p.z)<19))continue;
  collarSites.push({x,z,s:tree.s,angle:tree.angle,hasFlare:instances===trunks});
 }
 group.add(makeForestRootContacts({sites:collarSites,bark:rootBark,soil:ground.material,
  canPlace:(x,z,r)=>Math.abs(x-riverX(z))>6+r+.08&&!clearance(x,z,r,r,-.08,.7)&&!inShortcut(x,z,1.6+r)&&!walkRibbon.some(p=>Math.hypot(x-p.x,z-p.z)<1.65+r)}));
 // Dense low-poly undergrowth is instanced separately from the source trees.
 // Sparse bent grass blades live along damp banks and outcrops, leaving readable bare soil.
 const grassGeo=new THREE.BufferGeometry(),blades=[];for(let k=0;k<5;k++){const a=[-.65,.12,.83,2.0,3.9][k],height=[.28,.48,.35,.57,.32][k],dx=Math.cos(a),dz=Math.sin(a),width=.013;for(let j=0;j<5;j++){const point=(t,side)=>{const bend=t*t*.23,w=Math.sin(Math.PI*t)*width*side;return[dx*bend-dz*w,height*t,dz*bend+dx*w];};const t0=j/5,t1=(j+1)/5;for(const p of[point(t0,-1),point(t1,-1),point(t0,1),point(t0,1),point(t1,-1),point(t1,1)])blades.push(...p);}}
 grassGeo.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));grassGeo.computeVertexNormals();const grassPositions=[];for(let i=0;i<1100;i++){const x=-30+rng()*150,z=-60+rng()*205;if(isWater(x,z)||nearRoute(x,z))continue;const dampBank=Math.abs(Math.abs(x-riverX(z))-7.3)<2.5,rockEdge=rockPositions.some(p=>Math.hypot(x-p.x,z-p.z)<2.0);if(!dampBank&&!rockEdge&&rng()>.065)continue;grassPositions.push({x,z,s:.48+rng()*.65,sx:.75+rng()*.4,sy:.65+rng()*.6,sz:.75+rng()*.4,angle:rng()*6.28});}clearShortcut(grassPositions,1.9);const grassParts=[{geometry:grassGeo,material:new THREE.MeshStandardMaterial({name:'Forest floor grass',color:0x78906a,roughness:1,side:THREE.DoubleSide})}];instance(grassParts,dryPlants(grassParts,grassPositions),'ground');
 // Individual translucent-cutout leaf clusters, never opaque spherical crown silhouettes.
 const leafCanvas=document.createElement('canvas');leafCanvas.width=leafCanvas.height=512;const lc=leafCanvas.getContext('2d');
 for(let branch=0;branch<11;branch++){
  const angle=(branch%2?1:-1)*(.1+rng()*.6),ex=30+branch*43,ey=110+rng()*190;
  lc.strokeStyle='#46543a';lc.lineWidth=2;lc.beginPath();lc.moveTo(256,290);lc.quadraticCurveTo((ex+256)/2,ey+35,ex,ey);lc.stroke();
  for(let j=0;j<48;j++){const t=.15+rng()*.85,x=256+(ex-256)*t+(rng()-.5)*72,y=290+(ey-290)*t+(rng()-.5)*63;
   lc.fillStyle=['#8b9c71','#a4af80','#71875c','#b1ba89','#657d55'][Math.floor(rng()*5)];lc.beginPath();lc.ellipse(x,y,6+rng()*7,3+rng()*4,angle+(rng()-.5),0,Math.PI*2);lc.fill();}
 }
 const leafTexture=new THREE.CanvasTexture(leafCanvas);leafTexture.colorSpace=THREE.SRGBColorSpace;
 let elapsed=0,shadowUntil=1.5,pendingShadow=true,lastShadowPulse=-1,lastShadowChapter=-1;
 const canopyTexture=new THREE.TextureLoader().load(canopyLeafURL,()=>{pendingShadow=true;shadowUntil=elapsed+1.5;});canopyTexture.colorSpace=THREE.SRGBColorSpace;canopyTexture.anisotropy=4;const crownMat=new THREE.MeshStandardMaterial({map:canopyTexture,color:0xc3d1ae,roughness:1,alphaTest:.55,emissive:0x253b29,emissiveIntensity:.025,side:THREE.DoubleSide});crownMat.name='storybook_leaves';
 // Broad overlapping leaf fans follow the scanned trees; lower branches close eye-level gaps.
 const crowns=[];
 for(const p of [...trees,...trunks,...farTrees])for(let k=0;k<7;k++){
  const a=k*2.399+p.angle,r=1.3+(k%3)*1.1;
  const {x:cx,y:cy,z:cz}=branchTip(p,a,r,5.5+(k%4)*1.65);const cs=(2.05+rng()*.92)*p.s;if(rejectedShorePlants.has(p))continue;if(cy<6.5&&(inShortcut(cx,cz,5.0)||RUIN_ROOMS.some(r=>Math.hypot(cx-r.x,cz-r.z)<9)))continue;crowns.push({x:cx,z:cz,y:cy,s:cs,sx:[1.4,.89,1.67,1.15,1.3][p.form||0],sy:[1.28,1.63,.93,1.06,1.48][p.form||0],angle:a});
 }
 // Small overlapping sprays carry the painted twig and leaf silhouettes. Their folds
 // and individual pitches catch skylight at different angles in a single instanced batch.
 const sprayPositions=[],sprayUV=[],sprayColors=[],sprayAnchors=[];
 for(let i=0;i<18;i++){
  const angle=i*2.39996, tilt=.28+(i%4)*.18;
  const out=new THREE.Vector3(Math.cos(angle),tilt,Math.sin(angle)).normalize();
  const across=new THREE.Vector3(-Math.sin(angle),0,Math.cos(angle));
  const root=new THREE.Vector3(out.x*(.15+.065*(i%7)),(i%5-2)*.13,out.z*(.15+.065*(i%7)));
  const reach=.96+(i%4)*.14,halfWidth=.42+(i%3)*.072;
  const point=(u,v)=>{
   const along=(1-u)*.65+v*.35;
   const p=root.clone().addScaledVector(out,along*reach).addScaledVector(across,(v-(1-u))*halfWidth*1.65);
   p.y+=.26*Math.sin(Math.PI*along)-.43*along*along+.17*(v-.5);
   return p;
  };
  const middle=point(.5,.5);middle.y+=.084;
  const corners=[[1,0],[1,1],[0,1],[0,0]];
  for(let k=0;k<4;k++){
   for(const uv of [[.5,.5],corners[k],corners[(k+1)%4]]){
    const v=uv[0]===.5?middle:point(...uv);
    sprayPositions.push(v.x,v.y,v.z);sprayUV.push(...uv);
    sprayAnchors.push(root.x,root.y,root.z);
    const shade=.69+.18*((i*7)%9)/8+.13*uv[1];
    sprayColors.push(shade*.95,shade,shade*.91);
   }
  }
 }
 const clusterGeo=new THREE.BufferGeometry();
 clusterGeo.setAttribute('position',new THREE.Float32BufferAttribute(sprayPositions,3));
 clusterGeo.setAttribute('uv',new THREE.Float32BufferAttribute(sprayUV,2));
 clusterGeo.setAttribute('color',new THREE.Float32BufferAttribute(sprayColors,3));
 clusterGeo.setAttribute('leafAnchor',new THREE.Float32BufferAttribute(sprayAnchors,3));
 clusterGeo.computeVertexNormals();
 crownMat.vertexColors=true;crownMat.alphaTest=.16;
 await stage('Unfolding leaves…');
 const crownParts=[{geometry:clusterGeo,material:crownMat}];instance(crownParts,dryPlants(crownParts,crowns),'tree');
 // Clumped understorey rather than isolated grass tufts. Routes and targets stay clear.
 const shrubs=[];for(let i=0;i<220;i++){
  const x=-23+rng()*145,z=-48+rng()*195;if(isWater(x,z)||nearRoute(x,z))continue;
  for(let j=0;j<4;j++){const bx=x+(rng()-.5)*2.4,bz=z+(rng()-.5)*2.4;if(isWater(bx,bz)||nearRoute(bx,bz))continue;shrubs.push({x:bx,z:bz,y:.45+rng()*.6,s:.55+rng()*.65,sx:1.2,sy:.8,angle:rng()*6.28});}
 }clearShortcut(shrubs,4.0);instance(crownParts,dryPlants(crownParts,shrubs),'tree');
 const verge=makeWoodlandVerge(pathCurve,(x,z)=>Math.abs(x-riverX(z))>7 && !inShortcut(x,z,2.4) && !clearance(x,z,.72,.72,-.045,1) && !nearRoute(x,z));group.add(verge.group);
 const dressing=createForestDressing({rockParts,rng,avoid:(x,z)=>inShortcut(x,z,3.1)||isWater(x,z)||walkRibbon.some(p=>Math.hypot(x-p.x,z-p.z)<2.6)||RUIN_ROOMS.some(r=>{const dx=x-r.x,dz=z-r.z;return Math.abs(dx*r.dz-dz*r.dx)<7.4&&Math.abs(dx*r.dx+dz*r.dz)<7.5;})||NODES.some(n=>Math.hypot(x-n.x,z-n.z)<3),plantAvoid:(x,z)=>inShortcut(x,z,1.9)||isWater(x,z)||walkRibbon.some(p=>Math.hypot(x-p.x,z-p.z)<.95)||RUIN_ROOMS.some(r=>{const dx=x-r.x,dz=z-r.z;return Math.abs(dx*r.dz-dz*r.dx)<7.3&&Math.abs(dx*r.dx+dz*r.dz)<7.2;})||NODES.some(n=>Math.hypot(x-n.x,z-n.z)<2)});group.add(dressing.group);
 // Roots remain on the dirt shoulders, outside the waterworks and walkable frost.
 const sorrel=createSorrelVerge(pathCurve,(x,z)=>!isWater(x,z)&&!overlapsRuinWater(x,z,.12,.12,0,.30)
  &&!RUIN_ROOMS.some(room=>{const dx=x-room.x,dz=z-room.z;return Math.abs(dx*room.dz-dz*room.dx)<room.halfWidth+.7&&dx*room.dx+dz*room.dz>room.frontZ-.7&&dx*room.dx+dz*room.dz<room.backZ+.7;}));
 group.add(sorrel);
 // Use the actual scanned foot, which is offset from the crown centre.
 const solidFeet=[],newTrees=[];
 const districts=RUIN_ROOMS.map(r=>({model:districtTree(r.chapter),sites:[]}));
 const groves=[[[5.1,20.7],[10,17.8],[4.2,36.9]],[[2,15],[9,39],[.2,21]],[[10.2,21],[2,34.5],[5,16.7]]];
 for(const [id,species] of ['birch','pine','maple'].entries()){
  const {parts:model,foliageSites}=speciesModel(species),sites=[];
  const coords=groves[id].slice();
  for(let j=1;j<225;j++)coords.push([-5+95*((j*.61803+id*.21)%1),10+84*((j*.3479+id*.42)%1)]);
  for(const [x,z] of coords){
   if(sites.length>=16)break;
   if(nearRoute(x,z)||inShortcut(x,z,4)||bankDistance(x,z)<8||
    Math.hypot(x-41,z-57)<9||newTrees.some(o=>Math.hypot(x-o.x,z-o.z)<3.3))continue;
   const tree={x,z,y:relief(x,z)-.09,s:.85+.24*Math.sin(7*x+z),angle:(x+z)*1.57};
   if(crowded(tree)||blocksWaterOrTrail(model,tree))continue;
   sites.push(tree);planted.push(tree);newTrees.push(tree);solidFeet.push({x,z,radius:.4*tree.s+.13});
  }
  const perRoom=new Map();
  for(const tree of pocketGroves(id,RUIN_ROOMS)){
   const {x,z,region}=tree;
   if((perRoom.get(region)||0)>=3||nearRoute(x,z)||inShortcut(x,z,4)||bankDistance(x,z)<8||
      Math.hypot(x-41,z-57)<9||crowded(tree)||newTrees.some(o=>Math.hypot(x-o.x,z-o.z)<3.3))continue;
   tree.y=relief(x,z)-.09;
   if(blocksWaterOrTrail(model,tree))continue;
   const grove=districts[region-1];
   // Keep the old silhouette if an overhanging strand would cross the route.
   if(blocksWaterOrTrail(grove.model,tree))sites.push(tree);
   else grove.sites.push(tree);
   newTrees.push(tree);solidFeet.push({x,z,radius:.4*tree.s+.13});
   perRoom.set(region,(perRoom.get(region)||0)+1);
  }
  instance(model,sites,species==='pine'?'fir':'tree');
  // Root each secondary fan in an actual fork, checking its own extent.
  const sprays=[],leafMat=crownMat.clone();
  leafMat.color.setHex([0xb2cf74,0x538461,0x94b75c][id]);
  if(id===1){leafMat.name='Pine needle sprays';leafMat.userData.plantForm='fir';}
  const fans=[{geometry:clusterGeo,material:leafMat}];
  for(const site of sites){
   const c=Math.cos(site.angle),s=Math.sin(site.angle);
   for(const tip of foliageSites){
    const x=site.x+site.s*(tip.x*c+tip.z*s),z=site.z+site.s*(tip.z*c-tip.x*s);
    sprays.push({x,z,y:site.y+site.s*tip.y,s:site.s*([.94,.84,1.24][id]+.23*Math.sin(x*19+z)),
     sy:[1.39,.61,1.04][id],angle:x*4.7+z});
   }
  }
  instance(fans,dryPlants(fans,sprays),id===1?'fir':'tree');
 }
 districts.forEach(({model,sites},i)=>{
  if(sites.length)instance(model,sites,i===3?'fir':'tree');
 });
 for(const tree of [...trees,...trunks,...farTrees,...saplings,...copses]){
  if(rejectedShorePlants.has(tree))continue;
  const c=Math.cos(tree.angle),s=Math.sin(tree.angle);
  solidFeet.push({x:tree.x+tree.s*(footX*c+footZ*s),z:tree.z+tree.s*(-footX*s+footZ*c),radius:.29*tree.s+.16});
 }
 for(const fir of [...firs,...farFirs]){
  if(!rejectedShorePlants.has(fir))solidFeet.push({x:fir.x,z:fir.z,radius:.27*fir.s+.2});
 }
 const canWalk=(x,z)=>!ruins.lowGate(x,z)&&Math.hypot(x-YEARWHEEL.x,z-YEARWHEEL.z)>.84&&Math.hypot(x-heartwoodCenter.x,z-heartwoodCenter.z)>1.16
  &&!solidFeet.some(p=>(x-p.x)**2+(z-p.z)**2<p.radius*p.radius)
  &&!dressing.colliders.some(p=>Math.hypot(x-p.x,z-p.z)<p.radius+.22);
 const artStats=Object.freeze({heroFacade:true,lighting:'warm directional light, cool shade, cached canopy shadows and depth fog',...dressing.stats,originalStoneTexture:true,materialsEmbedded:true,canopyTextureOriginal:true,stoneTexture:'assets/temple-stone.webp',compactExplorationHud:true});
 // Anchor the scanned crown by its actual trunk foot rather than the offset canopy bounds.
 const heartwoodCenter={x:FINAL_TREE.x,z:FINAL_TREE.z};
 const oldest=tree.clone(true);oldest.scale.multiplyScalar(1.27);oldest.scale.y*=.88;oldest.position.set(heartwoodCenter.x-footX*1.27,0,heartwoodCenter.z-footZ*1.27);oldest.name='Oldest Tree — aligned scanned crown';const heartwoodLeaves=[];oldest.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.userData.targetId=FINAL_TREE.id;if(/leav|twig/i.test(o.material.name))heartwoodLeaves.push({mesh:o,fullness:anchorSeasonalLeaves(o)});}});group.add(oldest);
 const heartwood=new THREE.Group();heartwood.name='Heartwood split trunk and buttress roots';heartwood.position.set(heartwoodCenter.x,0,heartwoodCenter.z);group.add(heartwood);const heartwoodMaterial=limbBark.clone();heartwoodMaterial.roughness=.96;if(heartwoodMaterial.normalMap)heartwoodMaterial.normalScale.set(.65,.65);
 const hv=[],hu=[],hi=[],rings=18,sides=20;for(let j=0;j<=rings;j++){const y=j/rings*6.0,base=.93+.44*Math.exp(-y*2)-y*.035;for(let k=0;k<=sides;k++){const a=k/sides*Math.PI*2,r=base*(1+.105*Math.cos(a*3+.3)+.045*Math.sin(a*7+y*.35));hv.push(Math.cos(a)*r+Math.sin(y*.4)*.1,y,Math.sin(a)*r*.86);hu.push(k/sides*3,j/rings*2);if(j<rings&&k<sides){const q=j*(sides+1)+k;hi.push(q,q+sides+1,q+1,q+1,q+sides+1,q+sides+2);}}}
 const heartGeo=new THREE.BufferGeometry();heartGeo.setAttribute('position',new THREE.Float32BufferAttribute(hv,3));heartGeo.setAttribute('uv',new THREE.Float32BufferAttribute(hu,2));heartGeo.setIndex(hi);heartGeo.computeVertexNormals();const heartTrunk=new THREE.Mesh(heartGeo,heartwoodMaterial);heartTrunk.name='Heartwood fluted ancient trunk';heartTrunk.castShadow=heartTrunk.receiveShadow=true;heartwood.add(heartTrunk);
 function shapedBranch(points,radius,name){const curve=new THREE.CatmullRomCurve3(points),geo=new THREE.TubeGeometry(curve,16,radius,10,false),p=geo.attributes.position;for(let i=0;i<p.count;i++){const t=Math.floor(i/11)/16,c=curve.getPointAt(Math.min(1,t)),taper=1-t*.76; p.setXYZ(i,c.x+(p.getX(i)-c.x)*taper,c.y+(p.getY(i)-c.y)*taper,c.z+(p.getZ(i)-c.z)*taper);}geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,heartwoodMaterial);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;heartwood.add(mesh);return mesh;}
 for(const sign of[-1,1])shapedBranch([new THREE.Vector3(sign*.28,4.4,0),new THREE.Vector3(sign*.66,6.3,.1),new THREE.Vector3(sign*1.6,9.3,sign*.35),new THREE.Vector3(sign*2.4,12.7,.3)],.67,'Heartwood forked crown bough');
 const ancientFlare=makeRootFlare({ground:(x,z)=>relief(heartwoodCenter.x+x,heartwoodCenter.z+z),count:8,radius:1.06,reach:3.15,phase:.71,material:rootBark});
 heartwood.add(ancientFlare);
 const finalRepair=createKeeperRepair({radius:1.04,width:.19});finalRepair.position.set(heartwoodCenter.x,1.65,heartwoodCenter.z);const repairBark=[heartGeo];
 oldest.updateWorldMatrix(true,true);
 oldest.traverse(mesh=>{
  if(!mesh.isMesh||!/trunk|bark/i.test(mesh.material.name))return;
  const toLocal=new THREE.Matrix4().makeTranslation(-heartwoodCenter.x,0,-heartwoodCenter.z).multiply(mesh.matrixWorld);
  repairBark.push(mesh.geometry.clone().applyMatrix4(toLocal));
 });
 fitKeeperRepair(finalRepair,repairBark,1.04,1.65,2.356);
 for(const geometry of repairBark.slice(1))geometry.dispose();group.add(finalRepair);
 const grownTree=new THREE.Group();grownTree.name='Heartwood growing landmark';grownTree.position.set(heartwoodCenter.x,0,heartwoodCenter.z);group.add(grownTree);group.updateMatrixWorld(true);grownTree.attach(oldest);grownTree.attach(heartwood);grownTree.attach(finalRepair);grownTree.visible=false;
 const updateBloom=createLanternBloom(grownTree,shapedBranch);
 await stage('Planting the oldest tree…');
 const seedTree=tree.clone(true);seedTree.name='Heartwood sleeping sapling';seedTree.scale.multiplyScalar(.06);seedTree.position.set(heartwoodCenter.x-footX*.06,0,heartwoodCenter.z-footZ*.06);group.add(seedTree);const seedTargets=[];seedTree.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.userData.targetId=FINAL_TREE.id;seedTargets.push(o);}});const grownTargets=[];grownTree.traverse(o=>{if(o.isMesh&&o!==finalRepair){o.userData.targetId=FINAL_TREE.id;grownTargets.push(o);}});const heartBud=new THREE.Group();
 heartBud.position.set(heartwoodCenter.x,0,heartwoodCenter.z);
 const budMaterial=new THREE.MeshStandardMaterial({color:0xa9cf69,emissive:0x53672c,emissiveIntensity:.17,roughness:.85});
 for(let i=0;i<5;i++){
  const angle=i*2.4,leaf=new THREE.Mesh(new THREE.OctahedronGeometry(1),budMaterial);
  leaf.scale.set(.12,.25,.08);leaf.position.set(Math.sin(angle)*.11,.65+i*.025,Math.cos(angle)*.11);
  leaf.rotation.set(Math.cos(angle)*.53,angle,Math.sin(angle)*.53);heartBud.add(leaf);
 }
 const budPick=new THREE.Mesh(new THREE.SphereGeometry(.32,10,8),new THREE.MeshBasicMaterial({visible:false}));
 budPick.position.y=.72;budPick.userData.targetId=FINAL_TREE.id;heartBud.add(budPick);group.add(heartBud);
 seedTargets.push(budPick);
 // The ending leaves the actual held artist lantern in the tree's root cradle.
 // A cut bough supports the lamp on the side facing the meadow.
 const lanternRest=new THREE.Group();
 lanternRest.name='Keeper lantern rest in the Heartwood';
 lanternRest.position.set(-.72,0,1.08);
 lanternRest.rotation.y=Math.atan2(-.72,1.08);
 grownTree.add(lanternRest);
 const timber=limbBark.clone();
 const brass=new THREE.MeshStandardMaterial({color:0x936531,roughness:.52,metalness:.66});
 const perch=(geo,mat,y,z=0)=>{
  const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=mesh.castShadow=true;
  mesh.position.set(0,y,z);lanternRest.add(mesh);return mesh;
 };
 perch(new THREE.CylinderGeometry(.257,.235,.104,24),timber,.563);
 perch(new THREE.CylinderGeometry(.26,.257,.018,24),brass,.584);
 perch(new THREE.CylinderGeometry(.145,.212,.62,16),timber,.327,-.206).rotation.x=.68;
 perch(new THREE.CylinderGeometry(.12,.153,.013,24),brass,.609);
 const leftLantern=lantern.clone(true);
 // Ground frost on the lantern left at the tree belongs to the scenery.
 // Keep the traveller's hand-held brass independent of the seasonal shader.
 const restFinishes=new Map();
 function restingFinish(material){
  if(!restFinishes.has(material))restFinishes.set(material,material.clone());
  return restFinishes.get(material);
 }
 leftLantern.traverse(part=>{
  if(part.isMesh)part.material=Array.isArray(part.material)?part.material.map(restingFinish):restingFinish(part.material);
 });
 leftLantern.name='The lantern left for those who follow';leftLantern.position.set(-.72,.855,1.08);leftLantern.rotation.y=.35;leftLantern.visible=false;grownTree.add(leftLantern);const leftLanternGlow=new THREE.PointLight(0xffd49a,.65,2.3,2);leftLanternGlow.position.set(-.72,.82,1.08);leftLanternGlow.visible=false;grownTree.add(leftLanternGlow);
 const drinkingStone=makeDrinkingStone(cryptStone);
 drinkingStone.group.position.set(DRINKING_HOLLOW_SITE.x,DRINKING_HOLLOW_SITE.y,DRINKING_HOLLOW_SITE.z);
 group.add(drinkingStone.group);
 const regrowth=renewal(group,relief,seasonal,ancientFlare);
 const fifth=fifthSeason(group,limbBark);
 const updateWheel=yearwheel(group,ruins.group.getObjectByName('Stone masonry').material);
 const finalTreeTargets=[...seedTargets];let heartwoodGrowth=0,heartwoodInitialized=false,heartwoodTargetGrown=false,heartwoodSeason=-1;
 function updateHeartwood(dt,state){
  instruments(elapsed,state,dt);millFlow(elapsed,state.mill?.ice&&!state.mill.route,dt);
  updateWheel(dt,state);fifth.update(dt,state);regrowth.update(dt,state);drinkingStone.update(dt,state);
  updateBloom(dt,state);
  const requested=!!state.heartwoodGrown,first=!heartwoodInitialized;leftLantern.visible=!!state.completed;leftLanternGlow.visible=leftLantern.visible;
  if(first){heartwoodGrowth=requested?1:0;heartwoodInitialized=true;}
  const previous=heartwoodGrowth,step=Math.min(.1,Math.max(0,dt));heartwoodGrowth=THREE.MathUtils.damp(heartwoodGrowth,requested?1:0,2.5,step);
  if(Math.abs(heartwoodGrowth-(requested?1:0))<.001)heartwoodGrowth=requested?1:0;
  grownTree.visible=heartwoodGrowth>.001;grownTree.scale.setScalar(.025+heartwoodGrowth*.975);seedTree.visible=heartwoodGrowth<.12;heartBud.visible=seedTree.visible;
  const useGrown=heartwoodGrowth>.18;if(useGrown!==heartwoodTargetGrown){heartwoodTargetGrown=useGrown;finalTreeTargets.splice(0,finalTreeTargets.length,...(useGrown?grownTargets:seedTargets));}
  const season=state.heartwoodSeason??3;heartwoodSeason=season;const color=new THREE.Color(palette[season]),alpha=first?1:1-Math.exp(-step*3.8);
  for(const seed of seedTargets)if(/leav|twig/i.test(seed.material.name))seed.material.color.lerp(color,alpha);
  for(const entry of heartwoodLeaves){entry.mesh.material.color.lerp(color,alpha);const coverage=[.88,1,.55,.025][season];entry.coverage=first?coverage:THREE.MathUtils.lerp(entry.coverage??coverage,coverage,alpha);if(entry.fullness)entry.fullness.value=entry.coverage;}
  if(previous!==heartwoodGrowth)shadowUntil=elapsed+1.0;
 }
 // The keeper's copper strip is on the first lectern. The bank markers
 // are natural river stones, with lichen in the sheltered, damp pockets.
 const tutorialStones=TUTORIAL_STONES.map((p,i)=>{
  const variant=rockVariants[i%rockVariants.length],material=variant.material.clone();
  material.roughness=.95;
  material.color.multiply(new THREE.Color(0xb9c6b0));
  material.emissive.setHex(0x795720);material.emissiveIntensity=0;
  material.customProgramCacheKey=()=> 'bank-lichen-1';
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 q=seasonPosition;
    float grain=texture2D(canopyLight,q.xz*.63+q.y*vec2(.32,.44)).r;
    float detail=texture2D(canopyLight,q.xy*2.3+q.z*.96).r;
    float sheltered=1.-smoothstep(.05,.52,q.y+.12*(grain-.5));
    float cover=smoothstep(.48,.81,.38*grain+.25*detail+.40*sheltered);
    float lum=dot(diffuseColor.rgb,vec3(.21,.72,.07));
    vec3 moss=mix(vec3(.30,.51,.14),vec3(.59,.75,.28),detail)*(.052+lum);
    diffuseColor.rgb=mix(diffuseColor.rgb,moss,cover*.88);
   `);
  };
  const stone=add(variant.geometry,material,p.x,-.13,p.z,1,1,1);
  stone.scale.setScalar(.95+i*.06);stone.rotation.y=i*1.83;
  stone.name='Lichen crossing stone '+(i+1);
  return stone;
 });

 const puzzleMeshes=new Map(),puzzleData=[];
 // Unlit letter-stones are physical landmarks, never floating answer markers.
 for(const station of CHAPTERS.slice(0,6)){
  const room=RUIN_ROOMS.find(r=>r.chapter===station.id);
  const nx=room?.dx??1,nz=room?.dz??0;
  const letterStand=createKeeperStation(station.id,cryptStone);
  letterStand.rotation.y=Math.atan2(nx,nz)+(station.turn||0);
  letterStand.position.set(station.x+(room?0:.91*nz),getPlayerElevation({},station),station.z-(room?0:.91*nx));
  group.add(letterStand);
 }

 // The passage threshold uses the same dirt and leaf texture as the approach.
 const sillSnowMaps=loadSnowMaps();
 // Reflected light across the sluice replaces the soil colour map, which
 // multiplied dark water by dark earth. Keep the wave phase shared.
 const sluiceTime={value:0};
 function waterSurface(shader){
  shader.uniforms.sluiceTime=sluiceTime;
  shader.fragmentShader='uniform float sluiceTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=vNormalMapUv;
   vec2 drift=vec2(.032,-.13)*sluiceTime;
   vec2 swell=texture2D(normalMap,p*.32+drift).rg-.5;
   vec2 wave=texture2D(normalMap,p*.76+vec2(.07,.18)*sluiceTime+swell*.26).rg-.5;
   float shore=1.-smoothstep(.0,.17,min(min(p.x,2.4-p.x),min(p.y,.85-p.y)));
   float shine=smoothstep(.12,.28,wave.y+.66*swell.x);
   diffuseColor.rgb=mix(diffuseColor.rgb*1.28,vec3(.094,.123,.077),shore*.78);
   totalEmissiveRadiance+=vec3(.41,.58,.64)*(.036+.14*shine+.038*swell.y);
  `);
 }
 const thresholdMaps=[groundTexture,groundNormal,groundRoughness].map(source=>{
  const detail=source.clone();detail.repeat.set(2.4,.85);detail.needsUpdate=true;return detail;
 });
 for(const n of OBSTACLES){
  const root=new THREE.Group();root.position.set(n.x,0,n.z);root.rotation.y=Math.atan2(n.dx,n.dz);root.userData.targetId=n.id;
  const moving=new THREE.Group();moving.scale.x=n.halfWidth/4.2;root.add(moving);
  const base=new THREE.Mesh(new THREE.BoxGeometry(n.halfWidth*2,.1,FLOODED_THRESHOLD_DEPTH),mat(n.kind==='flooded-path'?0x294e50:0x302d23));base.material.map=thresholdMaps[0];base.material.normalMap=thresholdMaps[1];base.material.roughnessMap=thresholdMaps[2];base.material.normalScale.set(.35,.35);base.receiveShadow=true;base.position.y=.015;root.add(base);
  let organic=null,drift=null,sill=null;
  if(n.kind.includes('roots')||n.kind==='root-bridge'||n.kind==='thorns'){

   organic=createOrganicPassage(n.kind,{passageScale:moving.scale.x,barkMaterial:limbBark,groundMaterial:ground.material,rng});moving.add(organic.group);base.visible=false;root.userData.organicStats=organic.stats;
  }else if(n.kind==='snowdrift'){
   drift=createSnowdrift(n,sillSnowMaps);sill=createSillStones(n,{stoneMaterial:cryptStone,thresholdMaps});root.add(drift.mesh,sill);base.visible=false;
  }else{
   base.material.map=null;base.material.roughnessMap=null;base.material.roughness=.29;
   base.material.onBeforeCompile=waterSurface;
   base.position.y=-.006;
   const ice=new THREE.Mesh(new THREE.BoxGeometry(8.4,.08,FLOODED_THRESHOLD_DEPTH),new THREE.MeshStandardMaterial({color:0x67979e,roughness:.34,metalness:.08,normalMap:thresholdMaps[1],normalScale:new THREE.Vector2(.15,.15)}));ice.position.y=.06;moving.add(ice);
   const frozenAmount={value:0};moving.userData.freeze=frozenAmount;
   // Only the timed ice sheet should frost over, not the water underneath.
   base.material.userData.seasonSurface=ice.material.userData.seasonSurface='water';
   ice.material.transparent=true;ice.material.depthWrite=false;
   ice.material.onBeforeCompile=shader=>{
    shader.uniforms.frozenAmount=frozenAmount;
    shader.fragmentShader='uniform float frozenAmount;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 frost=vNormalMapUv;
     float grain=texture2D(normalMap,frost*.55).g-.5;
     float front=clamp(.64*(1.-abs(frost.y/.85*2.-1.))+.34*grain+.1*sin(frost.x*5.+grain*6.),.01,.75);
     float film=smoothstep(front,front+.23,frozenAmount)*(.35+.65*smoothstep(.61,1.,frozenAmount));
     diffuseColor.a=film*smoothstep(0.,.16,frozenAmount);
     vec2 cells=frost*3.6+.10*texture2D(normalMap,frost*.21).rg;
     cells+=.074*sin(cells.yx*4.1)+.018*sin(cells.xy*14.1);
     vec2 nearest=vec2(9.);
     for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 cell=floor(cells)+vec2(float(i),float(j));
      vec2 offset=fract(sin(vec2(dot(cell,vec2(17.1,43.7)),dot(cell,vec2(33.2,12.9))))*4617.31);
      float d=length(cell+.16+.68*offset-cells);
      nearest=vec2(min(nearest.x,d),min(nearest.y,max(nearest.x,d)));
     }
     float vein=nearest.y-nearest.x;
     float rim=1.-smoothstep(.0,.075,min(min(frost.x,2.4-frost.x),min(frost.y,.85-frost.y)));
     float fracture=.5+.25*sin(3.1*cells.x+cells.y)+.25*cos(4.2*cells.y-cells.x);
     float seam=(1.-smoothstep(.0,.013+fwidth(vein),vein))*(.035+.56*rim+.30*fracture*fracture+.18*smoothstep(.4,1.,nearest.x));
     diffuseColor.rgb=mix(vec3(.075,.25,.30)*(.96+.48*grain),vec3(.61,.82,.88),.55*seam+.32*rim+.12*texture2D(normalMap,frost*.19).r);
    `);
   };
  }
  // Keep the beam target inside the blocking threshold. A traveler pressed against the sill is still outside its hit volume.
  const height=n.kind==='flooded-path'?.36:n.kind==='snowdrift'?.78:2.15;
  const hit=new THREE.Mesh(new THREE.BoxGeometry(n.halfWidth*2,height,n.halfDepth*1.75),new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide}));hit.position.y=height*.5;root.add(hit);
  root.traverse(o=>{if(o.isMesh)o.userData.targetId=n.id;});group.add(root);puzzleMeshes.set(n.id,root);puzzleData.push({node:n,root,moving,base,organic,drift,sill,openness:0});
 }
 // Low-cost invisible picking volumes let the lantern actually hit forest trees above the horizon.
 const floraMeshes=[];const pickGeometry=new THREE.CylinderGeometry(1.7,1.1,12,5);
 const pickPositions=[...newTrees,...trees,...firs,...farTrees,...farFirs,...saplings,...trunks,...copses].filter(p=>!rejectedShorePlants.has(p)&&!blocksWaterOrTrail([{geometry:pickGeometry}],{...p,y:6*p.s,angle:0}));
 const pick=new THREE.InstancedMesh(pickGeometry,new THREE.MeshBasicMaterial({visible:false}),pickPositions.length);
 pickPositions.forEach((p,i)=>{dummy.position.set(p.x,6*p.s,p.z);dummy.rotation.set(0,0,0);dummy.scale.setScalar(p.s);dummy.updateMatrix();pick.setMatrixAt(i,dummy.matrix);});pick.userData.targetId='flora';group.add(pick);floraMeshes.push(pick);

 const guide=new THREE.Group(),guideOrbs=[];
 const glowPixels=new Uint8Array(32*32*4);
 for(let j=0;j<1024;j++){
  const d=Math.hypot(j%32-15.5,Math.floor(j/32)-15.5)/15.5;
  glowPixels.set([255,215+40*Math.exp(-d*d*29),101+129*Math.exp(-d*d*33),
   255*Math.min(1,1.14*Math.exp(-d*d*50)+.36*Math.exp(-d*d*5))],4*j);
 }
 const glowMap=new THREE.DataTexture(glowPixels,32,32);glowMap.magFilter=glowMap.minFilter=THREE.LinearFilter;glowMap.needsUpdate=true;
 const sparkLight=new THREE.SpriteMaterial({map:glowMap,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false});
 for(let i=0;i<6;i++){
  const mote=new THREE.Sprite(sparkLight);mote.scale.setScalar(.195);
  guide.add(mote);guideOrbs.push(mote);
 }
 group.add(guide);guide.visible=false;let guideTarget=null;
 const guidePebble=rockVariants[0],guideMaterial=guidePebble.material.clone();guideMaterial.emissive.setHex(0x916b28);guideMaterial.emissiveIntensity=.28;const guideStones=new THREE.InstancedMesh(guidePebble.geometry,guideMaterial,14);guideStones.receiveShadow=true;guideStones.visible=false;guideStones.frustumCulled=false;group.add(guideStones);
 const particlesGeo=new THREE.BufferGeometry(),particlePos=[];for(let i=0;i<110;i++)particlePos.push(-20+rng()*135,1+rng()*13,-45+rng()*190);particlesGeo.setAttribute('position',new THREE.Float32BufferAttribute(particlePos,3));const particles=new THREE.Points(particlesGeo,new THREE.PointsMaterial({color:0xffefbe,size:.06,transparent:true,opacity:.65}));group.add(particles);
 function applySeason(point){
  if(!point)return;
  // Modern casts have a world-space 3D stamp. Sampling it at each blade or
  // twig keeps a canopy hit from changing the verge and the crypt below.
  // Only changing geometry needs a fresh shadow map.
  shadowUntil=Math.max(shadowUntil,elapsed+.55);
 }
 // Forest colour varies by site, beneath the per-cast seasonal overlay.
 const canopyTones=[0xb0d279,0x72b587,0xe59960,0x8fb9bc,0xcc9eaa].map(hex=>new THREE.Color(hex));
 function applyLegacyVegetation(point,season,radius){
  const instant=true;
  dressing.applySeason(point,season,radius,instant);
  const z=point.z??point.y;
  for(const batch of seasonal){
   batch.transitions??=new Map();batch.coverage??=[];
   batch.positions.forEach((p,i)=>{
    if(Math.hypot(p.x-point.x,p.z-z)>=radius)return;
    p.localSeason=season;
    const color=new THREE.Color(batch.leaves||batch.mesh.material.name===''?palette[season]:season===3?0xb6bcb0:0xffffff);
    if(batch.evergreen&&batch.leaves)color.setHex([0xabc68a,0x72925b,0xb69f69,0x9a9587][season]);
    if(batch.leaves){
     for(const room of RUIN_ROOMS){
      const weight=Math.max(0,1-Math.hypot(p.x-room.x,p.z-room.z)/15);
      if(weight>0)color.multiply(new THREE.Color(0xffffff).lerp(canopyTones[room.chapter-1],weight*.76));
     }
    }
    const coverage=batch.leaves?(batch.evergreen?[.85,1,.73,.19][season]:[.79,1,.46,.018][season]):1;
    if(!instant&&batch.transitions.get(i)?.season===season)return;
    const current=new THREE.Color();batch.mesh.getColorAt(i,current);
    batch.transitions.set(i,{season,current,target:color,coverage:batch.coverage[i]??1,targetCoverage:coverage,age:instant?2:0,instant});
   });
  }
  advanceVegetation(0);
 }
 function restoreSeasons(state){
  autumn.reset(state.surfaceSeasons);
  applyLegacyVegetation({x:42,z:45},0,1000);
  const stamps=state.surfaceSeasons||[];
  seasonField.update(0,stamps);
  // Earlier backups only stored a horizontal vegetation cell. Keep those
  // historical looks while letting modern 3D casts take local precedence.
  const cell=p=>Math.floor(p.x/2)+','+Math.floor(p.z/2);
  const spatialCells=new Set(stamps.map(cell));
  for(const v of state.vegetation||[])if(!spatialCells.has(cell(v)))
   applyLegacyVegetation(v,v.season,v.radius||LIGHT_RADIUS);
  applySeason(state.position);
 }
 function advanceVegetation(dt){
  for(const batch of seasonal){if(!batch.transitions?.size)continue;
   for(const [i,t]of batch.transitions){
    const alpha=t.instant?1:1-Math.exp(-Math.max(0,dt)*4.0);t.age+=dt;t.current.lerp(t.target,alpha);t.coverage=THREE.MathUtils.lerp(t.coverage,t.targetCoverage,alpha);
    if(t.instant||t.age>1.6){t.current.copy(t.target);t.coverage=t.targetCoverage;batch.transitions.delete(i);}
    batch.mesh.setColorAt(i,t.current);batch.coverage[i]=t.coverage;
    const fullness=batch.mesh.geometry.getAttribute("leafFullness");if(fullness){fullness.setX(i,t.coverage);fullness.needsUpdate=true;}
   }
   if(batch.mesh.instanceColor)batch.mesh.instanceColor.needsUpdate=true;
  }
 }

 // Cache local sunlight around the traveller. Outlying courtyards otherwise
 // fall outside the initial clearing's fixed shadow camera.
 function followSunlight(position){
  if(!position||Math.hypot(position.x-sun.target.position.x,position.z-sun.target.position.z)<16)return;
  const x=Math.round(position.x/12)*12,z=Math.round(position.z/12)*12;
  sun.target.position.set(x,0,z);
  sun.position.set(x-47,42,z-24);
  pendingShadow=true;
 }
 // Keep the lights and their targets in the scene across the stair boundary.
 // The enclosed room has its own ceiling. Avoid rendering all outdoor geometry
 // above it, including the costly foliage shadow pass.
 const outdoors=new THREE.Group();
 outdoors.name='Above the vault';
 for(const child of [...group.children]){
  if(child!==crypt.group && child!==sun.target && !child.isLight)outdoors.add(child);
 }
 group.add(outdoors);
 const surfaceRanges=surfaceDetail(outdoors,ruinLocalPoint(CRYPT.room,3.4,-.925));
 function updateSurfaceDetail(eye){
  if(!outdoors.visible)return;
  crownsByDistance.update(eye);
  surfaceRanges(eye);
 }
 let inVault=false;
 function update(dt,core){
  // Keep the canopy visible through the stair opening. The vaulted chamber
  // has a solid ceiling, so its camera never needs the surface foliage.
  const hidden=core.state.inCrypt&&!isCryptStairs(core.state.position);
  if(hidden!==inVault){
   outdoors.visible=!hidden;
   inVault=hidden;
   // The vault is enclosed. Keep the cached exterior shadow map resident
   // and suppress its influence underground instead of rebuilding it twice.
   sun.shadow.intensity=hidden?0:1;
  }
  if(hidden){
   // The enclosed room still needs its own lights, clock, season field and
   // animated seals. Do not animate all six unseen outdoor courtyards.
   elapsed+=dt;
   daylight.visible=false;
   climate(dt,core.state);
   seasonField.update(dt,core.state.surfaceSeasons||[]);
   crypt.update(core,dt);
   return;
  }
  // Cull only whole groves buried in exponential fog. Include all branches
  // in the bound, and leave a hysteresis band for moving chapter light.
  if(!hidden && scene.fog?.isFogExp2){
   const {x,z}=core.state.position;
   const reach=Math.max(48,1.82/Math.max(.001,scene.fog.density));
   // On the ascent only the sky and objects whose tops clear the rim
   // can be seen. Use each herb patch's height, not its horizontal spread,
   // when projecting it back through the hatch.
   const hatch=core.state.inCrypt?ruinLocalPoint(CRYPT.room,3.4,-.925):null;
   const depth=hatch?-(getPlayerElevation(core.state,core.state.position)+1.9):0;
   const rim=depth>.15?Math.hypot(x-hatch.x,z-hatch.z)+3.3:Infinity;
   for(const {mesh} of seasonal){
    const b=mesh.boundingSphere;
    const dx=x-b.center.x,dz=z-b.center.z;
    const herb=mesh.material.userData.plantForm==='herb';
    const sprays=mesh.material.name==='storybook_leaves'||mesh.material.name==='Pine needle sprays';
    const cutoff=herb?Math.min(31,rim*(1+3.5/Math.max(.15,depth))):sprays?Math.min(reach,65):reach;
    const limit=cutoff+b.radius+(mesh.visible?5:0);
    mesh.visible=dx*dx+dz*dz<=limit*limit;
   }
  }
  naturalize(dt,core.state,seasonField);climate(dt,core.state);autumn.update(dt,core.state);refreshMeadow(core.state);daylight.visible=!core.state.inCrypt;followSunlight(core.state.position);verge.update(dt);chapterLandmarks.update(dt,core);plantedMemory.setMode(core.state.keeperMemory==='planted'?'settled':'claimed');if(seasonField.update(dt,core.state.surfaceSeasons||[])&&!core.state.completed)shadowUntil=elapsed+.25;advanceVegetation(dt);updateHeartwood(dt,core.state);bellGarden.update(dt,core);crypt.update(core,dt);dressing.update(dt,core.state);ruins.update?.(core,dt);elapsed+=dt;if(core.state.chapter!==lastShadowChapter){lastShadowChapter=core.state.chapter;shadowUntil=Math.max(shadowUntil,elapsed+.65);}if(shadowUntil>lastShadowPulse && !inVault){
    // Coalesce changes during a stroke, then take a final settled sample.
    if(elapsed>=shadowUntil||elapsed-lastShadowPulse>((heartwoodGrowth>0&&heartwoodGrowth<1)? .28:.55)){
     pendingShadow=true;lastShadowPulse=elapsed;
    }
   }
   stream.update(dt,core.state.ice);const state=core?.state||core||{};tutorialStones.forEach((o,i)=>{const active=state.chapter===0&&state.tutorialStep===i;o.material.emissiveIntensity=active?.22+.068*Math.sin(elapsed*2.2):0;});for(const p of puzzleData){const open=core?.isObstacleOpen?.(p.node.id)||false;p.openness=THREE.MathUtils.lerp(p.openness,open?1:0,1-Math.exp(-dt*6));const t=p.node.kind==='flooded-path'?core.thresholdProgress(p.node.id):p.openness;
   const season=state.nodeSeasons?.[p.node.id]??0;
   if(p.organic){p.root.userData.transition=p.organic.update(season,open,dt,state.sequence?.[p.node.id]||0);}
   else if(p.drift)p.sill.userData.setWetness(p.drift.update(season,open,dt),t);
   else if(p.node.kind==='flooded-path'){sluiceTime.value=elapsed;p.moving.userData.freeze.value=t;p.moving.visible=t>.001;p.base.material.color.setRGB(.016+.06*t,.064+.11*t,.075+.16*t);}
   p.root.userData.season=season;

   p.root.userData.open=open;
  }
  if(guide.visible&&guideTarget){const p=state.position||{x:7.8,z:28},dx=guideTarget.x-p.x,dz=(guideTarget.z??guideTarget.y)-p.z,len=Math.hypot(dx,dz);guideOrbs.forEach((o,i)=>{const a=elapsed*.24+i*2.4;o.scale.setScalar(.17+.046*Math.sin(elapsed*2.1+i*1.7));o.position.set(Math.cos(a)*(.21+i*.036),.67+i*.064+Math.sin(elapsed+i)*.075,Math.sin(a)*.32);});let markerCount=0;for(let i=0;i<14;i++){const d=1.3+i*1.5;if(d>len-(state.chapter===0?1.12:.45))break;const x=p.x+dx/(len||1)*d,z=p.z+dz/(len||1)*d;if(isWater(x,z))continue;dummy.position.set(x,.045+getPlayerElevation(state,{x,z}),z);dummy.rotation.set(0,i,0);dummy.scale.set(.25,.18,.22);dummy.updateMatrix();guideStones.setMatrixAt(markerCount++,dummy.matrix);}guideStones.count=markerCount;guideStones.instanceMatrix.needsUpdate=true;}particles.rotation.y=Math.sin(elapsed*.035)*.025;
 }
 function setGuide(target,visible=true){guideTarget=target;guide.visible=!!target&&visible;guideStones.visible=guide.visible;if(target)guide.position.set(target.x,target.groundY??0,target.z??target.y);}
 function dispose(){woodgrain.map.dispose();woodgrain.bumpMap.dispose();stream.dispose();seasonField.dispose();scene.remove(group);group.traverse(o=>{o.geometry?.dispose();o.customDepthMaterial?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});for(const detail of [...thresholdMaps,...sillSnowMaps])detail.dispose();groundTexture.dispose();groundNormal.dispose();groundRoughness.dispose();leafTexture.dispose();contactTexture.dispose();}
 const plantedMemory=createMemoryKeepsake();plantedMemory.group.position.set(FINAL_TREE.x+.85,.04,FINAL_TREE.z+.8);plantedMemory.group.visible=false;group.add(plantedMemory.group);
 const autumn=leafFall(group,seasonal,relief,isWater);
 const naturalize=livingVerge(group,pathCurve,RUIN_ROOMS,CHAPTERS,relief,(x,z)=>
  bankDistance(x,z)>6.75&&!inShortcut(x,z,1.5)&&!clearance(x,z,.24,.24,-.08,.62)
  &&!NODES.some(n=>Math.hypot(x-n.x,z-n.z)<1.43)
  &&!isWater(x,z)&&!isCryptStairs({x,z})&&!ruinWallAt({x,z}));
 forestMargins(RUIN_ROOMS,walkRibbon,(x,z)=>bankDistance(x,z)>6.85&&!inShortcut(x,z,1.5)&&
   !treeClearance(x,z,.64,.64,-.12,.64)&&!NODES.some(n=>Math.hypot(x-n.x,z-n.z)<2.5),relief,instance);
 await stage('Preparing the four seasons…');
 const seasonField=createSeasonSurfaceField();seasonField.attach(group);verge.bindWind();
 // Keep the flower shaders in the initial compile, outside the first root cast.
 regrowth.prepare();
 const surfaceTargets=[];group.traverse(o=>{if(!o.isMesh||!o.visible)return;const materials=Array.isArray(o.material)?o.material:[o.material];if(materials.some(m=>m&&m.visible!==false))surfaceTargets.push(o);});
 const countRendered=items=>items.reduce((count,p)=>count+Number(!rejectedShorePlants.has(p)),0);
 const forestStats=Object.freeze({treeSites:planted.length,shoreRocks:shoreRocks.length,keeperRepairs:3,keeperRivets:12,heartwoodGrowthVisual:true,localEvergreenSilhouette:true,heartwoodTrunk:true,heartwoodButtressRoots:8,heartwoodForks:2,heartwoodX:heartwoodCenter.x,heartwoodZ:heartwoodCenter.z,heartwoodRepairHeight:1.65,shortcutCleared:true,shortcutRouteSamples:shortcutRibbon.length,shortcutClearRadius:5.5,shoreTreeCandidates:trees.length+firs.length+trunks.length+farTrees.length+farFirs.length+saplings.length,originalTreeInstances:countRendered(trees)+countRendered(firs)+countRendered(trunks),addedBackgroundTrees:countRendered(farTrees)+countRendered(farFirs),backgroundTrees:countRendered(farTrees)+countRendered(farFirs),backgroundBroadleaf:countRendered(farTrees),backgroundFirs:countRendered(farFirs),backgroundLayers:4,backgroundBands:Object.freeze(['north z112..204','south z-85..-38','west x-62..-13','east x88..153']),mediumSaplings:countRendered(saplings),ecologicalGrassPatches:true,bentNarrowGrass:true,paintedLeafGeometry:true,scannedAlphaLeafCardsRemoved:true,canopyLeafFans:countRendered(crowns),understoreyClusters:countRendered(shrubs),scannedTutorialRocks:true,tutorialScannedRocks:true,tutorialRockCount:tutorialStones.length,shoreScannedRocks:rockPositions.length,sourceScannedAssets:Object.freeze(['tree_small_02','fir_sapling','rock_moss_set_01','Lantern_01']),geometryLayout:'Existing scan geometry preserved; compact route3.5m and station6m/target4m exclusions; no mesh physics added'});
 return {warmReflection:crypt.warmReflection,wakeForest:regrowth.answer,cryptGateBlocked:crypt.gateBlocked,rootTargets:fifth.targets,drinkingHollowPresentation:drinkingStone.status,memoryPresentation:()=>({garden:bellGarden.memoryPresentation(),tree:plantedMemory.status()}),chapterLandmarkStats:chapterLandmarks.stats,chapterLandmarkPresentation:chapterLandmarks.presentation,leftLanternPresentation:()=>({visible:leftLantern.visible,x:FINAL_TREE.x-.72,y:.855,z:FINAL_TREE.z+1.08}),heartwoodPayoff:chapterLandmarks.heartwoodPayoff,riverCrossingStats:crossingScenery.stats,seasonField,surfaceTargets,seasonColors:()=>seasonal.flatMap(b=>b.positions.map((p,i)=>{const c=new THREE.Color();b.mesh.getColorAt(i,c);return {x:p.x,z:p.z,color:c.getHex()};})).concat(dressing.colorSamples()),guideVisible:()=>guide.visible,artStats,canWalk,overlapsRuinWater,flushFields(renderer,camera){updateSurfaceDetail(camera.position);seasonField.flush(renderer);stream.flush(renderer);},consumeShadowUpdate(){if(inVault)return false;const value=pendingShadow;pendingShadow=false;return value;},canalTargets:ruins.canalTargets,canalProbe:ruins.canalProbe,finalTreeTargets,finalTreePresentation:()=>({grown:heartwoodGrowth>.99,growth:heartwoodGrowth,season:heartwoodSeason,x:heartwoodCenter.x,z:heartwoodCenter.z}),seasonProbe:(point)=>seasonal.flatMap(b=>b.positions.map((p,i)=>({x:p.x,z:p.z,season:p.localSeason??0,leaf:b.leaves,evergreen:b.evergreen}))).filter(p=>Math.hypot(p.x-point.x,p.z-point.z)<8),waterRestoration:ruins.waterRestoration,bellTargets:bellGarden.targets,bellStats:bellGarden.stats,bellPresentation:bellGarden.presentation,ruinStats:ruins.stats,cryptBeam:[...crypt.targets,...crypt.occluders],cryptTargets:crypt.targets,cryptStats:crypt.stats,cryptOpening:()=>crypt.openingUniform.value,occluderMeshes:[...(ruins.occluders||[]),...chapterLandmarks.occluders,...bellGarden.occluders,heartTrunk,...crypt.occluders,...(paving?[paving]:[])],waterMeshes,floraMeshes,puzzleMeshes,update,setGuide,lantern,groundHeight,applySeason,restoreSeasons,dispose,forestStats};
}

