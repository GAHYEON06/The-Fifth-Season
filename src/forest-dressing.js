import * as THREE from 'three';
import {riverX,RIVER_HALF_WIDTH} from './core.js';

/** Original understory around existing scanned outcrops. Root supplies all navigation exclusions. */
export function createForestDressing({rockParts=[],rng=Math.random,avoid=()=>false,plantAvoid=avoid}={}){
 const group=new THREE.Group();group.name='Lanternwood foreground dressing';const colliders=[];const dummy=new THREE.Object3D();let batchCount=0;
 const stoneItems=[[],[],[]],ferns=[],broadleaf=[],litter=[],twigs=[],plantBatches=[],transitions=[];
 const candidates=[{x:-3,z:20},{x:0,z:34},{x:2,z:42},{x:29,z:18},{x:39,z:18},{x:46,z:25},{x:43,z:35},{x:-4,z:28},{x:31,z:44},{x:47,z:44}];
 const allowed=(x,z,r=0)=>{if(avoid(x,z))return false;if(r)for(let i=0;i<8;i++){const a=i*Math.PI/4;if(avoid(x+Math.cos(a)*r,z+Math.sin(a)*r))return false;}return true;};
 const stoneVariants=[0,2,4].map(i=>rockParts[i%Math.max(1,rockParts.length)]).filter(Boolean).map(part=>{const geometry=part.geometry.clone();geometry.computeBoundingBox();const b=geometry.boundingBox,size=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),scale=.82/Math.max(.05,size.y);geometry.translate(-c.x,-b.min.y,-c.z);geometry.scale(scale,scale,scale);geometry.computeBoundingBox();const extent=geometry.boundingBox.getSize(new THREE.Vector3());return {geometry,material:part.material.clone(),radius:Math.max(extent.x,extent.z)*.5};});
 const clusters=[];
 for(const seed of stoneVariants.length?candidates:[]){if(!allowed(seed.x,seed.z,.45))continue;let accepted=0;for(let j=0;j<3;j++){const variant=j%Math.max(1,stoneVariants.length),s=.8+rng()*1.2,a=j*2.399+rng(),offset=j?1+rng():0,x=seed.x+Math.cos(a)*offset,z=seed.z+Math.sin(a)*offset,r=stoneVariants[variant]?.radius*s*1.15||.7*s;if(!allowed(x,z,r))continue;const item={x,y:-.12-rng()*.19,z,s,a:rng()*6.28,sx:.85+rng()*.3,sy:.8+rng()*.22,sz:.85+rng()*.3,tint:.9+rng()*.13};stoneItems[variant].push(item);if(.82*s*item.sy+item.y>.7)colliders.push({x,z,radius:r*.86});accepted++;}if(accepted)clusters.push(seed);}
 // Hand-placed areas can be heavily excluded; vegetation still fills accepted soft margins.
 const plantSeeds=[...(clusters.length?clusters:candidates.filter(p=>allowed(p.x,p.z))),{x:5.3,z:24.3},{x:3.8,z:32.5},{x:11.6,z:19.4},{x:30,z:33}];
 const barePatches=[{x:7.6,z:27.8,rx:2.9,rz:2.0},{x:10.5,z:31.4,rx:2.6,rz:2.3},{x:2.4,z:19,rx:2.4,rz:3.0},{x:33,z:27,rx:2.0,rz:2.5}];
 function habitat(x,z){if(barePatches.some(p=>((x-p.x)/p.rx)**2+((z-p.z)/p.rz)**2<1))return 0;const bank=Math.exp(-Math.pow((Math.abs(x-riverX(z))-7.2)/2.7,2));let rock=0;for(const c of clusters)rock=Math.max(rock,Math.exp(-Math.pow((Math.hypot(x-c.x,z-c.z)-1.3)/1.9,2)));const patch=.5+.5*Math.sin(x*.63+Math.sin(z*.41))*Math.cos(z*.37+x*.14);return Math.min(.95,(.12+.62*bank+.68*rock)*(.3+patch*.8));}
 for(let attempt=0;attempt<1800&&ferns.length<165;attempt++){const p=plantSeeds[attempt%Math.max(1,plantSeeds.length)];if(!p)break;const a=rng()*6.28,r=.35+Math.pow(rng(),.8)*3.2,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r*.72;if(x<-6||x>49||z<14||z>48||plantAvoid(x,z)||rng()>habitat(x,z)||ferns.some(p=>Math.hypot(p.x-x,p.z-z)<.25))continue;ferns.push({x,y:.005,z,s:.40+rng()*.64,sx:.8+rng()*.35,sy:.75+rng()*.45,sz:.8+rng()*.35,rx:(rng()-.5)*.16,rz:(rng()-.5)*.20,a:rng()*6.28,tint:.78+rng()*.35});}
 for(let attempt=0;attempt<700&&broadleaf.length<58;attempt++){const p=plantSeeds[attempt%Math.max(1,plantSeeds.length)];if(!p)break;const a=rng()*6.28,r=.3+Math.pow(rng(),.7)*2.6,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r*.68;if(x<-6||x>49||z<14||z>48||plantAvoid(x,z)||rng()>habitat(x,z)*.8)continue;broadleaf.push({x,y:.002,z,s:.4+rng()*.7,sy:.7+rng()*.5,rx:(rng()-.5)*.3,rz:(rng()-.5)*.3,a:rng()*6.28,tint:.77+rng()*.32});}
 for(let attempt=0;attempt<1400&&litter.length<170;attempt++){const seed=plantSeeds[attempt%Math.max(1,plantSeeds.length)];if(!seed)break;const x=seed.x+(rng()-.5)*6,z=seed.z+(rng()-.5)*5;if(!allowed(x,z,.04)||rng()>.25+habitat(x,z)*.65)continue;litter.push({x,y:.005+rng()*.004,z,s:.08+rng()*.12,a:rng()*6.28,tint:.67+rng()*.40});if(attempt%9===0){const twig={x,y:.022,z,s:.20+rng()*.45,a:rng()*6.28,tint:.8+rng()*.25};const radius=twig.s*.56;if(allowed(x,z,radius)&&Math.abs(x-riverX(z))>RIVER_HALF_WIDTH+radius*1.1+.12)twigs.push(twig);}}
 function geometryFrom(points){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geometry.computeVertexNormals();return geometry;}
 // A ridge curves each lance-shaped leaflet, so it reads as foliage rather than a flat rectangle.
 function leaflet(out,base,tip,width){const dir=new THREE.Vector3().subVectors(tip,base),side=new THREE.Vector3(-dir.z,0,dir.x).normalize();let prevL=base.clone(),prevR=base.clone();for(let j=1;j<=6;j++){const t=j/6,center=base.clone().lerp(tip,t);center.y+=Math.sin(t*Math.PI)*Math.min(.075,dir.length()*.16);center.addScaledVector(side,Math.sin(t*Math.PI)*dir.length()*.055);const w=Math.pow(Math.sin(t*Math.PI),1.45)*width,l=center.clone().addScaledVector(side,w),r=center.clone().addScaledVector(side,-w);for(const p of [prevL,l,prevR,prevR,l,r])out.push(p.x,p.y,p.z);prevL=l;prevR=r;}}
 // Ground leaves have a veined ridge, twisted halves and slightly unequal margins.
 // Vertex colours modulate the seasonal instance tint, including on a folded underside.
 function groundBlade(points,colours,base,tip,width,twist){
  const axis=tip.clone().sub(base),side=new THREE.Vector3(-axis.z,0,axis.x).normalize();
  let previous=null;
  for(let j=0;j<=4;j++){
   const t=j/4, arch=Math.sin(Math.PI*t),w=width*Math.pow(arch,.82);
   const mid=base.clone().lerp(tip,t);
   mid.y+=arch*axis.length()*.10;
   mid.addScaledVector(side,twist*t*t*width*.40);
   const left=mid.clone().addScaledVector(side,w*(1+.13*t));
   const right=mid.clone().addScaledVector(side,-w*(.90+.09*arch));
   left.y-=w*(.22+.35*twist*t);right.y-=w*(.42-.25*twist*t);
   const row=[left,mid,right];
   if(previous)for(const [from,col] of [[0,0],[1,1],[0,1],[0,0],[1,0],[1,1],[0,1],[1,2],[0,2],[0,1],[1,1],[1,2]]){
    const p=(from?row:previous)[col];points.push(p.x,p.y,p.z);
    const shade=col===1?1.03:col===0?.79:.66;colours.push(shade*.96,shade,shade*.88);
   }
   previous=row;
  }
 }
 function groundGeometry(points,colours){
  const geo=geometryFrom(points);geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));return geo;
 }
 const fernPoints=[],fernColours=[];
 const fronds=[{a:-.82,length:.62,height:.41},{a:.18,length:.83,height:.54},{a:1.27,length:.55,height:.36},{a:2.65,length:.70,height:.45}];
 for(const f of fronds){
  const dx=Math.cos(f.a),dz=Math.sin(f.a);
  const stem=t=>new THREE.Vector3(dx*t*f.length,Math.sin(t*Math.PI*.88)*f.height,dz*t*f.length);
  let last=stem(0);
  for(let j=1;j<=10;j++){
   const t=j/10,base=stem(t),w=.0038*(1-t*.72);
   for(const [point,offset] of [[last,-w],[last,w],[base,w],[last,-w],[base,w],[base,-w]]){
    fernPoints.push(point.x-dz*offset,point.y,point.z+dx*offset);fernColours.push(.68,.84,.50);
   }
   last=base;
   for(const sign of [-1,1]){
    const length=(1-t)*.16+.012;
    const tip=base.clone().add(new THREE.Vector3(-dz*sign*length+dx*.04,-.015,dx*sign*length+dz*.04));
    groundBlade(fernPoints,fernColours,base,tip,length*.17,sign*(.28+.56*t));
   }
  }
 }
 const broadPoints=[],broadColours=[];
 for(let sprig=0;sprig<4;sprig++){
  const a=sprig*2.4+.16,length=.19+.032*sprig,height=.28+.044*(sprig%3);
  const direction=new THREE.Vector3(Math.cos(a)*length,height,Math.sin(a)*length);
  for(let pair=0;pair<4;pair++){
   const t=.19+pair*.19,base=direction.clone().multiplyScalar(t);
   for(const sign of [-1,1]){
    const angle=a+sign*(.93-.11*pair),reach=.092-.009*pair;
    const tip=base.clone().add(new THREE.Vector3(Math.cos(angle)*reach,.049-.004*pair,Math.sin(angle)*reach));
    groundBlade(broadPoints,broadColours,base,tip,.021-.002*pair,sign*.71);
   }
  }
  // Narrow tapered stalk joins all four leaf pairs to the soil.
  groundBlade(broadPoints,broadColours,new THREE.Vector3(),direction,.004,0);
 }
 // A fallen leaf curls up at its dry edges. The underside rests on the
 // forest floor, so its silhouette stays attached when seen across the bank.
 const litterGeometry=new THREE.BufferGeometry();
 const litterPoints=[],litterColours=[],litterIndices=[];
 const margin=[0,.43,.79,1,.90,.79,.64,.33,0];
 for(let row=0;row<margin.length;row++){
  const t=row/(margin.length-1),x=t-.47,bend=Math.sin(t*Math.PI)*.04;
  for(let col=0;col<5;col++){
   const side=(col-2)/2,width=margin[row]*(side<0?.21:.17);
   const curled=.018+.077*side*side*margin[row]+.09*t*t*t*t;
   litterPoints.push(x,curled+side*t*.028,bend+side*width);
   const vein=col===2,edge=col===0||col===4;
   litterColours.push(vein?.72:edge?.41:.60,vein?.47:edge?.27:.34,vein?.22:edge?.14:.16);
   if(row&&col){const i=row*5+col;litterIndices.push(i-6,i-5,i,i-6,i,i-1);}
  }
 }
 litterGeometry.setAttribute('position',new THREE.Float32BufferAttribute(litterPoints,3));
 litterGeometry.setAttribute('color',new THREE.Float32BufferAttribute(litterColours,3));
 litterGeometry.setIndex(litterIndices);litterGeometry.computeVertexNormals();
 const fernMat=new THREE.MeshStandardMaterial({color:0x8eab78,vertexColors:true,roughness:.93,emissive:0x31492d,emissiveIntensity:.16,side:THREE.DoubleSide});
 const broadMat=new THREE.MeshStandardMaterial({color:0x7f995e,vertexColors:true,roughness:.87,emissive:0x304326,emissiveIntensity:.14,side:THREE.DoubleSide});
 const litterMat=new THREE.MeshStandardMaterial({color:0xb99c72,vertexColors:true,roughness:.94,side:THREE.DoubleSide});
 function instanced(geometry,material,items,name,cast=false,split=true){
  if(!items.length)return;
  // Keep nearby fronds detailed without submitting a whole valley of plants
  // whenever a single leaf is in the camera frustum.
  if(split && !cast && (geometry.index||geometry.attributes.position).count*items.length>145000){
   const cells=new Map();
   for(const p of items){
    const key=Math.floor(p.x/17)+','+Math.floor(p.z/17);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(p);
   }
   for(const patch of cells.values())instanced(geometry,material,patch,name,cast,false);
   return;
  }
  const batch=new THREE.InstancedMesh(geometry,material,items.length);batch.name=name;items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx||0,p.a,p.rz||0);dummy.scale.set(p.s*(p.sx||1),p.s*(p.sy||1),p.s*(p.sz||1));dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,new THREE.Color().setScalar(p.tint||1));});batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;batch.receiveShadow=true;batch.castShadow=cast;group.add(batch);batchCount++;if(!cast)plantBatches.push({batch,items});}
 // Placement excludes the higher trail ribbon. These dry leaves and twigs
 // lie directly on the soil plane at -0.045 m.
 for(const item of litter)item.y=-.044;
 for(const twig of twigs)twig.y=-.044+twig.s*.022;
 stoneVariants.forEach((p,i)=>{p.material.roughness=.95;instanced(p.geometry,p.material,stoneItems[i],'Scanned foreground outcrops',true);});instanced(groundGeometry(fernPoints,fernColours),fernMat,ferns,'Original pinnate ferns');instanced(groundGeometry(broadPoints,broadColours),broadMat,broadleaf,'Broadleaf understory');instanced(litterGeometry,litterMat,litter,'Scattered fallen leaves');
 const twigCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.5,0,-.05),new THREE.Vector3(0,.025,.02),new THREE.Vector3(.5,0,.13)]);instanced(new THREE.TubeGeometry(twigCurve,5,.022,4,false),new THREE.MeshStandardMaterial({color:0x675d48,roughness:1}),twigs,'Small fallen twigs');
 // Water returning to the old channel wakes a small bank of pale woodland flowers.
 const riparianFlowers=[];for(let i=0;i<72;i++){const x=28+rng()*10,z=33+rng()*16;if(plantAvoid(x,z))continue;riparianFlowers.push({x,y:.09,z,s:.5+rng()*.35,a:rng()*6.28,tint:.9+rng()*.15});}
 const flowerPoints=[];for(let i=0;i<5;i++){const a=i*1.257;leaflet(flowerPoints,new THREE.Vector3(0,.12,0),new THREE.Vector3(Math.cos(a)*.16,.14,Math.sin(a)*.16),.06);}const flowerMesh=new THREE.InstancedMesh(geometryFrom(flowerPoints),new THREE.MeshStandardMaterial({color:0xe7dcb5,roughness:.9,emissive:0x615b35,emissiveIntensity:.1,side:THREE.DoubleSide}),riparianFlowers.length);flowerMesh.name='Water-restored woodland flowers';riparianFlowers.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx||0,p.a,p.rz||0);dummy.scale.setScalar(p.s);dummy.updateMatrix();flowerMesh.setMatrixAt(i,dummy.matrix);});flowerMesh.visible=false;flowerMesh.receiveShadow=true;group.add(flowerMesh);batchCount++;
 // Original copper-veined woodland iris: three falling petals, three upright standards,
 // sword-like leaves and a saffron throat, clustered in deliberate foreground pockets.
 const irisStems=[],irisLeaves=[],irisPetals=[],irisGold=[],irisSeeds=[{x:5.2,z:25.5},{x:10.8,z:21.8},{x:5.7,z:32.5},{x:31,z:32},{x:33,z:42}];
 for(const [index,seed]of irisSeeds.entries())for(let i=0;i<[7,4,9,5,6][index];i++){const x=seed.x+(rng()+rng()-1)*1.35,z=seed.z+(rng()+rng()-1)*.72;if(plantAvoid(x,z)||habitat(x,z)<.12)continue;const item={x,y:.004,z,s:.55+rng()*.6,sy:.72+rng()*.48,sx:.83+rng()*.25,sz:.83+rng()*.25,rx:(rng()-.5)*.24,rz:(rng()-.5)*.2,a:rng()*6.28,tint:.8+rng()*.25};irisStems.push(item);irisLeaves.push({...item});irisPetals.push({...item});irisGold.push({...item});}
 const irisLeafPoints=[];for(let i=0;i<4;i++){const a=[-.5,.2,1.5,2.7][i],base=new THREE.Vector3(i*.008,0,0),tip=new THREE.Vector3(Math.cos(a)*(.12+i*.035),.40+(i%3)*.09,Math.sin(a)*(.12+i*.035));leaflet(irisLeafPoints,base,tip,.016);}
 const irisPetalPoints=[];for(let i=0;i<3;i++){const a=i*Math.PI*2/3;for(const upright of[false,true]){for(let j=0;j<7;j++){const t0=j/7,t1=(j+1)/7;const point=(t,side)=>{const radius=upright?.035+t*.08:.025+t*.19,width=Math.sin(t*Math.PI)*(.037+(upright?0:.014))*side,y=upright?.59+t*.19:.59+.08*Math.sin(t*Math.PI)-t*t*.11;return new THREE.Vector3(Math.cos(a)*radius-Math.sin(a)*width,y,Math.sin(a)*radius+Math.cos(a)*width);};for(const p of[point(t0,-1),point(t1,-1),point(t0,1),point(t0,1),point(t1,-1),point(t1,1)])irisPetalPoints.push(p.x,p.y,p.z);}}}
 const stemCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.015,.28,.01),new THREE.Vector3(0,.61,0)]);
 instanced(new THREE.TubeGeometry(stemCurve,5,.012,4,false),new THREE.MeshStandardMaterial({color:0x6b8151,roughness:1}),irisStems,'Woodland iris stems');instanced(geometryFrom(irisLeafPoints),new THREE.MeshStandardMaterial({color:0x738f65,roughness:.9,side:THREE.DoubleSide}),irisLeaves,'Sword leaves of woodland iris');instanced(geometryFrom(irisPetalPoints),new THREE.MeshStandardMaterial({color:0x8b82b1,roughness:.86,side:THREE.DoubleSide,emissive:0x4c4266,emissiveIntensity:.14}),irisPetals,'Original three-fold woodland iris');
 const throatGeo=new THREE.SphereGeometry(.028,7,5);throatGeo.scale(1,.5,1);throatGeo.translate(0,.607,0);instanced(throatGeo,new THREE.MeshStandardMaterial({color:0xc9aa61,roughness:.85}),irisGold,'Iris saffron throats');
 const seasonalColors=[0xb0c49a,0x799e6c,0xc7a16c,0xb5beb2];
 function applySeason(point,season,radius,instant=false){
  for(const b of plantBatches)b.items.forEach((p,i)=>{
   if(Math.hypot(p.x-point.x,p.z-(point.z??point.y))>=radius)return;
   const iris=/iris/i.test(b.batch.name),petals=/three-fold|throat/i.test(b.batch.name),coverage=iris?(petals?[1,.9,.25,.035][season]:[1,1,.8,.45][season]):1;
   b.coverages??=[];const prior=transitions.find(t=>t.batch===b.batch&&t.index===i),target=new THREE.Color(seasonalColors[season]).multiplyScalar(p.tint||1);
   if(prior){prior.target=target;prior.targetCoverage=coverage;prior.instant=instant;}
   else transitions.push({batch:b.batch,index:i,target,coverage:b.coverages[i]??1,targetCoverage:coverage,iris,p,b,instant});
  });if(instant)update(0);
 }
 function update(dt,state={}){
  flowerMesh.visible=!!state.cryptWaterRestored;
  for(let i=transitions.length-1;i>=0;i--){const t=transitions[i],c=new THREE.Color(),alpha=t.instant?1:1-Math.exp(-Math.max(0,dt)*4.0);t.batch.getColorAt(t.index,c);c.lerp(t.target,alpha);t.coverage=THREE.MathUtils.lerp(t.coverage,t.targetCoverage,alpha);t.batch.setColorAt(t.index,c);t.batch.instanceColor.needsUpdate=true;
   if(t.iris){const p=t.p;dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx||0,p.a,p.rz||0);dummy.scale.set((p.s||1)*(p.sx||1)*t.coverage,(p.s||1)*(p.sy||1)*t.coverage,(p.s||1)*(p.sz||1)*t.coverage);dummy.updateMatrix();t.batch.setMatrixAt(t.index,dummy.matrix);t.batch.instanceMatrix.needsUpdate=true;t.b.coverages[t.index]=t.coverage;}
   if(t.instant||((c.r-t.target.r)**2+(c.g-t.target.g)**2+(c.b-t.target.b)**2)<.00001&&Math.abs(t.coverage-t.targetCoverage)<.001)transitions.splice(i,1);
  }
 }
 function colorSamples(){return plantBatches.flatMap(b=>b.items.map((p,i)=>{const c=new THREE.Color();b.batch.getColorAt(i,c);return {x:p.x,z:p.z,color:c.getHex()};}));}
 const stats=Object.freeze({ecologicalClustering:true,bareGroundPockets:barePatches.length,asymmetricFernFronds:true,narrowCurvedLeaves:true,originalIrisClumps:irisStems.length,originalIrisPetalForm:true,readableFernPinnae:true,waterRestorationFlowers:riparianFlowers.length,scannedOutcropClusters:clusters.length,scannedBoulders:stoneItems.reduce((n,a)=>n+a.length,0),fernClumps:ferns.length,broadleafClumps:broadleaf.length,fallenLeaves:litter.length,fallenTwigs:twigs.length,blockingBoulders:colliders.length,drawBatches:batchCount,area:Object.freeze({minX:-6,maxX:49,minZ:14,maxZ:48}),source:'Original pinnate fern and understory geometry; supplied CC0 scanned rock geometry/materials; no new downloads'});
 return {group,stats,colliders,applySeason,update,colorSamples};
}
