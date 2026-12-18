import {spalledBlock} from './spalled-block.js';
import {COURT_LAYOUTS} from './core.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Each skyline is built on the existing masonry. Nothing descends into a doorway.
export function courts(parent,rooms,stone,sun,hemi,scene){
 const V=T.Vector3, tau=Math.PI*2;
 // The scanned stone map replaces the fallback asynchronously in ruins.js.
 // Share that material so interior masonry receives the same map and bump.
 const rock=stone;
 const alloy=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.38,side:T.DoubleSide});
 const box=new RoundedBoxGeometry(1,1,1,1,.055);
 const colors=[0xb8c69e,0xe2c39b,0x998789,0x91b5c7,0x998e82];
 const groups=[],wheels=[],orbits=[],foams=[];
 function falls(group,x,y,z,dir){
  // The lip feeds a curved, accelerating sheet. Spray follows ballistic arcs from its foot.
  const count=44,water=new T.Group();
  water.position.set(x,0,z);group.add(water);
  const mat=new T.MeshStandardMaterial({color:0x80c6ce,roughness:.22,transparent:true,opacity:.69,side:T.DoubleSide,depthWrite:false});
  // A single rippled sheet. UV height follows flight time, not drop distance.
  const sheet=new T.PlaneGeometry(1,1,26,24),pos=sheet.attributes.position;
  for(let i=0;i<pos.count;i++){
   const u=pos.getX(i),t=.5-pos.getY(i);
   const ripple=.063*Math.sin(21*u+3*t)+.029*Math.cos(53*u-6*t);
   pos.setXYZ(i,u*(1-.19*t+.51*t*t)+ripple*t,y-(y-.11)*t*t,dir*(.12+(.86+ripple)*t));
  }
  sheet.computeVertexNormals();
  const flight={value:0};
  mat.onBeforeCompile=s=>{
   s.uniforms.flight=flight;
   s.vertexShader='varying vec2 lipUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lipUV=uv;');
   s.fragmentShader='uniform float flight; varying vec2 lipUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float fall=1.-lipUV.y;
    float phase=fall*12.-flight;
    float across=lipUV.x+.016*fall*sin(phase+lipUV.x*30.);
    float thread=sin(79.*across+sin(phase))+sin(37.*across-.51*phase)+.6*cos(126.*across+phase);
    float streak=smoothstep(-1.7,2.1,thread);
    float fringe=smoothstep(.0,.13,min(across,1.-across));
    diffuseColor.a*=fringe*(.22+.78*streak);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.96,1.),.7*streak+.25*fall);
   `);
  };
  water.add(new T.Mesh(sheet,mat));
  const foam=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xe4faff,transparent:true,opacity:.67,depthWrite:false}),count*3);
  foam.frustumCulled=false;water.add(foam);
  const obj=new T.Object3D();
  foams.push((time,amount)=>{
   water.visible=group.visible&&amount>.025;if(!water.visible)return;
   flight.value=time*11.;
   water.scale.x=.18+.82*amount;mat.opacity=amount*.81;
   for(let i=0;i<count*3;i++){
    const t=(time*(1.14+.16*Math.cos(i))+i*.61803)%1,u=Math.sin(i*53.1),v=Math.sin(i*1.712);
    if(i<count){
     obj.position.set(.5*u,y-(y-.14)*t*t,dir*(.12+t*.87));
     obj.scale.set(.014,.028+t*.165,.015);
    }else{
     obj.position.set(.62*u+.26*t*v,.135+4*t*(1-t)*(.12+.28*Math.abs(v)),dir*(1+t*.82*v));
     obj.scale.setScalar((1-t)*(.012+.024*Math.abs(u)));
    }
    obj.updateMatrix();foam.setMatrixAt(i,obj.matrix);
   }
   foam.instanceMatrix.needsUpdate=true;
  });
 }
 let clock=0,speed=0,rotation=0,alignment=0;

 for(const r of rooms){
  const id=r.chapter, group=new T.Group(),parts=[[],[]],stoneColor=colors[id-1];
  group.position.set(r.x,0,r.z);group.rotation.y=Math.atan2(r.dx,r.dz);parent.add(group);groups.push(group);
  let seed=id*7749;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function add(shape,x,y,z,color=stoneColor,metal=0,rz=0,ry=0,rx=0){
   const g=shape.index?shape.toNonIndexed():shape.clone();
   g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z);
   const p=g.attributes.position,c=new T.Color(color).multiplyScalar(.77+rand()*.29),arr=[];
   for(let i=0;i<p.count;i++){
    const f=.87+.11*Math.sin(p.getX(i)*3+p.getY(i)*2)+.06*rand();
    arr.push(c.r*f,c.g*f,c.b*f);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(arr,3));parts[metal].push(g);
  }
  const block=(x,y,z,w,h,d,c,metal,tilt=0)=>add(box.clone().scale(w,h,d),x,y,z,c,metal,tilt);
  function shaft(x,z,lo,hi,w){
   add(new T.CylinderGeometry(w*.79,w,hi-lo,12),x,(hi+lo)/2,z);
   for(const [y,s,h] of [[lo,1.4,.24],[lo+.23,1.13,.14],[hi-.24,1.09,.11],[hi-.09,1.32,.21]])
    add(new T.CylinderGeometry(w*s,w*(s+.05),h,12),x,y,z);
  }
  function arch(x,y,z,width,rise,thick,angle=0,stop=1){
   const cnt=Math.ceil(width*7)+6;
   const at=u=>new V(x+width*Math.cos(u)*Math.cos(angle),y+rise*Math.sin(u),z+width*Math.cos(u)*Math.sin(angle));
   for(let i=0;i<cnt*stop;i++){
    const a=at(Math.PI*i/cnt),b=at(Math.PI*(i+1)/cnt),m=a.clone().lerp(b,.5);
    add(box.clone().scale(a.distanceTo(b)+.023,thick*(.96+rand()*.12),thick*1.24),m.x,m.y,m.z,stoneColor,0,Math.atan2(b.y-a.y,-width*(Math.cos(Math.PI*i/cnt)-Math.cos(Math.PI*(i+1)/cnt))),-angle);
   }
  }
  const gold=0xe4ac57,bronze=0x4f766e;
  const ring=(x,y,z,rad,w,angle=0,tilt=0,c=gold)=>add(new T.TorusGeometry(rad,w,8,60),x,y,z,c,1,0,angle,tilt);
  for(const z of [-5.5,6.6]){
   const front=z<0;
   if(id===1){ // spring cloister: broken loggia, tendrils and clusters of pale blossom
    const start=front?-5.6:-6, level=front?3.96:3.2;
    const count=front?2:3;
    for(let i=0;i<=count;i++){
     const x=start+i*2;
     shaft(x,z,level-.42,level+1.42,.235);
     if(i<count)arch(x+1,level+1.4,z,1,1.02,.33);
     for(let j=0;j<6;j++){
      const xx=x+rand()*.65-.32,yy=level+1.52+rand()*.45;
      for(let k=0;k<6;k++){
       const f=k/6;
       add(new T.IcosahedronGeometry(.19*(1-f*.69),0).scale(1,1.65,.9),xx+.085*Math.sin(j+k*.6),yy-k*.24,z-.31,rand()<.32?0xe2bac6:0x608944,1);
      }
     }
    }
    for(let i=0;i<count*3;i++)block(start+i*.66+.3,level+2.52,z,.69,.24,.68);
   }
   if(id===2){ // millhouse, split sandstone flume and a bronze bucket wheel
    const x=front?5.25:-4.65,y=4.39;
    for(const side of [-1,1]){
     shaft(side*5.75,z,2.1,6.45,.48);
     block(side*4.94,6.6,z,2.65,.46,1.15);
     block(side*4.97,6.95,z,2.6,.21,.92);
    }
    arch(0,4,z,5.7,2.45,.54);
    const face=z-.94;

    ring(x,y,face,1.97,.135,0,0,bronze);ring(x,y,face,1.67,.065);ring(x,y,face,.48,.12);
    for(let j=0;j<16;j++){
     const a=tau*j/16;
     block(x+Math.cos(a),y+Math.sin(a),face,1.96,.105,.16,0x684631,1,a);
     block(x+1.98*Math.cos(a),y+1.98*Math.sin(a),face,.34,.41,.51,0x946a46,1,a+.24);
    }
   }
   if(id===2){
    const wheelX=front?5.25:-4.65,face=z-.94;
    const pieces=parts[1].splice(-35),g=mergeGeometries(pieces);
    g.translate(-wheelX,-4.39,-face);
    const wheel=new T.Mesh(g,alloy);wheel.position.set(wheelX,4.39,face);wheel.castShadow=true;
    group.add(wheel);wheels.push(wheel);
    for(const piece of pieces)piece.dispose();
    const lip=front?5.62:-5.62;
    block(lip,4.8,face-.25,1.26,.21,.93);
    // Sink an uneven plunge pool into the soil, centered on the falling sheet.
    const poolZ=face-1.62;
    const disk=new T.CircleGeometry(1,36).rotateX(-Math.PI/2);
    const points=disk.attributes.position;
    for(let j=1;j<points.count;j++){
     const a=-tau*(j-1)/36,edge=1+.055*Math.sin(5*a)+.032*Math.cos(9*a);
     points.setXYZ(j,1.04*Math.cos(a)*edge,0,.86*Math.sin(a)*edge);
    }
    // A pale aerated center darkens towards the wet stones. Avoid mirror glare
    // from the overhead light, which otherwise makes the pool look frozen.
    const tint=new T.Color(),shades=[];
    for(let j=0;j<points.count;j++){
     tint.setHex(j===0?0x78aaa2:0x1b4544);
     if(j)tint.multiplyScalar(.86+.22*Math.cos((j-1)*tau*5/36));
     shades.push(tint.r,tint.g,tint.b);
    }
    disk.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    const pool=new T.Mesh(disk,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.87,depthWrite:false}));
    pool.position.set(lip,.128,poolZ);group.add(pool);
    const stoneShape=new T.IcosahedronGeometry(1,1);
    for(let j=0;j<23;j++){
     const a=tau*j/23,edge=1+.055*Math.sin(5*a)+.032*Math.cos(9*a);
     const pebble=stoneShape.clone().scale(.19+.058*Math.cos(3*a),.13+.06*Math.sin(7*a),.23+.035*Math.cos(5*a));
     add(pebble,lip+edge*Math.cos(a),.081+.035*Math.sin(4*a),poolZ+.82*edge*Math.sin(a),j%4===0?0x778158:0x777662,0,.21*Math.sin(a),-a,.18);
     pebble.dispose();
    }
    stoneShape.dispose();
    const ringGeo=new T.RingGeometry(.96,1,32).rotateX(-Math.PI/2);
    for(let j=0;j<2;j++){
     const ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xe8fff2,transparent:true,depthWrite:false}));
     ring.position.set(lip,.134,poolZ);group.add(ring);
     foams.push((time,amount)=>{
      const u=(time*1.13+j*.5)%1;
      ring.visible=amount>.025 && group.visible;
      ring.scale.set(.23+.65*u,1,.11+.56*u);
      ring.material.opacity=amount*.5*(1-u);
     });
    }
    falls(group,lip,4.99,face-.64,-1);
   }
   if(id===3){ // pointed nave with open tracery
    for(const sign of [-1,1]){
     const x=sign*5.48;
     shaft(x,z,1.9,5.83,.51);
     add(new T.CylinderGeometry(.11,.75,2.36,8),x,7,z);
     for(let j=0;j<3;j++)shaft(x+j*.32*sign,z-.48,1.9,5.4-j*.49,.18);
    }
    for(let k=0;k<2;k++)arch(0,3.38,z,5.33-k*.32,4.65-k*.41,.32);
    ring(0,6.45,z,1.19,.117,0,0,0x785a44);
    for(let j=0;j<8;j++)ring(.76*Math.cos(j*tau/8),6.45+.76*Math.sin(j*tau/8),z,.32,.046);
   }
   if(id===4){ // winter sanctuary, fluted basalt and a split half-dome
    for(const sign of [-1,1])for(let j=0;j<5;j++){
     const x=sign*(4.70+j*.43),h=3.6+Math.sin(j*.85)*2.75+rand();
     add(new T.CylinderGeometry(.41,.52,h-1,6),x,(h+1)/2,z-.29+rand()*.45);
     add(new T.CylinderGeometry(.415,.405,.15,6),x,h,z-.08,0xc8d8d9);
    }
    for(let j=-1;j<2;j++)arch(0,4.25,z+j*.54,5.36,1.85,.25,0,j===0?.37:.53);
   }
   if(id===5){ // the armillary archive
    const y=front?5.15:5.45;
    for(const sign of [-1,1]){
     shaft(sign*5.38,z,1.45,5.55,.64);
     for(let k=0;k<3;k++)block(sign*5.38,5.64+k*.23,z,1.88-k*.42,.24,1.88-k*.42);
     arch(sign*3,4.3,z,2.34,1.3,.37);
    }
    ring(0,y,z,2.62,.19,0,0,bronze);ring(0,y,z-.21,2.44,.055);
    for(const [index,rad] of [2.33,2.38].entries()){
     const orbital=new T.Group();orbital.position.set(0,y,z);
     const circle=new T.Mesh(new T.TorusGeometry(rad,.082,8,72),new T.MeshStandardMaterial({color:gold,metalness:.42,roughness:.33}));
     const bead=new T.Mesh(new T.IcosahedronGeometry(.23,2),new T.MeshStandardMaterial({color:0xffe5ac,emissive:0xfea43e}));
     bead.position.set(rad,0,0);orbital.add(circle,bead);group.add(orbital);
     orbits.push({orbital,bead,index});
    }
    add(new T.IcosahedronGeometry(.44,2),0,y,z,gold,1);
    for(let j=0;j<36;j++)block(2.43*Math.cos(tau*j/36),y+2.43*Math.sin(tau*j/36),z-.26,j%3?.15:.37,.064,.11,gold,1,tau*j/36);
   }
  }
  for(const sign of [-1,1]){
   if(id===3||id===4)for(const z of [-2,1.6,5.2]){
    shaft(6.47*sign,z,.1,4,.36);
    if(sign>0)arch(0,4,z,6.47,id===3?4.1:2.36,.35,0,id===3?1:.27+rand()*.2);
   }
   if(id===1||id===2)for(let j=0;j<4;j++){
    // The waterworks opens in the east wall between local z=1.4 and 3.8.
    // End the arcade on its jambs instead of hanging a shaft in that gap.
    const bays=id===1&&sign>0?[-4,-1,.9,4.3]:[-4,-1,2,5];
    shaft(6.47*sign,bays[j],.1,3.7,.35);
    if(j!==3)arch(6.47*sign,3.68,(bays[j]+bays[j+1])/2,(bays[j+1]-bays[j])/2,id===1?1.25:.65,.4,Math.PI/2,j===1?.48:1);
   }
  }
  const partitions=[];
  for(const [x,z,w,d] of COURT_LAYOUTS[id-1]){
   const count=parts[0].length;
   if(id===5){
    shaft(x,z,.12,3.65,.42);
    for(const y of [.2,3.5])block(x,y,z,w*2,.27,d*2);
   }else{
    // Low parapets frame the passage without hiding the book at eye level.
    const rows=id===1||id===3?2:1;
    const n=Math.ceil(2*Math.max(w,d)/1.05);
    for(let row=0;row<rows;row++)for(let j=0;j<n;j++){
     // Stagger the joints without moving the ends of the wall or its collider.
     const edge=k=>k===0||k===n?k:k+(row%2?.21:-.21)+.096*Math.sin(k*12.7+row*4.3+x);
     const u=(edge(j)+edge(j+1))/n-1,h=.43,span=(edge(j+1)-edge(j))/n;
     const tint=new T.Color(stoneColor).lerp(new T.Color(row===0?0xc0c5a3:0xfff9e4),.76);
     const inset=.014+.016*Math.sin(j*7+row*4+x);
     const height=h-.012-(row===rows-1?.08*(1+Math.sin(4*j+x*3)):0);
     const broken=spalledBlock((j+row+id)%4);
     broken.scale(2*w*(w>d?span:1)-inset,height,2*d*(w>d?1:span)-inset);
     add(broken,x+(w>d?w*u:0),h*row+height/2,z+(w>d?0:d*u),tint,0,(rand()-.5)*.035);
     broken.dispose();
     const uv=parts[0].at(-1).attributes.uv;
     for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*.52+.16*j,uv.getY(k)*.31+.29*row);
    }
    // Chips and lichen at the broken toe replace the continuous flat lid.
    for(let k=0;k<8;k++){
     const a=k*2.4+x,rad=.073+.049*Math.cos(k*6.8);
     add(new T.IcosahedronGeometry(rad,0).scale(1.26,.49,1),x+Math.cos(a)*w,.051,z+Math.sin(a)*d,k%3?0x949273:0x667239,0,.15*Math.sin(a),a);
    }
   }
   partitions.push(...parts[0].splice(count));
  }
  const divider=new T.Mesh(mergeGeometries(partitions),rock);
  divider.name='Interior masonry';divider.castShadow=true;divider.receiveShadow=true;group.add(divider);
  for(const g of partitions)g.dispose();
  parts.forEach((items,i)=>{
   if(!items.length)return;const mesh=new T.Mesh(mergeGeometries(items),i?alloy:rock);
   mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);
   for(const item of items)item.dispose();
  });
 }
 const climates=[[0xffe2bc,0xcde4ff,0xb5c6c6,3.25,.0155],[0xffefd2,0xc7f5ed,0xb7d9cb,3.18,.021],[0xffda9a,0xffe9c8,0xefcd95,3.7,.024],[0xffaf78,0xc0b3d7,0xc98666,2.95,.032],[0xd5eaff,0xb0d3ff,0x9abbcc,2.4,.039],[0xffd68e,0xb9b2eb,0xc8b9e1,3.2,.03],[0xffd398,0xffe5c5,0xffdfad,3.5,.027]].map(([a,b,c,d,e])=>[new T.Color(a),new T.Color(b),new T.Color(c),d,e]);
 return (dt,state)=>{
  clock+=dt;
  const m=state.chapterMechanics||{};
  const open=m.sluiceRaised?1:m.basinFull?.25:0;
  speed=T.MathUtils.damp(speed,open,2.1,dt);
  rotation=(rotation+speed*dt*1.24)%tau;
  wheels.forEach((w,i)=>w.rotation.z=i?-rotation:rotation);
  foams.forEach(f=>f(clock,speed));
  const step=state.sequence?.['ch5-node0']||0;
  alignment=T.MathUtils.damp(alignment,step,3.8,dt);
  for(const {orbital,bead,index} of orbits){
   const remaining=1-alignment/4;
   orbital.rotation.set((index?1.1:.53)*remaining,(index?-.55:1.01)*remaining,(index?-1:1)*alignment*Math.PI*.625);
   bead.material.emissiveIntensity=.23+alignment*.55;
  }
  const [light,sky,fog,power,density]=climates[state.inCrypt?0:state.chapter]||climates[0],f=1-Math.exp(-dt*1.9);
  sun.color.lerp(light,f);hemi.color.lerp(sky,f);scene.fog.color.lerp(fog,f);
  sun.intensity+=(power-sun.intensity)*f;scene.fog.density+=(density-scene.fog.density)*f;
  groups.forEach(g=>{g.visible=!state.inCrypt&&Math.hypot(g.position.x-state.position.x,g.position.z-state.position.z)<62});
 };
}
