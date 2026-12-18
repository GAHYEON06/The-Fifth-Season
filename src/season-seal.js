import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Cast reliefs face the same direction as their respective mechanisms.
export function seasonSeal(device,index,bronze,dark){
 const mount=new T.Group();
 mount.position.set(-.132,1.462,0);
 mount.rotation.y=Math.PI/2;
 device.add(mount);
 const body=new T.Mesh(new T.CylinderGeometry(.267,.278,.108,40).rotateX(Math.PI/2),dark);
 mount.add(body);
 const trim=[],inlay=[];
 function ring(list,r,w,z){list.push(new T.TorusGeometry(r,w,6,40).translate(0,0,z))}
 function spoke(list,a,r,len,width,z=.073){
  list.push(new T.SphereGeometry(1,10,6).scale(width,len,.009).translate(0,r,z).rotateZ(a));
 }
 ring(trim,.258,.018,.053);ring(trim,.205,.006,.059);
 for(let i=0;i<20;i++)spoke(trim,Math.PI*i/10,.229,i%5?.009:.018,.007);
 if(index===0){
  for(let j=0;j<5;j++)spoke(inlay,j*Math.PI*.4,.107,.071,.045);
  spoke(trim,0,0,.033,.033);
 }else if(index===1){
  spoke(inlay,0,0,.079,.079);
  for(let j=0;j<12;j++)spoke(inlay,j*Math.PI/6,.139,j%2?.028:.045,.012);
 }else if(index===2){
  const blade=new T.Shape();
  blade.moveTo(0,.184);blade.bezierCurveTo(-.17,.06,-.11,-.089,-.017,-.121);
  blade.lineTo(0,.086);blade.lineTo(.017,-.121);blade.bezierCurveTo(.11,-.089,.17,.06,0,.184);
  inlay.push(new T.ShapeGeometry(blade).rotateZ(-.62).translate(0,0,.074).toNonIndexed());
  spoke(trim,-.62,-.14,.047,.008);
 }else{
  for(let j=0;j<6;j++){
   const a=Math.PI*j/3;
   spoke(inlay,a,.084,.095,.012);
   for(const side of [-1,1])inlay.push(new T.SphereGeometry(1,8,5).scale(.009,.043,.008).rotateZ(side*.78).translate(-.027*side,.114,.073).rotateZ(a));
  }
 }
 const merge=parts=>mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p));
 mount.add(new T.Mesh(merge(trim),bronze));
 const mat=new T.MeshBasicMaterial(),hue=new T.Color([0xffafa9,0xffd377,0xff8943,0x9aeaff][index]);
 mount.add(new T.Mesh(merge(inlay),mat));
 const halo=new T.Mesh(new T.TorusGeometry(.207,.012,6,44),new T.MeshBasicMaterial({color:0x82ffdf}));
 halo.position.z=.076;mount.add(halo);
 return (progress,next,time)=>{
  mat.color.copy(hue).multiplyScalar(progress>.5?1:next?.88+.12*Math.sin(time*3):.42);
  halo.visible=progress>.01;
  halo.geometry.setDrawRange(0,Math.round(44*progress)*36);
 };
}
