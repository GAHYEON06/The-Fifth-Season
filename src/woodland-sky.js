import * as THREE from 'three';

// Two tileable height profiles describe distant woodland at different scales.
function forestProfiles(){
  const width=2048, heights=new Uint8Array(width*4);
  let seed=6723;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let layer=0;layer<2;layer++){
    let center=0;
    while(center<width){
      const conifer=random()<.52, half=conifer?2+random()*4:5+random()*10;
      const high=conifer?.24+random()*.69:.18+random()*.46;
      for(let x=Math.floor(center-half);x<=center+half;x++){
        const u=Math.abs(x-center)/half;
        if(u>1)continue;
        const crown=conifer?(1-u)*(.84+.16*Math.cos(u*20)):Math.sqrt(1-u*u);
        const index=((x+width)%width)*4+layer;
        heights[index]=Math.max(heights[index],Math.round(255*high*crown*(.91+random()*.09)));
      }
      center+=half*(.65+random()*.6);
    }
  }
  const texture=new THREE.DataTexture(heights,width,1,THREE.RGBAFormat);
  texture.wrapS=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;
  return texture;
}
// Direction-space painting: the ridges keep their bearing as the traveler walks.
export function createWoodlandSky() {
  const material = new THREE.ShaderMaterial({
    uniforms:{forestEdge:{value:forestProfiles()}},
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `
      varying vec3 bearing;
      void main() {
        bearing = position;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = clip.xyww;
      }`,
    fragmentShader: `
      varying vec3 bearing;
      uniform sampler2D forestEdge;
      float skyNoise(vec2 p) {
        vec2 cell=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 corners=dot(cell,vec2(127.1,311.7))+vec4(0.,127.1,311.7,438.8);
        vec4 values=fract(sin(corners)*4375.5);
        return mix(mix(values.x,values.y,f.x),mix(values.z,values.w,f.x),f.y);
      }
      float ridge(vec2 p, float shift) {
        return .075 + .050*sin(4.*p.x+shift) + .035*cos(7.*p.y-shift)
          + .018*sin(18.*p.x+9.*p.y+shift) + .007*cos(39.*p.y+shift);
      }
      void main() {
        vec3 d=normalize(bearing);
        vec2 az=normalize(d.xz+vec2(.00001));
        float elevation=d.y;
        vec3 sky=mix(vec3(.76,.84,.73),vec3(.22,.56,.75),smoothstep(.02,.67,elevation));
        vec2 cloudPlane=d.xz/(.28+max(elevation,0.))*vec2(3.4,5.2);
        float vapour=.61*skyNoise(cloudPlane)+.27*skyNoise(cloudPlane*2.3)+.12*skyNoise(cloudPlane*5.2);
        float sunward=max(0.,dot(d,normalize(vec3(-47.,42.,-24.))));
        sky=mix(sky,vec3(.91,.90,.80),smoothstep(.46,.76,vapour)*.64);
        sky+=vec3(.31,.21,.09)*pow(sunward,12.);
        float farRidge=ridge(az,2.7)+.085;
        float nearRidge=ridge(az,.3);
        vec2 treeHeight=texture2D(forestEdge,vec2(atan(az.y,az.x)*.15915494+.5,.5)).rg;
        farRidge += treeHeight.r*.043;
        nearRidge += treeHeight.g*.072;
        sky=mix(sky,vec3(.48,.65,.69),1.-smoothstep(farRidge-.003,farRidge+.003,elevation));
        // A low ribbon fills the notch between ridges, leaving their crests distinct.
        float saddle=clamp((farRidge-nearRidge)*5.,0.,1.);
        float fogCenter=nearRidge+.021+.012*sin(12.*az.y+7.*az.x);
        float valleyMist=(1.-smoothstep(.007,.040,abs(elevation-fogCenter)))*saddle;
        sky=mix(sky,vec3(.74,.81,.72),valleyMist*.58);
        sky=mix(sky,vec3(.33,.52,.53),1.-smoothstep(nearRidge-.004,nearRidge+.004,elevation));
        sky=mix(vec3(.45,.63,.60),sky,smoothstep(-.14,.045,elevation));
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1,40,24),material);
  dome.name='Painted woodland skyline';
  dome.frustumCulled=false;
  dome.renderOrder=-100;
  return dome;
}
