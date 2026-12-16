import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {YEARWHEEL,FINAL_TREE} from './core.js';

// The keeper's last mechanism: an orrery with a socket for each returning light.
export function yearwheel(parent,stone){
 const root=new T.Group(),rotor=new T.Group(),inner=new T.Group();
 root.name='The Yearwheel';root.position.set(YEARWHEEL.x,0,YEARWHEEL.z);
 root.rotation.y=.64;parent.add(root);root.add(rotor);rotor.position.y=YEARWHEEL.y;
 rotor.add(inner);
 const brass=new T.MeshStandardMaterial({color:0xdba251,metalness:.48,roughness:.39,emissive:0x5e2c08,emissiveIntensity:.42});
 const patina=new T.MeshStandardMaterial({color:0x366363,roughness:.65,metalness:.29});
 const glow=new T.MeshBasicMaterial({color:0xffdf8d});
 const parts=new Map(),colors=[0xff95b9,0x8ff472,0xff9235,0x89dfff],stones=[];
 function part(group,m,g){
  if(!parts.has(group))parts.set(group,new Map());
  const bucket=parts.get(group);if(!bucket.has(m))bucket.set(m,[]);
  bucket.get(m).push(g.index?g.toNonIndexed():g);
 }
 const ring=(group,m,r,w,z=0)=>part(group,m,new T.TorusGeometry(r,w,8,72).translate(0,0,z));
 const base=stone.clone();base.vertexColors=false;base.color.set(0x959375);
 for(const [r,h,y] of [[.74,.19,.055],[.62,.13,.2],[.47,.26,.37],[.54,.083,.51]]){
  part(root,base,new T.CylinderGeometry(r*.93,r,h,10).translate(0,y,0));
  part(root,brass,new T.TorusGeometry(r*.96,.016,6,40).rotateX(Math.PI/2).translate(0,y+h*.33,0));
 }
 ring(rotor,patina,.77,.077);ring(rotor,brass,.80,.021,.047);ring(rotor,brass,.708,.019,.048);
 ring(inner,brass,.49,.027);ring(inner,brass,.44,.012);
 ring(rotor,brass,.16,.034);ring(rotor,glow,.183,.008,.025);
 for(let j=0;j<48;j++){
  const a=j*Math.PI/24;
  part(rotor,j%3?brass:glow,new T.BoxGeometry(.012,j%3?.035:.064,.018).translate(0,.756,.079).rotateZ(a));
 }
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4;
  const lobe=new T.TorusGeometry(.20,.012,5,36).scale(.53,1.32,1).translate(0,.431,0).rotateZ(a);
  part(inner,brass,lobe);
  part(inner,brass,new T.OctahedronGeometry(.069).scale(.57,2.1,.5).translate(0,.313,.015).rotateZ(a));
  if(j%2)continue;
  const x=.59*Math.sin(a),y=.59*Math.cos(a);
  part(rotor,brass,new T.TorusGeometry(.119,.022,8,30).translate(x,y,.074));
  const gem=new T.Mesh(new T.IcosahedronGeometry(.106,1),new T.MeshStandardMaterial({color:0x396460,emissive:colors[j/2],roughness:.13}));
  gem.position.set(x,y,.077);rotor.add(gem);stones.push(gem);
 }
 const heart=new T.Mesh(new T.OctahedronGeometry(.134),glow);heart.scale.y=1.35;rotor.add(heart);
 for(const [group,bucket] of parts)for(const [m,pieces] of bucket){
  const mesh=new T.Mesh(mergeGeometries(pieces),m);mesh.receiveShadow=true;group.add(mesh);
  pieces.forEach(p=>p.dispose());
 }
 const sparks=new T.InstancedMesh(new T.IcosahedronGeometry(.025,0),glow,84);
 const dummy=new T.Object3D();sparks.frustumCulled=false;parent.add(sparks);
 let phase=0,turn=0;
 return (dt,s)=>{
  sparks.visible=root.visible=s.chapter===6&&!s.inCrypt&&!s.completed;
  if(!root.visible){turn=0;return;}
  phase+=dt;
  const ready=s.rootMask===15;
  turn=s.wheelTurned?Math.min(1,turn+dt*.54):0;
  const u=T.MathUtils.smoothstep(turn,0,1);
  rotor.rotation.z=u*Math.PI*2;
  inner.rotation.y=ready?Math.sin(phase*1.8)*.18*(1-u)+u*Math.PI*2:0;
  inner.rotation.z=-u*Math.PI;
  stones.forEach((gem,i)=>{
   const lit=!!(s.rootMask&(1<<i));gem.material.emissiveIntensity=lit?1.35+.33*Math.sin(phase*3+i):.08;
   gem.material.color.set(lit?colors[i]:0x173034);
  });
  heart.rotation.y=phase*1.65;heart.scale.setScalar((ready?1.1:.48)+.1*Math.sin(phase*3));
  for(let i=0;i<sparks.count;i++){
   const f=(phase*.32+i*.618034)%1,a=i*2.4+phase*1.3,r=.85+.19*Math.sin(i);
   const t=u*f;
   dummy.position.set(YEARWHEEL.x+(1-u)*Math.cos(a)*r+t*(FINAL_TREE.x-YEARWHEEL.x),
    YEARWHEEL.y+(1-u)*Math.sin(a)*r+t*2+Math.sin(t*Math.PI)*1.25,
    YEARWHEEL.z+.19*Math.sin(i*5+phase)+t*(FINAL_TREE.z-YEARWHEEL.z));
   dummy.scale.setScalar((ready?1:.26)*Math.sin(Math.PI*f));dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix);
  }
  sparks.instanceMatrix.needsUpdate=true;
 };
}
