import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Shared geometry keeps a landing or a pickup from allocating another set of models.
let parcel, parachute;
function makeParcel(){
 const pieces=[];
 function add(geometry,color,x,y,z,rotation=0){
  geometry.rotateZ(rotation);
  geometry.translate(x,y,z);
  const count=geometry.attributes.position.count;
  const colors=new Float32Array(count*3);
  const tint=new THREE.Color(color);
  for(let i=0;i<count;i++)tint.toArray(colors,i*3);
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  pieces.push(geometry.index?geometry.toNonIndexed():geometry);
 }
 function board(w,h,d,color,x,y,z){add(new THREE.BoxGeometry(w,h,d),color,x,y,z);}
 // An oilskin seed courier's hamper, with split willow ribs and a wax seal.
 board(.79,.52,.62,0x5b4839,0,.29,0);
 for(let i=0;i<6;i++){
  const x=(i-2.5)*.134;
  board(.129,.075,.67,[0xb09163,0x9e8056,0xb4976a][i%3],x,.58,0);
 }
 for(let row=0;row<5;row++){
  const y=.09+row*.096;
  for(const side of [-1,1]){
   board(.81,.056,.035,row%2?0x97794e:0x876743,0,y,side*.314);
   board(.032,.055,.62,0x8a704b,side*.398,y,0);
  }
 }
 for(const x of [-.26,.26]){
  board(.061,.026,.69,0x504136,x,.63,0);
  for(const z of [-.336,.336])board(.061,.59,.029,0x594838,x,.324,z);
 }
 board(.33,.018,.38,0x526752,.012,.636,.085);
 board(.33,.235,.024,0x536957,.012,.524,.346);
 const seal=new THREE.CylinderGeometry(.052,.052,.022,12);
 seal.rotateX(Math.PI/2);
 add(seal,0xb77847,.012,.52,.367);
 const merged=mergeGeometries(pieces);
 for(const p of pieces)p.dispose();
 return new THREE.Mesh(merged,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.91}));
}
export function makeSupplyParcel(){
 parcel??=makeParcel();
 if(!parachute){
  parachute=new THREE.Group();
  const cloth=new THREE.MeshStandardMaterial({color:0xcac3a2,side:THREE.DoubleSide,roughness:1});
  const sail=new THREE.Mesh(new THREE.SphereGeometry(1.1,16,7,0,Math.PI*2,0,Math.PI/2),cloth);
  sail.scale.y=.48;sail.position.y=2.42;parachute.add(sail);
  const ends=[];
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);
   ends.push(new THREE.Vector3(dx*1.1,2.42,dz*1.1),new THREE.Vector3(dx*.37,.61,dz*.3));
  }
  parachute.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ends),new THREE.LineBasicMaterial({color:0x847459})));
 }
 const mesh=new THREE.Group(), canopy=parachute.clone();
 mesh.add(parcel.clone(),canopy);
 return {mesh,canopy};
}
