import * as T from 'three';

// Branch endpoints define the flower clusters, so the bloom follows the tree
// as the sapling grows. Use one draw for leaves and one for hanging lights.
export function createLanternBloom(parent,branch){
 let seed=8861;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const V=T.Vector3, dummy=new T.Object3D();
 // A folded blade with a lifted tip instead of a solid faceted diamond.
 const blade=new T.BufferGeometry();
 blade.setAttribute('position',new T.Float32BufferAttribute([
  0,0,-1, -.64,.92,-.36, 0,1.62,-.18, .64,.92,-.36,
  -.48,.16,.47, 0,1.08,.48, .48,.16,.47, 0,-.56,1
 ],3));
 blade.setIndex([0,1,2,0,2,3,1,4,2,4,5,2,2,5,3,5,6,3,4,7,5,5,7,6]);
 blade.computeVertexNormals();
 const breeze={value:0};
 const foliage=new T.InstancedMesh(blade,new T.MeshStandardMaterial({
  side:T.DoubleSide,
  roughness:.84,emissive:0xff9e54,emissiveIntensity:.035
 }),16*9*105);
 foliage.material.onBeforeCompile=shader=>{
  shader.uniforms.breeze=breeze;
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 at=instanceMatrix[3].xyz;
   float wind=sin(breeze*1.3+at.x*.72+at.z*.51)+.36*sin(breeze*2.3+at.y*2.);
   transformed.y+=wind*(.38+.54*position.z);
  `);
 };
 const lights=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xffdf90}),16*9);
 const colors=[0xffc650,0x9b5423,0xffedb4,0xf3a36b,0x839743,0xd87529];
 let leaf=0,light=0;
 for(let j=0;j<16;j++){
  const a=j*2.399,y=4.9+j*.48,reach=7.35-Math.abs(j-6)*.57;
  const radial=(angle,r,h)=>new V(Math.cos(angle)*r,h,Math.sin(angle)*r);
  const base=new V(j%2?1:-1,0,0).multiplyScalar(Math.max(0,y-5)*.235);
  const tip=radial(a,reach,y+2.9);
  branch([base.clone().setY(y),radial(a-.16,reach*.44,y+1.3),radial(a+.04,reach*.83,y+1.9),tip],.19,'Flowering limb');
  for(let k=0;k<9;k++){
   const p=tip.clone().add(radial(k*2.4,rand()*2.22,rand()*1.44-.61));
   const tint=colors[Math.floor(rand()*colors.length)];
   for(let l=0;l<105;l++){
    const t=rand()*Math.PI*2,d=Math.sqrt(rand());
    dummy.position.copy(p).add(radial(t,d*1.45,(rand()-.55)*1.36-.49*d*d));
    dummy.rotation.set(rand()*.9,t,rand()-.5);
    dummy.scale.set(.11+.16*rand(),.041,.14+.14*rand());dummy.updateMatrix();
    foliage.setMatrixAt(leaf,dummy.matrix);foliage.setColorAt(leaf++,new T.Color(tint).multiplyScalar(.57+rand()*.85));
   }
   dummy.position.copy(p);dummy.position.y-=1.1+rand();
   dummy.scale.setScalar(.024+.044*rand());dummy.updateMatrix();
   lights.setMatrixAt(light++,dummy.matrix);
  }
 }
 foliage.name='The fifth bloom';lights.name='Lantern seeds';
 parent.add(foliage,lights);
 const count=180,coords=new Float32Array(count*3);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(coords,3));
 const sparks=new T.Points(geo,new T.PointsMaterial({size:.078,color:0xffcd6c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 sparks.frustumCulled=false;parent.add(sparks);
 const amber=new T.Color(0xffcc68),river=new T.Color(0x72efdc);
 // Warm drifting leaves link the lantern at ground level to the canopy.
 const petals=new T.InstancedMesh(blade,foliage.material.clone(),96);
 petals.frustumCulled=false;
 for(let i=0;i<petals.count;i++)petals.setColorAt(i,new T.Color(colors[i%colors.length]));
 parent.add(petals);
 sparks.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.a*=1.-smoothstep(.05,.49,length(gl_PointCoord-.5));
  `);
 };
 let phase=0;
 return (dt,s)=>{
  breeze.value+=dt;
  petals.visible=!!s.completed;
  const bloom=s.completed||s.heartwoodSeason===0;
  foliage.visible=bloom;lights.visible=sparks.visible=!!s.completed;
  if(!s.completed){phase=0;foliage.material.emissiveIntensity=.035;return;}
  phase+=dt;
  sparks.material.color.copy(s.cryptWaterRestored?river:amber).lerp(amber,T.MathUtils.smoothstep(phase,2.4,6));
  sparks.material.size=.065+.042*Math.exp(-Math.pow(phase-3,2));
  foliage.material.emissiveIntensity=.025+.108*T.MathUtils.smoothstep(phase,2,7);
  for(let i=0;i<count;i++){
   const t=(i*.618+phase*.101)%1,a=i*2.4+phase*.52,r=1.38+t*(2.2+i%5);
   coords[3*i]=r*Math.cos(a);coords[3*i+1]=.55+t*14;coords[3*i+2]=r*Math.sin(a);
  }
  geo.attributes.position.needsUpdate=true;
  for(let i=0;i<petals.count;i++){
   const a=i*2.4,t=(phase*.107+i*.618)%1,r=2+i%5;
   dummy.position.set(r*Math.sin(a)+Math.sin(t*9+a),(.8-t)*11+1.98,r*Math.cos(a)+.65*Math.cos(t*13+a));
   dummy.scale.set(.09,.018,.136).multiplyScalar(Math.sin(t*Math.PI));
   dummy.rotation.set(t*9,a+t*5,Math.sin(t*15+a));
   dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);
  }
  petals.instanceMatrix.needsUpdate=true;
 };
}
