import * as THREE from 'three';

// RGBA stores spring, summer, autumn and winter coverage in world space.
// Using a volume keeps a crypt wall independent of the paving directly above it.
const cell = 1.3, nx = 128, ny = 32, nz = 176;
const origin = new THREE.Vector3(-38,-7,-69);
const span = new THREE.Vector3(nx*cell,ny*cell,nz*cell);
const duration = 1.35;

export function createSeasonSurfaceField() {
  const data = new Uint8Array(nx*ny*nz*4);
  const texture = new THREE.Data3DTexture(data,nx,ny,nz);
  texture.format=THREE.RGBAFormat;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.unpackAlignment=1;
  texture.needsUpdate=true;
  const seen=new WeakSet(), active=new Map();
  let source=null, count=0, last=null, signature='', clock=0;
  const offset=(x,y,z)=>4*(x+nx*(y+ny*z));
  function stamp(s, immediate) {
    if(!s||![s.x,s.y,s.z].every(Number.isFinite)||!(s.season>=0&&s.season<=3))return;
    const radius=s.radius||2.6;
    const cx=(s.x-origin.x)/cell-.5,cy=(s.y-origin.y)/cell-.5,cz=(s.z-origin.z)/cell-.5;
    const reach=radius/cell;
    for(let z=Math.max(0,Math.ceil(cz-reach));z<=Math.min(nz-1,cz+reach);z++)
      for(let y=Math.max(0,Math.ceil(cy-reach));y<=Math.min(ny-1,cy+reach);y++)
        for(let x=Math.max(0,Math.ceil(cx-reach));x<=Math.min(nx-1,cx+reach);x++){
          const distance=Math.hypot(x-cx,y-cy,z-cz)*cell;
          if(distance>=radius)continue;
          const weight=1-THREE.MathUtils.smoothstep(distance,radius*.55,radius);
          const i=offset(x,y,z),prior=active.get(i);
          const target=Array.from(prior?.target||data.subarray(i,i+4),(v,j)=>
            Math.round(THREE.MathUtils.lerp(v,j===s.season?255:0,weight)));
          if(immediate){data.set(target,i);active.delete(i);}
          else active.set(i,{from:data.slice(i,i+4),target,age:0});
        }
  }
  function update(dt,list) {
    list=list||empty;
    const tail=list.at(-1),key=tail?`${tail.x},${tail.y},${tail.z},${tail.season}`:'';
    if(source!==list||list.length<count){
      active.clear();data.fill(0);
      for(const s of list)stamp(s,true);
      texture.needsUpdate=true;
    } else if(list.length>count){
      for(let i=count;i<list.length;i++)stamp(list[i],false);
    } else if(tail&&(last!==tail||signature!==key))stamp(tail,false);
    source=list;count=list.length;last=tail;signature=key;
    if(!active.size)return;
    clock+=dt;
    if(clock<.08)return;
    for(const [i,v] of active){
      v.age+=clock;
      const t=THREE.MathUtils.smoothstep(v.age,0,duration);
      for(let j=0;j<4;j++)data[i+j]=Math.round(THREE.MathUtils.lerp(v.from[j],v.target[j],t));
      if(t>=1)active.delete(i);
    }
    clock=0;texture.needsUpdate=true;
  }
  function attach(object) {
    object?.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(!m?.isMeshStandardMaterial||seen.has(m))continue;
        seen.add(m);
        const previous=m.onBeforeCompile,cache=m.customProgramCacheKey();
        m.customProgramCacheKey=()=>cache+'|surface-seasons-v1';
        m.onBeforeCompile=function(shader,renderer){
          previous.call(this,shader,renderer);
          Object.assign(shader.uniforms,{seasonVolume:{value:texture},seasonOrigin:{value:origin},seasonSpan:{value:span}});
          shader.vertexShader='varying vec3 seasonPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
            vec4 seasonVertex=vec4(transformed,1.);
            #ifdef USE_INSTANCING
              seasonVertex=instanceMatrix*seasonVertex;
            #endif
            seasonPosition=(modelMatrix*seasonVertex).xyz;
            #include <project_vertex>`);
          shader.fragmentShader='uniform highp sampler3D seasonVolume; uniform vec3 seasonOrigin,seasonSpan; varying vec3 seasonPosition;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
            #include <roughnessmap_fragment>
            {
            vec4 coverage=texture(seasonVolume,(seasonPosition-seasonOrigin)/seasonSpan);
            vec3 grainNormal=cross(dFdx(seasonPosition),dFdy(seasonPosition));
            float ledge=abs(grainNormal.y)/max(length(grainNormal),.000001);
            float grain=.5+.5*sin(dot(seasonPosition,vec3(8.7,5.3,7.1))+sin(seasonPosition.z*12.));
            vec3 surfaceBase=diffuseColor.rgb;
            float lum=dot(surfaceBase,vec3(.299,.587,.114));
            diffuseColor.rgb+=coverage.x*(vec3(.68,1.19,.70)*lum-surfaceBase)*(.42+.25*grain);
            diffuseColor.rgb*=1.+coverage.y*vec3(.13,.09,-.14);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.23,.71,.36)*lum,coverage.z*(.47+.33*grain));
            float frost=coverage.w*(.29+.53*ledge+.13*grain);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.59,.74,.81)*(.68+.32*lum),frost);
            // Fine frost veins follow the grain while thawed areas keep their albedo.
            float veins=abs(sin(dot(seasonPosition,vec3(15.2,7.9,10.1))
                           +1.8*sin(dot(seasonPosition,vec3(3.1,9.3,4.2)))));
            float crystal=(1.-smoothstep(.025,.13,veins))*grain;
            diffuseColor.rgb+=vec3(.11,.15,.18)*crystal*frost;
            roughnessFactor=mix(roughnessFactor,.48,coverage.y*.36+coverage.w*.28); }`);
        };
        m.needsUpdate=true;
      }
    });
  }
  function probe(p){
    const coords=[p.x-origin.x,p.y-origin.y,p.z-origin.z].map(v=>Math.floor(v/cell));
    if(coords.some((v,i)=>v<0||v>=[nx,ny,nz][i]))return [0,0,0,0];
    const i=offset(...coords);
    return Array.from(data.subarray(i,i+4),v=>v/255);
  }
  const empty=[];
  return {attach,update,probe,dispose:()=>{texture.dispose();active.clear();}};
}
