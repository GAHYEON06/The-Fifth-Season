import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V=T.Vector3;
function add(parent,geometry,material,x=0,y=0,z=0){
 const mesh=new T.Mesh(geometry,material);
 mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function stem(points,radius){
 const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)));
 const g=new T.TubeGeometry(path,24,radius,8),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const f=Math.floor(i/9)/24,c=path.getPointAt(f);
  const v=new V().fromBufferAttribute(p,i).sub(c).multiplyScalar((1-.79*f)*(1+.064*Math.cos(i*2.094))).add(c);
  p.setXYZ(i,v.x,v.y,v.z);
 }
 g.computeVertexNormals();return g;
}
// Store relief, chalkiness and exposed metal together. The same pits show up
// under the lantern as well as under the cool light of the reservoir.
function weatheredCast(){
 const size=384,albedo=new Uint8Array(size*size*4),orm=new Uint8Array(albedo.length);
 let seed=2719;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const lattice=Float32Array.from({length:256*256},rand);
 const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep;
 function noise(u,v,n){
  const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);
  const a=smooth(x-i,0,1),b=smooth(y-j,0,1);
  const get=(i,j)=>lattice[(i%n)+256*(j%n)];
  return mix(mix(get(i,j),get(i+1,j),a),mix(get(i,j+1),get(i+1,j+1),a),b);
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,q=4*(y*size+x),fine=rand();
  const islands=.43*noise(u,v,5)+.23*noise(u,v,12)+.19*noise(u,v,25)+.1*noise(u,v,64)+.05*fine;
  // Each quadrant holds one full casting. Abrasion follows the lip and ridge
  // while the sheltered base traps moisture and the recessed cuts darken.
  const s=((u*2)%1-.5)/.45,t=((v*2)%1-.05)/.9,e=Math.abs(s);
  const rim=smooth(e,.914,.986),rib=1-smooth(e,.008,.068);
  const wear=Math.max(rim,rib*.64,smooth(t,.955,.996))*(.76+.24*noise(u,v,45));
  const side=s<0?.017:0;
  let cut=0;
  for(const base of [.20,.375,.545,.70]){
   const delta=t-base-side-(.13+.13*e)*e*(1.24-base*.6);
   cut=Math.max(cut,1-smooth(Math.abs(delta),.001,.012));
  }
  cut*=smooth(e,.045,.155)*(1-smooth(e,.59,.91));
  const pit=smooth(fine,.982,1);
  const salt=(1-wear)*(.78*(1-smooth(t,.12,.66))+.21*smooth(islands,.46,.75));
  const shade=(.78+.11*noise(u,v,17)+.08*fine)*(1-.32*pit)*(1-.33*cut);
  albedo.set([mix(mix(137,41,salt),194,wear)*shade,mix(mix(96,102,salt),147,wear)*shade,
   mix(mix(58,94,salt),78,wear)*shade,255],q);
  orm.set([128+19*salt+15*fine-60*pit-48*cut+32*rim,139+62*salt-49*wear+19*cut,123-99*salt+37*wear,255],q);
 }
 function texture(data){
  const t=new T.DataTexture(data,size,size);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t;
 }
 const map=texture(albedo),mask=texture(orm);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({vertexColors:true,map,metalness:1,roughness:1,
  metalnessMap:mask,roughnessMap:mask,bumpMap:mask,bumpScale:.00068,side:T.DoubleSide});
}
// A folded sheet, with a chased midrib, rolled lip and verdigris in the furrows.
function petal(layer,k,n){
 const g=new T.PlaneGeometry(1,1,24,24),p=g.attributes.position;
 const colors=[],c=new T.Color(),gold=new T.Color(1.46,1.31,1.13),oxide=new T.Color(.34,.74,.72);
 const length=[.39,.314,.238][layer]*(1+.077*Math.sin(k*37));
 const twist=.14*Math.sin(k*3.8+layer);
 for(let i=0;i<p.count;i++){
  const u=p.getX(i)*2,t=p.getY(i)+.5,edge=Math.abs(u);
  const w=(.005+.098*Math.pow(Math.sin(t*Math.PI),.78)*(1.16-.39*t))*(1-.14*layer);
  const x=u*w*(1+.032*Math.sin(t*25+k+u)*edge**5)+twist*t*t*.19;
  const y=-.02+length*t;
  const rib=Math.exp(-u*u*97);
  const lip=.0035*edge**18*Math.sin(Math.PI*t);
  const z=lip+.046*edge*edge*Math.sin(t*3.2)+.007*rib+.079*Math.sin(Math.PI*t)-.067*t*t+.008*Math.sin(t*12+k)*edge;
  p.setXYZ(i,x,y,z);
  const tile=(k+layer)%4;
  g.attributes.uv.setXY(i,((tile%2)+.5+.45*u)*.5,((tile>>1)+.05+.9*t)*.5);
  const grain=Math.sin(i*7.86+k*36),wear=.91+.09*grain;
  c.setScalar(.72+.16*layer+.16*t).lerp(oxide,
   Math.max(0,.82-1.12*t+.05*grain+.08*Math.sin(u*8+t*5+k))).lerp(gold,Math.max(rib*.69,edge**10,t**14)*wear);
  colors.push(c.r,c.g,c.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 g.rotateX(-.05+.054*Math.sin(k*8));g.translate(0,.024,.018*layer);
 g.rotateZ(k*2*Math.PI/n+layer*2.4+twist*.28);
 return g;
}
export function rootFlower(hall){
 const aged=new T.MeshStandardMaterial({color:0x476859,roughness:.72,metalness:.22});
 const gold=new T.MeshStandardMaterial({color:0xc88b46,roughness:.48,metalness:.32});
 const bronze=weatheredCast();
 const amber=new T.MeshStandardMaterial({color:0xca833d,emissive:0xff8e26,roughness:.39,metalness:.34});
 const light=new T.MeshBasicMaterial({color:0x9bffdf,transparent:true});
 const sun=new T.MeshBasicMaterial({color:0xffdc8f});
 const dial=new T.Group();dial.position.set(-.27,-2.25,2.98);hall.add(dial);
 dial.name='Verdigris lily';
 const shoots=[stem([[-.13,-.492,-.026],[-.103,-.335,.034],[-.037,-.223,.066],[.007,-.091,.018],[0,0,0]],.043)];
 const foliage=[],stitches=[];
 for(let i=0;i<13;i++){
  const a=i*2.399,L=.22+.18*(.5+.5*Math.cos(i*4.9)),base=new V(-.125,-.462,.005);
  const axis=new V(Math.cos(a),.17+i%4*.22,.57*Math.sin(a)).normalize();
  const span=new V(-axis.z,0,axis.x).normalize();
  const g=new T.PlaneGeometry(1,1,6,14),p=g.attributes.position;
  const points=[];
  for(let j=0;j<p.count;j++){
   const t=p.getY(j)+.5,u=p.getX(j)*2;
   const w=Math.sin(Math.PI*t)**.84;
   const v=base.clone().addScaledVector(axis,L*t).addScaledVector(span,w*(u*.076+.022*Math.sin(t*5+i)));
   v.y+=.097*w+.031*u*u*w-.043*t*t;
   p.setXYZ(j,v.x,v.y,v.z);
   if(u===0)points.push([v.x,v.y+.001,v.z]);
  }
  g.computeVertexNormals();foliage.push(g);stitches.push(stem(points.reverse(),.0025));
 }
 aged.side=T.DoubleSide;aged.color.setHex(0x2d5547);
 add(dial,mergeGeometries(foliage),aged);
 add(dial,mergeGeometries([...stitches,...shoots]),new T.MeshStandardMaterial({color:0x80542e,metalness:.46,roughness:.64}));
 const cup=new T.Group();dial.add(cup);cup.rotation.x=-2.32;cup.rotation.y=-.13;
 const layers=[];
 for(const [layer,n] of [10,8,6].entries()){
  const group=new T.Group();cup.add(group);
  const sheets=Array.from({length:n},(_,k)=>petal(layer,k,n));
  const g=mergeGeometries(sheets),folded=g.attributes.position.clone(),open=folded.clone();
  for(let i=0;i<folded.count;i++){
   const x=open.getX(i),y=open.getY(i),r=Math.hypot(x,y),t=r/[.414,.338,.262][layer];
   const a=(.24+layer*.235)*(.48+.56*t);
   const b=a+.66-.065*layer;
   for(const [p,angle] of [[folded,b],[open,a]]){
    const spread=Math.cos(angle)*.81+.19;
    p.setXYZ(i,x*spread,y*spread,open.getZ(i)+r*Math.sin(angle));
   }
  }
  g.setAttribute('position',folded.clone());g.computeVertexNormals();
  add(group,g,bronze);layers.push({group,g,open,folded,last:-1});
 }
 const pollen=[];
 for(let i=0;i<32;i++){
  const a=i*2.4,r=.063*Math.sqrt((i+1)/32);
  pollen.push(new T.SphereGeometry(.012,8,6).scale(1,1,1.65).translate(r*Math.cos(a),r*Math.sin(a),.173-r*.42+.007*Math.sin(i*5)));
 }
 add(cup,mergeGeometries(pollen),amber);
 add(cup,new T.SphereGeometry(.064,20,14),gold,0,0,.058);
 const glint=new T.PointLight(0xffc575,.26,1.34,1.75);glint.position.set(0,.38,-.31);dial.add(glint);
 const crown=new T.Group();hall.add(crown);crown.position.set(.026,-1.91,6.16);
 const tracery=[];
 for(let i=0;i<5;i++){
  const side=i%2?1:-1,top=1.22-.18*i;
  const path=new T.CatmullRomCurve3([new V(.13*side,-1.38,-.9),
    new V(.23*side,-.79,-.38),new V(.08*side,-.4,-.19),
    new V(.15*side,.01,-.067),new V(side*(.12+.06*i),top*.58,.045),new V(side*(.34-.052*i),top,.13)]);
  tracery.push(new T.TubeGeometry(path,36,.0045,5,false));
  for(let j=4;j<11;j++){
   const v=path.getPointAt(j/11),a=(j%2?-1:1)*(.42+.58*Math.sin(i+j*4));
   tracery.push(new T.SphereGeometry(1,8,6).scale(.019,.055,.01).translate(0,.048,0).rotateZ(a).translate(v.x,v.y,v.z));
  }
 }
 add(crown,mergeGeometries(tracery),sun);
 const flare=new T.PointLight(0xffb249,0,4);flare.position.set(0,-1.95,5.5);hall.add(flare);
 const ripple=add(hall,new T.TorusGeometry(1,.007,6,64),light,-.27,-3.354,3.28);
 ripple.rotation.x=Math.PI/2;
 const motes=new T.InstancedMesh(new T.IcosahedronGeometry(.014,0),sun,72);
 motes.frustumCulled=false;hall.add(motes);
 const marker=new T.Object3D();
 let t=0,age=0;
 return (s,dt)=>{
  t+=dt;age=s.rootAwake?Math.min(4,age+dt):0;
  dial.visible=!!s.cryptWaterRestored;
  const f=T.MathUtils.smoothstep(age,.72,2.4);
  for(const [j,row] of layers.entries()){
   const u=T.MathUtils.smoothstep(age,j*.21,1.45+j*.21);
   if(row.last===u)continue;row.last=u;
   const p=row.g.attributes.position;
   for(let i=0;i<p.array.length;i++)p.array[i]=row.folded.array[i]*(1-u)+row.open.array[i]*u;
   p.needsUpdate=true;row.g.computeVertexNormals();
   row.group.rotation.z=u*(.22-j*.16);
  }
  glint.intensity=.16+.04*Math.sin(2.4*t)+f*.22;
  amber.emissiveIntensity=.34+.09*Math.sin(2*t)+f*.48;
  ripple.visible=age>0&&age<1.9;ripple.scale.setScalar(.1+age*1.6);light.opacity=.74*Math.max(0,1-age/1.9);
  crown.visible=f>0;
  crown.children[0].geometry.setDrawRange(0,3*Math.floor(f*crown.children[0].geometry.index.count/3));
  flare.intensity=f*(4.5+.55*Math.sin(t*3));
  motes.visible=f>0;
  if(!motes.visible)return;
  for(let i=0;i<72;i++){
   const h=(t*.18+i*.618)%1,a=i*2.4+t*.34;
   marker.position.set(Math.cos(a)*(1.88-h),-3.36+h*2.84,6.65+Math.sin(a)*(1.85-h*.65));
   marker.scale.setScalar(f*Math.sin(h*Math.PI)*(.83+.39*Math.sin(t*4+i)));
   marker.updateMatrix();motes.setMatrixAt(i,marker.matrix);
  }
  motes.instanceMatrix.needsUpdate=true;
 };
}
