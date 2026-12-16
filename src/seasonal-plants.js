import * as THREE from 'three';

// One folded leaflet in an atlas, with a separate strip for the petiole.
// The notch is at the free tip. Three narrow bases meet on the living stem.
function sorrelAtlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ink=canvas.getContext('2d');
 ink.save();
 ink.beginPath();ink.moveTo(117,241);
 ink.bezierCurveTo(103,194,30,171,15,101);
 ink.bezierCurveTo(-1,28,74,-14,113,39);
 ink.quadraticCurveTo(119,56,125,36);
 ink.bezierCurveTo(173,-14,243,32,218,100);
 ink.bezierCurveTo(198,165,142,181,117,241);ink.closePath();
 ink.clip();
 const tone=ink.createLinearGradient(26,5,169,247);
 tone.addColorStop(0,'#739050');tone.addColorStop(.43,'#527643');tone.addColorStop(1,'#405c38');
 ink.fillStyle=tone;ink.fillRect(0,0,236,256);
 let grainSeed=883;
 const grain=()=>{grainSeed=(Math.imul(grainSeed,1664525)+1013904223)>>>0;return grainSeed/4294967296;};
 for(let i=0;i<2300;i++){
  const x=grain()*231,y=grain()*245;
  ink.fillStyle=i%3?'rgba(36,62,38,.10)':'rgba(196,193,112,.11)';
  ink.fillRect(x,y,1+grain()*2,.8+grain()*1.5);
 }
 ink.lineCap='round';
 for(const sign of [-1,1]){
  for(let i=0;i<7;i++){
   const y=207-i*23,span=Math.sin((i+.8)*.32)*87+8,tipY=y-25-i*2;
   ink.strokeStyle='rgba(179,188,113,.38)';ink.lineWidth=i%2?1.3:1.7;
   ink.beginPath();ink.moveTo(118,y);
   ink.quadraticCurveTo(118+sign*span*.50,y-8,118+sign*span,tipY);ink.stroke();
   ink.strokeStyle='rgba(150,166,100,.25)';ink.lineWidth=.8;
   ink.beginPath();ink.moveTo(118+sign*span*.53,y-13);
   ink.quadraticCurveTo(118+sign*span*.72,y-23,118+sign*span*.78,tipY-9);ink.stroke();
  }
 }
 ink.strokeStyle='rgba(179,184,117,.53)';ink.lineWidth=2.2;
 ink.beginPath();ink.moveTo(116,241);ink.quadraticCurveTo(122,150,118,49);ink.stroke();
 ink.restore();
 ink.fillStyle='#76835c';ink.fillRect(240,0,16,256);
 const atlas=new THREE.CanvasTexture(canvas);
 atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;return atlas;
}

function sorrelGeometry(){
 const positions=[],colors=[],uvs=[],indices=[];
 function vertex(p,shade,u,v){
  const id=positions.length/3;
  positions.push(p.x,p.y,p.z);colors.push(shade,shade,shade);uvs.push(u,v);
  return id;
 }
 // The lowest leaf curls down; the younger, inner leaf is tighter and higher.
 for(const [a,reach,h,blade,tilt] of [
  [.08,.127,.207,.084,-.09],[2.03,.097,.184,.074,.16],
  [4.43,.139,.235,.089,.07],[.91,.059,.132,.058,.29]
 ]){
  const outward=new THREE.Vector3(Math.cos(a),0,Math.sin(a));
  const side=new THREE.Vector3(-outward.z,0,outward.x);
  const head=outward.clone().multiplyScalar(reach).setY(h);
  const roots=[outward.clone().multiplyScalar(.012),
   outward.clone().multiplyScalar(reach*.31).setY(h*.62).addScaledVector(side,.011),head];
  const first=positions.length/3;
  for(let j=0;j<roots.length;j++){
   const radius=.0033-j*.00065;
   for(let k=0;k<3;k++){
    const angle=k*Math.PI*2/3;
    const pt=roots[j].clone().addScaledVector(outward,Math.cos(angle)*radius)
     .addScaledVector(side,Math.sin(angle)*radius);
    vertex(pt,.54+j*.18,.968,.5);
   }
   if(j)for(let k=0;k<3;k++){
    const lower=first+3*(j-1),upper=lower+3,n=(k+1)%3;
    indices.push(lower+k,upper+k,lower+n,lower+n,upper+k,upper+n);
   }
  }
  for(let leaf=0;leaf<3;leaf++){
   const angle=a+(leaf-1)*2.11,axis=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
   const wing=new THREE.Vector3(-axis.z,0,axis.x),base=positions.length/3;
   const length=blade*(1-.055*leaf),halfSpan=length*.44;
   for(const t of [0,.48,1]){
    const fold=.008*Math.sin(t*Math.PI*.9)+t*.001;
    for(const w of [-1,0,1]){
     const pt=head.clone().addScaledVector(axis,t*length-.003)
      .addScaledVector(wing,w*halfSpan*(.83+.17*t));
     pt.y+=length*(tilt*t+.18*Math.sin(Math.PI*t)) - Math.abs(w)*fold
      - .008*t*t + w*.003*(leaf-1)*t;
     vertex(pt,.85+.15*t,(117+w*113)/256,.025+t*.954);
    }
   }
   for(let r=0;r<2;r++)for(let k=0;k<2;k++){
    const v=base+3*r+k;
    indices.push(v,v+1,v+3,v+1,v+4,v+3);
   }
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);
 geometry.computeVertexNormals();return geometry;
}

export function createSorrelVerge(path,canGrow){
 const sites=[];
 let seed=19937;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<290;i++){
  const t=random(),bank=path.getPointAt(t),tangent=path.getTangentAt(t);
  const offset=(random()<.5?-1:1)*(1.38+random()*2.4);
  const ox=bank.x-tangent.z*offset,oz=bank.z+tangent.x*offset;
  for(let j=0;j<3;j++){
   const x=ox+(random()-.5)*.65,z=oz+(random()-.5)*.65;
   if(canGrow(x,z))sites.push({x,z,s:.65+random()*.73,a:random()*Math.PI*2});
  }
 }
 const material=new THREE.MeshStandardMaterial({map:sorrelAtlas(),vertexColors:true,
  side:THREE.DoubleSide,alphaTest:.36,alphaToCoverage:true,roughness:.77});
 material.userData.plantForm='sorrel';
 const mesh=new THREE.InstancedMesh(sorrelGeometry(),material,sites.length),dummy=new THREE.Object3D(),pigment=new THREE.Color();
 mesh.name='Wood sorrel along the forest verge';mesh.receiveShadow=true;
 sites.forEach((p,i)=>{
  const variation=.5+.5*Math.sin(p.a*31+p.z*.8);
  dummy.position.set(p.x,-.01,p.z);dummy.rotation.y=p.a;
  dummy.scale.set(p.s*(1.02+.15*variation),p.s*(.82+.30*variation),p.s);
  dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  mesh.setColorAt(i,pigment.setRGB(.84+variation*.16,.87+variation*.12,.78+variation*.18));
 });
 mesh.instanceMatrix.needsUpdate=true;return mesh;
}

