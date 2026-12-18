import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Millrace in metre units. The stream, lip, pool and spray share one clock,
// so the falling film and the ripple at the foot never drift apart.
export function flumeWater(group,r,{length,z,y,width}){
 const root=new T.Group();
 root.name='Millrace · spilling spring';
 root.position.set(r.x,r.y??0,r.z);
 root.rotation.y=Math.atan2(r.dx,r.dz);
 group.add(root);

 const lip=-length/2,impact=-2.98,poolZ=z,level=2.12;
 const bed=[],flow=[],time={value:0};
 let state=5211;
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 function stone(g,tone){
  const geo=g.index?g.toNonIndexed():g;
  const a=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
  const c=new T.Color(tone);
  const p=geo.attributes.position;
  for(let j=0;j<a.count;j++){
   const f=.86+.15*Math.sin(p.getX(j)*104+p.getY(j)*69)+.07*Math.cos(p.getZ(j)*148);
   a.setXYZ(j,c.r*f,c.g*f,c.b*f);
  }
  geo.setAttribute('color',a);
  bed.push(geo);
 }
 function batch(parts,mat,name){
  const obj=new T.Mesh(mergeGeometries(parts),mat);
  obj.name=name;obj.receiveShadow=true;root.add(obj);
  parts.forEach(g=>g.dispose());return obj;
 }
 // The bed remains visible through the thin, moving film.
 stone(new T.BoxGeometry(length,.035,width).translate(0,y-.071,z),0x52665b);
 for(let i=0;i<length*26;i++){
  const radius=.016+.047*random();
  stone(new T.IcosahedronGeometry(radius,0).scale(1.25,.47,.82).rotateY(6.28*random())
   .translate((random()-.5)*(length-.18),y-.047,z+(random()-.5)*(width-.12)),
   [0x727262,0x495951,0x8c8068,0x556860,0x979584][i%5]);
 }
 // A single eroded rock hollow. The water extends under the inner bevel
 // so thin irregularities in the rim never leave a dry gap.
 const tau=Math.PI*2;
 function lipProfile(a){
  const fault=Math.pow(Math.max(0,Math.cos(7*a+.7*Math.sin(5*a))),14);
  const shelf=.328+.016*Math.cos(3*a+.6)+.009*Math.sin(5*a)+.004*Math.cos(19*a);
  const hollow=.254+.019*Math.sin(4*a+.84)+.007*Math.sin(9*a)+.009*fault;
  const top=.042+.017*Math.cos(3*a)-.015*fault+.007*Math.cos(13*a);
  return {shelf,hollow,top};
 }
 function polar(a,r,h){
  return [impact+.84*r*Math.sin(a),level+h,poolZ+r*Math.cos(a)];
 }
 const rim=[],rings=96;
 for(let i=0;i<rings;i++){
  const a=tau*i/rings,{shelf:o,hollow:d,top:h}=lipProfile(a);
  const flake=.006*Math.sin(31*a);
  rim.push([[o-.044,-.232],[o-.023,-.18],[o+flake,-.044],[o,h-.023],
   [o-.017,h-.004],[d+.021,h+flake],[d+.004,h-.013],[d,-.005],
   [d-.003,-.047],[d-.034,-.11],[.001,-.123]].map(([r,y])=>polar(a,r,y)));
 }
 const positions=[],uv=[],tint=[];
 for(let i=0;i<rings;i++){
  const a=tau*i/rings;
  for(const [j,p] of rim[i].entries()){
   positions.push(...p);uv.push(i/rings,j/10);
   const trickle=.014*Math.sin(a*7)+.005*Math.sin(a*27);
   const wet=1-T.MathUtils.smoothstep(p[1]-level+trickle,-.018,.044);
   const stain=.12*Math.sin(a*23+j*.68)+.12*Math.cos(a*11)+.06*random();
   const color=new T.Color(0x858476).lerp(new T.Color(0x384840),wet)
    .multiplyScalar(.96+stain);
   if(j===7)color.lerp(new T.Color(0xa19e81),.19+.14*Math.sin(a*13));
   if(j===2||j===3)color.lerp(new T.Color(0x526b3d),.45*Math.max(0,Math.cos(6*a+.5*Math.sin(13*a))));
   tint.push(color.r,color.g,color.b);
  }
 }
 const shell=new T.BufferGeometry(),faces=[];
 shell.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 shell.setAttribute('color',new T.Float32BufferAttribute(tint,3));
 for(let i=0;i<rings;i++)for(let j=0;j<10;j++){
  const u=i*11+j,v=((i+1)%rings)*11+j;
  faces.push(u,v,v+1,u,v+1,u+1);
 }
 shell.setIndex(faces);shell.computeVertexNormals();bed.push(shell.toNonIndexed());
 // Moss hugs the actual crown height, trailing over its shaded outside lip.
 for(const center of [.21,2.8,3.62,4.26,5.61]){
  for(let j=0;j<22;j++){
   const a=center+.48*(random()-.5),{shelf,hollow,top}=lipProfile(a);
   const down=j%4===0,rad=.006+.014*random();
   const pt=polar(a,down?shelf-.004:hollow*.4+shelf*.6,top-(down?.026+.05*random():.005));
   stone(new T.IcosahedronGeometry(rad,0).scale(1.19,down?1.6:.69,1).rotateY(a)
    .translate(...pt),[0x526432,0x415834,0x71803f,0x526d47][j%4]);
  }
 }
 for(let i=0;i<35;i++){
  const a=tau*random(),b=.21*random(),d=.016+.015*random();
  stone(new T.IcosahedronGeometry(d,0).scale(1,.6,1.16).rotateY(a*.83)
   .translate(...polar(a,b,-.109)),i%2?0x5c6a56:0x747165);
 }
 const stoneMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.76});
 // The damp inner bevel catches a narrow glint above the water line.
 stoneMat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
   '#include <roughnessmap_fragment>\nroughnessFactor*=mix(.41,1.,smoothstep(.035,.16,vColor.g));');
 };
 batch(bed,stoneMat,'Pebbles and mill catch bowl');

 // Position water by travel time, not by height: gravity stretches the
 // strands in the lower half and the lip leaves the flume horizontally.
 function sheet(geo,kind,point,remap){
  const uv=geo.attributes.uv,p=geo.attributes.position;
  for(let j=0;j<p.count;j++){
   const u=uv.getX(j),v=uv.getY(j);
   p.setXYZ(j,...point(u,v));
   if(remap)uv.setY(j,remap(v));
  }
  geo.setAttribute('kind',new T.BufferAttribute(new Float32Array(p.count).fill(kind),1));
  flow.push(geo.toNonIndexed());
 }
 sheet(new T.PlaneGeometry(1,1,64,8),0,(u,v)=>[(.5-u)*length,y,z+(v-.5)*width]);
 // Adjacent at the spill crest, separated at the plunge. The uneven
 // velocities of the seven lobes shift their impact points inside the
 // basin. Reuse the original 24 transverse subdivisions across all lobes.
 let column=0;
 for(const count of [3,4,2,5,3,4,3]){
  const mid=(column+count*.5)/24;
  const offset=.079*Math.sin(mid*31)-.023*Math.cos(mid*17);
  sheet(new T.PlaneGeometry(1,1,24,count),1,(t,v)=>{
   const gather=T.MathUtils.smoothstep(t,.03,.81);
   const h=(v-.5)*count/24;
   const neck=1-gather*(.34+.16*Math.sin(mid*49));
   return [lip+(impact-lip+offset)*t+.014*4*v*(1-v)*t,
    y-(y-level+.011)*t*t,
    z+(poolZ-z)*t+(mid-.5+h*neck)*width*(1-.49*t)];
  },v=>(column+count*v)/24);
  column+=count;
 }
 sheet(new T.CircleGeometry(1,rings),2,(u,v)=>{
  const a=Math.atan2(u-.5,v-.5);
  return polar(a,Math.hypot(u-.5,v-.5)*2*(lipProfile(a).hollow+.008),0);
 });
 const material=new T.ShaderMaterial({
  uniforms:{ice:{value:0},clock:time,span:{value:length}},
  side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
  vertexShader:`
   attribute float kind;
   uniform float clock,span,ice;
   varying vec3 section,eye;
   void main(){
    vec3 p=position;
    section=vec3(uv,kind);
    if(kind<.5){
     p.y+=(1.-ice)*.005*sin(11.*p.x+clock*6.+uv.y*3.)*smoothstep(0.,.08,1.-uv.x);
    }else if(kind<1.5){
     float travel=clock-uv.x*.29;
     p.z+=uv.x*.012*sin(10.*travel+uv.y*13.);
     p.x+=uv.x*.018*sin(32.*uv.y-7.*travel);
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    eye=-mv.xyz;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform float clock,span,ice;
   varying vec3 section,eye;
   float speck(vec2 p){
    vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
   }
   float eddy(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),
               mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y);
   }
   void main(){
    float u=section.x,v=section.y;
    float x=u*span-clock*.84;
    vec2 drift=vec2(x*6.,v*4.);
    float a=eddy(drift)*2.-1.;
    float b=eddy(drift*2.23+vec2(clock*.87,a*.56))*2.-1.;
    float braid=sin(12.*x+13.*v-clock+a*3.+2.*b);
    float crest=.5+.5*a*b;
    float caustic=1.-smoothstep(.008,.13+fwidth(braid),abs(braid-.34*b));
    vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
    vec3 viewDir=normalize(eye);
    // Approximate the broken reflection of the clerestory and its
    // dark wooded banks in world space. Reflections move with the viewer.
    vec3 wave=normalize(n+mat3(viewMatrix)*vec3(.049*a,.012*b,.041*braid));
    vec3 bounce=reflect(-viewDir,wave)*mat3(viewMatrix);
    float sky=pow(1.-clamp(abs(dot(wave,viewDir)),0.,1.),3.);
    float canopy=smoothstep(.14,.68,bounce.y+.12*sin(bounce.x*16.+bounce.z*11.)+.08*b);
    vec3 reflected=mix(vec3(.028,.053,.036),vec3(.41,.51,.56),canopy);
    float silver=pow(max(0.,dot(bounce,normalize(vec3(-.39,.75,.52)))),88.);
    float foam=smoothstep(.78,.98,abs(v*2.-1.))*(.04+.27*crest);
    float opacity=.46+.35*sky;
    vec3 water=mix(vec3(.012,.092,.095),reflected,.14+.63*sky);
    water+=vec3(.033,.062,.05)*caustic;
    float coverage=1.;
    if(section.z>.5 && section.z<1.5){
     // Advection in travel-time coordinates stretches individual rivulets
     // towards the base, where disconnected jets trap the most air.
     float age=u*.29-clock;
     float split=eddy(vec2(v*8.,age*2.7));
     vec2 jet=vec2(v*31.+split*1.85,age*8.);
     float strand=eddy(jet);
     float micro=.5+.5*braid;
     float thickness=.58*strand+.27*split+.15*micro;
     float bright=smoothstep(.47,.8,thickness);
     float shutdown=smoothstep(.35+.22*u,.70+.22*u,ice);
     coverage=smoothstep(-.12,.16,thickness-.34*u-shutdown);
     float fleck=bright*smoothstep(.49,.91,micro);
     foam=.14*bright+u*.5*fleck+smoothstep(.78,1.,u)*(.25+.54*strand);
     opacity=.24+.42*bright+.18*sky;
     water+=vec3(.021,.054,.055)+vec3(.34,.45,.47)*fleck;
    }else if(section.z>1.5){
     vec2 delta=section.xy-.5;
     float radius=length(delta*vec2(.83,1.));
     float boil=eddy(delta*26.+vec2(clock*1.8,-clock*1.6));
     float ripple=.5+.5*sin(radius*49.-clock*11.+a*1.4+boil*1.3);
     float churn=length(delta*vec2(1.,.63))+.09*(boil-.5);
     foam=(1.-smoothstep(.06,.29,churn))*(.27+.64*boil)
         +.24*smoothstep(.81,.99,ripple)*(.5+boil);
     float shore=smoothstep(.38,.48,length(section.xy-.5));
     foam=foam*(1.-ice)+shore*(.13+.11*braid);
     water=mix(water,vec3(.014,.052,.049),shore*.68);
     opacity=.61+.22*shore;
    }
    float glint=.21*pow(crest,16.)+.69*silver;
    water=mix(water,vec3(.55,.65,.60),clamp(foam+glint*.88,0.,1.));
    if(section.z<.5){
     vec2 xy=section.xy*vec2(span,.45);
     float grain=eddy(xy*19.)*.62+eddy(xy*71.)*.38;
     float front=ice*1.21+abs(v-.5)*.36+.17*grain-u*.44;
     float frost=smoothstep(.37,.66,front);
     water=mix(water,mix(vec3(.25,.46,.54),vec3(.66,.84,.86),grain),frost);
     opacity=mix(opacity,.95,frost);
    }
    gl_FragColor=vec4(water,coverage*clamp(opacity+.36*foam+.25*glint,.08,.94));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const water=batch(flow,material,'Glacial runoff and aerated spill');water.renderOrder=2;
 const seeds=[];
 for(let i=0;i<46;i++)seeds.push(random(),random()*Math.PI*2,random());
 const mist=new T.BufferGeometry();
 mist.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
 const spray=new T.Points(mist,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock:time,ice:material.uniforms.ice,foot:{value:new T.Vector3(impact,level+.002,poolZ)}},
  vertexShader:`
   uniform float clock,ice;
   uniform vec3 foot;
   varying float fade;
   void main(){
    float life=.18+.17*position.z;
    float f=fract(position.x+clock/life);
    vec3 p=foot+vec3(.065*sin(position.x*35.)+.137*cos(position.y)*f,
      4.905*life*life*f*(1.-f),.101*cos(position.x*24.)+.125*sin(position.y)*f);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(8./max(.1,-eye.z),1.,4.);
    fade=(1.-f)*.57*(1.-smoothstep(.56,.92,ice));
   }`,
  fragmentShader:`
   varying float fade;
   void main(){gl_FragColor=vec4(.82,.98,1.,fade*(1.-smoothstep(.19,.5,length(gl_PointCoord-.5))));}`
 }));
 spray.renderOrder=3;spray.frustumCulled=false;root.add(spray);
 return (elapsed,frozen=false,dt=0)=>{
  const ice=material.uniforms.ice;
  ice.value=T.MathUtils.damp(ice.value,frozen?1:0,2.85,dt);
  spray.visible=ice.value<.92;
  // Integrate flow time so freezing and thawing never jump in phase.
  if(!dt&&!frozen&&ice.value===0)time.value=elapsed;
  else time.value+=dt*(1-T.MathUtils.smoothstep(ice.value,.22,.91));
 };
}
