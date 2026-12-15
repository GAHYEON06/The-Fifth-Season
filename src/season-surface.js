import * as THREE from 'three';
import {plantForm,growthVertex} from './seasonal-plants.js';

// RGBA stores spring, summer, autumn and winter coverage in world space.
// Using a volume keeps a crypt wall independent of the paving directly above it.
const cell = 1.3, nx = 128, ny = 32, nz = 176;
const origin = new THREE.Vector3(-38,-7,-69);
const span = new THREE.Vector3(nx*cell,ny*cell,nz*cell);
const duration = 1.35;

const frostNoise = `
  float frostHash(vec2 cell){
    vec3 p=fract(cell.xyx*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float frostNoiseAt(vec2 p){
    vec2 c=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(frostHash(c),frostHash(c+vec2(1.,0.)),f.x),
               mix(frostHash(c+vec2(0.,1.)),frostHash(c+1.),f.x),f.y);
  }
`;

// Keep the photographed surface in the frost mask: grain ridges catch rime,
// while sheltered patches of dark humus remain visible between deposits.
const groundFinish = `
  vec2 p=seasonPosition.xz+seasonPosition.y*vec2(.28,.17);
  vec2 wind=vec2(dot(p,vec2(.80,.60)),dot(p,vec2(-.60,.80)));
  float shelter=frostNoiseAt(wind*vec2(.85,1.37));
  float crumbs=frostNoiseAt(wind*vec2(6.3,8.4)+vec2(23.,7.));
  float ledge=smoothstep(.15,.87,dot(nonPerturbedNormal,viewMatrix[1].xyz));
  float grainFacing=clamp(dot(normal,viewMatrix[1].xyz),0.,1.);
  float grainLight=smoothstep(.015,.22,lum);
  float retention=.48*shelter+.31*crumbs+.13*grainFacing+.08*grainLight;

  float damp=coverage.x*(.12+.42*(1.-crumbs))*ledge;
  diffuseColor.rgb*=vec3(1.)-damp*vec3(.40,.32,.26);
  roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.56),damp);
  diffuseColor.rgb*=1.+coverage.y*vec3(.025,.065,-.06)*ledge;
  vec3 dryBase=mix(base,vec3(1.20,.91,.66)*lum,.55);
  diffuseColor.rgb=mix(diffuseColor.rgb,dryBase,coverage.z*(.28+.43*shelter));

  // The frost first nucleates on individual flecks. Lower coverage at the
  // beam's edge moves the threshold instead of making a soft white circle.
  float arrival=smoothstep(.07,.83,coverage.w);
  float threshold=mix(.85,.45,arrival);
  float deposit=arrival*ledge*smoothstep(threshold-.085,threshold+.10,retention);
  vec3 winterBase=mix(diffuseColor.rgb,vec3(.94,.89,.80)*lum,coverage.w*(.13+.29*ledge));
  float glint=frostNoiseAt(wind*vec2(36.,69.)+vec2(11.,33.));
  float needles=smoothstep(.59,.86,glint)*grainVisibility;
  vec3 rime=vec3(.78,.85,.87)*(.14+.35*sqrt(min(lum,.9))+.15*crumbs+.08*needles);
  diffuseColor.rgb=mix(winterBase,rime,deposit*.91);
  roughnessFactor=mix(roughnessFactor,.88+.07*crumbs,deposit);
  metalnessFactor*=1.-deposit;
`;

const plantFinish = `
  vec3 summerLeaf=vec3(.73,1.10,.57)*lum;
  vec3 dryLeaf=vec3(1.55,.77,.28)*lum;
  vec3 deadStalk=vec3(1.18,.98,.72)*lum;
  diffuseColor.rgb=mix(base,base*vec3(.94,1.05,.90),coverage.x*.4);
  diffuseColor.rgb=mix(diffuseColor.rgb,summerLeaf,coverage.y*.78);
  diffuseColor.rgb=mix(diffuseColor.rgb,dryLeaf,coverage.z*.85);
  diffuseColor.rgb=mix(diffuseColor.rgb,deadStalk,coverage.w*.86);
  roughnessFactor=mix(roughnessFactor,.92,coverage.z*.36+coverage.w*.48);
`;