// In each tuple the channels are spring, summer, autumn and winter. Width
// and height change independently: dry grasses slump, ivy draws back to its
// stalk, and litter becomes more conspicuous as the deciduous canopy thins.
const forms={
 wildflower:{width:[1,.18,.001,.001],height:[1,.42,.001,.001]},
 brush:{width:[.81,1.26,.69,.16],height:[.77,1.42,.51,.12]},
 rush:{width:[.68,1.35,.78,.14],height:[.57,1.62,.49,.055]},
 windfall:{width:[.001,.001,1.22,.25],height:[.001,.001,1,.23]},
 canopy:{width:[.79,1,.48,.018],height:[.79,1,.31,.018]},
 fir:{width:[.85,1,.73,.19],height:[.86,1,.69,.15]},
 herb:{width:[.66,1.06,.82,.41],height:[.64,1,.43,.15]},
 sorrel:{width:[.57,1,.76,.16],height:[.56,1,.36,.06]},
 blossom:{width:[.70,1,.34,.035],height:[.70,1,.34,.035]},
 ivy:{width:[.71,1,.53,.055],height:[.71,1,.51,.055]},
 litter:{width:[.40,.34,1,.76],height:[.40,.34,1,.76]}
};
export function plantForm(mesh,material){
 if(!mesh.isInstancedMesh)return null;
 const named=material.userData.plantForm;
 if(named)return named;
 if(material.name==='fir_sapling_twigs')return 'fir';
 if(mesh.geometry.hasAttribute('leafAnchor'))return 'canopy';
 if(mesh.name==='Jamb ivy')return 'ivy';
 if(mesh.name==='Scattered fallen leaves')return 'litter';
 if(mesh.name==='Water-restored woodland flowers'||/three-fold woodland iris|saffron throats/.test(mesh.name))return 'blossom';
 if(material.name==='Forest floor grass'||material.userData.seasonSurface==='foliage'
   ||/pinnate ferns|Broadleaf understory|Woodland iris stems|Sword leaves/.test(mesh.name))return 'herb';
 return null;
}
export function growthVertex(form,anchored){
 const {width,height}=forms[form],vec=values=>'vec4('+values.map(x=>x.toFixed(3)).join(',')+')';
 const anchor=anchored?'leafAnchor':form==='ivy'?'vec3(0.,.67,0.)':'vec3(0.)';
 return `
  vec3 plantAnchor=${anchor};
  vec3 anchorWorld=(modelMatrix*instanceMatrix*vec4(plantAnchor,1.)).xyz;
  vec3 plantUV=(anchorWorld-seasonOrigin)/seasonSpan;
  vec4 growth=vec4(0.);
  if(all(greaterThanEqual(anchorWorld,plantMin))&&all(lessThanEqual(anchorWorld,plantMax))
     &&all(greaterThanEqual(plantUV,vec3(0.)))&&all(lessThanEqual(plantUV,vec3(1.))))
    growth=texture(seasonVolume,plantUV);
  float affected=dot(growth,vec4(1.));
  if(affected>1.){growth/=affected;affected=1.;}
  float springWidth=${width[0].toFixed(3)},springHeight=${height[0].toFixed(3)};
  vec3 currentBlade=transformed-plantAnchor;
  ${anchored?'':'currentBlade*=vec3(springWidth,springHeight,springWidth);'}
  float newWidth=dot(growth,${vec(width)}),newHeight=dot(growth,${vec(height)});
  transformed=plantAnchor+(1.-affected)*currentBlade+(position-plantAnchor)*vec3(newWidth,newHeight,newWidth);
 `;
}
