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
  vec3 dryBase=mix(base,vec3(1.72,.71,.26)*lum,.55);
  diffuseColor.rgb=mix(diffuseColor.rgb,dryBase+vec3(.074,.019,.001),coverage.z*(.6+.39*shelter));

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
  vec3 dryLeaf=vec3(2.1,.73,.13)*lum;
  vec3 deadStalk=vec3(1.18,.98,.72)*lum;
  diffuseColor.rgb=mix(base,base*vec3(.94,1.05,.90),coverage.x*.4);
  diffuseColor.rgb=mix(diffuseColor.rgb,summerLeaf,coverage.y*.78);
  diffuseColor.rgb=mix(diffuseColor.rgb,dryLeaf,coverage.z*.85);
  diffuseColor.rgb=mix(diffuseColor.rgb,deadStalk,coverage.w*.86);
  roughnessFactor=mix(roughnessFactor,.92,coverage.z*.36+coverage.w*.48);
`;

export function createSeasonSurfaceField() {
  // Seamless canopy openings. Sample along the directional light instead
  // of in UV space, so a patch of light continues from soil onto bark.
  const mask=new Uint8Array(256*256);
  let seed=174;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const field=new Float32Array(mask.length);
  for(const [n,weight] of [[5,.39],[13,.27],[32,.2],[86,.14]]){
    const grid=Float32Array.from({length:n*n},rand);
    const at=(x,y)=>grid[(y%n)*n+x%n];
    for(let k=0;k<mask.length;k++){
      const x=(k%256)*n/256,y=(k>>8)*n/256,i=Math.floor(x),j=Math.floor(y);
      const u=THREE.MathUtils.smoothstep(x-i,0,1),v=THREE.MathUtils.smoothstep(y-j,0,1);
      field[k]+=weight*((1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1)));
    }
  }
  mask.set(field.map(x=>255*THREE.MathUtils.smoothstep(x,.395,.633)));
  const canopy=new THREE.DataTexture(mask,256,256,THREE.RedFormat);
  canopy.wrapS=canopy.wrapT=THREE.RepeatWrapping;
  canopy.generateMipmaps=true;canopy.minFilter=THREE.LinearMipmapLinearFilter;
  canopy.magFilter=THREE.LinearFilter;canopy.needsUpdate=true;
  const data = new Uint8Array(nx*ny*nz*4);
  const texture = new THREE.Data3DTexture(data,nx,ny,nz);
  texture.format=THREE.RGBAFormat;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.unpackAlignment=1;
  texture.needsUpdate=true;
  // Source is only a CPU view. Keep one copy of the field, including the
  // complete state for WebGL context restoration. Only changed cells need
  // to cross the bus while painting or thawing.
  const sourceView=new THREE.Data3DTexture(data,nx,ny,nz);
  const pending=new THREE.Box3(),voxel=new THREE.Vector3();
  function flush(renderer){
    if(pending.isEmpty())return;
    renderer.copyTextureToTexture(sourceView,texture,pending,pending.min);
    pending.makeEmpty();
  }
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
  // Melt only the last lantern frost in the clearing. Keep the save stamps,
  // the underground level and the other three season channels intact.
  function thaw({x,z}){
    const cx=(x-origin.x)/cell-.5,cz=(z-origin.z)/cell-.5;
    for(let ix=Math.max(0,Math.floor(cx)-10);ix<=Math.min(nx-1,cx+10);ix++)
     for(let iz=Math.max(0,Math.floor(cz)-10);iz<=Math.min(nz-1,cz+10);iz++){
      const d=Math.hypot(cx-ix,cz-iz)*cell;
      if(d>=12)continue;
      for(let iy=0;iy<ny;iy++){
       const y=origin.y+(iy+.5)*cell;
       if(y< -1.4||y>8)continue;
       const i=offset(ix,iy,iz),prior=active.get(i);
       if(!data[i+3]&&!prior?.target[3])continue;
       const target=Array.from(prior?.target||data.subarray(i,i+4));
       target[3]=Math.round(target[3]*THREE.MathUtils.smoothstep(d,10,12));
       active.set(i,{from:data.slice(i,i+4),target,age:-Math.max(0,d-3)*.23});
      }
     }
  }
  function update(dt,list) {
    list=list||empty;
    const tail=list.at(-1),key=tail?`${tail.x},${tail.y},${tail.z},${tail.season}`:'';
    if(source!==list||list.length<count){
      // A fresh journey can replace the already-empty title field. Its
      // GPU copy is still current, even when the list identity changes.
      if(count||list.length||active.size){
        pending.makeEmpty();
        active.clear();data.fill(0);litBounds.makeEmpty();
        for(const s of list)stamp(s,true);
        texture.needsUpdate=true;
      }
    } else if(list.length>count){
      for(let i=count;i<list.length;i++)stamp(list[i],false);
    } else if(tail&&(last!==tail||signature!==key))stamp(tail,false);
    source=list;count=list.length;last=tail;signature=key;
    if(!active.size)return false;
    clock+=dt;
    if(clock<.08)return;
    let changed=false;
    for(const [i,v] of active){
      v.age+=clock;
      const t=THREE.MathUtils.smoothstep(v.age,0,duration);
      let wrote=false;
      for(let j=0;j<4;j++){
        const value=Math.round(THREE.MathUtils.lerp(v.from[j],v.target[j],t));
        if(data[i+j]!==value){data[i+j]=value;wrote=true;}
      }
      if(wrote){
        const k=i>>2;
        voxel.set(k%nx,Math.floor(k/nx)%ny,Math.floor(k/(nx*ny)));
        pending.min.min(voxel);
        pending.max.max(voxel.addScalar(1));
        changed=true;
      }
      if(t>=1)active.delete(i);
    }
    clock=0;return changed;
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
          shader.uniforms.canopyLight={value:canopy};
          previous.call(this,shader,renderer);
          Object.assign(shader.uniforms,{seasonVolume:{value:texture},seasonOrigin:{value:origin},seasonSpan:{value:span},plantMin:{value:litBounds.min},plantMax:{value:litBounds.max}});
          if(form)patchPlant(shader,form,anchored);
          shader.vertexShader='varying vec3 seasonPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
            vec4 seasonVertex=vec4(transformed,1.);
            #ifdef USE_INSTANCING
              seasonVertex=instanceMatrix*seasonVertex;
            #endif
            seasonPosition=(modelMatrix*seasonVertex).xyz;
            #include <project_vertex>`);
          const declarations='uniform sampler2D canopyLight; uniform highp sampler3D seasonVolume; uniform vec3 seasonOrigin,seasonSpan,plantMin,plantMax; varying vec3 seasonPosition;\n';
          shader.fragmentShader=declarations+(form?'':frostNoise)+shader.fragmentShader.replace('#include <lights_physical_fragment>',`
            {
              vec4 coverage=vec4(0.);
              if(all(greaterThanEqual(seasonPosition,plantMin)) && all(lessThanEqual(seasonPosition,plantMax)))
                coverage=textureLod(seasonVolume,(seasonPosition-seasonOrigin)/seasonSpan,0.);
              ${form?'':'float grainVisibility=1.-smoothstep(.012,.042,max(length(dFdx(seasonPosition)),length(dFdy(seasonPosition))));'}
              if(dot(coverage,vec4(1.))>.003){
                vec3 base=diffuseColor.rgb;
                float lum=dot(base,vec3(.2126,.7152,.0722));
                ${form?plantFinish:groundFinish}
              }
              vec2 sunUV=seasonPosition.xz+seasonPosition.y*vec2(47.,24.)/42.;
              float dapples=texture2D(canopyLight,sunUV*.067).r;
              float detail=texture2D(canopyLight,mat2(.17,-.15,.15,.17)*sunUV).r;
              float opening=smoothstep(.29,.76,.69*dapples+.31*detail);
              float outside=smoothstep(-.12,.01,seasonPosition.y);
              float canopyHeight=smoothstep(3.,16.,seasonPosition.y);
              opening=mix(opening,1.,canopyHeight*.65);
              diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.61,.7,.8),vec3(1.64,1.39,1.06),opening),outside);
              ${form&&form!=='litter'?`
              vec3 toSun=normalize(vec3(-47.,42.,-24.));
              float back=pow(max(0.,dot(normalize(seasonPosition-cameraPosition),toSun)),4.);
              float thin=(.075+.72*back)*(.28+.72*opening)*(1.-coverage.a);
              totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.32,1.17,.49)*thin*outside;
              `:''}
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
  return {attach,update,flush,thaw,probe,dispose:()=>{sourceView.dispose();texture.dispose();canopy.dispose();active.clear();}};
}
