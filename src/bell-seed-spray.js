import * as THREE from 'three';
import {BELL_SEEDPODS} from './core.js';

export function createSeedSpray(rootMaterial){
 const group=new THREE.Group();group.position.set(-.65,1.55,-.2);group.name='Keeper’s silk-pod cache';
 const local=(x,y,z)=>new THREE.Vector3(x,y,z);
 const stalk=new THREE.CatmullRomCurve3([local(-.29,-.26,-.15),local(.21,.1,.04),local(0,.22,0),local(-.20,.12,-.07)]);
 const stem=new THREE.Mesh(new THREE.TubeGeometry(stalk,12,.024,5,false),rootMaterial);
 group.add(stem);
 const shell=new THREE.MeshStandardMaterial({color:0xb78b4d,roughness:.78,side:THREE.DoubleSide});
 const husk=new THREE.LatheGeometry([[.012,0],[.081,.045],[.116,.145],[.092,.238],[.035,.32],[.012,.34]].map(([x,y])=>new THREE.Vector2(x,y)),9,0,Math.PI*.98);
 husk.translate(0,-.34,0);
 const hinges=[],targets=[];
 for(const [x,y,z,lean] of [[-.20,.13,-.07,.28],[0,.22,0,-.05],[.18,.17,.10,-.3]]){
  const pod=new THREE.Group();pod.position.set(x,y,z);pod.rotation.z=lean;group.add(pod);
  for(const sign of [-1,1]){
   const valve=new THREE.Mesh(husk,shell);valve.rotation.y=sign===1?0:Math.PI;pod.add(valve);
   valve.userData.targetId=BELL_SEEDPODS;valve.name='Split seed husk';hinges.push([valve,sign]);targets.push(valve);
  }
 }
 const cell=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.13,10),new THREE.MeshStandardMaterial({color:0xca9253,metalness:.58,roughness:.43}));
 cell.position.set(.07,-.13,.045);cell.rotation.z=.27;cell.userData.targetId=BELL_SEEDPODS;group.add(cell);targets.push(cell);
 // Fine parachutes curve upward from each dark seed rather than emitting a sphere.
 const strands=[];
 for(let j=0;j<9;j++){const a=j*2.399;strands.push(0,0,0,Math.cos(a)*.042,.04+Math.sin(j)*.009,Math.sin(a)*.042);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(strands,3));
 const silk=new THREE.LineBasicMaterial({color:0xffecc4,transparent:true,opacity:.9,depthWrite:false});
 const tufts=Array.from({length:12},()=>{const tuft=new THREE.LineSegments(geometry,silk);group.add(tuft);return tuft;});
 let opened=0,elapsed=12,last=null;
 function update(dt,state){
  group.visible=!!state.bellGardenRung;
  const harvested=!!state.bellSeedHarvested;
  if(last===null)opened=harvested?1:0;
  if(last===false&&harvested)elapsed=0;
  if(!harvested)elapsed=12;
  last=harvested;elapsed+=dt;
  opened=THREE.MathUtils.damp(opened,harvested?1:0,4.5,dt);
  for(const [valve,sign] of hinges)valve.rotation.z=sign*(.035+.75*opened);
  cell.visible=!harvested;
  for(const [i,tuft] of tufts.entries()){
   const age=elapsed-i*.085;
   tuft.visible=harvested&&age>=0&&age<3.4;
   if(tuft.visible){const angle=i*2.399;tuft.position.set(-.12+.15*(i%3)+age*(.17+.08*Math.cos(angle)),.02+age*(.24+.04*Math.sin(angle)),age*.06+Math.sin(angle+age*2)*.12);tuft.rotation.y=angle+age;}
  }
 }
 update(0,{});last=null;
 return {group,targets,update};
}
