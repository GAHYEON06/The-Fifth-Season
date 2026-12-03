import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Original, node-local broken sill. Snow owns the occlusion; this ground layer never moves. */
export function createSillStones(node,{stoneMaterial,thresholdMaps=[]}={}){
 const group=new THREE.Group();group.name='Weathered stone revealed beneath the snow sill';
 const half=Math.max(.65,node.halfWidth??1.5),lean=((node.chapter??0)+(node.index??0))%2?-1:1;
 const material=stoneMaterial?.clone()||new THREE.MeshStandardMaterial({color:0x9ba096});material.vertexColors=true;material.metalness=0;material.roughness=.97;
 if(!material.normalMap&&thresholdMaps[1]){material.normalMap=thresholdMaps[1];material.normalScale.set(.26,.26);}if(!material.roughnessMap&&thresholdMaps[2])material.roughnessMap=thresholdMaps[2];
 const dryColor=material.color.clone(),wetColor=dryColor.clone().multiplyScalar(.74),stoneParts=[];let fragmentCount=0,gravelCount=0;
 // Chipped outlines are authored independently; there is no shared spherical pebble prototype.
 const outlines=[
  [[-.50,-.36],[-.14,-.51],[.31,-.43],[.50,-.14],[.39,.31],[.08,.47],[-.40,.30]],
  [[-.49,-.25],[-.32,-.49],[.21,-.44],[.50,-.07],[.31,.43],[-.18,.46],[-.46,.09]],
  [[-.48,-.39],[.04,-.50],[.49,-.22],[.42,.20],[.16,.43],[-.38,.39],[-.54,.04]]
 ];
 function fragment({x,z,width,depth,top,angle=0,variant=0,tone=1}){
  const outline=outlines[variant%outlines.length],positions=[],uv=[],colors=[];const n=outline.length,bottom=-.075,centerY=top*.97;
  const vertex=(px,py,pz,shade)=>{const xx=x+px*Math.cos(angle)-pz*Math.sin(angle),zz=z+px*Math.sin(angle)+pz*Math.cos(angle);positions.push(xx,py,zz);uv.push(xx*1.6,zz*1.6);colors.push(shade*.98,shade,shade*.97);};
  for(let i=0;i<n;i++){const a=outline[i],b=outline[(i+1)%n],ax=a[0]*width,az=a[1]*depth,bx=b[0]*width,bz=b[1]*depth,ha=top*(.79+(i%3)*.065),hb=top*(.79+((i+1)%3)*.065);
   // x/z winding is reversed for upward top normals.
   vertex(0,centerY,0,tone*1.04);vertex(bx,hb,bz,tone*.98);vertex(ax,ha,az,tone);
   vertex(ax,ha,az,tone*.86);vertex(bx,hb,bz,tone*.84);vertex(ax,bottom,az,tone*.80);
   vertex(bx,hb,bz,tone*.84);vertex(bx,bottom,bz,tone*.79);vertex(ax,bottom,az,tone*.80);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();stoneParts.push(geometry);
 }
 const edge=half*.84;
 // Substantial fragments are confined to the bank and jamb margins; the diagonal middle stays low.
 fragment({x:lean*edge,z:.38,width:half*.35,depth:.72,top:.22,angle:lean*.23,variant:0,tone:.94});fragmentCount++;
 fragment({x:lean*half*.83,z:-.34,width:half*.29,depth:.43,top:.135,angle:-.28,variant:1,tone:.87});fragmentCount++;
 fragment({x:-lean*edge,z:-.29,width:half*.30,depth:.52,top:.15,angle:.40,variant:2,tone:1.02});fragmentCount++;
 fragment({x:-half*.22,z:-.30,width:half*.50,depth:.42,top:.044,angle:-.18,variant:1,tone:.97});fragmentCount++;
 fragment({x:half*.12,z:.25,width:half*.37,depth:.39,top:.038,angle:.28,variant:2,tone:.92});fragmentCount++;
 const gravel=[[-.70,-.66,.13,.10,.036],[-.54,-.58,.09,.14,.025],[.72,.66,.11,.14,.042],[.62,.56,.075,.10,.029],[.82,-.05,.12,.08,.031],[-.77,.28,.085,.13,.033],[.34,-.53,.10,.075,.027],[-.09,.57,.075,.09,.024],[.52,.74,.055,.07,.018]];
 gravel.forEach((p,i)=>{fragment({x:p[0]*half,z:p[1],width:p[2],depth:p[3],top:p[4],angle:i*1.31,variant:i,tone:.80+(i%4)*.055});gravelCount++;});
 const geometry=mergeGeometries(stoneParts,false),stones=new THREE.Mesh(geometry,material);stones.name='Buried fractured sill stones and sparse angular gravel';stones.receiveShadow=true;group.add(stones);
 // One small forked twig is caught on the sheltered fragment, to give scale without littering the walk.
 const twigParts=[],twigY=.19;for(const points of[
  [[lean*(edge-.13),twigY,.19],[lean*edge,twigY+.015,.34],[lean*(edge+.08),twigY-.01,.53]],
  [[lean*edge,twigY+.015,.34],[lean*(edge-.09),twigY+.009,.42],[lean*(edge-.16),twigY-.006,.44]]
 ]){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(curve,5,.006,4,false);twigParts.push(g.toNonIndexed());}
 const twig=new THREE.Mesh(mergeGeometries(twigParts,false),new THREE.MeshStandardMaterial({color:0x66604c,roughness:1}));twig.name='Single small fork caught at the snow edge';twig.receiveShadow=true;group.add(twig);
 // A shallow, ragged seep follows the wind-scoured diagonal. It is beneath the snow, not a raised disc.
 const seamPositions=[],seamUV=[],seamIndices=[];for(let i=0;i<=9;i++){const t=i/9,z=-.72+t*1.43,x=half*(-.12+.28*(z/.89))+.055*Math.sin(i*1.9),width=.025+.025*(1+Math.sin(i*2.3));for(const sign of[-1,1]){seamPositions.push(x+sign*width,.006,z);seamUV.push((x+sign*width)*1.5,z*1.5);}if(i){const a=(i-1)*2;seamIndices.push(a,a+2,a+1,a+1,a+2,a+3);}}
 const seamGeometry=new THREE.BufferGeometry();seamGeometry.setAttribute('position',new THREE.Float32BufferAttribute(seamPositions,3));seamGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(seamUV,2));seamGeometry.setIndex(seamIndices);seamGeometry.computeVertexNormals();
 const soilMaterial=new THREE.MeshStandardMaterial({color:0x55594a,map:thresholdMaps[0]||null,roughness:1,side:THREE.DoubleSide}),soil=new THREE.Mesh(seamGeometry,soilMaterial);soil.name='Fine soil washed between exposed stones';soil.position.y=-.003;soil.receiveShadow=true;group.add(soil);
 const meltMaterial=new THREE.MeshStandardMaterial({color:0x79928f,roughness:.26,metalness:.08,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),melt=new THREE.Mesh(seamGeometry,meltMaterial);melt.name='Shallow meltwater in the sill seam';melt.visible=false;group.add(melt);
 // A low rotten sluice stop explains why warm-but-locked waterworks still bar the portal.
 let stopPlank=null;const mainPortal=Number.isInteger(node.index)&&node.index<2;
 if(mainPortal){
  const shape=new THREE.Shape();shape.moveTo(-half+.055,-.075);shape.lineTo(half-.055,-.069);shape.lineTo(half-.065,.052);shape.lineTo(half*.60,.066);shape.lineTo(half*.56,.040);shape.lineTo(half*.51,.063);shape.lineTo(.1,.075);shape.lineTo(-half*.28,.059);shape.lineTo(-half*.36,.039);shape.lineTo(-half*.40,.065);shape.lineTo(-half+.055,.055);shape.closePath();const plankGeometry=new THREE.ExtrudeGeometry(shape,{depth:.13,bevelEnabled:true,bevelSize:.004,bevelThickness:.003,bevelSegments:1,steps:1});plankGeometry.translate(0,0,-.065);
  const grainSize=64,grainPixels=new Uint8Array(grainSize*grainSize*4);for(let z=0;z<grainSize;z++)for(let x=0;x<grainSize;x++){const i=(z*grainSize+x)*4,grain=Math.sin(z*.94+Math.sin(x*.11)*.45)*5+((Math.imul(x+13,173)^Math.imul(z+29,389))&15)*.35;grainPixels[i]=99+grain;grainPixels[i+1]=88+grain;grainPixels[i+2]=66+grain;grainPixels[i+3]=255;}const grainTexture=new THREE.DataTexture(grainPixels,grainSize,grainSize);grainTexture.colorSpace=THREE.SRGBColorSpace;grainTexture.wrapS=grainTexture.wrapT=THREE.RepeatWrapping;grainTexture.repeat.set(2,.3);grainTexture.magFilter=THREE.LinearFilter;grainTexture.needsUpdate=true;
  stopPlank=new THREE.Mesh(plankGeometry,new THREE.MeshStandardMaterial({color:0xb9ac8e,map:grainTexture,roughness:.97}));stopPlank.name='Rotten sluice stop seated across the locked sill';stopPlank.position.set(0,.455,.16);stopPlank.receiveShadow=true;group.add(stopPlank);
  const grooveMaterial=material.clone();grooveMaterial.vertexColors=false;grooveMaterial.color.multiplyScalar(.80);const slotMaterial=new THREE.MeshStandardMaterial({color:0x363a30,roughness:1});for(const sign of[-1,1]){const x=sign*(half-.055);const slot=new THREE.Mesh(new THREE.BoxGeometry(.055,.55,.17),slotMaterial);slot.position.set(x,.275,.16);group.add(slot);for(const z of[.025,.295]){const cheek=new THREE.Mesh(new THREE.BoxGeometry(.12,.56,.075),grooveMaterial);cheek.position.set(x,.28,z);cheek.receiveShadow=true;group.add(cheek);}}
 }
 let wetness=0;group.userData.setWetness=(amount,openness=0)=>{wetness=THREE.MathUtils.clamp(Number.isFinite(amount)?amount:0,0,1);material.color.copy(dryColor).lerp(wetColor,wetness);material.roughness=THREE.MathUtils.lerp(.97,.69,wetness);meltMaterial.opacity=wetness*.58;melt.visible=wetness>.01;if(stopPlank){const open=THREE.MathUtils.clamp(Number.isFinite(openness)?openness:0,0,1);stopPlank.position.y=.455-open*.70;}};
 group.userData.getSillState=()=>({wetness,hasStopPlank:!!stopPlank,plankCenterY:stopPlank?.position.y??null,plankTop:stopPlank?stopPlank.position.y+.075:null,plankSunk:!!stopPlank&&stopPlank.position.y+.075<-.045});
 const normal=geometry.attributes.normal,position=geometry.attributes.position;let finiteNormals=true,normalMinimum=1,centerMaximum=-Infinity;for(let i=0;i<normal.count;i++){const length=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i));finiteNormals&&=Number.isFinite(length);normalMinimum=Math.min(normalMinimum,length);if(Math.abs(position.getX(i))<half*.57)centerMaximum=Math.max(centerMaximum,position.getY(i));}
 group.userData.sillStats=Object.freeze({mainPortalStopPlank:mainPortal,stopPlankClosedRange:Object.freeze([.38,.53]),stopPlankOpenTop:-.17,originalFracturedStones:fragmentCount,sparseGravel:gravelCount,singleForkedTwig:true,nodeLocalIdentity:true,centerClearHalfWidth:half*.57,centerMaxStoneHeight:Math.max(0,centerMaximum),edgeMaxStoneHeight:.22,physicalColliders:0,finiteNormals,minimumNormalLength:normalMinimum,hasMeltwaterSeam:true});
 return group;
}
