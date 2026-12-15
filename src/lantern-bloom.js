import * as T from 'three';

// Branch endpoints define the flower clusters, so the bloom follows the tree
// as the sapling grows. Use one draw for leaves and one for hanging lights.
export function createLanternBloom(parent,branch){
 let seed=8861;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const V=T.Vector3, dummy=new T.Object3D();
 const foliage=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({
  roughness:.84,emissive:0xff9e54,emissiveIntensity:.035
 }),16*9*105);
 const lights=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xffdf90}),16*9);
 const colors=[0xffcd73,0xb96431,0xffecba,0xf49a77,0x9ca549,0xe18831];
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
    dummy.scale.set(.11+.18*rand(),.043,.12+.12*rand());dummy.updateMatrix();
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
 let phase=0;
 return (dt,s)=>{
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
 };
}
