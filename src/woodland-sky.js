import * as THREE from 'three';

// Direction-space painting: the ridges keep their bearing as the traveler walks.
export function createWoodlandSky() {
  const material = new THREE.ShaderMaterial({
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
      float ridge(vec2 p, float shift) {
        return .075 + .050*sin(4.*p.x+shift) + .035*cos(7.*p.y-shift)
          + .018*sin(18.*p.x+9.*p.y+shift) + .007*cos(39.*p.y+shift);
      }
      void main() {
        vec3 d=normalize(bearing);
        vec2 az=normalize(d.xz+vec2(.00001));
        float elevation=d.y;
        vec3 sky=mix(vec3(.76,.84,.73),vec3(.22,.56,.75),smoothstep(.02,.67,elevation));
        float cloud=.34+.045*sin(5.*az.x)+.035*cos(9.*az.y)+.015*sin(25.*az.x);
        sky=mix(sky,vec3(.92,.92,.78),.48*(1.-smoothstep(.013,.063,abs(elevation-cloud))));
        float farRidge=ridge(az,2.7)+.085;
        float nearRidge=ridge(az,.3);
        sky=mix(sky,vec3(.48,.65,.69),1.-smoothstep(farRidge-.003,farRidge+.003,elevation));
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
