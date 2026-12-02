// Mix moss into the photographed soil so its normal and roughness detail remain visible.
export function blendForestSoil(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `#include <map_fragment>
    vec2 bed = vMapUv;
    float broad = sin(bed.x * 1.31 + sin(bed.y * 2.7)) *
                  cos(bed.y * 1.83 + sin(bed.x * 2.3));
    float flecks = sin(bed.x * 19.0 + bed.y * 13.0) * sin(bed.y * 23.0);
    float moss = smoothstep(0.22, 0.78, broad + flecks * 0.09);
    vec3 soil = diffuseColor.rgb;
    soil = mix(vec3(dot(soil, vec3(.299,.587,.114))), soil, .74);
    diffuseColor.rgb = soil * mix(vec3(1.06,1.0,.92), vec3(.82,1.08,.76), moss);`
  );
}
