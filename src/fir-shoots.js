import * as THREE from 'three';

// Each cutout is a complete fir shoot. The centreline and the side shoots carry
// their own needles; the empty space around them remains open to the sky.
function firAtlas(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');
 let seed=7391;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const twig=(x,y,ex,ey,width,color)=>{
  ctx.lineWidth=width;ctx.lineCap='round';ctx.strokeStyle=color;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
 };
 const needle=(x,y,dx,dy,width,lit)=>{
  const len=Math.hypot(dx,dy),nx=-dy/len*width,ny=dx/len*width;
  const tone=lit+random()*.15;
  const green=78+Math.floor(tone*80);
  ctx.fillStyle='rgb('+[green*.76,green,green*.64].map(Math.round).join(',')+')';
  ctx.beginPath();ctx.moveTo(x,y);
  ctx.quadraticCurveTo(x+dx*.43+nx,y+dy*.43+ny,x+dx,y+dy);
  ctx.quadraticCurveTo(x+dx*.59-nx*.56,y+dy*.59-ny*.56,x,y);ctx.fill();
 };
 const shoot=(x,y,ex,ey,count,light)=>{
  const dx=ex-x,dy=ey-y,len=Math.hypot(dx,dy);
  const nx=-dy/len,ny=dx/len;
  twig(x,y,ex,ey,2.8,'#786f49');
  for(let j=0;j<count;j++){
   const t=(j+.3)/count;
   for(const side of [-1,1]){
    const u=Math.min(.99,t+random()*.035),px=x+dx*u,py=y+dy*u;
    const spread=(11+14*Math.sin(Math.PI*t))*(.75+random()*.38);
    const reach=11+17*t+random()*8;
    needle(px,py,dx/len*reach+nx*side*spread,dy/len*reach+ny*side*spread,2.6+random()*1.9,light+.23*t);
   }
  }
 };
 const spine=t=>[251+18*Math.sin(t*Math.PI*1.35),489-457*t];
 for(let i=0;i<15;i++){
  const t=(i+.3)/16;
  for(const side of [-1,1]){
   const u=t+(side<0?.015:0),[x,y]=spine(u);
   const spread=(63+93*Math.sin(Math.PI*(u+.11)))*(1-u*.42)*(.86+.22*random());
   shoot(x,y,x+side*spread,y-(44+32*Math.sin(u*3)+random()*21),14,.22+.29*t);
  }
 }
 for(let j=0;j<10;j++)twig(...spine(j/10),...spine((j+1)/10),3.8-j*.21,'#7c754d');
 shoot(...spine(.80),...spine(1),17,.65);
 const tex=new THREE.CanvasTexture(canvas);
 tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 return tex;
}

export function firShootMaterial(name){
 return new THREE.MeshStandardMaterial({
  name,map:firAtlas(),vertexColors:true,color:0xd4debd,roughness:.88,
  side:THREE.DoubleSide,alphaTest:.265,alphaToCoverage:true,
  emissive:0x43503c,emissiveIntensity:.12
 });
}


