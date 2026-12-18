import * as T from 'three';

// A single small mipmapped relief pattern for all three species. The texture
// follows the curving blade coordinates and fades out to neutral at the stalk.
let veins;
function venation(){
 if(veins)return veins;
 const N=128,data=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=(x+.5)*2/N-1,t=(y+.5)/N,r=Math.abs(u);
  const arch=t-r*(.075+.119*r)+(u<0?.032:0)+.013*Math.sin(22*t+u*5);
  const vein=arch*6-Math.round(arch*6);
  const line=Math.exp(-Math.pow(vein*13,2))*(1-.77*r);
  const rib=Math.exp(-r*r*(330+890*t))*(1-.62*t);
  const cell=Math.sin(44*u-18*t+3*Math.sin(21*t))*Math.sin(49*arch+1.3*u);
  const grain=Math.sin(197*x+113*y+x*y*.02);
  const v=Math.min(255,145+31*t+72*line+105*rib+8*grain+8*cell+38*r**9+11*Math.cos(vein*6.28));
  data.set([Math.min(255,v+26*line+22*r**7),v,Math.round(v*(1-.31*rib)),255],4*(y*N+x));
 }
 veins=new T.DataTexture(data,N,N);
 veins.generateMipmaps=true;veins.minFilter=T.LinearMipmapLinearFilter;
 veins.magFilter=T.LinearFilter;veins.needsUpdate=true;return veins;
}

// Shared close-up atlas. The left half follows the veins in a grass blade,
// the right half follows fine striations radiating from a petal's throat.
let silk;
function meadowSurface(){
 if(silk)return silk;
 const n=128,pixels=new Uint8Array(n*n*8);
 for(let y=0;y<n;y++)for(let x=0;x<2*n;x++){
  const u=(x%n+.5)*2/n-1,t=y/(n-1),r=Math.abs(u);
  const grain=3*Math.sin(197*x+113*y+x*y*.02);
  const ray=u*(.59+.41*t)+.016*Math.sin(u*12+t*13);
  const veins=Math.abs(Math.cos(ray*22))**12;
  const shine=239+grain+9*Math.sin(52*ray)-30*veins*(1-.72*t)+15*r**7;
  const rib=199+grain+41*Math.exp(-r*r*135)+10*Math.cos(ray*29)+17*r**6;
  const v=x<n?rib:shine;
  const edge=x<n?16*r**7:12*t**4;
  const i=4*(x+2*y*n);
  pixels.set([Math.min(255,v+edge),Math.min(255,v),Math.min(255,v-edge),255],i);
 }
 silk=new T.DataTexture(pixels,n*2,n);
 silk.generateMipmaps=true;silk.minFilter=T.LinearMipmapLinearFilter;
 silk.magFilter=T.LinearFilter;silk.needsUpdate=true;
 return silk;
}

