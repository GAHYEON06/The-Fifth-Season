import * as THREE from 'three';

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
 const basin=new THREE.Mesh(geo,stone);
 basin.castShadow=true;basin.receiveShadow=true;group.add(basin);
 const surface=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshStandardMaterial({
  color:0x638f89,metalness:.21,roughness:.22,transparent:true,opacity:.87
 }));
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
  surface.scale.set(.16+.42*fill,.13+.33*fill,1);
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
