import * as THREE from 'three';

// The hollow occupies a small fraction of the frame. Shade its carved face and
// water locally so the forest does not need a second reflection render.
const grain = `
float mineralHash(vec2 p){return fract(sin(dot(p,vec2(41.17,119.83)))*15367.137);}
float mineralNoise(vec2 p){
 vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mineralHash(cell),mineralHash(cell+vec2(1,0)),f.x),
            mix(mineralHash(cell+vec2(0,1)),mineralHash(cell+vec2(1)),f.x),f.y);
}`;

export function weatherBasin(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vCarving;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCarving=position;');
  shader.fragmentShader='varying vec3 vCarving;\n'+grain+'\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=vec2(vCarving.x+vCarving.z*.53,vCarving.y+vCarving.z*.62);
   float strata=mineralNoise(p*9.+mineralNoise(p*3.));
   float grit=mineralNoise(p*78.);
   float lichen=smoothstep(.48,.74,strata*.58+grit*.22+vCarving.y*.58);
   float vein=1.-smoothstep(.016,.061,abs(strata+.18*p.y-.52));
   diffuseColor.rgb=mix(diffuseColor.rgb*.78+vec3(.072,.065,.047),vec3(.27,.30,.18),lichen*.70);
   diffuseColor.rgb*=.79+.32*grit+.12*vein;
  `);
 };
 material.customProgramCacheKey=()=>'weathered-drinking-stone-v1';
}

export function hollowWater(){
 return new THREE.ShaderMaterial({
  uniforms:{elapsed:{value:0}},transparent:true,depthWrite:false,
  vertexShader:`varying vec2 pool;varying vec3 surfaceWorld;
    void main(){pool=position.xy;vec4 w=modelMatrix*vec4(position,1.);surfaceWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 pool;varying vec3 surfaceWorld;uniform float elapsed;
  ${grain}
  void main(){
   vec2 p=pool;float r=length(p);
   float wave=sin(36.*length(p-vec2(.07,-.03))-elapsed*6.)*exp(-2.8*r);
   vec3 n=normalize(vec3(.022*wave+.013*sin(9.*p.y+elapsed),1.,.018*cos(17.*p.x-elapsed*.72)));
   vec3 view=normalize(cameraPosition-surfaceWorld),ray=reflect(-view,n);
   vec2 sky=ray.xz/max(.19,ray.y+.25);
   float canopy=mineralNoise(sky*3.1)*.62+mineralNoise(sky*13.3)*.28+mineralNoise(sky*35.)*.1;
   vec3 reflection=mix(vec3(.035,.088,.065),vec3(.52,.66,.66),smoothstep(.44,.64,canopy));
   float glancing=pow(1.-clamp(dot(n,view),0.,1.),2.);
   vec3 bed=mix(vec3(.025,.075,.064),vec3(.16,.17,.097),smoothstep(.48,1.,r));
   bed*=.66+.50*mineralNoise(p*26.);
   vec3 color=mix(bed,reflection,.30+.54*glancing);
   color+=vec3(.15,.19,.15)*smoothstep(.62,1.,wave)*.52;
   gl_FragColor=vec4(color,.84+.12*glancing);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 });
}

