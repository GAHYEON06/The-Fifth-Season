import * as THREE from 'three';
import {detailCells} from './detail-cells.js';
import {ICE_RADIUS, FREEZE_SECONDS, RIVER_HALF_WIDTH, riverX, iceDistance} from './core.js';

const startZ = -65, length = 216, width = RIVER_HALF_WIDTH * 2;
const across = 128, down = 2304;

// Bound each stroke by a disc, then sample its true shoreline in world space.
export function createStreamSeasons() {
  const pixels = new Uint8Array(across * down * 4);
  const targets = new Uint8Array(across * down);
  const delay = new Float32Array(across * down);
  // Compact the active cells in place. A cast used to allocate a Map
  // entry plus a {mark,wait} object for every one of thousands of cells.
  const moving = new Uint32Array(across * down);
  const owner = new Uint16Array(across * down);
  // The save holds up to 2000 strokes. 0 is idle, 1..2000 refer to the
  // controlling winter stroke. Other transitions run on elapsed time.
  const fade = 65535;
  let active = 0;
  const texture = new THREE.DataTexture(pixels, across, down);
  const source = new THREE.DataTexture(pixels, across, down);
  const rows = new THREE.Box2();
  function flush(renderer) {
    if (rows.isEmpty()) return;
    renderer.copyTextureToTexture(source,texture,rows,rows.min);
    rows.makeEmpty();
  }
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  let lastMarks, count = 0, tail;

  function paint(mark, stroke) {
    const radius = mark.radius ?? ICE_RADIUS;
    const freezing=mark.season===3&&Number.isFinite(mark.age)&&mark.age<FREEZE_SECONDS;
    const first = Math.max(0, Math.floor((mark.z - radius - startZ) * down / length));
    const last = Math.min(down - 1, Math.floor((mark.z + radius - startZ) * down / length));
    for (let row = first; row <= last; row++) {
      const z = startZ + (row + .5) * length / down;
      const reach = Math.sqrt(Math.max(0, radius * radius - (z - mark.z) ** 2));
      const leftBank = riverX(z) - RIVER_HALF_WIDTH;
      const left = Math.max(0, Math.ceil((mark.x - reach - leftBank) * across / width - .5));
      const right = Math.min(across - 1, Math.floor((mark.x + reach - leftBank) * across / width - .5));
      for (let col = left; col <= right; col++) {
        const index = row * across + col;
        // Never restart growth or disturb an already-frozen overlap.
        if (targets[index] === mark.season && owner[index]!==fade) continue;
        const dx=leftBank+(col+.5)*width/across-mark.x, dz=z-mark.z;
        const d=iceDistance(mark.x+dx,z,mark);
        if(d>1)continue;
        const jitter=.067*Math.sin(dx*9+dz*4)+.054*Math.sin(dx*17-dz*14);
        const wait=THREE.MathUtils.clamp(.44*d+.08*Math.abs(dz)/radius+jitter,0,.62);
        if (targets[index] === mark.season) {
          delay[index]=Math.min(delay[index],wait);
          continue;
        }
        if(!owner[index])moving[active++]=index;
        owner[index]=freezing?stroke:fade;
        delay[index]=mark.season===3||targets[index]===3?wait:0;
        targets[index] = mark.season;
      }
    }
  }

  function update(dt, marks) {
    const reset = marks !== lastMarks || count > marks.length || (count && marks[count - 1] !== tail);
    if (reset && (count || active)) {
      active=0;
      for (let index = 0; index < targets.length; index++) {
        if (targets[index]||owner[index]){
          moving[active++]=index;
          owner[index]=fade;
        }
      }
      targets.fill(0);
      delay.fill(0);
      count = 0;
    }
    for (let i = count; i < marks.length; i++) paint(marks[i],i+1);
    lastMarks = marks;
    count = marks.length;
    tail = marks[count - 1];
    if (!active) return;
    let first=down, last=-1, keep=0;
    for (let i=0;i<active;i++) {
      const index=moving[i];
      const row = Math.floor(index/across);
      if(row<first)first=row;
      if(row>last)last=row;
      const stroke=owner[index];
      if(stroke!==fade){
        const mark=marks[stroke-1],wait=delay[index];
        const t=mark.age/FREEZE_SECONDS;
        // Scattered crystals join first. The clear film turns opaque only
        // when the entire patch can support the player.
        const film=THREE.MathUtils.smoothstep(mark.age,wait,wait+.5);
        const hard=THREE.MathUtils.smoothstep(t,.67,1);
        const offset=index*4;
        pixels[offset]=pixels[offset+1]=0;
        pixels[offset+2]=t>=1?255:Math.min(254,Math.round(255*(.61*film+.39*hard)));
        if(t>=1)owner[index]=0;
        else moving[keep++]=index;
        continue;
      }
      const elapsed=reset?1:Math.max(0,dt-delay[index]);
      delay[index]=reset?0:Math.max(0,delay[index]-dt);
      if(!elapsed){moving[keep++]=index;continue;}
      const step=Math.max(1,Math.round(255*elapsed/.46));
      let settled = true;
      for (let channel = 0; channel < 3; channel++) {
        const offset = index * 4 + channel;
        const goal = targets[index] === channel + 1 ? 255 : 0;
        pixels[offset] += THREE.MathUtils.clamp(goal - pixels[offset], -step, step);
        settled &&= pixels[offset] === goal;
      }
      if (settled) owner[index]=0;
      else moving[keep++]=index;
    }
    active=keep;
    // One upload for the affected stretch, including all simulation steps
    // since the last rendered frame. The other river tiles stay resident.
    rows.min.set(0,Math.min(rows.min.y,first));
    rows.max.set(across,Math.max(rows.max.y,last+1));
  }
  return {texture, update, flush,dispose(){source.dispose();texture.dispose();}};
}

