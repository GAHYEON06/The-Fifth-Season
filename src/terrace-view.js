import {flumeWater} from './flume-water.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {terraces,race} from './terrace-height.js';

export function makeTerraces(group,rooms,stone){
 const parts=[];
 function piece(r,geo,x,y,z,tone){
  const g=geo.index?geo.toNonIndexed():geo;
  g.rotateY(Math.atan2(r.dx,r.dz)).translate(r.x+x*r.dz+z*r.dx,y,r.z-x*r.dx+z*r.dz);
  const p=g.attributes.position,c=[],n=g.attributes.normal,uv=g.attributes.uv;
  const tint=new T.Color(tone);
  for(let i=0;i<p.count;i++){
   const h=p.getY(i),top=Math.abs(n.getY(i))>.6;
   uv.setXY(i,(Math.abs(n.getX(i))>.65?p.getZ(i):p.getX(i))*.47,(top?p.getZ(i):h)*.47);
   const f=.78+.19*Math.min(1,h*3)+.06*Math.sin(p.getX(i)*11+p.getZ(i)*3);
   c.push(tint.r*f,tint.g*f,tint.b*f);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));parts.push(g);
 }
 for(const t of terraces){
  const r=rooms[t.chapter-1];
  for(let i=0;i<t.steps;i++){
   const radius=t.radius-t.tread*i, y=i*t.rise;
   const ring=(a,b,h,mid,color)=>piece(r,new T.CylinderGeometry(a,b,h,t.sides),t.x,mid,t.z,color);
   ring(radius-.04,radius-.017,t.rise-.04,y+t.rise*.5-.024,t.chapter===3?0xc89871:0xabaac6);
   ring(radius-.014,radius,.052,y+t.rise-.026,t.chapter===3?0xe8c298:0xd3cae3);
   // Staggered joints confined to the tread, with a solid central flagstone.
   const end=i===t.steps-1?radius*.54:radius-t.tread;
   const gap=Math.PI*2/t.sides;
   for(let k=i%2;k<t.sides;k+=2){
    const a=k*gap;
    const seam=new T.BoxGeometry(.013,.009,radius-end-.021);
    seam.translate(0,0,(radius+end-.012)*.5).rotateY(a);
    piece(r,seam,t.x,y+t.rise,t.z,0x302c1d);
   }
  }
 }
 const r=rooms[1],b=race,H=b.rise*b.steps,D=(b.run-b.flat)/b.steps;
 // Corner wear uses each local vertex position as its key. Duplicated
 // vertices in the bevel share displacement, avoiding seams along the tread.
 function block(x,y,z,w,h,d,color,round=.022){
  const g=new RoundedBoxGeometry(w,h,d,1,round),p=g.attributes.position;
  const seed=12.31*x+z*7.13+y*3.99;
  for(let j=0;j<p.count;j++){
   const a=p.getX(j),b=p.getY(j),c=p.getZ(j);
   const edge=1-T.MathUtils.smoothstep(Math.min(w*.5-Math.abs(a),d*.5-Math.abs(c)),0,.045);
   const shoulder=T.MathUtils.smoothstep(b,h*.5-.047,h*.5);
   const chipped=Math.pow(.5+.5*Math.sin(seed+33*a+7*b+18*c),3);
   const delta=edge*shoulder*(.003+.021*chipped);
   p.setXYZ(j,a-delta*Math.sign(a)*.45,b-delta,c-delta*Math.sign(c)*.37);
  }
  g.computeVertexNormals();
  piece(r,g,x,y,z,color);
 }
 // Ferns and moss are rooted on the outside of parapets and in open
 // joints only. Their highest frond stays below the player's sightline.
 const plants=[];
 let state=1829;
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 function patch(x,y,z,side,size){
  function push(geo,color){
   const g=geo.index?geo.toNonIndexed():geo;
   const p=g.attributes.position,c=new T.Color(color),arr=[];
   for(let j=0;j<p.count;j++){
    const light=.52+.55*T.MathUtils.smoothstep(p.getY(j),y-.02,y+size*.5);
    arr.push(c.r*light,c.g*light,c.b*light);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(arr,3));
   plants.push(g);
  }
  for(let i=0;i<7;i++){
   const scale=(.15+.14*rand())*size;
   push(new T.IcosahedronGeometry(scale,0).scale(1.21,.58,.84)
    .translate(x+(rand()-.5)*size,y-.03*rand(),z+(rand()-.5)*.055),i%3?0x4c662d:0x798040);
  }
  for(let i=0;i<5;i++){
   const a=rand()*Math.PI,reach=size*(.55+.67*rand());
   const leaf=new T.PlaneGeometry(1,1,2,6),p=leaf.attributes.position;
   for(let j=0;j<p.count;j++){
    const t=p.getY(j)+.5,u=p.getX(j),w=u*Math.sin(t*3.10)*size*.22;
    p.setXYZ(j,x+reach*t*Math.cos(a)-w*Math.sin(a),
      y+size*(1.13*t-.93*t*t+.28*Math.sin(t*2.84)-.12*Math.abs(u)),
      z+side*(reach*t*Math.sin(a)+w*Math.cos(a)));
   }
   leaf.computeVertexNormals();
   push(leaf,i%2?0x648340:0x829744);
  }
 }
 const colors=[0x9db29e,0xb3b4a1,0x8fa49b,0xc1baa1,0xa9bcb1];
 const ash=0x738c80,cap=0xc6c2a5;
 for(const s of [-1,1]){
  // A recessed string course carries projecting, worn tread stones.
  for(let i=0;i<b.steps;i++){
   const h=(i+1)*b.rise,x=s*(b.run-(i+.5)*D),split=.29*Math.sin(2.4*i+s);
   block(x,h*.5-.057,b.z,D+.001,h-.04,1.74,ash);
   for(const side of [-1,1]){
    const d=.91-side*split;
    block(x+.012*s,h-.06,b.z+split+side*d*.5,D+.033,.12,d-.008,colors[(i+(side+1)*2)%5],.026);
    // Leave a recess in the western stringer for the outfall bowl.
    if(s<0&&side<0&&i>=9)continue;
    const curb=b.z+side*1.035;
    block(x,h*.5+.092,curb,D-.003,h+.216,.248,ash);
    block(x,h+.217,curb,D+.012,.092,.281,colors[(i+2)%5]);
    if(rand()>.58)patch(x,h+.26,curb+side*.112,side,.077+.108*rand());
   }
  }
  for(let i=0;i<6;i++){
   block(s*2.075,.193+i*.377,b.z,.85,.38,2.39,colors[(i+1)%5]);
  }
  for(const f of [-1,1]){
   block(s*2.07,.146,b.z+f*1.1,1.04,.32,.36,ash);
   block(s*2.07,1.49,b.z+f*1.14,.97,.16,.34,cap);
  }
 }
 // Elliptical intrados, stone wedges cut flush against the slab above.
 function wedge(a,b,outer,depth,offset,tint){
  const shape=new T.Shape();
  const curve=t=>[1.66*Math.cos(t),1.54+.64*Math.sin(t)];
  const [x,h]=curve(a),[u,v]=curve(b);
  shape.moveTo(x,h);shape.lineTo(u,v);
  if(outer){
   for(const t of [b,a])shape.lineTo(1.94*Math.cos(t),1.54+.905*Math.sin(t));
  }else{shape.lineTo(u,H-.18);shape.lineTo(x,H-.18)}
  shape.closePath();
  piece(r,new T.ExtrudeGeometry(shape,{depth,bevelThickness:.008,bevelSize:.006,bevelSegments:1}),0,0,offset-depth/2,tint);
 }
 for(let i=0;i<15;i++){
  const a=i*Math.PI/15,c=(i+1)*Math.PI/15;
  wedge(a,c,false,2.30,b.z,ash);
  for(const f of [-1,1])wedge(a+.007,c-.007,true,.168,b.z+f*1.203,i===7?cap:colors[i%5]);
 }
 for(let i=0;i<8;i++){
  const x=(i-3.5)*.625;
  block(x,H-.107,b.z,.624,.214,2.43,colors[(3*i)%5]);
  block(x,H+.114,-1.62,.62,.25,.225,ash);
  block(x,H+.268,-1.62,.621,.094,.279,cap);
  if(i%3!==1)patch(x-.28,H+.308,-1.51,1,.17);
  if(i!==3)patch(x+.27,H+.119,-4.007,-1,.13);
  for(const z of [-3.965,-3.37])block(x,H+.054,z,.624,.132,.146,colors[i%5]);
 }
 for(const side of [-1,1]){
  block(side*2.31,H+.213,-1.62,.302,.45,.31,ash);
  block(side*2.31,H+.46,-1.62,.363,.085,.364,cap);
 }
 block(-2.89,1.009,-3.67,.79,2.04,.668,ash);
 block(2.56,H+.098,-3.67,.14,.21,.69,ash);
 const fringe=new T.Mesh(mergeGeometries(plants),
  new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide}));
 fringe.name='Mill stair · maidenhair and damp moss';
 fringe.rotation.y=Math.atan2(r.dx,r.dz);fringe.position.set(r.x,0,r.z);
 fringe.receiveShadow=true;group.add(fringe);
 for(const g of plants)g.dispose();
 const mat=stone;
 const stairs=new T.Mesh(mergeGeometries(parts),mat);
 stairs.name='Mill race and stepped reading courts';stairs.receiveShadow=stairs.castShadow=true;group.add(stairs);
 for(const g of parts)g.dispose();
 return flumeWater(group,r,{length:2*b.flat,z:-3.67,y:H+.05,width:.45});
}
