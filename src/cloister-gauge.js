import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A surviving inspection well: a calibrated rail and a bronze float inside
// a narrow open chamber, above the culvert connection at the foot of the wall.
export function makeCloisterGauge(){
 const group=new THREE.Group();
 group.name='Cloister flood gauge';
 const staticParts=[];
 function form(geometry,colour,x,y,z,roll=0){
  const geo=geometry.index?geometry.toNonIndexed():geometry;
  const tint=new THREE.Color(colour),colors=[];
  for(let i=0;i<geo.attributes.position.count;i++)colors.push(tint.r,tint.g,tint.b);
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.rotateZ(roll);geo.translate(x,y,z);staticParts.push(geo);
 }
 function slab(x,y,z,w,h,d,c,roll=0){form(new THREE.BoxGeometry(w,h,d),c,x,y,z,roll);}
 function line(a,b,r,c){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),v=end.clone().sub(start);
  const geo=new THREE.CylinderGeometry(r*.7,r,v.length(),6);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));
  const mid=start.lerp(end,.5);form(geo,c,mid.x,mid.y,mid.z);
 }
 const shale=0x545449,copper=0x936749,patina=0x537c70,limestone=0xb3aa88;
 slab(0,1.14,.025,.59,2.15,.13,shale);
 for(const side of [-1,1]){
  slab(side*.32,1.12,-.075,.09,2.13,.26,0x827d68);
  slab(side*.32,1.16,-.218,.035,1.9,.026,patina);
 }
 slab(0,.13,-.13,.79,.23,.48,0x74705b);
 slab(0,2.21,-.08,.82,.13,.34,limestone,-.013);
 slab(-.17,1.12,-.14,.15,1.82,.06,0x394f48);
 for(let i=0;i<17;i++){
  const width=i%4===0?.133:i%2===0?.089:.058;
  slab(-.10-width*.5,.32+i*.095,-.178,width,.019,.014,limestone);
 }
 for(const y of [.33,1.1,1.87]){
  slab(.103,y,-.06,.20,.05,.14,copper);
 }
 line([.10,.22,-.143],[.10,2.03,-.143],.014,copper);
 // Flood litter lodged in the mortar above the highest working graduation.
 for(let i=0;i<9;i++){
  const x=.43+i*.09,y=1.95+.07*Math.sin(i*2.8);
  line([x,y,.09],[x+.27,y+.04*Math.cos(i*1.3),.035],.011+(i%3)*.003,0x776043);
  if(i%2===0)line([x+.14,y+.02,.06],[x+.24,y+.1,.043],.007,0x716044);
 }
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
 const housing=new THREE.Mesh(mergeGeometries(staticParts),material);
 housing.receiveShadow=true;group.add(housing);
 const water=new THREE.Mesh(new THREE.BoxGeometry(.235,1,.12),new THREE.MeshStandardMaterial({color:0x466f63,roughness:.25,metalness:.13}));
 const float=new THREE.Mesh(new THREE.SphereGeometry(1,16,9),new THREE.MeshStandardMaterial({color:0xc48a51,metalness:.54,roughness:.34}));
 float.scale.set(.113,.082,.099);group.add(water,float);
 let height;
 function update(state,dt){
  const seasons=state.nodeSeasons||{};
  const full=state.chapter>2||state.chapterMechanics?.legacyCompleted?.includes(2);
  const steps=full?2:Number(seasons['ch2-node0']===1)+Number(seasons['ch2-node1']===0);
  const target=.39+.66*steps;
  height=height===undefined||dt<=0?target:THREE.MathUtils.damp(height,target,2.4,dt);
  water.scale.y=height-.18;water.position.set(.095,.18+water.scale.y*.5,-.077);
  float.position.set(.10,height+.018,-.15);
 }
 return {group,update,height:()=>height};
}