// Three independent, tileable engravings in one linear map: gravel, fracture
// strands and pockets of trapped air. Draw once per world, then mip-filter.
function streamDetail() {
  const size = 256, data = new Uint8Array(size * size * 4);
  let seed = 49583;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function dab(x, y, rx, ry, amount, channel, rim = false) {
    for (let j = Math.ceil(y - ry); j <= y + ry; j++) {
      for (let i = Math.ceil(x - rx); i <= x + rx; i++) {
        const d = ((i - x) / rx) ** 2 + ((j - y) / ry) ** 2;
        if (d > 1) continue;
        const offset = (((j & 255) * size + (i & 255)) * 4) + channel;
        const value = rim ? .28 + .72 * d : Math.sqrt(1 - d);
        data[offset] = Math.max(data[offset], Math.round(amount * value));
      }
    }
  }
  function fracture(x, y, angle, steps, thickness, split) {
    for (let i = 0; i < steps; i++) {
      angle += (random() - .5) * .20;
      if (i % 9 === 3) angle += (random() - .5) * .82;
      x += Math.cos(angle) * .9;
      y += Math.sin(angle) * .9;
      const r = thickness * (1 - .48 * i / steps);
      dab(x, y, r, r, 190 - 85 * i / steps, 1);
      if (split && i === Math.floor(steps * .53)) {
        fracture(x, y, angle + (random() < .5 ? -.68 : .83), Math.ceil(steps * .40), .91, false);
      }
    }
  }
  for (let i = 0; i < 1600; i++) {
    const radius = .65 + 4.9 * random() ** 2;
    dab(random() * size, random() * size, radius, radius * (.42 + random() * .61), 60 + random() * 175, 0);
  }
  for (let i = 0; i < 11; i++) {
    fracture(random() * size, random() * size, random() * Math.PI * 2, 19 + random() * 57, 1.25, true);
  }
  for (let i = 0; i < 53; i++) {
    const x = random() * size, y = random() * size;
    for (let j = 0; j < 4; j++) {
      const r = .75 + random() ** 2 * 2.9;
      dab(x + (random() - .5) * 12, y + (random() - .5) * 19, r, r * (.68 + random() * .32), 65 + random() * 175, 2, true);
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const surface = `
  vec2 p = vStreamPosition.xz;
  float middle = 13.0 + 11.0*sin(p.y/51.0) + 2.6*sin(p.y/17.5);
  float crossStream = p.x-middle;
  vec3 seasons = texture2D(streamSeasons, vec2(crossStream / 12.0 + .5, (p.y + 65.0) / 216.0)).rgb;
  float summer = seasons.r, autumn = seasons.g, frozen = seasons.b;
  float edge = 6.0 - abs(crossStream);
  float bed = smoothstep(.10, 3.9, edge + .25*sin(p.y*1.3) + .14*sin(p.y*2.5+p.x));
  float crystal=texture2D(streamDetail,p*.43).r;
  vec2 seams=p*.193+vec2(.031*sin(p.y*4.),.023*sin(p.x*3.));
  vec3 rime=texture2D(streamDetail,seams).rgb;
  float frostSeed=.38*rime.r+.46*crystal+.25*rime.g;
  frozen=smoothstep(.01,1.,frozen+(frostSeed-.30)*frozen*(1.-frozen)*1.42);
  // Leave moving channels between forming crystals until the last glaze.
  float glaze=smoothstep(.78,1.,seasons.b);
  float exposure = (1.0 - smoothstep(.04,.95,frozen))*.78+.22*(1.-glaze);
  // In the last few centimetres the soil scan is visible through the film
  // of water. A moving meniscus laps against grit, stopping under ice.
  float scallop=.09*sin(p.y*3.7+p.x)+.047*sin(p.y*10.2-p.x*2.1);
  float lap=.038*sin(p.y*6.1-streamTime*1.6)*exposure;
  float shoreDepth=edge+scallop+lap;
  float waterCover=smoothstep(-.08,.64,shoreDepth);
  diffuseColor.a=mix(.04,.998,waterCover);
  vec2 viewOffset = (cameraPosition.xz-p) / max(1.0, length(cameraPosition-vStreamPosition));
  vec2 bottom = p + viewOffset * (.05 + bed*.23);
  vec3 detail = texture2D(streamDetail, p * .29).rgb;
  float stone = texture2D(streamDetail, bottom * .54).r;
  float sand = .5 + .25*sin(bottom.x*2.3+sin(bottom.y*1.2)) + .25*sin(bottom.y*3.5+bottom.x*.7);
  vec3 shallows = mix(vec3(.062,.069,.041), vec3(.169,.149,.091), sand*.4 + stone*.6);
  vec3 depths = mix(vec3(.012,.052,.052), vec3(.010,.039,.035), summer);
  depths = mix(depths,vec3(.047,.048,.025),autumn*.76);
  vec3 liquid = mix(shallows, depths, .16 + bed*.78);
  vec2 flow = vec2(crossStream,p.y);
  float t = streamTime * (.48 + bed*.26);
  float waveA = sin(flow.y*5.7-t*3.1 + sin(p.x*2.4+p.y*.9)*1.3);
  float waveB = sin(flow.x*4.8 + flow.y*2.8-t*1.8 + sin(p.y*1.6));
  float waveC = cos(flow.y*10.5 + flow.x*2.6-t*3.6);
  float packet = .58+.42*sin(flow.x*2.1+flow.y*.69-t*.44);
  float caustic = pow(max(0.0, .57*waveA + .43*waveB), 8.0) * (1.0-bed);
  liquid += vec3(.068,.071,.035)*caustic;
  float clearPocket = .5 + .5*sin(p.y*2.6 + 1.7*sin(p.x*2.3) + .5*sin(p.y*5.0+p.x));
  vec3 pane = mix(vec3(.076,.147,.147),vec3(.153,.244,.239), clearPocket*.65 + .18*(1.0-bed));
  pane = mix(pane,shallows,.17*(1.0-bed));
  float fine = 1.0-smoothstep(7.0,21.0,length(cameraPosition - vStreamPosition));
  pane += vec3(.28,.36,.34) * (detail.g*.72 + detail.b*.47) * fine;
  float rind = 4.0*frozen*(1.0-frozen);

  vec2 relative=vec2(crossStream / 12.0 + .5, (p.y + 65.0) / 216.0);
  vec2 texel=vec2(1./128.,1./2304.);
  float outer=0.;
  if(frozen>.01){
    vec2 stepU=texel*vec2(1.8,0.),stepV=texel*vec2(0.,1.8);
    outer=frozen*max(0.,1.-.25*(texture2D(streamSeasons,relative+stepU).b+
     texture2D(streamSeasons,relative-stepU).b+texture2D(streamSeasons,relative+stepV).b+
     texture2D(streamSeasons,relative-stepV).b));
  }
  float pockets=smoothstep(.18,.82,.48*clearPocket+.37*rime.r+.36*crystal);
  pane=mix(depths,pane*vec3(.65,.93,1.12),.58+.38*pockets);
  pane+=vec3(.32,.42,.46)*fine*(rime.g*.64+.19*rime.b+.14*detail.b);
  // An opaque, stationary glaze catches the light above moving water.
  pane+=vec3(.095,.159,.194)*(.64+.36*rime.r);
  pane=mix(pane,vec3(.46,.61,.61),outer*(.34+.64*crystal));
  float crystals=smoothstep(.22,.57,frostSeed+.23*detail.g);
  float vein=smoothstep(.31,.68,rime.g+.26*crystal);
  pane+=fine*glaze*(vec3(.08,.14,.17)*vein+.036*crystals);
  pane*=.76+.24*glaze;
  diffuseColor.rgb=mix(liquid,pane,1.-exposure)+vec3(.19,.28,.32)*rind*(.045+crystals*.72+rime.g*.6);
  vec3 streamNormal = normalize(vec3((.032*waveB+.014*waveC)*packet*exposure, 1.0,
    (.052*waveA+.020*waveC)*packet*exposure + .004*(clearPocket-.5)*frozen));
`;

// Gravel is sorted into lenses along the bank. The same stone continues
// below the surface; the opaque stream naturally clips its submerged base.
function createShoreGravel() {
  const positions=[], colours=[], indices=[];
  let seed=49283;
  const draw=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296;};
  const mineral=[0x605e52,0x8d8270,0x625e56,0x9b9886,0x756650,0x777870].map(v=>new THREE.Color(v));
  function pebble(x,z,offset,radius,octants=9){
    const heading=.95+(draw()-.5)*2.2, c=Math.cos(heading), s=Math.sin(heading);
    const width=radius*(.49+draw()*.41), height=radius*(.32+draw()*.33);
    const base=-.046-Math.max(0,offset)*.026;
    const shape=Array.from({length:octants},()=>.82+draw()*.25);
    const pigment=mineral[Math.floor(draw()*mineral.length)];
    const vein=draw()>.74, veinAngle=draw()*5, veinOffset=draw()*.7-.35;
    const lean=(draw()-.5)*.32, first=positions.length/3;
    for(const [ring,level] of [[.77,-.2],[1,.16],[.88,.57],[.51,.89],[.035,1]]){
      for(let k=0;k<octants;k++){
        const angle=k*Math.PI*2/octants, u=Math.cos(angle)*shape[k]*ring+lean*level, v=Math.sin(angle)*shape[k]*ring;
        const y=base+height*(level+.065*Math.sin(angle*2+.8)*ring);
        positions.push(x+c*u*radius-s*v*width,y,z+s*u*radius+c*v*width);
        const stripe=vein?Math.max(0,1-Math.abs(u*Math.cos(veinAngle)+v*Math.sin(veinAngle)-veinOffset)*5):0;
        const value=(.76+.19*level+.13*draw())*(1+.34*stripe);
        colours.push(pigment.r*value,pigment.g*value,pigment.b*value);
      }
    }
    for(let row=0;row<4;row++)for(let k=0;k<octants;k++){
      const lo=first+row*octants, a=lo+k, b=lo+(k+1)%octants;
      indices.push(a,a+octants,b,b,a+octants,b+octants);
    }
    const cap=first+4*octants;
    for(let k=1;k<octants-1;k++)indices.push(cap,cap+k+1,cap+k);
  }
  function lens(bank,z,extent,count){
    const shelf=draw()*.7-.38;
    for(let i=0;i<count;i++){
      const dz=(draw()+draw()-1)*extent;
      const offset=shelf+(draw()+draw()-1)*1.23+dz*.12;
      const zz=z+dz, xx=riverX(zz)+bank*(RIVER_HALF_WIDTH-offset);
      const r=.025+.12*draw()**2+(i<3? .11+draw()*.13:0);
      pebble(xx,zz,offset,r);
    }
  }
  for(const bank of [-1,1]){
    for(let z=startZ+4;z<startZ+length-4;z+=5+draw()*9)lens(bank,z,2.1+draw()*2.9,18+Math.floor(draw()*18));
    lens(bank,28.8,2.5,54);
  }
  // Small fragments collect in the lee of cobbles on the first gravel bar.
  // Keep them on the exposed shelf so most of each fragment is visible.
  for(const bank of [-1,1]){
    for(let pocket=0;pocket<34;pocket++){
      const z=24+draw()*10, shelf=-.07-draw()*.67;
      for(let i=0;i<10;i++){
        const zz=z+(draw()+draw()-1)*.49;
        const offset=shelf+(draw()+draw()-1)*.22;
        pebble(riverX(zz)+bank*(RIVER_HALF_WIDTH-offset),zz,offset,.015+.039*draw()**1.5,5);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.84});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 gravelPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n gravelPosition=position;');
    shader.fragmentShader='varying vec3 gravelPosition;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float mid=13.+11.*sin(gravelPosition.z/51.)+2.6*sin(gravelPosition.z/17.5);
      float bankMoisture=1.-smoothstep(6.03,6.73,abs(gravelPosition.x-mid));
      float tideline=.014+.004*sin(gravelPosition.z*17.+gravelPosition.x*12.);
      float wetGravel=bankMoisture*(1.-smoothstep(tideline-.012,tideline+.023,gravelPosition.y));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.44,.51,.52),wetGravel);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.27,wetGravel);');
  };
  const mesh=detailCells(geometry,material,'Alluvial gravel bars',28,false);
  // Small dressing must not block the lantern targeting water behind it.
  for(const cell of mesh.children)cell.userData.beamTransparent=true;
  return mesh;
}

