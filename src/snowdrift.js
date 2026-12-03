import * as THREE from 'three';

// A continuous drift banked against one jamb. The thin windward toe and the
// sheltered crest share one surface, so there are no seams between mounds.
export function createSnowdrift(node) {
  const half = node.halfWidth;
  const lean = (node.chapter + node.index) % 2 ? -1 : 1;
  const phase = node.chapter * 1.73 + node.index * .81;
  const rings = 15, sectors = 56;
  const vertices = [], slush = [], colors = [], footprint = [], indices = [];
  const shade = new THREE.Color(0x92a5ac);
  const powder = new THREE.Color(0xe5e7df);
  const tint = new THREE.Color();

  function sample(r, angle) {
    const u = r * Math.cos(angle), v = r * Math.sin(angle);
    const edge = 1 + .065 * Math.sin(3 * angle + phase) + .038 * Math.cos(5 * angle - phase);
    const x = u * half * 1.04 * edge;
    const z = v * (.89 + .16 * Math.cos(angle + phase)) * edge + .12 * u * lean;
    const shoulder = u * lean;
    const crestLine = .1 + .24 * Math.sin(2.4 * shoulder + phase) - .18 * shoulder;
    const slope = (v - crestLine) / (v > crestLine ? .51 : .88);
    const profile = Math.exp(-slope * slope);
    const apron = Math.pow(Math.max(0, 1 - r * r), 1.24);
    const drift = (.31 + .74 * Math.exp(-3.5 * (shoulder - .49) ** 2)) * profile;
    const ripple = .024 * Math.sin(18 * v + 4.3 * u + phase) * profile;
    const height = apron * (.14 + drift + ripple);
    vertices.push(x, .025 + height, z);
    footprint.push(u, v);

    // As the sun reaches the sill, the toe draws back to the sheltered jamb.
    // The last patch lies against the edge of the walkable opening.
    slush.push(lean * half * .91 + x * .105, .026 + height * .095, z * .35 + .12);
    const sheen = THREE.MathUtils.clamp(.27 + height * .57 + profile * .18
      + .035 * Math.sin(8 * u + 21 * v + phase), 0, 1);
    tint.copy(shade).lerp(powder, sheen);
    colors.push(tint.r, tint.g, tint.b);
  }

  sample(0, 0);
  for (let ring = 1; ring <= rings; ring++) {
    for (let sector = 0; sector < sectors; sector++) {
      sample(ring / rings, sector * Math.PI * 2 / sectors);
      const cur = 1 + (ring - 1) * sectors + sector;
      const next = 1 + (ring - 1) * sectors + (sector + 1) % sectors;
      if (ring === 1) indices.push(0, next, cur);
      else indices.push(cur - sectors, next, cur, cur - sectors, next - sectors, next);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(footprint, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const remnant = new THREE.BufferGeometry();
  remnant.setIndex(geometry.index);
  remnant.setAttribute('position', new THREE.Float32BufferAttribute(slush, 3));
  remnant.computeVertexNormals();
  geometry.morphAttributes.position = [remnant.attributes.position];
  geometry.morphAttributes.normal = [remnant.attributes.normal];
  const material = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.94});
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 driftUV;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n driftUV=uv;');
    shader.fragmentShader = `varying vec2 driftUV;
      float snowHash(vec2 p){return fract(sin(dot(p,vec2(47.7,83.1)))*4375.3);}
      float snowNoise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(snowHash(i),snowHash(i+vec2(1.,0.)),f.x),
                   mix(snowHash(i+vec2(0.,1.)),snowHash(i+1.),f.x),f.y);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float edge=length(driftUV);
      float crust=snowNoise(driftUV*vec2(9.,24.));
      float grit=snowNoise(driftUV*47.);
      // Frayed ice edges expose the moss, with wind-scoured bands along the face.
      if(edge>.87+.115*crust+.034*grit)discard;
      float toe=smoothstep(.58,1.,edge);
      float flutes=.5+.5*cos(27.*driftUV.y+4.*driftUV.x+3.*crust);
      diffuseColor.rgb*=.86+.07*crust+.075*flutes;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.56,.66,.70),
                           toe*(.46+.42*grit)+.09*flutes);
      diffuseColor.rgb*=1.-toe*.28*smoothstep(.67,.8,grit);
    `);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Wind-packed snow at the sill';
  mesh.receiveShadow = true;
  mesh.castShadow = true;

  let thaw;
  function update(season, open, dt) {
    const warm = season === 0 || season === 1;
    const target = open ? 1 : warm ? .42 : 0;
    thaw = thaw === undefined ? target : THREE.MathUtils.damp(thaw, target, 2.6, dt);
    mesh.morphTargetInfluences[0] = thaw;
    material.roughness = .94 - thaw * .31;
  }
  return {mesh, update};
}
