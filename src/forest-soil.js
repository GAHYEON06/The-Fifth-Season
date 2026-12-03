// Mix moss into the photographed soil so its normal and roughness detail remain visible.
export function blendForestSoil(shader) {
  shader.vertexShader = 'varying vec2 vSoilXZ;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\n vSoilXZ = (modelMatrix * vec4(position,1.)).xz;'
  );
  shader.fragmentShader = `
    varying vec2 vSoilXZ;
    float soilHash(vec2 cell) {
      vec3 p=fract(vec3(cell.xyx)*.1031);
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float soilNoise(vec2 p) {
      vec2 cell=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(soilHash(cell),soilHash(cell+vec2(1.,0.)),f.x),
                 mix(soilHash(cell+vec2(0.,1.)),soilHash(cell+vec2(1.)),f.x),f.y);
    }
  ` + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `#include <map_fragment>
    float cover=.68*soilNoise(vSoilXZ*.29)+.22*soilNoise(vSoilXZ*1.18)+.10*soilNoise(vSoilXZ*4.7);
    float riverX=13.+11.*sin(vSoilXZ.y/51.)+2.6*sin(vSoilXZ.y/17.5);
    float shore=1.-smoothstep(5.9,7.65+cover,abs(vSoilXZ.x-riverX));
    float moss=smoothstep(.31,.65,cover)*(1.-shore);
    vec3 soil = diffuseColor.rgb;
    float lightness=dot(soil,vec3(.299,.587,.114));
    vec3 loam=lightness*mix(vec3(1.09,.84,.60),vec3(.69,.61,.52),shore);
    diffuseColor.rgb=mix(loam,soil*vec3(.92,1.02,.82),moss);`
  );
}
