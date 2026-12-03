import * as THREE from 'three';
import {weatherBasin,hollowWater} from './hollow-materials.js';

// Ferns follow the shaded outer wall. Each pair of pinnae narrows toward
// the tip, with the two sides folding down from a single arched rachis.
function footFerns(){
 const points=[],tints=[];
 const triangle=(a,b,c,shade)=>{
  for(const point of [a,b,c]){points.push(...point);tints.push(...shade);}
 };
 for(const [x,z,size,start] of [[-.69,.36,.92,1.1],[-.88,.17,.62,3.4],[.78,.31,.78,.4]]){
  for(let f=0;f<5;f++){
   const angle=start+f*2.41, dx=Math.cos(angle),dz=Math.sin(angle),len=size*(.31+.11*Math.sin(f+1));
   const at=(t,side=0,dy=0)=>[x+dx*len*t-dz*side,.035+size*(.33*Math.sin(t*1.93)+.022*f*t)+dy,z+dz*len*t+dx*side];
   const shade=[.084+.014*f,.173+.021*f,.055+.008*f];
   for(let j=0;j<9;j++){
    const t=j/10,next=t+.1;
    triangle(at(t,-.004),at(t,.004),at(next),shade);
    const spread=(.021+.069*Math.sin(Math.PI*(t+.08)))*(1-.53*t)*size;
    for(const side of [-1,1]){
     const tip=at(t+.14,side*spread,-.024),fold=at(t+.065,side*spread*.56,.009);
     triangle(at(t),fold,tip,shade);
     triangle(at(t+.057),tip,fold,[shade[0]*.68,shade[1]*.77,shade[2]*.74]);
    }
   }
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
 geometry.computeVertexNormals();
 const ferns=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.84,side:THREE.DoubleSide}));
 ferns.receiveShadow=true;return ferns;
}

// A worn drinking stone beside the lantern rest. Rings share the same irregular
// outline so the water stays inside the carved lip throughout its rise.
export function makeDrinkingStone(stoneMaterial){
 const group=new THREE.Group();
 group.name='The nursery drinking hollow';
 const sides=60, vertices=[],colors=[],uv=[],indices=[];
 const layers=[[.71,-.33],[1,.12],[.97,.36],[.87,.43],[.77,.38],[.60,.16],[.23,.095],[.001,.09]];
 const shades=['#545046','#797769','#a19a7e','#c0b89a','#847e68','#696551','#645742','#655640'];
 for(let layer=0;layer<layers.length;layer++){
  const [radius,height]=layers[layer];
  for(let i=0;i<sides;i++){
   const angle=i*2*Math.PI/sides;
   const ridge=1+.06*Math.sin(3*angle+.6)+.034*Math.cos(7*angle)+.018*Math.sin(14*angle);
   const grain=Math.sin(i*5+layer)*.026;
   vertices.push(Math.cos(angle)*radius*ridge*.84,height+radius*(.035*Math.sin(angle*3)+grain*.3),Math.sin(angle)*radius*ridge*.66);
   uv.push(.45+Math.cos(angle)*radius*.43+layer*.09,.47+Math.sin(angle)*radius*.41+layer*.07);
   const tone=new THREE.Color(shades[layer]).multiplyScalar(1+grain*2+.08*Math.cos(angle*2));
   colors.push(tone.r,tone.g,tone.b);
   if(layer>0){
    const a=(layer-1)*sides+i,b=(layer-1)*sides+(i+1)%sides;
    indices.push(a,a+sides,b,b,a+sides,b+sides);
   }
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();
 const stone=stoneMaterial?.clone()??new THREE.MeshStandardMaterial();
 stone.vertexColors=true;stone.roughness=.96;stone.color.setHex(0xc0bcb0);
 weatherBasin(stone);
 const basin=new THREE.Mesh(geo,stone);
 basin.castShadow=true;basin.receiveShadow=true;group.add(basin,footFerns());
 const disk=new THREE.CircleGeometry(1,sides);
 // Trace the same lobed contour as the inner wall so the meniscus meets the stone.
 const edge=disk.attributes.position;
 for(let i=1;i<edge.count;i++){
  const x=edge.getX(i),y=edge.getY(i),angle=Math.atan2(-y,x);
  const ridge=1+.06*Math.sin(3*angle+.6)+.034*Math.cos(7*angle)+.018*Math.sin(14*angle);
  edge.setXY(i,x*ridge,y*ridge);
 }
 const surface=new THREE.Mesh(disk,hollowWater());
 surface.rotation.x=-Math.PI/2;group.add(surface);
 const leafShape=new THREE.Shape();
 leafShape.moveTo(-.09,0);leafShape.quadraticCurveTo(-.035,.04,.082,.004);
 leafShape.quadraticCurveTo(.026,-.048,-.09,0);
 const leafGeo=new THREE.ShapeGeometry(leafShape,6);
 const pts=leafGeo.attributes.position;
 for(let i=0;i<pts.count;i++){
  const x=pts.getX(i),y=pts.getY(i);pts.setXYZ(i,x,.16*Math.abs(y)+2*x*x,y);
 }
 leafGeo.computeVertexNormals();
 const leaf=new THREE.Mesh(leafGeo,new THREE.MeshStandardMaterial({color:0xad631f,roughness:.78,side:THREE.DoubleSide}));
 group.add(leaf);
 const ripples=[];
 for(let i=0;i<2;i++){
  const ripple=new THREE.Mesh(new THREE.RingGeometry(.94,1,40),
    new THREE.MeshBasicMaterial({color:0xc1dfcd,transparent:true,depthWrite:false}));
  ripple.rotation.x=-Math.PI/2;group.add(ripple);ripples.push(ripple);
 }
 const drop=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshStandardMaterial({color:0x97c5c4,roughness:.1}));
 drop.scale.set(.018,.037,.018);group.add(drop);
 let fill=0,time=0,initialized=false;
 function update(dt,state){
  if(!initialized){fill=state.heartwoodGrown?1:0;initialized=true;}
  if(!state.heartwoodGrown){fill=0;time=0;}else{fill=Math.min(1,fill+dt*.25);time+=dt;}
  surface.visible=fill>.01;surface.position.y=.108+fill*.227;
  const height=surface.position.y;
  const insideRadius=height<.16 ? .23+.37*(height-.095)/.065 : .60+.17*(height-.16)/.22;
  surface.scale.set(.84*insideRadius,.66*insideRadius,1);
  surface.material.uniforms.elapsed.value=time;
  leaf.position.set(-.06+fill*.53,surface.position.y+.009,.014+fill*.15);
  leaf.rotation.y=.8+fill*1.1;
  const cycle=(time%.83)/.83;
  drop.visible=state.heartwoodGrown;drop.position.set(.04,surface.position.y+.65*(1-cycle*cycle),.018);
  ripples.forEach((ring,i)=>{
   const t=(cycle+i*.50)%1;
   ring.visible=fill>.075;ring.position.set(.04,surface.position.y+.004,.018);
   ring.scale.setScalar((.01+t*.31)*fill);
   ring.material.opacity=(1-t)*.55;
  });
 }
 update(0,{heartwoodGrown:false});initialized=false;
 return {group,update,status:()=>({fill,x:group.position.x,y:group.position.y+surface.position.y,z:group.position.z})};
}
