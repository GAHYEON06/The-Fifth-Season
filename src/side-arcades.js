import * as THREE from 'three';

// A blind arcade is cut in relief on uninterrupted side walls. Its shallowest
// stones enter the masonry face and its furthest stones stay within the wall collider.
export function buildSideArcades(room,{heroPlace,ringWedge,extrudedShape,rootedCurve,place,vines}){
 for(const side of [-1,1]){
  if(room.chapter===1 && side===1)continue; // working side sluice
  const center=side>0?-1.85:2.1;
  const face=side*(room.halfWidth-.49);
  const set=(geometry,u,y,proud=0)=>{
   geometry.rotateY(-side*Math.PI/2);
   heroPlace(room,geometry,face-side*proud,y,center+side*u);
  };
  function stone(profile,u,y,depth){
   set(extrudedShape(profile,depth),u,y);
  }
  const spring=1.34,radius=.94;
  // Two piers carried the inner archivolt. One lost its capital with the fallen arch.
  for(const sign of [-1,1]){
   const u=sign*(radius+.07);
   stone([[-.24,0],[.23,0],[.24,.13],[.15,.19],[-.15,.19],[-.23,.14]],u,.04,.108);
   stone([[-.15,0],[.15,0],[.12,.92],[.075,1.02],[-.12,.99]],u,.23,.094);
   if(sign!==side || room.chapter%2===0)
    stone([[-.14,0],[.14,0],[.25,.085],[.25,.16],[-.20,.16],[-.24,.095]],u,1.18,.116);
  }
  for(let i=0;i<11;i++){
   // Leave a contiguous fallen section and one chipped half voussoir.
   const wornEnd=side<0?8:2;
   if(i===wornEnd || i===wornEnd+1)continue;
   const a=i*Math.PI/11+.012,b=(i+1)*Math.PI/11-.012;
   set(ringWedge(radius,radius+.16+(i===5?.06:0),a,b-(i===wornEnd-1?.10:0),.09),0,spring);
  }
  // Projecting central boss with part of the circular rim knocked away.
  const bossY=1.24;
  for(let i=0;i<7;i++){
   if(i===4||i===5&&side<0)continue;
   set(ringWedge(.31,.38,i*.898+.027,(i+1)*.898-.027,.044),0,bossY,.014);
  }
  // Broad folded leaves cast their own small shadows; each blade tapers into the wall.
  for(let i=-2;i<=2;i++){
   const profile=new THREE.Shape();profile.moveTo(0,0);
   profile.quadraticCurveTo(.085,.15,.012,.28);
   profile.quadraticCurveTo(-.067,.13,0,0);
   const blade=new THREE.ExtrudeGeometry(profile,{depth:.038,bevelEnabled:true,bevelThickness:.018,bevelSize:.01,bevelSegments:1,curveSegments:4});
   blade.rotateZ(i*.51);
   set(blade,0,bossY-.14,.033);
  }
  const attachments=[[.62,2.18],[.47,2.09],[.53,1.92],[.38,1.79],[.39,1.61],[.27,1.46],[.32,1.29]];
  const creep=attachments.map(([u,y])=>[face-side*.066,y,center+side*u]);
  rootedCurve(room,creep,.019);
  for(let i=1;i<attachments.length;i++){
   const [u,y]=attachments[i],leafSide=i%2?-1:1;
   place(vines,room,face-side*.087,y-.048,center+side*(u+.055*leafSide),.14,.16,.027,-side*Math.PI/2+.15*leafSide,.92);
  }
 }
}
