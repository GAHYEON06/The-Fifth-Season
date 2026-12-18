import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Use one shared height/roughness/metal map for the castings. Slightly
// flattened dimples leave a burnished shoulder and a dull, pitted centre.
function beatenMetal(){
 const size=128,data=new Uint8Array(size*size*4);
 let seed=731;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<data.length;i+=4)data.set([155+rand()*18,118+38*rand(),143,255],i);
 for(let i=0;i<510;i++){
  const u=Math.floor(rand()*size),v=Math.floor(rand()*size),r=1+rand()*5;
  for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++){
   const q=Math.hypot(a,b)/r;
   if(q>1)continue;
   const k=((u+a+size)%size+size*((v+b+size)%size))*4;
   data[k]=Math.max(24,data[k]-36*(1-q*q)+7*Math.sin(q*Math.PI));
   data[k+1]=Math.min(223,data[k+1]+25*(1-q));
   data[k+2]=Math.max(65,data[k+2]-21*(1-q));
  }
 }
 // Tileable, multiscale deposits follow pits in the hammered substrate.
 const rgb=new Uint8Array(data.length);
 const fields=[3,7,17,33].map(n=>{
  const values=Array.from({length:n*n},rand);
  return (u,v)=>{
   const x=u*n,y=v*n,a=Math.floor(x),b=Math.floor(y);
   const f=t=>t*t*(3-2*t),dx=f(x-a),dy=f(y-b);
   const row=j=>values[(j%n)*n+a]*(1-dx)+values[(j%n)*n+(a+1)%n]*dx;
   return row(b)*(1-dy)+row(b+1)*dy;
  };
 });
 for(let i=0;i<data.length;i+=4){
  const u=(i/4%size)/size,v=Math.floor(i/4/size)/size;
  const [broad,spot,vein,dust]=fields.map(fn=>fn(u,v));
  const oxide=T.MathUtils.smoothstep(.46*broad+.23*spot+.2*vein+.11*dust+(155-data[i])*.002,.39,.62);
  const grit=.51+.29*dust+.28*rand()+.16*vein;
  for(let j=0;j<3;j++)rgb[i+j]=Math.min(255,grit*T.MathUtils.lerp([125,98,65][j],[46,100,90][j],oxide));
  rgb[i+3]=255;
  data[i+1]=Math.min(245,data[i+1]+54*oxide);
  data[i+2]*=1-.65*oxide;
 }
 const paint=new T.DataTexture(rgb,size,size);
 paint.wrapS=paint.wrapT=T.RepeatWrapping;paint.minFilter=T.LinearMipmapLinearFilter;
 paint.magFilter=T.LinearFilter;paint.generateMipmaps=true;paint.needsUpdate=true;paint.colorSpace=T.SRGBColorSpace;
 const mask=new T.DataTexture(data,size,size);
 mask.wrapS=mask.wrapT=T.RepeatWrapping;mask.minFilter=T.LinearMipmapLinearFilter;
 mask.magFilter=T.LinearFilter;mask.generateMipmaps=true;mask.needsUpdate=true;
 return new T.MeshStandardMaterial({map:paint,roughness:1,metalness:1,bumpMap:mask,bumpScale:.0017,
  roughnessMap:mask,metalnessMap:mask,side:T.DoubleSide});
}

