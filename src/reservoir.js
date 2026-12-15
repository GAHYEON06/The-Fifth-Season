import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {GALLERY,cryptCoordinates} from './core.js';

// The vault is below the forest floor. Keep its walls, roof and reflected light
// inside the enclosing shell so the courtyard above stays unchanged.
export function createReservoir({group,stone,brass,dark,occluders}){
 const hall=new T.Group();hall.position.set(GALLERY.center,0,5.8);group.add(hall);
 hall.name='The root cistern';
 const batches=new Map(),stonework=stone.clone();
 stonework.color.setHex(0x80887d);
 const bark=new T.MeshStandardMaterial({color:0x68482e,roughness:.98});
 // World-space grain continues across the taper and fork joints.
 function grain(shader){
  shader.vertexShader='varying vec3 grainPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngrainPoint=position;');
  shader.fragmentShader='varying vec3 grainPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q=grainPoint;
   float w=sin(q.y*7.+q.x*5.)+sin(q.z*9.+q.y*4.);
   float flutes=sin(88.*q.x+57.*q.z+3.*w);
   float fine=fract(sin(dot(floor(q*65.),vec3(13.1,57.3,39.7)))*4586.);
   diffuseColor.rgb*=.70+.30*fine+.16*flutes+.1*w;
  `);
 }
 bark.onBeforeCompile=grain;
 stonework.onBeforeCompile=shader=>{
  grain(shader);
  shader.fragmentShader=shader.fragmentShader.replace('.16*flutes','.035*sin(14.*q.y+w)');
 };
 const moss=new T.MeshStandardMaterial({color:0x507440,roughness:.9});
 const iron=new T.MeshStandardMaterial({color:0x41362c,metalness:.32,roughness:.67});
 const gold=new T.MeshBasicMaterial({color:0xffce78});
 const teal=new T.MeshBasicMaterial({color:0x65d4cc});
 const V=T.Vector3;
 const add=(geo,m,x=0,y=0,z=0)=>{
  if(!batches.has(m))batches.set(m,[]);
  batches.get(m).push((geo.index?geo.toNonIndexed():geo).translate(x,y,z));
 };
 function block(x,y,z,w,h,d,m=stonework){
  add(new RoundedBoxGeometry(w,h,d,1,.032),m,x,y,z);
 }
 const arch=(x,z,r,y,depth)=>{
  const a=new T.Shape();
  a.moveTo(-r,-.12);a.lineTo(-r,y);
  a.quadraticCurveTo(0,y+1.75,r,y);a.lineTo(r,-.12);a.closePath();
  add(new T.ExtrudeGeometry(a,{depth,bevelSegments:2,bevelThickness:.024,bevelSize:.025}),stonework,x,0,z);
 };
 // Short projecting walkway with a low stone lip at the water.
 block(0,-3.28,1.44,2.85,.32,3.22,dark);
 for(let i=-1;i<=1;i++)for(let j=0;j<5;j++)block(i*.88,-3.18,.29+j*.61,.873,.16,.606);
 for(const side of [-1,1]){
  block(side*1.32,-1.64,.12,.38,3.19,.68);
  block(side*1.32,-1.05,.12,.56,.18,.78);
  block(side*1.32,-2.89,1.62,.25,.55,2.68);
  block(side*1.32,-2.61,1.62,.35,.12,2.76);
  for(const z of [1.22,2.86]){
   block(side*1.32,-2.62,z,.37,1.15,.37);
   block(side*1.32,-2.05,z,.47,.12,.47);
   add(new T.CylinderGeometry(.084,.15,.16,10),brass,side*1.32,-1.92,z);
   add(new T.SphereGeometry(.085,10,7),gold,side*1.32,-1.8,z);
  }
 }
 block(0,-2.91,2.98,2.58,.46,.22);
 arch(0,-.18,1.17,-1.38,.58);
 const grille=new T.Group();hall.add(grille);
 for(let j=-4;j<=4;j++){
  const bar=new T.Mesh(new T.CylinderGeometry(.024,.03,2.91,6),iron);
  bar.position.set(j*.246,-1.66,.09);grille.add(bar);occluders.push(bar);
 }
 for(const y of [-2.73,-1.48]){
  const rail=new T.Mesh(new T.BoxGeometry(2.31,.085,.094),brass);
  rail.position.set(0,y,.09);grille.add(rail);occluders.push(rail);
 }
 // Lift into a concealed pocket, never through the surface above.
 const gateRest=-.32;
 block(0,-.13,6,14,.21,12.6,dark);
 block(0,-2.25,12,14,4.6,.3,dark);
 for(const side of [-1,1]){
  block(6.72*side,-2.25,6,.35,4.6,12,dark);
  block(4.08*side,-2.25,.25,5.66,4.6,.26,dark);
 }
 for(let bay=0;bay<4;bay++){
  const z=2.25+bay*2.82;
  for(let j=-1;j<=1;j++)arch(j*4,z,1.8,-1.41,.48);
  for(const x of [-6,-2,2,6]){
   add(new T.CylinderGeometry(.26,.43,3.18,10),stonework,x,-2.84,z+.24);
   block(x,-1.38,z+.24,.93,.25,.92);
   block(x,-1.13,z+.24,1.05,.24,1.03);
   block(x,-3.52,z+.24,1.02,.42,1.04);
   add(new T.TorusGeometry(.336,.042,6,16).rotateX(Math.PI/2),brass,x,-2.38,z+.24);
   add(new T.SphereGeometry(.036,8,6),gold,x,-1.64,z-.1);
  }
 }
 // The old copper wheel echoes the winter valve. Roots thread through its rim.
 for(const radius of [1.32,1.54]){
  add(new T.TorusGeometry(radius,.075,8,64),brass,0,-2,8);
  add(new T.TorusGeometry(radius-.095,.015,6,64),teal,0,-2,7.97);
 }
 function root(points,radius,material){
  const path=new T.CatmullRomCurve3(points);
  const geo=new T.TubeGeometry(path,28,radius,8);
  const pos=geo.attributes.position;
  const v=new V();
  for(let k=0;k<=28;k++){
   const t=k/28,c=path.getPointAt(t);
   for(let u=0;u<=8;u++){
    const idx=k*9+u;
    const width=(1.23-.94*t)*(1+.14*Math.sin(u*Math.PI*.75+t*12)+.09*Math.sin(t*21));
    v.fromBufferAttribute(pos,idx).sub(c).multiplyScalar(width).add(c);
    pos.setXYZ(idx,v.x,v.y,v.z);
   }
  }
  geo.computeVertexNormals();add(geo,material);
  return path;
 }
 for(let i=0;i<20;i++){
  const a=i*2.4,r=.2+.025*i;
  const x=Math.sin(a),z=Math.cos(a),s=i%3-1;
  const pts=[[r*x,-.14,7+r*z],[.49*x,-.81,7+.49*z],[.34*x+.14,-1.45,7+.33*z],
   [-.16+.37*x,-2.16,7+.38*z],[.66*x,-2.53+.19*s,7+.54*z],
   [1.16*x+.25*s,-2.92+.12*s,7+.9*z],[2.37*x,-3.94,7+1.65*z]];
  const path=root(pts.map(p=>new V(...p)),i%7===0?.024:.13+(i%4)*.034,i%7===0?gold:bark);
  const start=path.getPoint(.58+.04*s);
  root([start,start.clone().add(new V(.4*z,-.18,.3*x)),
   new V(1.25*z,-2.87+.16*x,7+1.1*x),new V(1.84*z+.36*s,-3.81,7+1.7*x)],.077,bark);
 }
 // Broken roots hanging over the two lines of pillars.
 for(let i=0;i<36;i++){
  const side=i%2?1:-1,z=2.2+Math.floor(i/12)*2.85;
  const x=side*(1.74+.47*Math.cos(i*7));
  const points=[[side*2,-.32,z],[side*1.79,-.69,z-.14],[x,-1-.44*Math.sin(i),z-.34],[x+.09*Math.sin(i),-1.52-.49*Math.cos(i*14),z-.42]];
  const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
  add(new T.TubeGeometry(path,14,.007+(i%3)*.008,5),bark);
  for(let k=0;k<7;k++){
   const pos=path.getPoint(.36+k*.105);
   add(new T.SphereGeometry(.077,6,4).scale(.44,1,.12).rotateZ(k%2?.72:-.72),moss,pos.x+(k%2?.035:-.035),pos.y,pos.z);
  }
 }
 for(let i=0;i<55;i++){
  const x=Math.sin(i*7.25)*3.8,z=1.55+i%8*.91;
  add(new T.SphereGeometry(.006+.008*(i%3),5,4),i%3?gold:teal,x,-.76-2.9*((i*.618)%1),z);
 }
 for(const [material,parts] of batches){
  const mesh=new T.Mesh(mergeGeometries(parts),material);
  hall.add(mesh);if(material===stonework||material===dark)occluders.push(mesh);
  for(const g of parts)g.dispose();
 }
 const time={value:0},fill={value:0};
 const pool=new T.Mesh(new T.PlaneGeometry(13.5,12),new T.ShaderMaterial({
  uniforms:{time,fill},
  vertexShader:'varying vec2 p; void main(){p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float time,fill; varying vec2 p;
  void main(){
   float n=sin(21.*p.y+sin(17.*p.x+p.y*6.)*.6+sin(7.*p.x+time)+time*1.3)+.52*sin(47.*p.y+9.*p.x-time);
   float glint=pow(max(0.,cos(11.*p.y+1.6*n)),9.);
   float reflection=exp(-abs(p.x+n*.12)*1.8);
   vec3 c=mix(vec3(.006,.025,.033),vec3(.012,.107,.126),.5+.18*n);
   c+=vec3(.91,.5,.13)*reflection*(.22+glint);
   gl_FragColor=vec4(c*(.42+.78*fill),1.);
   #include <colorspace_fragment>
  }`
 }));
 pool.rotation.x=-Math.PI/2;pool.position.z=6;hall.add(pool);
 const glow=new T.PointLight(0x52e8db,0,10,1.6);
 glow.position.set(0,-2.6,5.5);hall.add(glow);
 let open=0;
 return {update(s,dt){
  hall.visible=!!s.inCrypt;
  if(!hall.visible)return;
  open=T.MathUtils.damp(open,s.cryptWaterRestored?1:0,3,dt);
  if(s.cryptWaterRestored&&s.position&&cryptCoordinates(s.position).z>5.45)open=1;
  grille.scale.y=1-open;grille.position.y=gateRest*open;grille.visible=open<.99;
  time.value+=dt;fill.value=open;pool.position.y=-3.98+.61*open;
  glow.intensity=1.4+open*8;
  if(stone.map&&stonework.map!==stone.map){
   stonework.map=stone.map;stonework.normalMap=stone.normalMap;stonework.needsUpdate=true;
  }
 }};
}