// Both buffers are built from the same branch curves. Forks start on a bough,
// needles start on a fork, and the upright leader continues through the crown.
export function growFir(source, seed, distant=false){
 source.computeBoundingBox();
 const bounds=source.boundingBox, size=bounds.getSize(new THREE.Vector3());
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const wood={positions:[],colors:[],uv:[],indices:[]};
 const needles={positions:[],colors:[],uv:[],indices:[],anchors:[]};
 const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
 const h=size.y, lean=random()*2*Math.PI;
 const trunk=t=>vec(Math.cos(lean)*h*.027*t*t,bounds.min.y-h*.03+t*h,Math.sin(lean)*h*.027*t*t);
 const tube=(point,radius,steps,sides,stem=false)=>{
  const base=wood.positions.length/3;
  for(let j=0;j<=steps;j++){
   const t=stem?(j/steps)**1.55:j/steps,c=point(t);
   const tangent=point(Math.min(1,t+.001)).sub(point(Math.max(0,t-.001))).normalize();
   const axis=Math.abs(tangent.y)>.8?vec(1,0,0):vec(0,1,0);
   const normal=axis.cross(tangent).normalize(),bitangent=tangent.clone().cross(normal);
   for(let k=0;k<sides;k++){
    const a=2*Math.PI*k/sides;
    const rootShoulder=stem?.048*h*Math.exp(-t*28)*(.36+.64*(.5+.5*Math.cos(5*a+lean+.43*Math.sin(2*a)))**2):0;
    const rad=radius(t)*(1+.055*Math.cos(a*3))+rootShoulder;
    const v=c.clone().addScaledVector(normal,rad*Math.cos(a)).addScaledVector(bitangent,rad*Math.sin(a));
    wood.positions.push(v.x,v.y,v.z);wood.uv.push(k/sides,t);
    const tone=.83+.14*Math.sin(a*2.1)+.10*t;
    wood.colors.push(tone,tone*.93,tone*.82);
    if(j<steps){const i=base+j*sides+k,n=base+j*sides+(k+1)%sides;wood.indices.push(i,n,i+sides,n,n+sides,i+sides);}
   }
  }
 };
 const spray=(origin,angle,length,rise)=>{
  const base=needles.positions.length/3,dx=Math.cos(angle),dz=Math.sin(angle);
  const width=length*(.28+.09*random()),roll=(random()-.5)*.85,shade=.79+.24*random();
  for(let j=0;j<=2;j++)for(const side of [-1,0,1]){
   // The atlas stem starts just inside its bottom margin.
   const t=j/2,u=(t-.045)/.90,w=side*width;
   const y=length*(rise*u+.085*Math.sin(u*Math.PI))+w*roll-Math.abs(w)*.22;
   needles.positions.push(origin.x+dx*u*length-dz*w,origin.y+y,origin.z+dz*u*length+dx*w);
   needles.anchors.push(origin.x,origin.y,origin.z);
   needles.uv.push((side+1)/2,t);const value=shade*(.93+.10*t);needles.colors.push(value*.95,value,value*.94);
  }
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){const i=base+j*3+k;needles.indices.push(i,i+1,i+3,i+3,i+1,i+4);}
 };
 tube(trunk,t=>h*(.0009+.023*Math.pow(1-t,1.25)),distant?8:16,distant?10:24,true);
 for(let tier=0;tier<9;tier+=distant?2:1){
  const level=.12+tier*.095,phase=tier*2.399+random()*.64;
  const count=distant?4:level>.8?4:5;
  for(let arm=0;arm<count;arm++){
   const t0=level+(random()-.5)*.043,root=trunk(t0);
   const angle=phase+(arm+random()*.34)*Math.PI*2/count;
   const span=.46*Math.hypot(size.x*Math.cos(angle),size.z*Math.sin(angle))*Math.pow(1-t0,.72)*(.83+.21*random());
   const curl=(random()-.5)*.46,droop=.17+.21*random(),rise=.07+.13*random();
   const bough=t=>{
    const a=angle+curl*t;
    return root.clone().add(vec(Math.cos(a)*span*t,span*(-droop*Math.sin(t*Math.PI)+rise*t*t),Math.sin(a)*span*t));
   };
   tube(bough,t=>h*(.0006+.0072*(1-t0)*(1-t)**1.2),distant?2:4,distant?3:5);
   for(let k=0;k<5;k+=distant?2:1){
    const joint=.22+k*.135+random()*.045, start=bough(joint);
    const a=angle+curl*joint+(k%2?1:-1)*(.54+.45*random());
    const reach=span*(.28+.18*(1-joint)),lift=.08+.21*random();
    const fork=t=>start.clone().add(vec(Math.cos(a)*reach*t,reach*(lift*t-.12*Math.sin(t*Math.PI)),Math.sin(a)*reach*t));
    if(!distant)tube(fork,t=>h*(.00032+.00165*(1-t)*(1-.5*t0)),2,3);
    const fanLength=h*(.081+.048*random())*(1-.38*t0);
    if(!distant){
     spray(fork(.22),a+(k%2?.63:-.63),fanLength*.85,lift*.45);
     spray(fork(.57),a+(k%2?-.42:.42),fanLength*.91,lift*.67);
    }
    spray(fork(distant?0:.93),a,fanLength*(distant?1.68:1),lift);
   }
   spray(bough(.95),angle+curl,h*(.087+.035*random())*(1-.36*t0),.24);
  }
 }
 for(let i=0;i<7;i++)spray(trunk(.94+i*.007),lean+i*2.4,h*.044,.82);
 const geometry=data=>{
  const g=new THREE.BufferGeometry();
  for(const [key,values,width] of [['position',data.positions,3],['color',data.colors,3],['uv',data.uv,2]])g.setAttribute(key,new THREE.Float32BufferAttribute(values,width));
  if(data.anchors)g.setAttribute('leafAnchor',new THREE.Float32BufferAttribute(data.anchors,3));
  g.setIndex(data.indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 };
 const foliage=geometry(needles);
 foliage.userData.crownGrid='shoot';
 return {wood:geometry(wood),needles:foliage};
}
