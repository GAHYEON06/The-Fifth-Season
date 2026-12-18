import {rootFlower} from './root-flower.js';
import {shafts,fissures} from './filtered-light.js';
import {hangCisternIvy} from './cistern-ivy.js';
import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {GALLERY,cryptCoordinates} from './core.js';

// The vault is below the forest floor. Keep its walls, roof and reflected light
// inside the enclosing shell so the courtyard above stays unchanged.
export function createReservoir({group,barkMaterial,stone,brass,dark,occluders}){
 const hall=new T.Group();hall.position.set(GALLERY.center,0,5.8);group.add(hall);
 hall.name='The root cistern';
 const batches=new Map(),stonework=stone.clone();
 stonework.color.setHex(0x80887d);
 const bark=barkMaterial?.clone()??new T.MeshStandardMaterial({color:0x68482e,roughness:.98});
 bark.vertexColors=false;
 const time={value:0},fill={value:0},reply={value:0};
 // World-space grain continues across the taper and fork joints.
 function grain(shader){
  shader.uniforms.waterLevel=fill;
  shader.uniforms.waterClock=time;
  shader.vertexShader='varying vec3 grainPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngrainPoint=position;');
  shader.fragmentShader='uniform float waterLevel,waterClock; varying vec3 grainPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q=grainPoint;
   float w=sin(q.y*7.+q.x*5.)+sin(q.z*9.+q.y*4.);
   float flutes=sin(88.*q.x+57.*q.z+3.*w);
   float fine=fract(sin(dot(floor(q*65.),vec3(13.1,57.3,39.7)))*4586.);
   float height=q.y+3.98-.61*waterLevel;
   float damp=1.-smoothstep(.05,.75,height+.065*w);
   float reflected=pow(max(0.,sin(q.y*21.+w*1.3+waterClock*1.6)),5.);
   float depth=1.-.53*smoothstep(5.,12.,q.z);
   diffuseColor.rgb*=depth*(.65+.30*fine+.16*flutes+.1*w)*(1.-.55*damp);
   totalEmissiveRadiance+=vec3(.018,.072,.065)*reflected*damp*waterLevel*(.68+.28*w);
  `);
 }
 bark.onBeforeCompile=shader=>{
  grain(shader);
  shader.fragmentShader=shader.fragmentShader.replace('float height=',`
   float angle=atan(q.x-.16*sin((-.1-q.y)*1.295),7.-q.z);
   float line=angle*16.+2.3*sin(q.y*2.+angle*3.)+w*.52;
   float crack=abs(sin(line+.25*sin(7.*angle+q.y*6.)));
   float split=(1.-smoothstep(.025,.19+fwidth(crack),crack))*smoothstep(-.7,.5,w);
   diffuseColor.rgb*=.87+.15*cos(line)-.61*split;
   float height=`);
 };
 stonework.onBeforeCompile=shader=>{
  grain(shader);
  shader.fragmentShader=shader.fragmentShader.replace('.16*flutes','.035*sin(14.*q.y+w)')
   .replace('float reflected=',`
    float patches=sin(q.x*13.+q.z*11.+w)+.48*sin(q.y*35.+q.z*22.+w)+fine*.7;
    float seep=1.-smoothstep(.0,.43,abs(q.y+1.37+.07*w));
    float moss=smoothstep(.9,2.2,patches+seep*1.2+damp*.7);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.105,.028)*(.45+.8*fine),moss*.82);
    vec3 lampDelta=vec3(abs(abs(q.x)-4.)-2.,q.y+1.68,mod(q.z-2.05+1.41,2.82)-1.41);
    float warmth=exp(-4.6*length(lampDelta))*(.96+.04*sin(waterClock*3.4+q.z));
    totalEmissiveRadiance+=vec3(.46,.17,.043)*warmth*(.76+.42*fine);
    float joint=abs(mod(q.y+1.395+.235,.47)-.235);
    float under=1.-smoothstep(.0,.14,abs(q.y+1.53));
    diffuseColor.rgb*=1.-.44*under-.25*(1.-smoothstep(.0,.069,joint))*step(q.y,-1.5);
    float reflected=`);

 };
 fissures(stonework);
 shafts(hall,[
  [-1.62,-.17,6.3,.52,-3.6,5.8,.85,.23],
  [-1.31,-.17,6.23,.83,-3.6,5.73,.24,.17],
  [-2.1,-.17,6.21,.04,-3.6,5.71,.13,.12],
  [1.14,-.19,4.61,2.46,-3.5,4.22,.56,.12]
 ],true);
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
 // Erode exposed arrises most heavily and stagger individual courses.
 function worn(x,y,z,w,h,d,phase){
  const geo=new RoundedBoxGeometry(w,h,d,2,.052);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
   const a=pos.getX(i),b=pos.getY(i),c=pos.getZ(i);
   const edge=Math.pow(Math.abs(2*b/h),3);
   const chip=.014+.027*edge+.066*Math.pow(Math.max(0,Math.cos(16*a+7*c+phase)),6)*edge;
   pos.setXYZ(i,a*(1-chip),b+.013*Math.sin(9*a+phase+4*c),c*(1-chip)+.009*Math.cos(a*27+phase));
  }
  geo.computeVertexNormals();
  add(geo.rotateY(.05*Math.sin(phase)),stonework,x,y,z);
 }
 function lamp(x,y,z,size){
  const profile=[[0,-1.54],[.37,-1.51],[.39,-1.28],[.86,-1.1],[.91,-.91],[.72,-.82],
    [.66,.83],[.88,.89],[.91,1.02],[.52,1.14],[.23,1.5],[.14,1.85],[0,1.96]];
  const turned=rows=>new T.LatheGeometry(rows.map(([r,h])=>new T.Vector2(r*size,h*size)),16);
  add(turned(profile.slice(0,6)),iron,x,y,z);
  add(turned(profile.slice(6)),iron,x,y,z);
  add(turned([[0,-1.05],[.53,-.99],[.68,-.53],[.67,.5],[.49,.97],[0,1.07]]),gold,x,y,z);
  for(const h of [-.9,.93])add(new T.TorusGeometry(size*.83,size*.074,5,16).rotateX(Math.PI/2),brass,x,y+h*size,z);
  for(let k=0;k<5;k++){
   const angle=k*Math.PI*.4;
   add(new T.CylinderGeometry(.005,.006,1.86*size,5),iron,x+.69*size*Math.cos(angle),y,z+.69*size*Math.sin(angle));
  }
 }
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
   add(new T.CylinderGeometry(.084,.15,.16,10),iron,side*1.32,-1.92,z);
   lamp(side*1.32,-1.77,z,.078);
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
  for(let row=0;row<6;row++)for(let i=0;i<10;i++){
   const run=i*1.21+.42+(row%2)*.39;
   const phase=run*14+row*6.7;
   worn(6.55*side,-.51-row*.62,run,.18+.048*Math.sin(phase),.615,1.206,phase);
  }
  block(4.08*side,-2.25,.25,5.66,4.6,.26,dark);
 }
 for(let bay=0;bay<4;bay++){
  const z=2.25+bay*2.82;
  for(let j=-1;j<=1;j++)arch(j*4,z,1.8,-1.41,.48);
  for(const x of [-6,-2,2,6]){
   // Stack tapered stone drums around a recessed core. Raised collars
   // catch the reflected light without adding any extra draw calls.
   add(new T.CylinderGeometry(.234,.38,3.18,12),dark,x,-2.84,z+.24);
   for(let j=0;j<6;j++){
    const radius=.28+.03*j;
    add(new T.CylinderGeometry(radius,radius+.03,.46,16).rotateY(j*.32),stonework,x,-1.63-.47*j,z+.24);
   }
   for(const h of [-1.55,-2.83,-3.12]){
    const r=.32+(-h-1.4)*.082;
    add(new T.CylinderGeometry(r,r+.035,.105,16),stonework,x,h,z+.24);
   }
   const phase=x*13+bay*9;
   worn(x,-1.38,z+.24,.93,.246,.92,phase);
   const gap=.14*Math.sin(phase);
   for(const side of [-1,1]){
    const width=.532-side*gap;
    worn(x+side*(.545-width/2),-1.13,z+.24,width,.245,1.03,phase+side);
   }
   worn(x,-3.52,z+.24,1.02,.42,1.04,phase+3);
   for(const h of [-2.34,-2.43])
    add(new T.TorusGeometry(.356,.018,6,24).rotateX(Math.PI/2),iron,x,h,z+.24);
   add(new T.BoxGeometry(.075,.066,.19),iron,x,-1.79,z-.13);
   lamp(x,-1.68,z-.2,.081);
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
    geo.attributes.uv.setXY(idx,u/8,k*.11);
    const width=(1.23-.94*t)*(1+.14*Math.sin(u*Math.PI*.75+t*12)+.09*Math.sin(t*21));
    v.fromBufferAttribute(pos,idx).sub(c).multiplyScalar(width).add(c);
    pos.setXYZ(idx,v.x,v.y,v.z);
   }
  }
  geo.computeVertexNormals();add(geo,material);
  return path;
 }
 // A continuous, twisting bole opens into buttresses at the waterline.
 const trunk=new T.CylinderGeometry(1,1,1,64,32,true);
 const pos=trunk.attributes.position;
 for(let i=0;i<pos.count;i++){
  const t=.5-pos.getY(i),a=Math.atan2(pos.getX(i),pos.getZ(i));
  const angle=a+.47*Math.sin(5*t)+.3*t;
  const ridge=.12*Math.sin(6*angle)+.053*Math.sin(13*angle+4*t)+.022*Math.sin(23*angle);
  const r=(.54+.24*Math.exp(-8*t)+.68*Math.pow(t,4))*(1+ridge);
  pos.setXYZ(i,.16*Math.sin(5*t)+r*Math.sin(a),-.1-3.86*t,7+r*Math.cos(a));
  trunk.attributes.uv.setXY(i,trunk.attributes.uv.getX(i)*2,3*t);
 }
 trunk.computeVertexNormals();add(trunk,bark);
 // Vary the branching heights, elbows and submerged reach independently.
 const limbs=[
  [[-.16,-.45,6.94],[-.42,-1.61,6.84],[-.54,-2.32,6.63],[-1.32,-2.85,6.36],[-2.48,-3.25,6.16],[-2.84,-4.1,5.72]],
  [[.33,-.26,6.91],[.58,-1.03,6.87],[.37,-1.92,6.7],[.69,-2.65,6.54],[1.5,-3.23,6.59],[1.87,-4.1,6.17]],
  [[.04,-1.42,6.83],[-.16,-2.16,6.51],[-.38,-2.73,6.26],[-.29,-3.03,5.69],[.32,-3.54,5.11],[.22,-4.12,4.9]],
  [[.05,-1.96,6.94],[.1,-2.54,6.44],[.52,-2.78,6.06],[.96,-3.19,5.85],[1.12,-4.07,5.27]],
  [[-.1,-1.12,7.2],[-.6,-2.1,7.32],[-1.07,-2.61,7.43],[-1.86,-3.19,7.85],[-2.37,-4.12,8.04]],
  [[.37,-1.41,7.18],[.58,-2.34,7.23],[1.44,-2.73,7.55],[2.2,-3.02,7.31],[3.12,-4.1,7.83]]
 ];
 limbs.forEach((points,i)=>{
  const path=root(points.map(p=>new V(...p)),[.33,.31,.27,.19,.28,.24][i],bark);
  for(let j=0;j<3;j++){
   const t=.38+.129*j,side=(i+j)%2?1:-1;
   const start=path.getPointAt(t),mid=path.getPointAt(t+.15);
   const tip=mid.clone().add(new V(side*(.23+.15*j),-.42,-.29));
   root([start,mid.add(new V(.11*side,.04,-.12)),tip,
    new V(tip.x+.14*side,-4.09,tip.z-.38)],.093-j*.021,bark);
  }
 });
 hangCisternIvy(hall);
 // Stagger the joints in the back wall behind the brass wheel.
 for(let row=0;row<6;row++)for(let col=0;col<13;col++)
  block(col*1.1-6.6+(row%2)*.43,-.49-row*.64,11.77,1.08,.62,.16+.04*Math.sin(col*4+row));
 for(let i=0;i<36;i++){
  const x=Math.sin(i*7.25)*3.8,z=1.55+i%8*.91;
  add(new T.SphereGeometry(.003+.003*(i%3),5,4),i%3?gold:teal,x,-.76-2.9*((i*.618)%1),z);
 }
 for(const [material,parts] of batches){
  const mesh=new T.Mesh(mergeGeometries(parts),material);
  hall.add(mesh);if(material===stonework||material===dark)occluders.push(mesh);
  for(const g of parts)g.dispose();
 }
 const poolShader={
  name:'Cistern water',
  uniforms:{...Reflector.ReflectorShader.uniforms,time,fill,reply},
  vertexShader:`varying vec2 p; varying vec4 projected; varying vec3 eye;
   uniform mat4 textureMatrix;
   void main(){
    p=position.xy;
    projected=textureMatrix*vec4(position,1.);
    eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform float time,fill,reply; uniform sampler2D tDiffuse;
  varying vec2 p; varying vec4 projected; varying vec3 eye;
  void main(){
   vec2 q=vec2(p.x,6.-p.y);
   vec2 pier=vec2(abs(q.x)-2.,mod(q.y-2.49+1.41,2.82)-1.41);
   float dp=length(pier);
   float dr=length(q-vec2(0.,7.));
   float rim=exp(-max(0.,dp-.46)*4.);
   float n=sin(q.y*18.+1.6*sin(q.x*5.+time*.54)+sin(q.y*3.+q.x*8.)+time*1.3)
          +.52*sin(51.*q.y+13.*q.x-time+sin(16.*q.x+time));
   float ring=cos(dr*19.-time*3.1+.48*n)*exp(-.56*dr);
   float wake=sin(dp*33.-time*2.+n*.21)*rim;
   // A short train of dispersing ripples in the water itself. The reflected
   // pillars bend at the crests, with no transparent geometry over the pier.
   vec2 radial=q-vec2(-.27,3.28);
   float wave=0.;
   if(reply>0. && reply<2.4){
    float d=length(radial)+.024*n-1.64*reply;
    wave=sin(26.*d)*exp(-8.*d*d)*smoothstep(0.,.16,reply)*(1.-smoothstep(.24,2.4,reply));
    wake+=wave;
   }
   float glint=pow(max(0.,cos(16.*q.y+2.1*n+3.*ring)),8.);
   float shade=smoothstep(.35,1.1,abs(pier.x)+.11*n);
   vec2 uv=projected.xy/projected.w;
   vec2 offset=vec2(.0028*sin(q.x*12.+time+n),.009*n+.013*ring+.006*wake);
   offset+=radial*(.009*wave);
   vec3 mirror=texture2D(tDiffuse,uv+offset).rgb;
   float grazing=pow(1.-abs(normalize(eye).y),3.);
   vec3 c=mix(vec3(.002,.009,.012),vec3(.006,.071,.074),.39+.06*n+.32*shade);
   c+=vec3(.014,.065,.059)*max(0.,ring+wake*.31)*(.35+glint);
   c*=mix(.18,1.,smoothstep(.46,.92,dp))*mix(.16,1.,smoothstep(.8,2.25,dr));
   c+=mirror*vec3(.82,.94,1.)*(.38+.58*grazing+.13*glint);
   c+=vec3(.035,.097,.082)*glint*rim;
   c+=vec3(.029,.113,.09)*max(0.,wave)*(.38+glint);
   gl_FragColor=vec4(c*(.42+.78*fill),1.);
   #include <colorspace_fragment>
  }`
 };
 // Reflect only the cistern. The surface forest and first-person lantern
 // must never be rendered a second time underneath the water.
 const pool=new Reflector(new T.PlaneGeometry(13.5,12),{
  shader:poolShader,textureWidth:512,textureHeight:288,multisample:0,clipBias:.002
 });
 Object.assign(pool.material.uniforms,{time,fill,reply});
 const mirrorLayer=9;
 hall.traverse(obj=>obj.layers.enable(mirrorLayer));
 const skyLight=new T.HemisphereLight(0xffecd4,0x549a98,1.35);
 skyLight.layers.set(mirrorLayer);hall.add(skyLight);
 const reflect=pool.onBeforeRender;
 const lastView=new T.Matrix4(),lastLens=new T.Matrix4();
 let lastSurface=-Infinity,nextReflection=0,lastReflection=-Infinity;
 pool.onBeforeRender=function(renderer,scene,camera){
  // Keep the projected image fixed in world space between samples.
  // Water ripples still animate each frame on the main pass.
  const now=time.value;
  if(!this.forceUpdate && now>=lastReflection && now-lastReflection<1/24 && lastLens.equals(camera.projectionMatrix))return;
  if(!this.forceUpdate && Math.abs(lastSurface-this.position.y)<.002 &&
    lastView.equals(camera.matrixWorld) && lastLens.equals(camera.projectionMatrix) &&
    now<nextReflection)return;
  this.getReflectionCamera(camera).layers.set(mirrorLayer);
  reflect.call(this,renderer,scene,camera);
  lastView.copy(camera.matrixWorld);lastLens.copy(camera.projectionMatrix);
  lastReflection=now;lastSurface=this.position.y;nextReflection=now+.25;
 };
 pool.rotation.x=-Math.PI/2;pool.position.z=6;hall.add(pool);
 const glow=new T.PointLight(0x52e8db,0,10,1.6);
 glow.layers.enable(mirrorLayer);
 glow.position.set(0,-2.6,5.5);hall.add(glow);
 const animateFlower=rootFlower(hall,reply);
 let open=0;
 // Reflection shaders use a linear render target and a separate set of lights.
 // Compile those variants before the first stair descent without reparenting
 // the real room, changing the player camera or running a reflection pass.
 function warmReflection(renderer,camera,scene){
  const mirror=pool.getReflectionCamera(camera);
  mirror.layers.set(mirrorLayer);
  const preview=new T.Scene();
  preview.environment=scene.environment;preview.fog=scene.fog;
  hall.traverse(o=>{
   if(o!==pool && o.layers.test(mirror.layers) && (o.isLight||o.isMesh||o.isPoints||o.isLine))preview.children.push(o);
  });
  const target=renderer.getRenderTarget();
  try{
   renderer.setRenderTarget(pool.getRenderTarget());
   return renderer.compileAsync(preview,mirror);
  }finally{renderer.setRenderTarget(target);}
 }
 return {warmReflection,gateBlocked(x,z){
  const p=cryptCoordinates({x,z});
  return open<.72&&p.z>5.57&&p.z<6.2&&Math.abs(p.x-GALLERY.center)<1.22;
 },update(s,dt){
  // The far opening is already visible from the first stair.
  const approach=s.cryptOpen&&s.position?cryptCoordinates(s.position):null;
  hall.visible=!!s.inCrypt||!!(approach&&Math.abs(approach.x-GALLERY.center)<6&&approach.z>-11&&approach.z<3);
  // From the upper courtyard the basin is completely below the stone floor.
  // Suppress its nested scene render until the player actually descends.
  pool.visible=!!s.inCrypt;
  if(!hall.visible)return;
  animateFlower(s,dt);
  open=T.MathUtils.damp(open,s.cryptWaterRestored?1:0,3,dt);
  if(s.cryptWaterRestored&&s.position&&cryptCoordinates(s.position).z>5.6)open=1;
  grille.scale.y=1-open;grille.position.y=gateRest*open;grille.visible=open<.99;
  time.value+=dt;fill.value=open;pool.position.y=-3.98+.61*open;
  glow.intensity=1.4+open*4.2;
  if(stone.map&&stonework.map!==stone.map){
   stonework.map=stone.map;stonework.normalMap=stone.normalMap;stonework.needsUpdate=true;
  }
 }};
}
