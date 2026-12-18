import * as T from 'three';

// Branches and petioles share one mesh. Each blade folds around its midrib.
export function hangCisternIvy(hall,westWall=false,court=0){
 let seed=23719+217* court;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const V=T.Vector3;
 const shoots=[],faces=[],colors=[],uv=[],indices=[],blades=[];
 const palette=[0x305430,0x4d733d,0x517237,0x456a38,0x527e3e,0x476532];
 const offset=(p,x,y,z)=>p.clone().add(new V(x,y,z));

 function strand(curve,length,radius){
  // A straight, tapered leaf stalk needs only its two endpoints. Preserve
  // the full profile on curved runners where it defines the silhouette.
  const straight=curve.isLineCurve3;
  const rings=straight?1:Math.max(2,Math.ceil(length*18)),sides=straight?3:5;
  const geo=new T.TubeGeometry(curve,rings,radius,sides);
  const pos=geo.attributes.position,base=shoots.length/3,v=new V();
  for(let i=0;i<=rings;i++){
   const t=i/rings,c=curve.getPointAt(t);
   for(let k=0;k<sides;k++){
    v.fromBufferAttribute(pos,i*(sides+1)+k).sub(c).multiplyScalar(1-.79*t).add(c);
    shoots.push(v.x,v.y,v.z);
    if(i===rings)continue;
    const a=base+i*sides+k,b=base+i*sides+(k+1)%sides;
    faces.push(a,b,a+sides,b,b+sides,a+sides);
   }
  }
  geo.dispose();
 }
 function blade(origin,side,size,young){
  const lean=side*(.1+.95*rand()),yaw=(rand()-.5)*1.84;
  const down=new V(Math.sin(lean),-Math.cos(lean),rand()*.9-.42).normalize();
  const across=new V().crossVectors(new V(0,0,1),down).normalize().applyAxisAngle(down,yaw);
  const normal=new V().crossVectors(across,down);
  const tint=new T.Color(young?0x78a145:palette[Math.floor(rand()*palette.length)]);
  const width=.36+.17*rand(),curl=rand()*.28,skew=rand()*.24-.12;
  // Shoulder, small side lobes, then a long pointed tip.
  const outline=[[0,.065],[.07,.65],[.19,.84],[.31,.69],[.39,1],[.5,.63],[.63,.52],[.85,.2],[1,.008]];
  const base=colors.length/3;
  for(let row=0;row<outline.length;row++){
   const [t,w]=outline[row];
   for(let k=-1;k<=1;k++){
    const rounded=.54+.36*Math.sin(18*lean+3*yaw);
    const profile=w+(Math.pow(Math.sin(Math.PI*t),.67)-w)*rounded;
    const lateral=k*profile*width*(1+k*skew);
    const a=origin.clone().addScaledVector(down,size*(t-(row===1?.125*(1-rounded):0)*Math.abs(k)))
     .addScaledVector(across,size*(lateral+skew*t*t))
     .addScaledVector(normal,size*(.13*Math.sin(t*Math.PI)-Math.abs(lateral)*.34+curl*t*t+.12*lateral*t));
    blades.push(a.x,a.y,a.z);
    const f=(.7+.38*t)*(k===0?1.29:k<0?.91:1.04);
    colors.push(tint.r*f,tint.g*f,tint.b*f);
    uv.push(lateral,t);
   }
   if(!row)continue;
   for(let k=0;k<2;k++){
    const a=base+(row-1)*3+k;
    indices.push(a,a+1,a+3,a+1,a+4,a+3);
   }
  }
 }
 function trail(points,radius,scale,fork=true){
  const path=new T.CatmullRomCurve3(points),len=path.getLength();
  strand(path,len,radius);
  let side=rand()<.5?-1:1;
  for(let d=rand()*.055+.02;d<len;d+=scale*(.045+.075*rand())){
   const t=d/len,p=path.getPointAt(t);
   const size=scale*(.085+.08*rand())*(1-.58*t*t);
   const tip=offset(p,side*size*(.25+rand()*.31),size*(rand()*.46-.22),-size*(.14+.38*rand()));
   strand(new T.LineCurve3(p,tip),p.distanceTo(tip),size*.018);
   blade(tip,side,size,t>.83);
   side*=-1;
  }
  if(!fork)return;
  const p=path.getPointAt(.25+.32*rand()),x=side*(.07+rand()*.15);
  const lip= p.y>-.95?.24:.03;
  trail([p,offset(p,x*.64,-.06,-.016),offset(p,x,-.18,-lip),
   offset(p,x*.84,-.26-rand()*.31,-lip-.09)],radius*.51,scale*.74,false);
 }
 if(!westWall&&!court)for(let bay=0;bay<3;bay++)for(const side of [-1,1]){
  const z=2.25+bay*2.82,center=side*2;
  // Several short shoots hug the capital. Only a few grow into long runners.
  for(let i=0;i<8;i++){
   const x=center+(i-3.5)*.154+.063*rand();
   const y=-.38-rand()*.31,dx=(rand()-.5)*.31;
   const drop=(i%3===0?.84:.19)+rand()*.49;
   const front=z-.088-rand()*.09;
   const pts=[new V(x+dx,y+.04,z+.08),new V(x,y,z-.05)];
   for(let j=1;j<=6;j++){
    const t=j/6,h=y-t*drop;
    // The projecting capital extends 28.5 cm toward the camera.
    // Ease over its lip before dropping down the face of the column.
    const lip=.31*T.MathUtils.smoothstep(-h,.56,.99);
    pts.push(new V(x+dx*t+.029*Math.sin(7*t+i),h,front-lip-.034*Math.sin(i+t*6)));
   }
   trail(pts,.007+.007*rand(),bay===0?1:.91,i%2===0);
  }
  const p=new V(center,-1.06,z-.22);
  trail([p,offset(p,-side*.27,.03,-.19),offset(p,-side*.5,.025,-.21),
   offset(p,-side*.62,-.18,-.22),offset(p,-side*.6,-.48,-.22)],.011,.83);
 }
 // Short pinnate fronds sprout from joints and from the upper root forks.
 function fern(base,size){
  for(let j=0;j<6;j++){
   const a=j*2.4+rand()*.54,l=size*(.56+.46*rand());
   const out=new V(Math.cos(a),0,-.18-.75*Math.abs(Math.sin(a))).normalize();
   const across=new V(-out.z,0,out.x);
   const end=base.clone().addScaledVector(out,l);
   end.y+=l*(rand()*.85-.32);
   const curve=new T.QuadraticBezierCurve3(base,offset(base,0,l*.93,0),end);
   strand(curve,curve.getLength(),l*.012);
   for(let k=0;k<17;k++){
    const t=.17+k*.049,p=curve.getPointAt(t),dir=curve.getTangentAt(t);
    const side=k%2?1:-1,span=l*(.045+.19*Math.sin(Math.PI*Math.pow(t,.72)));
    const tint=new T.Color(j%2?0x689040:0x487738).multiplyScalar(.6+.61*t);
    const start=colors.length/3;
    for(const [u,v] of [[0,0],[.43,-.17],[.46,0],[.43,.17],[1,0]]){
     const q=p.clone().addScaledVector(across,side*u*span).addScaledVector(dir,(v+.55*u)*span);
     q.y+=span*(.23*Math.sin(u*Math.PI)-.32*u*u-.47*Math.abs(v));
     blades.push(q.x,q.y,q.z);uv.push(v,u);colors.push(tint.r,tint.g,tint.b);
    }
    for(const index of [0,1,2,0,2,3,1,4,2,2,4,3])indices.push(start+index);
   }
  }
 }
 if(court){
  for(const side of [-1,1]){
   const x=1.8*side;
   for(let i=0;i<9;i++){
    const a=x+side*(rand()-.63)*.9,len=.65+rand()**2*2.1,lean=(rand()-.56)*.69;
    const z=-.93-.1*rand();
    trail([new V(a,6.54,-.57),new V(a,6.51,z),new V(a+lean*.35,6.28-len*.28,z-.04),
     new V(a+lean*.8,6.15-len*.66,z-.12),new V(a+lean,6.07-len,z-.13)],.019,.99+rand()*.45,i%3===0);
   }
   for(let i=0;i<5;i++){
    const a=x+(rand()-.45)*.8;
    trail([new V(a,3.49,-.69),new V(a,3.5,-.94),new V(a+.05,3.19,-.99),new V(a+.16,2.93-rand()*.85,-.98)],.014,1.23,false);
   }
   for(let i=0;i<12;i++){
    const a=side*(1.85+rand()*3.98);
    fern(new V(a,.018,-.83-.31*rand()),.38+.32*rand());
   }
   fern(new V(x,3.43,-.72),.57);
  }
 }else if(westWall){
  for(let i=0;i<16;i++){
   const z=1.52+i*.244,y=-.42-.2*rand(),length=.22+rand()*.64;
   const bend=.13*Math.sin(i*3.73);
   trail([new V(-1.89,y,z),new V(-1.53,y-.09,z),new V(-1.39,y-.2,z+bend),
    new V(-1.36,y-.23-length*.6,z+bend*.7),new V(-1.33,y-.23-length,z+bend*1.5)],.009,.78,i%3===1);
  }
  for(const z of [1.47,2.421,3.48,4.52,5.24]){
   if(z>2&&z<4)fern(new V(-1.48,-1.72,z),.18);fern(new V(-1.26,-3.06,z),.29);
  }
  fern(new V(-.88,-3.05,4.75),.42);
  fern(new V(-.08,-3.06,4.63),.26);
 }else{
 for(const side of [-1,1]){
  for(const bay of [0,1]){
   const z=2.25+bay*2.82,x=side*2;
   fern(new V(x+.14*Math.sin(x*13+bay*9),-1.24,z-.21),.28+.12*rand());
   fern(new V(x-side*.35,-1.25,z-.14),.21);
  }
 }
 fern(new V(-.62,-2.35,6.56),.58);
 fern(new V(.68,-2.54,6.48),.44);
 fern(new V(-1.46,-2.78,6.3),.36);
 trail([new V(.28,-.33,6.49),new V(.41,-.85,6.38),new V(.53,-1.31,6.48),
  new V(.71,-1.53,6.51),new V(.66,-1.95,6.43)],.016,1.13);
 }
 function batch(xyz,idx,material,name){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.name=name;hall.add(mesh);return g;
 }
 batch(shoots,faces,new T.MeshStandardMaterial({color:0x5a512d,roughness:.94,side:T.DoubleSide}),'Cistern ivy runners');
 const ivy=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide});
 ivy.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 bladeUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbladeUV=uv;');
  shader.fragmentShader='varying vec2 bladeUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float u=abs(bladeUV.x),t=bladeUV.y;
    float rib=1.-smoothstep(.004,.022+fwidth(u),u);
    float branch=abs(fract(4.7*(t-.72*u-u*u*.24))-.5);
    float veins=(1.-smoothstep(.006,.046+fwidth(t),branch))*(1.-smoothstep(0.,.4,u));
    diffuseColor.rgb*=.9+.31*rib+.19*veins;
    totalEmissiveRadiance+=diffuseColor.rgb*.11;`);
 };
 const leaves=batch(blades,indices,ivy,'Folded cistern ivy leaves');
 leaves.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 leaves.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
}
