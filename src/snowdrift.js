import * as THREE from 'three';
import {snowMaps} from '../assets/snow-material.js';

export function loadSnowMaps() {
  const loader=new THREE.TextureLoader();
  const textures=[snowMaps.Color,snowMaps.NormalGL,snowMaps.Roughness].map(url=>{
    const texture=loader.load(url);
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(1.55,.95);
    texture.anisotropy=4;
    return texture;
  });
  textures[0].colorSpace=THREE.SRGBColorSpace;
  return textures;
}

// A continuous drift banked against one jamb. The thin windward toe and the
// sheltered crest share one surface, so there are no seams between mounds.
export function createSnowdrift(node, maps = []) {
  const half = node.halfWidth;
  const lean = (node.chapter + node.index) % 2 ? -1 : 1;
  const phase = node.chapter * 1.73 + node.index * .81;
  const rings = 23, sectors = 72;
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
    // One bank against the stone and a shallower tongue on the opposite side.
    // A diagonal cut left by runoff divides the two where the paving is warm.
    const crestLine=.16+.21*Math.sin(2.1*shoulder+phase)-.19*shoulder;
    const slope=(v-crestLine)/(v>crestLine?.48:.94);
    const profile=Math.exp(-slope*slope);
    const apron=Math.pow(Math.max(0,1-r*r),.94);
    const mainRidge=.91*Math.exp(-4.6*(shoulder-.58)**2)*profile;
    const leeShelf=.39*Math.exp(-5.4*(shoulder+.62)**2-2.1*(v+.24)**2);
    const runnel=shoulder+.12-.28*v+.05*Math.sin(6*v+phase);
    const cut=Math.exp(-runnel*runnel/.027);
    const height=apron*(.095+mainRidge+leeShelf)*(1-.79*cut);
    vertices.push(x,.018+height,z);
    footprint.push(u,v);

    // The middle melts down below the paving first. The sheltered slabs keep
    // a cap of snow at their feet; the surface does not slide across the sill.
    const shadePocket=Math.exp(-22*(shoulder-.83)**2-5*(v-.12)**2);
    slush.push(x,.015+.16*shadePocket-.075*(1-shadePocket)-.03*r,z);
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
  const material = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.94, map:maps[0]||null, normalMap:maps[1]||null, roughnessMap:maps[2]||null, normalScale:new THREE.Vector2(.86,.86)});
  const melt={value:0};
  material.onBeforeCompile = shader => {
    shader.uniforms.sillMelt=melt;
    shader.vertexShader = 'varying vec2 driftUV;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n driftUV=uv;');
    shader.fragmentShader = `varying vec2 driftUV; uniform float sillMelt;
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
      float sheltered=exp(-16.*(driftUV.x*${lean.toFixed(1)}-.80)*(driftUV.x*${lean.toFixed(1)}-.80)-4.*(driftUV.y-.12)*(driftUV.y-.12));
      float edgeLoss=sillMelt*(.23+.17*crust)*(1.-sheltered);
      if(edge+edgeLoss>.87+.115*crust+.034*grit)discard;
      float toe=smoothstep(.58,1.,edge);
      float flutes=.5+.5*cos(27.*driftUV.y+4.*driftUV.x+3.*crust);
      diffuseColor.rgb*=.86+.07*crust+.075*flutes;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.56,.66,.70),
                           toe*(.46+.42*grit)+.09*flutes);
      diffuseColor.rgb*=1.-toe*.28*smoothstep(.67,.8,grit);
    `);
  };
  material.customProgramCacheKey=()=>'sill-snow-scan-'+lean;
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
    melt.value=thaw;
    material.roughness = .94 - thaw * .31;
    return thaw;
  }
  return {mesh, update};
}