// Both pairs occupy the same span, at different elevations.
export function millInstruments(parent,r){
 const base=new T.Group();base.position.set(r.x,0,r.z);base.rotation.y=Math.atan2(r.dx,r.dz);parent.add(base);
 const bronze=beatenMetal();
 const verdigris=new T.MeshStandardMaterial({color:0x3e6055,metalness:.22,roughness:.77});
 const polished=new T.MeshStandardMaterial({color:0xad9062,metalness:.51,roughness:.35});
 const recess=new T.MeshStandardMaterial({color:0x292e26,roughness:.84});
 const devices=[];
 for(const side of [-1,1])for(const top of [true,false]){
  const pivot=new T.Group();base.add(pivot);
  pivot.position.set(side*(top?1.61:1.44),top?3.17:1.14,top?-3.31:-2.7);
  const signal=new T.MeshStandardMaterial({color:0x8a7751,emissive:top?(side<0?0x68d8ff:0x9cf582):0xffab38});
  signal.emissiveIntensity=.05;
  // Merge all fittings that turn together by finish, avoiding a draw per rivet.
  function batch(group){
   const parts=new Map();
   return {
    put(geo,mat,x=0,y=0,z=0){
     if(!parts.has(mat))parts.set(mat,[]);
     parts.get(mat).push((geo.index?geo.toNonIndexed():geo).translate(x,y,z));
    },
    finish(){
     for(const [mat,list] of parts)group.add(new T.Mesh(mergeGeometries(list),mat));
    }
   };
  }
  const {put,finish}=batch(pivot);
  if(top){
   const foot=new T.Group();foot.position.copy(pivot.position);base.add(foot);
   const fixed=batch(foot);
   fixed.put(new T.CylinderGeometry(.052,.081,.67,16),verdigris,0,-.32,-.075);
   fixed.put(new T.CylinderGeometry(.126,.146,.1,16),bronze,0,-.58,-.075);
   fixed.put(new T.CylinderGeometry(.093,.093,.02,16),bronze,0,-.46,-.075);
   fixed.finish();
   put(new T.TorusGeometry(.315,.034,10,64),bronze);
   put(new T.TorusGeometry(.264,.012,6,48),verdigris);
   for(const f of [-1,1]){
    put(new T.TorusGeometry(.304,.004,5,56),polished,0,0,f*.032);
    put(new T.TorusGeometry(.323,.003,5,56),recess,0,0,f*.033);
   }
   const hub=new T.CylinderGeometry(.114,.114,.084,24).rotateX(Math.PI/2);
   put(hub,bronze);
   put(new T.SphereGeometry(.085,20,12),signal);
   for(const f of [-1,1]){
    put(new T.TorusGeometry(.09,.013,8,36),verdigris,0,0,f*.044);
    put(new T.TorusGeometry(.077,.005,6,36),polished,0,0,f*.046);
   }
   for(let k=0;k<6;k++){
    const a=k*Math.PI/3;
    const spoke=(g,y)=>g.translate(0,y,0).rotateZ(a);
    put(spoke(new T.CylinderGeometry(.014,.03,.197,10),.19),bronze);
    put(spoke(new T.CylinderGeometry(.024,.026,.038,10),.242),verdigris);
    put(spoke(new T.CylinderGeometry(.028,.028,.006,10),.226),polished);
    put(spoke(new T.SphereGeometry(.045,12,8).scale(.87,1.24,1),.313),verdigris);
    for(const f of [-1,1]){
     put(spoke(new T.SphereGeometry(.015,8,5),.313),polished,0,0,.041*f);
     // Stamped chevrons between the hand grips.
     for(const j of [-1,1])put(new T.CylinderGeometry(.0033,.0033,.028,5)
      .rotateZ(j*.99).translate(j*.011,.314,f*.034).rotateZ(a+Math.PI/6),polished);
    }
   }
  }else{
   for(let i=-1;i<=1;i++){
    const h=.41+i*.083,y=.16-h,z=i*.163;
    // Rolled-over mouth and dark internal bore instead of a sealed end cap.
    const profile=[[.057,.043],[.067,-.024],[.078,-.027],[.078,-.018],
     [.064,.009],[.057,.065],[.044,h-.02],[.052,h],[.04,h+.01]];
    put(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),24),bronze,0,y,z);
    put(new T.CylinderGeometry(.061,.061,.006,24),recess,0,y+.016,z);
    put(new T.SphereGeometry(.021,10,6),signal,0,y-.017,z);
    for(const [offset,radius,width,mat] of [[-.022,.078,.004,polished],[.022,.061,.006,signal],
     [.045,.059,.008,verdigris],[.06,.059,.003,polished],[h-.02,.046,.006,verdigris],[h,.052,.003,polished]])
     put(new T.TorusGeometry(radius,width,6,24).rotateX(Math.PI/2),mat,0,y+offset,z);
    for(let k=0;k<8;k++){
     const a=k*Math.PI/4;
     put(new T.SphereGeometry(.009,6,4).scale(.7,2.4,.65),verdigris,.056*Math.cos(a),y+.083,z+.056*Math.sin(a));
    }
    put(new T.CylinderGeometry(.009,.009,.18,6),verdigris,0,.26,z);
    put(new T.TorusGeometry(.034,.008,6,16).rotateY(Math.PI/2),bronze,0,.346,z);
   }
   put(new T.CylinderGeometry(.038,.038,.54,12).rotateX(Math.PI/2),verdigris,0,.38);
   for(const f of [-1,1])put(new T.SphereGeometry(.046,10,6),polished,0,.38,f*.264);
   put(new T.SphereGeometry(.05,10,6),signal,0,.34);
  }
  finish();
  devices.push({pivot,side,top,signal,spin:0});
 }
 return (time,s,dt)=>{
  const m=s.mill;
  if(!m)return;
  for(const d of devices){
   const active=!m.route&&s.chapter===2&&(d.top?d.side===(m.ice?1:-1):!s.lanternOn&&d.side===(m.notes===1?1:-1));
   d.signal.emissiveIntensity=T.MathUtils.damp(d.signal.emissiveIntensity,active?2.15+.54*Math.sin(time*4):.05,9,dt);
   if(d.top){
    d.spin=T.MathUtils.damp(d.spin,m.route==='water'||m.ice&&d.side<0?1:0,3,dt);
    d.pivot.rotation.z=d.spin*4.8;
   }else{
    const swing=T.MathUtils.damp(d.pivot.rotation.z,active?.083*Math.sin(5*time):0,10,dt);
    d.pivot.rotation.z=swing;
    d.pivot.position.x=d.side*1.44+.38*Math.sin(swing);
    d.pivot.position.y=1.14+.38*(1-Math.cos(swing));
   }
  }
 };
}