export function createSeasonSurfaceField() {
  const data = new Uint8Array(nx*ny*nz*4);
  const texture = new THREE.Data3DTexture(data,nx,ny,nz);
  texture.format=THREE.RGBAFormat;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.unpackAlignment=1;
  texture.needsUpdate=true;
  const litBounds=new THREE.Box3();
  const seen=new WeakSet(), active=new Map();
  let source=null, count=0, last=null, signature='', clock=0;
  const offset=(x,y,z)=>4*(x+nx*(y+ny*z));
  function stamp(s, immediate) {
    if(!s||![s.x,s.y,s.z].every(Number.isFinite)||!(s.season>=0&&s.season<=3))return;
    const radius=s.radius||2.6;
    const edge=radius+cell;
    for(const key of ['x','y','z']){
      litBounds.min[key]=Math.min(litBounds.min[key],s[key]-edge);
      litBounds.max[key]=Math.max(litBounds.max[key],s[key]+edge);
    }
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
      active.clear();data.fill(0);litBounds.makeEmpty();
      for(const s of list)stamp(s,true);
      texture.needsUpdate=true;
    } else if(list.length>count){
      for(let i=count;i<list.length;i++)stamp(list[i],false);
    } else if(tail&&(last!==tail||signature!==key))stamp(tail,false);
    source=list;count=list.length;last=tail;signature=key;
    if(!active.size)return false;
    clock+=dt;
    if(clock<.08)return;
    for(const [i,v] of active){
      v.age+=clock;
      const t=THREE.MathUtils.smoothstep(v.age,0,duration);
      for(let j=0;j<4;j++)data[i+j]=Math.round(THREE.MathUtils.lerp(v.from[j],v.target[j],t));
      if(t>=1)active.delete(i);
    }
    clock=0;texture.needsUpdate=true;return true;
  }
  function patchPlant(shader,form,anchored){
    Object.assign(shader.uniforms,{seasonVolume:{value:texture},seasonOrigin:{value:origin},seasonSpan:{value:span},plantMin:{value:litBounds.min},plantMax:{value:litBounds.max}});
    shader.vertexShader='uniform highp sampler3D seasonVolume; uniform vec3 seasonOrigin,seasonSpan,plantMin,plantMax;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',growthVertex(form,anchored)+'\n#include <project_vertex>');
  }
  function attach(object) {
    object?.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(!m?.isMeshStandardMaterial||seen.has(m)||o.userData.targetId==='water'||m.userData.seasonSurface==='water')continue;
        seen.add(m);
        const previous=m.onBeforeCompile,cache=m.customProgramCacheKey();
        const form=plantForm(o,m),anchored=o.geometry.hasAttribute('leafAnchor');
        if(form&&o.castShadow&&!o.customDepthMaterial){
          const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest,side:m.side});
          depth.customProgramCacheKey=()=> 'plant-shadow-'+form;
          depth.onBeforeCompile=shader=>{
            if(anchored){
              shader.vertexShader='attribute vec3 leafAnchor; attribute float leafFullness;\n'+shader.vertexShader;
              shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=mix(leafAnchor,position,leafFullness);');
            }
            patchPlant(shader,form,anchored);
          };
          o.customDepthMaterial=depth;
        }
        m.customProgramCacheKey=()=>cache+'|season-deposit-3|'+(form||'solid');
        m.onBeforeCompile=function(shader,renderer){
          previous.call(this,shader,renderer);
          Object.assign(shader.uniforms,{seasonVolume:{value:texture},seasonOrigin:{value:origin},seasonSpan:{value:span}});
          if(form)patchPlant(shader,form,anchored);
          shader.vertexShader='varying vec3 seasonPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
            vec4 seasonVertex=vec4(transformed,1.);
            #ifdef USE_INSTANCING
              seasonVertex=instanceMatrix*seasonVertex;
            #endif
            seasonPosition=(modelMatrix*seasonVertex).xyz;
            #include <project_vertex>`);
          const declarations='uniform highp sampler3D seasonVolume; uniform vec3 seasonOrigin,seasonSpan; varying vec3 seasonPosition;\n';
          shader.fragmentShader=declarations+(form?'':frostNoise)+shader.fragmentShader.replace('#include <lights_physical_fragment>',`
            {
              vec4 coverage=texture(seasonVolume,(seasonPosition-seasonOrigin)/seasonSpan);
              ${form?'':'float grainVisibility=1.-smoothstep(.012,.042,max(length(dFdx(seasonPosition)),length(dFdy(seasonPosition))));'}
              if(dot(coverage,vec4(1.))>.003){
                vec3 base=diffuseColor.rgb;
                float lum=dot(base,vec3(.2126,.7152,.0722));
                ${form?plantFinish:groundFinish}
              }
            }
            #include <lights_physical_fragment>`);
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
