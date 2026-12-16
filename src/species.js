import * as T from 'three';

// Three distinct branching habits. The same attachment coordinates drive
// both seasonal growth and the release of individual deciduous leaves.
export function speciesModel(species){
 const birch=species==='birch',pine=species==='pine';
 let seed=birch?325:pine?199:735;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const V=T.Vector3,offset=(p,a,r,h)=>p.clone().add(new V(Math.cos(a)*r,h,Math.sin(a)*r));
 const foliageSites=[];
 const wood=[],bark=[],faces=[],leaves=[],tints=[],anchors=[],triangles=[];
 const barkTone=new T.Color(birch?0xccc9b5:pine?0x64452f:0x594737);
 function limb(points,r,sides=5){
  const first=wood.length/3;
  let side=new V(1,0,0);
  for(let i=0;i<points.length;i++){
   const t=i/(points.length-1),p=points[i];
   const tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
   const cross=new V().crossVectors(tangent,side).normalize();side.crossVectors(cross,tangent).normalize();
   for(let j=0;j<sides;j++){
    const a=j*6.283185/sides,w=r*(1-.91*t)*(1+.08*Math.cos(j*7+i*.6));
    const v=p.clone().addScaledVector(side,w*Math.cos(a)).addScaledVector(cross,w*Math.sin(a));
    wood.push(...v.toArray());
    const shade=(.66+.38*rand())*(r<.055&&birch?.3:1);
    bark.push(barkTone.r*shade,barkTone.g*shade,barkTone.b*shade);
    const k=first+i*sides+j,n=first+i*sides+(j+1)%sides;
    if(i)faces.push(k-sides,n-sides,k,k,n-sides,n);
   }
  }
 }
 const palette=(pine?[0x264939,0x386045,0x527451]:birch?[0x619335,0x90ad46,0x517b32]:[0x488248,0x628f3b,0x88a33f]).map(c=>new T.Color(c));
 function leaf(base,a,pitch,length){
  const start=leaves.length/3,tilt=rand()-.5,c=palette[Math.floor(rand()*3)];
  const outline=birch?[[0,0],[.36,.42],[.68,.27],[1,0]]:
   pine?[[0,0],[.35,.065],[1,0]]:[[0,0],[.22,.56],[.35,.32],[.57,.64],[.65,.27],[1,0]];
  for(let i=0;i<outline.length;i++){
   const [t,w]=outline[i];
   for(const d of [-1,1]){
    const p=offset(base,a,length*t,length*(pitch*t+.15*Math.sin(Math.PI*t)-.19*t*t+d*w*tilt));
    p.x-=Math.sin(a)*w*d*length;p.z+=Math.cos(a)*w*d*length;
    leaves.push(...p.toArray());anchors.push(...base.toArray());
    const f=.58+.54*t+d*.09;tints.push(c.r*f,c.g*f,c.b*f);
   }
   const k=start+2*i;
   if(i){if(i>1)triangles.push(k-2,k-1,k);if(i<outline.length-1)triangles.push(k,k-1,k+1);}
  }
 }
 const stems=birch?3:pine?1:2;
 for(let s=0;s<stems;s++){
  const h=(birch?10.6:pine?12:8.4)*(1-.126*s),bearing=s*2.4+.32;
  const spine=[];
  for(let j=0;j<=14;j++){
   const t=j/14;
   const p=offset(new V(0,-.17,0),bearing,(pine?.23:birch?1.3:1.9)*t+.18*Math.sin(t*7),h*t);
   p.z+=.18*Math.sin(t*9+s);spine.push(p);
  }
  limb(spine,pine?.31:birch?.145:.264,10);
  for(let j=0;j<4;j++){
   const a=bearing+j*1.57;
   limb([spine[1],offset(spine[0],a,.34,.26),offset(spine[0],a,.87,.07)],.135,6);
  }
  const count=pine?31:birch?11:14;
  for(let i=0;i<count;i++){
   const t=i/count,a=i*2.4+bearing+rand()*.32;
   const j0=3+Math.floor(t*11);
   const start=spine[j0].clone().lerp(spine[j0+1],rand()*.57);
   const run=(.78+rand()*.4)*(pine?3.25*(1-t*.81):birch?1.64-.73*t:2.86-1.14*t);
   const elbow=offset(start,a+.19,run*.45,pine?-.44+rand()*.44:.21+rand()*.69);
   const tip=offset(start,a,run,pine?.1+rand()*.39:birch?.82+rand():.7+rand()*1.4);
   limb([start,elbow,tip],pine?.076:birch?.042:.098);
   for(let k=0;k<5;k++){
    const base=elbow.clone().lerp(tip,k*.23),yaw=a+(k%2?1:-1)*(.48+rand()*.94);
    const fork=offset(base,yaw,.32+rand()*.46,pine?.12:birch?.3:.67);
    const end=offset(fork,yaw+.28,.23+rand()*.34,pine?.32:birch?-.69:.14);
    limb([base,fork,end],birch?.014:.029,4);
    if(k===1||k===4||(!pine&&k===3))foliageSites.push(fork.clone().lerp(end,.37));
    for(let j=0;j<10;j++){
     const root=j<4?base.clone().lerp(fork,j*.25):fork.clone().lerp(end,(j-4)/5);
     const direction=yaw+2.4*j;
     if(pine)for(let n=0;n<4;n++)leaf(root,direction+n*.31,.32+rand(),.21+rand()*.21);
     else leaf(root,direction,rand()*.63-(birch?.41:.18),(birch?.165:.24)*(.72+.64*rand()));
    }
   }
  }
 }
 function part(positions,colors,indices,foliage){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(foliage)g.setAttribute('leafAnchor',new T.Float32BufferAttribute(anchors,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();
  const m=new T.MeshStandardMaterial({name:species+(foliage?(pine?'_needles':'_leaves'):'_wood'),vertexColors:true,side:T.DoubleSide,roughness:.91});
  if(foliage){m.userData.leafStride=pine?6:birch?8:12;if(pine)m.userData.plantForm='fir';}
  return {geometry:g,material:m};
 }
 return {parts:[part(wood,bark,faces,false),part(leaves,tints,triangles,true)],foliageSites};
}
export function barkDetail(material){
 const birch=material.name==='birch_wood';
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 barkXYZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbarkXYZ=position;');
  shader.fragmentShader='varying vec3 barkXYZ;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 b=barkXYZ;
   float stripe=sin(b.y*129.+.56*sin(b.x*25.+b.z*18.));
   float patches=sin(33.*b.x+12.*b.y)+cos(b.z*35.-8.*b.y);
   float ridges=sin(118.*(b.x+b.z)+2.1*sin(b.y*4.+b.z*17.));
   ${birch?'diffuseColor.rgb*=1.-.85*smoothstep(.65,1.,stripe)*smoothstep(-.5,.8,patches)-.22*smoothstep(1.,1.9,patches);':'diffuseColor.rgb*=.78+.19*ridges+.11*patches;'}
  `);
 };
 material.customProgramCacheKey=()=>material.name;
}
