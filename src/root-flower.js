import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function rootFlower(hall){
 const bronze=new T.MeshStandardMaterial({color:0xcf944c,metalness:.48,roughness:.38});
 const jade=new T.MeshStandardMaterial({color:0x16494a,metalness:.36,roughness:.3});
 const sun=new T.MeshBasicMaterial({color:0xffdf88});
 const light=new T.MeshBasicMaterial({color:0x7bffea});
 const mesh=(parent,geom,mat,x=0,y=0,z=0)=>{
  const part=new T.Mesh(geom,mat);part.position.set(x,y,z);parent.add(part);return part;
 };
 const dial=new T.Group();dial.position.set(0,-2.09,3.02);hall.add(dial);
 mesh(dial,new T.CylinderGeometry(.075,.14,.62,12),jade,0,-.32,0);
 mesh(dial,new T.CylinderGeometry(.17,.22,.09,16),bronze,0,-.57,0);
 mesh(dial,new T.CylinderGeometry(.29,.29,.085,48).rotateX(Math.PI/2),jade);
 const rim=(r,w)=>new T.TorusGeometry(r,w,8,56);
 mesh(dial,rim(.292,.024),bronze);mesh(dial,rim(.254,.006),light,0,0,-.049);
 const petals=[];
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5;
  petals.push(new T.SphereGeometry(1,10,7).scale(.047,.107,.02).translate(0,.137,0).rotateZ(a));
 }
 const corolla=mergeGeometries(petals);
 const rotor=mesh(dial,corolla,bronze,0,0,-.067);
 const gem=mesh(dial,new T.IcosahedronGeometry(.083,1),sun,0,0,-.085);
 const crown=new T.Group();hall.add(crown);crown.position.set(.026,-1.91,6.16);
 mesh(crown,corolla,sun);mesh(crown,rim(.287,.009),light);
 mesh(crown,new T.IcosahedronGeometry(.085,1),light);
 // Trace a pair of climbing stems with leaves along the front of the living trunk.
 const tracery=[];
 for(const side of [-1,1]){
  const path=new T.CatmullRomCurve3([
   new T.Vector3(.08*side,-.93,-.61),new T.Vector3(.27*side,-.65,-.45),
   new T.Vector3(.17*side,-.29,-.22),new T.Vector3(.36*side,.04,-.05),
   new T.Vector3(.21*side,.37,.03),new T.Vector3(.025*side,.6,.06)]);
  tracery.push(new T.TubeGeometry(path,36,.009,5,false));
  for(let j=1;j<=8;j++){
   const v=path.getPointAt(j/10),a=side*(j%2?.85:-.64);
   tracery.push(new T.SphereGeometry(1,8,6).scale(.03,.081,.013).translate(0,.074,0).rotateZ(a).translate(v.x,v.y,v.z));
  }
 }
 mesh(crown,mergeGeometries(tracery),sun);
 const studs=[];
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10;
  studs.push(new T.SphereGeometry(.011,7,5).translate(.274*Math.sin(a),.274*Math.cos(a),-.045));
 }
 mesh(dial,mergeGeometries(studs),bronze);
 const flare=new T.PointLight(0xffb249,0,4);flare.position.set(0,-1.95,5.5);hall.add(flare);
 const ripple=mesh(hall,rim(1,.009),light,0,-3.354,3.23);ripple.rotation.x=Math.PI/2;
 const motes=new T.InstancedMesh(new T.IcosahedronGeometry(.016,0),sun,72);
 motes.frustumCulled=false;hall.add(motes);
 const marker=new T.Object3D();
 let t=0,age=0;
 return (s,dt)=>{
  t+=dt;age=s.rootAwake?Math.min(4,age+dt):0;
  const f=T.MathUtils.smoothstep(age,.72,2.4);
  rotor.rotation.z=T.MathUtils.smoothstep(age,0,1.1)*Math.PI;
  gem.material=s.rootAwake?light:sun;
  gem.scale.setScalar(1+.14*Math.sin(t*4));
  ripple.visible=age>0&&age<1.9;ripple.scale.setScalar(.1+age*1.6);
  crown.visible=f>0;crown.scale.setScalar(1.36*f);crown.rotation.z=(1-f)*.25;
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
