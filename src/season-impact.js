import * as THREE from 'three';

/** Fixed-size forest feedback pool. One draw call; no textures or per-frame allocations.
 * emit() is for successful live applications only. Restore must call clear(), not emit().
 * update(0, camera) freezes existing particles. The app hides the group in menus/films.
 */
export function createSeasonImpacts(scene,{capacity=128,seed=1307}={}){
 capacity=Math.max(16,Math.min(256,Math.floor(capacity)||128));
 const positions=new Float32Array(capacity*3),colors=new Float32Array(capacity*3);
 const opacity=new Float32Array(capacity),sizes=new Float32Array(capacity),kinds=new Float32Array(capacity),angles=new Float32Array(capacity);
 const age=new Float32Array(capacity),life=new Float32Array(capacity),velocity=new Float32Array(capacity*3),spin=new Float32Array(capacity);
 const geo=new THREE.BufferGeometry(),attributeNames=['position','aTint','aOpacity','aSize','aKind','aAngle'];
 for(const [name,array,itemSize]of [['position',positions,3],['aTint',colors,3],['aOpacity',opacity,1],['aSize',sizes,1],['aKind',kinds,1],['aAngle',angles,1]]){
  geo.setAttribute(name,new THREE.BufferAttribute(array,itemSize).setUsage(THREE.DynamicDrawUsage));
 }
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending,toneMapped:false,
  uniforms:{uPixelRatio:{value:1}},
  vertexShader:`attribute vec3 aTint;attribute float aOpacity;attribute float aSize;attribute float aKind;attribute float aAngle;
   varying vec3 vTint;varying float vOpacity;varying float vKind;varying float vAngle;
   void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;
    gl_PointSize=aOpacity>0.0?clamp(aSize*uPixelRatio*400.0/max(1.0,-mv.z),1.0,14.0*uPixelRatio):0.0;
    vTint=aTint;vKind=aKind;vAngle=aAngle;vOpacity=aOpacity*smoothstep(.55,1.2,-mv.z);}`.replace('attribute vec3 aTint;','uniform float uPixelRatio;attribute vec3 aTint;'),
  fragmentShader:`varying vec3 vTint;varying float vOpacity;varying float vKind;varying float vAngle;
   void main(){if(vOpacity<.005)discard;vec2 p=gl_PointCoord*2.0-1.0;float c=cos(vAngle),s=sin(vAngle);p=mat2(c,-s,s,c)*p;
    float mask=0.0;vec3 tint=vTint;
    if(vKind<.5){float d=length(vec2(p.x/.64,p.y/.93));mask=1.0-smoothstep(.72,1.0,d);tint=mix(tint,vec3(1.0,.91,.78),max(0.0,1.0-length(p)*2.4)*.25);}
    else if(vKind<1.5){mask=1.0-smoothstep(.12,.62,length(p));}
    else if(vKind<2.5){float width=max(.05,.65*(1.0-abs(p.y)));float edge=abs(p.x)/width;mask=(1.0-smoothstep(.72,1.0,edge))*(1.0-smoothstep(.83,1.0,abs(p.y)));tint*=1.0-.2*(1.0-smoothstep(.015,.055,abs(p.x)));}
    else{float d=min(abs(p.x),min(abs(p.x*.5+p.y*.866),abs(p.x*.5-p.y*.866)));mask=(1.0-smoothstep(.04,.15,d))*(1.0-smoothstep(.58,.9,length(p)));}
    if(mask<.025)discard;gl_FragColor=vec4(tint,mask*vOpacity);
   }`});
 const points=new THREE.Points(geo,material);points.name='Small seasonal lantern impacts';points.frustumCulled=false;points.renderOrder=3;points.userData.seasonImpact=true;scene.add(points);
 const palette=[new THREE.Color(0xe6b8b0),new THREE.Color(0xddca82),new THREE.Color(0xb98148),new THREE.Color(0xc5ded9)];
 let cursor=0,clock=0,lastEmission=-100,emissions=0,spawned=0,lastSeason=-1;
 const counts=[0,0,0,0];
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function dirty(){for(const name of attributeNames)geo.attributes[name].needsUpdate=true;}
 function emit(point,season,camera,target){
  if(!point||![point.x,point.y,point.z].every(Number.isFinite)||!Number.isInteger(season)||season<0||season>3)return false;
  if(clock-lastEmission<.11&&lastSeason===season)return false;
  let ox=0,oy=.025,oz=0;
  if(camera){const dx=camera.position.x-point.x,dy=camera.position.y-point.y,dz=camera.position.z-point.z,d=Math.hypot(dx,dy,dz)||1;ox=dx/d*.06;oy+=dy/d*.06;oz=dz/d*.06;}
  const shedding=season===2&&['flora','heartwood','ch3-node0','ch5-node0','bell-garden'].includes(target);
  const number=shedding?14:[10,8,9,12][season],color=palette[season];
  for(let n=0;n<number;n++){
   const i=cursor++%capacity,j=i*3,a=random()*Math.PI*2,r=shedding?.18+random()*.72:.05+random()*.19;
   positions[j]=point.x+ox+Math.cos(a)*r;positions[j+1]=point.y+oy+(shedding?.22+random()*.91:(random()-.35)*.18);positions[j+2]=point.z+oz+Math.sin(a)*r;
   velocity[j]=(random()-.5)*.38;velocity[j+1]=season===1?.12+random()*.20:season===0?.1+random()*.18:season===2?-.08-random()*.12:.03+random()*.06;velocity[j+2]=(random()-.5)*.38;
   colors[j]=color.r;colors[j+1]=color.g;colors[j+2]=color.b;kinds[i]=season;angles[i]=random()*Math.PI*2;spin[i]=(random()-.5)*(season===2?4:1.7);
   sizes[i]=shedding?.08+random()*.055:season===1?.035+random()*.02:.05+random()*.025;age[i]=0;life[i]=(shedding?2.05:[1.05,.82,1.20,.64][season])*(.8+random()*.35);opacity[i]=season===1?.46:.63;
   if(shedding){const shade=.69+random()*.42;colors[j]*=shade;colors[j+1]*=.69+random()*.44;}
  }
  lastEmission=clock;lastSeason=season;emissions++;counts[season]++;spawned+=number;dirty();return true;
 }
 function update(dt,camera,pixelRatio=1){
  dt=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));clock+=dt;material.uniforms.uPixelRatio.value=Math.max(.5,Math.min(2,pixelRatio||1));if(!dt)return;
  let changed=false;for(let i=0;i<capacity;i++){
   if(!life[i]||age[i]>=life[i])continue;age[i]+=dt;const j=i*3,t=age[i]/life[i],kind=kinds[i];
   if(t>=1){opacity[i]=0;life[i]=0;changed=true;continue;}
   velocity[j+1]-=(kind===2?.48:kind===3?.18:.07)*dt;
   if(kind===2){
    positions[j]+=Math.sin(age[i]*5.1+i)*dt*.21;
    positions[j+2]+=Math.cos(age[i]*3.4+i)*dt*.16;
   }
   positions[j]+=velocity[j]*dt;positions[j+1]+=velocity[j+1]*dt;positions[j+2]+=velocity[j+2]*dt;angles[i]+=spin[i]*dt;
   opacity[i]=(kind===1?.46:.63)*(1-t);changed=true;
  }
  if(changed)dirty();
 }
 function clear(){life.fill(0);age.fill(0);opacity.fill(0);lastEmission=-100;geo.attributes.aOpacity.needsUpdate=true;}
 function status(){let active=0;for(let i=0;i<capacity;i++)if(life[i]&&age[i]<life[i])active++;return {capacity,active,emissions,spawned,bySeason:[...counts],clock,drawCalls:1};}
 function dispose(){scene.remove(points);geo.dispose();material.dispose();}
 return {group:points,emit,update,clear,status,dispose};
}
