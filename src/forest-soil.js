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
    // The ground scan covers a few metres per repeat. Sample a rotated, finer
    // layer of that same scan for hummocks and grit within arm's reach.
    vec2 closeUV=mat2(.84,.54,-.54,.84)*vSoilXZ*.91+vec2(.37,.13);
    vec3 grains=texture2D(map,closeUV).rgb;
    float scaleOnScreen=max(length(dFdx(vSoilXZ)),length(dFdy(vSoilXZ)));
    float nearDetail=1.-smoothstep(.018,.08,scaleOnScreen);
    float grainValue=dot(grains,vec3(.2126,.7152,.0722));
    float grainRelief=clamp((sqrt(grainValue)-.38)*1.7,-.40,.46);
    vec3 soil = diffuseColor.rgb*(1.+nearDetail*grainRelief);
    float lightness=dot(soil,vec3(.299,.587,.114));
    vec3 loam=lightness*mix(vec3(1.09,.84,.60),vec3(.69,.61,.52),shore);
    // A damp tide line follows the river. Dry upper banks have pale pockets
    // of gravel; fine roots and moss break up the boundary of the silt.
    float bankDistance=abs(vSoilXZ.x-riverX);
    float wetBank=1.-smoothstep(4.1,5.65+cover*.85,bankDistance);
    float aggregate=soilNoise(vSoilXZ*9.7);
    float siltPockets=shore*smoothstep(.44,.77,cover)*(1.-wetBank);
    // Dry litter shows through at the margins of the moss. Its colour comes
    // from the scan rather than a single green or brown across a whole patch.
    float exposedLitter=smoothstep(-.12,.23,grainRelief)*(.18+.42*(1.-moss))*nearDetail;
    // Damp humus gathers in depressions, leaving the tops of moss cushions
    // and the dry tips of the litter brighter. Break the edge of each patch
    // with fine mineral grain, which fades out with distance.
    float cushion=smoothstep(.38,.69,cover+.24*grainRelief*nearDetail+.14*(aggregate-.5));
    float humus=(1.-shore)*(1.-smoothstep(.21,.57,cover+.10*grainRelief));
    loam*=mix(vec3(1.),vec3(.58,.54,.51),humus);
    vec3 shoots=mix(vec3(.64,.83,.55),vec3(.94,1.12,.69),cushion);
    vec3 bank=mix(loam,soil*shoots,moss);
    bank*=1.+nearDetail*(aggregate-.5)*.30*(1.-shore);
    bank=mix(bank,bank*vec3(1.21,.98,.77),exposedLitter);
    bank=mix(bank,vec3(.74,.70,.57)*lightness,siltPockets*.57);
    bank+=vec3(.10,.092,.071)*lightness*siltPockets*smoothstep(.70,.88,aggregate);
    diffuseColor.rgb=mix(bank,bank*vec3(.61,.70,.72),wetBank*.75);`
  );
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>
    #ifdef USE_NORMALMAP_TANGENTSPACE
      vec2 fineSlope=texture2D(normalMap,closeUV).xy*2.-1.;
      fineSlope=mat2(.84,-.54,.54,.84)*fineSlope;
      normal=normalize(normal+.23*nearDetail*(tbn[0]*fineSlope.x+tbn[1]*fineSlope.y));
    #endif`);
}
