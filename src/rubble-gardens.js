import * as THREE from 'three';
import {rubbleStone} from './fractured-crown.js';

// A tuft grows in the open interval between two pieces of stone. Positions
// are recorded in world space, so the season field samples the same pocket.
export function plantRubblePockets({rooms,world,yaw,debris,stone,makeBatch}){
 const chips=[],earth=[],sedges=[],ferns=[];
 let seed=45713;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const item=(x,y,z,sx,sy,sz,a,tint)=>({x,y,z,sx,sy,sz,a,tint});
 function pocket(x,z,a,size,fern){
  const dx=Math.cos(a),dz=Math.sin(a);
  earth.push(item(x,-.014,z,.42*size,.067,.28*size,a,.80+random()*.18));
  for(const sign of [-1,1]){
   const r=(.22+.17*random())*size,offset=.11*size+r*.46;
   const chip=item(x+sign*dx*offset,.024,z+sign*dz*offset,r,.11+random()*.08,r*.72,a+random()*.7,.78+random()*.23);
   chip.rz=sign*(.12+random()*.21);chips.push(chip);
  }
  for(let i=0;i<3;i++){
   const along=(i-1)*.068*size,s=size*(.60+random()*.40);
   (fern&&i===1?ferns:sedges).push(item(x-dz*along,.013,z+dx*along,s,s,s,a+random()*6,.75+random()*.22));
  }
 }
 for(const r of rooms){
  const a=yaw(r), side=r.chapter%2?1:-1;
  for(const [u,v,s] of [[-.55,-.71,.95],[.09,-.87,1.24],[.57,-.67,.79]]){
   const p=world(r,u*side+.10*Math.sin(3*r.chapter+u*6),r.frontZ+v+.14*Math.cos(r.chapter+u*4));
   pocket(p.x,p.z,a+.65*side+u*.9,s*(.93+.19*Math.sin(r.chapter+u*5)),true);
  }
 }
 // At existing fallen fragments use their actual footprint to locate a
 // sheltered edge. Add neighbouring chips so even an isolated fragment
 // holds a small wedge of humus against its broken face.
 for(let i=0;i<debris.length;i+=4){
  const d=debris[i],offset=d.sx*.5+.09;
  pocket(d.x+Math.cos(d.a)*offset,d.z-Math.sin(d.a)*offset,-d.a,.55+random()*.35,i%3===0);
 }
 function plantGeometry(fern){
  const positions=[],colors=[],indices=[];
  function blade(rows,angle,width,hue){
   const first=positions.length/3,n=rows.length;
   for(let j=0;j<n;j++){
    const [x,y,z]=rows[j],t=j/(n-1),w=width*(j===n-1?.025:Math.sin(.24+t*2.9));
    for(const side of [-1,0,1]){
     positions.push(x-side*Math.sin(angle)*w,y+(side===0?.24*w:0),z+side*Math.cos(angle)*w);
     const tone=(.57+.43*t)*(side===0?1:side<0?.82:.94);
     colors.push(hue* tone,(hue+.19)*tone,(hue*.53)*tone);
    }
    const k=first+j*3;
    if(j)indices.push(k-3,k-2,k,k-2,k+1,k,k-2,k-1,k+1,k-1,k+2,k+1);
   }
  }
  for(let j=0;j<(fern?5:15);j++){
   const a=j*2.399+.25*random(),h=(fern?.57:.37)*(.55+.65*random()),l=(fern?.45:.23)*(.44+.7*random());
   const axis=t=>[Math.cos(a)*l*t*t,h*(t-(fern?.49:.23)*t*t),Math.sin(a)*l*t*t];
   blade([0,.2,.45,.73,1].map(axis),a,fern?.006:.017,.43+random()*.22);
   if(fern)for(let k=1;k<7;k++)for(const side of [-1,1]){
    const t=(k+(side>0?.22:0))/8,[x,y,z]=axis(t),b=a+side*(1.30-.36*t),len=.10*(1-t*.75);
    blade([[x,y,z],[x+.45*len*Math.cos(b),y+.022,z+.45*len*Math.sin(b)],[x+len*Math.cos(b),y+.011,z+len*Math.sin(b)]],b,.022*(1-.52*t),.46);
   }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
 }
 const mineral=rubbleStone();
 makeBatch(mineral,stone,chips,'Loose shale around rooted joints');
 const soil=new THREE.MeshStandardMaterial({color:0x514637,roughness:1});
 makeBatch(mineral,soil,earth,'Humus sheltered by fallen masonry');
 const leaf=new THREE.MeshStandardMaterial({color:0xa8bd82,vertexColors:true,roughness:.88,side:THREE.DoubleSide});
 leaf.userData.plantForm='herb';
 makeBatch(plantGeometry(false),leaf,sedges,'Sedges rooted in rubble pockets');
 makeBatch(plantGeometry(true),leaf,ferns,'Small spleenworts between fallen stones');
}
