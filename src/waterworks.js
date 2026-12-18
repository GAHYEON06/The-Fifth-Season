import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const V=T.Vector3;
function combine(parent,parts,material){
 const geometries=parts.map(g=>g.index?g.toNonIndexed():g);
 const mesh=new T.Mesh(mergeGeometries(geometries),material);
 mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
const rod=(r,h)=>new T.CylinderGeometry(r,r,h,16);
const band=(r,t)=>new T.TorusGeometry(r,t,6,40);
const box=(x,y,z)=>new RoundedBoxGeometry(x,y,z,1,.012);
const curve=(coords,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(p=>new V(...p))),18,r,7);
export function arcade(device,index,stone,brass,dark,moving){
 // Local X faces the player. Cut individual wedge stones around the spring line.
 const frame=[],copper=[],shadow=[],trim=[];
 const arch=new T.Shape();
 arch.moveTo(-.414,.11);arch.lineTo(.414,.11);arch.lineTo(.414,1.43);
 arch.absarc(0,1.43,.414,0,Math.PI);arch.closePath();
 shadow.push(new T.ExtrudeGeometry(arch,{depth:.08,bevelEnabled:false}).rotateY(Math.PI/2).translate(-.28,0,0));
 for(let j=0;j<11;j++){
  const a=Math.PI*j/11+.008,b=Math.PI*(j+1)/11-.008;
  const wedge=new T.Shape(),r=.506+.008*Math.sin(j*13.45+index)+(j===5?.061:0);
  wedge.absarc(0,0,r,a,b);wedge.absarc(0,0,.396,b,a,true);wedge.closePath();
  frame.push(new T.ExtrudeGeometry(wedge,{depth:.23+.034*Math.sin(j*4.3),bevelSegments:2,bevelSize:.004,bevelThickness:.008,curveSegments:4}).rotateY(Math.PI/2).translate(-.29,1.43,0));
 }
 for(const side of [-1,1]){
  const z=side*.455;
  frame.push(rod(.067,1.26).translate(-.135,.79,z));
  for(const y of [.23,1.36]){
   frame.push(box(.32,.092,.135).translate(-.15,y,z));
   copper.push(rod(.078,.029).translate(-.135,y+(y<1?.069:-.069),z));
  }
  copper.push(rod(.018,1.13).translate(-.16,.79,side*.36));
  for(let j=0;j<3;j++)trim.push(box(.038,.035,.044).translate(-.142,.33+j*.44,side*.36));
 }
 for(const r of [.335,.365])copper.push(band(r,.009).rotateY(Math.PI/2).translate(-.15,1.46,0));
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12;
  copper.push(box(.024,i%3?.026:.064,.013).rotateX(a).translate(-.135,1.46+.312*Math.cos(a),.312*Math.sin(a)));
 }
 // Basin with alternating wet stone and aged bronze courses.
 frame.push(new T.CylinderGeometry(.404,.365,.083,32).translate(0,.238,0));
 copper.push(band(.39,.018).rotateX(Math.PI/2).translate(0,.278,0));
 shadow.push(rod(.37,.012).translate(0,.28,0));
 for(const y of [.06,.18])copper.push(band(.408-.18*y,.012).rotateX(Math.PI/2).translate(0,y,0));
 const ceramic=new T.MeshStandardMaterial({color:0x326359,metalness:.33,roughness:.49});
 if(index===1){
  const wheel=[];
  for(const z of [-.071,.071]){
   wheel.push(band(.287,.014).translate(0,0,z));
   for(let i=0;i<12;i++){
    let a=i*Math.PI/6;
    wheel.push(new T.SphereGeometry(.015,7,5).translate(.285*Math.sin(a),.285*Math.cos(a),z));
   }
  }
  wheel.push(band(.103,.012).translate(0,0,.04));
  combine(moving,wheel,brass);
 }
 if(index===2){
  for(let j=-3;j<=3;j++)copper.push(rod(.012,.51).rotateZ(Math.PI/2).translate(.05,.34,j*.082));
 }
 if(index===3){
  copper.push(curve([[-.12,.68,.02],[.03,.51,.17],[.17,.38,.24],[.15,.28,.25]],.044));
 }
 // A return pipe and wet spillway carry water down each plinth.
 const side=index%2?-1:1;
 copper.push(curve([[-.19,1.04,side*.314],[.014,1.04,side*.314],[.115,.95,side*.314],[.115,.86,side*.314]],.041));
 trim.push(rod(.055,.057).translate(.115,.86,side*.314));
 combine(device,frame,stone);combine(device,copper,brass);combine(device,shadow,dark);combine(device,trim,ceramic);
 // A coherent stream near the nozzle narrows as it accelerates. The overflow
 // travels horizontally over the rim, then breaks into strands on its way down.
 const tick={value:0};
 function flowing(kind,geometry){
  const material=new T.MeshStandardMaterial({
   color:kind===0?0x206760:0x438d88,roughness:.19,metalness:.13,
   transparent:true,opacity:kind===0?.92:.69,depthWrite:false,
   side:kind===2?T.DoubleSide:T.FrontSide
  });
  material.forceSinglePass=true;
  material.customProgramCacheKey=()=> 'cistern-water-'+kind;
  material.onBeforeCompile=shader=>{
   shader.uniforms.waterTime=tick;
   const declaration='uniform float waterTime; varying vec2 dropUV;\n';
   shader.vertexShader=declaration+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    dropUV=uv;
    float fall=1.-uv.y, phase=fall*17.-waterTime*13.;
    ${kind===1?`
     float swell=.97+.073*sin(phase*1.6+uv.x*18.84956)+.06*cos(phase);
     transformed.xz*=swell;
     transformed.z+=fall*.005*sin(phase*.69);
     transformed.x+=fall*.004*cos(phase*.88);`:kind===2?`
     transformed.z+=fall*.006*sin(uv.x*29.+phase*.66);
     transformed.x+=fall*.004*sin(phase*.54+uv.x*14.);`:''}
   `);
   shader.fragmentShader=declaration+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float u=dropUV.x, fall=1.-dropUV.y, t=waterTime;
    ${kind===0?`
     vec2 p=(dropUV-.5)*.73;
     float d=min(length(p-vec2(.11,.278)),length(p-vec2(.11,-.278)));
     float ripples=sin(91.*d-t*14.+.75*sin(49.*p.y+4.*t));
     float shimmer=sin(66.*p.x+sin(49.*p.y-5.*t)*2.+4.*t);
     float haze=1.-smoothstep(.018,.097,d+.014*shimmer);
     diffuseColor.rgb*=.65+.16*ripples+.12*shimmer;
     totalEmissiveRadiance+=vec3(.11,.26,.24)*(.22+.13*ripples+.1*shimmer)
      +vec3(.48,.74,.68)*(haze*.68+smoothstep(1.32,1.96,ripples+shimmer));`:`
     float travel=sqrt(fall+.03)*18.-t*9.;
     float folds=sin(31.41593*u+.81*sin(travel+u*6.28318));
     float streak=sin(69.115*u+travel*.58+folds);
     float glint=smoothstep(.45,1.,folds*.64+.36*streak);
     float lace=smoothstep(.69,1.,fall)*smoothstep(-.26,.45,streak+folds);
     diffuseColor.a=clamp(.53+.18*folds+.23*glint-.4*lace,.09,.94);
     totalEmissiveRadiance+=vec3(.56,.77,.76)*(.13+glint*.8+.27*fall);
    `}
   `);
  };
  const mesh=new T.Mesh(geometry,material);device.add(mesh);return mesh;
 }
 const basin=flowing(0,new T.CircleGeometry(.363,40).rotateX(-Math.PI/2));
 const streamGeometry=new T.CylinderGeometry(.035,.017,1,12,24,true);
 const positions=streamGeometry.attributes.position;
 for(let i=0;i<positions.count;i++){
  const t=.5-positions.getY(i);
  positions.setZ(i,positions.getZ(i)-side*.036*Math.sqrt(t));
 }
 streamGeometry.computeVertexNormals();
 const jet=flowing(1,streamGeometry);
 const gate=new T.Mesh(box(.038,.172,.29),ceramic);
 gate.position.set(.403,.15,0);device.add(gate);
 const sheet=new T.PlaneGeometry(.174,1,14,12);
 const vertices=sheet.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const t=1-sheet.attributes.uv.getY(i);
  vertices.setXYZ(i,vertices.getX(i)*(1-.15*t),-t*t,.087*t);
 }
 sheet.computeVertexNormals();
 const spill=flowing(2,sheet);spill.rotation.y=Math.PI/2;
 const bubbles=new T.MeshBasicMaterial({color:0xd4fff8,transparent:true,opacity:.71,depthWrite:false});
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(.0075,0),bubbles,36);
 drops.frustumCulled=false;device.add(drops);
 const dummy=new T.Object3D();
 return (flow,time,progress)=>{
  const clock=time+index*1.719;
  tick.value=clock;
  gate.position.y=.14-progress*.12;
  jet.visible=flow>.01;
  const pool=T.MathUtils.smoothstep(flow,.33,.92);
  const overflow=T.MathUtils.smoothstep(flow,.8,1)*progress;
  basin.visible=drops.visible=pool>.01;
  spill.visible=overflow>.02;
  if(!jet.visible)return;
  const height=.287+.034*pool;
  basin.position.y=height;
  jet.scale.set(1,(.85-height)*Math.min(1,flow*3.1),1);
  jet.position.set(.115,.85-jet.scale.y/2,side*.314);
  spill.scale.set(.84+.038*Math.sin(clock*9),.249*overflow,Math.sqrt(overflow));
  spill.position.set(.354,height-.001,0);
  if(!drops.visible)return;
  const count=overflow>.97?36:22;
  drops.count=count;
  for(let i=0;i<count;i++){
   const t=(clock*(2.9+.8*Math.sin(i*13))+i*.618)%1;
   const a=i*2.4+Math.sin(clock*.7+i)*.38;
   const r=.014+t*(.05+.035*Math.sin(i*5));
   const h=t*(1-t)*(.26+.15*Math.sin(7*i));
   if(i<22)dummy.position.set(.115+r*Math.cos(a),height+h,side*.278+r*Math.sin(a));
   else dummy.position.set(.445+.56*r*Math.cos(a),.076+h*.52,.075*Math.sin(i*7)+r*Math.sin(a));
   const size=.54+.29*Math.cos(i*5)+.3*t;
   dummy.scale.set(size,size*(1+1.8*Math.abs(t-.5)),size);
   dummy.updateMatrix();drops.setMatrixAt(i,dummy.matrix);
  }
  drops.instanceMatrix.needsUpdate=true;
 };
}
