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

export function firShoots(source,count=500){
 source.computeBoundingBox();
 const bounds=source.boundingBox,centre=bounds.getCenter(new THREE.Vector3());
 const h=bounds.max.y-bounds.min.y,original=source.attributes.position;
 const positions=[],colours=[],uv=[],indices=[];
 let seed=8287;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<count;i++){
  const anchor=new THREE.Vector3().fromBufferAttribute(original,Math.floor(random()*original.count));
  const angle=Math.atan2(anchor.z-centre.z,anchor.x-centre.x)+(random()-.5)*1.23;
  const dx=Math.cos(angle),dz=Math.sin(angle),length=h*(.093+.061*random());
  const breadth=length*(.31+.12*random()),roll=(random()-.5)*1.22;
  const tipLift=(random()-.39)*.59,fold=.14+random()*.22,shade=.72+random()*.32;
  const start=positions.length/3;
  for(let j=0;j<=2;j++){
   const t=j/2;
   for(const side of [-1,0,1]){
    const across=side*breadth,along=(t-.45)*length;
    positions.push(anchor.x+dx*along-dz*across,anchor.y+length*(tipLift*t-.17*t*t)+across*roll-Math.abs(across)*fold+length*.085*Math.sin(t*Math.PI),anchor.z+dz*along+dx*across);
    uv.push((side+1)/2,t);
    const value=shade*(.92+.12*t+(side===0?.04:0));
    colours.push(value*.95,value,value*.94);
   }
  }
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
   const a=start+j*3+k;
   indices.push(a,a+1,a+3,a+3,a+1,a+4);
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();
 return geo;
}