// Each blade has a stationary petiole and a furled, upright rest shape.
// A delayed tip and two side folds let the midrib lead the blade open.
export function sapling(wood,type,count,close=false){
 const xyz=[],colors=[],fold=[],uv=[],indices=[];
 function vertex(p,color,u=.5,t=0){
  xyz.push(...p);colors.push(color.r,color.g,color.b);uv.push(u,t);
  fold.push(...(p.bud||p),p.delay||0);
  return xyz.length/3-1;
 }
 function blade(base,a,w,h,d,tint,lag=0,leaf=false,petal=false){
  const ca=Math.cos(a),sa=Math.sin(a),L=Math.hypot(h,d);
  const phase=8*a+base[1]*12,roll=Math.sin(phase)*.47;
  const bend=(leaf?.16:.13)*L*(1+.35*Math.sin(phase*2));
  const rows=leaf?9:petal?(close?9:wood?6:4):close?7:3;
  const cols=close&&petal?6:leaf||wood||close?4:2;
  const pigment=new T.Color(tint),shade=new T.Color();
  const start=vertex(base,pigment.clone().multiplyScalar(.53),wood?.5:petal?.75:.25);
  let prev=start;
  for(let i=1;i<=rows;i++){
   const t=.5-.5*Math.cos(i/rows*Math.PI),wave=Math.sin(Math.PI*t);
   const profile=leaf?(type===0?.52:type===1?.86:.68)+.3*t*t:.84;
   const radius=petal?w*Math.pow(wave,wood?.44:[.51,.48,.36,.4][type])*(.54+.79*t):
      w*Math.pow(wave,profile)*(1+.11*Math.cos(phase)+(.5-t)*.24+.016*Math.sin(phase+19*t));
   const row=xyz.length/3,tip=i===rows;
   for(let j=0;j<=(tip?0:cols);j++){
    const u=tip?0:j*2/cols-1,side=u*radius*(1+.068*u*Math.sin(phase+t*9));
    const x=side+(petal?.14:.42)*w*t*t*Math.sin(phase+.8);
    // Scale every shoulder offset by the actual blade width. A fixed
    // edge offset would pinch into a spike at the last row of the bud.
    const edge=u*radius/w;
    const curl=!wood&&petal?.007*t*t*Math.sin(phase+edge*4)*Math.abs(edge):0;
    const arch=petal?curl+.19*radius*u*u+.09*side*roll+.15*L*(t*t-t)+.003*Math.sin(t*9+phase)*edge*edge:
     bend*wave+side*roll*t+radius*(.24*u*u+.061*Math.sin(10*t+phase)*u);
    // Curve the lip backward at both shoulders and taper the tip into the
    // final arc. Each petal carries its own asymmetric twist.
    const lip=petal?t*t*(.057*edge*edge+.016*edge*Math.sin(phase)):0;
    const z=d*(t-lip)-arch*h/L,y=h*t+arch*d/L+(petal?.006*t*t*Math.sin(phase+edge*4):0);
    const dx=ca*x+sa*z,dz=ca*z-sa*x;
    const p=[base[0]+dx,base[1]+y,base[2]+dz];
    p.bud=[base[0]+dx*.09,base[1]+t*L*.88,base[2]+dz*.09];
    if(petal){
     // A closed flower has a rounded belly and a short neck, with the
     // petals still meeting the same receptacle throughout the morph.
     const belly=L*(.19*wave+.039*t),half=side*.33;
     p.bud=[base[0]+ca*half+sa*belly,base[1]+L*(.72*t+.066*wave),base[2]+ca*belly-sa*half];
    }
    p.delay=lag+.2*t+Math.abs(edge)*(petal?.041:.072);
    const gain=leaf?.53+.71*t+.085*Math.sin(phase)+.127*u*u:.79+.24*t;
    shade.copy(pigment).multiplyScalar(gain);
    if(petal){
     shade.g*=.46+.67*t;shade.b*=.58+.51*t;
     shade.multiplyScalar(.96+.075*Math.sin(phase)+.15*t*t+.08*u*u);
    }
    if(!wood&&petal&&type===2&&t<.39)shade.lerp(new T.Color(0x532526),.74*(1-t/.39));
    vertex(p,shade,wood?(leaf?.5+.5*u:.5):(petal?.75:.25)+.242*u,leaf||!wood?t:0);
   }
   for(let k=0;k<cols;k++){
    if(i===1)indices.push(start,row+k,row+k+1);
    else if(tip)indices.push(prev+k,row,prev+k+1);
    else indices.push(prev+k,row+k,prev+k+1,prev+k+1,row+k,row+k+1);
   }
   prev=row;
  }
 }
 function stem(a,b,r,s,color){
  // A horizontal petiole needs a cross section perpendicular to the shoot.
  const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
  const u=new T.Vector3(1,0,0);
  if(Math.abs(axis.x)>.94)u.set(0,0,1);
  u.cross(axis).normalize();
  const v=u.clone().cross(axis),n=r>.014?6:3,start=xyz.length/3;
  const tint=new T.Color(color);
  for(let j=0;j<n;j++){
   const angle=j*Math.PI*2/n;
   const offset=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
   vertex(new T.Vector3().fromArray(a).addScaledVector(offset,r).toArray(),tint);
   vertex(new T.Vector3().fromArray(b).addScaledVector(offset,s).toArray(),tint);
   const m=start+j*2,k=start+((j+1)%n)*2;
   indices.push(m,m+1,k+1,m,k+1,k);
  }
 }
 function flower(tip,n,w,h,d,tint,lag,azimuth=0){
  const first=xyz.length/3;
  for(let j=0;j<n;j++){
   const inner=j%2;
   const phase=j*2.4+tip[1]*14;
   blade(tip,j*6.283/n+.06*Math.sin(4*j),w*(1+.083*Math.cos(phase)),h+.012*inner+.007*Math.cos(j*4),
    d*(1-.17*inner+.073*Math.sin(phase)),tint,lag+.05*inner+.025*Math.cos(phase),false,true);
  }
  // Anthers taper back into the cup. Each filament unfolds with the flower.
  const amber=new T.Color(0xe1851c),pollen=new T.Color(0xffdc67);
  for(let j=0;j<6;j++){
   const b=j*2.4,r=.021*Math.sqrt(j/6),height=.031+.011*Math.sin(j*6.1);
   const root=vertex(tip,amber),cx=Math.cos(b)*r,cz=Math.sin(b)*r;
   for(const [X,Y,Z] of [[-.007,0,0],[.004,0,.006],[.004,0,-.006],[0,.009,0]]){
    const point=[tip[0]+cx+X,tip[1]+height+Y,tip[2]+cz+Z];
    point.bud=[tip[0],tip[1]+.005,tip[2]];point.delay=lag+.07;
    vertex(point,pollen);
   }
   for(let q=0;q<3;q++){
    const a=root+1+q,b=root+1+(q+1)%3;
    indices.push(root,a,b,root+4,b,a);
   }
  }
  if(!wood){
   const centre=new T.Color(type===2?0x522c32:0xaa5714);
   const spike=vertex([tip[0],tip[1]+.03,tip[2]],centre.clone().lerp(pollen,.48));
   const rim=xyz.length/3;
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,r=.026+.002*(i%2);
    vertex([tip[0]+Math.cos(a)*r,tip[1]+.006,tip[2]+Math.sin(a)*r],centre);
    indices.push(spike,rim+(i+1)%12,rim+i);
   }
   for(let i=spike;i<rim+12;i++){
    fold[i*4]=tip[0];fold[i*4+1]=tip[1]+.005;fold[i*4+2]=tip[2];fold[i*4+3]=lag+.07;
   }
  }
  {
   // Face blossoms out of the crown, rotating both rest and open shapes.
   const axis=new T.Vector3(Math.cos(azimuth),0,-Math.sin(azimuth));
   const pivot=new T.Vector3(...tip),v=new T.Vector3();
   const tilt=wood?.97+.24*Math.sin(azimuth):.32+.19*Math.cos(azimuth+type);
   for(const [buffer,stride] of [[xyz,3],[fold,4]])for(let i=first;i<xyz.length/3;i++)
    v.fromArray(buffer,i*stride).sub(pivot).applyAxisAngle(axis,tilt).add(pivot).toArray(buffer,i*stride);
  }
 }
 if(wood){
  // Hazel stools, long drooping willow sprays and a pale flowering fruit tree.
  const bark=[0x654229,0x514535,0x996950][type],arms=[6,10,8][type];
  const hues=[[0x83ab34,0x406329,0xa6c548],[0xb2c66b,0x669442,0x809e5e],[0x70a034,0x92b64a,0x457833]][type];
  const trunk=type===0?0:type===1?1.43:.91;
  if(trunk)stem([0,-.07,0],[0,trunk+.01,0],.077,.036,bark);
  for(let k=0;k<arms;k++){
   const a=k*2.4,start=trunk?trunk*(.49+.51*k/(arms-1)):-.07;
   let prev=[0,start,0];
   for(let i=1;i<=8;i++){
    const t=i/8,d=(type===1?.83:.6)*Math.sin(t*1.65)*(.8+.33*Math.cos(k*7));
    const y=type===1?Math.sin(t*2.92)*.88:t*(type===0?1.2+k*.15:.85+.28*Math.sin(k*5));
    const p=[d*Math.sin(a),start+y,d*Math.cos(a)];
    stem(prev,p,.041-.004*i,.037-.004*i,bark);
    if(i>=4)for(let j=0;j<(type===2?5:6);j++){
     const b=j*2.4+i+a+.19*Math.sin(k+j*7),sz=.164+.059*Math.cos(b*5);
     // Alternate leaf bases down the shoot instead of stacking eight
     // blades in a single stiff whorl at the same twig joint.
     const axil=p.map((v,m)=>v+(prev[m]-v)*j*.152);
     const stalk=.048+.018*Math.sin(b*5);
     const base=[axil[0]+stalk*Math.sin(b),axil[1]+(type===1?-.017:.026),axil[2]+stalk*Math.cos(b)];
     stem(axil,base,.0047,.0027,0x879348);
     blade(base,b,[.063,.021,.052][type],type===1?-.24-.1*Math.sin(b):.034+.109*Math.sin(j*8+i),sz,hues[(j+i)%3],i*.035+j*.014,true);
    }
    if(type===2&&i>=7){
     const face=a+(i===7?-.9:.65);
     const tip=[p[0]+.104*Math.sin(face),p[1]+.058,p[2]+.104*Math.cos(face)];
     stem(p,tip,.006,.003,0x917842);
     flower(tip,6,.057,.033,.097,k%2?0xffadbd:0xffeadf,.48,face);
    }
    prev=p;
   }
  }
 }else{
  for(let i=0;i<8;i++){
   const a=i*2.4+type,reach=.37-.022*i;
   blade([0,-.033,0],a,.028+.012*Math.cos(i*3.2),.09+.17*Math.sin(a*3)**2,reach,i%2?0x8da03e:0x427429);
  }
  for(let i=0;i<[2,1,2,1][type];i++){
   const a=type*1.32+i*2.52,x=Math.cos(a)*.13,z=Math.sin(a)*.13,h=[.44,.74,.49,.535][type]+.11*i;
   // Turn gently into the head. The leaf and lupine attachment points use
   // this same curve so the florets stay on the shoot when viewed side-on.
   const point=t=>[x*t+.045*Math.sin(3.8*t+a)*t,h*t-.045*(1-t),z*t+.052*t*Math.sin(5*t+a)];
   const first=xyz.length/3;
   const segments=close?12:5,sides=close?7:4;
   for(let j=0;j<=segments;j++){
    const t=j/segments,p=point(t);
    const radius=.009-.004*t+(type===1?0:.013*t**16);
    for(let k=0;k<sides;k++){
     const b=k*Math.PI*2/sides;
     const idx=vertex([p[0]+radius*Math.cos(b),p[1],p[2]+radius*Math.sin(b)],new T.Color(0x6a9037).multiplyScalar(.63+.38*t+.13*Math.sin(b)),.25,t);
     if(j){
      const next=first+j*sides+(k+1)%sides;
      indices.push(idx-sides,idx,next,next,next-sides,idx-sides);
     }
    }
   }
   for(let k=0;k<3;k++)blade(point(.14+k*.125),k*2.4+a,.029,.094+.03*k,.095+.035*Math.sin(k+a),0x649037,.08*k);
   const top=point(1);
   const seal=vertex(top,new T.Color(0x788842),.25,1);
   for(let k=0;k<sides;k++){
    const ring=first+segments*sides;
    indices.push(seal,ring+(k+1)%sides,ring+k);
   }
   if(type===0)flower(top,10,.028,.017,.12,0xfff6d6,.27,a);
   if(type===1)for(let j=0;j<13;j++){
    const t=.53+j*.039;
    for(let k=0;k<2;k++)blade(point(t),j*2.4+k*.52,.039,.055,.117-.004*j,j%2?0xcabafa:0x9570cf,.14+j*.03,false,true);
   }
   if(type===2)flower(top,5,.084,.09,.115,i?0xff9271:0xf76346,.34,a);
   if(type===3)flower(top,7,.05,.06,.118,0xffc438,.24,a);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('folded',new T.Float32BufferAttribute(fold,4));
 g.setAttribute('opening',new T.InstancedBufferAttribute(new Float32Array(count),1));
 g.setIndex(indices);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.computeVertexNormals();
 const material=new T.MeshStandardMaterial({vertexColors:true,map:wood?venation():meadowSurface(),side:T.DoubleSide,roughness:.86,emissive:wood?0x112005:0x21170e});
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec4 folded; attribute float opening;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   'vec3 transformed=mix(folded.xyz, position, smoothstep(folded.w,folded.w+0.48,opening));');
 };
 return new T.InstancedMesh(g,material,count);
}