export function createStreamSurface() {
  const positions = [], indices = [];
  for (let row = 0; row <= length; row++) {
    const z = startZ + row;
    positions.push(riverX(z)-RIVER_HALF_WIDTH,-.018,z, riverX(z)+RIVER_HALF_WIDTH,-.018,z);
    if (row < length) {
      const i = row * 2;
      indices.push(i, i+2, i+1, i+1, i+2, i+3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const field = createStreamSeasons(), engraving = streamDetail(), clock = {value:0};
  const material = new THREE.MeshStandardMaterial({roughness:.24, metalness:0, transparent:true,
    depthWrite:false, side:THREE.FrontSide});
  material.userData.seasonSurface = 'water';
  material.onBeforeCompile = shader => {
    shader.uniforms.streamTime = clock;
    shader.uniforms.streamSeasons = {value:field.texture};
    shader.uniforms.streamDetail = {value:engraving};
    shader.vertexShader = 'varying vec3 vStreamPosition;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vStreamPosition = (modelMatrix * vec4(position,1.0)).xyz;');
    shader.fragmentShader = 'uniform float streamTime; uniform sampler2D streamSeasons, streamDetail; varying vec3 vStreamPosition;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + surface)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(.19 + .06*(1.0-bed), .30+.11*clearPocket, frozen);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(mat3(viewMatrix)*streamNormal);')
      .replace('#include <opaque_fragment>', `
        vec3 eye = normalize(cameraPosition-vStreamPosition);
        vec3 mirrorDirection = reflect(-eye,streamNormal);
        float fr = .048 + .74*pow(1.0-clamp(dot(eye,streamNormal),0.0,1.0),4.5);
        // Broad reflected canopy leaves the sun and local shadows to the scene lights.
        float crown = sin(p.y*.46 + mirrorDirection.x*6.3) + .54*sin(p.x*.83+mirrorDirection.z*9.7);
        vec2 canopyUV=p*.043+mirrorDirection.xz*.48;
        float shade=texture2D(streamDetail,canopyUV).r;
        float sky = smoothstep(.19,.53,mirrorDirection.y + .1*crown + .59*(shade-.40));
        vec3 reflected = mix(vec3(.026,.048,.038),vec3(.29,.36,.36),sky);
        outgoingLight = mix(outgoingLight,reflected,fr*(1.0-.30*frozen));
        #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.targetId = 'water';
  mesh.receiveShadow = true;
  return {
    mesh, gravel:createShoreGravel(),
    update(dt, marks) {clock.value += dt; field.update(dt, marks);},
    flush: field.flush,
    dispose() {field.dispose(); engraving.dispose();}
  };
}
