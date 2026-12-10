import * as THREE from 'three';
import {castMetalSurface} from './cast-metal.js';
export const patinatedSurface=castMetalSurface();
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Machined fittings have exposed bronze shoulders and darker oxidised recesses.
const metal=new THREE.MeshStandardMaterial({...patinatedSurface,vertexColors:true,metalness:.40,roughness:.90});
const brass=0xb39a64, patina=0x536f63, iron=0x49483e, edge=0x9d8a66;
function fittings(parent){
 const pieces=[];
 function place(g,x,y,z,tint,rx=0,ry=0,rz=0){
  const p=g.attributes.position,colors=[],tone=new THREE.Color(tint);
  for(let i=0;i<p.count;i++){
   const wear=.88+.12*Math.sin(4.1*p.getX(i)+2.6*p.getY(i)+3*p.getZ(i)+x+y);
   colors.push(tone.r*wear,tone.g*wear,tone.b*wear);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
  const flat=g.index?g.toNonIndexed():g;pieces.push(flat);if(flat!==g)g.dispose();
 }
 function shaft(x,y,z,r,len,tint,sides=16){place(new THREE.CylinderGeometry(r,r,len,sides),x,y,z,tint,Math.PI/2);}
 function bar(x,y,z,w,h,d,tint,rz=0){place(new THREE.BoxGeometry(w,h,d),x,y,z,tint,0,0,rz);}
 function washer(x,y,z,r){
  shaft(x,y,z,r,.018,iron,10);shaft(x,y,z-.018,r*.65,.031,edge,6);
 }
 function hoop(x,y,z,r,t,tint){place(new THREE.TorusGeometry(r,t,5,40),x,y,z,tint);}
 function flush(){
  if(!pieces.length)return;
  const g=mergeGeometries(pieces);pieces.forEach(p=>p.dispose());
  const mesh=new THREE.Mesh(g,metal);mesh.name='Weathered cast fittings';mesh.receiveShadow=true;parent.add(mesh);
 }
 return {shaft,bar,washer,hoop,flush};
}
export function dressMachine(machine){
 const {mount,chapter}=machine,body=fittings(mount);
 if(chapter===1){
  body.shaft(0,0,-.158,.81,.028,0xc1c5a4,64);
  // Two cast shoes and a saddle fasten the stone dial to the plinth.
  for(const x of [-.48,.48]){
   body.bar(x,-.96,.13,.18,.56,.29,iron);
   body.bar(x,-1.15,.20,.38,.10,.64,edge);
  }
  body.bar(1.2,-.88,.05,.14,.75,.20,iron);
  body.bar(1.2,-1.15,.20,.38,.10,.63,edge);
  for(const y of [-.50,.55]){
   body.bar(.96,y,.06,.61,.12,.22,patina);
   body.washer(.76,y,-.09,.05);
  }
  body.hoop(0,0,-.182,.69,.012,brass);
  body.hoop(0,0,-.182,.50,.009,edge);
  for(let i=0;i<36;i++){
   const a=i*Math.PI/18,r=i%3?.745:.715,h=i%3?.047:.116;
   body.bar(Math.sin(a)*r,Math.cos(a)*r,-.19,i%3?.012:.026,h,.012,brass,-a);
   if(i%9===0)body.washer(Math.sin(a)*.93,Math.cos(a)*.93,-.14,.045);
  }
  body.shaft(0,0,-.218,.13,.12,iron);body.shaft(0,0,-.287,.086,.035,brass);
  // A flanged wall bracket carries the counterweight and its two guide rails.
  for(const x of [1.07,1.32])body.bar(x,.05,-.06,.033,1.18,.08,iron);
  for(const y of [-.54,.64])body.bar(1.195,y,-.07,.42,.066,.12,patina);
 }else if(chapter===2){
  // Two fixed stanchions carry the elevated channels. A crosshead on the
  // back of the wheel takes the balance pivot while leaving the paddles clear.
  for(const x of [-1.18,1.18]){
   body.bar(x,-.21,.20,.16,1.90,.17,iron);
   body.bar(x,-1.15,.25,.39,.12,.62,edge);
   body.bar(x,.71,.03,.35,.09,.52,patina);
   body.bar(x*.75,.94,.20,.085,.93,.14,iron,x<0?-.71:.71);
   for(const y of [-1.04,.63])body.washer(x,y,.096,.059);
  }
  body.bar(0,1.18,.20,1.93,.14,.21,patina);
  body.shaft(0,1.25,.15,.13,.39,iron);
  body.bar(0,-1.10,-.18,.52,.24,.90,iron);
  const rim=fittings(machine.wheel);
  rim.hoop(0,0,-.145,.895,.028,iron);rim.hoop(0,0,.145,.895,.028,iron);
  rim.shaft(0,0,-.08,.20,.31,patina);rim.shaft(0,0,-.24,.135,.06,brass);
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5;
   rim.washer(Math.sin(a)*.89,Math.cos(a)*.89,-.174,.039);
  }
  rim.flush();
  body.bar(0,-.55,-.67,.16,1.08,.21,iron);
  body.bar(0,-1.0,-.35,.37,.12,.83,patina);
  body.shaft(0,-.03,-.64,.17,.23,patina);body.shaft(0,-.03,-.773,.104,.05,brass);
  body.shaft(0,-.03,-.49,.081,.49,iron);
  for(const x of [-.12,.12])body.washer(x,-.97,-.77,.042);
  body.shaft(0,1.25,-.04,.12,.36,patina);
  const scale=fittings(machine.balance);
  for(const x of [-1.08,1.08])for(const side of [-1,1])scale.bar(x+side*.09,-.103,0,.022,.22,.035,brass,-side*.29);
  scale.flush();
 }else if(chapter===3){
  for(const side of [-1,1]){
   body.shaft(side*.76,-.55,-.11,.22,.16,patina);
   body.shaft(side*.76,-.55,-.24,.092,.16,brass);
   for(const dx of [-.135,.135])body.washer(side*.76+dx,-.55,-.21,.035);
  }
 }else if(chapter===4){
  for(const x of [-.89,.89]){
   body.bar(x,0,-.155,.065,1.96,.09,patina);
   for(const y of [-.8,-.28,.29,.84])body.washer(x,y,-.213,.045);
  }
  body.bar(0,1.01,-.24,2.01,.09,.18,iron);
  for(const x of [-.74,-.37,0,.37,.74])body.bar(x,.993,-.35,.025,.08,.11,brass);
  for(const y of [-.83,.75])body.bar(1.18,y,-.065,.38,.09,.23,patina);
  body.bar(1.18,0,-.08,.065,1.65,.1,iron);
 }else{
  for(const {tablet} of machine.tablets){
   const pins=fittings(tablet);
   for(const x of [-.18,.18])pins.washer(x,.25,-.097,.030);
   pins.bar(0,-.27,-.102,.34,.025,.02,brass);pins.flush();
  }
 }
 body.flush();
}
