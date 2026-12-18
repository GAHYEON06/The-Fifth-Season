import * as T from 'three';

// A ribbon faces the eye about the beam axis. Its edges and endpoints
// fade separately so intersecting the beam never reveals a hard plane.
export function shafts(parent,paths,inside=false){
 const points=[],ends=[],uv=[],sizes=[];
 for(const [x,y,z,a,b,c,w,energy] of paths){
  for(const [u,v] of [[-1,0],[1,0],[1,1],[1,1],[-1,1],[-1,0]]){
   points.push(x,y,z);ends.push(a,b,c);uv.push(u,v);sizes.push(w,energy);
  }
 }
 const geo=new T.BufferGeometry();
 for(const [key,data,n] of [['position',points,3],['endPoint',ends,3],['uv',uv,2],['sizeEnergy',sizes,2]])
  geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
  uniforms:{tint:{value:new T.Color(inside?0xffe1ac:0xffe9b9)}},
  vertexShader:`
   attribute vec3 endPoint; attribute vec2 sizeEnergy;
   varying vec2 beam; varying float power;
   void main(){
    vec3 a=(modelViewMatrix*vec4(position,1.)).xyz;
    vec3 b=(modelViewMatrix*vec4(endPoint,1.)).xyz;
    vec3 axis=normalize(b-a),side=cross(axis,a);
    vec3 p=mix(a,b,uv.y);
    float d=length(side);
    power=sizeEnergy.y*smoothstep(.16,1.1,d)*smoothstep(.3,1.6,length(p))*(1.-smoothstep(10.,26.,length(b)));
    p+=side/max(.001,d)*sizeEnergy.x*uv.x*(.42+.58*uv.y);
    beam=uv;gl_Position=projectionMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform vec3 tint;varying vec2 beam;varying float power;
   void main(){
    float u=beam.x,v=beam.y;
    float feather=pow(max(0.,1.-u*u),3.)*smoothstep(0.,.14,v)*(1.-smoothstep(.38,1.,v));
    float streak=.8+.12*sin(u*16.)+.08*sin(u*33.);
    gl_FragColor=vec4(tint,feather*streak*power);
    #include <colorspace_fragment>
   }`
 });
 const beams=new T.Mesh(geo,mat);beams.frustumCulled=false;
 beams.name='Filtered daylight';parent.add(beams);return beams;
}

// A single linear-space, mipmapped tile for the full sanctuary. Its channels
// hold bedding, broken seams, porous stone and iron inclusions respectively.
let quarry;
function limestone(){
 if(quarry)return quarry;
 const size=256,bytes=new Uint8Array(size*size*4);
 let seed=18213;
 const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const table=Float32Array.from({length:256*256},rng);
 function noise(u,v,f){
  const x=Math.floor(u*f),y=Math.floor(v*f),mask=f-1;
  let a=u*f-x,b=v*f-y;a*=a*(3-2*a);b*=b*(3-2*b);
  const x0=x&mask,x1=(x+1)&mask,y0=(y&mask)*256,y1=((y+1)&mask)*256;
  return ((1-a)*table[x0+y0]+a*table[x1+y0])*(1-b)+((1-a)*table[x0+y1]+a*table[x1+y1])*b;
 }
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const k=(j*size+i)*4,u=i/size,v=j/size;
  const mass=noise(u,v,4),chip=noise(u,v,32),grit=noise(u,v,128);
  const grain=.45*grit+.29*chip+.26*rng();
  const warp=.051*noise(v,u,8)+.012*chip+.0034*grit;
  const split=Math.abs(noise(u+warp,v+warp*.55,4)-.46);
  bytes[k]=255*(.5*mass+.27*noise(v,u,16)+.23*chip);
  bytes[k+1]=255*Math.max(0,1-32*split)*Math.min(1,chip*1.7);
  bytes[k+2]=255*grain;
  bytes[k+3]=255*noise(v,u,64);
 }
 quarry=new T.DataTexture(bytes,size,size,T.RGBAFormat);
 quarry.name='Limestone bedding and pores';
 quarry.wrapS=quarry.wrapT=T.RepeatWrapping;
 quarry.generateMipmaps=true;quarry.minFilter=T.LinearMipmapLinearFilter;
 quarry.magFilter=T.LinearFilter;quarry.needsUpdate=true;
 return quarry;
}
export function fissures(material){
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-limestone-4';
 material.onBeforeCompile=function(shader,renderer){
  compile.call(this,shader,renderer);
  if(!shader.uniforms.canopyLight)return;
  shader.uniforms.quarryTile={value:limestone()};
  shader.fragmentShader='uniform sampler2D quarryTile;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {
    vec3 rock=seasonPosition;
    vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
    float closeStone=1.-smoothstep(.010,.039,max(length(a),length(b)));
    // Two oblique projections avoid a seam when an arch curves around a corner.
    vec2 p=vec2(rock.x-.82*rock.z,rock.y+.25*rock.z);
    vec2 q=vec2(rock.z+.59*rock.x,rock.y-.66*rock.x);
    vec4 mass=texture2D(quarryTile,p*.39);
    vec4 chip=texture2D(quarryTile,q*1.03);
    vec4 grit=texture2D(quarryTile,p*1.67);
    float leak=texture2D(quarryTile,vec2(q.x*1.48,rock.y*.089)).r;
    float floorY=rock.y+(rock.y<-.18?3.10:0.);
    float damp=(1.-smoothstep(-.15,1.35,floorY+.43*(chip.r-.5)))*.61+.38*smoothstep(.46,.85,leak);
    float moss=smoothstep(.61,.78,mass.r*.57+chip.r*.30+.17*grit.a+.19*damp)*damp;
    float pit=smoothstep(.63,.84,grit.b*.55+chip.a*.45);
    float cut=mass.g*smoothstep(.26,.67,chip.r);
    float relief=.012*cut+.0034*(pit+chip.b)+.0011*grit.b;
    vec3 r=cross(b,normal),s=cross(normal,a);
    float det=dot(a,r);
    normal=normalize(normal+closeStone*(r*dFdx(relief)+s*dFdy(relief))*sign(det)/max(.0000001,abs(det)));
    diffuseColor.rgb*=mix(vec3(1.08,1.035,.98),vec3(.54,.66,.59),damp);
    diffuseColor.rgb*=1.+closeStone*(.32*(mass.r-.5)+.33*(chip.b-.5)+.51*(grit.b-.5)-.57*cut-.41*pit);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.063,.094,.034)*(.58+.73*grit.a),.87*moss);
    roughnessFactor=clamp(roughnessFactor-.27*damp+.12*pit,.45,1.);
   }`);
 };
}
