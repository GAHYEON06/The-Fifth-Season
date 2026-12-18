import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {FINAL_TREE,SEASON_ROOTS} from './core.js';

export function fifthSeason(parent,bark){
 const grove=new T.Group(),v=T.Vector3,object=new T.Object3D();
 parent.add(grove);
 const colors=[0xff9db5,0x96d65d,0xf58928,0x9de7ff],targets=[];
 const blooms=SEASON_ROOTS.map((root,i)=>{
  const local=new T.Group(),tip=new v(root.x,root.y,root.z);
  grove.add(local);
  const curve=new T.CatmullRomCurve3([new v(FINAL_TREE.x,1.18,FINAL_TREE.z),tip.clone().lerp(new v(FINAL_TREE.x,.18,FINAL_TREE.z),.48).setY(.20),tip.clone().setY(.28),tip.clone().setY(.94)]);
  const branch=new T.Mesh(new T.TubeGeometry(curve,24,.085,8,false),bark);
  const color=colors[i];
  const bud=new T.Mesh(new T.IcosahedronGeometry(.092,2),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.47}));
  bud.position.copy(tip);
  const pick=new T.Mesh(new T.SphereGeometry(.57,14,10),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
  pick.position.copy(tip);pick.userData.targetId=root.id;targets.push(pick);
  // Every blade and blossom grows from a real side shoot, in bud-local coordinates.
  const pieces=[];
  function piece(geo,tint){
   const g=geo.index?geo.toNonIndexed():geo,c=new T.Color(tint),arr=[];
   for(let k=0;k<g.attributes.position.count;k++)arr.push(c.r,c.g,c.b);
   g.setAttribute('color',new T.Float32BufferAttribute(arr,3));pieces.push(g);
  }
  for(let j=0;j<11;j++){
   const a=j*2.4,len=.31+.15*Math.sin(j*3.7),start=new v(0,-.66+j*.045,0);
   const mid=start.clone().add(new v(len*.57*Math.sin(a),.10,len*.57*Math.cos(a)));
   const end=start.clone().add(new v(len*Math.sin(a),.24+.15*Math.cos(j),len*Math.cos(a)));
   const sprig=new T.CatmullRomCurve3([start,mid,end]);
   piece(new T.TubeGeometry(sprig,6,.012,5,false),i===3?0xa4b9bb:0x674a2c);
   for(let k=0;k<6;k++){
    const point=sprig.getPoint(.15+k*.148);
    if(i===3){
     piece(new T.OctahedronGeometry(1).scale(.023,.096+.06*Math.sin(j+k),.024).rotateZ(Math.sin(a+k)*.77).translate(...point.toArray()),k%2?0xc0ecff:0x70b3ca);
     continue;
    }
    const scale=(i===1?1.22:1)*(.86+.24*Math.sin(j+k));
    const blade=new T.SphereGeometry(1,9,5);
    const pos=blade.attributes.position;
    for(let u=0;u<pos.count;u++){
     const z=pos.getZ(u);
     pos.setXYZ(u,pos.getX(u)*.052*(1-.45*z),pos.getY(u)*.009+.027*Math.abs(pos.getX(u))-.046*z*z,(z+1)*.108);
    }
    blade.computeVertexNormals();
    const swatches=i===2?[0xc1471f,0xdd8523,0xffbe46,0x943323]:[0x60952f,0x96bf45,0x3b742f,0x7b9c39];
    piece(blade.scale(scale,scale,scale).rotateX(-.4+.28*Math.sin(k+j)).rotateY(a+(k%2?1:-1)*.91).translate(...point.toArray()),swatches[(j+k)%4]);
   }
   if(i===0){
    const tilt=.67+.46*Math.sin(j);
    for(let k=0;k<6;k++)piece(new T.SphereGeometry(1,8,4).scale(.039,.018,.056).rotateX(-.39).translate(0,0,.047).rotateY(k*Math.PI/3).rotateX(tilt).translate(...end.toArray()),j%3===0?0xffc8d2:0xff839f);
    piece(new T.IcosahedronGeometry(.029,1).translate(...end.toArray()),0xffbc33);
   }
  }
  const petals=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,roughness:.78,emissive:color,emissiveIntensity:.046}));
  petals.position.copy(tip);
  for(const g of pieces)g.dispose();
  // Only the bud's interaction sphere should catch the beam. Looking along
  // the row, the open autumn petals overlap the winter bud in screen space.
  for(const part of [branch,bud,petals])part.userData.beamTransparent=true;
  local.add(branch,bud,pick,petals);return {petals,bud,pick,root,progress:0};
 });
 // One cupped, tapered petal with a midrib, shaded heel and a rolled tip.
 const petal=new T.BufferGeometry(),xyz=[],pigment=[],faces=[];
 for(let k=0;k<=6;k++){
  const t=k/6,width=.52*Math.pow(Math.sin(t*Math.PI),.62)*(.6+.65*t);
  for(let j=-1;j<=1;j++){
   const light=.52+.45*t+.09*(1-Math.abs(j));
   xyz.push(j*width+.16*t*t,2*t-1,.36*t*t+Math.abs(j)*width*.48);
   pigment.push(light,light,light);
   const i=k*3+j+1;
   if(k&&j>-1)faces.push(i-4,i-3,i,i-4,i,i-1);
  }
 }
 petal.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 petal.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
 petal.setIndex(faces);petal.computeVertexNormals();
 const motes=new T.InstancedMesh(petal,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),336);
 for(let j=0;j<motes.count;j++)motes.setColorAt(j,new T.Color(j%5===0?0xffeb99:colors[j%4]));
 motes.frustumCulled=false;motes.userData.beamTransparent=true;grove.add(motes);
 const light=new T.PointLight(0xffd796,0,12);light.position.set(FINAL_TREE.x,3.2,FINAL_TREE.z+1);grove.add(light);
 let clock=0,bloom=0;
 return {targets,update(dt,s){
  grove.visible=s.chapter===6&&s.heartwoodGrown;
  if(!grove.visible){bloom=0;return;}
  clock+=dt;bloom=T.MathUtils.damp(bloom,s.wheelTurned?1:0,1.7,dt);light.intensity=24*bloom;
  for(const b of blooms){
   const active=!!(s.rootMask&(1<<b.root.season));
   b.pick.visible=!active;
   b.progress=T.MathUtils.damp(b.progress,active?1:0,4,dt);
   b.petals.scale.setScalar(.04+.96*b.progress);
   b.bud.material.emissiveIntensity=active?1.75:.56+.32*Math.sin(clock*3+b.root.season);
   b.bud.scale.setScalar(1-.4*b.progress);b.bud.position.y=b.root.y+.045*Math.sin(clock*2+b.root.season);
  }
  for(let j=0;j<motes.count;j++){
   const b=blooms[j%4],f=(j*.61803+clock*(.085+.03*Math.sin(j)))%1;
   const a=j*2.4+clock*.38+f*2,radius=(.27+.52*f+bloom*f*4.3);
   object.position.set(b.root.x+Math.sin(a)*radius,.33+f*(1.5+bloom*11.5),b.root.z+Math.cos(a)*radius-bloom*f*2.3);
   object.rotation.set(a+.48*Math.sin(j+clock*2.5),f*5+j,j+clock*.55);
   const size=Math.sin(Math.PI*f)*(.009+.021*b.progress+.026*bloom);
   object.scale.setScalar(size);object.updateMatrix();motes.setMatrixAt(j,object.matrix);
  }
  motes.instanceMatrix.needsUpdate=true;
 }};
}
