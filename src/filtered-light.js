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

// Use the same fissures for albedo, rough edges and the shading normal.
export function fissures(material){
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-weathering';
 material.onBeforeCompile=function(shader,renderer){
  compile.call(this,shader,renderer);
  if(!shader.uniforms.canopyLight)return;
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {
    vec3 rock=seasonPosition;
    vec2 p=vec2(rock.x+.67*rock.z,rock.y+.29*rock.z);
    float seam=texture2D(canopyLight,p*.083).r;
    float pits=texture2D(canopyLight,p*.56).r;
    float fracture=abs(sin(dot(p,vec2(3.8,2.1))+1.46*seam+.21*pits));
    float edge=max(.009,fwidth(fracture));
    float cut=(1.-smoothstep(.009,.024+edge,fracture))*smoothstep(.32,.76,seam);
    float relief=.017*cut+.003*pits;
    vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
    vec3 r=cross(b,normal),s=cross(normal,a);
    float det=dot(a,r);
    float closeStone=1.-smoothstep(.008,.034,max(length(a),length(b)));
    normal=normalize(normal+closeStone*(r*dFdx(relief)+s*dFdy(relief))*sign(det)/max(.0000001,abs(det)));
    diffuseColor.rgb*=1.-closeStone*(.66*cut+.21*(pits-.5));
   }`);
 };
}
